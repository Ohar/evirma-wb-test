export type VideoProgress =
  | { stage: 'checking', quality: string }
  | {
    stage: 'downloading'
    quality: string
    index: number
    count: number
    attempt: number
    loadedBytes: number
    totalBytes: number | null
  }
  | { stage: 'converting', quality: string }
  | { stage: 'saving', quality: string }
