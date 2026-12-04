import { createMp4Writer } from '../../../shared/lib/mp4'
import type { VideoJob, VideoWorkerReply } from '../model/worker'
import { maxVideoBytes, progressIntervalMs } from './config'
import { fetchSegment } from './fetch-segment'

function send(message: VideoWorkerReply) {
  self.postMessage(message)
}

async function assemble({ segments, quality }: VideoJob) {
  const writer = await createMp4Writer()
  const controller = new AbortController()
  let remaining = maxVideoBytes

  function download(index: number) {
    let nextUpdate = 0
    let lastAttempt = 0

    return fetchSegment(segments[index], remaining, controller.signal, (loaded, total, attempt) => {
      const now = performance.now()

      if (now < nextUpdate && loaded !== total && attempt === lastAttempt) return
      nextUpdate = now + progressIntervalMs
      lastAttempt = attempt
      send({ type: 'progress', progress: {
        stage: 'downloading', quality, index: index + 1, count: segments.length,
        loadedBytes: loaded, totalBytes: total, attempt,
      } })
    })
  }

  let pending = download(0)
  try {
    for (let index = 0; index < segments.length; index++) {
      const bytes = await pending

      remaining -= bytes.byteLength
      if (index + 1 < segments.length) pending = download(index + 1)
      else send({ type: 'progress', progress: { stage: 'converting', quality } })
      writer.append(bytes)
    }

    return writer.finish()
  } finally {
    controller.abort()
    // A failed append can leave the next segment's network request outstanding.
    await pending.catch(() => {})
  }
}

self.onmessage = async ({ data }: MessageEvent<VideoJob>) => {
  try {
    const blob = await assemble(data)

    send({ type: 'complete', blob })
  } catch (error) {
    send({ type: 'error', message: error instanceof Error ? error.message : 'Ошибка сборки MP4' })
  }
}
