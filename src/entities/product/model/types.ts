export type HostRange = {
  host: string
  vol_range_from: number
  vol_range_to: number
}

export type CdnRoutes = {
  photos: HostRange[]
  video: HostRange[]
}

export type Photo = {
  index: number
  thumbnail: string
  fallbackThumbnail: string
  sources: string[]
}

export type Product = {
  id: number
  name: string
  photos: Photo[]
  hasVideo: boolean
  videoBaseUrl?: string
}
