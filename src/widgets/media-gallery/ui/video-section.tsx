import { Box, Button, Typography } from '@mui/material'
import type { Product } from '../../../entities/product'
import type { DownloadState } from '../model/download-state'
import styles from './media-dialog.module.css'
import { VideoTile } from './video-tile'

type Props = {
  product: Product
  download: DownloadState
  onDownload: () => void
}

export function VideoSection({ product, download, onDownload }: Props) {
  const { hasVideo, videoBaseUrl } = product
  const busy = download.kind === 'photos' || download.kind === 'video'
  const label = hasVideo ? 'Скачать видео' : 'Видео отсутствует'

  return (
    <Box
      component="section"
      aria-labelledby="gallery-video"
      className={styles.column}
      sx={{ borderLeft: 1, borderColor: 'divider', pl: { xs: 1.5, sm: 3 } }}
    >
      <Typography id="gallery-video" variant="h6" component="h3" sx={{ mb: 1 }}>
        Видео
      </Typography>
      <div className={styles.cards}>
        {videoBaseUrl ? (
          <VideoTile base={videoBaseUrl} thumbnail={product.photos[0]?.thumbnail} />
        ) : (
          <Typography variant="body2">
            {hasVideo ? 'Не удалось определить адрес видео на CDN.' : 'У товара нет видео'}
          </Typography>
        )}
      </div>
      <div className={styles.actions}>
        <Button onClick={onDownload} disabled={!videoBaseUrl || busy}>
          {download.kind === 'video' ? 'Скачивается видео…' : label}
        </Button>
      </div>
    </Box>
  )
}
