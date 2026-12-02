import { Box, Checkbox } from '@mui/material'
import { useState } from 'react'
import type { Photo } from '../../../entities/product'

type Props = {
  photo: Photo
  selected: boolean
  onToggle: (index: number) => void
}

export function PhotoTile({ photo, selected, onToggle }: Props) {
  const [source, setSource] = useState(photo.thumbnail)

  return (
    <Box
      component="label"
      sx={{ display: 'block', position: 'relative', cursor: 'pointer',
        border: 3, borderColor: selected ? 'primary.main' : 'transparent', borderRadius: 1 }}
    >
      <Checkbox
        checked={selected}
        onChange={() => onToggle(photo.index)}
        slotProps={{ input: { 'aria-label': `Выбрать фото ${photo.index}` } }}
        sx={{ position: 'absolute', zIndex: 1, top: 0, left: 0,
          color: 'white', bgcolor: 'rgba(0,0,0,.35)', borderRadius: 1 }}
      />
      <Box
        component="img"
        src={source}
        alt={`Фото товара ${photo.index}`}
        loading="lazy"
        onError={() => {
          if (source !== photo.fallbackThumbnail) setSource(photo.fallbackThumbnail)
        }}
        sx={{ width: '100%', aspectRatio: '3 / 4', objectFit: 'contain', display: 'block' }}
      />
    </Box>
  )
}
