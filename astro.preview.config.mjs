import { defineConfig } from 'astro/config';

// Serve the combined build, including all event sections, from one local URL.
export default defineConfig({ outDir: './dist' });
