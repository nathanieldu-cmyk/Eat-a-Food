const {createCipheriv, randomBytes} = require('node:crypto');
const vm = require('node:vm');
const path = require('node:path');
const {buildSync} = require('esbuild');

module.exports = function protectFoods(source) {
  const context = vm.createContext({window: {}});
  vm.runInContext(source, context, {filename: 'foods.js', timeout: 1000});
  const foods = context.window.FOOD_LIST;
  if (!Array.isArray(foods) || !foods.length) throw new Error('Missing food definitions');

  // Encrypt the complete serialized table, including every numeric stat and key.
  // This is concealment only: the browser necessarily receives the decoding key.
  const key = randomBytes(32);
  const nonce = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, nonce);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(foods), 'utf8'), cipher.final(), cipher.getAuthTag(),
  ]);
  const contents = `
    import {gcm} from '@noble/ciphers/aes.js';
    function bytes(base64) {
      return Uint8Array.from(atob(base64), char => char.charCodeAt(0));
    }
    const key = bytes(${JSON.stringify(key.toString('base64'))});
    const nonce = bytes(${JSON.stringify(nonce.toString('base64'))});
    const data = bytes(${JSON.stringify(encrypted.toString('base64'))});
    const plain = gcm(key, nonce).decrypt(data);
    window.FOOD_LIST = JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(plain));
    key.fill(0); nonce.fill(0); plain.fill(0);
  `;
  key.fill(0);
  return buildSync({
    stdin: {contents, resolveDir: path.resolve(__dirname, '..'), sourcefile: 'food-data.mjs'},
    write: false, bundle: true, format: 'iife', platform: 'browser', target: 'es2020',
    legalComments: 'none', sourcemap: false,
  }).outputFiles[0].text;
};
