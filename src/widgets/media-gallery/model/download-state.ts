export type DownloadProgress = {
  percent: number | null
  status: string
}

export type DownloadState =
  | { kind: 'idle' }
  | { kind: 'error', message: string }
  | { kind: 'photos' | 'video', progress: DownloadProgress }

export type DownloadTask = (
  signal: AbortSignal,
  report: (progress: DownloadProgress) => void,
) => Promise<void>
