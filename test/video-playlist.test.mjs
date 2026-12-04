import assert from 'node:assert/strict'
import test from 'node:test'
import { fetchVideoPlaylist } from '../src/entities/product/api/fetch-video-playlist.ts'

const base = 'https://cdn.example/video'
const signal = new AbortController().signal

test('reports a stalled playlist before any segments are requested', async context => {
  context.mock.timers.enable({ apis: ['setTimeout'] })
  context.mock.method(globalThis, 'fetch', (_url, options) =>
    new Promise((_resolve, reject) => {
      options.signal.onabort = () => reject(options.signal.reason)
    }))
  const failure = assert.rejects(fetchVideoPlaylist(base, signal), { name: 'TimeoutError' })
  context.mock.timers.tick(15_000)
  await failure
})

test('rejects HLS byte ranges separately from a transport retry', async context => {
  context.mock.method(globalThis, 'fetch', async () =>
    new Response('#EXTM3U\n#EXT-X-BYTERANGE:188@0\nvideo.ts\n#EXT-X-ENDLIST\n'))
  await assert.rejects(fetchVideoPlaylist(base, signal), /Формат видеоплейлиста/)
})
