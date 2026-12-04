import { readByteStream } from '../../../shared/lib/network/index.ts'
import { maxSegmentAttempts, tsPacketBytes } from './config.ts'
import { contentLength, matchesTail, rangeValidator, resumeRange } from './segment-range.ts'

class RetryableError extends Error {}

export async function fetchSegment(
  url: string,
  budget: number,
  signal: AbortSignal,
  onProgress: (loaded: number, total: number | null, attempt: number) => void,
): Promise<Uint8Array> {
  let chunks: Uint8Array[] = []
  let loaded = 0
  let total: number | null = null
  let validator: string | null = null

  for (let attempt = 1; attempt <= maxSegmentAttempts; attempt++) {
    signal.throwIfAborted()
    const resume = resumeRange(chunks, loaded, total, validator)
    let overlap = resume?.overlap
    const headers = new Headers()

    if (resume) {
      headers.set('Range', `bytes=${resume.offset}-`)
    } else {
      chunks = []
      loaded = 0
      total = null
    }

    function checkResponse(response: Response) {
      const encoding = response.headers.get('content-encoding')
      const identity = !encoding || encoding === 'identity'

      if (response.status === 200) {
        overlap = undefined
        chunks = []
        loaded = 0
        total = identity ? contentLength(response.headers) : null
        validator = identity ? rangeValidator(response.headers) : null
      } else if (response.status === 206 || (resume && response.status === 416)) {
        if (response.status !== 206 || !resume || !identity ||
            !matchesTail(response.headers, resume.offset, resume.total, resume.validator)) {
          validator = null
          throw new RetryableError('CDN не подтвердил диапазон докачки')
        }
      } else if ([408, 429].includes(response.status) || response.status >= 500) {
        throw new RetryableError(`Ошибка CDN: HTTP ${response.status}`)
      } else {
        throw new Error(`Ошибка загрузки сегмента: HTTP ${response.status}`)
      }

      if (total !== null && total > budget) throw new Error('Видео слишком большое для браузера')
      onProgress(loaded, total, attempt)
    }

    function append(chunk: Uint8Array) {
      if (overlap?.length) {
        const count = Math.min(chunk.length, overlap.length)

        if (!chunk.subarray(0, count).every((byte, index) => byte === overlap?.[index])) {
          validator = null
          throw new RetryableError('Данные сегмента изменились перед докачкой')
        }
        overlap = overlap.subarray(count)
        chunk = chunk.subarray(count)
        if (!chunk.length) return
      }
      loaded += chunk.byteLength
      if (loaded > budget) throw new Error('Видео слишком большое для браузера')
      if (total !== null && loaded > total) throw new Error('CDN превысил размер сегмента')
      chunks.push(chunk)
      onProgress(loaded, total, attempt)
    }

    try {
      onProgress(loaded, total, attempt)
      await readByteStream(url, { signal, headers }, checkResponse, append)

      if (total !== null && loaded < total) {
        throw new RetryableError('Сегмент загружен не полностью')
      }
      break
    } catch (error) {
      signal.throwIfAborted()
      const idle = error instanceof DOMException && error.name === 'TimeoutError'

      if (!idle && !(error instanceof TypeError || error instanceof RetryableError)) throw error
      if (attempt === maxSegmentAttempts) {
        const reason = idle ? error.message : 'Не удалось загрузить сегмент'

        throw new Error(`${reason} после ${attempt} попыток`, { cause: error })
      }
    }
  }

  const bytes = new Uint8Array(loaded)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  if (!loaded || loaded % tsPacketBytes !== 0) throw new Error('Неполный сегмент MPEG-TS')
  for (let pos = 0; pos < loaded; pos += tsPacketBytes) {
    if (bytes[pos] !== 0x47) throw new Error('Повреждён сегмент MPEG-TS')
  }

  return bytes
}
