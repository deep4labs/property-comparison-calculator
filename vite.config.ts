import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), ...((mode === 'demo' || mode === 'portal' || mode === 'intelligence') ? [{
    name: 'public-client-demo-csp',
    transformIndexHtml(html: string) {
      return html
        .replace(/<link[^>]*href="https:\/\/fonts\.googleapis\.com[^"]*"[^>]*\/?>/g, '')
        .replace(/<link[^>]*href="https:\/\/fonts\.gstatic\.com[^"]*"[^>]*\/?>/g, '')
        .replace(/<meta property="og:(url|image)"[^>]*>/g, '')
        .replace('<head>', `<head>\n<meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src ${mode === 'intelligence' ? 'https://tiles.openfreemap.org' : "'none'"}; ${mode === 'intelligence' ? "worker-src 'self';" : ''} script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: ${mode === 'intelligence' ? 'https://tiles.openfreemap.org' : ''}; font-src 'self'; object-src 'none'; frame-src ${mode === 'intelligence' ? 'https://www.openstreetmap.org' : "'none'"}; form-action ${mode === 'portal' ? "'self'" : "'none'"}; base-uri 'none'" />`)
        .replace('<title>', '<title>Client Demo · ');
    },
  }] : [])],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
}));
