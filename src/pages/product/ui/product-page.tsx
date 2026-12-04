import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { lazy, Suspense, useState, type FormEvent } from 'react'
import { productQuery } from '../../../entities/product'
import { parseProductId } from '../lib/parse-product-id'

const MediaDialog = lazy(async () => {
  const gallery = await import('../../../widgets/media-gallery')

  return { default: gallery.MediaDialog }
})

export function ProductPage() {
  const [draft, setDraft] = useState('')
  const [productId, setProductId] = useState<number | null>(null)
  const [inputError, setInputError] = useState('')
  const client = useQueryClient()
  const product = useQuery(productQuery(client, productId))

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const id = parseProductId(draft)

    if (id === null) {
      setInputError('Введите положительный числовой артикул')
      return
    }

    setInputError('')
    setProductId(id)
    if (id === productId && product.isError) void product.refetch()
  }

  return (
    <Container maxWidth="md" sx={{ py: 6 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Медиа Wildberries
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Введите артикул, чтобы скачать фотографии архивом или видео в формате MP4.
      </Typography>
      <Box component="form" onSubmit={submit} noValidate>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            label="Артикул"
            value={draft}
            onChange={event => setDraft(event.target.value)}
            error={!!inputError}
            helperText={inputError || 'Например, 604174866'}
            slotProps={{ htmlInput: { inputMode: 'numeric' } }}
            fullWidth
          />
          <Button
            type="submit"
            variant="contained"
            sx={{ minWidth: 180, alignSelf: 'start', py: 2 }}
          >
            Скачать фото
          </Button>
        </Stack>
      </Box>
      {productId !== null && product.isPending && (
        <Box sx={{ mt: 4 }}>
          <CircularProgress aria-label="Загрузка карточки" />
        </Box>
      )}
      {product.error && !product.data && (
        <Alert severity="error" sx={{ mt: 3 }}>
          {product.error.message}. Проверьте артикул и попробуйте ещё раз.
        </Alert>
      )}
      {product.data && (
        <Suspense fallback={<CircularProgress aria-label="Открытие галереи" />}>
          <MediaDialog
            key={product.data.id}
            product={product.data}
            onClose={() => setProductId(null)}
          />
        </Suspense>
      )}
    </Container>
  )
}
