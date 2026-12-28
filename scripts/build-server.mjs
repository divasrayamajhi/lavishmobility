import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const outFile = path.join(rootDir, 'dist-server', 'server.mjs');

fs.mkdirSync(path.dirname(outFile), { recursive: true });

await build({
  entryPoints: [path.join(rootDir, 'server.ts')],
  outfile: outFile,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  sourcemap: false,
  minify: false,
  legalComments: 'none',
  // Keep runtime npm packages external so Node resolves them from node_modules on cPanel.
  // "vite" is only dynamically imported in development mode, never in production.
  external: ['express', 'nodemailer', 'dotenv', 'vite'],
});

const stat = fs.statSync(outFile);
console.log(
  `Built production server bundle: dist-server/server.mjs (${(stat.size / 1024).toFixed(1)} KB)`,
);
