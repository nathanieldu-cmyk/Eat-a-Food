const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const license = fs.readFileSync(path.join(__dirname, 'noble-ciphers-LICENSE.txt'), 'utf8');
require('esbuild').buildSync({
  entryPoints: [path.join(__dirname, 'save-crypto-entry.mjs')],
  outfile: path.join(root, 'save-crypto.js'),
  bundle: true, format: 'iife', platform: 'browser', target: 'es2020',
  legalComments: 'inline', banner: {js: '/*! @noble/ciphers\n' + license + '*/'},
});
