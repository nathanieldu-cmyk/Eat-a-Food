import {gcm} from '@noble/ciphers/aes.js';

// Keys are client-held concealment keys, never server credentials.
const bytes = value => Uint8Array.from(atob(value), char => char.charCodeAt(0));
const text = new TextDecoder('utf-8', {fatal: true});
function open(envelope, key) {
  return gcm(bytes(key), envelope.subarray(0, 12)).decrypt(envelope.subarray(12));
}
const manifest = JSON.parse(text.decode(open(bytes(__MANIFEST__), __KEY__)));
function asset(url) {
  const match = String(url).match(/^([^?#]*)(.*)$/);
  return (manifest.assets[match[1]] || match[1]) + match[2];
}
const api = {
  asset,
  async json(response, id) {
    const plain = open(new Uint8Array(await response.arrayBuffer()), manifest.feeds[id]);
    try { return JSON.parse(text.decode(plain)); } finally { plain.fill(0); }
  },
};
window[__SLOT__] = api;
async function start() {
  const files = manifest.programs.flatMap(program => program.parts);
  const fetched = new Map();
  let cursor = 0;
  await Promise.all(Array.from({length: Math.min(8, files.length)}, async () => {
    while (cursor < files.length) {
      const file = files[cursor++];
      const response = await fetch(file, {cache: 'force-cache'});
      if (!response.ok) throw new Error('Unable to load application data');
      fetched.set(file, new Uint8Array(await response.arrayBuffer()));
    }
  }));
  // Authenticate every program before executing any of them, in dependency order.
  const programs = manifest.programs.map(program => {
    const length = program.parts.reduce((sum, file) => sum + fetched.get(file).length, 0);
    const envelope = new Uint8Array(length);
    let offset = 0;
    for (const file of program.parts) {
      const chunk = fetched.get(file);
      envelope.set(chunk, offset); offset += chunk.length;
    }
    const plain = open(envelope, program.key);
    try { return {source: text.decode(plain), deviceStats: program.deviceStats}; }
    finally { plain.fill(0); envelope.fill(0); }
  });
  fetched.clear();
  // Sources are IIFEs sharing window APIs, including bundled library modules.
  for (const program of programs) {
    // The account loader already supplies its own tracker on live. Preserve its
    // existing skip rule even though playtime.js no longer has a readable URL.
    const cloud = window.FOOD_ARCADE_CLOUD;
    if (program.deviceStats && cloud?.trackStats && cloud.game === 'eat-a-food') continue;
    new Function(program.source)();
  }
}
api.ready = start();
api.ready.catch(error => console.error('Application could not start', error));
