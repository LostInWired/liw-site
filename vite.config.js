import { defineConfig } from 'vite';

// constructor.html временно не публикуется: чтобы вернуть, добавьте его в input и верните ссылки.
export default defineConfig({
  build: { target: 'es2020', rollupOptions: { input: ['index.html', 'ads.html'] } },
});
