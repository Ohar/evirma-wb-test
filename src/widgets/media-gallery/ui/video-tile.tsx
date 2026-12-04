import { Box, Button, CircularProgress, SvgIcon, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { videoPreviewQuery } from '../../../entities/product'
import { galleryStyles } from './gallery-styles'

type Props = {
  base: string
  thumbnail?: string
}

function VideoCover({ base, thumbnail }: Props) {
  const [failedThumbnail, setFailedThumbnail] = useState<string>()
  const cover = thumbnail !== failedThumbnail ? thumbnail : undefined
  const preview = useQuery({ ...videoPreviewQuery(base), enabled: !cover })
  const source = cover ?? preview.data

  if (source) {
    return (
      <Box
        component="img"
        src={source}
        alt="Превью видео товара"
        onError={cover ? () => setFailedThumbnail(cover) : undefined}
        sx={{ width: '100%', height: '100%', objectFit: 'contain' }}
      />
    )
  }

  if (preview.isFetching) return <CircularProgress size={24} aria-label="Загрузка кадра видео" />

  return (
    <Box sx={{ textAlign: 'center', px: 1 }}>
      <Typography component="output" sx={{ display: 'block' }} variant="body2">
        Превью недоступно
      </Typography>
      <Button size="small" onClick={() => void preview.refetch()}>Повторить</Button>
    </Box>
  )
}

export function VideoTile(props: Props) {
  return (
    <Box sx={galleryStyles.videoTile}>
      <VideoCover {...props} />
      <Box aria-hidden="true" sx={galleryStyles.videoBadge}>
        <SvgIcon fontSize="small">
          <circle cx="6.5" cy="6.5" r="3.5" />
          <circle cx="14" cy="6" r="4" />
          <path d="M3 11h12a1 1 0 0 1 1 1v2l6-3v10l-6-3v2a1 1 0 0 1-1 1H3z" />
        </SvgIcon>
      </Box>
    </Box>
  )
}
