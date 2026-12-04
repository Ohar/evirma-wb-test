import type { Photo } from '../../../entities/product'
import { readByteStream } from '../../../shared/lib/network/index.ts'
import { photoMimeType } from './config.ts'

export async function fetchPhoto(photo: Photo, signal: AbortSignal): Promise<Blob> {
  for (const [position, url] of photo.sources.entries()) {
    const chunks: Uint8Array<ArrayBuffer>[] = []
    const response = await readByteStream(url, { signal }, reply => {
      if (reply.status === 404 && position < photo.sources.length - 1) return false
      if (!reply.ok) {
        throw new Error(`Не удалось загрузить фото ${photo.index}: HTTP ${reply.status}`)
      }
      if (reply.headers.get('content-type')?.toLowerCase() !== photoMimeType) {
        throw new Error(`Фото ${photo.index} получено в неверном формате`)
      }
    }, chunk => chunks.push(chunk))

    if (response.status === 404) continue
    if (!chunks.length) throw new Error(`Фото ${photo.index} пустое`)
    return new Blob(chunks, { type: photoMimeType })
  }

  throw new Error(`Фото ${photo.index} недоступно`)
}
