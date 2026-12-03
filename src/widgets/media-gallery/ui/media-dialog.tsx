import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  LinearProgress,
  SvgIcon,
  Typography,
} from '@mui/material'
import { useEffect, useRef, useState } from 'react'
import type { Product } from '../../../entities/product'
import { createPhotoZip, saveZip } from '../../../features/download-photos'
import { createVideo, saveMp4 } from '../../../features/download-video'
import { formatVideoProgress } from '../lib/format-video-progress'
import styles from './media-dialog.module.css'
import { PhotoTile } from './photo-tile'
import { VideoTile } from './video-tile'

type Props = { product: Product, open: boolean, onClose: () => void }

export function MediaDialog({ product, open, onClose }: Props) {
  const [selected, setSelected] = useState(() => new Set(product.photos.map(photo => photo.index)))
  const [progress, setProgress] = useState<number | null>(0)
  const [busy, setBusy] = useState<'photos' | 'video' | null>(null)
  const [status, setStatus] = useState('')
  const [elapsed, setElapsed] = useState(0)
  const [error, setError] = useState('')
  const controller = useRef<AbortController | null>(null)

  useEffect(() => () => controller.current?.abort(), [])

  useEffect(() => {
    if (busy !== 'video') return

    const startedAt = Date.now()
    const timer = window.setInterval(() => setElapsed(
      Math.floor((Date.now() - startedAt) / 1000)), 1000)

    return () => window.clearInterval(timer)
  }, [busy])

  function close() {
    controller.current?.abort()
    onClose()
  }

  function toggle(index: number) {
    setSelected(current => {
      const next = new Set(current)

      if (next.has(index)) next.delete(index)
      else next.add(index)

      return next
    })
  }

  function toggleAll() {
    setSelected(selected.size === product.photos.length
      ? new Set() : new Set(product.photos.map(photo => photo.index)))
  }

  async function download() {
    const abort = new AbortController()

    controller.current = abort
    setBusy('photos')
    setError('')
    setProgress(0)
    setStatus('Загружаем фотографии')

    try {
      const photos = product.photos.filter(photo => selected.has(photo.index))
      const zip = await createPhotoZip(photos, abort.signal,
        (done, total) => {
          setProgress(Math.round(done / total * 100))
          setStatus(`Загружено ${done} из ${total} фото`)
        })

      if (!abort.signal.aborted) {
        setStatus('Подготавливаем ZIP-архив')
        saveZip(zip, product.id)
      }
    } catch (cause) {
      if (!abort.signal.aborted) {
        setError(cause instanceof Error ? cause.message : 'Не удалось скачать фотографии')
      }
    } finally {
      if (controller.current === abort) controller.current = null
      setBusy(null)
    }
  }

  async function downloadVideo() {
    if (!product.videoBaseUrl) return

    const abort = new AbortController()

    controller.current = abort
    setBusy('video')
    setError('')
    setProgress(null)
    setStatus('Ищем доступное качество видео')
    setElapsed(0)

    try {
      const { blob, quality } = await createVideo(product.videoBaseUrl, abort.signal,
        event => {
          const update = formatVideoProgress(event)

          setProgress(update.percent)
          setStatus(update.status)
        })

      if (!abort.signal.aborted) saveMp4(blob, product.id, quality)
    } catch (cause) {
      if (!abort.signal.aborted) {
        setError(cause instanceof Error ? cause.message : 'Не удалось скачать видео')
      }
    } finally {
      if (controller.current === abort) controller.current = null
      setBusy(null)
    }
  }

  return (
    <Dialog open={open} onClose={close} fullWidth maxWidth="lg" aria-labelledby="media-title"
      slotProps={{ paper: { sx: { m: { xs: 1, sm: 4 }, overflow: 'hidden',
        maxHeight: { xs: 'calc(100dvh - 16px)', sm: 'calc(100dvh - 64px)' },
        width: { xs: 'calc(100% - 16px)', sm: 'calc(100% - 64px)' } } } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pr: 1 }}>
        <DialogTitle id="media-title">
          Медиа <a
              href={`https://www.wildberries.ru/catalog/${product.id}/detail.aspx`}
              target="_blank"
              rel="noopener noreferrer"
          >
            товара {product.id}
          </a>
        </DialogTitle>
        <IconButton onClick={close} aria-label="Закрыть">
          <SvgIcon>
            <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" />
          </SvgIcon>
        </IconButton>
      </Box>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', minHeight: 0,
        overflow: 'hidden', pt: 0, px: { xs: 1.5, sm: 3 } }}>
        <Typography variant="body2" sx={{ mb: 2 }}>{product.name}</Typography>
        <div className={styles.columns}>
          <section className={styles.column} aria-labelledby="gallery-photos">
            <header>
              <Typography id="gallery-photos" variant="h6" component="h3">Фото</Typography>
              {product.photos.length > 0 && (
                <FormControlLabel
                  control={<Checkbox checked={selected.size === product.photos.length}
                    indeterminate={selected.size > 0 && selected.size < product.photos.length}
                    onChange={toggleAll} />}
                  label={`Выбрано ${selected.size} из ${product.photos.length}`}
                />
              )}
            </header>
            <div className={styles.cards}>
              {product.photos.length ? (
                <div className={styles.photoGrid}>
                  {product.photos.map(photo => (
                    <PhotoTile key={photo.index} photo={photo}
                      selected={selected.has(photo.index)} onToggle={toggle} />
                  ))}
                </div>
              ) : <Typography variant="body2">У товара нет фотографий</Typography>}
            </div>
            <div className={styles.actions}>
              <Button variant="contained" onClick={download} disabled={!selected.size || !!busy}>
                {busy === 'photos' ? `Фото ${progress ?? 0}%` : 'Скачать фото'}
              </Button>
            </div>
          </section>
          <Box component="section" aria-labelledby="gallery-video"
            className={styles.column}
            sx={{ borderLeft: 1, borderColor: 'divider', pl: { xs: 1.5, sm: 3 } }}>
            <Typography id="gallery-video" variant="h6" component="h3" sx={{ mb: 1 }}>
              Видео
            </Typography>
            <div className={styles.cards}>
              {product.videoBaseUrl ? <VideoTile base={product.videoBaseUrl}
                  thumbnail={product.photos[0]?.thumbnail} />
                : <Typography variant="body2">
                    {product.hasVideo ? 'Не удалось определить адрес видео на CDN.'
                      : 'У товара нет видео'}
                  </Typography>}
            </div>
            <div className={styles.actions}>
              <Button onClick={downloadVideo} disabled={!product.videoBaseUrl || !!busy}>
                {busy === 'video' ? 'Скачивается видео…' : product.hasVideo
                  ? 'Скачать видео' : 'Видео отсутствует'}
              </Button>
            </div>
          </Box>
        </div>
        {busy && (
          <>
            <LinearProgress variant={progress === null ? 'indeterminate' : 'determinate'}
              value={progress ?? undefined} sx={{ mt: 2, flexShrink: 0 }} />
            <Typography component="output" variant="body2" aria-live="polite"
              sx={{ mt: 1, flexShrink: 0 }}>
              {status}{busy === 'video' ? ` · прошло ${elapsed} с` : ''}
            </Typography>
          </>
        )}
        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
      </DialogContent>
    </Dialog>
  )
}
