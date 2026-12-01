// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { fileURLToPath } from 'node:url';

// The Jalna Sports Carnival lives at /sports-fest, as its own section of the Jalna First site.
// It is the carnival website's own page code, so content, flow and visuals stay the same.
export default defineConfig({
  base: '/sports-fest',
  integrations: [react()],
  vite: {
    // Astro exposes only PUBLIC_ settings by default; the carnival code reads VITE_PUBLIC_API_URL.
    envPrefix: ['PUBLIC_', 'VITE_PUBLIC_'],
    resolve: {
      alias: {
        // The carnival app was written for Next.js routing; this keeps its code unchanged.
        'next/navigation': fileURLToPath(new URL('./src/shims/next-navigation.ts', import.meta.url)),
      },
    },
  },
});
