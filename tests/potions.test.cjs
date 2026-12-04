const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {test}=require('node:test');
const epoch=1000000000000,ids=['gold','rainbow','shadow'];
let harness=fs.readFileSync(path.join(__dirname,'bento.test.cjs'),'utf8').split('const thresholds =')[0];
harness=harness.replace('function boot(saved) {','function boot(saved) {\n let now=1000000001000,weather="clear";')
 .replace('window: {}, Math: math, console,','window: {GameWeather:{event:()=>({type:weather,startsAt:1000000000000,endsAt:1000000300000})}},Date:class extends Date{static now(){return now;}},Math: math, console,')
 .replace('globalThis.api = { save, state, net,','globalThis.api = { POTIONS, POTION_DURATION_MS, buyPotion, usePotion, boostStacks, potionEffect, awardRunFood, currentFoodPotions, applyFoodWeather, setPull:fn=>{pullFood=fn;}, setBentoPull:fn=>{pullBentoFood=fn;}, save, state, net,')
 .replace('return { ...context.api, math, storage, elements };','return { ...context.api, math, storage, elements, setTime:n=>{now=n;},setWeather:w=>{weather=w;} };');
const ctx={require,__dirname,console};vm.runInNewContext(harness+'\nglobalThis.gameBoot=boot;',ctx);const boot=ctx.gameBoot;
function activate(g,...types){for(const id of types)g.save.activePotions[id]={endsAt:epoch+181000,stacks:1};}
function start(g,role=null){g.state.running=true;g.state.runStartedAtEpoch=epoch+1;g.state.player={tier:g.tierByName.Peanut};g.net.role=role;}
const count=g=>Object.values(g.save.inventory).reduce((a,b)=>a+b,0);

test('only three upgrade potions are sold at requested prices, with five-minute duration and no retired starter items',()=>{
 const g=boot();assert.deepEqual(Array.from(g.POTIONS,p=>p.id),ids);
 assert.deepEqual(Array.from(g.POTIONS,p=>p.cost),[2000,5000,10000]);assert.equal(g.POTION_DURATION_MS,300000);
 const fresh=boot(undefined,true);assert.deepEqual(Object.keys(fresh.save.potions),ids);for(const id of ids)assert.equal(fresh.save.potions[id],0);
});
test('purchases charge exact amounts, persist ownership, reject retired types, and cannot occur during runs',()=>{
 for(const potion of boot().POTIONS){const g=boot();g.save.diamonds=potion.cost-1;g.buyPotion(potion.id);assert.equal(g.save.potions[potion.id],0);
 g.save.diamonds=potion.cost;g.state.running=true;g.buyPotion(potion.id);assert.equal(g.save.diamonds,potion.cost);
 g.state.running=false;g.buyPotion(potion.id);assert.equal(g.save.diamonds,0);assert.equal(g.save.potions[potion.id],1);
 const restored=boot(g.readStoredSave());assert.equal(restored.save.potions[potion.id],1);assert.equal(restored.save.diamonds,0);}
 const g=boot();g.save.diamonds=10000;for(const id of ['luck','speed','growth','points','bento','triple-diamonds','double-foods','bogus']){g.save.potions[id]=3;g.buyPotion(id);g.usePotion(id);assert.equal(g.boostStacks(id),0);}assert.equal(g.save.diamonds,10000);
});
test('each use adds exactly five minutes without increasing strength, including reload and expiry boundaries',()=>{
 for(const id of ids){const g=boot();g.save.potions[id]=3;g.usePotion(id);assert.equal(g.save.activePotions[id].endsAt,epoch+301000);assert.equal(g.boostStacks(id),1);
 g.state.running=true;g.usePotion(id);assert.equal(g.save.potions[id],2);g.state.running=false;
 g.setTime(epoch+61000);g.usePotion(id);assert.equal(g.save.activePotions[id].endsAt,epoch+601000);assert.equal(g.boostStacks(id),1);
 const reload=boot(g.readStoredSave());assert.equal(reload.save.activePotions[id].endsAt,epoch+601000);
 g.setTime(epoch+600999);assert.equal(g.boostStacks(id),1);g.setTime(epoch+601000);assert.equal(g.boostStacks(id),0);
 g.usePotion(id);assert.equal(g.save.activePotions[id].endsAt,epoch+901000);assert.equal(g.save.activePotions[id].stacks,1);}
});
test('retired potions disappear on save loading and import while retained potions and other progress survive',()=>{
 const raw={...boot().readStoredSave(),diamonds:1234,potions:{luck:9,speed:7,growth:6,points:5,bento:2,'double-foods':4,'triple-diamonds':5,shadow:3},activePotions:{luck:{endsAt:epoch+999999,stacks:5},bento:{endsAt:epoch+999999,stacks:1},shadow:{endsAt:epoch+181000,stacks:3}}};
 const g=boot(raw);assert.deepEqual(Object.keys(g.save.potions),ids);assert.equal(g.save.potions.shadow,3);assert.equal(g.save.diamonds,1234);assert.equal(g.boostStacks('bento'),0);assert.equal(g.boostStacks('shadow'),1);
 const restored=boot(g.readSaveCode(g.makeSaveCode()));assert.deepEqual(Object.keys(restored.save.potions),ids);assert.equal(restored.save.potions.shadow,3);assert.equal(restored.save.diamonds,1234);
});
test('potions capture upgrades at earning time across expiry, bank once for every role and run ending',()=>{
 for(const role of [null,'host','guest'])for(const died of [false,true]){const g=boot();activate(g,'gold');start(g,role);g.awardRunFood();g.setTime(epoch+181000);g.awardRunFood();g.math.random=()=>0;g.endRun(died);
 assert.equal(g.save.inventory['Golden Peanut'],1);assert.equal(g.save.inventory.Peanut,2);assert.equal(g.save.diamonds,2);g.endRun(died);assert.equal(g.save.diamonds,2);}
});
test('upgrade potions stack with Double Foods without creating extra diamonds and cannot downgrade variants',()=>{
 const g=boot();activate(g,'rainbow');start(g);g.setWeather('double-foods');g.awardRunFood();
 g.setTime(epoch+182000);g.setWeather('clear');g.math.random=()=>0;g.endRun();assert.equal(g.save.inventory['Rainbow Peanut'],2);assert.equal(g.save.diamonds,1);
 const shadow=boot();activate(shadow,'gold','rainbow','shadow');start(shadow);shadow.awardRunFood();shadow.math.random=()=>0;shadow.endRun();assert.equal(shadow.save.inventory['Shadow Peanut'],1);assert.equal(shadow.save.inventory['Golden Peanut'],undefined);
});
