import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url)),
        },
    },
    server: {
        port: 3000,
        proxy: {
            '/partyManagement': {
                target: 'http://localhost:8080',
                changeOrigin: true,
            },
            '/productCatalogManagement': {
                target: 'http://localhost:8080',
                changeOrigin: true,
            },
            '/productInventoryManagement': {
                target: 'http://localhost:8080',
                changeOrigin: true,
            },
            '/balanceManagement': {
                target: 'http://localhost:8080',
                changeOrigin: true,
            },
            '/usageManagement': {
                target: 'http://localhost:8080',
                changeOrigin: true,
            },
            '/partyRoleManagement': {
                target: 'http://localhost:8080',
                changeOrigin: true,
            },
            '/ocs': {
                target: 'http://localhost:8080',
                changeOrigin: true,
            },
            '/health': {
                target: 'http://localhost:8080',
                changeOrigin: true,
            },
            '/log': {
                target: 'http://localhost:8080',
                changeOrigin: true,
            },
        },
    },
});
