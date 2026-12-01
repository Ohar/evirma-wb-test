import { hostPattern, upstreamsUrl } from './config'
import type { HostRange } from '../model/types'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isHostRange(value: unknown): value is HostRange {
  return isRecord(value) && typeof value.host === 'string' &&
    hostPattern.test(value.host) && Number.isInteger(value.vol_range_from) &&
    Number.isInteger(value.vol_range_to)
}

export async function fetchRoutes(): Promise<HostRange[]> {
  const response = await fetch(upstreamsUrl)

  if (!response.ok) throw new Error('Не удалось загрузить карту CDN Wildberries')

  const payload: unknown = await response.json()
  const origin = isRecord(payload) && payload.origin
  const map = isRecord(origin) && origin.mediabasket_route_map
  const entry = Array.isArray(map) && map.find(isRecord)

  if (!isRecord(entry) || entry.method !== 'range' || !Array.isArray(entry.hosts) ||
    !entry.hosts.length || !entry.hosts.every(isHostRange)) {
    throw new Error('Карта CDN имеет неизвестный формат')
  }

  return entry.hosts
}
