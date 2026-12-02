import { fetchVideoPlaylist } from '../../../entities/product'
import { transmuxVideo } from '../../../shared/lib/mp4'
import { fetchSegments } from './fetch-segments'

export async function createVideo(
  base: string,
  signal: AbortSignal,
  onProgress: (completed: number, total: number) => void,
): Promise<{ blob: Blob, quality: string }> {
  const playlist = await fetchVideoPlaylist(base, signal)
  const segments = await fetchSegments(playlist.segments, signal, onProgress)
  const blob = await transmuxVideo(segments, signal)

  return { blob, quality: playlist.quality }
}
