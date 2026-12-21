import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

// BASE_PATH: '/repo-name/' for a GitHub Pages project site, '/' for a user site or custom domain.
const base = process.env.BASE_PATH ?? '/quran/';

export default defineConfig({
    base,
    plugins: [react()],
    resolve: {
        alias: {
            '@instinct/files': path.resolve(__dirname, 'shim/instinct-web.tsx'),
        },
    },
    build: {
        outDir: process.env.OUT_DIR ?? 'dist',
        emptyOutDir: true,
        chunkSizeWarningLimit: 4096,
    },
});
