import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173 },
  build: { outDir: 'dist', rollupOptions: { output: { manualChunks: { supabase: ['@supabase/supabase-js'], motion: ['framer-motion'], forms: ['react-hook-form', 'zod', '@hookform/resolvers/zod'] } } } }
});
