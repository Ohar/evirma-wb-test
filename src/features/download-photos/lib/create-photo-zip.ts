import type { Photo } from '../../../entities/product'
import { downloadConcurrency, zipMimeType } from './config'
import { fetchPhoto } from './fetch-photo'

export async function createPhotoZip(
  photos: Photo[],
  signal: AbortSignal,
  onProgress: (completed: number, total: number) => void,
): Promise<Blob> {
  if (!photos.length) throw new Error('Выберите хотя бы одно фото')

  const { default: JSZip } = await import('jszip')
  const zip = new JSZip()
  const controller = new AbortController()

  const abort = () => controller.abort()

  let next = 0
  let completed = 0

  signal.addEventListener('abort', abort, { once: true })
  if (signal.aborted) {
    controller.abort()
  }

  async function worker() {
    while (next < photos.length) {
      const photo = photos[next++]
      const blob = await fetchPhoto(photo, controller.signal)

      if (controller.signal.aborted) {
        throw new Error('Загрузка отменена')
      }

      zip.file(`${String(photo.index).padStart(3, '0')}.webp`, blob)
      completed += 1
      onProgress(completed, photos.length)
    }
  }

  try {
    await Promise.all(
        Array.from({
          length: Math.min(downloadConcurrency, photos.length),
        }, worker)
    )
    if (controller.signal.aborted) {
      throw new Error('Загрузка отменена')
    }

    return await zip.generateAsync({ type: 'blob', compression: 'STORE', mimeType: zipMimeType })
  } catch (error) {
    controller.abort()
    throw error
  } finally {
    signal.removeEventListener('abort', abort)
  }
}
