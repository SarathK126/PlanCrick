import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    // Lets the dev site call /api without CORS when VITE_API_URL is empty.
    proxy: { '/api': 'http://localhost:5017' },
  },
})
