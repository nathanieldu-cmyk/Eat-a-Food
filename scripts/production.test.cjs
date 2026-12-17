const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createDecipheriv} = require('node:crypto');
const {test} = require('node:test');
const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist');
const report = JSON.parse(fs.readFileSync(path.join(root, '.build/protection.json')));
const read = (dir, name) => fs.readFileSync(path.join(dir, name), 'utf8');
const html = read(output, 'index.html');
const plain = value => JSON.parse(JSON.stringify(value));
function open(data, key) {
  const decipher = createDecipheriv('aes-256-gcm', Buffer.from(key, 'base64'), data.subarray(0, 12));
  decipher.setAuthTag(data.subarray(-16));
  return Buffer.concat([decipher.update(data.subarray(12, -16)), decipher.final()]).toString('utf8');
}
function decode(name) {
  const entry = report.scripts[name];
  return open(Buffer.concat(entry.parts.map(file => fs.readFileSync(path.join(output, file)))), entry.key);
}
function load(built = false) {
  const context = vm.createContext({window: {}, Math, TextDecoder, TextEncoder, atob, btoa, crypto: require('node:crypto')});
  for (const name of ['foods.js', 'relics.js', 'relic-opening.js']) {
    vm.runInContext(built ? decode(name) : read(root, name), context, {filename: name, timeout: 10000});
  }
  return context.window;
}
async function runtime(tamper = false, account = false) {
  const executed = [];
  let active = 0, peak = 0;
  const context = vm.createContext({
    window: account ? {FOOD_ARCADE_CLOUD: {trackStats: true, game: 'eat-a-food'}} : {}, TextDecoder, TextEncoder, Uint8Array, atob, btoa,
    console: {error() {}},
    Function: function(source) { new vm.Script(source); return () => executed.push(source); },
    fetch: async url => {
      active++; peak = Math.max(peak, active);
      await new Promise(resolve => setImmediate(resolve));
      const data = Buffer.from(fs.readFileSync(path.join(output, url)));
      if (tamper && url === report.scripts['game.js'].parts[0]) data[0] ^= 1;
      active--;
      return {ok: true, arrayBuffer: async () => Uint8Array.from(data).buffer};
    },
  });
  vm.runInContext(read(output, report.entry), context, {timeout: 10000});
  const api = context.window[report.slot];
  return {api, executed, peak: () => peak};
}

