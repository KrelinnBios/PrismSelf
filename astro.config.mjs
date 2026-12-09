import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import tailwindcss from '@tailwindcss/vite';

function zhHantIndexDirIntegration() {
  return {
    name: 'prismself-zh-hant-index-dir',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const outDir = fileURLToPath(dir);
        const flatFile = path.join(outDir, 'zh-hant.html');
        if (!fs.existsSync(flatFile)) return;
        const targetDir = path.join(outDir, 'zh-hant');
        fs.mkdirSync(targetDir, { recursive: true });
        const targetFile = path.join(targetDir, 'index.html');
        if (fs.existsSync(targetFile)) fs.unlinkSync(targetFile);
        fs.renameSync(flatFile, targetFile);
      },
    },
  };
}

export default defineConfig({
  site: 'https://prismself.vip',
  output: 'static',
  compressHTML: true,
  trailingSlash: 'ignore',
  build: {
    format: 'file',
  },
  integrations: [react(), mdx(), zhHantIndexDirIntegration()],
  vite: {
    plugins: [tailwindcss()],
  },
});
