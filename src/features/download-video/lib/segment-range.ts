import { minValidatorAgeMs, tsPacketBytes } from './config.ts'

export function contentLength(headers: Headers): number | null {
  const raw = headers.get('content-length')
  const size = Number(raw)

  return raw !== null && Number.isSafeInteger(size) && size >= 0 ? size : null
}

export function rangeValidator(headers: Headers): string | null {
  const tag = headers.get('etag')

  if (tag !== null) return tag.startsWith('"') && tag.endsWith('"') ? tag : null
  const modified = headers.get('last-modified')
  const date = headers.get('date')
  const received = date === null ? Date.now() : Date.parse(date)

  return modified && received - Date.parse(modified) >= minValidatorAgeMs ? modified : null
}

export function resumeRange(
  chunks: Uint8Array[], loaded: number, total: number | null, validator: string | null,
) {
  if (total === null || !validator || loaded <= tsPacketBytes || loaded >= total) return null
  // Keep one packet at the join, including when it spans several network chunks.
  const overlap = new Uint8Array(tsPacketBytes)
  let end = overlap.length
  for (let index = chunks.length - 1; end > 0; index--) {
    const tail = chunks[index].subarray(-end)

    end -= tail.length
    overlap.set(tail, end)
  }

  return { offset: loaded - overlap.length, overlap, total, validator }
}

export function matchesTail(headers: Headers, offset: number, total: number, validator: string) {
  if (rangeValidator(headers) !== validator) return false
  const range = headers.get('content-range')
  const length = contentLength(headers)

  if (length !== null && length !== total - offset) return false
  // WB can hide Content-Range via CORS. Also verify the overlap in the body.
  if (range === null) return length === total - offset

  return range === `bytes ${offset}-${total - 1}/${total}`
}
