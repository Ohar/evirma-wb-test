import type { CdnRoutes, Product } from '../model/types'
import { cardPath } from './config.ts'
import { parseCard } from './parse-card.ts'
import { makePhotos, productBaseUrl, videoBaseUrl } from './photo-urls.ts'

export async function fetchProduct(
  id: number,
  routes: CdnRoutes,
  signal: AbortSignal,
): Promise<Product> {
  const base = productBaseUrl(id, routes.photos)
  const response = await fetch(`${base}/${cardPath}`, { signal })

  if (response.status === 404) throw new Error('Карточка не найдена')
  if (!response.ok) throw new Error(`Ошибка загрузки карточки: ${response.status}`)

  const card = parseCard(await response.json(), id)

  return {
    id,
    name: card.name,
    photos: makePhotos(base, card.photoCount, card.bestPhotos),
    hasVideo: card.hasVideo,
    videoBaseUrl: card.hasVideo ? videoBaseUrl(id, routes.video) : undefined,
  }
}
