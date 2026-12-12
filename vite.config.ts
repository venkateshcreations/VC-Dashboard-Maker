import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: './',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'zustand', 'lucide-react'],
          'vendor-echarts': ['echarts'],
          'vendor-maps': ['leaflet', 'topojson-client', 'shpjs'],
          'vendor-data': ['xlsx', 'papaparse', 'fast-xml-parser', 'hyparquet', 'sql.js'],
          'vendor-export': ['jspdf', 'html2canvas', 'pptxgenjs'],
        },
      },
    },
  },
});
