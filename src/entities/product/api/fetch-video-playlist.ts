import { readByteStream } from '../../../shared/lib/network/index.ts'
import { maxSegments, videoQualities } from './config.ts'

export type VideoPlaylist = { quality: string, segments: string[] }

function parsePlaylist(text: string, url: string): string[] {
  const lines = text.trim().split(/\r?\n/)

  if (lines[0] !== '#EXTM3U' || !lines.includes('#EXT-X-ENDLIST') ||
    lines.some(line => /^#EXT-X-(KEY|MAP|BYTERANGE)\b/.test(line))) {
    throw new Error('Формат видеоплейлиста не поддерживается')
  }

  const origin = new URL(url).origin
  const segments = lines.filter(line => line && !line.startsWith('#')).map(line => {
    const segment = new URL(line, url)

    if (segment.origin !== origin || !segment.pathname.endsWith('.ts')) {
      throw new Error('Плейлист содержит неподдерживаемый адрес сегмента')
    }

    return segment.href
  })

  if (!segments.length || segments.length > maxSegments) {
    throw new Error('Видеоплейлист пустой или слишком длинный')
  }

  return segments
}

export async function fetchVideoPlaylist(
  base: string,
  signal: AbortSignal,
  onCheckingQuality?: (quality: string) => void,
): Promise<VideoPlaylist> {
  for (const quality of videoQualities) {
    onCheckingQuality?.(quality)

    const url = `${base}/hls/${quality}/index.m3u8`
    const decoder = new TextDecoder()
    let text = ''
    const response = await readByteStream(url, { signal }, reply => {
      if (reply.status === 404) return false
      if (!reply.ok) throw new Error(`Ошибка видеоплейлиста: HTTP ${reply.status}`)
    }, bytes => { text += decoder.decode(bytes, { stream: true }) })

    if (response.status === 404) continue
    return { quality, segments: parsePlaylist(text + decoder.decode(), url) }
  }

  throw new Error('Видео не найдено в доступных качествах')
}
