import { maxVideoBytes } from './config'

export async function fetchSegments(
  urls: string[],
  signal: AbortSignal,
  onProgress: (completed: number, total: number) => void,
): Promise<Uint8Array[]> {
  const segments: Uint8Array[] = []
  let totalBytes = 0

  for (const [index, url] of urls.entries()) {
    if (signal.aborted) throw new Error('Загрузка отменена')

    const response = await fetch(url, { signal })

    if (!response.ok) throw new Error(`Ошибка сегмента ${index + 1}: HTTP ${response.status}`)

    const length = Number(response.headers.get('content-length'))

    if (Number.isFinite(length) && totalBytes + length > maxVideoBytes) {
      throw new Error('Видео слишком большое для сборки в браузере')
    }

    const bytes = new Uint8Array(await response.arrayBuffer())

    if (!bytes.length || bytes[0] !== 0x47) {
      throw new Error(`Сегмент ${index + 1} не является MPEG-TS`)
    }

    totalBytes += bytes.byteLength
    if (totalBytes > maxVideoBytes) throw new Error('Видео слишком большое для браузера')

    segments.push(bytes)
    onProgress(index + 1, urls.length)
  }

  return segments
}
