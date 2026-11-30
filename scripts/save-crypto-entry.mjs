import {xchacha20poly1305} from '@noble/ciphers/chacha.js';
import {randomBytes} from '@noble/ciphers/utils.js';

// This client-held format key deters casual editing; it is not a server trust boundary.
// Keep this version's key stable so saves remain portable between devices and releases.
const key = new Uint8Array([187, 65, 101, 168, 39, 64, 127, 147, 162, 75, 245, 211, 206, 176, 128, 14, 4, 37, 157, 0, 236, 21, 190, 175, 202, 14, 160, 85, 99, 254, 10, 251]);
const prefix = 'EAF2.';
const maxCodeLength = 6 * 1024 * 1024;
const maxPlainBytes = 4 * 1024 * 1024;
const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', {fatal: true});
function aad(purpose) {
  if (purpose !== 'backup' && purpose !== 'storage') throw new Error('Unknown save purpose');
  return encoder.encode('eat-a-food/save/v2/' + purpose);
}
function encode(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}
function seal(text, purpose) {
  const plain = encoder.encode(text);
  if (plain.length > maxPlainBytes) throw new Error('Save is too large');
  const nonce = randomBytes(24);
  const encrypted = xchacha20poly1305(key, nonce, aad(purpose)).encrypt(plain);
  const result = new Uint8Array(nonce.length + encrypted.length);
  result.set(nonce); result.set(encrypted, nonce.length);
  return prefix + encode(result);
}
function open(code, purpose) {
  if (typeof code !== 'string' || code.length > maxCodeLength) throw new Error('Invalid save');
  const input = code.trim();
  if (!/^EAF2\.[A-Za-z0-9_-]+$/.test(input)) throw new Error('Invalid save');
  const payload = input.slice(prefix.length);
  const binary = atob(payload.replaceAll('-', '+').replaceAll('_', '/'));
  const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
  if (bytes.length < 40 || bytes.length > maxPlainBytes + 40 || encode(bytes) !== payload) throw new Error('Invalid save');
  const plain = xchacha20poly1305(key, bytes.subarray(0, 24), aad(purpose)).decrypt(bytes.subarray(24));
  return decoder.decode(plain);
}
window.GameSaveCrypto = {seal, open};
