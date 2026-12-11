import { defineConfig } from 'vite'
import process from 'node:process'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { SITE_ORIGIN, siteOrigin } from './src/shared/site.js'

export default defineConfig({
  plugins: [react()],
  define: { 'import.meta.env.VITE_SITE_ORIGIN': JSON.stringify(siteOrigin(process.env.SITE_ORIGIN || SITE_ORIGIN)) },
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        tools: fileURLToPath(new URL('./tools/index.html', import.meta.url)),
        securities: fileURLToPath(new URL('./securities/index.html', import.meta.url)),
        travel: fileURLToPath(new URL('./travel/index.html', import.meta.url)),
        'hotel-details': fileURLToPath(new URL('./travel/hotels/index.html', import.meta.url)),
        compare: fileURLToPath(new URL('./compare/index.html', import.meta.url)),
        life: fileURLToPath(new URL('./life/index.html', import.meta.url)),
        sim: fileURLToPath(new URL('./sim/index.html', import.meta.url)),
        hikari: fileURLToPath(new URL('./hikari/index.html', import.meta.url)),
        card: fileURLToPath(new URL('./card/index.html', import.meta.url)),
        hoken: fileURLToPath(new URL('./hoken/index.html', import.meta.url)),
        'guide-travel-budget': fileURLToPath(new URL('./guides/travel-budget/index.html', import.meta.url)),
        'guide-travel-total-cost': fileURLToPath(new URL('./guides/travel-total-cost/index.html', import.meta.url)),
        'guide-website-tools': fileURLToPath(new URL('./guides/website-tools/index.html', import.meta.url)),
        'guide-hotel-cancellation': fileURLToPath(new URL('./guides/hotel-cancellation/index.html', import.meta.url)),
        'guide-lodging-tax': fileURLToPath(new URL('./guides/lodging-tax/index.html', import.meta.url)),
        'guide-long-weekends': fileURLToPath(new URL('./guides/long-weekends/index.html', import.meta.url)),
        'guide-expressway-holiday': fileURLToPath(new URL('./guides/expressway-holiday/index.html', import.meta.url)),
        'guide-sim-guide': fileURLToPath(new URL('./guides/sim-guide/index.html', import.meta.url)),
        'guide-hikari-guide': fileURLToPath(new URL('./guides/hikari-guide/index.html', import.meta.url)),
        'guide-card-guide': fileURLToPath(new URL('./guides/card-guide/index.html', import.meta.url)),
        'guide-nisa-guide': fileURLToPath(new URL('./guides/nisa-guide/index.html', import.meta.url)),
        'guide-fx-guide': fileURLToPath(new URL('./guides/fx-guide/index.html', import.meta.url)),
        'guide-stock-guide': fileURLToPath(new URL('./guides/stock-guide/index.html', import.meta.url)),
        'guide-hikari-single-guide': fileURLToPath(new URL('./guides/hikari-single-guide/index.html', import.meta.url)),
        'guide-hikari-compare': fileURLToPath(new URL('./guides/hikari-compare/index.html', import.meta.url)),
        'guide-hikari-switch': fileURLToPath(new URL('./guides/hikari-switch/index.html', import.meta.url)),
        'guide-sim-switch': fileURLToPath(new URL('./guides/sim-switch/index.html', import.meta.url)),
        'guide-database-free': fileURLToPath(new URL('./guides/database-free/index.html', import.meta.url)),
        en: fileURLToPath(new URL('./en/index.html', import.meta.url)),
        'en-systeme-io-vs-thinkific': fileURLToPath(new URL('./en/systeme-io-vs-thinkific/index.html', import.meta.url)),
        'guide-shinkansen-reservation': fileURLToPath(new URL('./guides/shinkansen-reservation/index.html', import.meta.url)),
        'guide-index': fileURLToPath(new URL('./guides/index.html', import.meta.url)),
        'guide-fx-tax': fileURLToPath(new URL('./guides/fx-tax/index.html', import.meta.url)),
        'guide-nisa-growth': fileURLToPath(new URL('./guides/nisa-growth/index.html', import.meta.url)),
        'guide-cfd-guide': fileURLToPath(new URL('./guides/cfd-guide/index.html', import.meta.url)),
        'guide-securities-fees': fileURLToPath(new URL('./guides/securities-fees/index.html', import.meta.url)),
        'guide-fx-spread': fileURLToPath(new URL('./guides/fx-spread/index.html', import.meta.url)),
        'guide-fx-beginner': fileURLToPath(new URL('./guides/fx-beginner/index.html', import.meta.url)),
        'guide-stock-beginner': fileURLToPath(new URL('./guides/stock-beginner/index.html', import.meta.url)),
        'guide-nisa-howto': fileURLToPath(new URL('./guides/nisa-howto/index.html', import.meta.url)),
        'guide-dividend-tax': fileURLToPath(new URL('./guides/dividend-tax/index.html', import.meta.url)),
        'guide-securities-campaign': fileURLToPath(new URL('./guides/securities-campaign/index.html', import.meta.url)),
      },
    },
  },
})
