import type { VideoProgress } from '../../../features/download-video'
import { bytesPerMiB } from '../config/units'

function formatSize(bytes: number): string {
  return `${(bytes / bytesPerMiB).toFixed(1)} МиБ`
}

export function formatVideoProgress(event: VideoProgress): {
  percent: number | null
  status: string
} {
  if (event.stage === 'checking') {
    return { percent: null, status: `Проверяем качество ${event.quality}` }
  }

  if (event.stage === 'converting') {
    return { percent: 95, status: `Собираем MP4 из сегментов (${event.quality})` }
  }

  if (event.stage === 'saving') {
    return { percent: 99, status: 'Подготавливаем скачивание MP4' }
  }

  const { index, count, loadedBytes, totalBytes } = event
  const prefix = `Загружаем сегмент ${index} из ${count}`

  if (totalBytes === null) {
    const detail = loadedBytes ? `получено ${formatSize(loadedBytes)}` : 'ожидаем ответ CDN'

    return { percent: null, status: `${prefix}: ${detail}` }
  }

  const fraction = Math.min(loadedBytes / totalBytes, 1)
  const percent = Math.round(((index - 1 + fraction) / count) * 95)

  return {
    percent,
    status: `${prefix}: ${formatSize(loadedBytes)} из ${formatSize(totalBytes)}`,
  }
}
