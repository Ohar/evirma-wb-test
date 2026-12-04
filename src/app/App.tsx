import { QueryClientProvider } from '@tanstack/react-query'
import { CssBaseline } from '@mui/material'
import { ProductPage } from '../pages/product'
import { queryClient } from './providers/query-client'
import './index.css'

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <CssBaseline />
      <ProductPage />
    </QueryClientProvider>
  )
}
