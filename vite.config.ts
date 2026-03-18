import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'mask-icon.svg'],
      manifest: {
        name: 'Sistema Taller Mecánico',
        short_name: 'Taller POS',
        description: 'Punto de venta y control de inventario para taller',
        theme_color: '#0f172a', // Color oscuro elegante para la barra superior
        background_color: '#ffffff',
        display: 'standalone', // Esto esconde la barra del navegador (Pantalla completa)
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    })
  ]
})