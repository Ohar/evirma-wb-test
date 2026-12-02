import { videoMimeType } from './config'

export async function transmuxVideo(segments: Uint8Array[], signal: AbortSignal): Promise<Blob> {
  const { default: muxjs } = await import('mux.js')
  const transmuxer = new muxjs.mp4.Transmuxer({ remux: true })
  const parts: BlobPart[] = []
  let initialized = false

  transmuxer.on('data', segment => {
    if (!initialized) {
      parts.push(new Uint8Array(segment.initSegment))
      initialized = true
    }

    parts.push(new Uint8Array(segment.data))
  })

  for (const bytes of segments) {
    if (signal.aborted) throw new Error('Загрузка отменена')

    transmuxer.push(bytes)
    transmuxer.flush()
  }

  if (!initialized || parts.length < 2) throw new Error('Не удалось собрать MP4')

  return new Blob(parts, { type: videoMimeType })
}
