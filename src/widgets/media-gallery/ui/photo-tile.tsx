import { Box, Checkbox } from '@mui/material'
import { useState } from 'react'
import type { Photo } from '../../../entities/product'
import { galleryStyles } from './gallery-styles'

type Props = {
  photo: Photo
  selected: boolean
  disabled: boolean
  onToggle: (index: number) => void
}

export function PhotoTile({ photo, selected, disabled, onToggle }: Props) {
  const [failedThumbnail, setFailedThumbnail] = useState<string>()
  const useFallback = failedThumbnail === photo.thumbnail

  return (
    <Box
      component="label"
      sx={[galleryStyles.photoTile, selected && { borderColor: 'primary.main' }]}
    >
      <Checkbox
        checked={selected}
        disabled={disabled}
        onChange={() => onToggle(photo.index)}
        slotProps={{ input: { 'aria-label': `Выбрать фото ${photo.index}` } }}
        sx={galleryStyles.photoCheckbox}
      />
      <Box
        component="img"
        src={useFallback ? photo.fallbackThumbnail : photo.thumbnail}
        alt={`Фото товара ${photo.index}`}
        loading="lazy"
        onError={useFallback ? undefined : () => setFailedThumbnail(photo.thumbnail)}
        sx={galleryStyles.photoImage}
      />
    </Box>
  )
}
