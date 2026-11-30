const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {test} = require('node:test');
const key = 'eatAFoodEncryptedSave';
const legacyKey = 'sprinkleFeastSave';
const source = fs.readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8');
const harness = fs.readFileSync(path.join(__dirname, 'bento.test.cjs'), 'utf8').split('const thresholds =')[0]
  .replace('  const storage = new Map();', '  const storage = sharedLocal;')
  .replace('window: {}, Math: math, console,', 'window: {}, Math: math, console, sessionStorage: tabStorage,')
  .replace('loadSave, makeSaveCode,', 'writeSave, claimRainbowPepper, loadSave, makeSaveCode,')
  .replace('    renderShop = () => {};', '    renderShop = () => {}; renderInventory = () => {}; renderFoodIndex = () => {};');
const plain = value => JSON.parse(JSON.stringify(value));
function boot(local = new Map(), session = new Map(), unavailable = {}) {
  const tabStorage = {
    getItem(k) { if (unavailable.session) throw Error('blocked'); return session.get(k) ?? null; },
    setItem(k, value) { if (unavailable.session) throw Error('blocked'); session.set(k, value); },
  };
  const ctx = {require, __dirname, console, sharedLocal: local, tabStorage};
  vm.runInNewContext(harness + '\nglobalThis.bootTab=boot;', ctx);
  const game = ctx.bootTab(null, true);
  return {...game, local, session};
}

test('startup proceeds immediately even when another tab holds the old save lock', () => {
  const start = source.indexOf('  function openGame()');
  const end = source.indexOf('  function startGame', start);
  let starts = 0;
  vm.runInNewContext(source.slice(start, end) + '\nopenGame();', {
    window: {navigator: {locks: {request() {throw Error('must not request the shared save lock');}}}},
    startGame() {starts++;},
  });
  assert.equal(starts, 1);
});
test('first visits start fresh, autosave, and reopen the device’s last progress', () => {
  const first = boot();
  assert.deepEqual(plain(first.save.inventory), {Peanut: 1});
  assert.equal(first.save.diamonds, 0);
  assert.equal(first.save.tutorial.step, 'start');
  assert.ok(first.local.has(key)); assert.ok(first.session.has(key));
  first.save.diamonds = 72; first.save.inventory.Cheese = 3; first.persistSave();
  const reopened = boot(first.local);
  assert.equal(reopened.save.diamonds, 72); assert.equal(reopened.save.inventory.Cheese, 3);
});
test('each open tab keeps its own progress through other tabs’ autosaves and reloads', () => {
  const first = boot(); first.save.diamonds = 50; first.persistSave();
  const second = boot(first.local); assert.equal(second.save.diamonds, 50);
  second.save.diamonds = 12; second.persistSave();
  assert.equal(first.loadSave().diamonds, 50);
  assert.equal(boot(first.local, first.session).save.diamonds, 50);
  first.save.diamonds += 1; first.persistSave();
  assert.equal(boot(second.local, second.session).save.diamonds, 12);
  assert.equal(boot(first.local).save.diamonds, 51);
});
test('restoring a backup changes only its receiving tab and never links copies', () => {
  const original = boot(); original.save.diamonds = 100; original.persistSave();
  const code = original.makeSaveCode(); const originalSession = original.session.get(key);
  const target = boot(original.local); target.save.diamonds = 40; target.persistSave();
  assert.equal(target.writeSave(target.readSaveCode(code)), true);
  const restored = boot(target.local, target.session);
  assert.equal(restored.save.diamonds, 100);
  restored.save.diamonds = 7; restored.persistSave();
  assert.equal(original.session.get(key), originalSession);
  assert.equal(original.save.diamonds, 100);
  assert.equal(boot(original.local, original.session).save.diamonds, 100);
  original.save.diamonds += 1; original.persistSave();
  assert.equal(boot(restored.local, restored.session).save.diamonds, 7);
});
test('a copied save on another device evolves independently and exporting does not change its source', () => {
  const original = boot(); original.save.diamonds = 100; original.persistSave();
  const before = original.local.get(key); const code = original.makeSaveCode();
  assert.equal(original.local.get(key), before);
  const otherDevice = boot(); otherDevice.writeSave(otherDevice.readSaveCode(code));
  const restored = boot(otherDevice.local, otherDevice.session);
  restored.save.diamonds = 1; restored.persistSave();
  assert.equal(original.local.get(key), before); assert.equal(original.save.diamonds, 100);
  original.save.diamonds = 101; original.persistSave();
  assert.equal(boot(restored.local).save.diamonds, 1);
});
test('existing legacy progress is preserved without writing to old tabs’ shared key', () => {
  const fixture = boot(); fixture.save.diamonds = 86; fixture.save.inventory.Cheese = 4;
  const old = JSON.stringify(fixture.save); const local = new Map([[legacyKey, old]]);
  const migrated = boot(local);
  assert.equal(migrated.save.diamonds, 86); assert.equal(migrated.save.inventory.Cheese, 4);
  migrated.save.diamonds += 1; migrated.persistSave();
  assert.equal(local.get(legacyKey), old);
  assert.equal(boot(local).save.diamonds, 87);
});
test('a tab keeps playing independently if session storage is unavailable', () => {
  const first = boot(new Map(), new Map(), {session: true});
  first.save.diamonds = 25; first.persistSave();
  first.local.set(key, JSON.stringify({...first.save, diamonds: 99}));
  assert.equal(first.loadSave().diamonds, 25);
  first.save.diamonds += 1; assert.equal(first.persistSave(), true);
  assert.equal(first.save.diamonds, 26);
});
test('another tab’s gift ledger and inventory cannot alter this save', () => {
  const first = boot(); const second = boot(first.local);
  second.save.inventory['Rainbow Pepper'] = 9; second.save.giveawayClaims.shared = true; second.persistSave();
  const now = Date.now();
  assert.equal(first.claimRainbowPepper({id:'shared',type:'rainbow-pepper',startsAt:now-1000,endsAt:now+59000}), true);
  assert.equal(first.save.inventory['Rainbow Pepper'], 1);
  assert.equal(second.save.inventory['Rainbow Pepper'], 9);
});

test('migrating an older tab snapshot does not overwrite a newer encrypted device backup', () => {
  const current=boot(); current.save.diamonds=90; current.persistSave();
  const before=current.local.get(key);
  const oldSession=new Map([['eatAFoodLastSave',JSON.stringify({...current.save,diamonds:5})]]);
  const older=boot(current.local,oldSession);
  assert.equal(older.save.diamonds,5);
  assert.equal(current.local.get(key),before);
  assert.equal(boot(current.local).save.diamonds,90);
  assert.match(oldSession.get(key),/^EAF2\./);
});
