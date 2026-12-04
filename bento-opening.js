(() => {
  function createController(onChange, {schedule = setTimeout, cancel = clearTimeout, reducedMotion = false} = {}) {
    let boxes = [], boxIndex = 0, visible = 0, revealed = 0, phase = 'closed', generation = 0;
    const timers = new Set();
    const snapshot = () => ({phase, boxIndex, total: boxes.length, box: boxes[boxIndex], visible, revealed});
    const emit = () => onChange(snapshot());
    function clear() { for (const timer of timers) cancel(timer); timers.clear(); }
    function later(ms, action) {
      const epoch = generation;
      const timer = schedule(() => { timers.delete(timer); if (epoch === generation && phase !== 'closed') action(); }, ms);
      timers.add(timer);
    }
    function close() { if (phase === 'closed') return; generation++; clear(); phase = 'closed'; emit(); }
    function nextCard() {
      visible++; phase = 'back'; emit();
      const rare = boxes[boxIndex].foods[visible - 1].rarity === 'rare';
      later(rare ? 1050 : 1550, () => {
        revealed = visible; phase = 'revealed'; emit();
        later(450, () => {
          if (revealed < 3) nextCard();
          else { phase = 'complete'; emit(); later(reducedMotion ? 1000 : 1800, () => {
            if (boxIndex + 1 < boxes.length) { boxIndex++; openBox(); } else close();
          }); }
        });
      });
    }
    function openBox() { visible = 0; revealed = 0; phase = 'opening'; emit(); later(1450, nextCard); }
    return {
      show(batch) {
        if (phase !== 'closed' || !Array.isArray(batch) || !batch.length || !batch.every(box =>
          ['normal', 'gold', 'rainbow'].includes(box.type) && Array.isArray(box.foods) && box.foods.length === 3 && box.foods.every(food =>
            typeof food.name === 'string' && ['rare', 'epic', 'legendary', 'mythic'].includes(food.rarity)))) return false;
        boxes = batch.map(box => ({type:box.type, foods:box.foods.map(food => ({...food}))}));
        generation++; boxIndex = 0; openBox(); return true;
      },
      close, isOpen: () => phase !== 'closed', snapshot,
    };
  }
  window.GameBentoOpeningController = {createController};
  if (typeof document === 'undefined') return;

  const root = document.createElement('section');
  root.className = 'bento-opening'; root.hidden = true; root.tabIndex = -1;
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Opening Bento Boxes');
  root.innerHTML = `<div class="bento-opening-box" aria-hidden="true">
    <svg class="bento-opening-art" viewBox="0 0 180 150" fill="none">
      <ellipse cx="91" cy="131" rx="68" ry="11" fill="#633521" opacity=".18"/>
      <path d="M18 69 91 43l72 27v42c0 7-5 11-13 14l-53 19c-5 2-10 2-16 0l-52-20c-7-3-11-7-11-14Z" fill="#9e2c26" stroke="#4d2821" stroke-width="4" stroke-linejoin="round"/>
      <path d="m91 92 72-22v40c0 7-5 11-13 14l-53 19-6 1Z" fill="#72231f"/>
      <path d="m18 69 73-27 72 28-73 27Z" fill="#f5dcac" stroke="#4d2821" stroke-width="4" stroke-linejoin="round"/>
      <path d="m28 69 62-22 60 23-60 22Z" fill="#f9efd2"/>
      <path d="m91 49-1 41M60 60l61 21" stroke="#b67d4f" stroke-width="3"/>
      <path d="m37 68 21-7 25 10-22 8Z" fill="#fffaf0"/>
      <path d="m38 67 6 2m4-6 6 2m7 1 6 2m-10 2 6 2" stroke="#dacdb0" stroke-width="2" stroke-linecap="round"/>
      <path d="m100 56 21 8-16 6-12-5Z" fill="#6e9b40"/>
      <ellipse cx="120" cy="76" rx="14" ry="6" fill="#ed8b56" transform="rotate(-12 120 76)"/>
      <path d="m109 74 16 4m-11-7 16 4" stroke="#ffd8a5" stroke-width="2"/>
      <ellipse cx="79" cy="80" rx="12" ry="5" fill="#fffaf0"/><ellipse cx="79" cy="80" rx="5" ry="3" fill="#c64a39"/>
      <g class="bento-opening-lid"><path d="m14 57 77-28 77 29v15L91 101 14 72Z" fill="#c94938" stroke="#4d2821" stroke-width="4" stroke-linejoin="round"/><path d="m14 57 77-28 77 29-77 29Z" fill="#df6750"/><path d="m34 57 57-20 56 21-56 20Z" fill="#ac332b" stroke="#f0a577" stroke-width="2"/><path d="m72 57 19-7 19 7-19 8Z" fill="#f4d7a0"/></g>
    </svg><span class="bento-opening-remaining"></span></div>
    <div class="bento-opening-cards"></div><p class="bento-opening-announcement sr-only" role="status" aria-live="polite"></p>`;
  document.body.appendChild(root);
  const cards = root.querySelector('.bento-opening-cards'), boxArt = root.querySelector('.bento-opening-box');
  const announcement = root.querySelector('.bento-opening-announcement');
  const rarityNames = {rare:'Rare', epic:'Epic', legendary:'Legendary', mythic:'Mythic'};
  let soundStops = [];
  const cue = name => { const stop = window.GameSfx?.play(name); if (typeof stop === "function") soundStops.push(stop); };
  let previousBox = -1, previousRevealed = 0, previousVisible = 0, previousFocus = null, inerted = [];
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
  const controller = createController(state => {
    if (state.phase === 'closed') {
      root.hidden = true;
      for (const stop of soundStops) stop(); soundStops = [];
      window.GameSfx?.setPackOpening?.(false, 'bento');
      window.GameMusic?.setPackOpening?.(false);
      for (const [element, value] of inerted) element.inert = value;
      inerted = []; previousBox = -1;
      if (previousFocus?.isConnected) previousFocus.focus({preventScroll:true});
      else document.getElementById('shop-close')?.focus({preventScroll:true});
      return;
    }
    if (root.hidden) {
      window.GameMusic?.setPackOpening?.(true);
      window.GameSfx?.setPackOpening?.(true, 'bento');
      window.GameSfx?.prepareBento?.();
      previousFocus = document.activeElement;
      inerted = [...document.body.children].filter(element => element !== root && element.tagName !== 'SCRIPT').map(element => [element, element.inert]);
      for (const [element] of inerted) element.inert = true;
      root.hidden = false; root.focus({preventScroll:true});
    }
    if (previousBox !== state.boxIndex) {
      previousBox = state.boxIndex; previousRevealed = 0; previousVisible = 0;
      cards.replaceChildren();
      cue('bento-reference-opening');
      boxArt.dataset.variant = state.box.type;
      root.querySelector('.bento-opening-remaining').textContent = String(state.total - state.boxIndex);
      announcement.textContent = `Opening Bento Box ${state.boxIndex + 1} of ${state.total}.`;
      for (const food of state.box.foods) {
        const card = document.createElement('div'); card.className = 'bento-food-card'; card.hidden = true;
        card.dataset.effect = food.rarity === 'rare' ? 'rare' : 'epic';
        card.dataset.rarity = food.rarity;
        card.innerHTML = `<div class="bento-food-flight"><div class="bento-food-flip"><div class="bento-food-back"></div><div class="bento-food-front" aria-hidden="true"><strong class="bento-food-name"></strong><span class="bento-food-art" aria-hidden="true"></span><span class="bento-food-odds"></span></div></div><span class="bento-food-rarity"></span></div>`;
        card.querySelector('.bento-food-name').textContent = food.name;
        card.querySelector('.bento-food-art').textContent = food.emoji || '🍱';
        card.querySelector('.bento-food-odds').textContent = Number.isFinite(food.odds) ? `1 in ${food.odds.toLocaleString()}` : '';
        card.querySelector('.bento-food-rarity').textContent = rarityNames[food.rarity];
        card.setAttribute('aria-label', 'Unrevealed food'); cards.appendChild(card);
      }
    }
    root.dataset.phase = state.phase;
    boxArt.classList.toggle('is-opening', state.phase === 'opening' || state.phase === 'back');
    [...cards.children].forEach((card, index) => {
      card.hidden = index >= state.visible;
      card.style.setProperty('--card-position', String(index - (state.visible - 1) / 2));
      card.classList.toggle('is-revealed', index < state.revealed);
      card.classList.toggle('is-charging', index === state.visible - 1 && state.phase === 'back');
      card.querySelector('.bento-food-front').setAttribute('aria-hidden', String(index >= state.revealed));
      if (index < state.revealed) card.setAttribute('aria-label', `${state.box.foods[index].name}, ${rarityNames[state.box.foods[index].rarity]}`);
    });
    if (state.visible > previousVisible) { cue(state.box.foods[state.visible - 1].rarity === 'rare' ? 'bento-reference-rare' : 'bento-reference-epic'); previousVisible = state.visible; }
    if (state.revealed > previousRevealed) {
      const food = state.box.foods[state.revealed - 1];
      announcement.textContent = `${food.name}, ${rarityNames[food.rarity]}.`;
      previousRevealed = state.revealed;
    }
  }, {reducedMotion});
  root.addEventListener('click', () => { if (controller.snapshot().phase === 'complete') controller.close(); });
  window.addEventListener('keydown', event => {
    if (!controller.isOpen()) return;
    event.stopImmediatePropagation();
    if (event.key === 'Escape') { event.preventDefault(); controller.close(); }
    if (event.key === 'Tab') { event.preventDefault(); root.focus(); }
  }, true);
  window.GameBentoOpening = {show:controller.show, close:controller.close, isOpen:controller.isOpen};
})();
