(() => {
  const INTERVAL = 30 * 60 * 1000;
  const DURATION = 5 * 60 * 1000;
  const events = [{type:"gold",chance:75},{type:"rainbow",chance:25}];
  // Shadow is available through personal potions and explicit admin events only.
  const types = ["gold","rainbow","shadow"];
  let personalWeather = null;
  const status = document.getElementById("weather-status");
  const name = document.getElementById("weather-name");
  const detail = document.getElementById("weather-detail");
  const effects = document.getElementById("weather-effects");
  const timer = document.getElementById("weather-countdown");
  let globalEvent = null;
  let syncing = false;
  let paintedType = "";
  // Fixed variation keeps visual effects separate from gameplay randomness.
  if (effects) for (let i = 0; i < 64; i++) {
    const sparkle = document.createElement("span");
    sparkle.className = "weather-sparkle";
    sparkle.style.cssText = `left:${(i * 37.7) % 100}%;--size:${6 + i % 8}px;--duration:${3 + i % 7 * .43}s;--delay:${-(i * .41) % 6}s;--drift:${i % 2 ? 26 : -26}px;--hue:${i % 7 * 50};`;
    effects.appendChild(sparkle);
  }
  function activeEvent(now) {
    if (!globalEvent || now < globalEvent.startsAt || now >= globalEvent.endsAt) return null;
    return globalEvent;
  }
  async function syncEvent() {
    if (typeof fetch !== "function" || syncing) return;
    syncing = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch("weather-event.json", {cache: "no-store", signal: controller.signal});
      if (!response.ok) return;
      const event = await response.json();
      if (event === null) globalEvent = null;
      else if (typeof event.id === "string" && event.id && types.includes(event.type) &&
          Number.isFinite(event.startsAt) && Number.isFinite(event.endsAt) &&
          [DURATION,180000].includes(event.endsAt - event.startsAt)) globalEvent = event;
      refresh();
    } catch {
      // Keep the last known event until its fixed end time if the feed is offline.
    } finally {
      clearTimeout(timeout);
      syncing = false;
    }
  }
  function eventTypeForRoll(roll) {
    let cumulative = 0;
    for (const event of events) {
      cumulative += event.chance;
      if (roll < cumulative / 100) return event.type;
    }
    return events[events.length - 1].type;
  }
  function scheduledType(slot) {
    // A shared 32-bit permutation selects the same weighted event for everyone.
    // Everyone uses the same half-hour slot, independent of arrival or reloads.
    let seed = (slot ^ 0x9e3779b9) >>> 0;
    seed = Math.imul(seed ^ (seed >>> 16), 0x21f0aaad);
    seed = Math.imul(seed ^ (seed >>> 15), 0x735a2d97);
    seed ^= seed >>> 15;
    return eventTypeForRoll((seed >>> 0) / 4294967296);
  }
  function currentWeather(now) {
    const slot = Math.floor(now / INTERVAL);
    const startsAt = slot * INTERVAL;
    const nextRoll = startsAt + INTERVAL;
    const event = activeEvent(now);
    if (event) return {...event, nextRoll};
    return {
      type: now < startsAt + DURATION ? scheduledType(slot) : "clear",
      startsAt, endsAt: startsAt + DURATION, nextRoll,
    };
  }
  function countdown(ms) {
    const seconds = Math.max(0, Math.ceil(ms / 1000));
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  }
  function refresh() {
    const now = Date.now();
    const weather = currentWeather(now);
    const type = weather.type;
    if (status) status.dataset.weather = type;
    const visualType = personalWeather?.() || type;
    if (effects && paintedType !== visualType) {
      effects.dataset.weather = visualType;
      paintedType = visualType;
    }
    if (name) name.textContent = {
      gold: "✦ Gold weather", rainbow: "🌈 Rainbow weather", shadow: "🌑 Shadow weather",
      clear: "☀ Clear skies",
    }[type];
    if (detail) detail.textContent = {
      gold: "Up to 20% Gold · rarer foods have lower odds", rainbow: "Up to 15% Rainbow · rarer foods have lower odds",
      shadow: "Up to 5% Shadow · rarer foods have lower odds",
      clear: `Next at ${new Date(weather.nextRoll).toLocaleTimeString([], {hour: "numeric", minute: "2-digit"})}`,
    }[type];
    if (timer) timer.textContent = type === "clear"
      ? `Next event in ${countdown(weather.nextRoll - now)}`
      : `Event ends in ${countdown(weather.endsAt - now)}`;
  }
  window.GameWeather = { current: () => currentWeather(Date.now()).type, event: () => currentWeather(Date.now()), setPersonalWeather: callback => {personalWeather=callback;refresh();} };
  refresh();
  setInterval(refresh, 1000);
  syncEvent();
  setInterval(syncEvent, 15000);
  document.addEventListener("visibilitychange", () => { refresh(); if (!document.hidden) syncEvent(); });
  window.addEventListener("pageshow", refresh);

})();
