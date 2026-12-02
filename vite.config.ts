import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: process.env.VITE_BASE_PATH ?? '/evirma-wb-test/',
  optimizeDeps: { include: ['mux.js'] },
  plugins: [react()],
})
