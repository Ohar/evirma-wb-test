import { frameTimeoutMs, posterMaxEdge } from './config'

export async function captureVideoFrame(clip: Blob, signal: AbortSignal): Promise<string> {
  signal.throwIfAborted()
  const video = document.createElement('video')
  const url = URL.createObjectURL(clip)
  const deadline = AbortSignal.any([signal, AbortSignal.timeout(frameTimeoutMs)])

  video.muted = true
  video.playsInline = true
  video.preload = 'auto'

  try {
    await new Promise<void>((resolve, reject) => {
      deadline.onabort = () => reject(deadline.reason)
      video.onerror = () => reject(new Error('Не удалось прочитать кадр видео'))
      video.onseeked = () => resolve()
      video.onloadeddata = () => {
        // Skip a possible blank opening frame without seeking outside the short clip.
        const time = Math.min(0.3, video.duration / 2)

        if (Number.isFinite(time) && time > 0) video.currentTime = time
        else resolve()
      }
      video.src = url
    })
    const scale = Math.min(1, posterMaxEdge / Math.max(video.videoWidth, video.videoHeight))
    const canvas = document.createElement('canvas')

    canvas.width = Math.max(1, Math.round(video.videoWidth * scale))
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale))
    const context = canvas.getContext('2d')

    if (!context || !video.videoWidth) throw new Error('Кадр видео недоступен')
    context.drawImage(video, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.82)
  } finally {
    deadline.onabort = null
    video.onloadeddata = null
    video.onseeked = null
    video.onerror = null
    video.removeAttribute('src')
    video.load()
    URL.revokeObjectURL(url)
  }
}
