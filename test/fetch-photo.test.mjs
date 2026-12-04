import assert from 'node:assert/strict'
import test from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { fetchPhoto } from '../src/features/download-photos/lib/fetch-photo.ts'

const photo = { index: 1, sources: ['https://cdn.example/hq', 'https://cdn.example/big'] }
const headers = { 'content-type': 'image/webp' }

function mockStream(t) {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let stream
  const request = t.mock.method(globalThis, 'fetch', async (_url, { signal }) => {
    return new Response(new ReadableStream({
      start(controller) {
        stream = controller
        signal.onabort = () => controller.error(signal.reason)
      },
    }), { headers })
  })
  const result = fetchPhoto(photo, new AbortController().signal)

  return { stream, result, request }
}

test('rejects a stalled photo body without saving or falling back', async t => {
  const { stream, result, request } = mockStream(t)
  const failure = assert.rejects(result, { name: 'TimeoutError' })

  stream.enqueue(Uint8Array.of(1))
  await setImmediate()
  t.mock.timers.tick(15_000)
  await failure
  assert.equal(request.mock.callCount(), 1)
})

test('keeps downloading while photo bytes arrive and preserves their order', async t => {
  const { stream, result } = mockStream(t)

  for (const byte of [1, 2, 3]) {
    t.mock.timers.tick(14_000)
    stream.enqueue(Uint8Array.of(byte))
    await setImmediate()
  }
  stream.close()
  const blob = await result

  assert.equal(blob.type, 'image/webp')
  assert.deepEqual(await blob.bytes(), Uint8Array.of(1, 2, 3))
})

test('falls back to big on a missing HQ image', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    if (url === photo.sources[0]) return new Response(null, { status: 404 })
    assert.equal(url, photo.sources[1])
    return new Response(Uint8Array.of(7), { headers })
  })

  const blob = await fetchPhoto(photo, new AbortController().signal)

  assert.deepEqual(await blob.bytes(), Uint8Array.of(7))
})
