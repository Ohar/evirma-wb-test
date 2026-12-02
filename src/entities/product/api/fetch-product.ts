import type { CdnRoutes, Product } from '../model/types'
import { cardPath } from './config.ts'
import { makePhotos, productBaseUrl, videoBaseUrl } from './photo-urls.ts'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export async function fetchProduct(
  id: number,
  routes: CdnRoutes,
  signal: AbortSignal,
): Promise<Product> {
  const base = productBaseUrl(id, routes.photos)
  const response = await fetch(`${base}/${cardPath}`, { signal })

  if (response.status === 404) throw new Error('Карточка не найдена')
  if (!response.ok) throw new Error(`Ошибка загрузки карточки: ${response.status}`)

  const payload: unknown = await response.json()
  const media = isRecord(payload) && payload.media

  if (!isRecord(payload) || payload.nm_id !== id || !isRecord(media) ||
    typeof media.photo_count !== 'number' || !Number.isInteger(media.photo_count) ||
    media.photo_count < 0 || media.photo_count > 1000 ||
    (media.has_video !== undefined && typeof media.has_video !== 'boolean') ||
    (media.best_qualities_photos !== undefined &&
      (!Array.isArray(media.best_qualities_photos) ||
        !media.best_qualities_photos.every(Number.isInteger)))) {
    throw new Error('Карточка имеет неизвестный формат')
  }

  const best = Array.isArray(media.best_qualities_photos) ? media.best_qualities_photos : []

  return {
    id,
    name: typeof payload.imt_name === 'string' ? payload.imt_name : `Товар ${id}`,
    photos: makePhotos(base, media.photo_count, best),
    hasVideo: media.has_video === true,
    videoBaseUrl: media.has_video === true ? videoBaseUrl(id, routes.video) : undefined,
  }
}
