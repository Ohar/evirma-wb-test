import { videoMimeType } from './config'

export async function createMp4Writer() {
  const { default: muxjs } = await import('mux.js')
  const transmuxer = new muxjs.mp4.Transmuxer({ remux: true })
  const parts: Blob[] = []

  transmuxer.on('data', segment => {
    if (!segment.data.byteLength) return
    if (!parts.length) parts.push(new Blob([segment.initSegment]))
    parts.push(new Blob([segment.data]))
  })

  function append(bytes: Uint8Array) {
    const before = parts.length

    transmuxer.push(bytes)
    transmuxer.flush()
    if (parts.length === before) throw new Error('Сегмент не содержит поддерживаемых медиаданных')
  }

  function finish() {
    if (!parts.length) throw new Error('Не удалось собрать MP4')

    return new Blob(parts, { type: videoMimeType })
  }

  return { append, finish }
}
