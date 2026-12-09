
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),

    VitePWA({
      // Modo "prompt" (não o "autoUpdate"): ao voltar/sair e voltar,
      // o navegador NÃO troca a versão forçando reload no meio do uso.
      // O usuário é avisado primeiro e só atualiza com confirmação.
      registerType: "prompt",

      // Evita ativar o service worker no ambiente de desenvolvimento.
      devOptions: {
        enabled: false
      },

      workbox: {
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        // "false" é essencial no modo prompt: a nova versão só entra
        // depois que o usuário aceita (ver main.jsx), para não
        // interromper quem está preenchendo um RDO.
        skipWaiting: false,
        globPatterns: [
          "**/*.{js,css,html,ico,png,jpg,jpeg,svg,woff,woff2}"
        ],
        // Bibliotecas pesadas usadas só sob demanda (exportar Excel/PDF):
        // ficam fora do precache inicial. Continuam em chunks separados e
        // são baixadas na primeira utilização online.
        globIgnores: [
          "**/xlsx-*.js",
          "**/jspdf*.js",
          "**/html2canvas-*.js",
          "**/purify*.js",
          "**/index.es-*.js"
        ],
        // Não entram no precache (acima), mas são guardadas no cache na
        // primeira vez que forem usadas online — assim exportar Excel/PDF
        // continua funcionando offline depois do primeiro uso.
        runtimeCaching: [
          {
            urlPattern:
              /\/assets\/(?:xlsx|jspdf|html2canvas|purify|index\.es)[^/]*\.js$/,
            handler: "StaleWhileRevalidate",
            options: {
              cacheName: "rdo-libs-pesadas",
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 30
              }
            }
          }
        ]
      },

      manifest: {
        name: "Projeto RDO",
        short_name: "RDO",
        description: "Relatório Diário de Obras",
        theme_color: "#f59e0b",
        background_color: "#ffffff",
        display: "standalone",
        orientation: "portrait",
        start_url: "/",
        icons: [
          {
            src: "icon-192.png",
            sizes: "192x192",
            type: "image/png"
          },
          {
            src: "icon-512.png",
            sizes: "512x512",
            type: "image/png"
          }
        ]
      }
    })
  ]
});
