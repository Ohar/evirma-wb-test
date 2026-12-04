import { useEffect, useRef, useState } from 'react'
import type { Photo, Product } from '../../../entities/product'
import { createPhotoZip, saveZip } from '../../../features/download-photos'
import { createVideo, saveMp4 } from '../../../features/download-video'
import { formatVideoProgress } from '../lib/format-video-progress'
import type { DownloadProgress, DownloadState, DownloadTask } from './download-state'

export function useMediaDownload(product: Product) {
  const [state, setState] = useState<DownloadState>({ kind: 'idle' })
  const active = useRef<AbortController | null>(null)

  function cancel() {
    active.current?.abort()
  }

  useEffect(() => cancel, [])

  async function run(kind: 'photos' | 'video', initial: DownloadProgress, task: DownloadTask) {
    if (active.current) return
    const controller = new AbortController()
    const { signal } = controller

    function report(progress: DownloadProgress) {
      if (!signal.aborted) setState({ kind, progress })
    }

    active.current = controller
    report(initial)
    try {
      await task(signal, report)
      if (!signal.aborted) setState({ kind: 'idle' })
    } catch (cause) {
      if (!signal.aborted) {
        const message = cause instanceof Error ? cause.message : 'Ошибка скачивания'

        setState({ kind: 'error', message })
      }
    } finally {
      active.current = null
    }
  }

  function downloadPhotos(photos: Photo[]) {
    return run('photos', { percent: 0, status: 'Загружаем фотографии' }, async (signal, report) => {
      const zip = await createPhotoZip(photos, signal, (done, total) => {
        report({
          percent: Math.round(done / total * 100),
          status: `Загружено ${done} из ${total} фото`,
        })
      })

      signal.throwIfAborted()
      saveZip(zip, product.id)
    })
  }

  function downloadVideo() {
    const base = product.videoBaseUrl

    if (!base) return
    const initial = { percent: null, status: 'Ищем доступное качество видео' }

    return run('video', initial, async (signal, report) => {
      const { blob, quality } = await createVideo(base, signal, event => {
        report(formatVideoProgress(event))
      })

      signal.throwIfAborted()
      saveMp4(blob, product.id, quality)
    })
  }

  return { state, cancel, downloadPhotos, downloadVideo }
}
