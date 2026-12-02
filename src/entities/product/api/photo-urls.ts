import type { HostRange, Photo } from '../model/types'

export function productBaseUrl(id: number, routes: HostRange[]): string {
  const vol = Math.floor(id / 100000)
  const part = Math.floor(id / 1000)
  const route = routes.find(({ vol_range_from, vol_range_to }) =>
    vol >= vol_range_from && vol <= vol_range_to)

  if (!route) throw new Error('Для артикула нет адреса CDN')

  return `https://${route.host}/vol${vol}/part${part}/${id}`
}

export function videoBaseUrl(id: number, routes: HostRange[]): string {
  const vol = id % 144
  const part = Math.floor(id / 10000)
  const route = routes.find(({ vol_range_from, vol_range_to }) =>
    vol >= vol_range_from && vol <= vol_range_to)

  if (!route) throw new Error('Для видео нет адреса CDN')

  return `https://${route.host}/vol${vol}/part${part}/${id}`
}

export function makePhotos(base: string, count: number, best: number[]): Photo[] {
  const bestSet = new Set(best)

  return Array.from({ length: count }, (_, offset) => {
    const index = offset + 1

    const image = (size: string) => `${base}/images/${size}/${index}.webp`

    return {
      index,
      thumbnail: image('c246x328'),
      fallbackThumbnail: image('big'),
      sources: bestSet.has(index) ? [image('hq'), image('big')] : [image('big')],
    }
  })
}
