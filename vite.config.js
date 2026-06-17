import { defineConfig } from 'vite';

export default defineConfig({
    server: {
        host: true,
        port: 5173,
        open: true,
        strictPort: true
    },
    build: {
        rollupOptions: {
            input: {
                index: 'index.html',
                generater: 'generater.html',
                crossover: 'crossover.html',
                hybrid: 'hybrid.html',
                overload: 'overload.html',
                texture: 'texture.html'
            }
        }
    }
});
