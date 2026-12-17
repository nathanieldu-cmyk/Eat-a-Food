(() => {
  const saveCrypto = window.GameSaveCrypto;
  delete window.GameSaveCrypto;
  const GAME_VERSION = (() => {
    const release = document.querySelector?.('meta[data-game-version]')?.getAttribute('data-game-version');
    if (release) return Number(release) || 0;
    const src = (document.currentScript && document.currentScript.src) || "";
    const match = src.match(/[?&]v=(\d+)/);
    return match ? Number(match[1]) : 0;
  })();
  const LEGACY_SAVE_KEY = "sprinkleFeastSave";

  function openGame() {
    return startGame();
  }

  function startGame() {
  try {
  const canvas = document.getElementById("arena");
  const touchStickEl = document.getElementById("touch-stick");
  const touchKnobEl = document.getElementById("touch-knob");
  const moveStick = { x: 0, y: 0 };
  const touchControl = { moveId: null, cameraId: null, originX: 0, originY: 0, cameraX: 0, cameraY: 0 };

  const uuid = () =>
    (crypto.randomUUID && crypto.randomUUID()) ||
    `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;

  const pointsEl = document.getElementById("points");
  const nextFoodEl = document.getElementById("next-food");
  const bestRunEl = document.getElementById("best-run");
  const diamondsEl = document.getElementById("diamonds");
  const foodCountEl = document.getElementById("food-count");
  const foodFillEl = document.getElementById("food-fill");
  const foodNextEl = document.getElementById("food-next");
  const peanutMeterHintEl = document.getElementById("peanut-meter-hint");
  const equippedLineEl = document.getElementById("equipped-line");
  const inventoryGridEl = document.getElementById("inventory-grid");
  const inventoryScrollEl = document.getElementById("inventory-scroll");
  const craftAllSlotEl = document.getElementById("craft-all-slot");
  const craftListEl = document.getElementById("craft-list");
  const craftModal = document.getElementById("craft-modal");
  const craftCloseBtn = document.getElementById("craft-close");
  const craftBtn = document.getElementById("craft-btn");
  const overlayCraftBtn = document.getElementById("overlay-craft-btn");
  const relicModal = document.getElementById("relic-modal");
  const relicBtn = document.getElementById("relic-btn");
  const relicCloseBtn = document.getElementById("relic-close");
  const relicListEl = document.getElementById("relic-list");
  const relicTierEl = document.getElementById("relic-tier");
  const relicStatusEl = document.getElementById("relic-status");
  let relicReturnFocus = null;
  let relicPurchaseBusy = false;
  const relicPacksEl = document.getElementById("relic-packs");
  let relicActiveTab = "collection";
  const indexModal = document.getElementById("index-modal");
  const indexRowsEl = document.getElementById("index-rows");
  const indexScrollEl = document.getElementById("index-scroll");
  const indexBtn = document.getElementById("index-btn");
  const indexCloseBtn = document.getElementById("index-close");
  const indexCountEl = document.getElementById("index-count");
  let indexReturnFocus = null;
  const inventoryModal = document.getElementById("inventory-modal");
  const inventoryBtn = document.getElementById("inventory-btn");
  const shopBtn = document.getElementById("shop-btn");
  const overlayInventoryBtn = document.getElementById("overlay-inventory-btn");
  const overlayShopBtn = document.getElementById("overlay-shop-btn");
  const shopModal = document.getElementById("shop-modal");
  let shopActiveTab = "bento";
  const shopCloseBtn = document.getElementById("shop-close");
  const shopListEl = document.getElementById("shop-list");
  const shopDiamondsEl = document.getElementById("shop-diamonds");
  const bentoSlotEl = document.getElementById("bento-slot");
  const bentoResultsEl = document.getElementById("bento-results");
  const invCloseBtn = document.getElementById("inv-close");
  const endBtn = document.getElementById("end-btn");
  const autoFarmBtn = document.getElementById("auto-farm-btn");
  const multiBtn = document.getElementById("multi-btn");
  const multiModal = document.getElementById("multi-modal");
  const multiCloseBtn = document.getElementById("multi-close");
  const multiStatusEl = document.getElementById("multi-status");
  const multiSetupEl = document.getElementById("multi-setup");
  const multiRoomEl = document.getElementById("multi-room");
  const multiNameEl = document.getElementById("multi-name");
  function limitPlayerName(value) {
    const text=String(value||'');
    const parts=typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text),part=>part.segment):Array.from(text);
    return parts.slice(0,20).join('');
  }
  const arcadeUsername = limitPlayerName(window.FOOD_ARCADE_PROFILE?.displayName || window.FOOD_ARCADE_PROFILE?.username || '');
  if(arcadeUsername){multiNameEl.value=arcadeUsername;multiNameEl.readOnly=true;}
  const multiCodeEl = document.getElementById("multi-code");
  const multiCreateBtn = document.getElementById("multi-create");
  const multiJoinBtn = document.getElementById("multi-join");
  const multiLeaveBtn = document.getElementById("multi-leave");
  const multiCpusBtn = document.getElementById("multi-cpus");
  const multiCpuNoteEl = document.getElementById("multi-cpu-note");
  const multiRoomCodeEl = document.getElementById("multi-room-code");
  const multiPlayersEl = document.getElementById("multi-players");
  const multiLiveEl = document.getElementById("multi-live");
  const startBtn = document.getElementById("start-btn");
  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayMsg = document.getElementById("overlay-msg");
  const pullResultsEl = document.getElementById("pull-results");
  const luckEl = document.getElementById("luck");
  const luckLabelEl = document.getElementById("luck-label");
  const luckNoticeEl = document.getElementById("luck-notice");
  const potionStatusEl = document.getElementById("potion-status");
  const leaderboardEl = document.getElementById("leaderboard");
  const leaderboardListEl = document.getElementById("leaderboard-list");
  const afterRunActionsEl = document.getElementById("after-run-actions");

  const ARENA = 2880;
  const MAP_SCALE = ARENA / 720;
  const AREA_SCALE = MAP_SCALE * MAP_SCALE;
  const LOBBY_CAMERA_DISTANCE = 1150;
  const LOBBY_RADIUS = 420;
  const PORTAL_RADIUS = 120;
  const SHOP_PAD_RADIUS = 58;
  const SHOP_STALL_RADIUS = 62;
  const CRAFT_PAD_RADIUS = 58;
  const CRAFT_STALL_RADIUS = 62;
  const RELIC_PAD_RADIUS = 58;
  const RELIC_STALL_RADIUS = 62;
  const RUN_CAMERA_DISTANCE = 480;
  const BASE_FOOD_DRAW_RADIUS = 10 + Math.sqrt(10) * 2.2;
  const MIN_CAMERA_DISTANCE = 240;
  const MAX_CAMERA_DISTANCE = 1650 * MAP_SCALE;
  const POINTS_PER_FOOD = 1000;
  const WEATHER_UPGRADE_CHANCES = {
    gold: { common: 0.15, uncommon: 0.10, rare: 0.075,
      epic: 0.05, legendary: 0.025, mythic: 0.01 },
    rainbow: { common: 0.10, uncommon: 0.075, rare: 0.05,
      epic: 0.025, legendary: 0.01, mythic: 0.005 },
    shadow: { common: 0.05, uncommon: 0.04, rare: 0.02,
      epic: 0.01, legendary: 0.005, mythic: 0.001 },
  };
  const MAX_RIVALS = 5;
  const RANDOM_CPU_EVERY_MS = 8000;
  const MAX_SPRINKLES = Math.round(250 * AREA_SCALE);
  const MAX_XS_SPRINKLES = Math.round(140 * AREA_SCALE);
  const MAX_SMALL_SPRINKLES = Math.round(84 * AREA_SCALE);
  const MAX_MEDIUM_SPRINKLES = Math.round(1.5 * AREA_SCALE);
  const MAX_LARGE_SPRINKLES = Math.round(0.25 * AREA_SCALE);
  const MAX_XL_SPRINKLES = Math.max(1, Math.round(0.07 * AREA_SCALE));
  const START_MEDIUM_SPRINKLES = MAX_MEDIUM_SPRINKLES;
  const START_LARGE_SPRINKLES = MAX_LARGE_SPRINKLES;
  const SPEED_SCALE = 0.5; // all foods move 2x slower
  // Size stores the full sprinkle value. The model still grows at the old pace
  // and stops at the old max radius of 120.
  const SPRINKLE_GROWTH_SCALE = 55;
  const STORAGE_KEY = "eatAFoodEncryptedSave";
  const PREVIOUS_SAVE_KEY = "eatAFoodLastSave";
  let storedSaveData;
  let saveReloading = false;
  const SAVE_VERSION = 2;
  const SAVE_BACKUP_FORMAT = "eat-a-food-save";
  const MAX_SAVE_BACKUP_SIZE = 6 * 1024 * 1024;
  const TUTORIAL_STEPS = ["start", "collect", "end-run", "inventory", "equip", "close-inventory", "shop", "bento", "potions", "potions-info", "close-shop", "craft", "craft-info", "close-craft", "relics", "relics-info", "relic-packs", "relic-claim", "close-relics", "multiplayer", "multiplayer-info", "finish", "done"];
  const TUTORIAL_GIFT_STEPS = ["relics", "relics-info", "relic-packs", "relic-claim", "close-relics", "multiplayer", "multiplayer-info", "finish"];
  const LUCK_BASE = 1;
  const LUCK_EVERY = 10;
  const LUCK_STEP = 0.5;

  // Higher rarity always beats lower rarity on BOTH multiplier and speed.
  const RARITIES = [
    { id: "common", label: "Common", rank: 0, color: "#d7d7d7" },
    { id: "uncommon", label: "Uncommon", rank: 1, color: "#6dde8a" },
    { id: "rare", label: "Rare", rank: 2, color: "#6eb6ff" },
    { id: "epic", label: "Epic", rank: 3, color: "#c089ff" },
    { id: "legendary", label: "Legendary", rank: 4, color: "#ffb347" },
    { id: "mythic", label: "Mythic", rank: 5, color: "#ff6b9d" },
  ];

  // Speeds are irregular within a rarity (no sorted pattern), but higher
  // rarities are still generally faster on average.
  // odds = "1 in N" pull chance weight (higher N = rarer).
  if (!window.FOOD_LIST) throw new Error("foods.js failed to load");
  if (!window.GameRelics) throw new Error("Relics failed to load. Please refresh the game.");
  const FOOD_TIERS = window.FOOD_LIST.map((food) => ({
    name: food.name,
    emoji: food.emoji,
    rarity: food.rarity,
    multiplier: food.points,
    growth: food.growth,
    speed: food.speed,
    odds: food.odds,
    model: food.model,
    color: food.color,
    rim: food.rim,
  }));

  // One-time renames for saves from before mythic Sundae/Donut short names.
  function migrateFoodName(name, fromVersion) {
    if (fromVersion >= SAVE_VERSION) return name;
    if (name === "Rainbow Sundae") return "Sundae";
    if (name === "Golden Donut") return "Donut";
    if (name === "Donut") return "Glazed Donut";
    if (name === "Sundae") return "Parlor Sundae";
    if (name === "Golden Sundae") return "Golden Parlor Sundae";
    return name;
  }

  // Names replaced in foods.js. Applied from the saved name on each load.
  const FOOD_RENAMES = {
    Mochi: "Grapes",
    Butter: "Blueberry",
    Pretzel: "Kiwi",
    Cracker: "Candy",
    Brownie: "Lemon",
    "Glazed Donut": "Orange",
    Macaron: "Carrot",
    "Soft Serve": "Corn",
    Cheesecake: "Cheese",
    Churro: "Baugette",
    Crepe: "Tomato",
    "Fortune Cookie": "Pepper",
    "Ice Cream": "Salad",
    Gelato: "Snow Cone",
    Milkshake: "Soda",
    "Hot Fudge": "Chocolate",
    Fondue: "Milk",
    Tiramisu: "Taco",
    Tart: "Ice",
    Trifle: "Burger",
    Chestnut: "Banana",
    "Parlor Sundae": "Sundae",
    Feast: "Mooncake",
    "Crown Cake": "Sushi",
    "Wedding Cake": "Ramen",
    "Bento Box": "Ramen",
    Takeout: "Ramen",
    Lobster: "Hotdog",
    "Firework Cake": "Pizza",
    "Birthday Cake": "Cake",
    "Trophy Cake": "Steak",
    "Gift Feast": "Dumpling",
    "Cosmic Feast": "Rice",
    "Nebula Shake": "Nebula Sha",
  };

  function renameSheetFood(name) {
    let prefix = "";
    let base = name;
    if (name.startsWith("Golden ")) {
      prefix = "Golden ";
      base = name.slice(7);
    } else if (name.startsWith("Rainbow ") || name.startsWith("Shiny ")) {
      prefix = "Rainbow ";
      base = name.startsWith("Rainbow ") ? name.slice("Rainbow ".length) : name.slice("Shiny ".length);
    } else if (name.startsWith("Shadow ")) {
      prefix = "Shadow ";
      base = name.slice("Shadow ".length);
    }
    if (FOOD_RENAMES[base]) return prefix + FOOD_RENAMES[base];
    if (prefix === "Rainbow " && name.startsWith("Shiny ")) return prefix + base;
    return name;
  }

  // Small/medium: anywhere. Large: outer ring. XL: inside the inner two circles only.
  const LARGE_OUTER = 0.55;
  // Second arena ring is 0.38 of the half-width. Zone distance is corner-normalized.
  const INNER_TWO_RINGS = (0.38 * 0.5) / Math.SQRT1_2;
  const SPRINKLE_TYPES = [
    { key: "xs", points: 5, radius: 3, color: "#ffe8c8", zone: [0, 1] },
    { key: "small", points: 25, radius: 5, color: "#ff6b9d", zone: [0, 1] },
    { key: "medium", points: 75, radius: 9, color: "#7ec8ff", zone: [0, 1] },
    { key: "large", points: 200, radius: 14, color: "#b8f27a", zone: [LARGE_OUTER, 1] },
    { key: "xl", points: 1000, radius: 20, color: "#ffd166", zone: [0, INNER_TWO_RINGS] },
  ];
  const SPRINKLE_CAPS = {
    xs: MAX_XS_SPRINKLES,
    small: MAX_SMALL_SPRINKLES,
    medium: MAX_MEDIUM_SPRINKLES,
    large: MAX_LARGE_SPRINKLES,
    xl: MAX_XL_SPRINKLES,
  };

  function sprinkleType(key) {
    return SPRINKLE_TYPES.find((type) => type.key === key);
  }

  const CRAFT_COST = 20;

  // 1.5× of a two-decimal stat, rounded half up. Plain toFixed drifts by 0.01
  // on values like 0.91 × 1.5.
  function scaledSpeed(speed) {
    return Math.round(Math.round(speed * 100) * 1.5) / 100;
  }

  function makeGoldenFood(base) {
    return {
      name: `Golden ${base.name}`,
      emoji: base.emoji,
      rarity: base.rarity,
      multiplier: +(base.multiplier + 2).toFixed(2),
      growth: +(base.growth * 1.5).toFixed(2),
      speed: scaledSpeed(base.speed),
      odds: base.odds * 4, // craft-only; rarer than the normal food, still a whole number
      color: "#ffd700",
      rim: "#b8860b",
      isGolden: true,
      baseName: base.name,
    };
  }

  function makeShinyFood(golden) {
    return {
      name: `Rainbow ${golden.baseName}`,
      emoji: golden.emoji,
      rarity: golden.rarity,
      multiplier: +(golden.multiplier + 2).toFixed(2),
      growth: +(golden.growth * 1.5).toFixed(2),
      speed: scaledSpeed(golden.speed),
      odds: golden.odds * 4,
      color: "#f7fbff",
      rim: "#7ec8ff",
      isShiny: true,
      baseName: golden.baseName,
    };
  }

  function makeShadowFood(shiny) {
    return {
      name: `Shadow ${shiny.baseName}`,
      emoji: shiny.emoji,
      rarity: shiny.rarity,
      multiplier: +(shiny.multiplier + 2).toFixed(2),
      growth: +(shiny.growth * 1.5).toFixed(2),
      speed: scaledSpeed(shiny.speed),
      odds: shiny.odds * 4,
      color: "#2a1438",
      rim: "#9b5cff",
      isShadow: true,
      baseName: shiny.baseName,
    };
  }

  const GOLDEN_FOODS = FOOD_TIERS.map(makeGoldenFood);
  const SHINY_FOODS = GOLDEN_FOODS.map(makeShinyFood);
  const SHADOW_FOODS = SHINY_FOODS.map(makeShadowFood);
  const ALL_FOODS = [...FOOD_TIERS, ...GOLDEN_FOODS, ...SHINY_FOODS, ...SHADOW_FOODS];
  const tierByName = Object.fromEntries(ALL_FOODS.map((t) => [t.name, t]));
  const rarityById = Object.fromEntries(RARITIES.map((r) => [r.id, r]));
  const goldenByBase = Object.fromEntries(
    GOLDEN_FOODS.map((g) => [g.baseName, g])
  );
  const shinyByBase = Object.fromEntries(
    SHINY_FOODS.map((s) => [s.baseName, s])
  );
  const shadowByBase = Object.fromEntries(
    SHADOW_FOODS.map((s) => [s.baseName, s])
  );

  function variantClass(tier) {
    if (tier.isShadow) return "rarity-shadow";
    if (tier.isShiny) return "rarity-shiny";
    if (tier.isGolden) return "rarity-golden";
    return `rarity-${tier.rarity}`;
  }

  function foodLabelColor(tier) {
    if (tier.isShadow) return "#c89bff";
    if (tier.isShiny) return "#9ae7ff";
    if (tier.isGolden) return "#ffd700";
    return rarityById[tier.rarity]?.color || "#d7d7d7";
  }

  function variantLabel(tier) {
    if (tier.isShadow) return " · Shadow";
    if (tier.isShiny) return " · Rainbow";
    if (tier.isGolden) return " · Golden";
    return "";
  }

  function foodIconHtml(tier) {
    const variant = tier.isShadow ? "shadow" : tier.isShiny ? "rainbow" : tier.isGolden ? "golden" : "";
    const sparkles = variant
      ? `<span class="food-icon-sparkles">${'<span class="food-icon-sparkle">✦</span>'.repeat(6)}</span>`
      : "";
    return `<span class="food-icon${variant ? ` food-icon-${variant}` : ""}" aria-hidden="true"><span class="food-icon-emoji">${tier.emoji}</span>${sparkles}</span>`;
  }

  const POTION_DURATION_MS = 5 * 60 * 1000;
  const POTIONS = [
    {id:"gold", name:"Gold Potion", emoji:"🌟", cost:2000, detail:"Up to 15% Gold for 5 minutes. Common 15%, Uncommon 10%, Rare 7.5%, Epic 5%, Legendary 2.5%, Mythic 1%"},
    {id:"rainbow", name:"Rainbow Potion", emoji:"🌈", cost:5000, detail:"Up to 10% Rainbow for 5 minutes. Common 10%, Uncommon 7.5%, Rare 5%, Epic 2.5%, Legendary 1%, Mythic 0.5%"},
    {id:"shadow", name:"Shadow Potion", emoji:"🌑", cost:10000, detail:"Up to 5% Shadow for 5 minutes. Common 5%, Uncommon 4%, Rare 2%, Epic 1%, Legendary 0.5%, Mythic 0.1%"},
  ];

  const BENTO_COST = 1000;
  const BENTO_UNLOCK_MS = 2 * 60 * 60 * 1000;
  const BENTO_MAX_BOXES = 5;
  const BENTO_RUN_BASE_CHANCE = 1 / 8;
  const BENTO_FOODS = 3;
  const BENTO_LUCK_PER_OPEN = 0.05;
  const BENTO_SKIP_COST_PER_HOUR = 1000;
  // Percent chance of each rarity for one bento food, before permanent luck. Must add up to 100.
  // Commons and uncommons are left out, so bento boxes never give them.
  const BENTO_BASE_CHANCES = { rare: 69, epic: 29.5, legendary: 1, mythic: 0.5 };
  // Percent added for each full +100% permanent luck, taken only from Rare.
  const BENTO_CHANCE_PER_100_LUCK = { epic: 1, legendary: 0.25, mythic: 0.1 };
  const BENTO_CHANCE_CAPS = { epic: 40, legendary: 10 };

  function emptyBento() {
    return { locked: 0, lockedTypes: [], unlockStartedAt: 0, ready: 0, readyTypes: [], opened: 0 };
  }

  function readBentoTypes(raw, count) {
    return Array.from({ length: count }, (_, i) => Array.isArray(raw) && ["gold", "rainbow"].includes(raw[i]) ? raw[i] : "normal");
  }

  function readBento(raw) {
    const bento = emptyBento();
    if (!raw || typeof raw !== "object") return bento;
    // Ready boxes still occupy inventory space. Keep them first when loading
    // an older save that had more than five boxes.
    bento.ready = Math.min(BENTO_MAX_BOXES, Math.max(0, Math.floor(Number(raw.ready) || 0)));
    bento.locked = Math.min(BENTO_MAX_BOXES - bento.ready, Math.max(0, Math.floor(Number(raw.locked) || 0)));
    bento.readyTypes = readBentoTypes(raw.readyTypes, bento.ready);
    bento.lockedTypes = readBentoTypes(raw.lockedTypes, bento.locked);
    bento.unlockStartedAt = bento.locked ? Math.max(0, Number(raw.unlockStartedAt) || 0) || Date.now() : 0;
    bento.opened = Math.max(0, Math.floor(Number(raw.opened) || 0));
    return bento;
  }

  function emptyPotions() {
    return Object.fromEntries(POTIONS.map(potion => [potion.id, 0]));
  }

  function starterPotions() {
    return emptyPotions();
  }

  function emptyPotionEffect() {
    return { endsAt: 0, stacks: 0 };
  }

  function emptyActivePotions() {
    return Object.fromEntries(POTIONS.map(potion => [potion.id, emptyPotionEffect()]));
  }

  function formatRemaining(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return `${minutes}:${String(seconds).padStart(2, "0")}`;
  }

  function readPotionBag(raw) {
    const bag = emptyPotions();
    if (!raw || typeof raw !== "object") return bag;
    for (const key of Object.keys(bag)) {
      bag[key] = Math.max(0, Math.floor(Number(raw[key]) || 0));
    }
    return bag;
  }

  function defaultSave() {
    return {
      version: SAVE_VERSION,
      tutorial: { step: "start", completed: false },
      firstRunRewardClaimed: false,
      relics: window.GameRelics.emptySave(),
      inventory: { Peanut: 1 },
      equipped: "Peanut",
      bestRun: 0,
      carryPoints: 0,
      diamonds: 0,
      potions: starterPotions(),
      activePotions: emptyActivePotions(),
      bento: emptyBento(),
      discovered: { Peanut: true },
      giveawayClaims: {},
      dailyRewards: window.GameDailyModel?.empty() || {account:"",sequence:0,bentos:0,packs:[]},
      // Keep older builds from replaying retired inventory resets and grants.
      grantedGoldenCosmicFeast: true,
      grantedRamen: true,
      clearedToCracker: true,
      keptSingleCracker: true,
    };
  }

  function pickBestFromInventory(inventory) {
    let best = null;
    for (const tier of ALL_FOODS) {
      if (!(inventory[tier.name] > 0)) continue;
      if (
        !best ||
        rarityById[tier.rarity].rank > rarityById[best.rarity].rank ||
        (tier.rarity === best.rarity && tier.multiplier > best.multiplier) ||
        (tier.rarity === best.rarity &&
          tier.multiplier === best.multiplier &&
          (tier.isShadow ? 3 : tier.isShiny ? 2 : tier.isGolden ? 1 : 0) >
            (best.isShadow ? 3 : best.isShiny ? 2 : best.isGolden ? 1 : 0))
      ) {
        best = tier;
      }
    }
    return best || FOOD_TIERS[0];
  }

  function normalizeSave(parsed) {
    const next = defaultSave();
    // Saves from before the tutorial belong to returning players.
    next.tutorial = {step: TUTORIAL_STEPS.includes(parsed.tutorial?.step) ? parsed.tutorial.step : "done",
      completed: parsed.tutorial?.completed === true || (parsed.relics?.schema !== 2 && parsed.tutorial?.step === "done")};
    next.firstRunRewardClaimed = parsed.firstRunRewardClaimed !== false;
    const fromVersion = Number(parsed.version || 1);
    let renamed = false;
    if (parsed.inventory && typeof parsed.inventory === "object") {
      next.inventory = {};
      for (const [rawName, count] of Object.entries(parsed.inventory)) {
        const n = Math.floor(Number(count) || 0);
        const name = renameSheetFood(migrateFoodName(rawName, fromVersion));
        if (name !== rawName) renamed = true;
        if (n <= 0 || !tierByName[name]) continue;
        next.inventory[name] = (next.inventory[name] || 0) + n;
      }
      if (Object.keys(next.inventory).length === 0) next.inventory = { Peanut: 1 };
    }
    next.relics = window.GameRelics.normalize(parsed.relics, {completedTutorial: next.tutorial.completed, food: parsed.equipped});
    if (TUTORIAL_GIFT_STEPS.includes(next.tutorial.step)) window.GameRelics.unlockTutorialGift(next);
    const equippedName = renameSheetFood(migrateFoodName(parsed.equipped || "", fromVersion));
    if (equippedName !== (parsed.equipped || "")) renamed = true;
    if (equippedName && next.inventory[equippedName]) {
      next.equipped = equippedName;
    } else {
      next.equipped = pickBestFromInventory(next.inventory).name;
    }
    next.bestRun = Math.max(0, Number(parsed.bestRun || 0));
    const carried = Number(parsed.carryPoints);
    next.carryPoints = Number.isFinite(carried) && carried >= 0
      ? carried % POINTS_PER_FOOD : 0;
    const pending = parsed.pendingRun;
    if (Number.isFinite(pending?.points) && pending.points >= 0 &&
        Number.isFinite(pending.carryPoints) && pending.carryPoints >= 0 &&
        Array.isArray(pending.foodWeather)) {
      next.pendingRun = {
        points: pending.points,
        carryPoints: pending.carryPoints % POINTS_PER_FOOD,
        foodWeather: pending.foodWeather,
        relicKey: window.GameRelics.parseKey(pending.relicKey) ? pending.relicKey : null,
        bentoFrenzy: pending.bentoFrenzy === true,
        foodPotionEffects: pending.foodWeather.map((_,i) => foodPotionEffects(pending.foodPotionEffects?.[i])),
      };
    }
    next.diamonds = Math.max(0, Math.floor(Number(parsed.diamonds) || 0));
    next.potions = readPotionBag(parsed.potions);
    next.activePotions = readActivePotions(parsed.activePotions, parsed.readyPotions);
    next.bento = readBento(parsed.bento);
    next.dailyRewards = window.GameDailyModel?.normalize(parsed.dailyRewards, window.GameRelics) || next.dailyRewards;
    const bentoOverflow = parsed.bento && (Number(parsed.bento.locked) || 0) + (Number(parsed.bento.ready) || 0) > BENTO_MAX_BOXES;
    next.version = SAVE_VERSION;
    const hadReady = Object.values(readPotionBag(parsed.readyPotions)).some((count) => count > 0);
    const retiredFlagsMissing = !parsed.grantedGoldenCosmicFeast || !parsed.grantedRamen ||
      !parsed.clearedToCracker || !parsed.keptSingleCracker;
    next.giveawayClaims = Object.fromEntries(Object.entries(parsed.giveawayClaims || {}).filter(([id, claimed]) => /^[a-zA-Z0-9-]{1,100}$/.test(id) && claimed === true));
    next.discovered = {};
    const rawDiscovered = Array.isArray(parsed.discovered)
      ? parsed.discovered
      : parsed.discovered && typeof parsed.discovered === "object"
        ? Object.keys(parsed.discovered).filter((key) => parsed.discovered[key])
        : [];
    for (const rawName of rawDiscovered) {
      const name = renameSheetFood(migrateFoodName(String(rawName), fromVersion));
      if (name !== String(rawName)) renamed = true;
      if (tierByName[name]) next.discovered[name] = true;
    }
    for (const [name, count] of Object.entries(next.inventory)) {
      if (count > 0 && tierByName[name]) next.discovered[name] = true;
    }
    const migrated = retiredFlagsMissing || fromVersion < SAVE_VERSION || hadReady ||
      renamed || bentoOverflow || Object.keys(parsed.potions || {}).some(id => !POTIONS.some(potion => potion.id === id)) || Object.keys(parsed.activePotions || {}).some(id => !POTIONS.some(potion => potion.id === id)) || parsed.relics?.schema !== window.GameRelics.config.schema;
    return {data: next, migrated};
  }

  function loadSave() {
    try {
      readSaveData();
      if (!storedSaveData) {
        const fresh = defaultSave();
        writeSave(fresh);
        return fresh;
      }
      const {data, migrated} = normalizeSave(JSON.parse(storedSaveData));
      if (migrated) {
        try { writeSave(data); }
        catch (error) { console.warn("Save migration could not be persisted:", error); }
      }
      return data;
    } catch {
      return defaultSave();
    }
  }

  function makeSaveCode() {
    const progress = state.running ? {
      ...save,
      pendingRun: {
        points: state.points,
        carryPoints: foodMeterPoints() % POINTS_PER_FOOD,
        relicKey: state.runRelicKey,
        ...runRewardWeather(),
      },
    } : save;
    return saveCrypto.seal(JSON.stringify({format: SAVE_BACKUP_FORMAT, version: 1, progress}), "backup");
  }

  function readSaveCode(code) {
    if (!code.trim() || code.length > MAX_SAVE_BACKUP_SIZE) return null;
    try {
      const backup = JSON.parse(saveCrypto.open(code, "backup"));
      const progress = backup?.progress;
      const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
      const isCount = value => Number.isSafeInteger(value) && value >= 0;
      if (backup?.format !== SAVE_BACKUP_FORMAT || backup.version !== 1 || !isRecord(progress) ||
          !Number.isInteger(progress.version) || progress.version < 1 || progress.version > SAVE_VERSION ||
          !isRecord(progress.inventory) || !isRecord(progress.relics) || !isRecord(progress.tutorial) ||
          !isRecord(progress.bento) || !isRecord(progress.potions) || !isRecord(progress.activePotions) ||
          typeof progress.equipped !== "string" || !isCount(progress.diamonds) || !isCount(progress.bestRun) ||
          !Number.isFinite(progress.carryPoints) || progress.carryPoints < 0) return null;
      const owned = Object.entries(progress.inventory);
      if (!owned.every(([, count]) => isCount(count)) ||
          !owned.some(([name, count]) => count > 0 && Object.hasOwn(tierByName,
            renameSheetFood(migrateFoodName(name, progress.version))))) return null;
      // Backups already use activePotions. Do not replay legacy staged potions from imported text.
      const {data} = normalizeSave({...progress, readyPotions: undefined});
      return data;
    } catch {
      return null;
    }
  }

  function normalizePotionEffect(raw, id, now = Date.now()) {
    const effect = emptyPotionEffect();
    if (!POTIONS.some(potion => potion.id === id)) return effect;
    if (Array.isArray(raw)) {
      const live = raw.map(Number).filter(time => Number.isFinite(time) && time > now);
      if (live.length) { effect.endsAt = now + live.reduce((sum,time) => sum + time-now,0); effect.stacks = 1; }
    } else if (raw && typeof raw === "object" && Number.isFinite(Number(raw.endsAt)) && Number(raw.endsAt) > now && Number(raw.stacks) > 0) {
      effect.endsAt = Number(raw.endsAt); effect.stacks = 1;
    }
    return effect;
  }

  function readActivePotions(raw, readyRaw) {
    const active = emptyActivePotions(), now = Date.now();
    const ready = readPotionBag(readyRaw);
    for (const id of Object.keys(active)) {
      active[id] = normalizePotionEffect(raw?.[id], id, now);
      for (let i=0; i<ready[id]; i++) applyPotionDrink(active[id], id, now);
    }
    return active;
  }

  function applyPotionDrink(effect, id, now = Date.now()) {
    if (!POTIONS.some(potion => potion.id === id)) return emptyPotionEffect();
    effect.endsAt = Math.max(now,effect.endsAt || 0) + POTION_DURATION_MS;
    effect.stacks = 1;
    return effect;
  }

  function potionEffect(id) {
    if (!POTIONS.some(potion => potion.id === id)) return emptyPotionEffect();
    const effect = save.activePotions[id] || emptyPotionEffect();
    if (effect.endsAt <= Date.now()) { effect.endsAt=0; effect.stacks=0; }
    else effect.stacks=1;
    return effect;
  }

  function boostStacks(id) {
    const effect = potionEffect(id);
    return effect.endsAt > Date.now() && effect.stacks > 0 ? 1 : 0;
  }

  function foodPotionEffects(raw) {
    return {doubleFoods:raw?.doubleFoods===true,tripleDiamonds:raw?.tripleDiamonds===true,
      weatherTypes:[...new Set(Array.isArray(raw?.weatherTypes)?raw.weatherTypes.filter(type=>["gold","rainbow","shadow"].includes(type)):[])]};
  }

  function currentFoodPotions() {
    return {doubleFoods:false,tripleDiamonds:false,
      weatherTypes:["gold","rainbow","shadow"].filter(type=>boostStacks(type))};
  }

  function readSaveData() {
    if (storedSaveData !== undefined) return storedSaveData;
    // A tab resumes its own snapshot; a new tab copies the device's last save.
    let raw = null, legacy = false, fromSession = false;
    try {
      raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw === null) { raw = sessionStorage.getItem(PREVIOUS_SAVE_KEY); legacy = raw !== null; }
      fromSession = raw !== null;
    } catch { /* Storage may be unavailable. */ }
    if (raw === null) {
      try {
        raw = localStorage.getItem(STORAGE_KEY);
        if (raw === null) {
          raw = localStorage.getItem(PREVIOUS_SAVE_KEY) ?? localStorage.getItem(LEGACY_SAVE_KEY);
          legacy = raw !== null;
        }
      } catch { /* A first visit can still start without browser storage. */ }
    }
    // Only old browser keys accept JSON during migration; encrypted storage never does.
    storedSaveData = raw === null ? null : legacy ? raw : saveCrypto.open(raw, "storage");
    if (raw !== null) {
      const encrypted = legacy ? saveCrypto.seal(storedSaveData, "storage") : raw;
      try { sessionStorage.setItem(STORAGE_KEY, encrypted); } catch { /* Keep this tab's in-memory copy. */ }
      if (legacy && !fromSession) {
        try { localStorage.setItem(STORAGE_KEY, encrypted); } catch { /* The tab snapshot may still be saved. */ }
      }
    }
    return storedSaveData;
  }

  function writeSave(data) {
    if (saveReloading) return false;
    const raw = JSON.stringify(data);
    const encrypted = saveCrypto.seal(raw, "storage");
    let saved = false;
    try { sessionStorage.setItem(STORAGE_KEY, encrypted); saved = true; } catch { /* Try the device backup too. */ }
    try { localStorage.setItem(STORAGE_KEY, encrypted); saved = true; } catch { /* The tab snapshot may still be saved. */ }
    if (!saved) throw new Error("Browser storage is unavailable");
    storedSaveData = raw;
    return true;
  }

  function persistSave() {
    window.GameRelics.cleanAssignments(save);
    renderIndexButton();
    save.version = SAVE_VERSION;
    return writeSave(save);
  }

  function rememberFood(name) {
    if (!tierByName[name]) return false;
    if (!save.discovered || typeof save.discovered !== "object") save.discovered = {};
    if (save.discovered[name]) return false;
    save.discovered[name] = true;
    return true;
  }

  function claimRainbowPepper(event) {
    const now = Date.now();
    if (document.hidden || !event || event.type !== "rainbow-pepper" ||
        typeof event.id !== "string" || !/^[a-zA-Z0-9-]{1,100}$/.test(event.id) ||
        !Number.isFinite(event.startsAt) || !Number.isFinite(event.endsAt) ||
        event.endsAt - event.startsAt !== 60000 || now < event.startsAt || now >= event.endsAt) return false;
    if (save.giveawayClaims?.[event.id]) return false;
    const food = "Rainbow Pepper";
    save.inventory[food] = (save.inventory[food] || 0) + 1;
    save.giveawayClaims[event.id] = true;
    rememberFood(food);
    if (!persistSave()) return false;
    window.GameSfx?.play("collect");
    renderEquippedUi();
    if (!inventoryModal.classList.contains("hidden")) renderInventory();
    if (!indexModal.classList.contains("hidden")) renderFoodIndex();
    return true;
  }

  async function claimAccountGift(gift) {
    const namespace = window.FoodArcadeStorage?.namespace;
    if (typeof namespace !== "string" || !/^food-arcade:[a-f0-9]{64}:eat-a-food:$/.test(namespace) ||
        typeof gift?.id !== "string" || !/^[a-zA-Z0-9-]{1,100}$/.test(gift.id) ||
        typeof gift.recipient !== "string" || !/^[a-f0-9]{64}$/.test(gift.recipient) ||
        save.giveawayClaims[gift.id] || !crypto.subtle) return false;

    const food = gift.food;
    if (food !== undefined
      ? typeof food !== "string" || !Object.hasOwn(tierByName, food) || gift.diamonds !== undefined
      : !Number.isSafeInteger(gift.diamonds) || gift.diamonds <= 0) return false;

    // Match the authenticated storage namespace instead of the player's display name.
    const bytes = new TextEncoder().encode(gift.id + "\n" + namespace);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    const recipient = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
    if (recipient !== gift.recipient || save.giveawayClaims[gift.id]) return false;

    const giveawayClaims = {...save.giveawayClaims, [gift.id]: true};
    let reward;
    if (food) {
      const count = (save.inventory[food] || 0) + 1;
      if (!Number.isSafeInteger(count)) return false;
      reward = {
        inventory: {...save.inventory, [food]: count},
        discovered: {...save.discovered, [food]: true},
      };
    } else {
      const diamonds = save.diamonds + gift.diamonds;
      if (!Number.isSafeInteger(diamonds)) return false;
      reward = {diamonds};
    }

    if (!writeSave({...save, ...reward, giveawayClaims})) return false;
    Object.assign(save, reward, {giveawayClaims});
    if (food) {
      renderEquippedUi();
      renderIndexButton();
      if (!inventoryModal.classList.contains("hidden")) renderInventory();
      if (!indexModal.classList.contains("hidden")) renderFoodIndex();
    } else {
      renderDiamonds();
      if (!shopModal.classList.contains("hidden")) renderShop();
    }
    return true;
  }

  function rememberInventory() {
    let added = false;
    for (const [name, count] of Object.entries(save.inventory)) {
      if (count > 0 && rememberFood(name)) added = true;
    }
    return added;
  }

  const save = loadSave();
  let tutorialEquipRevision = 0;
  if (rememberInventory()) persistSave();

  function renderDiamonds() {
    diamondsEl.textContent = save.diamonds.toLocaleString();
  }

  const state = {
    running: false,
    mode: "lobby",
    onShopPad: false,
    onCraftPad: false,
    onRelicPad: false,
    relicsOpen: false,
    autoFarm: false,
    runStartedAt: null,
    runStartedAtEpoch: null,
    autoFarmRestartTimer: null,
    points: 0,
    eatingPoints: 0,
    foodsEarned: 0,
    foodWeather: [],
    foodWeatherEvents: [],
    foodPotionEffects: [],
    autoOpenedBentoFoods: [],
    autoOpenedBentoCount: 0,
    runRelicKey: null,
    player: null,
    rivals: [],
    sprinkles: [],
    mouse: { x: ARENA / 2, y: ARENA / 2 },
    lastSpawnAt: 0,
    animId: 0,
    particles: [],
  };

  const AUTO_FARM_RUN_MS = 10 * 60 * 1000;

  let lastFrameAt = 0;
  const PENDING_NET_KEY = "eatAFoodPendingRoom";
  const UPDATE_TRIED_KEY = "eatAFoodUpdateTried";
  const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const MAX_ROOM_PLAYERS = 8;
  const REJOIN_WINDOW_MS = 30000;
  const RELAY_URL = "wss://broker.hivemq.com:8884/mqtt";

  const net = {
    peer: null,
    hostConn: null,
    guests: new Map(),
    role: null,
    id: null,
    code: null,
    name: "Player",
    humans: new Map(),
    inputs: new Map(),
    roster: [],
    lastFocus: null,
    snapAcc: 0,
    inAcc: 0,
    cpus: true,
    worldReady: false,
    run: 0,
    endedRun: 0,
    migrating: false,
    rejoinUntil: 0,
    claimAt: 0,
    lastTry: "",
    retryTimer: 0,
    place: -1,
    sprAt: 0,
    ateSpr: [],
  };

  // CPUs can only be turned off while at least two people share a room.
  function cpusActive() {
    return !net.role || net.roster.length <= 1 || net.cpus;
  }

  // A room host keeps the arena running for everyone, even when nobody is in it.
  function arenaLive() {
    return state.running || net.role === "host";
  }

  function localZone() {
    return state.mode === "run" ? "arena" : "lobby";
  }

  // Random so run ids never repeat when a different friend takes over as host.
  function nextRunId() {
    return 1 + Math.floor(Math.random() * 2147483646);
  }

  function arenaHumans() {
    const list = [];
    if (state.player && state.mode === "run") list.push(state.player);
    if (net.role === "host") {
      for (const human of net.humans.values()) {
        if (human.zone === "arena" && !human.eaten) list.push(human);
      }
    }
    return list;
  }

  // CPUs are part of a run. When the last person leaves, they are gone.
  function clearRivalsIfArenaEmpty() {
    if (net.role === "guest") return;
    if (arenaHumans().length > 0) return;
    state.rivals = [];
  }

  bestRunEl.textContent = `${save.bestRun} foods`;
  renderDiamonds();

  function luckSnapshot(typeCount = ownedTypeCount()) {
    const steps = Math.floor(typeCount / LUCK_EVERY);
    const bonus = LUCK_BASE + steps * LUCK_STEP;
    return {
      typeCount,
      steps,
      bonus,
      into: typeCount % LUCK_EVERY,
      pct: Math.round(bonus * 100),
    };
  }

  function bentoLuckBonus() {
    return save.bento.opened * BENTO_LUCK_PER_OPEN;
  }

  function permanentLuckBonus(typeCount = ownedTypeCount()) {
    return luckSnapshot(typeCount).bonus + bentoLuckBonus();
  }

  function totalLuckBonus(typeCount = ownedTypeCount(), relicKey = state.running ? state.runRelicKey : null) {
    return permanentLuckBonus(typeCount) + window.GameRelics.effectsForKey(relicKey).luck / 100;
  }

  function displayedLuckPct(typeCount = ownedTypeCount()) {
    return Math.round(totalLuckBonus(typeCount) * 100);
  }

  function luckRewardText(beforeCount, afterCount) {
    const before = luckSnapshot(beforeCount);
    const after = luckSnapshot(afterCount);
    const gainedTypes = after.typeCount - before.typeCount;
    if (gainedTypes <= 0) return "";
    const gainedPct = displayedLuckPct(afterCount) - displayedLuckPct(beforeCount);
    if (gainedPct <= 0) return `${after.into}/${LUCK_EVERY} toward the next +50% luck.`;
    return `Luck reward: +${gainedPct}% (now +${displayedLuckPct(afterCount)}%). ${after.into}/${LUCK_EVERY} toward the next +50%.`;
  }

  function showLuckNotice(beforeCount) {
    const text = luckRewardText(beforeCount, ownedTypeCount());
    if (!text) {
      luckNoticeEl.textContent = "";
      luckNoticeEl.classList.add("hidden");
      return;
    }
    luckNoticeEl.textContent = text;
    luckNoticeEl.classList.remove("hidden");
  }

  function pullWeight(food, relicKey) {
    // Base weight is 1/odds. Luck boosts higher rarities more,
    // so the base and every-10 bonuses shift pulls toward rarer foods.
    const rank = rarityById[food.rarity].rank;
    const bonus = totalLuckBonus(undefined, relicKey);
    return (1 / food.odds) * (1 + bonus * rank);
  }

  function pullFood(excludedName = null, relicKey) {
    const pool = excludedName ? FOOD_TIERS.filter(food => food.name !== excludedName) : FOOD_TIERS;
    let total = 0;
    for (const food of pool) total += pullWeight(food, relicKey);
    let roll = Math.random() * total;
    for (const food of pool) {
      roll -= pullWeight(food, relicKey);
      if (roll <= 0) return food;
    }
    return pool[pool.length - 1];
  }

  // Percent chance of each rarity for one bento food, using permanent luck (potions don't count).
  function bentoRarityChances() {
    const chances = { ...BENTO_BASE_CHANCES };
    const hundreds = Math.max(0, Math.floor(permanentLuckBonus()));
    // Apply each cap before taking its bonus from the remaining Rare chance.
    for (const [id, per] of Object.entries(BENTO_CHANCE_PER_100_LUCK)) {
      const room = Math.max(0, (BENTO_CHANCE_CAPS[id] ?? Infinity) - chances[id]);
      const added = Math.min(per * hundreds, room, chances.rare);
      chances[id] = (chances[id] || 0) + added;
      chances.rare -= added;
    }
    chances.rare = Math.max(0, chances.rare);
    return chances;
  }

  function pullBentoFood() {
    const chances = bentoRarityChances();
    let roll = Math.random() * 100;
    let rarityId = Object.keys(chances)[0];
    for (const [id, pct] of Object.entries(chances)) {
      rarityId = id;
      roll -= pct;
      if (roll <= 0) break;
    }
    // Inside a rarity, foods keep their normal 1/odds split.
    const foods = FOOD_TIERS.filter((food) => food.rarity === rarityId);
    let total = 0;
    for (const food of foods) total += 1 / food.odds;
    let pick = Math.random() * total;
    for (const food of foods) {
      pick -= 1 / food.odds;
      if (pick <= 0) return food;
    }
    return foods[foods.length - 1];
  }

  function equippedTier() {
    return tierByName[save.equipped] || FOOD_TIERS[0];
  }

  function ownedCount(name) {
    return save.inventory[name] || 0;
  }

  function ownedTypeCount() {
    return Object.values(save.inventory).filter((n) => n > 0).length;
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function clampToArena(entity) {
    const r = entity.drawRadius();
    entity.x = Math.min(ARENA - r, Math.max(r, entity.x));
    entity.y = Math.min(ARENA - r, Math.max(r, entity.y));
  }

  function createFood(tier, x, y, isRival = false) {
    // Keep the bonus on a CPU-owned copy, applied once even if reused by a respawn.
    if (isRival && !tier.cpuBoosted) tier = {
      ...tier, cpuBoosted: true,
      multiplier: tier.multiplier * 1.1,
      growth: tier.growth * 1.1,
      speed: tier.speed * 1.1,
    };
    return {
      id: uuid(),
      tier,
      size: 10,
      x,
      y,
      vx: 0,
      vy: 0,
      isRival,
      drawRadius() {
        const paced = 10 + (this.size - 10) / SPRINKLE_GROWTH_SCALE;
        return Math.min(120, 10 + Math.sqrt(Math.max(0, paced)) * 2.2);
      },
      displaySize() {
        return Math.floor(this.size);
      },
    };
  }

  function randomArenaSpot(margin = 80) {
    return {
      x: rand(margin, ARENA - margin),
      y: rand(margin, ARENA - margin),
    };
  }

  function farArenaSpot(fromSpots, minDist, margin = 80) {
    let best = null;
    let bestMin = -1;
    for (let i = 0; i < 48; i++) {
      const spot = randomArenaSpot(margin);
      let nearest = Infinity;
      for (const other of fromSpots) {
        nearest = Math.min(nearest, Math.hypot(spot.x - other.x, spot.y - other.y));
      }
      if (nearest >= minDist) return spot;
      if (nearest > bestMin) {
        bestMin = nearest;
        best = spot;
      }
    }
    return best || randomArenaSpot(margin);
  }

  function spawnPlayer() {
    const spot = randomArenaSpot();
    const food = createFood(equippedTier(), spot.x, spot.y, false);
    clampToArena(food);
    state.player = food;
  }

  // The lobby shares the arena's coordinates and is centered on the same point.
  const PORTAL_SPOT = { x: ARENA / 2, y: ARENA / 2 - (LOBBY_RADIUS - PORTAL_RADIUS - 12) };
  const SHOP_PAD_SPOT = { x: ARENA / 2 + 240, y: ARENA / 2 };
  const SHOP_STALL_SPOT = { x: ARENA / 2 + 335, y: ARENA / 2 };
  const CRAFT_PAD_SPOT = { x: ARENA / 2 - 240, y: ARENA / 2 };
  const CRAFT_STALL_SPOT = { x: ARENA / 2 - 335, y: ARENA / 2 };
  const RELIC_PAD_SPOT = { x: ARENA / 2, y: ARENA / 2 + 235 };
  const RELIC_STALL_SPOT = { x: ARENA / 2, y: ARENA / 2 + 335 };
  const LOBBY_SPAWN = { x: ARENA / 2, y: ARENA / 2 + 90 };

  function spawnLobbyPlayer(at = LOBBY_SPAWN) {
    state.player = createFood(equippedTier(), at.x, at.y, false);
    refreshPlayerRelics();
  }

  function enterLobby() {
    state.mode = "lobby";
    window.GameMusic?.setMode("lobby");
    if (!net.role && !soloWorldReady) {
      state.rivals = [];
      state.sprinkles = [];
      state.particles = [];
    }
    state.onShopPad = false;
    state.onCraftPad = false;
    state.onRelicPad = false;
    spawnLobbyPlayer();
    if (net.role && state.player) state.player.netName = net.name;
    if (net.role === "host") {
      for (const person of net.roster) {
        if (person.id !== net.id) ensureNetHuman(person);
      }
    }
    if (view) view.distance = LOBBY_CAMERA_DISTANCE;
    clearRivalsIfArenaEmpty();
  }

  function clampToLobby(food) {
    const dx = food.x - ARENA / 2;
    const dy = food.y - ARENA / 2;
    const d = Math.hypot(dx, dy);
    const max = LOBBY_RADIUS - Math.min(40, food.drawRadius() * 0.6);
    if (d > max) {
      food.x = ARENA / 2 + (dx / d) * max;
      food.y = ARENA / 2 + (dy / d) * max;
    }
    pushOutOfSpot(food, SHOP_STALL_SPOT, SHOP_STALL_RADIUS);
    pushOutOfSpot(food, CRAFT_STALL_SPOT, CRAFT_STALL_RADIUS);
    pushOutOfSpot(food, RELIC_STALL_SPOT, RELIC_STALL_RADIUS);
  }

  function pushOutOfSpot(food, spot, radius) {
    const sx = food.x - spot.x;
    const sy = food.y - spot.y;
    const sd = Math.hypot(sx, sy);
    const minD = radius + food.drawRadius() * 0.5;
    if (sd >= minD) return;
    const nx = sd > 0 ? sx / sd : 1;
    const ny = sd > 0 ? sy / sd : 0;
    food.x = spot.x + nx * minD;
    food.y = spot.y + ny * minD;
  }

  function lobbyBlocked() {
    return (
      !overlay.classList.contains("hidden") ||
      !shopModal.classList.contains("hidden") ||
      !craftModal.classList.contains("hidden") ||
      !inventoryModal.classList.contains("hidden") ||
      !indexModal.classList.contains("hidden") ||
      !multiModal.classList.contains("hidden") ||
      state.relicsOpen || window.GameDailyRewards?.isOpen()
    );
  }

  function lobbySpot(index) {
    const angle = (index / 8) * Math.PI * 2;
    return {
      x: LOBBY_SPAWN.x + Math.cos(angle) * 80,
      y: LOBBY_SPAWN.y + Math.sin(angle) * 80,
    };
  }

  function touchesPortal(food, from = food, to = food) {
    // Test the food's outer ring against the portal's visible edge, including
    // the movement between frames so fast foods cannot skip over it.
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const lengthSquared = dx * dx + dy * dy;
    const along = lengthSquared
      ? Math.max(0, Math.min(1, ((PORTAL_SPOT.x - from.x) * dx + (PORTAL_SPOT.y - from.y) * dy) / lengthSquared))
      : 0;
    const nearestX = from.x + dx * along;
    const nearestY = from.y + dy * along;
    return Math.hypot(nearestX - PORTAL_SPOT.x, nearestY - PORTAL_SPOT.y)
      <= PORTAL_RADIUS + ringReach(food) + 0.000001;
  }

  // Returns true when the player walked into the portal and a run started.
  function updateLobby(dt) {
    if (net.role === "guest") {
      if (state.player && net.place >= 0) applyLobbySteer(state.player, dt, null);
      smoothRemotes(dt);
      netPump(dt);
      if (state.player && !lobbyBlocked()) checkLobbyPads(state.player);
      return false;
    }
    if (!state.player || state.player.tier !== equippedTier()) {
      spawnLobbyPlayer(state.player || LOBBY_SPAWN);
      if (net.role && state.player) state.player.netName = net.name;
    }
    const food = state.player;
    const previous = { x: food.x, y: food.y };
    const blocked = applyLobbySteer(food, dt, null);
    // CPUs keep going only while someone is still in the run.
    if (net.role === "host" && arenaHumans().length > 0) {
      stepWorld(dt, performance.now());
    }
    if (net.role === "host") {
      stepLobbyGuests(dt);
      netPump(dt);
    }
    if (blocked) return false;

    if (touchesPortal(food, previous)) {
      startRun();
      if (state.running) return true;
      spawnLobbyPlayer();
      return false;
    }
    checkLobbyPads(food);
    return false;
  }

  function checkLobbyPads(food) {
    const onPad = dist(food, SHOP_PAD_SPOT) < SHOP_PAD_RADIUS;
    if (onPad && !state.onShopPad) openShop();
    state.onShopPad = onPad;
    const onCraft = dist(food, CRAFT_PAD_SPOT) < CRAFT_PAD_RADIUS;
    if (onCraft && !state.onCraftPad) openCraft();
    state.onCraftPad = onCraft;
    const onRelic = dist(food, RELIC_PAD_SPOT) < RELIC_PAD_RADIUS;
    if (onRelic && !state.onRelicPad) openRelics();
    state.onRelicPad = onRelic;
  }

  // Host only: friends in the lobby walk around and enter the arena on their own.
  function stepLobbyGuests(dt) {
    for (const human of net.humans.values()) {
      if (human.zone !== "lobby") continue;
      const previous = { x: human.x, y: human.y };
      followTarget(human, dt);
      clampToLobby(human);
      // Use the guest's reported position rather than waiting for visual
      // smoothing to catch up after they have already touched the portal.
      const reported = Number.isFinite(human.tx) && Number.isFinite(human.ty)
        ? { x: human.tx, y: human.ty }
        : human;
      if (touchesPortal(human, previous, reported)) enterArena(human);
    }
  }

  // Remote foods glide toward their last known spot so 20 updates a second look smooth.
  function followTarget(food, dt) {
    if (!Number.isFinite(food.tx) || !Number.isFinite(food.ty)) return;
    const dx = food.tx - food.x;
    const dy = food.ty - food.y;
    if (Math.hypot(dx, dy) > 400) {
      food.x = food.tx;
      food.y = food.ty;
      return;
    }
    const k = 1 - Math.exp(-dt * 18);
    food.x += dx * k;
    food.y += dy * k;
  }

  // The host moved a friend (arena entry, lobby return, rejoin). Their own
  // reports only count again once they have seen this new spot.
  function markPlaced(food) {
    food.place = (food.place || 0) + 1;
    food.tx = food.x;
    food.ty = food.y;
    food.vx = 0;
    food.vy = 0;
  }

  function enterArena(food) {
    ensureWorld();
    const named = food.wantFood && tierByName[food.wantFood];
    if (named) food.tier = named;
    const spot = farArenaSpot([...arenaHumans(), ...state.rivals], ARENA * 0.22);
    food.x = spot.x;
    food.y = spot.y;
    food.vx = 0;
    food.vy = 0;
    food.size = 10;
    food.foods = 0;
    food.eaten = false;
    food.zone = "arena";
    food.runRelicKey = food.relicKey || null;
    food.relicEffects = window.GameRelics.effectsForKey(food.runRelicKey);
    food.run = nextRunId();
    clampToArena(food);
    markPlaced(food);
    const guest = net.guests.get(food.netId);
    if (guest) guest.needSpr = true;
    spawnBetterRival(food);
  }

  function sendToLobby(food) {
    const named = food.wantFood && tierByName[food.wantFood];
    if (named) food.tier = named;
    const spot = lobbySpot(1 + Math.floor(Math.random() * 7));
    food.x = spot.x;
    food.y = spot.y;
    food.vx = 0;
    food.vy = 0;
    food.size = 10;
    food.zone = "lobby";
    food.run = 0;
    clampToLobby(food);
    markPlaced(food);
    clearRivalsIfArenaEmpty();
  }

  // Solo play keeps one arena, the same way a room does. Guests use the host's.
  let soloWorldReady = false;

  function worldReady() {
    return net.role === "host" ? net.worldReady : soloWorldReady;
  }

  // The arena is seeded once, then keeps going while you are in the lobby.
  function ensureWorld() {
    if (net.role === "guest" || worldReady()) return;
    if (net.role === "host") net.worldReady = true;
    else soloWorldReady = true;
    state.rivals = [];
    state.particles = [];
    seedSprinkles();
    state.lastSpawnAt = performance.now();
  }

  function eligibleRunEvent(event, now = Date.now()) {
    return event && ["double-foods","triple-diamonds","bento-frenzy"].includes(event.type) && Number.isFinite(state.runStartedAtEpoch) &&
      Number.isFinite(event.startsAt) && Number.isFinite(event.endsAt) &&
      event.endsAt > event.startsAt && state.runStartedAtEpoch >= event.startsAt &&
      state.runStartedAtEpoch < event.endsAt && now >= state.runStartedAtEpoch &&
      now <= event.endsAt + 30_000;
  }

  function awardRunFood() {
    // Keep the event window so eligibility can be checked again when banking.
    const now = Date.now();
    const event = window.GameWeather?.event?.();
    const eligible = eligibleRunEvent(event, now) && now < event.endsAt;
    state.foodWeatherEvents[state.foodsEarned] = eligible ? {...event} : null;
    state.foodPotionEffects[state.foodsEarned] = currentFoodPotions();
    state.foodWeather[state.foodsEarned++] = eligible ? event.type : "clear";
    updateHud();
  }

  function applyFoodWeather(food, weather) {
    if (food.isShadow || food.isShiny && weather !== "shadow") return food;
    if (weather !== "gold" && weather !== "rainbow" && weather !== "shadow") return food;
    if (weather === "gold" && food.isGolden) return food;
    const chance = WEATHER_UPGRADE_CHANCES[weather][food.rarity] || 0;
    if (Math.random() >= chance) return food;
    const base = food.baseName || food.name;
    return (weather === "shadow" ? shadowByBase[base] : weather === "rainbow" ? shinyByBase[base] : goldenByBase[base]) || food;
  }

  function bankPendingFoods({persist = true} = {}) {
    const gained = [];
    for (let i = 0; i < state.foodsEarned; i++) {
      const effects = foodPotionEffects(state.foodPotionEffects[i]);
      const rolls = effects.doubleFoods || state.foodWeather[i] === "double-foods" ? 2 : 1;
      const weatherTypes = [...new Set([state.foodWeather[i], ...effects.weatherTypes])];
      for (let roll = 0; roll < rolls; roll++) {
        let food = pullFood(save.firstRunRewardClaimed ? null : "Peanut", state.runRelicKey);
        for (const type of ["shadow","rainbow","gold"]) if (weatherTypes.includes(type)) food = applyFoodWeather(food,type);
        save.firstRunRewardClaimed = true;
        gained.push(food.name);
        save.inventory[food.name] = (save.inventory[food.name] || 0) + 1;
      }
    }
    if (!save.inventory[save.equipped]) {
      save.equipped = Object.keys(save.inventory)[0] || "Peanut";
    }
    if (persist) persistSave();
    return gained;
  }

  function spawnRivalAt(tier, x, y, size, ignoreCap = false) {
    if (!ignoreCap && state.rivals.length >= MAX_RIVALS) return null;
    const rival = createFood(tier, x, y, true);
    rival.size = size;
    clampToArena(rival);
    state.rivals.push(rival);
    return rival;
  }

  function variantLevel(tier) {
    if (tier.isShadow) return 3;
    if (tier.isShiny) return 2;
    if (tier.isGolden) return 1;
    return 0;
  }

  // 0 for a plain Common food, up to 8 for a Shadow Mythic.
  function foodPower(tier) {
    return (rarityById[tier.rarity] ? rarityById[tier.rarity].rank : 0) + variantLevel(tier);
  }

  // CPUs match the rarest food equipped in the arena, or in the room when the arena is empty.
  function cpuTier() {
    const tiers = arenaHumans().map((food) => food.tier);
    if (!tiers.length) {
      tiers.push(equippedTier());
      if (net.role === "host") {
        for (const human of net.humans.values()) tiers.push(human.tier);
      }
    }
    let best = tiers[0];
    for (const tier of tiers) {
      if (tier && foodPower(tier) > foodPower(best)) best = tier;
    }
    return best;
  }

  // Match the equipped food's stats: speed must stay within 0.5, and growth
  // cannot be lower than yours. Choose the closest growth to yours plus 1.
  // A tie prefers a different food, then the higher growth.
  function companionTier(tier) {
    const gap = (food) => Math.abs(food.speed - tier.speed);
    const pool = ALL_FOODS.filter((food) => gap(food) <= 0.5 + 1e-9 && food.growth >= tier.growth);
    const target = tier.growth + 1;
    let best = null;
    let bestDist = Infinity;
    for (const food of pool) {
      const dist = Math.abs(food.growth - target);
      if (dist > bestDist + 1e-9) continue;
      if (dist < bestDist - 1e-9) {
        best = food;
        bestDist = dist;
        continue;
      }
      const bestIsSelf = best.name === tier.name;
      const foodIsSelf = food.name === tier.name;
      if (bestIsSelf !== foodIsSelf) {
        if (bestIsSelf) best = food;
        continue;
      }
      if (food.growth > best.growth) best = food;
    }
    return best || tier;
  }

  // Every entry, in solo or a room, comes in with one CPU about as fast as you
  // that grows a step faster, far enough away that it cannot catch you at the start.
  function spawnBetterRival(food) {
    if (!cpusActive() || !food) return;
    const used = [food, ...arenaHumans()].map((other) => ({ x: other.x, y: other.y }));
    const spot = farArenaSpot(used, ARENA * 0.32);
    const rival = spawnRivalAt(companionTier(food.tier), spot.x, spot.y, 10, true);
    if (rival) rival.isCompanion = true;
    state.lastSpawnAt = performance.now();
  }

  // Extra CPUs are random foods near the best food in the arena: usually the
  // same level, sometimes one or two below, sometimes one above. Level is
  // rarity plus crafting (Golden, Rainbow, Shadow), so better foods bring
  // better CPUs.
  const RANDOM_CPU_OFFSETS = [-2, -1, -1, 0, 0, 0, 1, 1];

  function randomRivalTier() {
    const top = foodPower(cpuTier());
    const maxPower = Math.max(...ALL_FOODS.map(foodPower));
    const offset = RANDOM_CPU_OFFSETS[Math.floor(Math.random() * RANDOM_CPU_OFFSETS.length)];
    const want = Math.max(0, Math.min(maxPower, top + offset));
    let gap = Infinity;
    for (const food of ALL_FOODS) gap = Math.min(gap, Math.abs(foodPower(food) - want));
    const pool = ALL_FOODS.filter((food) => Math.abs(foodPower(food) - want) === gap);
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function spawnRandomRival() {
    const used = [...arenaHumans(), ...state.rivals].map((other) => ({ x: other.x, y: other.y }));
    const spot = farArenaSpot(used, ARENA * 0.32);
    spawnRivalAt(randomRivalTier(), spot.x, spot.y, 10);
  }

  function pointInZone(nx, ny, zone) {
    const d = Math.hypot(nx - 0.5, ny - 0.5) / 0.707;
    return d >= zone[0] && d <= zone[1];
  }

  function pickSprinkleType() {
    // Bigger sprinkles are much rarer; large are especially scarce.
    // Extra smalls are not in this roll; they stay at their own cap.
    const roll = Math.random();
    if (roll < 0.976) return sprinkleType("small");
    if (roll < 0.996) return sprinkleType("medium");
    if (roll < 0.999) return sprinkleType("large");
    return sprinkleType("xl");
  }

  function sprinkleCount(key) {
    let count = 0;
    for (const sprinkle of state.sprinkles) {
      if (sprinkle.type.key === key) count += 1;
    }
    return count;
  }

  function spawnSprinkle(forcedType) {
    if (state.sprinkles.length >= MAX_SPRINKLES) return;
    const type = forcedType || pickSprinkleType();
    const cap = SPRINKLE_CAPS[type.key];
    if (cap != null && sprinkleCount(type.key) >= cap) return;
    let x = 0;
    let y = 0;
    let tries = 0;
    do {
      x = rand(24, ARENA - 24);
      y = rand(24, ARENA - 24);
      tries += 1;
    } while (!pointInZone(x / ARENA, y / ARENA, type.zone) && tries < 40);

    if (tries >= 40) {
      const angle = rand(0, Math.PI * 2);
      const mid = (type.zone[0] + type.zone[1]) / 2;
      const r = mid * (ARENA * 0.5);
      x = ARENA / 2 + Math.cos(angle) * r;
      y = ARENA / 2 + Math.sin(angle) * r;
    }

    state.sprinkles.push({
      id: uuid(),
      type,
      x,
      y,
      wobble: rand(0, Math.PI * 2),
    });
  }

  function seedSprinkles() {
    state.sprinkles = [];
    for (let i = 0; i < MAX_XS_SPRINKLES; i++) spawnSprinkle(sprinkleType("xs"));
    for (let i = 0; i < MAX_SMALL_SPRINKLES; i++) spawnSprinkle(sprinkleType("small"));
    for (let i = 0; i < START_MEDIUM_SPRINKLES; i++) spawnSprinkle(sprinkleType("medium"));
    for (let i = 0; i < START_LARGE_SPRINKLES; i++) spawnSprinkle(sprinkleType("large"));
  }

  // Half the multiplier affects food pulls: (1 + mult) / 2
  // e.g. mult 2 → 1.5x foods, mult 13 → 7x foods.
  function foodGainFactor(tier = state.player?.tier || equippedTier()) {
    const mult = tier.multiplier;
    return (1 + mult) / 2;
  }

  function foodMeterPoints() {
    return (state.points - state.eatingPoints) * foodGainFactor() + state.eatingPoints;
  }

  function foodsFromPoints() {
    return Math.floor(foodMeterPoints() / POINTS_PER_FOOD);
  }

  function restoreCarriedPoints() {
    state.eatingPoints = 0;
    state.points = save.carryPoints / foodGainFactor();
  }

  function addPoints(amount) {
    const before = foodsFromPoints();
    state.points += amount;
    const after = foodsFromPoints();
    for (let i = 0; i < after - before; i++) awardRunFood();
    updateHud();
  }

  function eatPointsForSize(size) {
    if (!Number.isFinite(size) || size <= 0) return 0;
    let points = 0;
    let lower = 0;
    let upper = 10_000;
    let divisor = 1;
    while (size > upper) {
      points += (upper - lower) / divisor;
      lower = upper;
      upper *= 10;
      divisor *= 10;
    }
    return points + (size - lower) / divisor;
  }

  function addEatPoints(preySize) {
    const points = eatPointsForSize(preySize) * window.GameRelics.effectsForKey(state.runRelicKey).rivalPoints;
    if (!points) return;
    const before = foodsFromPoints();
    state.points += points;
    state.eatingPoints += points;
    const earned = foodsFromPoints() - before;
    for (let i = 0; i < earned; i++) awardRunFood();
    updateHud();
  }

  function burst(x, y, color) {
    for (let i = 0; i < 8; i++) {
      const a = rand(0, Math.PI * 2);
      const s = rand(1, 3.5);
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: 1,
        color,
      });
    }
  }

  function eatSprinkle(food, sprinkle, index) {
    const pts = sprinkle.type.points;
    const growthBoost = food.isRival ? food.growthBoost || 1 : 1;
    const gain = pts * food.tier.growth * growthBoost * (food.relicEffects?.sprinkleGrowth || 1);
    const points = pts * (food.relicEffects?.sprinklePoints || 1) * (sprinkle.type.key === "xs" ? food.relicEffects?.xsPoints || 1 : 1);
    food.size += gain;
    if (food === state.player) {
      window.GameSfx?.play(`orb-${sprinkle.type.key}`);
      addPoints(points);
    }
    else if (net.role === "host" && food.netId) netSend({ t: "ev", kind: "pts", id: food.netId, pts: points });
    burst(sprinkle.x, sprinkle.y, sprinkle.type.color);
    state.sprinkles.splice(index, 1);
    setTimeout(() => {
      if (arenaLive()) spawnSprinkle();
    }, 1400 + Math.random() * 1800);
  }

  // Same size gain a player gets from eating a food: prey size × own growth.
  function growthForEat(eater) {
    const boost = eater.isRival ? eater.growthBoost || 1 : 1;
    return eater.tier.growth * boost * (eater.relicEffects?.rivalGrowth || 1);
  }

  function tryEatFood(eater, prey, preyList, preyIndex) {
    if (!eater || !prey || eater === prey || prey.eaten || eater.eaten) return false;
    if (eater.size <= prey.size) return false;
    // Eat when the food models touch. The ring sits outside the model.
    if (dist(eater, prey) > bodyReach(eater) + bodyReach(prey)) return false;

    const preySize = prey.size;
    eater.size += preySize * growthForEat(eater);
    if (eater === state.player && (prey.isRival || prey.netId)) addEatPoints(preySize);
    if (net.role === "host" && eater.netId) netSend({ t: "ev", kind: "eat", id: eater.netId, preySize });
    burst(prey.x, prey.y, prey.tier.color);
    prey.eaten = true;
    if (prey.netId) {
      if (net.role === "host") {
        netSend({ t: "ev", kind: "dead", id: prey.netId });
        sendToLobby(prey);
      }
    } else if (prey === state.player) {
      state.player = null;
      if (net.role === "host") netSend({ t: "ev", kind: "dead", id: net.id });
    } else if (preyList && preyList[preyIndex] === prey) {
      preyList.splice(preyIndex, 1);
    }
    return true;
  }

  const moveKeys = new Set();

  function controlDirection() {
    if (state.relicsOpen) return null;
    return view ? directionFromKeys([...moveKeys], view.yaw, moveStick) : null;
  }

  function steerCamera(dt) {
    if (!view) return;
    let turn = 0;
    if (moveKeys.has("arrowleft")) turn -= 1;
    if (moveKeys.has("arrowright")) turn += 1;
    if (!turn) return;
    view.yaw -= turn * 1.9 * dt;
  }

  function steerToward(food, target, speed) {
    const dx = target.x - food.x;
    const dy = target.y - food.y;
    const d = Math.hypot(dx, dy) || 1;
    food.vx += (dx / d) * speed;
    food.vy += (dy / d) * speed;
  }

  function playerIsMoving() {
    return keysAreMoving([...moveKeys], moveStick);
  }

  function otherFoods(food) {
    const others = arenaHumans().filter((human) => human !== food);
    if (net.role === "guest") {
      for (const human of net.humans.values()) {
        if (human.zone === "arena") others.push(human);
      }
    }
    for (const rival of state.rivals) {
      if (rival !== food) others.push(rival);
    }
    return others;
  }

  // Prefer closer sprinkles, with a slight pull toward higher-point ones.
  function preferredSprinkle(food) {
    let best = null;
    let bestScore = Infinity;
    for (const s of state.sprinkles) {
      const score = dist(food, s) / (1 + s.type.points / 250);
      if (score < bestScore) {
        bestScore = score;
        best = s;
      }
    }
    return best;
  }

  // Flee bigger foods, chase smaller ones, otherwise hunt sprinkles with a size bias.
  function steerLikeCpu(food, spd) {
    // Skilled CPUs notice foods from farther away and chase harder.
    const skill = food.skill || 0;
    const sight = 1 + skill * 0.12;
    let threat = null;
    let threatD = Infinity;
    let prey = null;
    let preyD = Infinity;
    for (const other of otherFoods(food)) {
      const d = dist(food, other);
      if (other.size > food.size && d < threatD) {
        threat = other;
        threatD = d;
      } else if (other.size < food.size && d < preyD) {
        prey = other;
        preyD = d;
      }
    }

    if (threat && threatD < 220 * sight && threatD > 0) {
      food.vx += ((food.x - threat.x) / threatD) * 0.55 * spd;
      food.vy += ((food.y - threat.y) / threatD) * 0.55 * spd;
      return;
    }
    if (prey && preyD < 280 * sight) {
      steerToward(food, prey, 0.48 * (1 + skill * 0.05) * spd);
      return;
    }
    const snack = preferredSprinkle(food);
    if (snack) steerToward(food, snack, 0.4 * spd);
    else steerToward(food, { x: ARENA / 2, y: ARENA / 2 }, 0.2 * spd);
  }

  function moveSpeed(food) {
    const boost = food.isRival ? food.speedBoost || 1 : 1;
    const base = (food.tier.speed || 1) * SPEED_SCALE * boost * (food.relicEffects?.speed || 1);
    // Slow down with visible body growth, rather than the faster-growing score.
    // Twice the starting radius retains ~71% speed; large bodies retain at least half.
    const radiusRatio = Math.max(1, food.drawRadius() / BASE_FOOD_DRAW_RADIUS);
    const sizeFactor = Math.max(0.5, 1 / Math.sqrt(radiusRatio));
    return base * sizeFactor;
  }

  function displaySpeed(tier) {
    return tier.speed;
  }

  function directionFromKeys(keys, yaw, stick) {
    const held = new Set(keys || []);
    let strafe = 0;
    let forward = 0;
    if (held.has("d")) strafe += 1;
    if (held.has("a")) strafe -= 1;
    if (held.has("w") || held.has("arrowup")) forward += 1;
    if (held.has("s") || held.has("arrowdown")) forward -= 1;
    if (stick && Number.isFinite(stick.x) && Number.isFinite(stick.y)) {
      strafe += Math.max(-1, Math.min(1, stick.x));
      forward -= Math.max(-1, Math.min(1, stick.y));
    }
    const mag = Math.hypot(strafe, forward);
    if (!mag) return null;
    const fx = -Math.sin(yaw || 0);
    const fz = -Math.cos(yaw || 0);
    const rx = Math.cos(yaw || 0);
    const rz = -Math.sin(yaw || 0);
    return {
      x: (rx * strafe + fx * forward) / mag,
      y: (rz * strafe + fz * forward) / mag,
      strength: Math.min(1, mag),
    };
  }

  function keysAreMoving(keys, stick) {
    const held = new Set(keys || []);
    return !!(stick && Number.isFinite(stick.x) && Number.isFinite(stick.y) && Math.hypot(stick.x, stick.y) > 0) ||
      held.has("w") || held.has("a") || held.has("s") || held.has("d") || held.has("arrowup") || held.has("arrowdown");
  }

  function applyLobbySteer(food, dt, remote) {
    const blocked = !remote && lobbyBlocked();
    const dir = blocked ? null : remote ? directionFromKeys(remote.keys, remote.yaw, remote.stick) : controlDirection();
    if (dir) {
      const spd = Math.max(0.75, moveSpeed(food));
      steerToward(food, { x: food.x + dir.x * 140, y: food.y + dir.y * 140 }, 0.9 * spd * dir.strength);
    }
    food.vx *= 0.86;
    food.vy *= 0.86;
    food.x += food.vx * dt * 60;
    food.y += food.vy * dt * 60;
    clampToLobby(food);
    return blocked;
  }

  function applyRunSteer(food, dt, remote) {
    const spd = moveSpeed(food);
    const dir = remote ? directionFromKeys(remote.keys, remote.yaw, remote.stick) : controlDirection();
    const moving = remote ? keysAreMoving(remote.keys, remote.stick) : playerIsMoving();
    const farming = remote ? !!remote.autoFarm : state.autoFarm && !state.relicsOpen;
    if (dir) {
      steerToward(food, { x: food.x + dir.x * 140, y: food.y + dir.y * 140 }, 0.9 * spd * dir.strength);
      const nearest = preferredSprinkle(food);
      if (nearest && dist(food, nearest) < 140) steerToward(food, nearest, 0.22 * spd * dir.strength);
    } else if (farming && !moving) {
      steerLikeCpu(food, spd);
    }
    for (const other of otherFoods(food)) {
      if (other.size <= food.size) continue;
      const d = dist(food, other);
      if (d < 120 && d > 0) {
        food.vx += ((food.x - other.x) / d) * 0.45 * spd;
        food.vy += ((food.y - other.y) / d) * 0.45 * spd;
      }
    }
    food.vx *= 0.86;
    food.vy *= 0.86;
    food.x += food.vx * dt * 60;
    food.y += food.vy * dt * 60;
    clampToArena(food);
  }

  function updateFoods(dt) {
    for (const human of arenaHumans()) {
      if (human === state.player) {
        applyRunSteer(human, dt, null);
      } else {
        followTarget(human, dt);
        clampToArena(human);
      }
    }

    for (const rival of state.rivals) {
      const spd = moveSpeed(rival);
      steerLikeCpu(rival, spd);

      rival.vx *= 0.88;
      rival.vy *= 0.88;
      rival.x += rival.vx * dt * 60;
      rival.y += rival.vy * dt * 60;
      clampToArena(rival);
    }
  }

  // Just outside the widest food. Models are fit to size 1, so a square
  // food reaches about 0.71 from the center. Every food uses this ring,
  // and it scales with drawRadius.
  const RING_MAJOR = 0.73;
  const RING_TUBE = 0.02;
  const FOOD_MODEL_SCALE = 2.15;

  function ringColor(tier) {
    if (tier.isShadow) return "#9b5cff";
    if (tier.isShiny) return "#7ec8ff";
    if (tier.isGolden) return "#ffd700";
    return "#ffffff";
  }

  // Outer edge of the ring. It scales with the food, and an orb is eaten when it touches it.
  function ringReach(food) {
    return (RING_MAJOR + RING_TUBE) * food.drawRadius() * FOOD_MODEL_SCALE;
  }

  function sprinklePickupReach(food) {
    return ringReach(food) * (food.relicEffects?.pickupRange || 1);
  }

  // Half of the fitted model. Models are scaled so their longest side equals this reach times two.
  function bodyReach(food) {
    return 0.5 * food.drawRadius() * FOOD_MODEL_SCALE;
  }

  function resolveEats() {
    const actors = arenaHumans();
    actors.push(...state.rivals);

    for (let i = state.sprinkles.length - 1; i >= 0; i--) {
      const s = state.sprinkles[i];
      let eater = null;
      let bestD = Infinity;
      for (const f of actors) {
        const d = dist(f, s);
        const reach = sprinklePickupReach(f) + s.type.radius;
        if (d < reach && d < bestD) {
          bestD = d;
          eater = f;
        }
      }
      if (eater) eatSprinkle(eater, s, i);
    }

    const humans = arenaHumans();
    for (const human of humans) {
      for (let j = state.rivals.length - 1; j >= 0; j--) {
        tryEatFood(human, state.rivals[j], state.rivals, j);
      }
    }

    for (const human of humans) {
      if (human.eaten) continue;
      for (const other of arenaHumans()) {
        if (human === other) continue;
        tryEatFood(human, other, [other], 0);
      }
    }

    for (let i = state.rivals.length - 1; i >= 0; i--) {
      const r = state.rivals[i];
      for (const human of arenaHumans()) tryEatFood(r, human, [human], 0);
    }
    resolveRivalEats();
  }

  // The larger CPU keeps its place and gains size. Only the smaller one is removed.
  function resolveRivalEats() {
    const rivals = state.rivals;
    const gone = new Set();
    for (let pass = 0; pass < rivals.length; pass++) {
      let ate = false;
      for (const eater of rivals) {
        if (gone.has(eater)) continue;
        for (const prey of rivals) {
          if (prey === eater || gone.has(prey)) continue;
          if (eater.size <= prey.size) continue;
          if (dist(eater, prey) > bodyReach(eater) + bodyReach(prey)) continue;
          eater.size += prey.size * growthForEat(eater);
          gone.add(prey);
          burst(prey.x, prey.y, prey.tier.color);
          ate = true;
        }
      }
      if (!ate) break;
    }
    if (gone.size) state.rivals = rivals.filter((rival) => !gone.has(rival));
  }

  function updateParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt * 60;
      p.y += p.vy * dt * 60;
      p.life -= dt * 1.8;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
  }

  // Closest CC0 model from Kenney's Food Kit (kenney.nl). Sprinkles are orbs.
  // Filenames live on each food in foods.js.
  const FOOD_MODELS = Object.fromEntries(
    FOOD_TIERS.map((food) => [food.name, food.model || "cookie.glb"])
  );

  const foodModelDownloads = new Map();

  let view = null;
  let previewId = 0;

  function modelFileFor(tier) {
    return FOOD_MODELS[tier.baseName || tier.name] || "cookie.glb";
  }

  function worldX(x) {
    return x - ARENA / 2;
  }

  function worldZ(y) {
    return y - ARENA / 2;
  }

  function formatCount(value) {
    if (!Number.isFinite(value)) return "∞";
    const negative = value < 0;
    const whole = Math.floor(Math.abs(value));
    let digits = whole.toString();
    if (digits.includes("e") || digits.includes("E")) {
      const [base, expPart] = digits.toLowerCase().split("e+");
      const [head, frac = ""] = base.split(".");
      digits = head + frac + "0".repeat(Math.max(0, Number(expPart) - frac.length));
    }
    const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return negative ? `-${grouped}` : grouped;
  }

  function makeLabelSprite(THREE) {
    const canvas2d = document.createElement("canvas");
    canvas2d.width = 4096;
    canvas2d.height = 64;
    const tex = new THREE.CanvasTexture(canvas2d);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })
    );
    sprite.scale.set(52, 26, 1);
    sprite.userData.canvas = canvas2d;
    sprite.userData.tex = tex;
    return sprite;
  }

  function writeLabel(sprite, text, { worldLineHeight = 26, caption = "", lineColors = [], captionScale = 0.55 } = {}) {
    const canvas2d = sprite.userData.canvas;
    const lines = String(text).split("\n");
    const lineHeight = 64;
    const captionHeight = caption ? Math.round(64 * captionScale + 1) : 0;
    canvas2d.height = lines.length * lineHeight + captionHeight;
    const ctx2d = canvas2d.getContext("2d");
    const pad = 28;
    const height = canvas2d.height;
    const maxWidth = canvas2d.width;
    let fontSize = 42;
    let textWidth = 0;
    let font = "";
    for (let attempt = 0; attempt < 12; attempt++) {
      font = `700 ${fontSize}px Fredoka, Nunito, sans-serif`;
      ctx2d.font = font;
      textWidth = Math.ceil(Math.max(...lines.map(line => ctx2d.measureText(line).width)));
      if (textWidth + pad * 2 <= maxWidth || fontSize <= 4) break;
      fontSize = Math.max(4, Math.floor((fontSize * (maxWidth - pad * 2)) / Math.max(1, textWidth)));
    }
    const captionFont = `700 ${Math.round(fontSize * captionScale)}px Fredoka, Nunito, sans-serif`;
    if (caption) {
      ctx2d.font = captionFont;
      textWidth = Math.max(textWidth, Math.ceil(ctx2d.measureText(caption).width));
    }
    const used = Math.min(maxWidth, textWidth + pad * 2);
    ctx2d.clearRect(0, 0, maxWidth, height);
    ctx2d.textAlign = "center";
    ctx2d.textBaseline = "middle";
    ctx2d.lineJoin = "round";
    ctx2d.strokeStyle = "rgba(20,10,6,0.85)";
    ctx2d.fillStyle = "#fff6ea";
    if (caption) {
      ctx2d.font = captionFont;
      ctx2d.lineWidth = Math.max(2, fontSize * captionScale / 5);
      ctx2d.strokeText(caption, maxWidth / 2, captionHeight / 2);
      ctx2d.fillText(caption, maxWidth / 2, captionHeight / 2);
    }
    ctx2d.font = font;
    ctx2d.lineWidth = Math.max(2, fontSize / 5);
    lines.forEach((line, i) => {
      ctx2d.fillStyle = lineColors[i] || "#fff6ea";
      const y = captionHeight + lineHeight * (i + 0.5) + 2;
      ctx2d.strokeText(line, maxWidth / 2, y);
      ctx2d.fillText(line, maxWidth / 2, y);
    });
    const tex = sprite.userData.tex;
    const repeatX = used / maxWidth;
    tex.repeat.set(repeatX, 1);
    tex.offset.set((1 - repeatX) / 2, 0);
    tex.needsUpdate = true;
    sprite.userData.text = text;
    sprite.userData.caption = caption;
    const worldHeight = worldLineHeight * height / lineHeight;
    sprite.userData.baseWidth = worldHeight * used / height;
    sprite.userData.baseHeight = worldHeight;
    sprite.scale.set(sprite.userData.baseWidth, worldHeight, 1);
  }

  function normalizeModel(THREE, root) {
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    root.scale.multiplyScalar(1 / maxDim);
    root.updateMatrixWorld(true);
    const fitted = new THREE.Box3().setFromObject(root);
    const center = new THREE.Vector3();
    fitted.getCenter(center);
    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y -= fitted.min.y;
    const wrapper = new THREE.Group();
    wrapper.add(root);
    return wrapper;
  }

  function makeFoodSparkleTexture(THREE) {
    const surface = document.createElement("canvas");
    surface.width = surface.height = 128;
    const ctx = surface.getContext("2d");
    const glow = ctx.createRadialGradient(64, 64, 0, 64, 64, 60);
    glow.addColorStop(0, "rgba(255,255,255,0.85)");
    glow.addColorStop(0.25, "rgba(255,255,255,0.3)");
    glow.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(64, 3);
    for (const [x, y] of [[70, 57], [125, 64], [70, 71], [64, 125], [58, 71], [3, 64], [58, 57]]) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
    const texture = new THREE.CanvasTexture(surface);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = false;
    texture.minFilter = texture.magFilter = THREE.LinearFilter;
    return texture;
  }

  function makeFoodSparkleShape(THREE, model, count) {
    // Sample triangles by surface area in model-local coordinates, so each
    // base food shares a shape that stays correct as it rotates and grows.
    model.updateWorldMatrix(true, true);
    const inverse = new THREE.Matrix4().copy(model.matrixWorld).invert();
    const faces = [];
    let totalArea = 0;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const edge = new THREE.Vector3(), edge2 = new THREE.Vector3(), cross = new THREE.Vector3();
    function corner(part, offset, target) {
      const index = part.index ? part.index.getX(offset) : offset;
      target.fromBufferAttribute(part.position, index).applyMatrix4(part.matrix);
      return index;
    }
    model.traverse((mesh) => {
      if (!mesh.isMesh || !mesh.geometry.attributes.position) return;
      const geometry = mesh.geometry;
      const matrix = new THREE.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld);
      const part = {
        position: geometry.attributes.position, normal: geometry.attributes.normal,
        index: geometry.index, matrix, normalMatrix: new THREE.Matrix3().getNormalMatrix(matrix),
        mirrored: matrix.determinant() < 0,
      };
      const start = geometry.drawRange.start;
      const end = Math.min(part.index ? part.index.count : part.position.count, start + geometry.drawRange.count);
      for (let offset = start; offset + 2 < end; offset += 3) {
        corner(part, offset, a); corner(part, offset + 1, b); corner(part, offset + 2, c);
        const area = cross.crossVectors(edge.subVectors(b, a), edge2.subVectors(c, a)).length() * 0.5;
        if (!(area > 1e-12)) continue;
        totalArea += area;
        faces.push({ part, offset, end: totalArea });
      }
    });
    const shape = {
      position: new Float32Array(count * 3), normal: new Float32Array(count * 3),
      tangent: new Float32Array(count * 3), bitangent: new Float32Array(count * 3),
    };
    const point = new THREE.Vector3(), normal = new THREE.Vector3();
    const na = new THREE.Vector3(), nb = new THREE.Vector3(), nc = new THREE.Vector3();
    const tangent = new THREE.Vector3(), bitangent = new THREE.Vector3(), axis = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      if (faces.length) {
        const target = ((i * 0.61803398875 + 0.5) % 1) * totalArea;
        let lo = 0, hi = faces.length - 1;
        while (lo < hi) {
          const mid = (lo + hi) >>> 1;
          if (faces[mid].end < target) lo = mid + 1;
          else hi = mid;
        }
        const { part, offset } = faces[lo];
        const ia = corner(part, offset, a), ib = corner(part, offset + 1, b), ic = corner(part, offset + 2, c);
        const u = Math.sqrt((i * 0.754877666 + 0.37) % 1);
        const v = (i * 0.569840296 + 0.13) % 1;
        const wa = 1 - u, wb = u * (1 - v), wc = u * v;
        point.copy(a).multiplyScalar(wa).addScaledVector(b, wb).addScaledVector(c, wc);
        normal.set(0, 0, 0);
        if (part.normal) {
          na.fromBufferAttribute(part.normal, ia).applyNormalMatrix(part.normalMatrix);
          nb.fromBufferAttribute(part.normal, ib).applyNormalMatrix(part.normalMatrix);
          nc.fromBufferAttribute(part.normal, ic).applyNormalMatrix(part.normalMatrix);
          normal.addScaledVector(na, wa).addScaledVector(nb, wb).addScaledVector(nc, wc);
        }
        if (normal.lengthSq() < 1e-12) {
          normal.crossVectors(edge.subVectors(b, a), edge2.subVectors(c, a));
          if (part.mirrored) normal.negate();
        }
        normal.normalize();
      } else {
        const y = 1 - 2 * (i + 0.5) / count;
        const radius = Math.sqrt(1 - y * y), angle = i * 2.39996;
        normal.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
        point.copy(normal).multiplyScalar(0.45);
      }
      axis.set(Math.abs(normal.y) < 0.9 ? 0 : 1, Math.abs(normal.y) < 0.9 ? 1 : 0, 0);
      tangent.crossVectors(normal, axis).normalize();
      bitangent.crossVectors(normal, tangent).normalize();
      point.toArray(shape.position, i * 3); normal.toArray(shape.normal, i * 3);
      tangent.toArray(shape.tangent, i * 3); bitangent.toArray(shape.bitangent, i * 3);
    }
    return shape;
  }

  function makeFoodSparkles(THREE, texture) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(80 * 3), 3));
    // RGBA colors give every particle its own smooth fade.
    geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(80 * 4), 4));
    geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
    geometry.attributes.color.setUsage(THREE.DynamicDrawUsage);
    const material = new THREE.PointsMaterial({
      map: texture, vertexColors: true, transparent: true, opacity: 0.95,
      blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false, sizeAttenuation: true,
    });
    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    points.renderOrder = 1;
    return points;
  }

  function syncFoodSparkles(entry, food, t, scale) {
    const tier = food.tier;
    if (!tier.isGolden && !tier.isShiny && !tier.isShadow) {
      if (entry.sparkles) entry.sparkles.visible = false;
      return;
    }
    if (!entry.sparkles) {
      entry.sparkles = makeFoodSparkles(view.THREE, view.foodSparkleTexture);
      entry.sparkleColor = new view.THREE.Color();
      entry.group.add(entry.sparkles);
    }
    const points = entry.sparkles;
    if (!entry.sparkleShape) {
      if (!view.foodSparkleShapes.has(entry.modelFile)) {
        view.foodSparkleShapes.set(entry.modelFile, makeFoodSparkleShape(view.THREE, entry.holder, 80));
      }
      entry.sparkleShape = view.foodSparkleShapes.get(entry.modelFile);
    }
    const shape = entry.sparkleShape;
    points.visible = true;
    points.scale.setScalar(scale);
    points.rotation.copy(entry.holder.rotation);
    points.material.size = scale * (tier.isShadow ? 0.15 : 0.13);
    const positions = points.geometry.attributes.position;
    const colors = points.geometry.attributes.color;
    const color = entry.sparkleColor;
    for (let i = 0; i < positions.count; i++) {
      const phase = i * 2.39996 + entry.spin;
      const angle = phase + t * (tier.isShadow ? -0.38 : 0.52);
      const clearance = (tier.isShadow ? 0.035 : 0.02) + (Math.sin(phase + t * 0.7) + 1) * 0.012;
      const u = Math.cos(angle) * 0.012, v = Math.sin(angle) * 0.012;
      const offset = i * 3;
      const x = shape.position[offset] + shape.normal[offset] * clearance + shape.tangent[offset] * u + shape.bitangent[offset] * v;
      const y = shape.position[offset + 1] + shape.normal[offset + 1] * clearance + shape.tangent[offset + 1] * u + shape.bitangent[offset + 1] * v;
      const z = shape.position[offset + 2] + shape.normal[offset + 2] * clearance + shape.tangent[offset + 2] * u + shape.bitangent[offset + 2] * v;
      positions.setXYZ(i, x, Math.max(0.01, y), z);
      const fade = Math.pow((Math.sin(t * 0.9 + i * 2.71 + entry.spin) + 1) / 2, 1.4);
      if (tier.isShadow) color.setHSL(0.75 + Math.sin(phase) * 0.04, 0.9, 0.68);
      else if (tier.isShiny) color.setHSL((i / positions.count + t * 0.14) % 1, 1, 0.55);
      else color.setHSL(0.115 + (i % 3) * 0.015, 0.9, 0.72);
      colors.setXYZW(i, color.r, color.g, color.b, fade);
    }
    positions.needsUpdate = colors.needsUpdate = true;
  }

  function disposeFoodSparkles(entry) {
    if (!entry.sparkles) return;
    entry.sparkles.geometry.dispose();
    entry.sparkles.material.dispose();
    entry.group.remove(entry.sparkles);
    entry.sparkles = null;
  }

  function paintFood(entry, food, t) {
    const tier = food.tier;
    const shinyHue = (t * 0.2 + entry.spin) % 1;
    for (const mat of entry.materials) {
      if (tier.isShadow) {
        mat.color.set("#1a0c28");
        mat.emissive.set("#6b2dff");
        mat.emissiveIntensity = 0.55 + Math.sin(t * 2.4 + entry.spin) * 0.12;
        mat.metalness = 0.35;
        mat.roughness = 0.42;
      } else if (tier.isShiny) {
        mat.color.setHSL(shinyHue, 0.65, 0.62);
        mat.emissive.setHSL(shinyHue, 0.85, 0.38);
        mat.emissiveIntensity = 0.6;
        mat.metalness = 0.5;
        mat.roughness = 0.28;
      } else if (tier.isGolden) {
        mat.color.set("#ffd56a");
        mat.emissive.set("#c48410");
        mat.emissiveIntensity = 0.45 + (Math.sin(t * 2.8 + entry.spin) + 1) * 0.08;
        mat.metalness = 0.72;
        mat.roughness = 0.22;
      } else if (mat.map) {
        mat.color.set("#ffffff");
        mat.emissive.set("#000000");
        mat.emissiveIntensity = 0;
      } else {
        if (mat.userData.authoredColor) mat.color.copy(mat.userData.authoredColor);
        else mat.color.set(tier.color);
        mat.emissive.set("#000000");
        mat.emissiveIntensity = 0;
        if (mat.userData.authoredRoughness != null) {
          mat.roughness = mat.userData.authoredRoughness;
          mat.metalness = mat.userData.authoredMetalness;
        }
      }
      if (food.isRival) {
        mat.emissive.set("#8a2030");
        mat.emissiveIntensity = Math.max(mat.emissiveIntensity, 0.28);
      }
    }
    if (entry.ring) {
      entry.ring.material.color.set(ringColor(tier));
    }
  }

  function createFoodModelLoader(load, templates, onReady, now = Date.now) {
    const pending = new Set();
    const failures = new Map();
    const queue = [];
    let active = 0;
    function pump() {
      while (active < 4 && queue.length) {
        const file = queue.shift();
        active++;
        Promise.resolve().then(() => load(file)).then((model) => {
          templates.set(file, model);
          failures.delete(file);
          onReady(file);
        }).catch((error) => {
          const previous = failures.get(file);
          failures.set(file, {count: (previous?.count || 0) + 1, retryAt: now() + 15000});
          console.warn("Food model failed to load:", file, error);
        }).finally(() => {
          pending.delete(file);
          active--;
          pump();
        });
      }
    }
    return (file, priority = false) => {
      const failure = failures.get(file);
      if (templates.has(file) || failure && (failure.count >= 2 || now() < failure.retryAt)) return;
      if (pending.has(file)) {
        const queued = queue.indexOf(file);
        if (priority && queued > 0) queue.unshift(queue.splice(queued, 1)[0]);
        return;
      }
      pending.add(file);
      if (priority) queue.unshift(file);
      else queue.push(file);
      pump();
    };
  }

  function fetchFoodModel(file, priority = "auto") {
    if (foodModelDownloads.has(file)) return foodModelDownloads.get(file);
    const download = (async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20000);
      try {
        // Bump the asset revision when model files change. Reuse background downloads
        // and models from earlier visits without another full network transfer.
        const response = await fetch(`models/${file}?v=1`, {signal: controller.signal, priority, cache: "force-cache"});
        if (!response.ok) throw new Error(`Model request failed (${response.status})`);
        return await response.arrayBuffer();
      } finally {
        clearTimeout(timeout);
      }
    })();
    foodModelDownloads.set(file, download);
    download.catch(() => {
      if (foodModelDownloads.get(file) === download) foodModelDownloads.delete(file);
    });
    return download;
  }

  async function loadFoodModel(loader, file) {
    try {
      const data = await fetchFoodModel(file);
      return await loader.parseAsync(data, new URL("models/", window.location.href).href);
    } finally {
      // Parsed templates own their buffers; don't retain a second copy of the GLB.
      foodModelDownloads.delete(file);
    }
  }

  function warmFoodModels(files, schedule = (work) => {
    if (window.requestIdleCallback) window.requestIdleCallback(work, {timeout: 1000});
    else setTimeout(work, 200);
  }) {
    const queue = [...new Set(files)];
    let active = 0;
    return new Promise((resolve) => {
      function pump() {
        // Only two low-priority background transfers; visible foods load separately.
        while (active < 2 && queue.length) {
          const file = queue.shift();
          active++;
          const download = fetchFoodModel(file, "low");
          download.catch(() => {}).finally(() => {
            // Keep downloaded bytes in the browser cache, not in the game's heap.
            if (foodModelDownloads.get(file) === download) foodModelDownloads.delete(file);
            active--;
            schedule(pump);
          });
        }
        if (!active && !queue.length) resolve();
      }
      schedule(pump);
    });
  }

  function foodModelWarmupFiles() {
    const owned = Object.keys(save.inventory).map((name) => tierByName[name]).filter(Boolean);
    const commonFirst = [...FOOD_TIERS].sort((a, b) => a.odds - b.odds);
    return [...new Set([companionTier(equippedTier()), ...owned, ...commonFirst].map(modelFileFor))];
  }

  function disposeFoodEntry(entry) {
    disposeFoodSparkles(entry);
    for (const material of entry.materials) material.dispose();
    if (!entry.hasTemplate) entry.holder.traverse(obj => { if (obj.isMesh) obj.geometry.dispose(); });
    entry.ring.geometry.dispose();
    entry.ring.material.dispose();
    entry.label.userData.tex.dispose();
    entry.label.material.dispose();
    view.scene.remove(entry.group);
  }

  function syncFood(THREE, food, t, priority = false) {
    let entry = view.foods.get(food.id);
    if (entry && !entry.hasTemplate && view.templates.has(entry.modelFile)) {
      disposeFoodEntry(entry);
      view.foods.delete(food.id);
      entry = null;
    }
    if (entry && !entry.hasTemplate) view.requestModel(entry.modelFile, priority);
    if (!entry) {
      const file = modelFileFor(food.tier);
      const template = view.templates.get(file);
      if (!template) view.requestModel(file, priority);
      const group = new THREE.Group();
      const holder = new THREE.Group();
      const materials = [];
      if (template) {
        const model = template.clone(true);
        model.traverse((obj) => {
          if (!obj.isMesh) return;
          const source = Array.isArray(obj.material) ? obj.material : [obj.material];
          const cloned = source.map((mat) => {
            const copy = mat.clone();
            copy.userData.authoredColor = copy.color.clone();
            copy.userData.authoredRoughness = copy.roughness;
            copy.userData.authoredMetalness = copy.metalness;
            return copy;
          });
          obj.material = Array.isArray(obj.material) ? cloned : cloned[0];
          materials.push(...cloned);
        });
        holder.add(model);
      } else {
        const mat = new THREE.MeshStandardMaterial({ color: food.tier.color });
        materials.push(mat);
        holder.add(new THREE.Mesh(new THREE.SphereGeometry(0.45, 18, 14), mat));
      }
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(RING_MAJOR, RING_TUBE, 8, 28),
        new THREE.MeshBasicMaterial({
          color: ringColor(food.tier),
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        })
      );
      ring.rotation.x = Math.PI / 2;
      const label = makeLabelSprite(THREE);
      label.center.set(0.5, 0);
      group.add(holder);
      group.add(ring);
      group.add(label);
      view.scene.add(group);
      entry = {
        group,
        holder,
        modelFile: file,
        hasTemplate: !!template,
        label,
        materials,
        ring,
        spin: Math.random() * Math.PI * 2,
        sizeText: "",
      };
      view.foods.set(food.id, entry);
    }

    const radius = food.drawRadius();
    const scale = radius * FOOD_MODEL_SCALE;
    // Hover stays positive so the model and ring never cross the arena floor.
    const bob = 0.8 + (Math.sin(t * 2.2 + entry.spin) + 1) * 1.4;
    entry.holder.scale.setScalar(scale);
    entry.holder.rotation.set(0, t * 0.65 + entry.spin, 0);
    entry.ring.rotation.set(Math.PI / 2, 0, 0);
    const ringScale = scale * (food.relicEffects?.pickupRange || 1);
    entry.ring.scale.setScalar(ringScale);
    entry.ring.position.set(0, ringScale * (RING_TUBE + 0.02), 0);
    entry.group.position.set(worldX(food.x), bob, worldZ(food.y));
    entry.label.position.y = scale + 16;
    const labelText = `${food.tier.name}\n${formatCount(food.displaySize())}`;
    const nameColor = foodLabelColor(food.tier);
    const displayName=food===state.player?arcadeUsername:food.netName||"";
    const sizeText = `${nameColor}\n${displayName}\n${labelText}`;
    if (entry.sizeText !== sizeText) {
      writeLabel(entry.label, labelText, {worldLineHeight: 64, caption: displayName, captionScale:food===state.player?0.7:0.55, lineColors: [nameColor, "#ffffff"]});
      entry.sizeText = sizeText;
    }
    // Give small foods readable labels while growing smoothly to full text size.
    const labelScale = 0.2 + 0.8 * Math.min(1, radius / 120);
    entry.label.scale.set(entry.label.userData.baseWidth * labelScale,
      entry.label.userData.baseHeight * labelScale, 1);
    paintFood(entry, food, t);
    syncFoodSparkles(entry, food, t, scale);
    return food.id;
  }

  function syncSprinkles(t) {
    const counts = Object.create(null);
    for (const type of SPRINKLE_TYPES) counts[type.key] = 0;
    const visible = state.mode === "run" ? state.sprinkles : [];
    for (const sprinkle of visible) {
      const key = sprinkle.type.key;
      const mesh = view.sprinkles[key];
      const index = counts[key]++;
      const bob = Math.sin(t * 3 + sprinkle.wobble) * 2.5;
      view.dummy.position.set(
        worldX(sprinkle.x),
        sprinkle.type.radius + bob,
        worldZ(sprinkle.y)
      );
      view.dummy.rotation.set(0, t + sprinkle.wobble, 0);
      view.dummy.scale.set(1, 1, 1);
      view.dummy.updateMatrix();
      mesh.setMatrixAt(index, view.dummy.matrix);
    }
    for (const type of SPRINKLE_TYPES) {
      const mesh = view.sprinkles[type.key];
      mesh.count = counts[type.key];
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  function syncParticles() {
    const THREE = view.THREE;
    const particles = state.mode === "run" ? state.particles : [];
    while (view.particleMeshes.length < particles.length) {
      const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
      const mesh = new THREE.Mesh(view.particleGeo, mat);
      view.scene.add(mesh);
      view.particleMeshes.push(mesh);
    }
    for (let i = 0; i < view.particleMeshes.length; i++) {
      const mesh = view.particleMeshes[i];
      const particle = particles[i];
      if (!particle) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      mesh.position.set(worldX(particle.x), 8, worldZ(particle.y));
      mesh.material.color.set(particle.color);
      mesh.material.opacity = Math.max(0, particle.life);
    }
  }

  function draw() {
    if (!view) return;
    refreshPlayerRelics();
    const t = performance.now() / 1000;
    const alive = new Set();
    const zone = localZone();
    if (state.player) alive.add(syncFood(view.THREE, state.player, t, true));
    if (zone === "arena") {
      for (const rival of state.rivals) alive.add(syncFood(view.THREE, rival, t));
    }
    for (const human of net.humans.values()) {
      if ((human.zone || "lobby") === zone) alive.add(syncFood(view.THREE, human, t));
    }
    for (const [id, entry] of view.foods) {
      if (alive.has(id)) continue;
      disposeFoodEntry(entry);
      view.foods.delete(id);
    }
    syncSprinkles(t);
    syncParticles();
    syncLobbyScene(t);
    updateCamera();
    view.renderer.render(view.scene, view.camera);
    renderLeaderboard();
  }

  function cpuBoardName(tier) {
    if (tier.isShadow) return "Shadow CPU";
    if (tier.isShiny) return "Rainbow CPU";
    if (tier.isGolden) return "Golden CPU";
    return "CPU";
  }

  // Top five foods in a multiplayer arena, players and CPUs together.
  function leaderboardEntries() {
    const list = [];
    if (state.player && state.mode === "run") {
      list.push({
        name: net.role ? net.name || "You" : "You",
        tier: state.player.tier,
        size: state.player.size,
        you: true,
      });
    }
    for (const human of net.humans.values()) {
      if (human.zone !== "arena" || human.eaten) continue;
      list.push({ name: human.netName || "Player", tier: human.tier, size: human.size });
    }
    for (const rival of state.rivals) {
      list.push({ name: cpuBoardName(rival.tier), tier: rival.tier, size: rival.size });
    }
    list.sort((a, b) => b.size - a.size);
    return list.slice(0, 5);
  }

  let leaderboardAt = 0;
  let leaderboardKey = null;
  function renderLeaderboard() {
    if (!net.role) {
      leaderboardEl.classList.add("hidden");
      leaderboardKey = null;
      return;
    }
    leaderboardEl.classList.remove("hidden");
    const now = performance.now();
    if (now - leaderboardAt < 250) return;
    leaderboardAt = now;
    const entries = leaderboardEntries().map((entry, i) => ({
      ...entry,
      rank: i + 1,
      label: `${i + 1}. ${entry.tier.emoji} ${entry.name}`,
      sizeText: formatCount(Math.round(entry.size)),
    }));
    const key = entries.map((entry) => `${entry.label}|${entry.tier.name}|${entry.sizeText}|${entry.you ? 1 : 0}`).join("\n");
    if (key === leaderboardKey) return;
    leaderboardKey = key;
    leaderboardListEl.replaceChildren();
    if (!entries.length) {
      const empty = document.createElement("li");
      empty.className = "lb-empty";
      empty.textContent = "Nobody yet";
      leaderboardListEl.appendChild(empty);
      return;
    }
    for (const entry of entries) {
      const item = document.createElement("li");
      if (entry.you) item.classList.add("you");
      const name = document.createElement("span");
      name.className = "lb-name";
      name.innerHTML = `${entry.rank}. ${foodIconHtml(entry.tier)} `;
      name.append(document.createTextNode(entry.name));
      const size = document.createElement("span");
      size.textContent = entry.sizeText;
      item.append(name, size);
      leaderboardListEl.appendChild(item);
    }
  }

  function syncLobbyScene(t) {
    const inLobby = state.mode === "lobby";
    view.arenaGroup.visible = !inLobby;
    const lobby = view.lobby;
    lobby.group.visible = inLobby;
    if (!inLobby) return;
    lobby.portalSwirl.rotation.z = t * 2.2;
    lobby.portalRing.material.emissiveIntensity = 0.75 + Math.sin(t * 3) * 0.25;
    lobby.portalGlow.material.opacity = 0.12 + (Math.sin(t * 2) + 1) * 0.05;
    lobby.padRing.material.opacity = state.onShopPad ? 0.95 : 0.55 + Math.sin(t * 2.4) * 0.2;
    lobby.craftPadRing.material.opacity = state.onCraftPad ? 0.95 : 0.55 + Math.sin(t * 2.2) * 0.2;
    lobby.craftGem.rotation.y = t * 1.4;
    lobby.relicPadRing.material.opacity = state.onRelicPad ? 0.95 : 0.55 + Math.sin(t * 2) * 0.2;
    lobby.relicGem.rotation.y = -t * 1.2;
  }

  function buildLobby(THREE) {
    const group = new THREE.Group();

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(LOBBY_RADIUS, 96),
      new THREE.MeshStandardMaterial({
        color: 0x5a3824,
        roughness: 0.94,
        metalness: 0,
        polygonOffset: true,
        polygonOffsetFactor: 2,
        polygonOffsetUnits: 2,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    group.add(floor);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(LOBBY_RADIUS, 6, 10, 128),
      new THREE.MeshStandardMaterial({ color: 0xf2d6b0, roughness: 0.6 })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 4;
    group.add(rim);

    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(118, 122, 72),
      new THREE.MeshBasicMaterial({
        color: 0xfff3e0,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
      })
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.5;
    group.add(innerRing);

    const portal = new THREE.Group();
    portal.position.set(worldX(PORTAL_SPOT.x), 0, worldZ(PORTAL_SPOT.y));
    const portalDisc = new THREE.Mesh(
      new THREE.CircleGeometry(PORTAL_RADIUS, 64),
      new THREE.MeshBasicMaterial({ color: 0x7ec8ff, transparent: true, opacity: 0.55, depthWrite: false })
    );
    portalDisc.rotation.x = -Math.PI / 2;
    portalDisc.position.y = 0.8;
    const portalRing = new THREE.Mesh(
      new THREE.TorusGeometry(PORTAL_RADIUS - 8, 8, 16, 96),
      new THREE.MeshStandardMaterial({
        color: 0xbfe6ff,
        emissive: 0x4aa8ff,
        emissiveIntensity: 0.9,
        roughness: 0.3,
      })
    );
    portalRing.rotation.x = -Math.PI / 2;
    portalRing.position.y = 8.5;
    const swirlGeometry = new THREE.RingGeometry(PORTAL_RADIUS * 0.35, PORTAL_RADIUS * 0.62, 96);
    // Blue markings make the O's spin visible while keeping a complete ring.
    const positions = swirlGeometry.getAttribute("position");
    const colors = new Float32Array(positions.count * 3);
    for (let i = 0; i < positions.count; i++) {
      const angle = Math.atan2(positions.getY(i), positions.getX(i));
      const stripe = Math.pow(Math.max(0, Math.cos(angle * 3)), 12);
      colors.set([1 - stripe * 0.85, 1 - stripe * 0.55, 1 - stripe * 0.1], i * 3);
    }
    swirlGeometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const portalSwirl = new THREE.Mesh(
      swirlGeometry,
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        vertexColors: true,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    portalSwirl.rotation.x = -Math.PI / 2;
    portalSwirl.position.y = 1.2;
    const portalGlow = new THREE.Mesh(
      new THREE.RingGeometry(PORTAL_RADIUS * 0.82, PORTAL_RADIUS, 96),
      new THREE.MeshBasicMaterial({
        color: 0x7ec8ff,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    portalGlow.rotation.x = -Math.PI / 2;
    portalGlow.position.y = 0.9;
    const portalLabel = makeLabelSprite(THREE);
    writeLabel(portalLabel, "Start Run");
    portalLabel.scale.multiplyScalar(2);
    portalLabel.position.y = 190;
    portal.add(portalDisc, portalRing, portalSwirl, portalGlow, portalLabel);
    group.add(portal);

    const padRing = new THREE.Mesh(
      new THREE.RingGeometry(SHOP_PAD_RADIUS - 6, SHOP_PAD_RADIUS, 64),
      new THREE.MeshBasicMaterial({
        color: 0xffd166,
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    padRing.rotation.x = -Math.PI / 2;
    padRing.position.set(worldX(SHOP_PAD_SPOT.x), 0.9, worldZ(SHOP_PAD_SPOT.y));
    group.add(padRing);
    const padFill = new THREE.Mesh(
      new THREE.CircleGeometry(SHOP_PAD_RADIUS - 6, 64),
      new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.12, depthWrite: false })
    );
    padFill.rotation.x = -Math.PI / 2;
    padFill.position.set(worldX(SHOP_PAD_SPOT.x), 0.7, worldZ(SHOP_PAD_SPOT.y));
    group.add(padFill);

    const stall = new THREE.Group();
    stall.position.set(worldX(SHOP_STALL_SPOT.x), 0, worldZ(SHOP_STALL_SPOT.y));
    const wood = new THREE.MeshStandardMaterial({ color: 0x9a6234, roughness: 0.8 });
    const counter = new THREE.Mesh(new THREE.BoxGeometry(56, 46, 170), wood);
    counter.position.y = 23;
    const top = new THREE.Mesh(
      new THREE.BoxGeometry(64, 6, 178),
      new THREE.MeshStandardMaterial({ color: 0xf4e2c4, roughness: 0.7 })
    );
    top.position.y = 49;
    stall.add(counter, top);
    for (const [x, z] of [[-26, -82], [-26, 82], [26, -82], [26, 82]]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 130, 10), wood);
      post.position.set(x, 65, z);
      stall.add(post);
    }
    const stripes = 6;
    for (let i = 0; i < stripes; i++) {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(80, 7, 184 / stripes),
        new THREE.MeshStandardMaterial({ color: i % 2 ? 0xfff3e0 : 0xff6b9d, roughness: 0.7 })
      );
      stripe.position.set(0, 134, -92 + (184 / stripes) * (i + 0.5));
      stripe.rotation.z = 0.12;
      stall.add(stripe);
    }
    const potionColors = [0x7ed957, 0xffd166, 0x5ad1a0, 0xb07cff];
    potionColors.forEach((color, i) => {
      const bottle = new THREE.Mesh(
        new THREE.SphereGeometry(9, 16, 12),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.35, roughness: 0.25 })
      );
      bottle.position.set(-8, 61, -54 + i * 36);
      const neck = new THREE.Mesh(
        new THREE.CylinderGeometry(3, 3, 9, 10),
        new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.4 })
      );
      neck.position.set(-8, 73, -54 + i * 36);
      stall.add(bottle, neck);
    });
    const shopLabel = makeLabelSprite(THREE);
    writeLabel(shopLabel, "Shop");
    shopLabel.scale.multiplyScalar(2);
    shopLabel.position.y = 180;
    stall.add(shopLabel);
    group.add(stall);

    const craftPadRing = new THREE.Mesh(
      new THREE.RingGeometry(CRAFT_PAD_RADIUS - 6, CRAFT_PAD_RADIUS, 64),
      new THREE.MeshBasicMaterial({
        color: 0xc084fc,
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    craftPadRing.rotation.x = -Math.PI / 2;
    craftPadRing.position.set(worldX(CRAFT_PAD_SPOT.x), 0.9, worldZ(CRAFT_PAD_SPOT.y));
    group.add(craftPadRing);
    const craftPadFill = new THREE.Mesh(
      new THREE.CircleGeometry(CRAFT_PAD_RADIUS - 6, 64),
      new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.14, depthWrite: false })
    );
    craftPadFill.rotation.x = -Math.PI / 2;
    craftPadFill.position.set(worldX(CRAFT_PAD_SPOT.x), 0.7, worldZ(CRAFT_PAD_SPOT.y));
    group.add(craftPadFill);

    const bench = new THREE.Group();
    bench.position.set(worldX(CRAFT_STALL_SPOT.x), 0, worldZ(CRAFT_STALL_SPOT.y));
    const benchWood = new THREE.MeshStandardMaterial({ color: 0x6e4428, roughness: 0.75 });
    const benchCounter = new THREE.Mesh(new THREE.BoxGeometry(56, 46, 170), benchWood);
    benchCounter.position.y = 23;
    const benchTop = new THREE.Mesh(
      new THREE.BoxGeometry(64, 6, 178),
      new THREE.MeshStandardMaterial({ color: 0x2a2140, roughness: 0.45, metalness: 0.2 })
    );
    benchTop.position.y = 49;
    bench.add(benchCounter, benchTop);
    for (const [x, z] of [[-26, -82], [-26, 82], [26, -82], [26, 82]]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 130, 10), benchWood);
      post.position.set(x, 65, z);
      bench.add(post);
    }
    for (let i = 0; i < stripes; i++) {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(80, 7, 184 / stripes),
        new THREE.MeshStandardMaterial({ color: i % 2 ? 0xffd166 : 0xc084fc, roughness: 0.55 })
      );
      stripe.position.set(0, 134, -92 + (184 / stripes) * (i + 0.5));
      stripe.rotation.z = -0.12;
      bench.add(stripe);
    }
    const bowl = new THREE.Mesh(
      new THREE.SphereGeometry(16, 18, 12),
      new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xc48a12, emissiveIntensity: 0.35, roughness: 0.35, metalness: 0.45 })
    );
    bowl.scale.y = 0.45;
    bowl.position.set(10, 58, -28);
    const craftGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(13, 0),
      new THREE.MeshStandardMaterial({
        color: 0x9ae7ff,
        emissive: 0x7ec8ff,
        emissiveIntensity: 0.85,
        roughness: 0.15,
        metalness: 0.35,
      })
    );
    craftGem.position.set(10, 78, 34);
    bench.add(bowl, craftGem);
    const craftLabel = makeLabelSprite(THREE);
    writeLabel(craftLabel, "Craft");
    craftLabel.scale.multiplyScalar(2);
    craftLabel.position.y = 180;
    bench.add(craftLabel);
    group.add(bench);

    const relicPadRing = craftPadRing.clone();
    relicPadRing.material = craftPadRing.material.clone();
    relicPadRing.material.color.set(0x4de0be);
    relicPadRing.position.set(worldX(RELIC_PAD_SPOT.x), 0.9, worldZ(RELIC_PAD_SPOT.y));
    const relicPadFill = craftPadFill.clone();
    relicPadFill.material = craftPadFill.material.clone();
    relicPadFill.material.color.set(0x4de0be);
    relicPadFill.position.set(worldX(RELIC_PAD_SPOT.x), 0.7, worldZ(RELIC_PAD_SPOT.y));
    const relicStand = bench.clone(false);
    for (const child of bench.children) {
      if (!child.isSprite && child.geometry?.type !== "OctahedronGeometry") relicStand.add(child.clone());
    }
    relicStand.position.set(worldX(RELIC_STALL_SPOT.x), 0, worldZ(RELIC_STALL_SPOT.y));
    relicStand.rotation.y = Math.PI / 2;
    for (const child of [...relicStand.children]) {
      if (child.isSprite || child.geometry?.type === "OctahedronGeometry") relicStand.remove(child);
      else if (child.isMesh) {
        child.material = child.material.clone();
        if (child.material.color.getHex() === 0xc084fc) child.material.color.set(0x4de0be);
      }
    }
    const relicGem = new THREE.Mesh(new THREE.OctahedronGeometry(18), new THREE.MeshStandardMaterial({color: 0x4de0be, emissive: 0x148a73, emissiveIntensity: .7, metalness: .4, roughness: .25}));
    relicGem.position.set(8, 82, 24);
    const relicLabel = makeLabelSprite(THREE);
    writeLabel(relicLabel, "Relics");
    relicLabel.scale.multiplyScalar(2);
    relicLabel.position.y = 180;
    relicStand.add(relicGem, relicLabel);
    group.add(relicPadRing, relicPadFill, relicStand);
    return { group, portalRing, portalSwirl, portalGlow, padRing, craftPadRing, craftGem, relicPadRing, relicGem };
  }

  function cameraDistanceForFood(food, zoomFactor = 1) {
    const sizeRatio = food.drawRadius() / BASE_FOOD_DRAW_RADIUS;
    const proportional = RUN_CAMERA_DISTANCE * (1 + (sizeRatio - 1) * 0.4) * zoomFactor;
    return Math.min(MAX_CAMERA_DISTANCE, Math.max(MIN_CAMERA_DISTANCE, proportional));
  }

  function updateCamera() {
    if (!view) return;
    if (state.player) {
      net.lastFocus = { x: state.player.x, y: state.player.y };
      if (state.running) {
        const target = cameraDistanceForFood(state.player, view.zoomFactor);
        view.distance += (target - view.distance) * 0.12;
      }
    }
    const focus = state.player
      ? { x: worldX(state.player.x), z: worldZ(state.player.y) }
      : net.lastFocus
        ? { x: worldX(net.lastFocus.x), z: worldZ(net.lastFocus.y) }
        : { x: 0, z: 0 };
    const horizontal = Math.cos(view.pitch) * view.distance;
    view.camera.position.set(
      focus.x + Math.sin(view.yaw) * horizontal,
      Math.sin(view.pitch) * view.distance,
      focus.z + Math.cos(view.yaw) * horizontal
    );
    view.camera.lookAt(focus.x, 0, focus.z);
  }

  function startLobbyLoop() {
    cancelAnimationFrame(previewId);
    let last = performance.now();
    const tick = (now) => {
      if (state.running) return;
      const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
      last = now;
      lastFrameAt = performance.now();
      steerCamera(dt);
      if (updateLobby(dt)) return;
      draw();
      previewId = requestAnimationFrame(tick);
    };
    previewId = requestAnimationFrame(tick);
  }

  function resizeView() {
    if (!view) return;
    const width = canvas.clientWidth || ARENA;
    const height = canvas.clientHeight || ARENA;
    view.renderer.setSize(width, height, false);
    view.camera.aspect = width / Math.max(1, height);
    // Preserve the horizontal view on tall phones instead of cropping the arena.
    view.camera.fov = Math.min(90, 2 * Math.atan(Math.tan(20 * Math.PI / 180) / Math.min(1, view.camera.aspect)) * 180 / Math.PI);
    view.camera.updateProjectionMatrix();
  }

  async function initView() {
    // Download the equipped model alongside the renderer modules.
    fetchFoodModel(modelFileFor(equippedTier()), "high").catch(() => {});
    const THREE = await import("./vendor/three.module.js");
    const { GLTFLoader } = await import("./vendor/GLTFLoader.js?v=3");
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x2c1a10);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x2c1a10, 900 * MAP_SCALE, 1900 * MAP_SCALE);
    const camera = new THREE.PerspectiveCamera(40, 1, 10, 4000 * MAP_SCALE);
    camera.position.set(0, 820, 700);
    camera.lookAt(0, 0, 0);

    scene.add(new THREE.HemisphereLight(0xfff3df, 0x3a2216, 1.15));
    const sun = new THREE.DirectionalLight(0xfff6ea, 1.45);
    sun.position.set(-260, 700, 220);
    scene.add(sun);
    scene.add(new THREE.AmbientLight(0xffe8cc, 0.35));

    const arenaGroup = new THREE.Group();
    scene.add(arenaGroup);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(ARENA, ARENA),
      new THREE.MeshStandardMaterial({ color: 0x4a2e1c, roughness: 0.96, metalness: 0 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.material.polygonOffset = true;
    floor.material.polygonOffsetFactor = 2;
    floor.material.polygonOffsetUnits = 2;
    arenaGroup.add(floor);

    const borderMat = new THREE.MeshBasicMaterial({ color: 0xfff3e0, transparent: true, opacity: 0.28 });
    const half = ARENA / 2;
    const edge = 8;
    for (const [width, depth, x, z] of [
      [ARENA, edge, 0, -half],
      [ARENA, edge, 0, half],
      [edge, ARENA, -half, 0],
      [edge, ARENA, half, 0],
    ]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(width, 6, depth), borderMat);
      bar.position.set(x, 3, z);
      arenaGroup.add(bar);
    }

    for (const t of [0.2, 0.38, 0.62]) {
      const radius = t * ARENA * 0.5;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(radius - 1.4, radius + 1.4, 72),
        new THREE.MeshBasicMaterial({
          color: 0xfff3e0,
          transparent: true,
          opacity: 0.14,
          side: THREE.DoubleSide,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.5;
      arenaGroup.add(ring);
    }

    const lobby = buildLobby(THREE);
    scene.add(lobby.group);

    const sprinkles = {};
    for (const type of SPRINKLE_TYPES) {
      const mesh = new THREE.InstancedMesh(
        new THREE.SphereGeometry(type.radius, 18, 14),
        new THREE.MeshStandardMaterial({
          color: type.color,
          emissive: type.color,
          emissiveIntensity: 0.45,
          roughness: 0.28,
          metalness: 0.08,
        }),
        MAX_SPRINKLES
      );
      mesh.count = 0;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      // Instance positions move every frame. The mesh bounds stay at the origin,
      // so turning the camera would cull every sprinkle of that size at once.
      mesh.frustumCulled = false;
      scene.add(mesh);
      sprinkles[type.key] = mesh;
    }

    const loader = new GLTFLoader();
    const templates = new Map();

    view = {
      THREE,
      renderer,
      scene,
      camera,
      sprinkles,
      templates,
      arenaGroup,
      lobby,
      foods: new Map(),
      foodSparkleTexture: makeFoodSparkleTexture(THREE),
      foodSparkleShapes: new Map(),
      yaw: 0.55,
      pitch: 0.86,
      distance: state.running ? RUN_CAMERA_DISTANCE : LOBBY_CAMERA_DISTANCE,
      zoomFactor: 1,
      dummy: new THREE.Object3D(),
      particleGeo: new THREE.SphereGeometry(3.2, 10, 8),
      particleMeshes: [],
    };
    view.requestModel = createFoodModelLoader(async (file) => {
      const gltf = await loadFoodModel(loader, file);
      return normalizeModel(THREE, gltf.scene);
    }, templates, (file) => view.foodSparkleShapes.delete(file));
    view.requestModel(modelFileFor(equippedTier()), true);
    resizeView();
    window.addEventListener("resize", resizeView);
    startLobbyLoop();
    warmFoodModels(foodModelWarmupFiles());
  }

  function formatOdds(odds) {
    return Number(odds).toLocaleString();
  }

  function tierStatsLabel(tier, decorated = false) {
    const rarity = rarityById[tier.rarity];
    const oddsText = ` · 1 in ${formatOdds(tier.odds)}`;
    return `${decorated ? foodIconHtml(tier) : tier.emoji} ${tier.name} · ${rarity.label}${variantLabel(tier)}${oddsText} · pts ${tier.multiplier}x · grw ${tier.growth}x · spd ${displaySpeed(tier).toFixed(2)}`;
  }

  function spendCraft(fromName, toName) {
    const have = ownedCount(fromName);
    if (have < CRAFT_COST) return false;
    save.inventory[fromName] = have - CRAFT_COST;
    if (save.inventory[fromName] <= 0) delete save.inventory[fromName];
    save.inventory[toName] = (save.inventory[toName] || 0) + 1;
    rememberFood(toName);
    if (!save.inventory[save.equipped]) save.equipped = toName;
    return true;
  }

  function craftGolden(baseTier, { persist = true } = {}) {
    if (
      state.running ||
      !baseTier ||
      baseTier.isGolden ||
      baseTier.isShiny ||
      baseTier.isShadow
    ) {
      return false;
    }
    const golden = goldenByBase[baseTier.name];
    if (!golden || !spendCraft(baseTier.name, golden.name)) return false;
    if (persist) persistSave();
    return true;
  }

  function craftShiny(goldenTier, { persist = true } = {}) {
    if (state.running || !goldenTier?.isGolden) return false;
    const shiny = shinyByBase[goldenTier.baseName];
    if (!shiny || !spendCraft(goldenTier.name, shiny.name)) return false;
    if (persist) persistSave();
    return true;
  }

  function craftShadow(shinyTier, { persist = true } = {}) {
    if (state.running || !shinyTier?.isShiny) return false;
    const shadow = shadowByBase[shinyTier.baseName];
    if (!shadow || !spendCraft(shinyTier.name, shadow.name)) return false;
    if (persist) persistSave();
    return true;
  }

  function craftableCounts() {
    let goldens = 0;
    const goldenAfter = {};
    for (const tier of FOOD_TIERS) {
      const made = Math.floor(ownedCount(tier.name) / CRAFT_COST);
      goldens += made;
      const golden = goldenByBase[tier.name];
      goldenAfter[golden.name] = ownedCount(golden.name) + made;
    }
    let shinies = 0;
    const shinyAfter = {};
    for (const golden of GOLDEN_FOODS) {
      const made = Math.floor((goldenAfter[golden.name] || 0) / CRAFT_COST);
      shinies += made;
      const shiny = shinyByBase[golden.baseName];
      shinyAfter[shiny.name] = ownedCount(shiny.name) + made;
    }
    let shadows = 0;
    for (const shiny of SHINY_FOODS) {
      shadows += Math.floor((shinyAfter[shiny.name] || 0) / CRAFT_COST);
    }
    return { goldens, shinies, shadows };
  }

  function craftAll() {
    if (state.running) return { goldens: 0, shinies: 0, shadows: 0 };
    let goldens = 0;
    let shinies = 0;
    let shadows = 0;
    for (const tier of FOOD_TIERS) {
      while (craftGolden(tier, { persist: false })) goldens += 1;
    }
    for (const golden of GOLDEN_FOODS) {
      while (craftShiny(golden, { persist: false })) shinies += 1;
    }
    for (const shiny of SHINY_FOODS) {
      while (craftShadow(shiny, { persist: false })) shadows += 1;
    }
    if (goldens || shinies || shadows) persistSave();
    return { goldens, shinies, shadows };
  }

  function renderEquippedUi() {
    const tier = equippedTier();
    const pill = tierStatsLabel(tier, true);
    const rarityClass = variantClass(tier);
    const luck = luckSnapshot();
    const shownPct = displayedLuckPct();
    equippedLineEl.innerHTML = `
      <div>Equipped: <span class="${rarityClass}">${pill}</span></div>
      <div class="relic-equipped-line">Relic: ${relicItemLabel(state.running ? state.runRelicKey : save.relics?.equipped)}${state.running ? " · Locked for this run" : ""}</div>
      <div class="type-count-line">Amount of food types: ${luck.typeCount} · Luck +${shownPct}% · ${luck.into}/${LUCK_EVERY} to next +50%</div>
    `;
    luckEl.textContent = `+${shownPct}%`;
    luckLabelEl.textContent = `Luck · ${luck.into}/${LUCK_EVERY}`;
    const bentoLuck = Math.round(bentoLuckBonus() * 100);
    const relicLuck = state.running ? window.GameRelics.effectsForKey(state.runRelicKey).luck : 0;
    const luckTitle =
      `+100% base, and +50% every 10 types (${luck.into}/${LUCK_EVERY} toward the next).` +
      (bentoLuck ? ` Plus +${bentoLuck}% forever from ${save.bento.opened} bento box${save.bento.opened === 1 ? "" : "es"}.` : "");
    const relicLuckTitle = relicLuck ? ` Plus +${relicLuck}% from ${window.GameRelics.getRelic(state.runRelicKey).name} for this run.` : "";
    luckEl.title = `${luckTitle}${relicLuckTitle} Luck makes rarer foods more likely.`;
  }

  function appendInventoryItem(tier, tileGrid) {
    const rarity = rarityById[tier.rarity];
    const count = ownedCount(tier.name);
    const detailParts = [
      `1/${formatOdds(tier.odds)}`,
      `pts ${tier.multiplier}x`,
      `grw ${tier.growth}x`,
      `spd ${displaySpeed(tier).toFixed(2)}`,
    ];

    const tile = document.createElement("div");
    tile.className =
      "inv-item " +
      variantClass(tier) +
      (save.equipped === tier.name ? " equipped" : "");
    tile.title = `${tier.name} · ${rarity.label}${variantLabel(tier)} · 1 in ${formatOdds(tier.odds)} · pts ${tier.multiplier}x · grw ${tier.growth}x · spd ${displaySpeed(tier).toFixed(2)}`;

    tile.innerHTML = `
      <span class="count">×${count}</span>
      <span class="emoji">${foodIconHtml(tier)}</span>
      <span class="name">${tier.name}</span>
      <span class="detail">${detailParts.join(" · ")}</span>
      <span class="inv-actions"></span>
    `;

    const actions = tile.querySelector(".inv-actions");
    const equipBtn = document.createElement("button");
    equipBtn.type = "button";
    equipBtn.className = "btn ghost small";
    equipBtn.textContent = save.equipped === tier.name ? "On" : "Equip";
    equipBtn.disabled = state.running || save.equipped === tier.name;
    equipBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (state.running) return;
      save.equipped = tier.name;
      tutorialEquipRevision++;
      persistSave();
      renderEquippedUi();
      renderInventory();
    });
    actions.appendChild(equipBtn);

    tileGrid.appendChild(tile);
  }

  function appendRaritySection(label, rarityClass, foods) {
    if (!foods.length) return;
    const section = document.createElement("section");
    section.className = "inv-section";

    const header = document.createElement("div");
    header.className = `inv-rarity-header ${rarityClass}`;
    header.textContent = label;
    section.appendChild(header);

    const tiles = document.createElement("div");
    tiles.className = "inv-tiles";
    for (const tier of foods) appendInventoryItem(tier, tiles);
    section.appendChild(tiles);
    inventoryGridEl.appendChild(section);
  }

  function renderCraftAllBar() {
    craftAllSlotEl.innerHTML = "";
    const counts = craftableCounts();
    const craftAllBtn = document.createElement("button");
    craftAllBtn.type = "button";
    craftAllBtn.className = "btn craft";
    const parts = [];
    if (counts.goldens) parts.push(`${counts.goldens} Golden`);
    if (counts.shinies) parts.push(`${counts.shinies} Rainbow`);
    if (counts.shadows) parts.push(`${counts.shadows} Shadow`);
    craftAllBtn.textContent = parts.length
      ? `Craft All (${parts.join(", ")})`
      : `Craft All (need ${CRAFT_COST})`;
    craftAllBtn.disabled = state.running || parts.length === 0;
    craftAllBtn.title = `${CRAFT_COST} of a food → 1 Golden. ${CRAFT_COST} Goldens → 1 Rainbow. ${CRAFT_COST} Rainbows → 1 Shadow.`;
    craftAllBtn.addEventListener("click", () => {
      const scrollTop = craftListEl.scrollTop;
      const beforeTypes = ownedTypeCount();
      const made = craftAll();
      if (!made.goldens && !made.shinies && !made.shadows) return;
      showLuckNotice(beforeTypes);
      renderEquippedUi();
      renderCraft();
      craftListEl.scrollTop = scrollTop;
    });
    craftAllSlotEl.appendChild(craftAllBtn);
  }

  function ownedFoods() {
    return ALL_FOODS.filter((t) => ownedCount(t.name) > 0);
  }

  function pickBestOwned(score) {
    let best = null;
    let bestScore = -Infinity;
    for (const tier of ownedFoods()) {
      const value = score(tier);
      if (
        value > bestScore ||
        (value === bestScore &&
          best &&
          rarityById[tier.rarity].rank > rarityById[best.rarity].rank)
      ) {
        best = tier;
        bestScore = value;
      }
    }
    return best;
  }

  function equipFood(tier) {
    if (state.running || !tier || ownedCount(tier.name) <= 0) return;
    save.equipped = tier.name;
    tutorialEquipRevision++;
    persistSave();
    updateHud();
    renderInventory();
  }

  function appendBestEquipBar() {
    const bar = document.createElement("div");
    bar.className = "best-equip-bar";

    const options = [
      {
        label: "Equip Best Points",
        pick: () => pickBestOwned((t) => t.multiplier),
      },
      {
        label: "Equip Best Growth",
        pick: () => pickBestOwned((t) => t.growth),
      },
      {
        label: "Equip Best Speed",
        pick: () => pickBestOwned((t) => t.speed),
      },
      {
        label: "Equip Best Overall",
        pick: () => pickBestOwned((t) => t.multiplier * t.growth * t.speed),
      },
    ];

    for (const option of options) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn ghost";
      btn.textContent = option.label;
      if (option.label === "Equip Best Overall") btn.id = "equip-best-overall";
      btn.disabled = state.running || ownedFoods().length === 0;
      btn.addEventListener("click", () => {
        const scrollTop = inventoryScrollEl.scrollTop;
        equipFood(option.pick());
        inventoryScrollEl.scrollTop = scrollTop;
      });
      bar.appendChild(btn);
    }

    inventoryGridEl.appendChild(bar);
  }

  function renderInventory() {
    const scrollTop = inventoryScrollEl ? inventoryScrollEl.scrollTop : 0;
    inventoryGridEl.innerHTML = "";

    const owned = ownedFoods();
    if (owned.length === 0) {
      inventoryGridEl.innerHTML = `<div class="inv-empty">No foods yet. Finish a run to bank some!</div>`;
      return;
    }

    appendBestEquipBar();

    for (let i = RARITIES.length - 1; i >= 0; i--) {
      const rarity = RARITIES[i];
      const group = [];
      const bases = FOOD_TIERS.filter((t) => t.rarity === rarity.id).sort(
        (a, b) => b.odds - a.odds
      );
      for (const base of bases) {
        const shadow = shadowByBase[base.name];
        if (shadow && ownedCount(shadow.name) > 0) group.push(shadow);
        const shiny = shinyByBase[base.name];
        if (shiny && ownedCount(shiny.name) > 0) group.push(shiny);
        const golden = goldenByBase[base.name];
        if (golden && ownedCount(golden.name) > 0) group.push(golden);
        if (ownedCount(base.name) > 0) group.push(base);
      }
      appendRaritySection(rarity.label, `rarity-${rarity.id}`, group);
    }

    inventoryScrollEl.scrollTop = scrollTop;
  }

  function renderCraft() {
    const scrollTop = craftListEl.scrollTop;
    renderCraftAllBar();
    craftListEl.innerHTML = "";
    const rows = [];
    for (let i = RARITIES.length - 1; i >= 0; i--) {
      const rarity = RARITIES[i];
      const bases = FOOD_TIERS.filter((t) => t.rarity === rarity.id).sort((a, b) => b.odds - a.odds);
      for (const base of bases) {
        const shiny = shinyByBase[base.name];
        if (shiny && ownedCount(shiny.name) > 0) rows.push(shiny);
        const golden = goldenByBase[base.name];
        if (golden && ownedCount(golden.name) > 0) rows.push(golden);
        if (ownedCount(base.name) > 0) rows.push(base);
      }
    }
    if (!rows.length) {
      craftListEl.innerHTML = `<div class="inv-empty">No foods to combine yet. Bank foods from a run, then bring ${CRAFT_COST} of one here.</div>`;
      return;
    }
    for (const tier of rows) {
      const craftTarget = tier.isShiny
        ? shadowByBase[tier.baseName]
        : tier.isGolden
          ? shinyByBase[tier.baseName]
          : goldenByBase[tier.name];
      if (!craftTarget) continue;
      const count = ownedCount(tier.name);
      const canCraft = count >= CRAFT_COST;
      const row = document.createElement("div");
      row.className = "shop-row";
      row.innerHTML = `
        <h3 class="${variantClass(tier)}">${foodIconHtml(tier)} ${tier.name}</h3>
        <div class="shop-actions"></div>
        <p>×${count} · ${count}/${CRAFT_COST} → ${foodIconHtml(craftTarget)} ${craftTarget.name}</p>
      `;
      const actions = row.querySelector(".shop-actions");
      const button = document.createElement("button");
      button.type = "button";
      button.className =
        "btn craft small" +
        (tier.isShiny ? " shadow" : tier.isGolden ? " shiny" : "");
      button.textContent = canCraft ? "Craft" : `${count}/${CRAFT_COST}`;
      button.disabled = state.running || !canCraft;
      button.title = `Combine ${CRAFT_COST} ${tier.name} into 1 ${craftTarget.name}`;
      button.addEventListener("click", () => {
        const beforeTypes = ownedTypeCount();
        const ok = tier.isShiny
          ? craftShadow(tier)
          : tier.isGolden
            ? craftShiny(tier)
            : craftGolden(tier);
        if (!ok) return;
        showLuckNotice(beforeTypes);
        renderEquippedUi();
        renderCraft();
      });
      actions.appendChild(button);
      craftListEl.appendChild(row);
    }
    craftListEl.scrollTop = scrollTop;
  }

  function renderShop() {
    shopDiamondsEl.textContent = `${save.diamonds.toLocaleString()} diamonds`;
    shopListEl.innerHTML = "";
    for (const potion of POTIONS) {
      const owned = save.potions[potion.id] || 0;
      const row = document.createElement("div");
      row.className = "shop-row";
      row.innerHTML = `
        <h3>${potion.emoji} ${potion.name}</h3>
        <div class="shop-actions"></div>
        <p>${potion.detail}. Owned ${owned}. <span class="potion-timer" data-potion="${potion.id}">${potionTimerText(potion.id)}</span></p>
      `;
      const actions = row.querySelector(".shop-actions");
      const buyBtn = document.createElement("button");
      buyBtn.type = "button";
      buyBtn.className = "btn ghost small";
      buyBtn.textContent = `Buy ${potion.cost.toLocaleString()}`;
      buyBtn.disabled = state.running || save.diamonds < potion.cost;
      buyBtn.addEventListener("click", () => buyPotion(potion.id));
      const useBtn = document.createElement("button");
      useBtn.type = "button";
      useBtn.className = "btn primary small";
      useBtn.textContent = "Use";
      useBtn.disabled = state.running || owned <= 0;
      useBtn.addEventListener("click", () => usePotion(potion.id));
      actions.appendChild(buyBtn);
      actions.appendChild(useBtn);
      shopListEl.appendChild(row);
    }
    renderBento();
  }

  function formatLongRemaining(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = total % 60;
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  // Boxes unlock one at a time, so time keeps counting while the game is closed.
  function advanceBento(now = Date.now()) {
    const bento = save.bento;
    bento.lockedTypes = readBentoTypes(bento.lockedTypes, bento.locked);
    bento.readyTypes = readBentoTypes(bento.readyTypes, bento.ready);
    let changed = false;
    while (bento.locked > 0 && now >= bento.unlockStartedAt + BENTO_UNLOCK_MS) {
      bento.unlockStartedAt += BENTO_UNLOCK_MS;
      bento.locked -= 1;
      bento.ready += 1;
      bento.readyTypes.push(bento.lockedTypes.shift());
      changed = true;
    }
    if (bento.locked === 0 && bento.unlockStartedAt) {
      bento.unlockStartedAt = 0;
      changed = true;
    }
    if (window.GameDailyModel?.fillBentos(save)) changed = true;
    return changed;
  }

  function bentoInventoryCount() {
    return save.bento.locked + save.bento.ready;
  }

  function rollBentoType() {
    const multiplier = 1;
    const roll = Math.random();
    if (roll < multiplier / 25) return "gold";
    return roll < multiplier / 25 + multiplier / 500 ? "rainbow" : "normal";
  }

  function storeBento(type, {instant=!!boostStacks("bento")} = {}) {
    advanceBento();
    if (instant) {
      const gained = grantBentoContents(type);
      state.autoOpenedBentoFoods.push(...gained);
      state.autoOpenedBentoCount += 1;
      return "opened";
    }
    const bento = save.bento;
    if (bentoInventoryCount() >= BENTO_MAX_BOXES) {
      // Prefer replacing a normal box; Rainbow can also upgrade Gold.
      const lowerTypes = type === "rainbow" ? ["normal", "gold"] : type === "gold" ? ["normal"] : [];
      for (const lower of lowerTypes) {
        for (const types of [bento.lockedTypes, bento.readyTypes]) {
          const last = types.lastIndexOf(lower);
          if (last < 0) continue;
          types[last] = type;
          return "replaced";
        }
      }
      return false;
    }
    if (bento.locked === 0) bento.unlockStartedAt = Date.now();
    bento.lockedTypes.push(type);
    bento.locked += 1;
    return "added";
  }

  function addBento() {
    return !!storeBento(rollBentoType());
  }

  function rollRunGoldBentoCount(earned, chanceMultiplier = 1) {
    if (earned < 25) return 0;
    if (earned >= 500) return 1;
    const denominator = earned >= 400 ? 5 : earned >= 200 ? 10 : earned >= 100 ? 15 : earned >= 50 ? 20 : 25;
    return Math.random() < Math.min(1, chanceMultiplier / denominator) ? 1 : 0;
  }

  function rollRunRainbowBentoCount(earned, chanceMultiplier = 1) {
    if (earned >= 5000) return 1;
    // Stretch the original 3,000-food curve to 5,000, preserving its odds and counts.
    const progress = Math.floor(earned * 3 / 5);
    if (progress < 500) return 0;
    const denominator = progress >= 1500
      ? Math.max(5, 25 - 5 * Math.floor((progress - 1500) / 250))
      : 50 - 5 * Math.floor((progress - 500) / 200);
    // The former two-box milestone scales to 1,834–2,166 foods.
    const count = progress >= 1100 && progress < 1300 ? 2 : 1;
    return Math.random() < Math.min(1, chanceMultiplier / denominator) ? count : 0;
  }

  function rollRunBentoCount(earned, chanceMultiplier = 1) {
    // One shared roll makes these chances cumulative: 50% for at least one
    // bonus box and 25% for both. Frenzy doubles these chances, not box counts.
    const roll = Math.random();
    if (earned < 1) return 0;
    if (earned < 5) return roll < Math.min(1, BENTO_RUN_BASE_CHANCE * chanceMultiplier) ? 1 : 0;
    if (earned < 20) return roll < Math.min(1, chanceMultiplier / 4) ? 1 : 0;
    const guaranteed = earned >= 500
      ? 6 + Math.floor((earned - 500) / 250)
      : earned >= 300 ? 5
      : earned >= 150 ? 4
      : earned >= 100 ? 3
      : earned >= 50 ? 2
      : earned >= 25 ? 1 : 0;
    return guaranteed + (roll < Math.min(1, chanceMultiplier / 4) ? 2 : roll < Math.min(1, chanceMultiplier / 2) ? 1 : 0);
  }

  function bentoTimerText() {
    const bento = save.bento;
    if (!bento.locked) return "Nothing unlocking.";
    const next = bento.unlockStartedAt + BENTO_UNLOCK_MS - Date.now();
    const all = next + (bento.locked - 1) * BENTO_UNLOCK_MS;
    return bento.locked > 1
      ? `Next ${formatLongRemaining(next)} · All ${formatLongRemaining(all)}`
      : `Unlocks in ${formatLongRemaining(next)}`;
  }

  function bentoOddsHtml() {
    const chances = bentoRarityChances();
    const parts = [];
    for (let i = RARITIES.length - 1; i >= 0; i--) {
      const rarity = RARITIES[i];
      const pct = chances[rarity.id] || 0;
      if (pct < 0.01) continue;
      const shown = String(Number(pct.toFixed(2)));
      parts.push(`<span class="rarity-${rarity.id}">${rarity.label} ${shown}%</span>`);
    }
    return `Each food: ${parts.join(" · ")}`;
  }

  function bentoLuckLine() {
    const hundreds = permanentLuckBonus();
    const chances = bentoRarityChances();
    const extras = Object.entries(BENTO_CHANCE_PER_100_LUCK)
      .map(([id]) => `+${Number((chances[id] - BENTO_BASE_CHANCES[id]).toFixed(2))}% ${rarityById[id].label.toLowerCase()}`)
      .join(" and ");
    return `Your +${Math.round(hundreds * 100).toLocaleString()}% permanent luck adds ${extras}.`;
  }

  function renderBento() {
    advanceBento();
    const bento = save.bento;
    const types = [...bento.readyTypes, ...bento.lockedTypes];
    const goldCount = types.filter((type) => type === "gold").length;
    const rainbowCount = types.filter((type) => type === "rainbow").length;
    bentoSlotEl.innerHTML = "";

    const row = document.createElement("div");
    row.className = "shop-row bento-row";
    row.innerHTML = `
      <h3>🍱 Bento Boxes</h3>
      <div class="shop-actions"></div>
      <p>${bentoInventoryCount()}/${BENTO_MAX_BOXES} boxes · ${bento.ready} ready · ${bento.locked} unlocking</p>
      ${goldCount || rainbowCount ? `<p>${goldCount} Gold · ${rainbowCount} Rainbow</p>` : ""}
      <p class="bento-timer">${bentoTimerText()}</p>
      <p class="bento-luck">Opened ${bento.opened.toLocaleString()} · +${Math.round(bentoLuckBonus() * 100)}% luck forever.</p>
      ${Object.keys(BENTO_CHANCE_PER_100_LUCK).map(id => `<p class="bento-luck">Odds bonus: +${Number((bentoRarityChances()[id] - BENTO_BASE_CHANCES[id]).toFixed(2))}% ${rarityById[id].label}</p>`).join("")}
      ${[["rare", "epic"], ["legendary", "mythic"]].map(ids => `<p class="bento-odds">${ids.map(id => `<span class="rarity-${id}">${rarityById[id].label} ${Number(bentoRarityChances()[id].toFixed(2))}%</span>`).join(" · ")}</p>`).join("")}
    `;
    const actions = row.querySelector(".shop-actions");
    const full = bentoInventoryCount() >= BENTO_MAX_BOXES && !boostStacks("bento");
    const buyBtn = document.createElement("button");
    buyBtn.type = "button";
    buyBtn.className = "btn ghost small";
    buyBtn.textContent = full ? "Inventory is full" : `Buy ${BENTO_COST.toLocaleString()}`;
    buyBtn.disabled = state.running || full || save.diamonds < BENTO_COST;
    buyBtn.addEventListener("click", buyBento);
    const openBtn = document.createElement("button");
    openBtn.type = "button";
    openBtn.className = "btn primary small";
    openBtn.textContent = `Open (${bento.ready})`;
    openBtn.disabled = state.running || bento.ready <= 0;
    openBtn.addEventListener("click", openBento);
    actions.appendChild(buyBtn);
    actions.appendChild(openBtn);
    bentoSlotEl.appendChild(row);

    const slots = document.createElement("div");
    slots.className = "bento-slots";
    for (let i = 0; i < BENTO_MAX_BOXES; i++) {
      const slot = document.createElement("span");
      const ready = i < bento.ready;
      const locked = i >= bento.ready && i < bentoInventoryCount();
      const gold = types[i] === "gold";
      const rainbow = types[i] === "rainbow";
      const boxName = rainbow ? "Rainbow Bento Box" : gold ? "Gold Bento Box" : "Bento Box";
      slot.className = "bento-slot" + (locked ? (i === bento.ready ? " unlocking" : " locked") : "") + (rainbow ? " rainbow" : gold ? " gold" : "");
      slot.innerHTML = ready || locked ? `<span class="bento-box-icon" aria-hidden="true">🍱</span>${rainbow ? '<span class="bento-rainbow-label">Rainbow</span>' : gold ? '<span class="bento-gold-label">Gold</span>' : ""}` : "";
      slot.title = ready ? `${boxName} · Ready to open` : locked ? `${boxName} · Unlocking` : "Empty slot";
      slot.setAttribute("aria-label", slot.title);
      slots.appendChild(slot);
    }
    row.appendChild(slots);

    if (bento.locked > 0) {
      const skipBtn = document.createElement("button");
      skipBtn.type = "button";
      skipBtn.className = "btn ghost small bento-skip";
      skipBtn.addEventListener("click", skipBento);
      row.appendChild(skipBtn);
      updateSkipButton();
    }
    window.GameShopUi?.decorate();
  }

  function bentoTimeLeft(now = Date.now()) {
    if (!save.bento.locked) return 0;
    return Math.max(0, save.bento.unlockStartedAt + BENTO_UNLOCK_MS - now);
  }

  function bentoSkipCost(now = Date.now()) {
    const hoursLeft = bentoTimeLeft(now) / (60 * 60 * 1000);
    return Math.ceil(hoursLeft * BENTO_SKIP_COST_PER_HOUR);
  }

  function updateSkipButton() {
    const skipBtn = bentoSlotEl.querySelector(".bento-skip");
    if (!skipBtn) return;
    const cost = bentoSkipCost();
    skipBtn.textContent = `Unlock now · ${cost.toLocaleString()} diamonds`;
    skipBtn.disabled = state.running || save.diamonds < cost;
  }

  function skipBento() {
    advanceBento();
    const bento = save.bento;
    if (state.running || bento.locked <= 0) return;
    const now = Date.now();
    const cost = bentoSkipCost(now);
    if (save.diamonds < cost) return;
    save.diamonds -= cost;
    bento.locked -= 1;
    bento.ready += 1;
    bento.readyTypes.push(bento.lockedTypes.shift());
    bento.unlockStartedAt = bento.locked > 0 ? now : 0;
    persistSave();
    renderDiamonds();
    renderShop();
    renderPotionStatus();
  }

  function grantBentoContents(type) {
    const gained = [];
    for (let i=0; i<BENTO_FOODS; i++) {
      const base=pullBentoFood();
      const food=type==="rainbow"?shinyByBase[base.name]:type==="gold"?goldenByBase[base.name]:base;
      gained.push(food.name);
      save.inventory[food.name]=(save.inventory[food.name]||0)+1;
      rememberFood(food.name);
    }
    save.bento.opened += 1;
    return gained;
  }

  function buyBento() {
    const instant=!!boostStacks("bento");
    if (state.running || save.diamonds < BENTO_COST || (!instant && bentoInventoryCount() >= BENTO_MAX_BOXES)) return;
    const type=rollBentoType(),seenBefore=new Set(Object.keys(save.discovered||{}));
    state.autoOpenedBentoFoods=[];state.autoOpenedBentoCount=0;
    if (!storeBento(type,{instant})) return;
    save.diamonds -= BENTO_COST;
    persistSave();renderDiamonds();renderShop();renderPotionStatus();renderEquippedUi();
    if (instant) {
      bentoResultsEl.innerHTML='<p class="bento-results-title">🍱 Bento Box opened instantly!</p>';
      renderPullResults(state.autoOpenedBentoFoods,seenBefore,bentoResultsEl,{keep:true});
      window.GameSfx?.play("bento");
    } else if (type === "gold" || type === "rainbow") {
      bentoResultsEl.innerHTML = `<p class="bento-results-title">${type === "rainbow" ? "🌈 Your Bento Box turned rainbow!" : "🌟 Your Bento Box turned gold!"}</p>`;
      bentoResultsEl.classList.remove("hidden");
    }
  }

  function openBento() {
    advanceBento();
    if (state.running || save.bento.ready <= 0 || window.GameBentoOpening?.isOpen()) return;
    if (!window.GameBentoOpening) window.GameSfx?.play("bento");
    const seenBefore = new Set(Object.keys(save.discovered || {}));
    const boxes = save.bento.ready;
    const goldBoxes = save.bento.readyTypes.filter((type) => type === "gold").length;
    const rainbowBoxes = save.bento.readyTypes.filter((type) => type === "rainbow").length;
    const gained = [];
    const openingBoxes = [];
    for (let box = 0; box < boxes; box++) {
      const type = save.bento.readyTypes.shift();
      const foods = grantBentoContents(type);
      gained.push(...foods);
      openingBoxes.push({type: type || "normal", foods: foods.map(name => ({name, emoji:tierByName[name].emoji, rarity:tierByName[name].rarity, odds:tierByName[name].odds, variant:tierByName[name].isShiny ? "rainbow" : tierByName[name].isGolden ? "gold" : "normal"}))});
      save.bento.ready -= 1;
    }
    window.GameDailyModel?.fillBentos(save);
    persistSave();
    renderShop();
    const specialLabels = [goldBoxes ? `${goldBoxes} gold` : "", rainbowBoxes ? `${rainbowBoxes} rainbow` : ""].filter(Boolean).join(", ");
    const title = boxes === 1 ? `${rainbowBoxes ? "Rainbow Bento Box" : goldBoxes ? "Gold Bento Box" : "Bento Box"} opened!` : `${boxes} Bento Boxes opened${specialLabels ? ` (${specialLabels})` : ""}!`;
    bentoResultsEl.innerHTML = `<p class="bento-results-title">🍱 ${title}</p>`;
    renderPullResults(gained, seenBefore, bentoResultsEl, { keep: true });
    window.GameBentoOpening?.show(openingBoxes);
    if (gained.length && !window.GameBentoOpening) window.GameSfx?.play("collect", .45);
    renderEquippedUi();
    renderPotionStatus();
  }

  function potionTimerText(id) {
    const effect = potionEffect(id);
    if (effect.endsAt <= Date.now()) return "Not active.";
    return `Active · ${formatRemaining(effect.endsAt - Date.now())} left.`;
  }

  function renderPotionStatus() {
    const parts = [];
    for (const potion of POTIONS) {
      const effect = potionEffect(potion.id);
      if (effect.endsAt <= Date.now()) continue;
      parts.push(`${potion.emoji} ${potion.name} · ${formatRemaining(effect.endsAt - Date.now())}`);
    }
    const bentoChanged = advanceBento();
    if (bentoChanged) persistSave();
    if (save.bento.ready > 0) {
      parts.push(`🍱 ${save.bento.ready} bento box${save.bento.ready === 1 ? "" : "es"} ready`);
    } else if (save.bento.locked > 0) {
      parts.push(`🍱 Bento · ${formatLongRemaining(save.bento.unlockStartedAt + BENTO_UNLOCK_MS - Date.now())}`);
    }
    potionStatusEl.textContent = parts.join("   ");
    potionStatusEl.classList.toggle("hidden", parts.length === 0);
    if (!shopModal.classList.contains("hidden")) {
      for (const timer of shopListEl.querySelectorAll(".potion-timer")) {
        timer.textContent = potionTimerText(timer.dataset.potion);
      }
      if (bentoChanged) renderBento();
      const bentoTimer = bentoSlotEl.querySelector(".bento-timer");
      if (bentoTimer) bentoTimer.textContent = bentoTimerText();
      updateSkipButton();
    }
  }

  function buyPotion(id) {
    const potion=POTIONS.find(potion=>potion.id===id);
    if (!potion || state.running || save.diamonds < potion.cost) return;
    save.diamonds -= potion.cost;
    save.potions[id] = (save.potions[id] || 0) + 1;
    persistSave();
    renderDiamonds();
    renderShop();
  }

  function usePotion(id) {
    if (!POTIONS.some(potion=>potion.id===id) || state.running || (save.potions[id] || 0) <= 0) return;
    save.potions[id] -= 1;
    if (!save.activePotions[id] || Array.isArray(save.activePotions[id])) {
      save.activePotions[id] = emptyPotionEffect();
    }
    applyPotionDrink(save.activePotions[id], id);
    persistSave();
    renderShop();
    renderPotionStatus();
    renderEquippedUi();
  }

  function relicItemLabel(key) {
    const relic = window.GameRelics.getRelic(key);
    return relic ? `${relic.icon} ${relic.name}` : "None";
  }

  function refreshPlayerRelics() {
    if (!state.player || !window.GameRelics) return;
    state.player.relicKey = state.running ? state.runRelicKey || null : save.relics.equipped;
    state.player.relicEffects = window.GameRelics.effectsForKey(state.player.relicKey);
  }

  function relicGiftHtml() {
    if (save.relics.tutorialGiftClaimed) return "";
    const eligible = save.relics.tutorialGiftEligible;
    return `<div class="relic-tutorial-gift" tabindex="-1"><div><h3>Free Common Pack</h3><p>${eligible ? "Your free pack is ready! Claim your one-time reward: three permanent relics." : "Reach the Relics section of the tutorial to unlock one free Common Pack."}</p><p class="relic-pack-odds">${window.GameRelics.oddsText(window.GameRelics.packs[0])}</p></div><button class="btn ghost small" type="button" data-relic-gift ${!eligible || state.running ? "disabled" : ""}>Claim free pack</button></div>`;
  }

  function renderRelicPacks() {
    const api = window.GameRelics;
    const live = window.GameRelicShop?.snapshot();
    const fresh = live?.shop && live.serverNow < live.shop.nextRestockAt;
    relicPacksEl.innerHTML = api.packs.map(pack => {
      const stock = fresh ? live.shop.packs.find(row => row.id === pack.id) : null;
      const remaining = stock?.remaining || 0;
      const blocked = state.running || relicPurchaseBusy || live?.busy || !fresh;
      const stockText = stock ? (stock.stock ? `${remaining} / ${stock.stock} packs remaining` : "0 packs remaining · Not stocked this restock") : live?.error ? "Shop unavailable. Reopen to retry." : "Loading stock…";
      const rarity = api.rarities.find(rarity => rarity.id === pack.rarity);
      return `<article class="relic-shop-pack${stock && !remaining ? " relic-stock-empty" : ""}" tabindex="-1" style="--relic-rarity-color:${rarity.color}">
        <img class="relic-shop-pack-art" src="relic-pack.svg?v=3" width="180" height="244" alt="" />
        <div><span class="relic-rarity-tag rarity-${rarity.id}">${rarity.label}</span><h3>${pack.name}</h3><p>${api.config.relicsPerPack} permanent relics · ${pack.price.toLocaleString()} diamonds</p><p class="relic-pack-odds">${api.oddsText(pack)}</p><p class="relic-stock-count">${stockText}</p></div>
        <div class="relic-pack-actions"><button class="btn primary small" type="button" aria-label="Buy ${pack.name} for ${pack.price.toLocaleString()} diamonds" data-relic-buy="${pack.id}" data-relic-quantity="1" ${blocked || remaining < 1 || save.diamonds < pack.price ? "disabled" : ""}>Buy · ${pack.price.toLocaleString()} 💎</button><button class="btn ghost small" type="button" aria-label="Buy 3 ${pack.name}s for ${(pack.price*3).toLocaleString()} diamonds" data-relic-buy="${pack.id}" data-relic-quantity="3" ${blocked || remaining < 3 || save.diamonds < pack.price*3 ? "disabled" : ""}>Buy 3 · ${(pack.price*3).toLocaleString()} 💎</button></div>
      </article>`;
    }).join("");
  }

  function renderRelics() {
    const api = window.GameRelics;
    if (!api) return;
    const equipped = api.getRelic(save.relics.equipped);
    document.getElementById("relic-diamonds").textContent = `${save.diamonds.toLocaleString()} diamonds`;
    document.getElementById("relic-run-note").classList.toggle("hidden", !state.running);
    document.getElementById("relic-gift").innerHTML = relicGiftHtml();
    const summary = document.getElementById("relic-equipped-summary");
    summary.innerHTML = equipped ? `<span class="relic-emblem" aria-hidden="true">${api.artHtml(equipped.family)}</span><div><span class="relic-rarity-tag rarity-${equipped.rarity}">Equipped · ${equipped.rarity}</span><h3>${equipped.name}</h3><p>${api.describe(equipped.key)}</p></div>` : '<p>No relic equipped. Choose an owned relic below.</p>';
    document.getElementById("relic-unequip").disabled = state.running || !equipped;
    const filter = relicTierEl.value || "all";
    const rows = api.relics.filter(relic => (filter === "all" || relic.rarity === filter) && save.relics.items[relic.key] > 0);
    document.getElementById("relic-collection-count").textContent = `${api.relics.filter(relic => save.relics.items[relic.key] > 0).length} / ${api.relics.length} collected`;
    relicListEl.innerHTML = rows.length ? rows.map(relic => {
      const count = save.relics.items[relic.key] || 0, selected = save.relics.equipped === relic.key;
      const next = api.nextRelic(relic.key), needed = api.config.combineCopies;
      return `<article class="relic-card relic-${relic.rarity}${selected ? " relic-is-equipped" : ""}" tabindex="-1" style="--relic-rarity-color:${relic.color}">
        <div class="relic-card-heading"><span class="relic-icon relic-emblem" aria-hidden="true">${api.artHtml(relic.family)}</span><div><span class="relic-rarity-tag rarity-${relic.rarity}">${relic.rarity}</span><h3>${relic.name}</h3></div></div>
        <p>${api.describe(relic.key)}</p><p class="relic-count">${count ? `Owned ×${count}` : "Not owned"}${selected ? " · Equipped" : ""}</p>
        <div class="relic-card-actions"><button class="btn ghost small" type="button" data-relic-equip="${relic.key}" aria-pressed="${selected}" ${state.running || !count || selected ? "disabled" : ""}>${selected ? "Equipped" : state.running ? "Locked during run" : count ? "Equip" : "Not owned"}</button>
        <button class="btn ghost small relic-combine" type="button" data-relic-combine="${relic.key}" ${state.running || !next || count < needed ? "disabled" : ""} aria-label="${next ? `Combine ${needed} ${relic.name} into one ${next.name}` : `${relic.name} is the highest rarity`}">${next ? `Combine ${needed}` : "Max tier"}</button></div>
        <p class="relic-combine-recipe">${next ? `${count}/${needed} copies → ${api.rarities.find(rarity => rarity.id === next.rarity).label} · Free` : "Highest rarity"}</p>
      </article>`;
    }).join("") : '<p class="relic-empty">No owned relics match this filter. Open a pack in the Packs tab to add to your collection.</p>';
    renderRelicPacks();
    selectRelicTab(relicActiveTab);
  }

  function selectRelicTab(tab, resetScroll = false) {
    relicActiveTab = tab === "packs" ? "packs" : "collection";
    for (const name of ["collection", "packs"]) {
      const selected = name === relicActiveTab;
      const button = document.getElementById(`relic-tab-${name}`);
      button.setAttribute("aria-selected", String(selected));
      button.tabIndex = selected ? 0 : -1;
      document.getElementById(`relic-${name}-panel`).hidden = !selected;
    }
    if (resetScroll) relicModal.querySelector(".relic-panel").scrollTop = 0;
  }

  function finishRelicAction(message) {
    const panels = [relicModal.querySelector(".relic-panel")].filter(Boolean);
    const scroll = panels.map(panel => [panel, panel.scrollTop, panel.scrollLeft]);
    const active = document.activeElement;
    const focusId = active?.id;
    const equipKey = active?.dataset?.relicEquip;
    const buyKey = active?.dataset?.relicBuy;
    const buyQuantity = active?.dataset?.relicQuantity || "1";
    const combineKey = active?.dataset?.relicCombine;
    const isGift = active?.hasAttribute?.("data-relic-gift");
    persistSave();
    refreshPlayerRelics();
    renderDiamonds();
    if (state.relicsOpen) renderRelics();
    renderEquippedUi();
    relicStatusEl.textContent = message;
    const scope = relicModal;
    const control = focusId ? document.getElementById(focusId) : equipKey ? scope.querySelector(`[data-relic-equip="${equipKey}"]`)
      : combineKey ? scope.querySelector(`[data-relic-combine="${combineKey}"]`) : buyKey ? scope.querySelector(`[data-relic-buy="${buyKey}"][data-relic-quantity="${buyQuantity}"]`) : isGift ? scope.querySelector('[data-relic-gift]') : null;
    const target = control?.disabled ? control.closest(".relic-card, .relic-shop-pack, .relic-tutorial-gift") : control;
    target?.focus({preventScroll: true});
    for (const [panel, top, left] of scroll) { panel.scrollTop = top; panel.scrollLeft = left; }
  }

  async function purchaseStockedRelicPack(packId, quantity) {
    const pack = window.GameRelics.packs.find(row => row.id === packId);
    if (!pack || ![1,3].includes(quantity) || save.diamonds < pack.price * quantity || !window.GameRelicShop) return null;
    relicPurchaseBusy = true;
    renderRelicPacks();
    try {
      const packs = await window.GameRelicShop.purchase(packId, quantity);
      if (!packs) return null;
      const counts = packs.map(keys => keys.map(key => save.relics.items[key]));
      if (!state.running) {
        window.GameSfx?.play("collect");
        if (packs.length === 1) window.GameRelicOpening?.show(packs[0], packId, counts[0]);
        else window.GameRelicOpening?.showBatch(packs, packId, counts);
      }
      return quantity === 1 ? packs[0] : packs;
    } catch (error) {
      relicStatusEl.textContent = error.message || "Could not buy this pack. Try again.";
      return null;
    } finally {
      relicPurchaseBusy = false;
      if (state.relicsOpen) renderRelicPacks();
    }
  }

  function purchaseRelicPack(packId, free = false, quantity = 1) {
    if (state.running || relicPurchaseBusy || window.GameRelicOpening?.isOpen() || (free && quantity !== 1)) return null;
    if (!free) return purchaseStockedRelicPack(packId, quantity);
    relicPurchaseBusy = true;
    try {
      // Check this tab’s saved gift ledger before granting its tutorial reward.
      if (free) {
        const stored = JSON.parse(readSaveData() || "{}");
        if (stored.relics?.tutorialGiftClaimed) { save.relics.tutorialGiftClaimed = true; finishRelicAction("Tutorial pack already claimed."); return null; }
      }
      const api = window.GameRelics;
      const gift = free ? api.claimTutorialPack(save, state.running) : null;
      const packs = free ? (gift ? [gift] : null) : api.buyPacks(save, packId, quantity, state.running);
      if (!packs) return null;
      const result = packs.flat();
      finishRelicAction(`${free ? "Tutorial reward" : quantity === 1 ? "Pack opened" : "3 packs purchased"}: ${result.length} permanent relics added to your collection.`);
      window.GameSfx?.play("collect");
      const counts = packs.map(keys => keys.map(key => save.relics.items[key]));
      if (packs.length === 1) window.GameRelicOpening?.show(packs[0], free ? "common" : packId, counts[0]);
      else window.GameRelicOpening?.showBatch(packs, packId, counts);
      return quantity === 1 ? packs[0] : packs;
    } finally { relicPurchaseBusy = false; }
  }

  function openRelics() {
    if (!window.GameRelics) return;
    closeIndex();
    closeInventory();
    closeShop();
    closeCraft();
    closeMulti();
    resetTouchControls();
    moveKeys.clear();
    relicReturnFocus = document.activeElement;
    state.relicsOpen = true;
    renderRelics();
    relicStatusEl.textContent = "";
    relicModal.classList.remove("hidden");
    relicModal.setAttribute("aria-hidden", "false");
    relicCloseBtn.focus();
    window.GameRelicShop?.refresh().catch(error => { relicStatusEl.textContent = error.message; });
  }

  function closeRelics() {
    window.GameRelicOpening?.close();
    if (relicModal.classList.contains("hidden")) return;
    state.relicsOpen = false;
    relicModal.classList.add("hidden");
    relicModal.setAttribute("aria-hidden", "true");
    relicReturnFocus?.focus();
  }

  function selectShopTab(tab, resetScroll = false) {
    shopActiveTab = tab === "potions" ? "potions" : "bento";
    for (const name of ["bento", "potions"]) {
      const selected = name === shopActiveTab;
      const button = document.getElementById(`shop-tab-${name}`);
      button.setAttribute("aria-selected", String(selected));
      button.tabIndex = selected ? 0 : -1;
      document.getElementById(`shop-${name}-panel`).hidden = !selected;
    }
    if (resetScroll) {
      shopModal.querySelector(".shop-panel").scrollTop = 0;
      window.GameShopUi?.resetScroll();
    }
  }

  function openShop() {
    closeRelics();
    resetTouchControls();
    if (state.running) return;
    closeIndex();
    closeInventory();
    closeCraft();
    bentoResultsEl.innerHTML = "";
    bentoResultsEl.classList.add("hidden");
    renderShop();
    selectShopTab(shopActiveTab);
    shopModal.classList.remove("hidden");
    shopModal.setAttribute("aria-hidden", "false");
  }

  function closeShop() {
    shopModal.classList.add("hidden");
    shopModal.setAttribute("aria-hidden", "true");
  }

  function openCraft() {
    closeRelics();
    resetTouchControls();
    if (state.running) return;
    closeIndex();
    closeInventory();
    closeShop();
    renderCraft();
    craftModal.classList.remove("hidden");
    craftModal.setAttribute("aria-hidden", "false");
  }

  function closeCraft() {
    craftModal.classList.add("hidden");
    craftModal.setAttribute("aria-hidden", "true");
    luckNoticeEl.textContent = "";
    luckNoticeEl.classList.add("hidden");
  }

  function renderIndexButton() {
    const collected = ALL_FOODS.filter((tier) => save.discovered?.[tier.name] || ownedCount(tier.name) > 0).length;
    indexCountEl.textContent = `${collected}/${ALL_FOODS.length}`;
    indexBtn.setAttribute("aria-label", `Food Index: ${collected} of ${ALL_FOODS.length} foods collected`);
    indexBtn.title = `Food Index · ${collected} of ${ALL_FOODS.length} foods collected`;
  }

  function renderFoodIndex() {
    const rows = [...FOOD_TIERS].sort((a, b) => a.odds - b.odds);
    indexRowsEl.innerHTML = rows.map((base) => {
      const versions = [base, goldenByBase[base.name], shinyByBase[base.name], shadowByBase[base.name]];
      const cards = versions.map((tier) => {
        const collected = !!save.discovered?.[tier.name] || ownedCount(tier.name) > 0;
        return `<td><div class="index-card ${collected ? variantClass(tier) : "index-locked"}" aria-label="${tier.name}: ${collected ? "collected" : "not collected"}, 1 in ${formatOdds(tier.odds)}">
          <span class="index-icon">${foodIconHtml(tier)}</span>
          <span class="index-odds">1 in ${formatOdds(tier.odds)}</span>
        </div></td>`;
      }).join("");
      return `<tr><th scope="row">${base.name}</th>${cards}</tr>`;
    }).join("");
  }

  function openIndex() {
    closeRelics();
    resetTouchControls();
    moveKeys.clear();
    closeInventory();
    closeShop();
    closeCraft();
    closeMulti();
    indexReturnFocus = document.activeElement;
    renderIndexButton();
    renderFoodIndex();
    indexModal.classList.remove("hidden");
    indexModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    indexScrollEl.scrollTop = 0;
    indexCloseBtn.focus();
  }

  function closeIndex() {
    if (indexModal.classList.contains("hidden")) return;
    indexModal.classList.add("hidden");
    indexModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    indexReturnFocus?.focus();
  }

  function openInventory() {
    closeRelics();
    closeIndex();
    resetTouchControls();
    closeShop();
    closeCraft();
    renderInventory();
    renderEquippedUi();
    inventoryModal.classList.remove("hidden");
    inventoryModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    inventoryScrollEl.scrollTop = 0;
  }

  function closeInventory() {
    inventoryModal.classList.add("hidden");
    inventoryModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function updateHud() {
    const effective = state.running ? foodMeterPoints() : save.carryPoints;
    const shownPoints = state.running ? state.points : save.carryPoints / foodGainFactor(equippedTier());
    pointsEl.textContent = Math.floor(shownPoints).toLocaleString();
    const into = effective % POINTS_PER_FOOD;
    const remaining = Math.max(0, Math.ceil(POINTS_PER_FOOD - into));
    nextFoodEl.textContent = `${Math.floor(into)} / ${POINTS_PER_FOOD}`;
    foodCountEl.textContent = String(state.foodsEarned);
    foodFillEl.style.width = `${(into / POINTS_PER_FOOD) * 100}%`;
    foodNextEl.textContent = `${remaining.toLocaleString()} pts`;
    const tier = state.player?.tier || equippedTier();
    const isPeanut = (tier.baseName || tier.name) === "Peanut";
    peanutMeterHintEl.classList.toggle("active", state.running && isPeanut);
    peanutMeterHintEl.setAttribute("aria-hidden", String(!(state.running && isPeanut)));
    renderEquippedUi();
  }

  let lastTime = 0;
  function loop(now) {
    if (!state.running) return;
    const dt = Math.min(0.033, (now - lastTime) / 1000 || 0.016);
    lastTime = now;
    lastFrameAt = performance.now();

    steerCamera(dt);
    if (!runStep(dt, now)) return;
    draw();
    state.animId = requestAnimationFrame(loop);
  }

  // Returns false when the run ended during this step.
  function runStep(dt, now) {
    if (checkAutoFarmRun(now)) return false;
    if (net.role === "guest") {
      if (state.player && net.place >= 0) {
        applyRunSteer(state.player, dt, null);
        guestEatSprinkles();
      }
      smoothRemotes(dt);
      updateParticles(dt);
      netPump(dt);
      return true;
    }
    stepWorld(dt, now);
    if (net.role === "host") {
      stepLobbyGuests(dt);
      netPump(dt);
    }
    if (!state.player) {
      endRun(true);
      return false;
    }
    return true;
  }

  function stepWorld(dt, now) {
    const power = foodPower(cpuTier());
    for (const rival of state.rivals) {
      rival.skill = power;
      rival.speedBoost = rival.isCompanion ? 1 : 1 + power * 0.025;
    }

    updateFoods(dt);
    resolveEats();
    updateParticles(dt);

    if (
      cpusActive() &&
      arenaHumans().length > 0 &&
      state.rivals.length < MAX_RIVALS &&
      now - state.lastSpawnAt > RANDOM_CPU_EVERY_MS
    ) {
      spawnRandomRival();
      state.lastSpawnAt = now;
    }

    if (sprinkleCount("xs") < MAX_XS_SPRINKLES && Math.random() < 0.14) {
      spawnSprinkle(sprinkleType("xs"));
    }
    if (sprinkleCount("small") < MAX_SMALL_SPRINKLES && Math.random() < 0.14) {
      spawnSprinkle(sprinkleType("small"));
    }
  }

  // Background tabs stop animation frames, so a worker timer keeps a room
  // host simulating and sending snapshots while its tab is hidden.
  let lastBeatAt = 0;
  let heartbeat = null;

  function onHeartbeat() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - lastBeatAt) / 1000 || 0.033);
    lastBeatAt = now;
    if (!net.role || now - lastFrameAt < 150) return;
    if (state.running) runStep(dt, now);
    else updateLobby(dt);
  }

  function startHeartbeat() {
    if (heartbeat) return;
    lastBeatAt = performance.now();
    try {
      const src = "setInterval(() => postMessage(0), 33);";
      const url = URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
      const worker = new Worker(url);
      URL.revokeObjectURL(url);
      worker.onmessage = onHeartbeat;
      heartbeat = { stop: () => worker.terminate() };
    } catch (err) {
      const id = setInterval(onHeartbeat, 33);
      heartbeat = { stop: () => clearInterval(id) };
    }
  }

  function stopHeartbeat() {
    if (heartbeat) heartbeat.stop();
    heartbeat = null;
  }

  function startRun() {
    closeRelics();
    if (!save.inventory[save.equipped]) {
      openInventory();
      return;
    }

    closeIndex();
    closeInventory();
    closeShop();
    closeCraft();
    pullResultsEl.classList.add("hidden");
    pullResultsEl.innerHTML = "";
    state.running = true;
    state.runRelicKey = save.relics?.equipped || null;
    state.runStartedAt = performance.now();
    state.runStartedAtEpoch = Date.now();
    state.mode = "run";
    window.GameMusic?.setMode("run");
    window.GameSfx?.play("start");
    state.onShopPad = false;
    state.onCraftPad = false;
    state.onRelicPad = false;
    state.foodsEarned = 0;
    state.foodWeather = [];
    state.foodPotionEffects = [];
    state.foodWeatherEvents = [];
    state.player = null;
    ensureWorld();
    const spot = farArenaSpot([...arenaHumans(), ...state.rivals], ARENA * 0.22);
    state.player = createFood(equippedTier(), spot.x, spot.y, false);
    refreshPlayerRelics();
    restoreCarriedPoints();
    clampToArena(state.player);
    if (net.role) state.player.netName = net.name;
    spawnBetterRival(state.player);
    if (view) {
      view.distance = RUN_CAMERA_DISTANCE;
      view.zoomFactor = 1;
    }
    updateHud();
    overlay.classList.add("hidden");
    endBtn.disabled = false;
    inventoryBtn.disabled = true;
    shopBtn.disabled = true;
    craftBtn.disabled = true;
    closeMulti();
    lastTime = performance.now();
    cancelAnimationFrame(state.animId);
    if (net.role === "host") broadcastSnap(true);
    state.animId = requestAnimationFrame(loop);
  }

  function renderPullResults(banked, seenBefore = new Set(), targetEl = pullResultsEl, { keep = false } = {}) {
    if (!keep) targetEl.innerHTML = "";
    if (!banked.length) {
      targetEl.classList.add("hidden");
      return;
    }

    const counts = new Map();
    for (const name of banked) counts.set(name, (counts.get(name) || 0) + 1);

    // Rarest first (by rarity rank, then by pull odds).
    const rows = [...counts.entries()]
      .map(([name, n]) => ({ tier: tierByName[name], count: n }))
      .filter((row) => row.tier)
      .sort((a, b) => {
        const rankDiff =
          rarityById[b.tier.rarity].rank - rarityById[a.tier.rarity].rank;
        if (rankDiff !== 0) return rankDiff;
        return b.tier.odds - a.tier.odds;
      });

    for (const { tier, count } of rows) {
      const rarity = rarityById[tier.rarity];
      const isNew = !seenBefore.has(tier.name);
      const row = document.createElement("div");
      row.className = "pull-row" + (isNew ? " is-new" : "");
      row.innerHTML = `
        <span class="pull-name">
          <span>${foodIconHtml(tier)} ${tier.name}${count > 1 ? ` ×${count}` : ""}</span>
          <span class="pull-rarity rarity-${tier.rarity}">${rarity.label}</span>
          ${isNew ? `<span class="pull-new">New</span>` : ""}
        </span>
        <span class="pull-odds">1 in ${formatOdds(tier.odds)}</span>
      `;
      targetEl.appendChild(row);
    }

    targetEl.classList.remove("hidden");
  }

  function runRewardWeather(endedAt = Date.now()) {
    const foodWeather = state.foodWeather.map((type,i) => state.foodWeatherEvents[i]?.type === type && eligibleRunEvent(state.foodWeatherEvents[i],endedAt)?type:"clear");
    return {bentoFrenzy:foodWeather.includes("bento-frenzy"),foodWeather,foodPotionEffects:Array.from({length:state.foodsEarned},(_,i)=>foodPotionEffects(state.foodPotionEffects[i]))};
  }

  function recoverInterruptedRun() {
    const pending = save.pendingRun;
    if (!pending) return;
    state.running = true;
    state.eatingPoints = 0;
    state.points = pending.points;
    state.foodWeather = pending.foodWeather;
    state.foodPotionEffects = pending.foodWeather.map((_,i)=>foodPotionEffects(pending.foodPotionEffects?.[i]));
    state.foodsEarned = pending.foodWeather.length;
    state.runRelicKey = pending.relicKey;
    endRun(false, pending);
  }

  function endRun(wipedOut = false, pending = null) {
    closeRelics();
    resetTouchControls();
    if (!state.running) return;
    if (wipedOut) window.GameSfx?.play("death");
    const {bentoFrenzy=false, foodWeather, foodPotionEffects:effects=[]} = pending ?? runRewardWeather();
    state.foodWeather = foodWeather;
    state.foodPotionEffects = effects;
    const instantBento=!!boostStacks("bento");
    state.autoOpenedBentoFoods=[];state.autoOpenedBentoCount=0;
    state.running = false;
    state.runStartedAt = null;
    state.runStartedAtEpoch = null;
    if (net.role === "guest") net.place = -1;
    cancelAnimationFrame(state.animId);
    endBtn.disabled = true;
    inventoryBtn.disabled = false;
    shopBtn.disabled = false;
    craftBtn.disabled = false;
    peanutMeterHintEl.classList.remove("active");
    peanutMeterHintEl.setAttribute("aria-hidden", "true");

    save.carryPoints = pending?.carryPoints ?? foodMeterPoints() % POINTS_PER_FOOD;

    const earned = state.foodsEarned;
    const seenBefore = new Set(Object.keys(save.discovered || {}));
    const banked = bankPendingFoods({persist: false});
    if (banked.length) window.GameSfx?.play("collect", wipedOut ? .6 : 0);
    for (const name of banked) rememberFood(name);
    renderPullResults(banked, seenBefore);

    const baseDiamonds = Array.from({length:earned},(_,i)=>state.foodWeather[i]==="triple-diamonds"||foodPotionEffects(state.foodPotionEffects[i]).tripleDiamonds ? 3 : 1).reduce((sum,value)=>sum+value,0);
    const diamondReward = window.GameRelics.bankDiamonds(save, baseDiamonds, state.runRelicKey);
    const diamondsEarned = diamondReward.total;
    if (earned > save.bestRun) {
      save.bestRun = earned;
      bestRunEl.textContent = `${save.bestRun} foods`;
    }
    const bentoMultiplier = bentoFrenzy ? 2 : 1;
    const baseBentoCount = rollRunBentoCount(earned, bentoMultiplier);
    const baseGoldCount = Math.min(baseBentoCount, rollRunGoldBentoCount(earned));
    const baseRainbowCount = Math.min(baseBentoCount - baseGoldCount, rollRunRainbowBentoCount(earned));
    const bentoCount = baseBentoCount;
    const goldRewardCount = baseGoldCount;
    const rainbowRewardCount = baseRainbowCount;
    const normalBentoCount = bentoCount - goldRewardCount - rainbowRewardCount;
    const bentoRewards = [
      ...Array(rainbowRewardCount).fill("rainbow"),
      ...Array(goldRewardCount).fill("gold"),
      ...Array(normalBentoCount).fill("normal"),
    ];
    let addedBentos = 0;
    let goldBentos = 0;
    let rainbowBentos = 0;
    for (const type of bentoRewards) {
      const result = storeBento(type,{instant:instantBento});
      if (result === "added" || result === "opened") addedBentos += 1;
      if (result && type === "gold") goldBentos += 1;
      if (result && type === "rainbow") rainbowBentos += 1;
    }
    advanceBento();
    for (const types of [save.bento.readyTypes, save.bento.lockedTypes]) {
      const rank = { normal: 0, gold: 1, rainbow: 2 };
      types.sort((a, b) => rank[b] - rank[a]);
    }
    const goldText = goldBentos ? ` 🌟 ${goldBentos} Bento Box${goldBentos === 1 ? "" : "es"} turned gold!` : "";
    const rainbowText = rainbowBentos ? ` 🌈 You earned ${rainbowBentos} Rainbow Bento Box${rainbowBentos === 1 ? "" : "es"}!` : "";
    if (state.autoOpenedBentoFoods.length) renderPullResults([...banked,...state.autoOpenedBentoFoods],seenBefore);
    const bentoText = state.autoOpenedBentoCount
      ? ` 🍱 ${state.autoOpenedBentoCount} Bento Boxes opened instantly (+${state.autoOpenedBentoFoods.length} foods)!`
      : bentoCount
      ? addedBentos < bentoCount
        ? ` 🍱 You earned ${normalBentoCount} normal bento box${normalBentoCount === 1 ? "" : "es"}, inventory is full.`
        : ` 🍱 You earned ${normalBentoCount} normal bento box${normalBentoCount === 1 ? "" : "es"}! Check the shop to unlock them.`
      : "";
    delete save.pendingRun;
    persistSave();
    renderDiamonds();
    renderPotionStatus();

    overlayTitle.textContent = wipedOut ? "Wiped Out!" : "Run Ended";
    const diamondText = `${diamondsEarned.toLocaleString()} diamond${diamondsEarned === 1 ? "" : "s"}`;
    const bankText = earned
      ? `Banked ${banked.length} food${banked.length === 1 ? "" : "s"} and ${diamondText}.`
      : `No new foods this run. ${diamondText}.`;
    overlayMsg.textContent =
      (wipedOut
        ? `A rival ate you. ${bankText}`
        : `Nice run! ${bankText}`) + goldText + rainbowText + bentoText;
    startBtn.textContent = "Back to Lobby";
    afterRunActionsEl.classList.remove("hidden");
    overlay.classList.remove("hidden");
    enterLobby();
    updateHud();
    if (net.role === "host") broadcastSnap(true);
    draw();
    startLobbyLoop();
    if (wipedOut) queueAutoFarmRun();
  }

  function setAutoFarm(enabled) {
    state.autoFarm = enabled;
    autoFarmBtn.setAttribute("aria-pressed", String(enabled));
    if (!enabled && state.autoFarmRestartTimer !== null) {
      clearTimeout(state.autoFarmRestartTimer);
      state.autoFarmRestartTimer = null;
    }
  }

  function queueAutoFarmRun() {
    if (!state.autoFarm) return;
    if (state.autoFarmRestartTimer !== null) clearTimeout(state.autoFarmRestartTimer);
    // Leave a moment for the death and collection sounds before starting again.
    state.autoFarmRestartTimer = setTimeout(() => {
      state.autoFarmRestartTimer = null;
      if (!state.autoFarm || state.running) return;
      if (net.role === "guest") {
        if (!net.migrating && netReady()) {
          closeOverlay();
          netSend({t: "farm-start"});
        }
        // Retry until the host confirms entry; duplicate requests are harmless.
        queueAutoFarmRun();
      } else startRun();
    }, 1000);
  }

  function checkAutoFarmRun(now) {
    if (!state.autoFarm || !state.running || !Number.isFinite(state.runStartedAt) ||
        now - state.runStartedAt < AUTO_FARM_RUN_MS) return false;
    if (net.role === "guest") {
      net.endedRun = net.run;
      netSend({t: "end"});
    }
    // Use the normal collection path so food, diamonds and Bento rewards bank once.
    endRun(false);
    queueAutoFarmRun();
    return true;
  }

  function setTutorialStep(step) {
    if (!TUTORIAL_STEPS.includes(step)) return;
    const completed = save.tutorial.completed === true || (save.tutorial.step === "finish" && step === "done");
    save.tutorial = {step, completed};
    if (completed || TUTORIAL_GIFT_STEPS.includes(step)) window.GameRelics.unlockTutorialGift(save);
    persistSave();
  }

  function tutorialPortalBounds() {
    if (!view || state.mode !== "lobby") return null;
    const rect = canvas.getBoundingClientRect();
    const pixels = [];
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      const point = new view.THREE.Vector3(worldX(PORTAL_SPOT.x) + Math.cos(angle) * PORTAL_RADIUS,
        10, worldZ(PORTAL_SPOT.y) + Math.sin(angle) * PORTAL_RADIUS).project(view.camera);
      if (point.z < -1 || point.z > 1) return null;
      pixels.push({x: rect.left + (point.x + 1) * rect.width / 2, y: rect.top + (1 - point.y) * rect.height / 2});
    }
    const left = Math.min(...pixels.map(p => p.x)), top = Math.min(...pixels.map(p => p.y));
    return {left, top, width: Math.max(...pixels.map(p => p.x)) - left, height: Math.max(...pixels.map(p => p.y)) - top};
  }

  function tutorialFoodBounds() {
    if (!view || !state.player) return null;
    const rect = canvas.getBoundingClientRect();
    const food = state.player;
    const reach = food.drawRadius() * FOOD_MODEL_SCALE * 0.8;
    const height = food.drawRadius() * FOOD_MODEL_SCALE + 40;
    const pixels = [];
    for (const x of [-reach, reach]) for (const z of [-reach, reach]) for (const y of [0, height]) {
      const point = new view.THREE.Vector3(worldX(food.x) + x, y, worldZ(food.y) + z).project(view.camera);
      if (point.z < -1 || point.z > 1) return null;
      pixels.push({x: rect.left + (point.x + 1) * rect.width / 2, y: rect.top + (1 - point.y) * rect.height / 2});
    }
    return {left: Math.min(...pixels.map(p => p.x)) - 12, top: Math.min(...pixels.map(p => p.y)) - 12,
      right: Math.max(...pixels.map(p => p.x)) + 12, bottom: Math.max(...pixels.map(p => p.y)) + 12};
  }

  function closeOverlay() {
    overlay.classList.add("hidden");
  }

  function updateTouchStick(clientX, clientY) {
    const radius = 44;
    const dx = clientX - touchControl.originX;
    const dy = clientY - touchControl.originY;
    const distance = Math.hypot(dx, dy);
    const travel = Math.min(distance, radius);
    const x = distance ? dx / distance : 0;
    const y = distance ? dy / distance : 0;
    // A small dead zone prevents accidental movement while resting a thumb.
    const strength = Math.max(0, (travel - 6) / (radius - 6));
    moveStick.x = x * strength;
    moveStick.y = y * strength;
    touchKnobEl.style.transform = `translate(${x * travel}px, ${y * travel}px)`;
  }

  function finishControlPointer(e) {
    if (e.pointerId === touchControl.moveId) {
      touchControl.moveId = null;
      moveStick.x = moveStick.y = 0;
      touchKnobEl.style.transform = "";
      touchStickEl.classList.remove("active");
      touchStickEl.style.left = touchStickEl.style.top = "";
    }
    if (e.pointerId === touchControl.cameraId) {
      touchControl.cameraId = null;
      canvas.classList.remove("dragging");
    }
    if (canvas.hasPointerCapture?.(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
  }

  function resetTouchControls() {
    if (touchControl.moveId !== null) finishControlPointer({ pointerId: touchControl.moveId });
    if (touchControl.cameraId !== null) finishControlPointer({ pointerId: touchControl.cameraId });
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || lobbyBlocked() || !view) return;
    const rect = canvas.getBoundingClientRect();
    if (e.pointerType === "touch") {
      canvas.parentElement.classList.add("touch-controls");
      if (e.clientX < rect.left + rect.width * 0.5) {
        if (touchControl.moveId !== null) return;
        touchControl.moveId = e.pointerId;
        touchControl.originX = e.clientX;
        touchControl.originY = e.clientY;
        touchStickEl.style.left = `${e.clientX - rect.left}px`;
        touchStickEl.style.top = `${e.clientY - rect.top}px`;
        touchStickEl.classList.add("active");
        updateTouchStick(e.clientX, e.clientY);
      } else {
        if (touchControl.cameraId !== null) return;
        touchControl.cameraId = e.pointerId;
        touchControl.cameraX = e.clientX;
        touchControl.cameraY = e.clientY;
      }
    } else {
      if (touchControl.cameraId !== null) return;
      touchControl.cameraId = e.pointerId;
      touchControl.cameraX = e.clientX;
      touchControl.cameraY = e.clientY;
      canvas.classList.add("dragging");
    }
    canvas.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerId === touchControl.moveId) updateTouchStick(e.clientX, e.clientY);
    if (e.pointerId !== touchControl.cameraId || !view) return;
    view.yaw -= (e.clientX - touchControl.cameraX) * 0.005;
    view.pitch = Math.min(1.28, Math.max(0.22, view.pitch + (e.clientY - touchControl.cameraY) * 0.004));
    touchControl.cameraX = e.clientX;
    touchControl.cameraY = e.clientY;
  });
  canvas.addEventListener("pointerup", finishControlPointer);
  canvas.addEventListener("pointercancel", finishControlPointer);
  canvas.addEventListener("lostpointercapture", finishControlPointer);
  window.addEventListener("resize", resetTouchControls);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { moveKeys.clear(); resetTouchControls(); }
  });
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!view) return;
      e.preventDefault();
      const zoom = Math.exp(e.deltaY * 0.0011);
      view.distance = Math.min(MAX_CAMERA_DISTANCE, Math.max(MIN_CAMERA_DISTANCE, view.distance * zoom));
      if (state.running && state.player) view.zoomFactor = view.distance / cameraDistanceForFood(state.player);
    },
    { passive: false }
  );

  renderPotionStatus();
  setInterval(renderPotionStatus, 1000);

  function netReady() {
    if (net.role === "host") return !!net.peer;
    if (net.role === "guest") return !!(net.hostConn && net.hostConn.open);
    return false;
  }

  function netSend(obj) {
    if (net.role === "host") {
      for (const guest of net.guests.values()) {
        if (guest.conn.open) guest.conn.send(obj);
      }
    } else if (net.role === "guest" && net.hostConn && net.hostConn.open) {
      net.hostConn.send(obj);
    }
  }

  function broadcastSnap(forceSpr) {
    if (net.role !== "host") return;
    const players = [];
    if (state.player) players.push(packActor(state.player, net.id, net.name, localZone(), 0));
    for (const food of net.humans.values()) {
      players.push(packActor(food, food.netId, food.netName, food.zone, food.run));
    }
    const msg = {
      t: "snap",
      players,
      rivals: state.rivals.map((food) => ({
        id: food.id,
        food: food.tier.name,
        x: Math.round(food.x),
        y: Math.round(food.y),
        size: Math.round(food.size),
      relic: food.relicKey || null,
      })),
    };
    // One update goes to the whole room. Sprinkles ride along twice a second while
    // anyone is in the arena, and rarely otherwise so a new host still has them.
    if (!net.guests.size || !net.peer || !net.peer.publish) return;
    const now = performance.now();
    let every = 2000;
    let needSpr = forceSpr;
    for (const [id, guest] of net.guests) {
      if (guest.needSpr) needSpr = true;
      const human = net.humans.get(id);
      if (human && human.zone === "arena") every = 500;
    }
    if (needSpr || now - net.sprAt >= every) {
      net.sprAt = now;
      for (const guest of net.guests.values()) guest.needSpr = false;
      msg.spr = packSprinkles(state.sprinkles);
    }
    net.peer.publish({ from: "host", to: "*", msg });
  }

  // Sprinkles travel as binary (x | type << 12, then y) so thousands of them
  // stay one small message instead of a giant list of numbers.
  function packSprinkles(sprinkles) {
    const words = new Uint16Array(sprinkles.length * 2);
    sprinkles.forEach((sprinkle, i) => {
      const type = Math.max(0, SPRINKLE_TYPES.indexOf(sprinkle.type));
      words[i * 2] = (Math.round(sprinkle.x) & 0xfff) | (type << 12);
      words[i * 2 + 1] = Math.round(sprinkle.y);
    });
    return words.buffer;
  }

  function unpackSprinkles(data) {
    const bytes = data instanceof ArrayBuffer
      ? new Uint8Array(data)
      : new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    const words = new Uint16Array(bytes.slice().buffer, 0, Math.floor(bytes.byteLength / 2));
    const sprinkles = [];
    for (let i = 0; i + 1 < words.length; i += 2) {
      const type = SPRINKLE_TYPES[words[i] >> 12] || SPRINKLE_TYPES[0];
      sprinkles.push({ x: words[i] & 0xfff, y: words[i + 1], type, wobble: (i * 0.17) % 6.2 });
    }
    return sprinkles;
  }

  function packActor(food, id, name, zone, run) {
    return {
      id,
      name: name || "Player",
      zone: zone === "arena" ? "arena" : "lobby",
      run: run || 0,
      p: food.place || 0,
      food: food.tier.name,
      x: Math.round(food.x * 10) / 10,
      y: Math.round(food.y * 10) / 10,
      size: Math.round(food.size),
      relic: food.relicKey || null,
    };
  }

  // Guests only: other players and CPUs glide between host updates.
  function smoothRemotes(dt) {
    for (const food of net.humans.values()) followTarget(food, dt);
    for (const rival of state.rivals) followTarget(rival, dt);
  }

  // Guests only: sprinkles you touch vanish right away. The host still decides
  // growth and points, so this only hides them until its next update agrees.
  function guestEatSprinkles() {
    const food = state.player;
    const reach = sprinklePickupReach(food);
    const now = performance.now();
    for (let i = state.sprinkles.length - 1; i >= 0; i--) {
      const s = state.sprinkles[i];
      if (dist(food, s) >= reach + s.type.radius) continue;
      window.GameSfx?.play(`orb-${s.type.key}`);
      burst(s.x, s.y, s.type.color);
      state.sprinkles.splice(i, 1);
      net.ateSpr.push({ key: `${Math.round(s.x)},${Math.round(s.y)}`, at: now });
    }
  }

  function netPump(dt) {
    if (!netReady()) return;
    if (net.role === "guest") {
      net.inAcc += dt;
      if (net.inAcc < 0.05) return;
      net.inAcc = 0;
      const food = state.player;
      netSend({
        t: "in",
        p: food ? net.place : -1,
        zone: localZone(),
        x: food ? Math.round(food.x * 10) / 10 : 0,
        y: food ? Math.round(food.y * 10) / 10 : 0,
        keys: [...moveKeys],
        stick: { x: moveStick.x, y: moveStick.y },
        autoFarm: state.autoFarm && !state.relicsOpen,
        relic: food?.relicKey || null,
        yaw: view ? view.yaw : 0,
        food: equippedTier().name,
        foods: state.running ? state.foodsEarned : 0,
        growth: 1,
        speed: 1,
      });
      return;
    }
    net.snapAcc += dt;
    if (net.snapAcc >= 0.05) {
      net.snapAcc = 0;
      broadcastSnap(false);
    }
  }

  function ensureNetHuman(person) {
    let food = net.humans.get(person.id);
    const tier = (person.food && tierByName[person.food]) || tierByName.Peanut || FOOD_TIERS[0];
    if (!food) {
      const spot = lobbySpot(net.humans.size + 1);
      food = createFood(tier, spot.x, spot.y, false);
      food.netId = person.id;
      food.netName = limitPlayerName(person.name || "Player");
      food.growthBoost = 1;
      food.speedBoost = 1;
      food.zone = "lobby";
      food.run = 0;
      food.foods = 0;
      markPlaced(food);
      net.humans.set(person.id, food);
    } else {
      food.netName = limitPlayerName(person.name || food.netName || "Player");
    }
    return food;
  }

  function applyRoster(players, cpus) {
    net.roster = players || [];
    if (net.role === "guest" && typeof cpus === "boolean") net.cpus = cpus;
    if (net.role === "host" && net.roster.length <= 1) net.cpus = true;
    renderRoster();
    if (net.role !== "host") return;
    syncCpus();
    const ids = new Set();
    for (const person of net.roster) {
      if (person.id === net.id) continue;
      ids.add(person.id);
      ensureNetHuman(person);
    }
    for (const id of [...net.humans.keys()]) {
      if (!ids.has(id)) {
        net.humans.delete(id);
        net.inputs.delete(id);
      }
    }
    clearRivalsIfArenaEmpty();
  }

  function onGuestInput(msg) {
    const food = net.humans.get(msg.id);
    if (!food) return;
    net.inputs.set(msg.id, msg);
    const x = Number(msg.x);
    const y = Number(msg.y);
    if (msg.p === food.place && msg.zone === food.zone && Number.isFinite(x) && Number.isFinite(y)) {
      food.tx = x;
      food.ty = y;
    }
    if (food.zone !== "arena") {
      food.relicKey = window.GameRelics.parseKey(msg.relic) ? msg.relic : null;
      food.relicEffects = window.GameRelics.effectsForKey(food.relicKey);
    }
    food.growthBoost = 1;
    food.speedBoost = 1;
    food.foods = Math.max(0, Number(msg.foods) || 0);
    food.wantFood = msg.food;
    if (food.zone === "lobby" && msg.food && tierByName[msg.food]) food.tier = tierByName[msg.food];
  }

  function renderRoster() {
    multiPlayersEl.innerHTML = "";
    for (const person of net.roster) {
      const item = document.createElement("li");
      const food = person.food ? ` · ${person.food}` : "";
      item.textContent = `${person.name}${person.host ? " (host)" : ""}${food}`;
      multiPlayersEl.appendChild(item);
    }
    renderCpuToggle();
  }

  function renderCpuToggle() {
    const on = cpusActive();
    const alone = net.roster.length <= 1;
    multiCpusBtn.textContent = `CPUs: ${on ? "On" : "Off"}`;
    multiCpusBtn.setAttribute("aria-pressed", on ? "true" : "false");
    multiCpusBtn.disabled = net.role !== "host" || alone;
    if (alone) multiCpuNoteEl.textContent = "CPUs stay on until someone else joins.";
    else if (net.role === "host") multiCpuNoteEl.textContent = "Only the host can change this.";
    else multiCpuNoteEl.textContent = "The host chooses whether CPUs play.";
  }

  // Host only: drop CPUs when they are switched off. If they come back on
  // and the arena has none, one starting CPU returns.
  function syncCpus() {
    if (net.role !== "host" || !net.worldReady) return;
    if (!cpusActive()) {
      state.rivals = [];
      return;
    }
    if (state.rivals.length === 0) {
      const foods = arenaHumans();
      if (foods.length) spawnBetterRival(foods[0]);
      state.lastSpawnAt = performance.now();
    }
  }

  function setRoomCpus(on) {
    if (net.role !== "host" || net.roster.length <= 1) return;
    net.cpus = on;
    shareRoster();
  }

  function setNetStatus(text) {
    multiStatusEl.textContent = text;
  }

  function showRoom(code) {
    multiSetupEl.classList.add("hidden");
    multiRoomEl.classList.remove("hidden");
    multiRoomCodeEl.textContent = code;
    multiLiveEl.textContent = code;
    multiLiveEl.classList.remove("hidden");
  }

  function showSetup() {
    multiRoomEl.classList.add("hidden");
    multiSetupEl.classList.remove("hidden");
    multiRoomCodeEl.textContent = "";
    multiLiveEl.textContent = "";
    multiLiveEl.classList.add("hidden");
  }

  function openMulti() {
    closeRelics();
    resetTouchControls();
    multiModal.classList.remove("hidden");
    multiModal.setAttribute("aria-hidden", "false");
    if (!net.role) reloadIfOutdated();
  }

  function closeMulti() {
    multiModal.classList.add("hidden");
    multiModal.setAttribute("aria-hidden", "true");
  }

  function playerNetName() {
    const name = arcadeUsername || limitPlayerName((multiNameEl.value || "Player").trim());
    return name || "Player";
  }

  // Closes the connection but keeps the room's game state, for reconnecting.
  function dropLink() {
    const peer = net.peer;
    net.peer = null;
    net.hostConn = null;
    net.guests.clear();
    clearTimeout(net.joinTimer);
    clearTimeout(net.retryTimer);
    if (peer) {
      try { peer.destroy(); } catch (err) { /* already closed */ }
    }
  }

  function clearNet() {
    dropLink();
    stopHeartbeat();
    net.role = null;
    net.id = null;
    net.code = null;
    net.humans.clear();
    net.inputs.clear();
    net.roster = [];
    net.cpus = true;
    net.worldReady = false;
    soloWorldReady = false;
    net.run = 0;
    net.endedRun = 0;
    net.migrating = false;
    net.place = -1;
    net.sprAt = 0;
    net.ateSpr = [];
    if (state.player) state.player.netName = null;
    if (!state.running) {
      state.rivals = [];
      state.sprinkles = [];
      state.particles = [];
    }
    renderRoster();
    showSetup();
    renderLeaderboard();
  }

  function guestBeginRun(run, relicKey = save.relics?.equipped || null) {
    closeRelics();
    closeIndex();
    closeInventory();
    closeShop();
    closeCraft();
    closeMulti();
    pullResultsEl.classList.add("hidden");
    pullResultsEl.innerHTML = "";
    state.running = true;
    state.runRelicKey = relicKey;
    state.runStartedAt = performance.now();
    state.runStartedAtEpoch = Date.now();
    state.mode = "run";
    window.GameMusic?.setMode("run");
    window.GameSfx?.play("start");
    net.run = run;
    net.place = -1;
    restoreCarriedPoints();
    state.foodsEarned = 0;
    state.foodWeather = [];
    state.foodPotionEffects = [];
    state.foodWeatherEvents = [];
    state.particles = [];
    overlay.classList.add("hidden");
    endBtn.disabled = false;
    inventoryBtn.disabled = true;
    shopBtn.disabled = true;
    craftBtn.disabled = true;
    if (view) {
      view.distance = RUN_CAMERA_DISTANCE;
      view.zoomFactor = 1;
    }
    updateHud();
    cancelAnimationFrame(previewId);
    cancelAnimationFrame(state.animId);
    lastTime = performance.now();
    state.animId = requestAnimationFrame(loop);
  }

  function applySnap(msg) {
    if (net.role !== "guest") return;
    const players = msg.players || [];
    const mine = players.find((person) => person.id === net.id);
    if (mine) {
      const inArena = mine.zone === "arena";
      if (inArena && !state.running && mine.run && mine.run !== net.endedRun) guestBeginRun(mine.run, mine.relic || null);
      else if (!inArena && state.running) {
        net.endedRun = net.run;
        endRun(true);
      }
      // Skip stale positions from a run this player already ended.
      const current = state.running ? inArena && mine.run === net.run : !inArena;
      if (current) {
        if (!state.player) spawnLobbyPlayer();
        state.player.tier = tierByName[mine.food] || state.player.tier;
        state.player.netName = net.name;
        state.player.size = Math.max(10, mine.size || 10);
        refreshPlayerRelics();
        // Your own food moves on your screen right away. Only take the host's
        // spot when it placed you somewhere new.
        if (mine.p !== net.place) {
          net.place = mine.p;
          state.player.x = mine.x;
          state.player.y = mine.y;
          state.player.vx = 0;
          state.player.vy = 0;
          net.lastFocus = { x: state.player.x, y: state.player.y };
        }
      }
    }
    const keep = new Set();
    for (const person of players) {
      if (person.id === net.id) continue;
      keep.add(person.id);
      let food = net.humans.get(person.id);
      const tier = tierByName[person.food] || FOOD_TIERS[0];
      if (!food) {
        food = createFood(tier, person.x, person.y, false);
        food.netId = person.id;
        net.humans.set(person.id, food);
      }
      const zone = person.zone === "arena" ? "arena" : "lobby";
      if (food.zone !== zone) {
        food.x = person.x;
        food.y = person.y;
      }
      food.tier = tier;
      food.netName = limitPlayerName(person.name || "Player");
      food.zone = zone;
      food.relicKey = window.GameRelics.parseKey(person.relic) ? person.relic : null;
      food.relicEffects = window.GameRelics.effectsForKey(food.relicKey);
      food.tx = person.x;
      food.ty = person.y;
      food.size = Math.max(10, person.size || 10);
    }
    for (const id of [...net.humans.keys()]) if (!keep.has(id)) net.humans.delete(id);
    if (msg.rivals) {
      const previous = new Map(state.rivals.map((food) => [food.id, food]));
      state.rivals = msg.rivals.map((rival) => {
        const tier = tierByName[rival.food] || FOOD_TIERS[0];
        let food = previous.get(rival.id);
        if (!food || food.tier.name !== tier.name) {
          food = createFood(tier, rival.x, rival.y, true);
          food.id = rival.id;
        }
        food.tx = rival.x;
        food.ty = rival.y;
        food.size = Math.max(1, rival.size || 1);
        return food;
      });
    }
    if (msg.spr) {
      const now = performance.now();
      net.ateSpr = net.ateSpr.filter((eaten) => now - eaten.at < 1500);
      const eaten = new Set(net.ateSpr.map((item) => item.key));
      const sprinkles = unpackSprinkles(msg.spr);
      state.sprinkles = eaten.size
        ? sprinkles.filter((s) => !eaten.has(`${s.x},${s.y}`))
        : sprinkles;
    }
  }

  function onNetMessage(msg) {
    if (msg.t === "err") {
      setNetStatus(msg.msg || "Could not join.");
      clearNet();
      return;
    }
    if (msg.t === "closed") {
      giveUpRoom(msg.msg);
      return;
    }
    if (msg.t === "room") {
      const rejoined = net.migrating;
      net.migrating = false;
      net.role = msg.host ? "host" : "guest";
      net.id = msg.id;
      net.code = msg.code;
      net.place = -1;
      if (state.player) state.player.netName = net.name;
      startHeartbeat();
      applyRoster(msg.players, msg.cpus);
      showRoom(msg.code);
      if (rejoined) {
        if (state.running && msg.run) net.run = msg.run;
        const host = (msg.players || []).find((person) => person.host);
        setNetStatus(`Reconnected. ${host ? host.name : "A friend"} is the host now.`);
        return;
      }
      setNetStatus(msg.host ? "Share this code." : "Joined the room.");
      closeOverlay();
      openMulti();
      return;
    }
    if (msg.t === "roster") {
      applyRoster(msg.players, msg.cpus);
      return;
    }
    if (msg.t === "snap" && net.role === "guest") applySnap(msg);
    if (msg.t === "ev" && net.role === "guest" && msg.id === net.id && state.running) {
      if (msg.kind === "eat") {
        addEatPoints(msg.preySize);
      }
      if (msg.kind === "pts") addPoints(Number(msg.pts) || 0);
      if (msg.kind === "dead") {
        net.endedRun = net.run;
        endRun(true);
      }
    }
  }

  function giveUpRoom(text) {
    const message = text || "The room closed. You are back in single player.";
    const running = state.running;
    clearNet();
    if (running) endRun(false);
    overlayTitle.textContent = "Multiplayer";
    overlayMsg.textContent = message;
    startBtn.textContent = "Enter Lobby";
    overlay.classList.remove("hidden");
    setNetStatus(message);
  }

  // When the host leaves, the first friend in the list takes over the same code
  // with the arena they last saw, and everyone else reconnects to them.
  function onHostLost() {
    if (net.role !== "guest" || net.migrating) return;
    const guests = net.roster.filter((person) => !person.host);
    const place = Math.max(0, guests.findIndex((person) => person.id === net.id));
    const now = Date.now();
    net.migrating = true;
    net.rejoinUntil = now + REJOIN_WINDOW_MS;
    net.claimAt = now + place * 4000;
    net.lastTry = "";
    net.place = -1;
    dropLink();
    net.humans.clear();
    setNetStatus("The host left. Reconnecting…");
    net.retryTimer = setTimeout(() => reconnectStep(net.code), place ? 1200 : 300);
  }

  function reconnectStep(code) {
    if (!net.migrating) return;
    if (Date.now() > net.rejoinUntil) {
      giveUpRoom();
      return;
    }
    const claim = Date.now() >= net.claimAt && net.lastTry !== "claim";
    net.lastTry = claim ? "claim" : "join";
    if (claim) claimRoom(code);
    else joinRoom(code, net.name, resumeInfo());
  }

  function retryReconnect(code) {
    dropLink();
    net.retryTimer = setTimeout(() => reconnectStep(code), 1000);
  }

  function resumeInfo() {
    const food = state.player;
    return {
      zone: state.running ? "arena" : "lobby",
      x: food ? food.x : LOBBY_SPAWN.x,
      y: food ? food.y : LOBBY_SPAWN.y,
      size: food ? food.size : 10,
    };
  }

  // Rooms go through a public message relay so two devices can play together
  // when a direct connection between them never opens.
  function relayFrame(type, body) {
    const length = [];
    let n = body.length;
    do {
      let byte = n % 128;
      n = Math.floor(n / 128);
      if (n > 0) byte |= 128;
      length.push(byte);
    } while (n > 0);
    const out = new Uint8Array(1 + length.length + body.length);
    out[0] = type;
    out.set(length, 1);
    out.set(body, 1 + length.length);
    return out;
  }

  function relayConnect(clientId) {
    const id = new TextEncoder().encode(clientId);
    const body = new Uint8Array(12 + id.length);
    body.set([0, 4, 77, 81, 84, 84, 4, 2, 0, 60], 0);
    body[10] = id.length >> 8;
    body[11] = id.length & 255;
    body.set(id, 12);
    return relayFrame(0x10, body);
  }

  function relaySubscribe(topic) {
    const name = new TextEncoder().encode(topic);
    const body = new Uint8Array(5 + name.length);
    body[0] = 0;
    body[1] = 1;
    body[2] = name.length >> 8;
    body[3] = name.length & 255;
    body.set(name, 4);
    return relayFrame(0x82, body);
  }

  function relayPublish(topic, text) {
    const name = new TextEncoder().encode(topic);
    const payload = new TextEncoder().encode(text);
    const body = new Uint8Array(2 + name.length + payload.length);
    body[0] = name.length >> 8;
    body[1] = name.length & 255;
    body.set(name, 2);
    body.set(payload, 2 + name.length);
    return relayFrame(0x30, body);
  }

  function relayTake(state) {
    if (state.buf.length < 2) return null;
    let multiplier = 1;
    let value = 0;
    let bytes = 1;
    let encoded = 0;
    do {
      if (bytes > 4) {
        state.buf = new Uint8Array(0);
        return null;
      }
      if (bytes >= state.buf.length) return null;
      encoded = state.buf[bytes];
      value += (encoded & 127) * multiplier;
      multiplier *= 128;
      bytes += 1;
    } while ((encoded & 128) !== 0);
    const total = bytes + value;
    if (state.buf.length < total) return null;
    const packet = state.buf.slice(0, total);
    state.buf = state.buf.slice(total);
    return { type: packet[0] >> 4, body: packet.slice(bytes) };
  }

  function encodeRelay(obj) {
    return JSON.stringify(obj, (key, value) => {
      if (!(value instanceof ArrayBuffer)) return value;
      const bytes = new Uint8Array(value);
      let bin = "";
      for (let i = 0; i < bytes.length; i += 8192) {
        bin += String.fromCharCode.apply(null, bytes.subarray(i, Math.min(i + 8192, bytes.length)));
      }
      return { __buf: btoa(bin) };
    });
  }

  function decodeRelay(text) {
    return JSON.parse(text, (key, value) => {
      if (!value || typeof value !== "object" || typeof value.__buf !== "string") return value;
      if (Object.keys(value).length !== 1) return value;
      const bin = atob(value.__buf);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return bytes.buffer;
    });
  }

  function decodePublish(body) {
    try {
      if (body.length < 2) return null;
      const len = (body[0] << 8) | body[1];
      const start = 2 + len;
      if (start > body.length) return null;
      const env = decodeRelay(new TextDecoder().decode(body.subarray(start)));
      return env && typeof env === "object" ? env : null;
    } catch (err) {
      return null;
    }
  }

  function makeLink(peerId, send, open = true) {
    const handlers = { data: [], close: [], open: [], error: [] };
    let closed = false;
    const conn = {
      peer: peerId,
      open,
      lastHeard: performance.now(),
      armed: false,
      on(ev, fn) { handlers[ev].push(fn); },
      send(obj) { if (!closed) send(obj); },
      close() {
        if (closed) return;
        closed = true;
        conn.open = false;
        handlers.close.forEach((fn) => fn());
      },
      deliver(msg) {
        if (closed) return;
        conn.lastHeard = performance.now();
        handlers.data.forEach((fn) => fn(msg));
      },
    };
    return conn;
  }

  function openRelay(code, role, onMessage) {
    const room = String(code || "").replace(/[^A-Z0-9]/g, "").slice(0, 4);
    const topicIn = `eaf1/${room}/${role === "host" ? "up" : "down"}`;
    const topicOut = `eaf1/${room}/${role === "host" ? "down" : "up"}`;
    const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
    const newClientId = () => {
      let id = "eaf";
      for (let i = 0; i < 8; i++) id += alphabet[Math.floor(Math.random() * alphabet.length)];
      return id;
    };
    let ws = null;
    let reconnects = 0;
    let settled = false;
    const state = { buf: new Uint8Array(0) };
    let resolveReady;
    let rejectReady;
    const ready = new Promise((resolve, reject) => {
      resolveReady = resolve;
      rejectReady = reject;
    });
    const relay = {
      destroyed: false,
      live: false,
      links: null,
      guestConn: null,
      guestId: "",
      onLost: null,
      ready,
      publish(envelope) {
        if (relay.destroyed || !ws || ws.readyState !== 1) return;
        ws.send(relayPublish(topicOut, encodeRelay(envelope)));
      },
      destroy() {
        if (relay.destroyed) return;
        const wasLive = relay.live;
        relay.destroyed = true;
        clearInterval(ping);
        clearInterval(watch);
        if (wasLive && ws && ws.readyState === 1) {
          try {
            const leave = role === "host"
              ? { from: "host", to: "*", msg: { t: "hostleft" } }
              : { from: relay.guestId, msg: { t: "bye" } };
            if (role === "host" || relay.guestId) ws.send(relayPublish(topicOut, encodeRelay(leave)));
          } catch (err) { /* socket already closing */ }
        }
        if (ws) {
          try { ws.close(); } catch (err) { /* already closed */ }
        }
        if (!settled) {
          settled = true;
          rejectReady(new Error("closed"));
        }
      },
    };

    const fail = (err) => {
      if (settled || relay.live) return;
      settled = true;
      relay.destroyed = true;
      clearInterval(ping);
      clearInterval(watch);
      if (ws) {
        try { ws.close(); } catch (closeErr) { /* already closed */ }
      }
      rejectReady(err);
    };

    const connect = () => {
      if (relay.destroyed) return;
      state.buf = new Uint8Array(0);
      const socket = new WebSocket(RELAY_URL);
      ws = socket;
      socket.binaryType = "arraybuffer";
      const giveUp = setTimeout(() => {
        if (socket === ws && socket.readyState !== 1) {
          try { socket.close(); } catch (err) { /* already closed */ }
        }
      }, 8000);
      socket.onopen = () => {
        clearTimeout(giveUp);
        reconnects = 0;
        socket.send(relayConnect(newClientId()));
      };
      socket.onerror = () => {};
      socket.onclose = () => {
        clearTimeout(giveUp);
        if (relay.destroyed || socket !== ws) return;
        if (!relay.live) {
          fail(new Error("relay"));
          return;
        }
        reconnects += 1;
        if (reconnects > 4) {
          relay.destroyed = true;
          clearInterval(ping);
          clearInterval(watch);
          if (relay.onLost) relay.onLost();
          return;
        }
        setTimeout(connect, 400);
      };
      socket.onmessage = (ev) => {
        if (socket !== ws || relay.destroyed) return;
        const chunk = new Uint8Array(ev.data);
        const next = new Uint8Array(state.buf.length + chunk.length);
        next.set(state.buf, 0);
        next.set(chunk, state.buf.length);
        state.buf = next;
        for (;;) {
          const packet = relayTake(state);
          if (!packet) break;
          if (packet.type === 2) {
            if (packet.body[1] !== 0) {
              fail(new Error("connack"));
              return;
            }
            socket.send(relaySubscribe(topicIn));
          } else if (packet.type === 9) {
            const now = performance.now();
            if (relay.links) {
              for (const conn of relay.links.values()) conn.lastHeard = now;
            }
            if (relay.guestConn) relay.guestConn.lastHeard = now;
            if (!relay.live) {
              relay.live = true;
              settled = true;
              resolveReady(relay);
            }
          } else if (packet.type === 3) {
            const env = decodePublish(packet.body);
            if (env) onMessage(env);
          }
        }
      };
    };

    const ping = setInterval(() => {
      if (ws && ws.readyState === 1) ws.send(new Uint8Array([0xc0, 0x00]));
    }, 20000);
    const watch = setInterval(() => {
      if (relay.destroyed || !ws || ws.readyState !== 1) return;
      const now = performance.now();
      if (relay.links) {
        for (const conn of [...relay.links.values()]) {
          if (conn.open && now - conn.lastHeard > 10000) conn.close();
        }
      }
      const guest = relay.guestConn;
      if (guest && guest.open && guest.armed && now - guest.lastHeard > 10000) guest.close();
    }, 2000);
    setTimeout(() => fail(new Error("timeout")), 12000);
    connect();
    return relay;
  }

  function beginHost(code) {
    const links = new Map();
    const relay = openRelay(code, "host", (env) => {
      if (!env || !env.from || env.from === "host" || !env.msg) return;
      if (env.msg.t === "bye") {
        const existing = links.get(env.from);
        if (existing) existing.close();
        links.delete(env.from);
        return;
      }
      let conn = links.get(env.from);
      if (!conn || !conn.open) {
        conn = makeLink(env.from, (obj) => {
          relay.publish({ from: "host", to: env.from, msg: obj });
        });
        links.set(env.from, conn);
        conn.on("close", () => {
          if (links.get(env.from) === conn) links.delete(env.from);
        });
        hostAccept(conn);
      }
      conn.deliver(env.msg);
    });
    relay.links = links;
    return relay;
  }

  function claimRoom(code) {
    const relay = beginHost(code);
    net.peer = relay;
    relay.onLost = () => {
      if (net.peer !== relay || net.role !== "host") return;
      giveUpRoom("Lost the connection. Join the code again if a friend is still hosting.");
    };
    relay.ready.then(() => {
      if (net.peer !== relay || !net.migrating) return;
      promoteToHost(code);
    }).catch(() => {
      if (net.peer !== relay || !net.migrating) return;
      retryReconnect(code);
    });
  }

  function promoteToHost(code) {
    net.migrating = false;
    net.role = "host";
    net.id = "host";
    net.code = code;
    net.hostConn = null;
    net.humans.clear();
    net.inputs.clear();
    net.worldReady = true;
    for (const rival of state.rivals) {
      rival.vx = 0;
      rival.vy = 0;
    }
    if (!state.sprinkles.length) seedSprinkles();
    state.lastSpawnAt = performance.now();
    if (state.player) state.player.netName = net.name;
    shareRoster();
    showRoom(code);
    setNetStatus("The host left, so you are the host now. The code is the same.");
  }

  function newRoomCode() {
    let code = "";
    for (let i = 0; i < 4; i++) {
      code += ROOM_CODE_ALPHABET[Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)];
    }
    return code;
  }

  function cleanRoomCode(value) {
    return String(value || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
  }

  function startNet() {
    if (net.role) {
      setNetStatus("Leave the current room first.");
      return false;
    }
    if (net.peer) return false;
    if (typeof WebSocket !== "function") {
      setNetStatus("This browser does not support multiplayer.");
      return false;
    }
    return true;
  }

  function hostRoster() {
    const players = [{ id: net.id, name: net.name, food: equippedTier().name, host: true }];
    for (const [id, guest] of net.guests) {
      players.push({ id, name: guest.name, food: guest.food, host: false });
    }
    return players;
  }

  function shareRoster() {
    if (net.role !== "host") return;
    const players = hostRoster();
    applyRoster(players);
    netSend({ t: "roster", players, cpus: cpusActive() });
  }

  async function latestVersion() {
    try {
      const res = await fetch(`index.html?check=${Date.now()}`, { cache: "no-store" });
      const match = (await res.text()).match(/data-game-version="(\d+)"|game\.js\?v=(\d+)/);
      return match ? Number(match[1] || match[2]) : 0;
    } catch (err) {
      return 0;
    }
  }

  function reloadForUpdate(version, pending) {
    if (sessionStorage.getItem(UPDATE_TRIED_KEY) === String(version)) return false;
    sessionStorage.setItem(UPDATE_TRIED_KEY, String(version));
    if (pending) sessionStorage.setItem(PENDING_NET_KEY, JSON.stringify(pending));
    setNetStatus("Updating the game…");
    location.reload();
    return true;
  }

  async function reloadIfOutdated(pending) {
    if (!GAME_VERSION || state.running || net.role) return false;
    const latest = await latestVersion();
    if (!latest || latest <= GAME_VERSION) return false;
    return reloadForUpdate(latest, pending);
  }

  function resumePendingNet() {
    const raw = sessionStorage.getItem(PENDING_NET_KEY);
    if (!raw) return;
    sessionStorage.removeItem(PENDING_NET_KEY);
    let pending = null;
    try {
      pending = JSON.parse(raw);
    } catch (err) {
      return;
    }
    if (!pending || !pending.action) return;
    multiNameEl.value = arcadeUsername || pending.name || "";
    multiCodeEl.value = pending.code || "";
    openMulti();
    if (pending.action === "create") createRoom(playerNetName());
    else if (pending.action === "join" && pending.code) joinRoom(pending.code, playerNetName());
  }

  function hostAccept(conn) {
    let joined = false;
    conn.on("data", (msg) => {
      if (net.role !== "host" || !msg || typeof msg !== "object") return;
      if (!joined) {
        if (msg.t !== "join") return;
        const guestVersion = Number(msg.v) || 0;
        if (guestVersion !== GAME_VERSION) {
          const guestOld = guestVersion < GAME_VERSION;
          conn.send({
            t: "err",
            update: guestOld,
            v: GAME_VERSION,
            msg: guestOld
              ? "This page is out of date. Refresh and join again."
              : "The host's page is out of date. Ask them to refresh and make a new room.",
          });
          if (!guestOld) setNetStatus("A friend has a newer version. Refresh this page and make a new room.");
          setTimeout(() => conn.close(), 500);
          return;
        }
        if (net.guests.size + 1 >= MAX_ROOM_PLAYERS) {
          conn.send({ t: "err", msg: "That room is full (8 players)." });
          setTimeout(() => conn.close(), 500);
          return;
        }
        joined = true;
        const person = {
          id: conn.peer,
          name: limitPlayerName(String(msg.name || "Player").trim()) || "Player",
          food: String(msg.food || "").slice(0, 80),
        };
        net.guests.set(conn.peer, { conn, name: person.name, food: person.food, needSpr: true });
        const food = ensureNetHuman(person);
        if (msg.resume) placeResumed(food, msg.resume);
        conn.send({
          t: "room",
          code: net.code,
          id: conn.peer,
          host: false,
          players: hostRoster(),
          cpus: net.cpus,
          run: food.run,
        });
        shareRoster();
        return;
      }
      const guest = net.guests.get(conn.peer);
      if (!guest) return;
      if (msg.t === "in") {
        msg.id = conn.peer;
        const food = String(msg.food || "").slice(0, 80);
        if (food && food !== guest.food) {
          guest.food = food;
          shareRoster();
        }
        onGuestInput(msg);
      } else if (msg.t === "end") {
        const food = net.humans.get(conn.peer);
        if (food && food.zone === "arena") sendToLobby(food);
      } else if (msg.t === "farm-start") {
        const food = net.humans.get(conn.peer);
        if (food && food.zone === "lobby") {
          enterArena(food);
          broadcastSnap(true);
        }
      }
    });
    conn.on("close", () => {
      const guest = net.guests.get(conn.peer);
      if (!guest || guest.conn !== conn) return;
      net.guests.delete(conn.peer);
      shareRoster();
    });
    conn.on("error", () => {});
  }

  // A friend reconnecting after a host change keeps their spot, and their run if they had one.
  function placeResumed(food, resume) {
    const x = Number(resume.x);
    const y = Number(resume.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    food.x = x;
    food.y = y;
    food.vx = 0;
    food.vy = 0;
    if (resume.zone === "arena") {
      ensureWorld();
      food.zone = "arena";
      food.run = nextRunId();
      food.eaten = false;
      food.size = Math.max(10, Number(resume.size) || 10);
      clampToArena(food);
    } else {
      clampToLobby(food);
    }
    markPlaced(food);
  }

  function createRoom(name, attempt = 0) {
    if (!startNet()) return;
    const code = newRoomCode();
    net.name = name;
    setNetStatus("Creating room…");
    const relay = beginHost(code);
    net.peer = relay;
    relay.onLost = () => {
      if (net.peer !== relay || net.role !== "host") return;
      giveUpRoom("Lost the connection. Create a room again.");
    };
    relay.ready.then(() => {
      if (net.peer !== relay) return;
      net.name = name;
      net.id = "host";
      net.code = code;
      net.role = "host";
      ensureWorld();
      onNetMessage({ t: "room", host: true, code, id: "host", players: hostRoster() });
      setNetStatus("Share this code. Friends can join from any computer.");
    }).catch(() => {
      if (net.peer !== relay) return;
      if (attempt < 2) {
        clearNet();
        createRoom(name, attempt + 1);
        return;
      }
      onNetMessage({ t: "err", msg: "Could not reach the multiplayer service. Check your internet and try again." });
    });
  }

  // `resume` is set when reconnecting after a host change; failures then retry quietly.
  function joinRoom(code, name, resume = null) {
    if (!resume && !startNet()) return;
    net.name = name;
    if (!resume) setNetStatus("Connecting…");
    const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
    let myId = "g";
    for (let i = 0; i < 8; i++) myId += alphabet[Math.floor(Math.random() * alphabet.length)];
    let relay = null;
    let joined = false;
    let rejected = false;
    let done = false;
    let joinPulse = 0;
    const conn = makeLink(myId, (obj) => {
      if (relay) relay.publish({ from: myId, to: "host", msg: obj });
    }, false);
    const stopJoin = () => {
      clearInterval(joinPulse);
      clearTimeout(net.joinTimer);
    };
    const fail = (text) => {
      if (done || joined || !relay || net.peer !== relay) return;
      done = true;
      stopJoin();
      if (resume) retryReconnect(code);
      else onNetMessage({ t: "err", msg: text });
    };
    relay = openRelay(code, "guest", (env) => {
      if (!env || !env.msg) return;
      if (env.to && env.to !== myId && env.to !== "*") return;
      if (env.from === myId) return;
      if (env.msg.t === "hostleft") {
        conn.close();
        return;
      }
      conn.deliver(env.msg);
    });
    relay.guestConn = conn;
    relay.guestId = myId;
    net.peer = relay;
    net.hostConn = conn;
    relay.onLost = () => {
      if (net.hostConn === conn) conn.close();
    };
    conn.on("data", (msg) => {
      if (net.hostConn !== conn || !msg || typeof msg !== "object") return;
      if (msg.t === "room") {
        joined = true;
        conn.armed = true;
        stopJoin();
      }
      if (msg.t === "err") {
        rejected = true;
        done = true;
        stopJoin();
      }
      if (msg.t === "err" && msg.update && !net.role) {
        clearNet();
        if (reloadForUpdate(Number(msg.v) || "host", { action: "join", code, name })) return;
      }
      onNetMessage(msg);
    });
    conn.on("close", () => {
      if (net.hostConn !== conn) return;
      if (joined) {
        if (done) return;
        done = true;
        stopJoin();
        onHostLost();
        return;
      }
      if (rejected || done) return;
      fail("Could not reach that room. Check the code and try again.");
    });
    const sendJoin = () => {
      if (done || joined || rejected || net.hostConn !== conn) return;
      conn.send({ t: "join", v: GAME_VERSION, name, food: equippedTier().name, resume });
    };
    relay.ready.then(() => {
      if (done || net.peer !== relay) return;
      conn.lastHeard = performance.now();
      sendJoin();
      conn.open = true;
      joinPulse = setInterval(sendJoin, 1500);
      net.joinTimer = setTimeout(() => fail("No room with that code."), 8000);
    }).catch(() => {
      fail("Could not reach the multiplayer service. Check your internet and try again.");
    });
  }

  window.addEventListener("pagehide", () => {
    if (net.peer) {
      try { net.peer.destroy(); } catch (err) { /* already closed */ }
    }
  });

  startBtn.addEventListener("click", closeOverlay);
  endBtn.addEventListener("click", () => {
    if (net.role === "guest") {
      net.endedRun = net.run;
      netSend({ t: "end" });
    }
    endRun(false);
  });
  autoFarmBtn.addEventListener("click", () => {
    setAutoFarm(!state.autoFarm);
  });
  indexBtn.addEventListener("click", openIndex);
  renderIndexButton();
  indexCloseBtn.addEventListener("click", closeIndex);
  indexModal.addEventListener("click", (e) => {
    if (e.target === indexModal) closeIndex();
  });
  indexModal.addEventListener("wheel", (e) => e.stopPropagation(), { passive: true });
  indexModal.addEventListener("keydown", (e) => {
    if (e.key === "Tab") {
      e.preventDefault();
      indexCloseBtn.focus();
    }
  });
  inventoryBtn.addEventListener("click", openInventory);
  multiBtn.addEventListener("click", openMulti);
  multiCloseBtn.addEventListener("click", closeMulti);
  multiCreateBtn.addEventListener("click", async () => {
    const name = playerNetName();
    if (await reloadIfOutdated({ action: "create", name })) return;
    createRoom(name);
  });
  multiJoinBtn.addEventListener("click", async () => {
    const code = cleanRoomCode(multiCodeEl.value);
    if (code.length < 4) {
      setNetStatus("Enter the 4-character code.");
      return;
    }
    const name = playerNetName();
    if (await reloadIfOutdated({ action: "join", code, name })) return;
    joinRoom(code, name);
  });
  multiCpusBtn.addEventListener("click", () => setRoomCpus(!net.cpus));
  multiLeaveBtn.addEventListener("click", () => {
    const running = state.running;
    clearNet();
    if (running) endRun(false);
    setNetStatus("Left the room. You are back in single player.");
  });
  multiCodeEl.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Enter") multiJoinBtn.click();
  });
  multiNameEl.addEventListener("keydown", (e) => e.stopPropagation());
  overlayInventoryBtn.addEventListener("click", openInventory);
  shopBtn.addEventListener("click", openShop);
  overlayShopBtn.addEventListener("click", openShop);
  shopCloseBtn.addEventListener("click", closeShop);
  for (const name of ["bento", "potions"]) document.getElementById(`shop-tab-${name}`).addEventListener("click", () => selectShopTab(name, true));
  document.getElementById("shop-tabs").addEventListener("keydown", e => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation();
    const tab = e.key === "Home" ? "bento" : e.key === "End" ? "potions" : shopActiveTab === "bento" ? "potions" : "bento";
    selectShopTab(tab, true);
    document.getElementById(`shop-tab-${tab}`).focus({preventScroll: true});
  });
  shopModal.addEventListener("click", (e) => {
    if (e.target === shopModal) closeShop();
  });
  craftBtn.addEventListener("click", openCraft);
  overlayCraftBtn.addEventListener("click", openCraft);
  craftCloseBtn.addEventListener("click", closeCraft);
  craftModal.addEventListener("click", (e) => {
    if (e.target === craftModal) closeCraft();
  });
  craftListEl.addEventListener(
    "wheel",
    (e) => {
      e.stopPropagation();
    },
    { passive: true }
  );
  invCloseBtn.addEventListener("click", closeInventory);
  inventoryModal.addEventListener("click", (e) => {
    if (e.target === inventoryModal) closeInventory();
  });
  inventoryModal.addEventListener(
    "wheel",
    (e) => {
      if (!inventoryModal.classList.contains("hidden")) e.stopPropagation();
    },
    { passive: true }
  );
  inventoryScrollEl.addEventListener(
    "wheel",
    (e) => {
      e.stopPropagation();
    },
    { passive: true }
  );
  relicModal.addEventListener("keydown", e => {
    if (e.key !== "Tab") return;
    const controls = [...relicModal.querySelectorAll("button:not([disabled]):not([hidden]), select:not([disabled])")].filter(control => control.getClientRects().length);
    const first = controls[0], last = controls[controls.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
  });
  relicBtn.addEventListener("click", openRelics);
  relicCloseBtn.addEventListener("click", closeRelics);
  relicModal.addEventListener("click", e => { if (e.target === relicModal) closeRelics(); });
  relicModal.addEventListener("wheel", e => e.stopPropagation(), {passive: true});
  relicTierEl.addEventListener("change", renderRelics);
  document.getElementById("relic-open-packs").addEventListener("click", () => selectRelicTab("packs", true));
  for (const name of ["collection", "packs"]) document.getElementById(`relic-tab-${name}`).addEventListener("click", () => selectRelicTab(name, true));
  document.getElementById("relic-tabs").addEventListener("keydown", e => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation();
    const tab = e.key === "Home" ? "collection" : e.key === "End" ? "packs" : relicActiveTab === "collection" ? "packs" : "collection";
    selectRelicTab(tab, true);
    document.getElementById(`relic-tab-${tab}`).focus({preventScroll: true});
  });
  document.getElementById("relic-unequip").addEventListener("click", () => {
    if (window.GameRelics.equip(save, null, state.running)) finishRelicAction("Relic unequipped.");
  });
  relicListEl.addEventListener("click", e => {
    const combine = e.target.closest("[data-relic-combine]");
    if (combine && !combine.disabled) {
      const result = window.GameRelics.combine(save, combine.dataset.relicCombine, state.running);
      if (result) finishRelicAction(`Combined 5 copies into ${window.GameRelics.getRelic(result).name}.${save.relics.equipped === result ? " The upgrade is equipped." : ""}`);
      return;
    }
    const button = e.target.closest("[data-relic-equip]");
    if (button && !button.disabled && window.GameRelics.equip(save, button.dataset.relicEquip, state.running)) finishRelicAction(`${window.GameRelics.getRelic(button.dataset.relicEquip).name} equipped.`);
  });
  const onRelicPackAction = e => {
    const buy = e.target.closest("[data-relic-buy]");
    if (buy && !buy.disabled) purchaseRelicPack(buy.dataset.relicBuy, false, Number(buy.dataset.relicQuantity || 1));
    const gift = e.target.closest("[data-relic-gift]");
    if (gift && !gift.disabled) purchaseRelicPack("common", true);
  };
  relicModal.addEventListener("click", onRelicPackAction);
  const MOVE_KEYS = new Set(["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"]);
  const settingsDialog = document.getElementById("settings-dialog");
  const saveCodeEl = document.getElementById("save-code");
  const saveStatusEl = document.getElementById("save-status");
  const saveFileEl = document.getElementById("save-file");
  document.getElementById("settings-btn").addEventListener("click", () => {
    moveKeys.clear();
    resetTouchControls();
    saveStatusEl.textContent = "";
    settingsDialog.showModal();
  });
  document.getElementById("save-copy").addEventListener("click", async () => {
    const code = makeSaveCode();
    saveCodeEl.value = code;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(code);
      saveStatusEl.textContent = "Save copied.";
    } catch {
      saveCodeEl.focus();
      saveCodeEl.select();
      saveStatusEl.textContent = "Save code selected. Copy it to keep a backup.";
    }
  });
  document.getElementById("save-download").addEventListener("click", () => {
    const data = new Blob([makeSaveCode()], {type: "text/plain;charset=utf-8"});
    const url = URL.createObjectURL(data);
    const link = document.createElement("a");
    link.href = url;
    link.download = "eat-a-food-save.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  document.getElementById("save-open-file").addEventListener("click", () => saveFileEl.click());
  saveFileEl.addEventListener("change", async () => {
    const file = saveFileEl.files[0];
    if (!file) return;
    try {
      if (file.size > MAX_SAVE_BACKUP_SIZE) throw new Error("File too large");
      const code = await file.text();
      if (saveFileEl.files[0] !== file) return;
      saveCodeEl.value = code;
      saveStatusEl.textContent = "Save file loaded. Select Restore Save to apply it.";
    } catch {
      saveStatusEl.textContent = "Couldn't read that save file.";
    } finally {
      if (saveFileEl.files[0] === file) saveFileEl.value = "";
    }
  });
  document.getElementById("save-restore").addEventListener("click", () => {
    const restored = readSaveCode(saveCodeEl.value);
    if (!restored) {
      saveStatusEl.textContent = "Invalid or altered save code. Paste an encrypted Eat a Food save.";
      return;
    }
    if (!window.confirm("Replace the progress in this tab with this backup? Other tabs and devices keep their progress.")) return;
    try {
      if (!writeSave(restored)) return;
    } catch {
      saveStatusEl.textContent = "Couldn't save this backup. Your current save is still in place.";
      return;
    }
    saveReloading = true;
    window.location.reload();
  });

  window.addEventListener("keydown", (e) => {
    if (saveReloading || settingsDialog.open) return;
    if (e.key === "Escape") {
        closeRelics();
      closeShop();
      closeCraft();
      closeIndex();
      closeInventory();
      closeMulti();
      return;
    }
    if (!indexModal.classList.contains("hidden") || state.relicsOpen || window.GameDailyRewards?.isOpen()) return;
    const name = e.key.toLowerCase();
    if (!MOVE_KEYS.has(name)) return;
    const typing = e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT");
    if (typing) return;
    moveKeys.add(name);
    e.preventDefault();
  });
  window.addEventListener("keyup", (e) => {
    moveKeys.delete(e.key.toLowerCase());
  });
  window.addEventListener("blur", () => { moveKeys.clear(); resetTouchControls(); });

  window.GameRelicShop?.setReceiver(receipt => {
    if (saveReloading) throw Error("Your account progress is updating. Reopen the shop after it finishes.");
    const packs = window.GameRelics.applyPurchaseReceipt(save, receipt);
    if (packs) finishRelicAction(`${receipt.quantity === 1 ? "Pack purchased" : "3 packs purchased"}: ${packs.flat().length} permanent relics added to your collection.`);
    else persistSave();
    return packs;
  }, (id,quantity) => {
    const pack = window.GameRelics.packs.find(row => row.id === id);
    return !!pack && !state.running && save.diamonds >= pack.price * quantity;
  });
  window.GameRelicShop?.subscribe(() => {
    if (!state.relicsOpen) return;
    renderRelicPacks();
    const error = window.GameRelicShop.snapshot().error;
    if (error) relicStatusEl.textContent = error;
  });

  window.GameWeather?.setPersonalWeather?.(() => ["shadow","rainbow","gold"].find(type=>boostStacks(type)) || null);
  window.GameDailyBridge = {
    snapshot: () => ({active: !!view && state.running && !lobbyBlocked() && !settingsDialog.open,
      running: state.running, queuedBentos: save.dailyRewards.bentos,
      packs: save.dailyRewards.packs.reduce((total, group) => total + group.results.length, 0)}),
    clearControls: () => { moveKeys.clear(); resetTouchControls(); },
    receive: (receipt, account) => {
      if (saveReloading) throw Error("Your account progress is updating. Reopen Daily Rewards when it finishes.");
      const next = JSON.parse(JSON.stringify(save));
      const added = window.GameDailyModel.applyReceipt(next, receipt, account, window.GameRelics);
      if (!writeSave(next)) throw Error("Your reward could not be saved. Try again.");
      Object.assign(save, next);
      renderDiamonds(); renderPotionStatus();
      if (!shopModal.classList.contains("hidden")) renderShop();
      if (added) window.GameSfx?.play("collect");
      return added;
    },
    openPacks: () => {
      if (state.running || window.GameRelicOpening?.isOpen()) return false;
      const next = JSON.parse(JSON.stringify(save));
      const group = window.GameDailyModel.openPacks(next, window.GameRelics);
      if (!group) return false;
      if (!writeSave(next)) throw Error("Your free packs could not be saved. Try again.");
      Object.assign(save, next); refreshPlayerRelics();
      if (state.relicsOpen) renderRelics();
      const counts = group.results.map(keys => keys.map(key => save.relics.items[key]));
      if (group.results.length === 1) window.GameRelicOpening?.show(group.results[0], group.pack, counts[0]);
      else window.GameRelicOpening?.showBatch(group.results, group.pack, counts);
      return true;
    },
  };
  window.GameGiveaway = { claim: claimRainbowPepper, claimAccountGift };
  window.GameTutorialApi = {
    snapshot: () => ({step: save.tutorial.step, running: state.running, foods: state.foodsEarned,
      equipped: save.equipped, best: pickBestOwned(t => t.multiplier * t.growth * t.speed)?.name,
      equipRevision: tutorialEquipRevision, ready: !!view, shopTab: shopActiveTab, relicTab: relicActiveTab,
      relicGiftClaimed: save.relics.tutorialGiftClaimed, relicOpening: !!window.GameRelicOpening?.isOpen()}),
    setStep: setTutorialStep,
    prepare: () => { closeOverlay(); },
    portalBounds: tutorialPortalBounds,
    foodBounds: tutorialFoodBounds,
    closeMultiplayer: closeMulti,
  };
  enterLobby();
  recoverInterruptedRun();
  updateHud();
  resumePendingNet();
  initView().catch((err) => {
    console.error("3D view failed:", err);
    const msg = document.getElementById("overlay-msg");
    if (msg) msg.textContent = `3D view failed to load: ${err && err.message ? err.message : err}`;
  });
  } catch (err) {
    console.error("Eat a Food failed to start:", err);
    const msg = document.getElementById("overlay-msg");
    if (msg) msg.textContent = `Game failed to load: ${err && err.message ? err.message : err}`;
  }
  }

  window.GameReady = Promise.resolve(openGame());
})();
