const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createHash, createCipheriv, randomBytes} = require('node:crypto');
const {buildSync, transformSync} = require('esbuild');
const JavaScriptObfuscator = require('javascript-obfuscator');
const CHUNK_SIZE = 32 * 1024;
const hash = value => createHash('sha256').update(value).digest('hex');
const opaque = (value, extension) => `assets/${hash(value).slice(0, 32)}${extension}`;
function seal(data, key = randomBytes(32)) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, nonce);
  return {key: key.toString('base64'), data: Buffer.concat([nonce, cipher.update(data), cipher.final(), cipher.getAuthTag()])};
}
function obfuscate(source, seed) {
  return JavaScriptObfuscator.obfuscate(source, {
    target: 'browser', compact: true, identifierNamesGenerator: 'hexadecimal',
    identifiersPrefix: '_' + hash(seed).slice(0, 8) + '_',
    renameGlobals: false, renameProperties: false,
    controlFlowFlattening: false, deadCodeInjection: false, debugProtection: false,
    disableConsoleOutput: false, selfDefending: false, simplify: true,
    numbersToExpressions: true, transformObjectKeys: true,
    stringArray: true, stringArrayEncoding: ['base64'], stringArrayThreshold: 1,
    stringArrayRotate: true, stringArrayShuffle: true, sourceMap: false,
    seed: parseInt(hash(seed).slice(0, 8), 16) || 1,
  }).getObfuscatedCode();
}
function build({root, output = path.join(root, 'dist'), transform = (_, source) => source, report = true}) {
  const read = name => transform('/' + name, fs.readFileSync(path.join(root, name), 'utf8'));
  let html = read('index.html');
  const scriptPattern = /<script\s+src="([^"?]+)(?:\?[^\"]*)?"\s*>\s*<\/script>/gi;
  const scriptTags = html.replace(/<script type="importmap">[\s\S]*?<\/script>/i, '').match(/<script\b/gi) || [];
  const scripts = [...html.matchAll(scriptPattern)].map(match => match[1]);
  if (scriptTags.length !== scripts.length || !scripts.includes('game.js') || new Set(scripts).size !== scripts.length) {
    throw new Error('Every gameplay script must use an external classic entry so the production build can encrypt it');
  }
  const version = html.match(/game\.js\?v=(\d+)/)?.[1];
  if (!version) throw new Error('Missing game release version');
  const slot = '__' + randomBytes(12).toString('hex');
  const dependencySlot = '__' + randomBytes(12).toString('hex');
  const manifest = {assets: {}, feeds: {}, programs: []};
  const dailyRoute = require('../daily-data.js').route;
  manifest.feeds[dailyRoute] = createHash('sha256').update('eaf-client-daily-v1').digest('base64');
  const details = {slot, dependencySlot, scripts: {}, feeds: {}, assets: manifest.assets};
  fs.rmSync(output, {recursive: true, force: true});
  fs.mkdirSync(path.join(output, 'assets'), {recursive: true});
  const write = (file, data) => fs.writeFileSync(path.join(output, file), data);
  function copy(directory, extensions) {
    for (const entry of fs.readdirSync(path.join(root, directory), {withFileTypes: true})) {
      const name = path.posix.join(directory, entry.name);
      if (entry.isDirectory()) copy(name, extensions);
      else if (extensions.has(path.extname(name))) {
        const data = fs.readFileSync(path.join(root, name));
        const target = opaque(data, path.extname(name));
        manifest.assets[name] = target; write(target, data);
      }
    }
  }
  copy('models', new Set(['.glb']));
  copy('audio', new Set(['.mp3', '.ogg', '.wav', '.txt']));
  for (const name of ['style.css', 'relic-art.svg', 'relic-pack.svg', 'secret-pack.svg']) {
    const data = fs.readFileSync(path.join(root, name));
    manifest.assets[name] = opaque(data, path.extname(name));
    write(manifest.assets[name], data);
  }
  for (const name of ['weather-event.json', 'giveaway-event.json']) {
    // Stable routes/keys allow already-open tabs to poll across deployments.
    const target = opaque('eaf-feed-route-v1:' + name, '.bin');
    const key = createHash('sha256').update('eaf-client-feed-v1:' + name).digest();
    const sealed = seal(Buffer.from(read(name)), key);
    write(target, sealed.data);
    manifest.assets[name] = target;
    manifest.feeds[target] = sealed.key;
    details.feeds[name] = {file: target, key: sealed.key};
  }
  const replaceAssets = source => {
    for (const [from, to] of Object.entries(manifest.assets)) {
      const escaped = from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      source = source.replace(new RegExp(escaped + '(?=[?#"\'`\\s<]|$)', 'g'), to);
    }
    return source;
  };
  function program(name, source, protect = true) {
    const minified = transformSync(source, {minify: true, target: 'es2020', legalComments: 'none', sourcemap: false}).code;
    const code = protect ? obfuscate(minified, source) : minified;
    new vm.Script(code);
    const sealed = seal(Buffer.from(code));
    const parts = [];
    for (let offset = 0; offset < sealed.data.length; offset += CHUNK_SIZE) {
      const chunk = sealed.data.subarray(offset, offset + CHUNK_SIZE);
      const file = opaque(chunk, '.bin');
      parts.push(file); write(file, chunk);
    }
    const entry = {key: sealed.key, parts, ...(name === 'playtime.js' ? {deviceStats: true} : {})};
    manifest.programs.push(entry); details.scripts[name] = entry;
    console.log(`Encrypted ${name}: ${parts.length} opaque chunk(s)`);
  }
  const vendor = buildSync({
    stdin: {contents: `import * as THREE from './vendor/three.module.js'; import {GLTFLoader} from './vendor/GLTFLoader.js'; window[${JSON.stringify(dependencySlot)}] = {THREE, GLTFLoader};`, resolveDir: root},
    bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020',
    minify: true, legalComments: 'none', sourcemap: false,
  }).outputFiles[0].text;
  program('vendor', vendor, false);
  function replaceOnce(source, from, to) {
    if (source.split(from).length !== 2) throw new Error('Runtime integration changed: ' + from);
    return source.replace(from, to);
  }
  for (const name of scripts) {
    if (!/^[a-z][a-z0-9-]*\.js$/.test(name)) throw new Error('Unexpected script name');
    let source = read(name);
    if (name === 'game.js') {
      source = replaceOnce(source, 'await import("./vendor/three.module.js")', `window[${JSON.stringify(dependencySlot)}].THREE`);
      source = replaceOnce(source, 'await import("./vendor/GLTFLoader.js?v=3")', `window[${JSON.stringify(dependencySlot)}]`);
      source = replaceOnce(source, 'fetch(`models/${file}?v=1`,', `fetch(window[${JSON.stringify(slot)}].asset(\`models/\${file}?v=1\`),`);
    }
    if (name === 'sfx.js') source = replaceOnce(source, 'fetch(sample.url, options)', `fetch(window[${JSON.stringify(slot)}].asset(sample.url), options)`);
    if (name === 'weather.js' || name === 'giveaway.js') {
      const feed = manifest.assets[name === 'weather.js' ? 'weather-event.json' : 'giveaway-event.json'];
      source = replaceOnce(source, 'await response.json()', `await window[${JSON.stringify(slot)}].json(response, ${JSON.stringify(feed)})`);
    }
    if (name === 'daily-rewards.js') source = replaceOnce(source, 'await response.json()', `await window[${JSON.stringify(slot)}].json(response, ${JSON.stringify(dailyRoute)})`);
    program(name, replaceAssets(source));
  }
  const sealed = seal(Buffer.from(JSON.stringify(manifest)));
  const runtime = buildSync({
    entryPoints: [path.join(__dirname, 'protected-runtime.mjs')], bundle: true, write: false,
    format: 'iife', platform: 'browser', target: 'es2020', minify: true, legalComments: 'none', sourcemap: false,
    define: {__MANIFEST__: JSON.stringify(sealed.data.toString('base64')), __KEY__: JSON.stringify(sealed.key), __SLOT__: JSON.stringify(slot)},
  }).outputFiles[0].text;
  const license = '/*! @noble/ciphers\n' + fs.readFileSync(path.join(__dirname, 'noble-ciphers-LICENSE.txt'), 'utf8') + '*/\n';
  const thirdParty = fs.readFileSync(path.join(__dirname, 'three-LICENSE.txt'), 'utf8');
  const bootstrap = license + '/*!\n' + thirdParty + '*/\n' + obfuscate(runtime, runtime);
  const entry = opaque(bootstrap, '.js'); write(entry, bootstrap);
  html = html.replace(/\s*<link rel="modulepreload"[^>]*>/g, '')
    .replace(/\s*<script type="importmap">[\s\S]*?<\/script>/, '');
  html = html.replace('</head>', `<meta data-game-version="${version}" /></head>`);
  let inserted = false;
  html = html.replace(scriptPattern, () => {
    if (inserted) return '';
    inserted = true; return `<script src="${entry}"></script>`;
  });
  write('index.html', replaceAssets(html));
  details.entry = entry;
  if (report) {
    fs.mkdirSync(path.join(root, '.build'), {recursive: true});
    fs.writeFileSync(path.join(root, '.build/protection.json'), JSON.stringify(details));
  }
  return details;
}
module.exports = {build, seal, CHUNK_SIZE};
