const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {test} = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8');
const start = source.indexOf('  const GUEST_SAVE_KEY');
const end = source.indexOf('  function startGame', start);
const code = source.slice(start, end);

function boot() {
  const timers = new Map();
  const events = new Map();
  const elements = {
    'save-conflict-dialog': {
      open: false,
      showModal() { this.open = true; },
      close() { this.open = false; },
    },
    'save-conflict-title': {},
    'save-conflict-message': {},
    'save-conflict-reload': {},
  };
  const starts = [];
  let request;
  let reloaded = false;
  const context = {
    AbortController,
    document: {getElementById: id => elements[id]},
    window: {
      navigator: {locks: {
        request(name, options, callback) {
          return new Promise((resolve, reject) => {
            options.signal?.addEventListener('abort', () => reject(options.signal.reason));
            request = {
              name, options,
              grant: () => Promise.resolve(callback()).then(resolve, reject),
            };
          });
        },
      }},
      addEventListener(name, listener) { events.set(name, listener); },
      location: {reload() { reloaded = true; }},
    },
    setTimeout(callback) { const id = Symbol(); timers.set(id, callback); return id; },
    clearTimeout(id) { timers.delete(id); },
    startGame(active) { starts.push(active); },
  };
  const ready = vm.runInNewContext(code + '\nopenGame();', context);
  return {
    ready, request, timers, events, elements, starts,
    reloaded: () => reloaded,
  };
}

test('a briefly held save lock is queued and the game starts without a prompt or reload', async () => {
  const game = boot();
  assert.equal(game.starts.length, 0);
  assert.equal(game.request.name, 'eat-a-food-save:sprinkleFeastSave');
  assert.equal(game.request.options.ifAvailable, undefined);
  game.request.grant();
  await game.ready;
  assert.equal(game.starts.length, 1);
  assert.equal(game.starts[0](), true);
  assert.equal(game.timers.size, 0);
  assert.equal(game.elements['save-conflict-dialog'].open, false);
  assert.equal(game.reloaded(), false);
  game.events.get('pagehide')();
  assert.equal(game.starts[0](), false);
});

test('a waiting tab opens automatically once the other tab releases the save', async () => {
  const game = boot();
  for (const callback of game.timers.values()) callback();
  assert.equal(game.elements['save-conflict-dialog'].open, true);
  assert.equal(game.elements['save-conflict-reload'].hidden, true);
  assert.equal(game.starts.length, 0);
  game.request.grant();
  await game.ready;
  assert.equal(game.elements['save-conflict-dialog'].open, false);
  assert.equal(game.starts.length, 1);
  assert.equal(game.reloaded(), false);
  game.events.get('pagehide')();
});

test('leaving a waiting tab cancels its request and never starts the game', async () => {
  const game = boot();
  game.events.get('pagehide')();
  await game.ready;
  assert.equal(game.request.options.signal.aborted, true);
  assert.equal(game.starts.length, 0);
  assert.equal(game.timers.size, 0);
});
