import { maxVideoBytes } from './config'

export async function fetchSegments(
  urls: string[],
  signal: AbortSignal,
  onProgress: (
    index: number, count: number, loadedBytes: number, totalBytes: number | null,
  ) => void,
): Promise<Uint8Array[]> {
  const segments: Uint8Array[] = []
  let totalBytes = 0

  for (const [index, url] of urls.entries()) {
    if (signal.aborted) throw new Error('Загрузка отменена')

    onProgress(index + 1, urls.length, 0, null)

    const response = await fetch(url, { signal })

    if (!response.ok) throw new Error(`Ошибка сегмента ${index + 1}: HTTP ${response.status}`)

    const header = response.headers.get('content-length')
    const length = header === null ? null : Number(header)
    const expected = length !== null && Number.isFinite(length) && length > 0 ? length : null

    if (expected !== null && totalBytes + expected > maxVideoBytes) {
      throw new Error('Видео слишком большое для сборки в браузере')
    }

    onProgress(index + 1, urls.length, 0, expected)

    const chunks: Uint8Array[] = []
    let loaded = 0

    if (!response.body) throw new Error('Браузер не поддерживает потоковую загрузку видео')

    const reader = response.body.getReader()

    while (true) {
      const { done, value } = await reader.read()

      if (done) break
      if (signal.aborted) throw new Error('Загрузка отменена')

      loaded += value.byteLength

      if (totalBytes + loaded > maxVideoBytes) {
        await reader.cancel()
        throw new Error('Видео слишком большое для браузера')
      }

      chunks.push(value)
      onProgress(index + 1, urls.length, loaded, expected)
    }

    const bytes = new Uint8Array(loaded)
    let offset = 0

    for (const chunk of chunks) {
      bytes.set(chunk, offset)
      offset += chunk.byteLength
    }

    if (!bytes.length || bytes[0] !== 0x47) {
      throw new Error(`Сегмент ${index + 1} не является MPEG-TS`)
    }

    totalBytes += bytes.byteLength
    segments.push(bytes)
  }

  return segments
}
