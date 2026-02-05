import { defineConfig } from 'tsup'

export default defineConfig([
  {
    entry: ['src/index.ts'],
    format: ['esm', 'cjs'],
    dts: true,
    sourcemap: true,
    clean: true,
    target: 'node22',
    outDir: 'dist',
  },
  {
    entry: ['bin/sia.ts'],
    format: ['esm'],
    sourcemap: true,
    target: 'node22',
    outDir: 'dist/bin',
    banner: {
      js: '#!/usr/bin/env node',
    },
  },
])