test('all first-party scripts and bundled libraries are encrypted into small opaque chunks', () => {
  const names = [...read(root, 'index.html').matchAll(/<script src="([^?]+)\?/g)].map(match => match[1]);
  assert.equal(names.length, 16);
  assert.deepEqual(Object.keys(report.scripts), ['vendor', ...names]);
  for (const [name, entry] of Object.entries(report.scripts)) {
    const code = decode(name);
    new vm.Script(code);
    if (name !== 'vendor') assert.notEqual(code, read(root, name));
    for (const file of entry.parts) {
      assert.match(file, /^assets\/[a-f0-9]{32}\.bin$/);
      assert.ok(fs.statSync(path.join(output, file)).size <= 32768);
      assert.ok(!fs.readFileSync(path.join(output, file)).includes(Buffer.from('function loadSave')));
    }
    assert.equal(fs.existsSync(path.join(output, name)), false);
  }
  assert.ok(report.scripts['game.js'].parts.length > 1);
  assert.ok(report.scripts.vendor.parts.length > 1);
  assert.doesNotMatch(html, /weather\.js|foods\.js|game\.js|daily-rewards|daily-data|Daily Rewards|vendor\/|importmap/);
});

test('only the index and opaque runtime assets are deployed; no source or private build report leaks', () => {
  assert.deepEqual(fs.readdirSync(output).sort(), ['assets', 'index.html']);
  const files = fs.readdirSync(path.join(output, 'assets'));
  for (const name of files) assert.match(name, /^[a-f0-9]{32}\.(bin|js|css|svg|glb|mp3|ogg|wav|txt)$/);
  assert.deepEqual(files.filter(name => name.endsWith('.js')), [path.basename(report.entry)]);
  const bootstrap = read(output, report.entry);
  assert.match(bootstrap, /_0x/);
  assert.doesNotMatch(bootstrap, /sourceMappingURL|sourceURL=|weather-event|giveaway-event|royal|steak/i);
  assert.equal(JSON.parse(read(root, 'vercel.json')).outputDirectory, 'dist');
});

test('HTML references exist and release detection survives opaque filenames', () => {
  for (const [, url] of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
    if (/^(https?:|data:|#)/.test(url)) continue;
    assert.ok(fs.existsSync(path.join(output, url.split(/[?#]/)[0])), url);
  }
  const version = read(root, 'index.html').match(/game\.js\?v=(\d+)/)[1];
  assert.ok(html.includes(`data-game-version="${version}"`));
  assert.match(read(root, 'game.js'), /data-game-version/);
  assert.equal([...html.matchAll(/<script src=/g)].length, 1);
});

test('encrypted loader downloads with bounded parallelism and executes in original order', async () => {
  const loaded = await runtime();
  await loaded.api.ready;
  assert.deepEqual(loaded.executed, Object.keys(report.scripts).map(decode));
  assert.ok(loaded.peak() <= 8 && loaded.peak() > 1);
  const model = Object.keys(report.assets).find(name => name.endsWith('.glb'));
  assert.equal(loaded.api.asset(model + '?v=1'), report.assets[model] + '?v=1');
  assert.equal(loaded.api.asset('/api/relic-shop'), '/api/relic-shop');
});

test('a changed chunk fails authentication before any game program runs', async () => {
  const loaded = await runtime(true);
  await assert.rejects(loaded.api.ready);
  assert.equal(loaded.executed.length, 0);
});

test('account loader keeps its existing analytics without starting a duplicate tracker', async () => {
  const loaded = await runtime(false, true); await loaded.api.ready;
  assert.deepEqual(loaded.executed, Object.keys(report.scripts).filter(name => name !== 'playtime.js').map(decode));
});

test('encrypted weather and giveaway feeds preserve every field and reject changes', async () => {
  const loaded = await runtime(); await loaded.api.ready;
  for (const [name, entry] of Object.entries(report.feeds)) {
    const data = fs.readFileSync(path.join(output, entry.file));
    const response = {arrayBuffer: async () => Uint8Array.from(data).buffer};
    assert.deepEqual(plain(await loaded.api.json(response, entry.file)), JSON.parse(read(root, name)));
    data[15] ^= 1;
    await assert.rejects(loaded.api.json(response, entry.file));
    assert.equal(fs.existsSync(path.join(output, name)), false);
  }
});

test('food definitions, relic normalization, odds and reveal timing match editable source', () => {
  const source = load(), built = load(true);
  assert.deepEqual(plain(built.FOOD_LIST), plain(source.FOOD_LIST));
  assert.deepEqual(plain(built.GameRelics.config), plain(source.GameRelics.config));
  assert.deepEqual(plain(built.GameRelics.relics), plain(source.GameRelics.relics));
  for (const saved of [null, {}, {schema: 2, items: {'rare:spoon': 3}, equipped: 'rare:spoon'}]) {
    assert.deepEqual(plain(built.GameRelics.normalize(saved)), plain(source.GameRelics.normalize(saved)));
  }
  assert.deepEqual(plain(built.GameRelicReveal.revealTimings), plain(source.GameRelicReveal.revealTimings));
});

test('protected pack purchases, rolls, equipment effects and rewards match source', () => {
  const source = load().GameRelics, built = load(true).GameRelics;
  for (const pack of source.packs) {
    const sourceSave = {diamonds: 1000000, inventory: {Peanut: 1}, relics: source.emptySave()};
    const builtSave = plain(sourceSave);
    for (const roll of [0, 0.5, 0.94, 0.995, 0.999999]) {
      assert.deepEqual(plain(built.buyPack(builtSave, pack.id, false, () => roll)), plain(source.buyPack(sourceSave, pack.id, false, () => roll)));
      assert.deepEqual(plain(builtSave), plain(sourceSave));
    }
  }
  for (const relic of source.relics) assert.deepEqual(plain(built.effectsForKey(relic.key)), plain(source.effectsForKey(relic.key)));
});

test('save encryption still interoperates and rejects tampered backups', () => {
  function cipher(built) {
    const context = vm.createContext({window: {}, TextEncoder, TextDecoder, btoa, atob, crypto: require('node:crypto')});
    vm.runInContext(built ? decode('save-crypto.js') : read(root, 'save-crypto.js'), context, {timeout: 10000});
    return context.window.GameSaveCrypto;
  }
  const source = cipher(false), built = cipher(true), value = '{"inventory":{"Peanut":3},"diamonds":123,"label":"🍱"}';
  for (const purpose of ['backup', 'storage']) {
    assert.equal(built.open(source.seal(value, purpose), purpose), value);
    assert.equal(source.open(built.seal(value, purpose), purpose), value);
    const code = built.seal(value, purpose), data = Buffer.from(code.slice(5), 'base64url'); data[30] ^= 1;
    assert.throws(() => built.open('EAF2.' + data.toString('base64url'), purpose));
  }
});

test('fresh encryption is randomized without changing plaintext', () => {
  const {seal} = require('./protect-build.cjs');
  const source = Buffer.from(read(root, 'weather.js'));
  const first = seal(source), second = seal(source);
  assert.notDeepEqual(first.data, second.data);
  assert.notEqual(first.key, second.key);
  assert.equal(open(first.data, first.key), source.toString());
  assert.equal(open(second.data, second.key), source.toString());
});

test('daily model, labels and encrypted API replies are protected without changing the reward schedule', async () => {
  const context = vm.createContext({window: {}, Math});
  vm.runInContext(decode('daily-data.js'), context, {timeout: 10000});
  const rules = require('../daily-data.js');
  assert.deepEqual(plain(context.window.GameDailyModel.schedule), rules.schedule);
  assert.equal(context.window.GameDailyModel.ACTIVE_MS, 180000);
  for (const name of ['daily-data.js', 'daily-rewards.js']) {
    for (const file of report.scripts[name].parts) {
      const bytes = fs.readFileSync(path.join(output, file));
      assert.ok(!bytes.includes(Buffer.from('Daily Rewards')));
      assert.ok(!bytes.includes(Buffer.from('diamonds')));
    }
  }
  const {encodeDaily} = await import('../lib/daily-codec.mjs');
  const loaded = await runtime(); await loaded.api.ready;
  const value = {day: 31, reward: {diamonds: 1500}, activeMs: 180000};
  assert.deepEqual(plain(await loaded.api.json(encodeDaily(value), rules.route)), value);
});
