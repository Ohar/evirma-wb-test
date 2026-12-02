import { fetchVideoPlaylist } from '../../../entities/product'
import { transmuxVideo } from '../../../shared/lib/mp4'
import { fetchSegments } from './fetch-segments'
import type { VideoProgress } from '../model/progress'

export async function createVideo(
  base: string,
  signal: AbortSignal,
  onProgress: (progress: VideoProgress) => void,
): Promise<{ blob: Blob, quality: string }> {
  const playlist = await fetchVideoPlaylist(base, signal, quality =>
    onProgress({ stage: 'checking', quality }))
  const segments = await fetchSegments(playlist.segments, signal,
    (index, count, loadedBytes, totalBytes) => onProgress({
      stage: 'downloading', quality: playlist.quality,
      index, count, loadedBytes, totalBytes,
    }))

  onProgress({ stage: 'converting', quality: playlist.quality })

  const blob = await transmuxVideo(segments, signal)

  onProgress({ stage: 'saving', quality: playlist.quality })

  return { blob, quality: playlist.quality }
}
