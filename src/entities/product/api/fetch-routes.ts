import { hostPattern, upstreamsUrl } from './config.ts'
import type { CdnRoutes, HostRange } from '../model/types'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isHostRange(value: unknown): value is HostRange {
  return isRecord(value) && typeof value.host === 'string' &&
    hostPattern.test(value.host) && Number.isInteger(value.vol_range_from) &&
    Number.isInteger(value.vol_range_to)
}

function parseRangeMap(value: unknown): HostRange[] {
  const map = value
  const entry = Array.isArray(map) && map.find(isRecord)

  if (!isRecord(entry) || entry.method !== 'range' || !Array.isArray(entry.hosts) ||
    !entry.hosts.length || !entry.hosts.every(isHostRange)) {
    return []
  }

  return entry.hosts
}

export async function fetchRoutes(): Promise<CdnRoutes> {
  const response = await fetch(upstreamsUrl)

  if (!response.ok) throw new Error('Не удалось загрузить карту CDN Wildberries')

  const payload: unknown = await response.json()
  const origin = isRecord(payload) && payload.origin

  if (!isRecord(origin)) throw new Error('Карта CDN имеет неизвестный формат')

  const photos = parseRangeMap(origin.mediabasket_route_map)

  if (!photos.length) throw new Error('Карта CDN фотографий имеет неизвестный формат')

  return {
    photos,
    video: parseRangeMap(origin.videonme_route_map),
  }
}
