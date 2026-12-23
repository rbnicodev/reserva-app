import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import paquete from './package.json' with { type: 'json' }

// En desarrollo /api va al backend local: misma origen, sin CORS.
// En producción la URL del backend se fija con VITE_API_URL.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: { __VERSION_APP__: JSON.stringify(paquete.version) },
  server: {
    host: true,
    port: 4321,
    strictPort: true,
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
})
