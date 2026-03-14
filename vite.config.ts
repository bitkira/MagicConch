import basicSsl from '@vitejs/plugin-basic-ssl'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => ({
  plugins: [react(), mode === 'https' ? basicSsl() : null].filter(Boolean),
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    https: mode === 'https',
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
  },
}))
