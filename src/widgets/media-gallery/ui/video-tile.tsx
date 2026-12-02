import { Box, Button, CircularProgress, SvgIcon, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { fetchVideoPreview } from '../../../entities/product'

export function VideoTile({ base, thumbnail }: { base: string, thumbnail?: string }) {
  const [failedThumbnail, setFailedThumbnail] = useState<string>()
  const cover = thumbnail !== failedThumbnail ? thumbnail : undefined
  const preview = useQuery({
    queryKey: ['wb-video-preview', base],
    queryFn: ({ signal }) => fetchVideoPreview(base, signal),
    enabled: !cover,
    retry: false,
  })
  const source = cover ?? preview.data

  return (
    <Box sx={{ position: 'relative', display: 'grid', placeItems: 'center', width: '100%',
      maxWidth: 220, aspectRatio: '3 / 4', bgcolor: 'action.hover', overflow: 'hidden',
      borderRadius: 1 }}>
      {source ? (
        <Box component="img" src={source} alt="Превью видео товара"
          onError={cover ? () => setFailedThumbnail(cover) : undefined}
          sx={{ width: '100%', height: '100%', objectFit: 'contain' }} />
      ) : preview.isFetching ? (
        <CircularProgress size={24} aria-label="Загрузка кадра видео" />
      ) : (
        <Box sx={{ textAlign: 'center', px: 1 }}>
          <Typography component="output" sx={{ display: 'block' }} variant="body2">
            Превью недоступно
          </Typography>
          <Button size="small" onClick={() => void preview.refetch()}>Повторить</Button>
        </Box>
      )}
      <Box aria-hidden="true" sx={{ position: 'absolute', top: 6, right: 6, display: 'grid',
        placeItems: 'center', width: 32, height: 32, borderRadius: 1,
        color: 'white', bgcolor: 'rgba(0,0,0,.78)', pointerEvents: 'none' }}>
        <SvgIcon fontSize="small">
          <circle cx="6.5" cy="6.5" r="3.5" />
          <circle cx="14" cy="6" r="4" />
          <path d="M3 11h12a1 1 0 0 1 1 1v2l6-3v10l-6-3v2a1 1 0 0 1-1 1H3z" />
        </SvgIcon>
      </Box>
    </Box>
  )
}
