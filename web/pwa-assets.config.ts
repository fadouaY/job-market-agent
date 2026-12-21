import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// Icônes de l'appli installée, générées depuis public/favicon.svg :
// `npx pwa-assets-generator`. Fond violet pour l'icône « maskable » (Android la découpe).
export default defineConfig({
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: '#4B2FD6' } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: '#4B2FD6' } },
  },
  images: ['public/favicon.svg'],
})
