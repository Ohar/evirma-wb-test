import { Alert, Box, Button, CircularProgress, Container, Stack,
  TextField, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { lazy, Suspense, useState, type FormEvent } from 'react'
import { fetchProduct, fetchRoutes } from '../../../entities/product'

const MediaDialog = lazy(async () => {
  const gallery = await import('../../../widgets/media-gallery')

  return { default: gallery.MediaDialog }
})

export function ProductPage() {
  const [draft, setDraft] = useState('')
  const [productId, setProductId] = useState<number | null>(null)
  const [open, setOpen] = useState(false)
  const [inputError, setInputError] = useState('')
  const routes = useQuery({ queryKey: ['wb-cdn-routes'], queryFn: fetchRoutes,
    staleTime: 30 * 60 * 1000 })
  const product = useQuery({
    queryKey: ['wb-product', productId],
    enabled: productId !== null && !!routes.data,
    queryFn: ({ signal }) => {
      if (productId === null || !routes.data) throw new Error('Нет данных для запроса')

      return fetchProduct(productId, routes.data, signal)
    },
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const id = Number(draft.trim())

    if (!/^\d+$/.test(draft.trim()) || !Number.isSafeInteger(id) || id <= 0) {
      setInputError('Введите положительный числовой артикул')
      return
    }

    setInputError('')
    setProductId(id)
    setOpen(true)
    if (productId === id && product.isError) void product.refetch()
  }

  const error = routes.error ?? product.error
  const loading = open && (routes.isPending || (!!routes.data && product.isPending))

  return (
    <Container maxWidth="md" sx={{ py: 6 }}>
      <Typography variant="h4" component="h1" gutterBottom>Медиа Wildberries</Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Введите артикул, чтобы скачать фотографии архивом или видео в формате MP4.
      </Typography>
      <Box component="form" onSubmit={submit}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField label="Артикул" value={draft} onChange={event => setDraft(event.target.value)}
            error={!!inputError} helperText={inputError || 'Например, 604174866'}
            slotProps={{ htmlInput: { inputMode: 'numeric', pattern: '[0-9]*' } }}
            fullWidth />
          <Button type="submit" variant="contained"
            sx={{ minWidth: 180, alignSelf: 'start', py: 2 }}>
            Скачать фото
          </Button>
        </Stack>
      </Box>
      {open && loading && (
        <Box sx={{ mt: 4 }}><CircularProgress aria-label="Загрузка карточки" /></Box>
      )}
      {open && error && <Alert severity="error" sx={{ mt: 3 }}>
        {error.message}. Проверьте артикул и попробуйте ещё раз.
      </Alert>}
      {open && product.data && !error && (
        <Suspense fallback={<CircularProgress aria-label="Открытие галереи" />}>
          <MediaDialog key={product.data.id} product={product.data} open={open}
            onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </Container>
  )
}
