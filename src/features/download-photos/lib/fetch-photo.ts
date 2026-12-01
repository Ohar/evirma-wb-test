import type { Photo } from '../../../entities/product'

export async function fetchPhoto(photo: Photo, signal: AbortSignal): Promise<Blob> {
  for (const [position, url] of photo.sources.entries()) {
    const response = await fetch(url, { signal })

    if (response.ok) {
      const blob = await response.blob()

      if (blob.type !== 'image/webp' || !blob.size) {
        throw new Error(`Фото ${photo.index} получено в неверном формате`)
      }

      return blob
    }

    if (response.status !== 404 || position === photo.sources.length - 1) {
      throw new Error(`Не удалось загрузить фото ${photo.index}: HTTP ${response.status}`)
    }
  }

  throw new Error(`Фото ${photo.index} недоступно`)
}
