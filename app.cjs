/**
 * cPanel / Phusion Passenger Production Entrypoint (Node.js 20.20.2+)
 *
 * Set this file ("app.cjs") as the "Application startup file" in:
 * cPanel -> Setup Node.js App -> Application root: lavishmobility-app
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

// Ensure all relative paths (.env, dist/, data/cms-db.json, data/media/) resolve from the app root.
if (process.cwd() !== __dirname) {
  process.chdir(__dirname);
}

// Default to production mode when launched via cPanel / node app.cjs
if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = 'production';
}

const serverBundlePath = path.join(__dirname, 'dist-server', 'server.mjs');
const clientIndexPath = path.join(__dirname, 'dist', 'index.html');

if (!fs.existsSync(serverBundlePath) || !fs.existsSync(clientIndexPath)) {
  console.error(
    '[Lavish Mobility] Production build files are missing (dist/ and/or dist-server/server.mjs).',
  );
  console.error('[Lavish Mobility] Run "npm run build" before starting the production server.');
  process.exit(1);
}

import(pathToFileURL(serverBundlePath).href).catch((err) => {
  console.error('[Lavish Mobility] Failed to boot production server:', err);
  process.exit(1);
});
