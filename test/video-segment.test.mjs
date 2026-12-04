import assert from 'node:assert/strict'
import { setImmediate } from 'node:timers/promises'
import test from 'node:test'
import { fetchSegment } from '../src/features/download-video/lib/fetch-segment.ts'

const bytes = new Uint8Array(376).fill(3)
bytes[0] = bytes[188] = 0x47
const offset = 277
const rangeStart = offset - 188
const modified = 'Wed, 11 Feb 2026 14:36:01 GMT'
const headers = { 'content-length': String(bytes.length), 'last-modified': modified }
const tail = { ...headers, 'content-length': String(bytes.length - rangeStart) }

function download(signal = new AbortController().signal, budget = bytes.length) {
  return fetchSegment('https://cdn.example/1.ts', budget, signal, () => {})
}

function responses(context, replies) {
  const requests = []
  context.mock.method(globalThis, 'fetch', async (_url, options) => {
    requests.push(Object.fromEntries(options.headers))
    assert.ok(replies.length, 'unexpected retry')
    return replies.shift()
  })
  return requests
}

function interrupted() {
  return new Response(bytes.slice(0, offset), { headers })
}

test('resumes from the saved byte on WB with Content-Range hidden by CORS', async context => {
  const requests = responses(context, [
    interrupted(), new Response(bytes.slice(rangeStart), { status: 206, headers: tail }),
  ])
  assert.deepEqual(await download(), bytes)
  assert.deepEqual(requests, [{}, { range: 'bytes=89-' }])
})

test('replaces the saved prefix when the CDN returns a full response', async context => {
  const replacement = bytes.slice()
  replacement[1] = 9
  const requests = responses(context, [interrupted(), new Response(replacement, { headers })])
  assert.deepEqual(await download(), replacement)
  assert.equal(requests.length, 2)
})

for (const [reason, reply] of [
  ['wrong range', { ...tail, 'content-range': 'bytes 0-298/376' }],
  ['wrong length', { ...tail, 'content-length': '77' }],
  ['new validator', { ...tail, 'last-modified': 'Tue, 01 Dec 2026 00:00:00 GMT' }],
]) {
  test(`restarts the segment after a 206 with ${reason}`, async context => {
    const requests = responses(context, [
      interrupted(), new Response(bytes.slice(rangeStart), { status: 206, headers: reply }),
      new Response(bytes, { headers }),
    ])
    assert.deepEqual(await download(), bytes)
    assert.deepEqual(requests.map(item => item.range), [undefined, 'bytes=89-', undefined])
  })
}

test('enforces the byte budget and rejects a permanent error immediately', async context => {
  const requests = responses(context, [
    new Response(bytes, { headers }), new Response(null, { status: 404 }),
  ])
  await assert.rejects(download(undefined, bytes.length - 1), /большое/)
  await assert.rejects(download(), /404/)
  assert.equal(requests.length, 2)
})

test('retries a network failure without losing verified bytes', async context => {
  const requests = []
  context.mock.method(globalThis, 'fetch', async (_url, options) => {
    requests.push(options.headers.get('range'))
    if (requests.length === 1) return interrupted()
    if (requests.length === 2) throw new TypeError('Failed to fetch')
    return new Response(bytes.slice(rangeStart), { status: 206, headers: tail })
  })
  assert.deepEqual(await download(), bytes)
  assert.deepEqual(requests, [null, 'bytes=89-', 'bytes=89-'])
})

test('discards a mismatching overlap across network chunks', async context => {
  const wrong = bytes.slice(rangeStart + 50)
  wrong[0] ^= 1
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(bytes.slice(rangeStart, rangeStart + 50))
      controller.enqueue(wrong)
      controller.close()
    },
  })
  const requests = responses(context, [
    interrupted(), new Response(body, { status: 206, headers: tail }), new Response(bytes),
  ])
  assert.deepEqual(await download(), bytes)
  assert.deepEqual(requests.map(item => item.range), [undefined, 'bytes=89-', undefined])
})

test('rejects a truncated TS packet even without Content-Length', async context => {
  responses(context, [new Response(bytes.slice(0, 1))])
  await assert.rejects(download(), /Неполный сегмент MPEG-TS/)
})

test('the 15-second timer resets on bytes and retries a stalled body', async context => {
  context.mock.timers.enable({ apis: ['setTimeout'] })
  const requests = []
  let stream
  context.mock.method(globalThis, 'fetch', async (_url, options) => {
    requests.push(options.headers.get('range'))
    if (requests.length === 2) {
      return new Response(bytes.slice(rangeStart), { status: 206, headers: tail })
    }
    return new Response(new ReadableStream({
      start(controller) {
        stream = controller
        options.signal.onabort = () => controller.error(options.signal.reason)
      },
    }), { headers })
  })
  const result = download()
  await setImmediate()
  context.mock.timers.tick(14_000)
  stream.enqueue(bytes.slice(0, offset))
  await setImmediate()
  context.mock.timers.tick(14_999)
  await setImmediate()
  assert.deepEqual(requests, [null])
  context.mock.timers.tick(1)
  assert.deepEqual(await result, bytes)
  assert.deepEqual(requests, [null, 'bytes=89-'])
})

test('bounds retries while waiting for headers and respects cancellation', async context => {
  context.mock.timers.enable({ apis: ['setTimeout'] })
  const fetch = context.mock.method(globalThis, 'fetch', (_url, { signal }) =>
    new Promise((_resolve, reject) => { signal.onabort = () => reject(signal.reason) }))
  const failure = assert.rejects(download(), /после 3 попыток/)
  for (let attempt = 0; attempt < 3; attempt++) {
    context.mock.timers.tick(15_000)
    await setImmediate()
  }
  await failure
  const cancel = new AbortController()
  const cancelled = assert.rejects(download(cancel.signal), { name: 'AbortError' })
  cancel.abort()
  await cancelled
  assert.equal(fetch.mock.callCount(), 4)
})
