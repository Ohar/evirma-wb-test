import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  LinearProgress,
  Typography,
} from '@mui/material'
import { useEffect, useRef, useState } from 'react'
import type { Product } from '../../../entities/product'
import { createPhotoZip, saveZip } from '../../../features/download-photos'
import { createVideo, saveMp4 } from '../../../features/download-video'
import { PhotoTile } from './photo-tile'

type Props = { product: Product, open: boolean, onClose: () => void }

export function MediaDialog({ product, open, onClose }: Props) {
  const [selected, setSelected] = useState(() => new Set(product.photos.map(photo => photo.index)))
  const [progress, setProgress] = useState(0)
  const [busy, setBusy] = useState<'photos' | 'video' | null>(null)
  const [error, setError] = useState('')
  const controller = useRef<AbortController | null>(null)

  useEffect(() => () => controller.current?.abort(), [])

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

    try {
      const photos = product.photos.filter(photo => selected.has(photo.index))
      const zip = await createPhotoZip(photos, abort.signal,
        (done, total) => setProgress(Math.round(done / total * 100)))

      if (!abort.signal.aborted) saveZip(zip, product.id)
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
    setProgress(0)

    try {
      const { blob, quality } = await createVideo(product.videoBaseUrl, abort.signal,
        (done, total) => setProgress(Math.round(done / total * 100)))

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
    <Dialog open={open} onClose={close} fullWidth maxWidth="lg" aria-labelledby="photos-title">
      <DialogTitle id="photos-title">Медиа товара {product.id}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ mb: 1 }}>{product.name}</Typography>
        {product.photos.length ? (
          <FormControlLabel
            control={<Checkbox checked={selected.size === product.photos.length}
              indeterminate={selected.size > 0 && selected.size < product.photos.length}
              onChange={toggleAll} />}
            label={`Выбрано ${selected.size} из ${product.photos.length}`}
          />
        ) : <Alert severity="info">У товара нет фотографий</Alert>}
        <Box sx={{ display: 'grid', gap: 1, mt: 1,
          gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))' }}>
          {product.photos.map(photo => (
            <PhotoTile key={photo.index} photo={photo}
              selected={selected.has(photo.index)} onToggle={toggle} />
          ))}
        </Box>
        {busy && <LinearProgress variant="determinate" value={progress} sx={{ mt: 2 }} />}
        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={close}>Закрыть</Button>
        <Button onClick={downloadVideo} disabled={!product.hasVideo || !!busy}>
          {busy === 'video' ? `Видео ${progress}%` : product.hasVideo
            ? 'Скачать видео MP4' : 'Видео отсутствует'}
        </Button>
        <Button variant="contained" onClick={download} disabled={!selected.size || !!busy}>
          {busy === 'photos' ? `Фото ${progress}%` : 'Скачать фото ZIP'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
