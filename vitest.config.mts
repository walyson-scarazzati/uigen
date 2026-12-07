import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tsconfigPaths from 'vite-tsconfig-paths'
import path from 'node:path'

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  resolve: {
    alias: {
      // Next.js aliases this internally during its own build; stub it for Vitest.
      'server-only': path.resolve(__dirname, 'src/test/stubs/server-only.ts'),
    },
  },
  test: {
    environment: 'jsdom',
  },
})