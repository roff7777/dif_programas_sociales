import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// El build se genera en back4app/public para desplegarse con Back4App Web Hosting (b4a deploy)
export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: './',
  build: { outDir: 'back4app/public', emptyOutDir: true },
  test: { environment: 'node' },
})
