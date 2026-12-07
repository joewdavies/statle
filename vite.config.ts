// vite.config.ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/statle/', // repo name with leading/trailing slashes
  // The kit ships its source; one copy of React and Mantine.
  resolve: { dedupe: ['react', 'react-dom', '@mantine/core'] },
})