import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const INK = '#1A1838'
const PAPER = '#F6F5FB'

export default defineConfig({
  plugins: [
    react(),
    // PWA : manifeste (nom, icônes, couleurs) + service worker. Sur téléphone, « Ajouter à
    // l'écran d'accueil » installe l'appli. Les derniers chiffres restent lisibles hors ligne.
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'favicon.ico', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: "Observatoire de l'emploi IA & Data",
        short_name: 'Observatoire',
        description:
          "Salaires et volumes d'offres des métiers de l'IA et de la data en France.",
        lang: 'fr',
        start_url: '/',
        display: 'standalone',
        theme_color: INK,
        background_color: PAPER,
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Les polices sont mises en cache avec le reste : la page garde sa typographie hors ligne.
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        // Les pages de l'appli (ex. /offres) s'ouvrent hors ligne, mais jamais l'API ni sa doc.
        navigateFallbackDenylist: [/^\/api\//],
        // Données de l'API : le réseau d'abord, la dernière réponse connue sinon.
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/api/'),
            handler: 'NetworkFirst',
            options: { cacheName: 'api', networkTimeoutSeconds: 4 },
          },
        ],
      },
    }),
  ],
  server: {
    // En développement, le front appelle /api/... et Vite transmet à l'API FastAPI
    // (`uv run jm api`). Le navigateur ne voit qu'une seule origine : pas de blocage CORS.
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
