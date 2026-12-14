const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {test}=require('node:test');
const {createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..');
let harness=fs.readFileSync(path.join(__dirname,'bento.test.cjs'),'utf8').split('const thresholds =')[0];
harness=harness.replace('function boot(saved) {','function boot(saved, namespace) {')
 .replace('window: {}, Math: math, console,','window: {FoodArcadeStorage: namespace && {namespace}}, Math: math, console,')
 .replace('globalThis.api = { save, state, net,','globalThis.api = { claimRainbowPepper, claimAccountGift, save, state, net,')
 .replace('    renderShop = () => {};','    renderShop = () => {}; renderInventory = () => {}; renderFoodIndex = () => {};');
const ctx={require,__dirname,console};vm.runInNewContext(harness+'\nglobalThis.gameBoot=boot;',ctx);
const event=()=>({id:'rainbow-pepper-test',type:'rainbow-pepper',startsAt:Date.now()-1000,endsAt:Date.now()-1000+60000});
test('one exact Rainbow Pepper per event save across repeated polls, reloads and missing claim ledger',()=>{
 const g=ctx.gameBoot();const e=event();assert.ok(g.tierByName['Rainbow Pepper']);
 assert.equal(g.claimRainbowPepper(e),true);assert.equal(g.save.inventory['Rainbow Pepper'],1);
 assert.equal(g.save.discovered['Rainbow Pepper'],true);assert.equal(g.save.diamonds,0);
 assert.equal(g.claimRainbowPepper(e),false);assert.equal(g.save.inventory['Rainbow Pepper'],1);
 const h=ctx.gameBoot(g.readStoredSave());
 assert.equal(h.claimRainbowPepper(e),false);assert.equal(h.save.inventory['Rainbow Pepper'],1);
 const j=ctx.gameBoot();j.save.inventory['Rainbow Pepper']=3;assert.equal(j.claimRainbowPepper(e),true);assert.equal(j.save.inventory['Rainbow Pepper'],4);
});
test('no early, late, invalid, or hidden-player claims',()=>{
 for(const changes of [{startsAt:Date.now()+10000,endsAt:Date.now()+70000},{startsAt:Date.now()-60001,endsAt:Date.now()-1},{type:'gold'},{id:'bad id'},{endsAt:Infinity}]){
 const g=ctx.gameBoot();assert.equal(g.claimRainbowPepper({...event(),...changes}),false);assert.equal(g.save.inventory['Rainbow Pepper'],undefined);
 }
 let hiddenHarness=harness.replace('currentScript: {','hidden: true, currentScript: {');const hidden={require,__dirname,console};vm.runInNewContext(hiddenHarness+'\nglobalThis.gameBoot=boot;',hidden);
 assert.equal(hidden.gameBoot().claimRainbowPepper(event()),false);
});
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function bootFeed(start,record,hidden=false,lock,claimAccountGift){
 let now=start,claims=0;const timers=[],events={},banner={classList:{add(){},remove(){}},textContent:''};
 class Clock extends Date{static now(){return now;}}
 const document={hidden,getElementById:()=>banner,addEventListener(k,fn){events[k]=fn;}};
 const window={GameGiveaway:{claim(e){assert.ok(now>=e.startsAt&&now<e.endsAt);claims++;}, claimAccountGift},addEventListener(){}};
 vm.runInNewContext(fs.readFileSync(path.join(root,'giveaway.js'),'utf8'),{window,document,navigator:{locks:lock?{request:lock}:undefined},Date:Clock,AbortController,setTimeout:()=>1,clearTimeout(){},setInterval(fn,ms){timers.push({fn,ms});},fetch:async()=>({ok:true,json:async()=>record})});
 return {document,banner,events,setTime:t=>{now=t;},claims:()=>claims,refresh:()=>timers.find(t=>t.ms===1000).fn(),sync:()=>timers.find(t=>t.ms===3000).fn()};
}
test('open active page receives once; late arrivals never claim; hidden pages wait until visible',async()=>{
 const e={id:'live',type:'rainbow-pepper',startsAt:1000,endsAt:61000};
 const g=bootFeed(1000,e);await flush();assert.equal(g.claims(),1);await g.refresh();await g.sync();assert.equal(g.claims(),1);assert.match(g.banner.textContent,/60s left/);
 const late=bootFeed(61000,e);await flush();assert.equal(late.claims(),0);
 const h=bootFeed(1000,e,true);await flush();assert.equal(h.claims(),0);h.document.hidden=false;h.events.visibilitychange();await flush();assert.equal(h.claims(),1);
 const expired=bootFeed(1000,e,true);expired.setTime(61000);expired.document.hidden=false;expired.events.visibilitychange();await flush();assert.equal(expired.claims(),0);
});
test('expiry is checked after waiting for cross-tab claim lock',async()=>{
 let release;const e={id:'live',type:'rainbow-pepper',startsAt:1000,endsAt:61000};
 const g=bootFeed(1000,e,false,async(name,fn)=>{assert.equal(name,'eat-a-food-giveaway');await new Promise(r=>release=r);return fn();});await flush();g.setTime(61000);release();await flush();assert.equal(g.claims(),0);
});

const recipientNamespace = `food-arcade:${"a".repeat(64)}:eat-a-food:`;
const otherNamespace = `food-arcade:${"b".repeat(64)}:eat-a-food:`;
const diamondGift = {id: "account-gift-test", diamonds: 50000};
diamondGift.recipient = createHash("sha256").update(diamondGift.id + "\n" + recipientNamespace).digest("hex");

test("a targeted account gift credits the loaded save exactly once and survives reload", async () => {
  const initial = {version: 2, inventory: {Peanut: 2, Apple: 3}, diamonds: 278, bestRun: 200};
  const game = ctx.gameBoot(initial, recipientNamespace);
  const claims = await Promise.all([game.claimAccountGift(diamondGift), game.claimAccountGift(diamondGift)]);
  assert.equal(claims.filter(Boolean).length, 1);
  assert.equal(game.save.diamonds, 50278);
  assert.equal(game.save.inventory.Apple, 3);
  assert.equal(game.elements.get("diamonds").textContent, "50,278");
  const saved = game.readStoredSave();
  assert.equal(saved.giveawayClaims[diamondGift.id], true);

  saved.diamonds -= 1000;
  const reopened = ctx.gameBoot(saved, recipientNamespace);
  assert.equal(await reopened.claimAccountGift(diamondGift), false);
  assert.equal(reopened.save.diamonds, 49278);
});

test("a targeted gift ignores other accounts, guests, and invalid amounts", async () => {
  for (const namespace of [otherNamespace, undefined]) {
    const game = ctx.gameBoot(undefined, namespace);
    assert.equal(await game.claimAccountGift(diamondGift), false);
    assert.equal(game.save.diamonds, 0);
  }
  const game = ctx.gameBoot(undefined, recipientNamespace);
  for (const diamonds of [-1, 0, 1.5, Infinity]) {
    assert.equal(await game.claimAccountGift({...diamondGift, diamonds}), false);
  }
  assert.equal(game.save.diamonds, 0);
});

const foodGift = {id: "account-food-test", food: "Golden Rice"};
foodGift.recipient = createHash("sha256").update(foodGift.id + "\n" + recipientNamespace).digest("hex");

test("Golden Rice is added once to the matched inventory and marked discovered", async () => {
  const initial = {version: 2, inventory: {Peanut: 1, Rice: 2}, diamonds: 278};
  const other = ctx.gameBoot(initial, otherNamespace);
  assert.equal(await other.claimAccountGift(foodGift), false);
  assert.equal(other.save.inventory["Golden Rice"], undefined);

  const game = ctx.gameBoot(initial, recipientNamespace);
  assert.equal(await game.claimAccountGift({...foodGift, food: "Not a food"}), false);
  assert.equal(await game.claimAccountGift({...foodGift, diamonds: 1}), false);
  const accepted = await Promise.all([game.claimAccountGift(foodGift), game.claimAccountGift(foodGift)]);
  assert.equal(accepted.filter(Boolean).length, 1);
  const saved = game.readStoredSave();
  assert.equal(saved.inventory["Golden Rice"], 1);
  assert.equal(saved.inventory.Rice, 2);
  assert.equal(saved.discovered["Golden Rice"], true);
  assert.equal(saved.diamonds, 278);
  const reopened = ctx.gameBoot(saved, recipientNamespace);
  assert.equal(await reopened.claimAccountGift(foodGift), false);
  assert.equal(reopened.save.inventory["Golden Rice"], 1);
});

test("the giveaway feed delivers an account gift even when the public event is expired", async () => {
  const claims = [];
  const feed = {id: "old-rainbow", type: "rainbow-pepper", startsAt: 0, endsAt: 60000, accountDiamondGift: diamondGift, accountFoodGift: foodGift};
  const game = bootFeed(60001, feed, false, undefined, async gift => claims.push(gift));
  await flush();
  await game.sync();
  assert.deepEqual(claims, [diamondGift, foodGift]);
  assert.equal(game.claims(), 0);
});


test("additional account food gifts preserve older gifts and are delivered only once per open page", async () => {
  const sundae={id:"account-sundae-test",food:"Sundae",recipient:foodGift.recipient};
  const claims=[];
  const game=bootFeed(60001,{accountDiamondGift:diamondGift,accountFoodGift:foodGift,accountFoodGifts:[sundae]},false,undefined,async gift=>claims.push(gift));
  await flush();await game.sync();
  assert.deepEqual(claims,[diamondGift,foodGift,sundae]);
  const legacy=[];const old=bootFeed(60001,{accountFoodGift:foodGift,accountFoodGifts:{}},false,undefined,async gift=>legacy.push(gift));
  await flush();await old.sync();assert.deepEqual(legacy,[foodGift]);
});

test("the Sundae gift adds exactly one regular Sundae to its recipient and preserves existing progress", async () => {
  const gift={id:"one-sundae-test",food:"Sundae"};
  gift.recipient=createHash("sha256").update(gift.id+"\n"+recipientNamespace).digest("hex");
  const initial={version:2,inventory:{Peanut:2,Sundae:3,"Golden Sundae":1},diamonds:278,bestRun:200};
  const other=ctx.gameBoot(initial,otherNamespace);assert.equal(await other.claimAccountGift(gift),false);assert.equal(other.save.inventory.Sundae,3);
  const game=ctx.gameBoot(initial,recipientNamespace);const before=JSON.parse(JSON.stringify(game.save));
  const accepted=await Promise.all([game.claimAccountGift(gift),game.claimAccountGift(gift)]);assert.equal(accepted.filter(Boolean).length,1);
  assert.equal(game.save.inventory.Sundae,4);assert.equal(game.save.inventory.Peanut,2);assert.equal(game.save.diamonds,278);assert.equal(game.save.bestRun,200);assert.equal(game.save.discovered.Sundae,true);
  for(const [name,count]of Object.entries(before.inventory))if(name!=="Sundae")assert.equal(game.save.inventory[name],count);
  const reopened=ctx.gameBoot(game.readStoredSave(),recipientNamespace);assert.equal(await reopened.claimAccountGift(gift),false);assert.equal(reopened.save.inventory.Sundae,4);
});
