// Server-render the landing page, inject it only for this production build,
// then restore the marker-based source template even if a build step fails.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { build, createServer } from 'vite';
import { copyDownload } from './copy-download.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const indexPath = resolve(root, 'index.html');
const template = readFileSync(indexPath, 'utf8');
let server;
try {
  server = await createServer({ root, configFile: resolve(root, 'vite.config.ts'), appType: 'custom', server: { middlewareMode: true } });
  const { default: App } = await server.ssrLoadModule('/src/App.tsx');
  const markup = renderToString(createElement(App));
  if (!markup.includes('Official notices go first.') || !markup.includes('What people')) {
    throw new Error('SSR did not include expected landing content');
  }
  writeFileSync(indexPath, template.replace('<!--app-html-->', markup));
  await server.close();
  server = undefined;
  await build({ root, configFile: resolve(root, 'vite.config.ts') });
  copyDownload();
} finally {
  if (server) await server.close();
  writeFileSync(indexPath, template);
}
