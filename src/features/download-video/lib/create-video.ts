import { fetchPlaylist } from './fetch-playlist'
import { fetchSegments } from './fetch-segments'
import { transmuxVideo } from './transmux-video'

export async function createVideo(
  base: string,
  signal: AbortSignal,
  onProgress: (completed: number, total: number) => void,
): Promise<{ blob: Blob, quality: string }> {
  const playlist = await fetchPlaylist(base, signal)
  const segments = await fetchSegments(playlist.segments, signal, onProgress)
  const blob = await transmuxVideo(segments, signal)

  return { blob, quality: playlist.quality }
}
