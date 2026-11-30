const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {test} = require('node:test');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'save-crypto.js'), 'utf8');
function codec() {
  const context = {window:{}, TextEncoder, TextDecoder, btoa, atob, crypto};
  vm.runInNewContext(source, context);
  return context.window.GameSaveCrypto;
}
const harness = fs.readFileSync(path.join(__dirname,'bento.test.cjs'),'utf8').split('const thresholds =')[0];
const ctx = {require,__dirname,console};
vm.runInNewContext(harness+'\nglobalThis.bootGame=boot;',ctx);
function mutate(code, index) {
  const bytes = Buffer.from(code.slice(5), 'base64url');
  bytes[index] ^= 1;
  return 'EAF2.' + bytes.toString('base64url');
}
test('portable saves conceal all progress fields and use fresh randomness for each copy', () => {
  const g = ctx.bootGame(); g.save.diamonds = 1234567; g.save.inventory.Cheese = 19;
  const first = g.makeSaveCode(), second = g.makeSaveCode();
  assert.match(first, /^EAF2\.[A-Za-z0-9_-]+$/); assert.notEqual(first, second);
  for (const field of ['Peanut','Cheese','diamonds','inventory','1234567']) assert.ok(!first.includes(field));
  assert.throws(() => JSON.parse(first));
  assert.equal(ctx.bootGame().readSaveCode(first).diamonds, 1234567);
  assert.equal(ctx.bootGame().readSaveCode(second).inventory.Cheese, 19);
});
test('altering the nonce, ciphertext, or authentication tag rejects the entire backup without changing progress', () => {
  const source = ctx.bootGame(); source.save.diamonds = 77;
  const code = source.makeSaveCode(), target = ctx.bootGame(); const before = JSON.stringify(target.save);
  const bytes = Buffer.from(code.slice(5), 'base64url');
  for (const index of [0,23,24,Math.floor(bytes.length/2),bytes.length-1]) {
    assert.equal(target.readSaveCode(mutate(code,index)), null);
    assert.equal(JSON.stringify(target.save),before);
  }
  for (const bad of [code.slice(0,-1),code+'!',code.replace('EAF2.','EAF3.'),'EAF2.AAAA',' '.repeat(6*1024*1024+1)]) {
    assert.equal(target.readSaveCode(bad),null);
  }
  assert.equal(target.readSaveCode(' \n'+code+'\n ').diamonds,77);
});
test('plain JSON backups and encrypted browser snapshots cannot bypass portable import validation', () => {
  const g=ctx.bootGame(), raw=JSON.stringify({format:'eat-a-food-save',version:1,progress:g.save});
  assert.equal(g.readSaveCode(raw),null);
  assert.equal(g.readSaveCode(g.saveCrypto.seal(raw,'storage')),null);
  assert.equal(g.readSaveCode(g.storage.get('eatAFoodEncryptedSave')),null);
});
test('browser autosaves are encrypted synchronously and legacy browser progress migrates intact', () => {
  const g=ctx.bootGame({version:2,inventory:{Peanut:4,Cheese:7},equipped:'Cheese',diamonds:456,bestRun:25});
  const encoded=g.storage.get('eatAFoodEncryptedSave');
  assert.match(encoded,/^EAF2\./); assert.ok(!encoded.includes('Cheese'));
  assert.equal(g.readStoredSave().diamonds,456); assert.equal(g.readStoredSave().inventory.Cheese,7);
  g.save.diamonds=457; assert.equal(g.persistSave(),true);
  assert.equal(g.readStoredSave().diamonds,457);
});
test('independent cipher instances open the same versioned saves but reject different purposes', () => {
  const one=codec(),two=codec(),raw='{"name":"雪だるま 🍱","diamonds":91}';
  for(const purpose of ['backup','storage']) {
    const code=one.seal(raw,purpose);
    assert.equal(two.open(code,purpose),raw);
    assert.throws(()=>two.open(code,purpose==='backup'?'storage':'backup'));
  }
});
