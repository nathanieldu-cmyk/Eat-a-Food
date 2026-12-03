const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {test}=require('node:test');
const epoch=1000000000000,ids=['bento','triple-diamonds','double-foods','gold','rainbow','shadow'];
let harness=fs.readFileSync(path.join(__dirname,'bento.test.cjs'),'utf8').split('const thresholds =')[0];
harness=harness.replace('function boot(saved) {','function boot(saved) {\n let now=1000000001000,weather="clear";')
 .replace('window: {}, Math: math, console,','window: {GameWeather:{event:()=>({type:weather,startsAt:1000000000000,endsAt:1000000300000})}},Date:class extends Date{static now(){return now;}},Math: math, console,')
 .replace('globalThis.api = { save, state, net,','globalThis.api = { POTIONS, POTION_DURATION_MS, buyPotion, usePotion, boostStacks, potionEffect, awardRunFood, currentFoodPotions, applyFoodWeather, setPull:fn=>{pullFood=fn;}, setBentoPull:fn=>{pullBentoFood=fn;}, save, state, net,')
 .replace('return { ...context.api, math, storage, elements };','return { ...context.api, math, storage, elements, setTime:n=>{now=n;},setWeather:w=>{weather=w;} };');
const ctx={require,__dirname,console};vm.runInNewContext(harness+'\nglobalThis.gameBoot=boot;',ctx);const boot=ctx.gameBoot;
function activate(g,...types){for(const id of types)g.save.activePotions[id]={endsAt:epoch+181000,stacks:1};}
function start(g,role=null){g.state.running=true;g.state.runStartedAtEpoch=epoch+1;g.state.player={tier:g.tierByName.Peanut};g.net.role=role;}
const count=g=>Object.values(g.save.inventory).reduce((a,b)=>a+b,0);
test('only the six requested potions are sold at their exact prices and fresh players receive the three regular types',()=>{
 const g=boot();assert.deepEqual(Array.from(g.POTIONS,p=>p.id),ids);
 assert.deepEqual(Array.from(g.POTIONS,p=>p.cost),[1000,1000,1000,1000,2500,5000]);assert.equal(g.POTION_DURATION_MS,180000);
 const fresh=boot(undefined,true);for(const id of ids)assert.equal(fresh.save.potions[id],['bento','triple-diamonds','double-foods'].includes(id)?1:0);
});
test('purchases use each price, reject retired types, and do not spend diamonds without enough funds or during a run',()=>{
 for(const potion of boot().POTIONS){const g=boot();g.save.diamonds=potion.cost-1;g.buyPotion(potion.id);assert.equal(g.save.potions[potion.id],0);
 g.save.diamonds=potion.cost;g.state.running=true;g.buyPotion(potion.id);assert.equal(g.save.diamonds,potion.cost);
 g.state.running=false;g.buyPotion(potion.id);assert.equal(g.save.diamonds,0);assert.equal(g.save.potions[potion.id],1);
 const restored=boot(g.readStoredSave());assert.equal(restored.save.potions[potion.id],1);assert.equal(restored.save.diamonds,0);}
 const g=boot();g.save.diamonds=10000;for(const id of ['luck','speed','growth','points','bogus']){g.buyPotion(id);g.usePotion(id);assert.equal(g.boostStacks(id),0);}assert.equal(g.save.diamonds,10000);
});
test('every potion lasts exactly three minutes, extends time on repeat use, and never increases its strength',()=>{
 for(const id of ids){const g=boot();g.save.potions[id]=3;g.usePotion(id);assert.equal(g.save.activePotions[id].endsAt,epoch+181000);assert.equal(g.boostStacks(id),1);
 g.state.running=true;g.usePotion(id);assert.equal(g.save.potions[id],2);g.state.running=false;
 g.setTime(epoch+61000);g.usePotion(id);assert.equal(g.save.activePotions[id].endsAt,epoch+361000);assert.equal(g.boostStacks(id),1);
 const reload=boot(g.readStoredSave());assert.equal(reload.save.activePotions[id].endsAt,epoch+361000);
 g.setTime(epoch+360999);assert.equal(g.boostStacks(id),1);g.setTime(epoch+361000);assert.equal(g.boostStacks(id),0);
 g.usePotion(id);assert.equal(g.save.activePotions[id].endsAt,epoch+541000);assert.equal(g.save.activePotions[id].stacks,1);}
});
test('old inventory and active boosts are removed while new inventory, currency and progress survive loading and encrypted import',()=>{
 const raw={...boot().readStoredSave(),diamonds:1234,potions:{luck:9,speed:7,growth:6,points:5,bento:2,shadow:3},activePotions:{luck:{endsAt:epoch+999999,stacks:5},shadow:{endsAt:epoch+181000,stacks:3}}};
 const g=boot(raw);assert.deepEqual(Object.keys(g.save.potions),ids);assert.equal(g.save.potions.bento,2);assert.equal(g.save.potions.shadow,3);assert.equal(g.save.diamonds,1234);assert.equal(g.boostStacks('luck'),0);assert.equal(g.boostStacks('shadow'),1);
 const restored=boot(g.readSaveCode(g.makeSaveCode()));assert.deepEqual(Object.keys(restored.save.potions),ids);assert.equal(restored.save.potions.bento,2);assert.equal(restored.save.diamonds,1234);
});
test('Double Foods makes independent pulls and Triple Diamonds stacks with it for every role and ending, retaining earned benefits after expiry',()=>{
 for(const role of [null,'host','guest'])for(const died of [false,true]){const g=boot();activate(g,'double-foods','triple-diamonds');start(g,role);g.awardRunFood();g.awardRunFood();g.setTime(epoch+181000);g.awardRunFood();
 const names=['Peanut','Cheese','Milk','Golden Cheese','Rainbow Milk'];let pulls=0;g.setPull(()=>g.tierByName[names[pulls++]]);const before=count(g);g.endRun(died);
 assert.equal(pulls,5);assert.equal(count(g)-before,5);assert.equal(g.save.diamonds,7);assert.equal(g.save.bestRun,3);
 for(const name of names)assert.ok(g.save.discovered[name]);g.endRun(died);assert.equal(pulls,5);assert.equal(g.save.diamonds,7);}
});
test('personal weather and potions work alongside natural weather and never downgrade better food variants',()=>{
 const g=boot();activate(g,'double-foods','triple-diamonds','rainbow');start(g);g.setWeather('gold');g.awardRunFood();
 g.setTime(epoch+182000);g.setWeather('clear');g.setPull(()=>g.tierByName.Peanut);let calls=0;g.math.random=()=>++calls===1?.5:0;g.endRun();
 assert.equal(g.save.inventory['Golden Peanut'],1);assert.equal(g.save.inventory['Rainbow Peanut'],1);assert.equal(g.save.diamonds,3);
 const same=boot();activate(same,'gold');start(same);same.setWeather('gold');same.awardRunFood();same.setPull(()=>same.tierByName.Peanut);let upgrades=0;same.math.random=()=>{upgrades++;return .9;};same.endRun();assert.equal(upgrades,2,'one Gold attempt and one unrelated Bento count roll');
 const shadow=boot();activate(shadow,'gold','rainbow','shadow');start(shadow);shadow.awardRunFood();shadow.math.random=()=>0;shadow.endRun();assert.equal(shadow.save.inventory['Shadow Peanut'],1);assert.equal(shadow.save.inventory['Golden Peanut'],undefined);
});
test('new Bento boxes open immediately for all variants even with five stored boxes, preserving the old queue',()=>{
 for(const [roll,type,prefix] of [[.5,'normal',''],[0,'gold','Golden '],[.041,'rainbow','Rainbow ']]){const g=boot();activate(g,'bento');g.save.bento.locked=5;g.save.bento.lockedTypes=Array(5).fill('normal');g.save.bento.unlockStartedAt=epoch;g.save.diamonds=1000;g.math.random=()=>roll;g.setBentoPull(()=>g.tierByName.Cheese);const before=count(g);g.buyBento();
 assert.equal(g.save.diamonds,0);assert.equal(g.bentoInventoryCount(),5);assert.equal(g.save.bento.locked,5);assert.equal(g.save.bento.unlockStartedAt,epoch);assert.equal(count(g)-before,3);assert.equal(g.save.inventory[prefix+'Cheese'],3);assert.equal(g.save.bento.opened,1);assert.equal(g.permanentLuckBonus(),1.05);assert.ok(g.save.discovered[prefix+'Cheese']);
 const restored=boot(g.readStoredSave());assert.equal(restored.save.bento.opened,1);assert.equal(restored.save.inventory[prefix+'Cheese'],3);assert.equal(restored.bentoInventoryCount(),5);}
});
test('run Bento rewards open immediately on banking once, and use normal timed storage when the potion expires',()=>{
 for(const died of [false,true])for(const expired of [false,true]){const g=boot();activate(g,'bento');start(g);for(let i=0;i<25;i++)g.awardRunFood();g.math.random=()=>.9;g.setBentoPull(()=>g.tierByName.Cheese);if(expired)g.setTime(epoch+181000);g.endRun(died);
 assert.equal(g.save.bento.opened,expired?0:1);assert.equal(g.save.bento.locked,expired?1:0);assert.equal(g.save.inventory.Cheese||0,expired?0:3);assert.equal(g.save.diamonds,25);g.endRun(died);assert.equal(g.save.bento.opened,expired?0:1);}
});
test('instant Bento opens every earned box beyond storage capacity and does not double recovered rewards',()=>{
 const g=boot();activate(g,'bento');start(g);g.state.foodsEarned=500;g.math.random=()=>.9;g.setBentoPull(()=>g.tierByName.Cheese);g.endRun();assert.ok(g.save.bento.opened>5);assert.equal(g.bentoInventoryCount(),0);assert.equal(g.state.autoOpenedBentoFoods.length,g.save.bento.opened*3);const after=count(g);const restored=boot(g.readStoredSave());restored.recoverInterruptedRun();assert.equal(count(restored),after);
});
