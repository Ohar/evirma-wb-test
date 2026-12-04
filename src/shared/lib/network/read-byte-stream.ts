import { idleTimeoutMs } from './config.ts'

export async function readByteStream(
  url: string,
  options: { signal: AbortSignal, headers?: Headers },
  onHeaders: (response: Response) => false | void,
  onBytes: (bytes: Uint8Array<ArrayBuffer>) => void,
): Promise<Response> {
  const idle = new AbortController()

  const timeout = () => idle.abort(new DOMException('Нет новых данных 15 секунд', 'TimeoutError'))

  let timer = setTimeout(timeout, idleTimeoutMs)
  try {
    const response = await fetch(url, {
      headers: options.headers, signal: AbortSignal.any([options.signal, idle.signal]),
    })

    if (onHeaders(response) === false) return response
    if (!response.body) throw new Error('Пустой ответ CDN')
    const reader = response.body.getReader()

    try {
      while (true) {
        const { done, value } = await reader.read()

        if (done) return response
        if (value.byteLength) {
          clearTimeout(timer)
          timer = setTimeout(timeout, idleTimeoutMs)
          onBytes(value)
        }
      }
    } finally {
      reader.releaseLock()
    }
  } catch (error) {
    options.signal.throwIfAborted()
    idle.signal.throwIfAborted()
    throw error
  } finally {
    clearTimeout(timer)
    idle.abort()
  }
}
