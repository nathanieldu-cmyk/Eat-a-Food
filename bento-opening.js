(() => {
  // Keep the live website’s original card timing.
  const flipDelayMs = rarity => rarity === 'rare' ? 1050 : 1550;
  function createController(onChange, {schedule = setTimeout, cancel = clearTimeout, reducedMotion = false} = {}) {
    let box = null, total = 0, visible = 0, revealed = 0, phase = 'closed', generation = 0;
    const rarityOrder = ['rare', 'epic', 'legendary', 'mythic'];
    const timers = new Set();
    const snapshot = () => ({phase, total, box, visible, revealed});
    const emit = () => onChange(snapshot());
    function clear() { for (const timer of timers) cancel(timer); timers.clear(); }
    function later(ms, action) {
      const epoch = generation;
      const timer = schedule(() => { timers.delete(timer); if (epoch === generation && phase !== 'closed') action(); }, ms);
      timers.add(timer);
    }
    function close() { if (phase === 'closed') return; generation++; clear(); phase = 'closed'; emit(); }
    function revealCard() {
      revealed++; phase = 'revealed'; emit();
      if (revealed === box.foods.length) {
        later(450, () => { phase = 'complete'; emit(); later(reducedMotion ? 1000 : 2200, close); });
      } else later(450, nextCard);
    }
    function nextCard() {
      visible = revealed + 1; phase = 'back'; emit();
      later(flipDelayMs(box.foods[revealed].rarity), revealCard);
    }
    return {
      show(batch) {
        if (phase !== 'closed' || !Array.isArray(batch) || !batch.length || !batch.every(box =>
          ['normal', 'gold', 'rainbow'].includes(box.type) && Array.isArray(box.foods) && box.foods.length === 3 && box.foods.every(food =>
            typeof food.name === 'string' && ['rare', 'epic', 'legendary', 'mythic'].includes(food.rarity)))) return false;
        total = batch.length;
        const variantOrder = ['normal', 'gold', 'rainbow'];
        const grouped = new Map();
        for (const item of batch) for (const food of item.foods) {
          const variant = variantOrder.includes(food.variant) ? food.variant : item.type;
          const key = JSON.stringify([food.name, food.rarity, variant]);
          const existing = grouped.get(key);
          if (existing) existing.count++;
          else grouped.set(key, {...food, variant, count:1});
        }
        box = {type:batch.reduce((type, item) => variantOrder.indexOf(item.type) > variantOrder.indexOf(type) ? item.type : type, 'normal'),
          foodCount:batch.length * 3, foods:[...grouped.values()].sort((a,b) =>
            rarityOrder.indexOf(a.rarity) - rarityOrder.indexOf(b.rarity) ||
            (Number.isFinite(a.odds) ? a.odds : 0) - (Number.isFinite(b.odds) ? b.odds : 0))};
        generation++; visible = 0; revealed = 0; phase = 'opening'; emit(); later(1450, nextCard); return true;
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
    <svg class="bento-opening-art" viewBox="0 0 270 220" fill="none">
      <defs>
        <linearGradient id="bento-lacquer" x1="30" y1="90" x2="220" y2="175" gradientUnits="userSpaceOnUse"><stop stop-color="#45372e"/><stop offset="1" stop-color="#181e21"/></linearGradient>
        <linearGradient id="bento-rice" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fffef6"/><stop offset="1" stop-color="#e8dcc0"/></linearGradient>
      </defs>
      <ellipse cx="135" cy="185" rx="109" ry="17" fill="#634027" opacity=".17"/>
      <path d="M24 82 147 39 246 77v53q0 9-10 13l-109 39q-10 4-20 0l-74-28q-9-4-9-12Z" fill="url(#bento-lacquer)" stroke="#29221f" stroke-width="3" stroke-linejoin="round"/>
      <path d="m27 104 88 33 128-46v13l-128 46-88-33Z" style="fill:var(--bento-trim,#d7533e)"/>
      <path d="m115 136 128-46v40q0 8-10 12l-108 39-10 1Z" fill="#121c21" opacity=".6"/>
      <path d="m22 78 124-43q6-2 11 0l89 34q8 3 0 8l-125 45q-7 3-13 0L22 89q-10-5 0-11Z" style="fill:var(--bento-trim,#d7533e)" stroke="#402c24" stroke-width="3"/>
      <path d="m32 82 119-41 86 33-119 43Z" fill="#edcf94" stroke="#a86c3b" stroke-width="2"/>
      <path d="m40 82 58-20 36 14-58 21Z" fill="#faf3dc"/>
      <path d="m104 60 46-16 33 13-46 17Z" fill="#faf3dc"/>
      <path d="m82 100 55-20 38 15-56 20Z" fill="#faf3dc"/>
      <path d="m143 78 45-17 40 15-46 17Z" fill="#faf3dc"/>
      <path d="m99 60 83 33M76 99l114-40" stroke="#aa703f" stroke-width="4" stroke-linejoin="round"/>
      <ellipse cx="71" cy="80" rx="24" ry="10" fill="url(#bento-rice)" transform="rotate(-18 71 80)"/>
      <ellipse cx="68" cy="77" rx="7" ry="4" fill="#ca3934"/>
      <path d="m51 80 4-2m4 8 4-2m10-1 4-2m3-6 3-2m-19 2 3-1" stroke="#d8cdb1" stroke-width="2" stroke-linecap="round"/>
      <g transform="rotate(-18 143 60)"><rect x="121" y="53" width="42" height="14" rx="5" fill="#eb995d"/><path d="m125 54 8 12m1-12 8 12m1-12 8 12m1-12 7 10" stroke="#ffdab0" stroke-width="2"/></g>
      <g transform="rotate(-18 119 99)"><rect x="101" y="93" width="36" height="14" rx="3" fill="#efbd39"/><path d="M113 94v12m12-12v12" stroke="#d58b24" stroke-width="2"/><path d="M103 94h32" stroke="#fff0a3" stroke-width="2"/></g>
      <g fill="#4f863e" stroke="#376536" stroke-width="1.5"><circle cx="185" cy="75" r="8"/><circle cx="198" cy="73" r="8"/><circle cx="191" cy="66" r="9"/></g>
      <path d="m187 79 6-6 5 5" stroke="#a0b866" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="209" cy="81" rx="8" ry="4" fill="#e98b88" transform="rotate(-18 209 81)"/><ellipse cx="207" cy="78" rx="8" ry="4" fill="#f2b6a3" transform="rotate(-18 207 78)"/>
      <path d="m40 159 116 33M39 166l113 33" stroke="#6b4127" stroke-width="5" stroke-linecap="round"/><path d="m42 158 112 32M42 165l108 32" stroke="#d6a161" stroke-width="2" stroke-linecap="round"/>
      <g class="bento-opening-lid">
        <path d="m24 65 122-43q6-2 12 0l87 33v15l-123 45q-7 3-14 0L24 83Z" fill="#482b25" stroke="#35251f" stroke-width="3" stroke-linejoin="round"/>
        <path d="m24 65 122-43q6-2 12 0l87 33-123 46q-7 3-14 0Z" style="fill:var(--bento-trim,#d7533e)" stroke="#f0b37d" stroke-width="2"/>
        <path d="m43 64 108-37 77 29-108 39Z" fill="#712e2a" opacity=".5"/>
        <path d="m60 64 91-31 60 23-91 32Z" stroke="#f3cf91" stroke-width="1.5" opacity=".8"/>
        <path d="m109 59 26-9 20 8-26 9Z" fill="#f3cf91"/><path d="m121 57 9-3 8 3-9 4Z" fill="#be5b41"/>
      </g>
    </svg><span class="bento-opening-remaining"></span></div>
    <div class="bento-opening-cards"></div><button type="button" class="bento-opening-skip">Skip Reveal</button><p class="bento-opening-announcement sr-only" role="status" aria-live="polite"></p>`;
  document.body.appendChild(root);
  const cards = root.querySelector('.bento-opening-cards'), boxArt = root.querySelector('.bento-opening-box');
  const announcement = root.querySelector('.bento-opening-announcement');
  const skipButton = root.querySelector('.bento-opening-skip');
  const rarityNames = {rare:'Rare', epic:'Epic', legendary:'Legendary', mythic:'Mythic'};
  let soundStops = [];
  const cue = (name, delay = 0) => { const stop = window.GameSfx?.play(name, delay); if (typeof stop === "function") soundStops.push(stop); };
  let initialized = false, previousRevealed = 0, previousFocus = null, inerted = [];
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
  const controller = createController(state => {
    if (state.phase === 'closed') {
      root.hidden = true;
      for (const stop of soundStops) stop(); soundStops = [];
      window.GameSfx?.setPackOpening?.(false, 'bento');
      window.GameMusic?.setPackOpening?.(false);
      for (const [element, value] of inerted) element.inert = value;
      inerted = []; initialized = false;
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
    if (!initialized) {
      initialized = true; previousRevealed = 0;
      cards.replaceChildren();
      cue('bento-reference-opening');
      boxArt.dataset.variant = state.box.type;
      root.querySelector('.bento-opening-remaining').textContent = String(state.total);
      announcement.textContent = `Opening ${state.total} Bento ${state.total === 1 ? "Box" : "Boxes"}: ${state.box.foodCount} foods, least rare first.`;
      const columns = Math.min(5, state.box.foods.length);
      cards.style.setProperty('--bento-columns', String(columns));
      cards.style.setProperty('--bento-rows', String(Math.ceil(state.box.foods.length / columns)));
      cards.style.setProperty('--bento-mobile-columns', String(Math.min(3, columns)));
      for (const food of state.box.foods) {
        const card = document.createElement('div'); card.className = 'bento-food-card'; card.hidden = true;
        card.dataset.effect = food.rarity === 'rare' ? 'rare' : 'epic';
        card.dataset.rarity = food.rarity;
        card.dataset.variant = food.variant;
        card.innerHTML = `<div class="bento-food-flight"><div class="bento-food-flip"><div class="bento-food-back"></div><div class="bento-food-front" aria-hidden="true"><span class="bento-food-quantity" hidden></span><strong class="bento-food-name"></strong><span class="bento-food-art" aria-hidden="true"></span><span class="bento-food-odds"></span></div></div><span class="bento-food-rarity"></span></div>`;
        card.querySelector('.bento-food-name').textContent = food.name;
        const quantity = card.querySelector('.bento-food-quantity');
        quantity.hidden = food.count <= 1;
        quantity.textContent = `×${food.count}`;
        const art = card.querySelector('.bento-food-art');
        if (window.GameFoodArt) {
          art.innerHTML = window.GameFoodArt.render(food);
        } else {
          const sparkleClass = food.variant === 'gold' ? ' food-icon-golden' : food.variant === 'rainbow' ? ' food-icon-rainbow' : '';
          art.className = 'bento-food-art food-icon' + sparkleClass;
          art.innerHTML = '<span class="food-icon-emoji"></span>' + (sparkleClass ? `<span class="food-icon-sparkles">${'<span class="food-icon-sparkle">✦</span>'.repeat(6)}</span>` : '');
          art.querySelector('.food-icon-emoji').textContent = food.emoji || '🍱';
        }
        card.querySelector('.bento-food-odds').textContent = Number.isFinite(food.odds) ? `1 in ${food.odds.toLocaleString()}` : '';
        card.querySelector('.bento-food-rarity').textContent = rarityNames[food.rarity];
        card.setAttribute('aria-label', 'Unrevealed food'); cards.appendChild(card);
      }
    }
    root.dataset.phase = state.phase;
    boxArt.classList.toggle('is-opening', state.phase !== 'closed');
    [...cards.children].forEach((card, index) => {
      card.hidden = index >= state.visible;
      card.style.setProperty('--deal-index', String(index));
      card.classList.toggle('is-revealed', index < state.revealed);
      card.classList.toggle('is-charging', index === state.revealed && state.phase === 'back');
      card.querySelector('.bento-food-front').setAttribute('aria-hidden', String(index >= state.revealed));
      if (index < state.revealed) card.setAttribute('aria-label', `${state.box.foods[index].name}, ${rarityNames[state.box.foods[index].rarity]}${state.box.foods[index].count > 1 ? ', quantity ' + state.box.foods[index].count : ''}`);
    });
    if (state.phase === 'back') {
      const rarity = state.box.foods[state.revealed].rarity;
      cue(rarity === 'rare' ? 'bento-reference-rare' : 'bento-reference-epic');
      const activeCard = cards.children[state.revealed];
      const viewport = cards.getBoundingClientRect?.(), bounds = activeCard?.getBoundingClientRect?.();
      if (viewport && bounds && (bounds.bottom > viewport.bottom || bounds.top < viewport.top)) activeCard.scrollIntoView({block:'nearest', behavior:reducedMotion ? 'instant' : 'smooth'});
    }
    if (state.revealed > previousRevealed) {
      const food = state.box.foods[state.revealed - 1];
      announcement.textContent = `${food.name}, ${rarityNames[food.rarity]}${food.count > 1 ? ", quantity " + food.count : ""}.`;
      previousRevealed = state.revealed;
      const activeCard = cards.children[state.revealed - 1];
      const viewport = cards.getBoundingClientRect?.(), bounds = activeCard?.getBoundingClientRect?.();
      if (viewport && bounds && (bounds.bottom > viewport.bottom || bounds.top < viewport.top)) activeCard.scrollIntoView({block:'nearest', behavior:reducedMotion ? 'instant' : 'smooth'});
    }
  }, {reducedMotion});
  // Rewards are already saved before the animation opens; skipping only closes it.
  skipButton.addEventListener('click', event => { event.stopPropagation(); controller.close(); });
  root.addEventListener('click', () => { if (controller.snapshot().phase === 'complete') controller.close(); });
  window.addEventListener('keydown', event => {
    if (!controller.isOpen()) return;
    event.stopImmediatePropagation();
    if (event.key === 'Escape') { event.preventDefault(); controller.close(); }
    if (event.key === 'Tab') { event.preventDefault(); skipButton.focus(); }
  }, true);
  window.GameBentoOpening = {show:controller.show, close:controller.close, isOpen:controller.isOpen};
})();
