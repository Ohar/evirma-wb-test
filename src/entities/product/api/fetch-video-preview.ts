import { captureVideoFrame, createMp4Writer } from '../../../shared/lib/mp4'
import { previewBytes } from './config'
import { fetchVideoPlaylist } from './fetch-video-playlist'

async function readSegmentPrefix(url: string, signal: AbortSignal): Promise<Uint8Array> {
  const response = await fetch(url, { signal, headers: { Range: `bytes=0-${previewBytes - 1}` } })

  if (!response.ok || !response.body) throw new Error('Не удалось загрузить превью видео')

  // A CDN may ignore Range. Stop reading even if it sends the entire segment.
  const reader = response.body.getReader()
  const prefix = new Uint8Array(previewBytes)
  let size = 0

  try {
    while (size < prefix.length) {
      const { done, value } = await reader.read()

      if (done) break
      const chunk = value.subarray(0, prefix.length - size)

      prefix.set(chunk, size)
      size += chunk.length
    }
    if (size === prefix.length) await reader.cancel()
  } finally {
    reader.releaseLock()
  }

  return prefix.subarray(0, size)
}

export async function fetchVideoPreview(base: string, signal: AbortSignal): Promise<string> {
  const playlist = await fetchVideoPlaylist(base, signal)
  const bytes = await readSegmentPrefix(playlist.segments[0], signal)
  const writer = await createMp4Writer()

  signal.throwIfAborted()
  writer.append(bytes)
  return captureVideoFrame(writer.finish(), signal)
}
