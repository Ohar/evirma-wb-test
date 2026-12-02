import { maxSegments, videoQualities } from './config'

export type VideoPlaylist = { quality: string, segments: string[] }

function parsePlaylist(text: string, url: string): string[] {
  const lines = text.trim().split(/\r?\n/)

  if (lines[0] !== '#EXTM3U' || !lines.includes('#EXT-X-ENDLIST') ||
    lines.some(line => line.startsWith('#EXT-X-KEY') || line.startsWith('#EXT-X-MAP'))) {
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
    const response = await fetch(url, { signal })

    if (response.status === 404) continue
    if (!response.ok) throw new Error(`Ошибка видеоплейлиста: HTTP ${response.status}`)

    return { quality, segments: parsePlaylist(await response.text(), url) }
  }

  throw new Error('Видео не найдено в доступных качествах')
}
