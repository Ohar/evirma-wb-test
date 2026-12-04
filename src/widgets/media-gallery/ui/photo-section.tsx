import { Button, Checkbox, FormControlLabel, Typography } from '@mui/material'
import { useState } from 'react'
import type { Photo } from '../../../entities/product'
import type { DownloadState } from '../model/download-state'
import styles from './media-dialog.module.css'
import { PhotoTile } from './photo-tile'

type Props = {
  photos: Photo[]
  download: DownloadState
  onDownload: (photos: Photo[]) => void
}

export function PhotoSection({ photos, download, onDownload }: Props) {
  const [excluded, setExcluded] = useState<Set<number>>(() => new Set())
  const selected = photos.filter(photo => !excluded.has(photo.index))
  const allSelected = selected.length === photos.length
  const saving = download.kind === 'photos'
  const busy = saving || download.kind === 'video'

  function toggle(index: number) {
    setExcluded(current => {
      const next = new Set(current)

      if (next.has(index)) next.delete(index)
      else next.add(index)

      return next
    })
  }

  function toggleAll() {
    setExcluded(allSelected ? new Set(photos.map(photo => photo.index)) : new Set())
  }

  return (
    <section className={styles.column} aria-labelledby="gallery-photos">
      <header>
        <Typography id="gallery-photos" variant="h6" component="h3">Фото</Typography>
        {photos.length > 0 && (
          <FormControlLabel
            control={
              <Checkbox
                checked={allSelected}
                indeterminate={selected.length > 0 && !allSelected}
                disabled={saving}
                onChange={toggleAll}
              />
            }
            label={`Выбрано ${selected.length} из ${photos.length}`}
          />
        )}
      </header>
      <div className={styles.cards}>
        {photos.length > 0 ? (
          <div className={styles.photoGrid}>
            {photos.map(photo => (
              <PhotoTile
                key={photo.index}
                photo={photo}
                selected={!excluded.has(photo.index)}
                disabled={saving}
                onToggle={toggle}
              />
            ))}
          </div>
        ) : (
          <Typography variant="body2">У товара нет фотографий</Typography>
        )}
      </div>
      <div className={styles.actions}>
        <Button
          variant="contained"
          onClick={() => onDownload(selected)}
          disabled={selected.length === 0 || busy}
        >
          {saving ? `Фото ${download.progress.percent}%` : 'Скачать фото'}
        </Button>
      </div>
    </section>
  )
}
