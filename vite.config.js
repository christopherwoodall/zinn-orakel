import { defineConfig } from 'vite';

export default defineConfig({
  // relative base so the app works from file:// inside the Android WebView
  base: '/zinn-orakel/',
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
  },
});
