import type { VideoProgress } from './progress'

export type VideoJob = { quality: string, segments: string[] }

export type VideoWorkerReply =
  | { type: 'progress', progress: VideoProgress }
  | { type: 'complete', blob: Blob }
  | { type: 'error', message: string }
