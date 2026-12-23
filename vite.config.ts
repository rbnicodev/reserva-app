import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import paquete from './package.json' with { type: 'json' }

/** Deja la versión en /version.json para que una app ya abierta sepa que hay otra (AvisoVersion.tsx). */
const versionPublicada: Plugin = {
  name: 'version-publicada',
  apply: 'build',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version: paquete.version }) })
  },
}

// En desarrollo /api va al backend local: misma origen, sin CORS.
// En producción la URL del backend se fija con VITE_API_URL.
export default defineConfig({
  plugins: [react(), tailwindcss(), versionPublicada],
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
