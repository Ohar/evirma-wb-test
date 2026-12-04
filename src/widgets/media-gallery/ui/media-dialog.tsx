import {
  Box,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  SvgIcon,
  Typography,
} from '@mui/material'
import type { Product } from '../../../entities/product'
import { useMediaDownload } from '../model/use-media-download'
import { DownloadStatus } from './download-status'
import { galleryStyles } from './gallery-styles'
import styles from './media-dialog.module.css'
import { PhotoSection } from './photo-section'
import { VideoSection } from './video-section'

type Props = {
  product: Product
  onClose: () => void
}

export function MediaDialog({ product, onClose }: Props) {
  const { state, cancel, downloadPhotos, downloadVideo } = useMediaDownload(product)

  function close() {
    cancel()
    onClose()
  }

  return (
    <Dialog
      open
      onClose={close}
      fullWidth
      maxWidth="lg"
      aria-labelledby="media-title"
      slotProps={{ paper: { sx: galleryStyles.dialogPaper } }}
    >
      <Box sx={galleryStyles.dialogHeader}>
        <DialogTitle id="media-title">
          Медиа{' '}
          <a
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
      <DialogContent sx={galleryStyles.dialogContent}>
        <Typography variant="body2" sx={{ mb: 2 }}>{product.name}</Typography>
        <div className={styles.columns}>
          <PhotoSection photos={product.photos} download={state} onDownload={downloadPhotos} />
          <VideoSection product={product} download={state} onDownload={downloadVideo} />
        </div>
        <DownloadStatus state={state} />
      </DialogContent>
    </Dialog>
  )
}
