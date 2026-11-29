import { defineConfig } from 'vite';
import { resolve } from 'path';

const previewSecurityHeaders = {
    'X-Frame-Options': 'DENY',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Cross-Origin-Opener-Policy': 'same-origin'
};

export default defineConfig({
    base: process.env.GITHUB_ACTIONS ? '/SweetShop/' : '/',
    server: {
        port: 5173,
        headers: previewSecurityHeaders,
        proxy: {
            '/api': 'http://localhost:8080',
            '/uploads': 'http://localhost:8080'
        }
    },
    preview: {
        headers: previewSecurityHeaders
    },
    build: {
        chunkSizeWarningLimit: 650,
        rollupOptions: {
            input: {
                main: resolve(import.meta.dirname, 'index.html'),
                catalog: resolve(import.meta.dirname, 'catalog.html'),
                category: resolve(import.meta.dirname, 'category.html'),
                favorites: resolve(import.meta.dirname, 'favorites.html'),
                product: resolve(import.meta.dirname, 'product.html'),
                auth: resolve(import.meta.dirname, 'auth.html'),
                profile: resolve(import.meta.dirname, 'profile.html')
            },
            output: {
                manualChunks(id) {
                    if (id.includes('node_modules/three')) {
                        return 'three-vendor';
                    }
                    return undefined;
                }
            }
        }
    }
});