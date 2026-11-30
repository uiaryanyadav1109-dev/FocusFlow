import { defineConfig } from 'vite';
import { resolve } from 'path';

// Content scripts can't be ES modules, so this bundles src/content/index.ts into one IIFE.
export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    lib: {
      entry: resolve(__dirname, 'src/content/index.ts'),
      name: 'FocusFlowContent',
      formats: ['iife'],
      fileName: () => 'content.js',
    },
  },
});
