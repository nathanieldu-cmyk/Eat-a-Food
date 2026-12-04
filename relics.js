(() => {
  // All relic names, pack prices/odds, family chances and percentage stats live here.
  // Standard stat sequences: Common → Uncommon → Rare → Epic → Legendary → Mythic.
  // Godly is combine-only: derive Mythic bonuses at 1.5× unless a family specifies exact stats.
  // Secret families define only their Secret stats and are available exclusively from pack drops.
  const config = {
    schema: 2,
    combineCopies: 5,
    relicsPerPack: 3,
    rarities: [
      {id:'common', label:'Common', color:'#d7d7d7', price:250},
      {id:'uncommon', label:'Uncommon', color:'#6dde8a', price:1000},
      {id:'rare', label:'Rare', color:'#6eb6ff', price:4000},
      {id:'epic', label:'Epic', color:'#c089ff', price:12000},
      {id:'legendary', label:'Legendary', color:'#ffb347', price:30000},
      {id:'mythic', label:'Mythic', color:'#ff6b9d', price:100000,legacyPrices:[120000,150000]},
      {id:'godly', label:'Godly', color:'#9cf4ff', inherits:'mythic', bonusMultiplier:1.5},
      {id:'secret', label:'Secret', color:'#ffdb70'},
    ],
    packOdds: {
      common:{common:9400,uncommon:500,rare:100},
      uncommon:{uncommon:9400,rare:500,epic:99,secret:1},
      rare:{rare:9400,epic:500,legendary:90,secret:10},
      epic:{epic:9400,legendary:500,mythic:75,secret:25},
      legendary:{legendary:9400,mythic:500,secret:100},
      mythic:{mythic:9700,secret:300},
    },
    families: [
      {id:'spoon', name:'Spoon', icon:'🥄', weight:51, stats:{sprinklePoints:[5,8,12,17,23,30]}},
      {id:'fork', name:'Fork', icon:'🍴', weight:51, stats:{sprinkleGrowth:[5,8,12,17,23,30]}},
      {id:'chili', name:'Chili Charm', icon:'🌶️', weight:51, stats:{speed:[4,6,8,12,16,22]},rarityStats:{godly:{speed:28}}},
      {id:'dish', name:'Diamond Dish', icon:'💎', weight:51, stats:{diamonds:[5,10,15,25,35,50]}},
      {id:'badge', name:'Chef’s Badge', icon:'🏅', weight:41, stats:{speed:[1,3,4,6,8,10],sprinkleGrowth:[2,5,8,10,14,17],sprinklePoints:[2,5,8,10,14,17]},rarityStats:{godly:{sprinkleGrowth:25,sprinklePoints:25}}},
      {id:'tooth', name:'Hunter’s Tooth', icon:'🦷', weight:51, stats:{rivalGrowth:[8,13,20,28,38,50],rivalPoints:[8,13,20,28,38,50]}},
      {id:'magnet', name:'Sprinkles Magnet', icon:'🧲', weight:51, stats:{pickupRange:[4,6,9,12,16,20]}},
      {id:'clover', name:'Golden Clover', icon:'🍀', weight:51, stats:{luck:[10,20,35,50,75,100]}},
      {id:'dragon', name:'Dragon Pepper', icon:'🐉', weight:1, rarities:['secret'], stats:{speed:[60],sprinkleGrowth:[40]}},
      {id:'hat', name:'Royal Chef’s Hat', icon:'👨‍🍳', weight:1, rarities:['secret'], stats:{speed:[25],sprinklePoints:[30],sprinkleGrowth:[30]}},
      {id:'chopsticks', name:'Phantom Chopsticks', icon:'🥢', weight:1, rarities:['secret'], stats:{rivalGrowth:[100],rivalPoints:[100]}},
      {id:'truffle', name:'Diamond Truffle', icon:'💠', weight:1, rarities:['secret'], stats:{diamonds:[100]}},
      {id:'forbidden', name:'Forbidden Fortune', icon:'🔮', weight:1, rarities:['secret'], stats:{luck:[200]}},
    ],
  };
  const labels = {pickupRange:'sprinkle pickup distance',luck:'food luck during a run',growth:'growth from all sources',speed:'movement speed',sprinkleGrowth:'growth from sprinkles',sprinklePoints:'points from sprinkles',diamonds:'diamonds when banking a run',rivalGrowth:'growth from eating rivals',rivalPoints:'points from eating rivals',xsPoints:'points from extra-small sprinkles only'};
  const keyFor = (family, rarity) => `${rarity}:${family}`;
  const count = raw => Number.isFinite(Number(raw)) ? Math.min(1e9,Math.max(0,Math.floor(Number(raw)))) : 0;
  const familiesForRarity = rarity => config.families.filter(family => family.rarities ? family.rarities.includes(rarity) : rarity !== 'secret');
  const familyWeightTotal = familiesForRarity('common').reduce((sum,family)=>sum+family.weight,0);
  const packs = config.rarities.filter(rarity=>config.packOdds[rarity.id]).map(rarity=>{
    const odds = config.rarities.map(result=>({rarity:result.id,label:result.label,weight:config.packOdds[rarity.id][result.id]||0})).filter(row=>row.weight);
    const weightTotal=odds.reduce((sum,row)=>sum+row.weight,0);
    return {id:rarity.id,name:`${rarity.label} Pack`,rarity:rarity.id,price:rarity.price,legacyPrices:rarity.legacyPrices||[],weightTotal,odds:odds.map(row=>({...row,chance:row.weight*100/weightTotal}))};
  });
  const relics = config.rarities.flatMap((rarity,index)=>familiesForRarity(rarity.id).map(family=>({
    key:keyFor(family.id,rarity.id),family:family.id,rarity:rarity.id,name:`${rarity.label} ${family.name}`,icon:family.icon,color:rarity.color,
    stats:Object.fromEntries(Object.entries(family.stats).map(([stat,values])=>{
      const sourceIndex=family.rarities ? family.rarities.indexOf(rarity.id) : rarity.inherits ? config.rarities.findIndex(row=>row.id===rarity.inherits) : index;
      const pct=values[sourceIndex];
      return [stat,family.rarityStats?.[rarity.id]?.[stat] ?? (pct>0 ? pct*(rarity.bonusMultiplier||1) : pct)];
    })),
  })));
  const byKey = new Map(relics.map(relic=>[relic.key,relic]));
  const getRelic = key => byKey.get(key) || null;
  function parseKey(key) {const relic=getRelic(key);return relic?{id:relic.family,family:relic.family,rarity:relic.rarity,tier:relic.rarity}:null;}
  function emptySave() {return {schema:config.schema,items:{},equipped:null,tutorialGiftEligible:false,tutorialGiftClaimed:false,purchaseReceipts:[]};}
  function normalize(raw, {completedTutorial=false,food=null} = {}) {
    const bag=emptySave();
    if (raw?.schema===config.schema) {
      for(const relic of relics){const n=count(raw.items?.[relic.key]);if(n)bag.items[relic.key]=n;}
      bag.equipped=getRelic(raw.equipped)&&bag.items[raw.equipped]>0?raw.equipped:null;
      bag.tutorialGiftClaimed=raw.tutorialGiftClaimed===true;
      bag.purchaseReceipts=Array.isArray(raw.purchaseReceipts)?[...new Set(raw.purchaseReceipts.filter(id=>typeof id==='string'&&/^[0-9a-f-]{36}$/i.test(id)))].slice(-256):[];
      bag.tutorialGiftEligible=raw.tutorialGiftEligible===true||completedTutorial;
      if(raw.legacyArchive)bag.legacyArchive=raw.legacyArchive;
      return bag;
    }
    // Preserve old collections and archive the original fragment/fusion data.
    if(raw && typeof raw==='object') {
      const families={spoon:'spoon',fork:'fork',chili:'chili',apron:'badge',wishbone:'dish'};
      const rarities={basic:'common',advanced:'epic',godly:'mythic'};
      const converted={};
      for(const [old,n]of Object.entries(raw.items||{})){
        const [tier,id]=old.split(':');if(!rarities[tier]||!families[id])continue;
        const key=keyFor(families[id],rarities[tier]);bag.items[key]=(bag.items[key]||0)+count(n);converted[old]=key;
      }
      for(const [id,n]of Object.entries(raw.fragments||{}))if(families[id]){
        const key=keyFor(families[id],'common'),made=Math.floor(count(n)/3);if(made)bag.items[key]=(bag.items[key]||0)+made;
      }
      const oldEquipped=raw.equipped?.[food]||Object.values(raw.equipped||{})[0];
      if(converted[oldEquipped]&&bag.items[converted[oldEquipped]])bag.equipped=converted[oldEquipped];
      bag.legacyArchive={items:raw.items||{},fragments:raw.fragments||{},equipped:raw.equipped||{}};
    }
    bag.tutorialGiftEligible=completedTutorial;
    return bag;
  }
  function cleanAssignments(save) {
    if(save.relics?.schema!==config.schema)save.relics=normalize(save.relics);
    if(!getRelic(save.relics.equipped)||!(save.relics.items[save.relics.equipped]>0))save.relics.equipped=null;
  }
  function weighted(rows,total,random) {
    const unit=random();if(!Number.isFinite(unit)||unit<0||unit>=1)throw new RangeError('Relic random roll must be in [0, 1).');
    let cumulative=0;
    for(const row of rows){cumulative+=row.weight;if(unit<cumulative/total)return row;}
    return rows[rows.length-1];
  }
  function roll(packId, random=Math.random) {
    const pack=packs.find(pack=>pack.id===packId);if(!pack)return null;
    const rarity=weighted(pack.odds,pack.weightTotal,random).rarity;
    const families=familiesForRarity(rarity);
    const family=weighted(families,families.reduce((sum,row)=>sum+row.weight,0),random).id;
    return keyFor(family,rarity);
  }
  function award(save,key) {save.relics.items[key]=(save.relics.items[key]||0)+1;return key;}
  function rollPack(packId,random) {
    return Array.from({length:config.relicsPerPack},()=>roll(packId,random));
  }
  function buyPacks(save,packId,quantity=1,running=false,random=Math.random) {
    const pack=packs.find(pack=>pack.id===packId);
    if(running||!pack||![1,3].includes(quantity)||!Number.isFinite(save.diamonds)||save.diamonds<pack.price*quantity)return null;
    // Roll all packs before mutating the save, then charge and award once.
    const results=Array.from({length:quantity},()=>rollPack(packId,random));
    save.diamonds-=pack.price*quantity;results.flat().forEach(key=>award(save,key));return results;
  }
  function applyPurchaseReceipt(save,receipt) {
    const pack=packs.find(row=>row.id===receipt?.packId);
    if(!pack||typeof receipt.id!=='string'||!/^[0-9a-f-]{36}$/i.test(receipt.id)||![1,3].includes(receipt.quantity)||![pack.price,...pack.legacyPrices].some(price=>receipt.totalCost===price*receipt.quantity)||!Array.isArray(receipt.results)||receipt.results.length!==receipt.quantity||!receipt.results.every(keys=>Array.isArray(keys)&&keys.length===config.relicsPerPack&&keys.every(key=>{const relic=getRelic(key);return relic&&pack.odds.some(row=>row.rarity===relic.rarity);})))throw Error('Invalid pack receipt.');
    if(save.relics.purchaseReceipts?.includes(receipt.id))return null;
    if(!Number.isFinite(save.diamonds)||save.diamonds<receipt.totalCost)throw Error('Not enough diamonds to collect your purchased packs.');
    save.diamonds-=receipt.totalCost;
    receipt.results.flat().forEach(key=>award(save,key));
    save.relics.purchaseReceipts=[...(save.relics.purchaseReceipts||[]),receipt.id].slice(-256);
    return receipt.results;
  }
  function buyPack(save,packId,running=false,random=Math.random) {
    return buyPacks(save,packId,1,running,random)?.[0] || null;
  }
  function equip(save,key,running=false) {
    if(running)return false;
    if(key===null){save.relics.equipped=null;return true;}
    if(!getRelic(key)||!(save.relics.items[key]>0))return false;
    save.relics.equipped=key;return true;
  }
  function nextRelic(key) {
    const relic=getRelic(key);if(!relic)return null;
    const index=config.rarities.findIndex(rarity=>rarity.id===relic.rarity);
    const next=config.rarities[index+1];return next?getRelic(keyFor(relic.family,next.id)):null;
  }
  function combine(save,key,running=false) {
    const next=nextRelic(key),needed=config.combineCopies;
    if(running||!next||!(save.relics.items[key]>=needed))return null;
    save.relics.items[key]-=needed;
    award(save,next.key);
    if(save.relics.equipped===key&&save.relics.items[key]===0)save.relics.equipped=next.key;
    return next.key;
  }
  function effectsForKey(key) {
    const effects={pickupRange:1,speed:1,growth:1,sprinkleGrowth:1,sprinklePoints:1,rivalGrowth:1,rivalPoints:1,xsPoints:1,diamonds:0,luck:0};
    const relic=getRelic(key);if(!relic)return effects;
    for(const [stat,pct]of Object.entries(relic.stats))effects[stat]=stat==='diamonds'||stat==='luck'?pct:1+pct/100;
    // Expand all-source growth once into the two gameplay source multipliers.
    effects.sprinkleGrowth*=effects.growth;effects.rivalGrowth*=effects.growth;
    return effects;
  }
  function bankDiamonds(save,base,key) {
    const earned=Number.isFinite(base)?Math.max(0,Math.floor(base)):0,pct=effectsForKey(key).diamonds;
    const bonus=Math.round(earned*pct/100);
    save.diamonds+=earned+bonus;
    return {base:earned,bonus,total:earned+bonus};
  }
  function unlockTutorialGift(save) {save.relics.tutorialGiftEligible=true;}
  function claimTutorialPack(save,running=false,random=Math.random) {
    if(running||!save.relics.tutorialGiftEligible||save.relics.tutorialGiftClaimed)return null;
    const results=rollPack('common',random);save.relics.tutorialGiftClaimed=true;results.forEach(key=>award(save,key));return results;
  }
  function describe(key) {
    const relic=getRelic(key);if(!relic)return 'No relic equipped.';
    const pct=value=>`${value<0?'−':'+'}${Math.abs(value)}%`;
    const stats=relic.stats;
    if(relic.family==='badge'&&stats.sprinkleGrowth===stats.sprinklePoints)return `${pct(stats.speed)} speed, ${pct(stats.sprinkleGrowth)} growth and points from sprinkles.`;
    if(relic.family==='hat'&&stats.sprinkleGrowth===stats.sprinklePoints)return `${pct(stats.speed)} movement speed; ${pct(stats.sprinklePoints)} points and growth from sprinkles.`;
    if(stats.rivalGrowth!==undefined&&stats.rivalGrowth===stats.rivalPoints)return `${pct(stats.rivalGrowth)} growth and points from eating rivals.`;
    return Object.entries(stats).map(([stat,value])=>`${pct(value)} ${labels[stat]}`).join('; ')+'.';
  }
  function artHtml(id) {
    const family=config.families.find(family=>family.id===id);
    const symbol=family?family.id:'crest';
    return `<svg class="relic-glyph" viewBox="0 0 96 96" aria-hidden="true"><use href="relic-art.svg?v=5#${symbol}"></use></svg>`;
  }
  const oddsText = pack => pack.odds.map(row=>`${row.chance}% ${row.label}`).join(' · ');
  window.GameRelics={config,rarities:config.rarities,definitions:config.families,tiers:config.rarities.map(rarity=>rarity.id),packs,relics,getRelic,keyFor,parseKey,emptySave,normalize,cleanAssignments,roll,buyPack,buyPacks,applyPurchaseReceipt,equip,nextRelic,combine,effectsForKey,bankDiamonds,unlockTutorialGift,claimTutorialPack,describe,artHtml,oddsText,familyWeightTotal};
})();
