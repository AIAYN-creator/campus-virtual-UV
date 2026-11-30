import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 2400,
    rolldownOptions: {
      output: {
        strictExecutionOrder: true,
        codeSplitting: {
          includeDependenciesRecursively: false,
          groups: [
            {
              name: 'react-vendor',
              test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
              priority: 40,
            },
            {
              name: 'three',
              test: /node_modules[\\/]three[\\/]/,
              priority: 30,
            },
            {
              name: 'r3f',
              test: /node_modules[\\/](@react-three[\\/](fiber|drei)|three-stdlib)[\\/]/,
              priority: 20,
            },
            {
              name: 'rapier',
              test: /node_modules[\\/](@dimforge|@react-three[\\/]rapier)[\\/]/,
              priority: 10,
            },
          ],
        },
      },
    },
  },
})
