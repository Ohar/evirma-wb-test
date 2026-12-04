import { fetchVideoPlaylist } from '../../../entities/product'
import type { VideoProgress } from '../model/progress'
import type { VideoWorkerReply } from '../model/worker'

export async function createVideo(
  base: string,
  signal: AbortSignal,
  onProgress: (progress: VideoProgress) => void,
): Promise<{ blob: Blob, quality: string }> {
  const playlist = await fetchVideoPlaylist(base, signal, quality =>
    onProgress({ stage: 'checking', quality }))

  signal.throwIfAborted()
  const worker = new Worker(new URL('./video.worker.ts', import.meta.url), { type: 'module' })
  const listeners = new AbortController()

  try {
    const blob = await new Promise<Blob>((resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), { signal: listeners.signal })
      worker.onerror = () => reject(new Error('Не удалось выполнить сборку видео'))
      worker.onmessageerror = () => reject(new Error('Не удалось получить результат сборки видео'))
      worker.onmessage = ({ data }: MessageEvent<VideoWorkerReply>) => {
        if (data.type === 'progress') onProgress(data.progress)
        else if (data.type === 'complete') resolve(data.blob)
        else reject(new Error(data.message))
      }
      worker.postMessage(playlist)
    })

    onProgress({ stage: 'saving', quality: playlist.quality })
    return { blob, quality: playlist.quality }
  } finally {
    listeners.abort()
    worker.terminate()
  }
}
