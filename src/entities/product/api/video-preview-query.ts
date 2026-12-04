import { queryOptions } from '@tanstack/react-query'
import { fetchVideoPreview } from './fetch-video-preview'

export function videoPreviewQuery(base: string) {
  return queryOptions({
    queryKey: ['wb-video-preview', base],
    queryFn: ({ signal }) => fetchVideoPreview(base, signal),
    retry: false,
  })
}
