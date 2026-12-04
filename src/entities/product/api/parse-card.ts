import { isRecord } from '../../../shared/lib/validation/index.ts'
import { maxPhotoCount } from './config.ts'

function isPhotoCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value)
    && value >= 0 && value <= maxPhotoCount
}

function isPhotoIndexList(value: unknown): value is number[] {
  return Array.isArray(value) && value.every(Number.isInteger)
}

export function parseCard(payload: unknown, id: number) {
  if (!isRecord(payload) || payload.nm_id !== id || !isRecord(payload.media)) {
    throw new Error('Карточка имеет неизвестный формат')
  }

  const { photo_count: count, has_video: video, best_qualities_photos: best } = payload.media

  if (!isPhotoCount(count) ||
      (video !== undefined && typeof video !== 'boolean') ||
      (best !== undefined && !isPhotoIndexList(best))) {
    throw new Error('Карточка имеет неизвестный формат медиа')
  }

  return {
    name: typeof payload.imt_name === 'string' ? payload.imt_name : `Товар ${id}`,
    photoCount: count,
    bestPhotos: best ?? [],
    hasVideo: video ?? false,
  }
}
