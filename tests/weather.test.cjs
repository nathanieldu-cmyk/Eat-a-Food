const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {test} = require('node:test');
const root = path.resolve(__dirname, '..');
const interval = 1800000, duration = 300000;
const noon = Date.parse('2026-11-14T12:00:00-06:00');
const types = ['gold','rainbow','shadow'];
const naturalTypes = ['gold','rainbow'];
function boot(start = noon + 10 * 60000, feed, saved) {
 let now=start, rolls=0;
 const elements=new Map(),events={},windowEvents={},timers=[],requests=[];
 const math=Object.create(Math);math.random=()=>{rolls++;return .9;};
 class Clock extends Date {static now(){return now;}}
 const window={addEventListener(k,fn){windowEvents[k]=fn;}};
 vm.runInNewContext(fs.readFileSync(path.join(root,'weather.js'),'utf8').replace('window.GameWeather = { current:', 'window.GameWeather = { typeForRoll: eventTypeForRoll, current:'),{
   window,Date:Clock,Math:math,
   document:{createElement(){return {style:{},className:''};},getElementById(id){if(!elements.has(id))elements.set(id,{dataset:{},textContent:'',children:[],appendChild(child){this.children.push(child);}});return elements.get(id);},addEventListener(k,fn){events[k]=fn;}},
   localStorage:{getItem(){return saved;},setItem(){throw Error('storage unavailable');}},
   setInterval(fn,ms){timers.push({fn,ms});},AbortController,setTimeout:()=>1,clearTimeout(){},
   fetch:feed?async(url,options)=>{requests.push({url,options});return feed();}:undefined,
 });
 return {api:window.GameWeather,elements,events,windowEvents,requests,rolls:()=>rolls,setTime:n=>{now=n;},tick:()=>timers.find(t=>t.ms===1000).fn(),sync:()=>timers.find(t=>t.ms===15000).fn()};
}
test('every half hour starts Gold or Rainbow for exactly five minutes',()=>{
 const g=boot();
 for(let n=0;n<96;n++){
   const start=noon+n*interval;
   g.setTime(start-1);assert.equal(g.api.current(),'clear');
   g.setTime(start);g.tick();const type=g.api.current();assert.ok(naturalTypes.includes(type));
   assert.equal(g.elements.get('weather-effects').dataset.weather,type);
   assert.equal(g.elements.get('weather-countdown').textContent,'Event ends in 5:00');
   g.setTime(start+duration-1);assert.equal(g.api.current(),type);
   g.setTime(start+duration);g.tick();assert.equal(g.api.current(),'clear');
   assert.equal(g.elements.get('weather-countdown').textContent,'Next event in 25:00');
   assert.match(g.elements.get('weather-detail').textContent,/Next at /);
 }
 assert.equal(g.rolls(),0,'weather and visuals never consume gameplay randomness');
});
test('Gold has exactly 75% natural probability and Rainbow 25%, with no other natural types',()=>{
 const g=boot(),counts={gold:0,rainbow:0};
 for(const [roll,type] of [[0,'gold'],[.749999,'gold'],[.75,'rainbow'],[.999999,'rainbow']])assert.equal(g.api.typeForRoll(roll),type);
 for(let n=0;n<10000;n++)counts[g.api.typeForRoll((n+.5)/10000)]++;
 assert.deepEqual(counts,{gold:7500,rainbow:2500});
 const actual={gold:0,rainbow:0};for(let n=0;n<16384;n++){g.setTime(noon+n*interval);actual[g.api.current()]++;}
 assert.ok(Math.abs(actual.gold-12288)<200);assert.ok(Math.abs(actual.rainbow-4096)<200);
});
test('late arrivals, reloads, old saves and background restoration share the clock and event type',()=>{
 const start=noon+interval;
 const a=boot(start),b=boot(start+60000,undefined,JSON.stringify({type:'gold',nextRoll:start+12345,endsAt:start+54321}));
 assert.equal(a.api.current(),b.api.current());
 assert.equal(b.elements.get('weather-countdown').textContent,'Event ends in 4:00');
 a.setTime(start+duration);a.events.visibilitychange();assert.equal(a.api.current(),'clear');
 a.setTime(start+10*interval+duration);a.windowEvents.pageshow();
 assert.equal(a.elements.get('weather-countdown').textContent,'Next event in 25:00');
 a.setTime(start+11*interval);a.tick();const next=boot(start+11*interval+1000);
 assert.equal(a.api.current(),next.api.current());
 assert.equal(next.elements.get('weather-countdown').textContent,'Event ends in 4:59');
});
let harness=fs.readFileSync(path.join(__dirname,'bento.test.cjs'),'utf8').split('const thresholds =')[0];
harness=harness.replace('window: {}, Math: math, console,','window: {GameWeather:{current:()=>weather, event:()=>({type:weather,startsAt:eventStart,endsAt:eventStart+300000})}}, Date: class extends Date {static now(){return now;}}, Math: math, console,')
 .replace('function boot(saved) {','function boot(saved) {\n  let weather="clear", eventStart=1000000000000, now=eventStart+1000;')
 .replace('globalThis.api = { save, state, net,','state.runStartedAtEpoch=1000000000001; globalThis.api = { relics:window.GameRelics, setPull: fn => {pullFood=fn;}, awardRunFood, applyFoodWeather, save, state, net,')
 .replace('return { ...context.api, math, storage, elements };','return { ...context.api, math, storage, elements, setWeather:w=>{weather=w;}, setTime:n=>{now=n;}, setEventStart:n=>{eventStart=n;} };');
const ctx={require,__dirname,console};vm.runInNewContext(harness+'\nglobalThis.gameBoot=boot;',ctx);
const gameBoot=ctx.gameBoot;
test('Gold and Rainbow use the exact upgrade rates across food rarities and ignore luck', () => {
 const ratesByWeather={
   gold:{common:.20,uncommon:.15,rare:.10,epic:.075,legendary:.05,mythic:.025},
   rainbow:{common:.15,uncommon:.10,rare:.075,epic:.05,legendary:.025,mythic:.01},
 };
 for(const boosted of [false,true]) {
   const g=gameBoot();
   if(boosted){g.save.bento.opened=100000;g.save.activePotions.luck={endsAt:Date.now()+60000,stacks:5};}
   for(const weather of ['gold','rainbow']) {
     const rates=ratesByWeather[weather];
     for(const base of Object.values(g.tierByName).filter(t=>!t.isGolden&&!t.isShiny&&!t.isShadow)) {
       const chance=rates[base.rarity];assert.ok(chance);
       for(const roll of [0,chance-1e-9,chance,.999999]) {
         g.math.random=()=>roll;
         const food=g.applyFoodWeather(base,weather);
         assert.equal(food.name,roll<chance?`${weather==='gold'?'Golden':'Rainbow'} ${base.name}`:base.name);
         assert.equal(food.rarity,base.rarity);
       }
     }
     for(const [rarity,chance] of Object.entries(rates)) {
       const base=Object.values(g.tierByName).find(t=>t.rarity===rarity&&!t.isGolden&&!t.isShiny&&!t.isShadow);
       let converted=0;
       for(let n=0;n<2000;n++){g.math.random=()=> (n+.5)/2000;if(g.applyFoodWeather(base,weather).name!==base.name)converted++;}
       assert.equal(converted,chance*2000,`${weather} ${rarity}`);
     }
   }
   g.math.random=()=>0;
   assert.equal(g.applyFoodWeather(g.tierByName.Peanut,'clear').name,'Peanut');
   for(const name of ['Rainbow Peanut','Shadow Peanut'])for(const weather of ['gold','rainbow'])assert.equal(g.applyFoodWeather(g.tierByName[name],weather).name,name);
   assert.equal(g.applyFoodWeather(g.tierByName['Golden Peanut'],'gold').name,'Golden Peanut');
   assert.equal(g.applyFoodWeather(g.tierByName['Golden Peanut'],'rainbow').name,'Rainbow Peanut');
 }
});
test('weather is captured for each earned food, survives expiration, banks and discovers on manual end or death for every role', () => {
 for(const role of [null,'host','guest']) for(const death of [false,true]) {
   const g=gameBoot();g.state.running=true;g.state.player={tier:g.tierByName.Peanut};g.net.role=role;
   for(const weather of ['clear','gold','rainbow','gold']) {g.setWeather(weather);g.awardRunFood();}
   g.setWeather('clear');g.math.random=()=>0;g.endRun(death);
   assert.equal(g.save.inventory['Golden Peanut'],2);
   assert.equal(g.save.inventory['Rainbow Peanut'],1);
   assert.equal(g.save.discovered['Golden Peanut'],true);assert.equal(g.save.discovered['Rainbow Peanut'],true);
   const saved=g.readStoredSave();
   assert.equal(saved.inventory['Golden Peanut'],2);assert.equal(saved.inventory['Rainbow Peanut'],1);
   const before=JSON.stringify(saved.inventory);g.endRun(death);assert.equal(JSON.stringify(g.save.inventory),before);
 }
});
test('weather leaves Bento contents and non-weather run foods unchanged', () => {
 const g=gameBoot();g.setWeather('rainbow');g.math.random=()=>0;
 g.save.bento.ready=1;g.save.bento.readyTypes=['normal'];g.openBento();
 assert.ok(Object.keys(g.save.inventory).every(n=>!n.startsWith('Rainbow ')&&!n.startsWith('Golden ')));
 g.setWeather('clear');g.awardRunFood();g.setWeather('rainbow');assert.equal(g.bankPendingFoods()[0],'Peanut');
});


const flush=()=>new Promise(resolve=>setImmediate(resolve));
test('all mutation weather overrides share end times and leave the half-hour clock unchanged',async()=>{
 for(const type of types){
   const start=noon+6*60000,event={id:'shared-'+type,type,startsAt:start,endsAt:start+duration};
   const g=boot(start,()=>({ok:true,json:async()=>event}));await flush();
   assert.equal(g.api.current(),type);assert.equal(g.elements.get('weather-countdown').textContent,'Event ends in 5:00');
   assert.equal(g.requests[0].url,'weather-event.json');assert.equal(g.requests[0].options.cache,'no-store');
   g.setTime(start+60000);await g.sync();assert.equal(g.api.current(),type);
   g.setTime(event.endsAt);g.tick();assert.equal(g.api.current(),'clear');
   assert.equal(g.elements.get('weather-countdown').textContent,'Next event in 19:00');
   g.setTime(noon+interval);g.tick();assert.ok(types.includes(g.api.current()));
   assert.equal(g.elements.get('weather-countdown').textContent,'Event ends in 5:00');
 }
});
test('live events arrive on open pages, invalid or failed feeds do not extend them',async()=>{
 const start=noon+6*60000,event={id:'live',type:'gold',startsAt:start,endsAt:start+duration};let data=null,fail=false;
 const g=boot(start,()=>{if(fail)throw Error('offline');return {ok:true,json:async()=>data};});await flush();
 assert.equal(g.api.current(),'clear');data=event;await g.sync();assert.equal(g.api.current(),'gold');
 data={...event,type:'clear'};await g.sync();assert.equal(g.api.current(),'gold');
 data={...event,endsAt:event.endsAt+1};await g.sync();assert.equal(g.api.current(),'gold');
 fail=true;g.setTime(event.endsAt-1000);await g.sync();g.tick();assert.match(g.elements.get('weather-countdown').textContent,/0:01/);
 g.setTime(event.endsAt);g.tick();assert.equal(g.api.current(),'clear');
});
test('future and expired shared overrides do not block scheduled events or restart on reload',async()=>{
 const event={id:'future',type:'gold',startsAt:noon+6*60000,endsAt:noon+9*60000};const feed=()=>({ok:true,json:async()=>event});
 const g=boot(noon,feed);await flush();assert.equal(g.api.current(),boot(noon).api.current());
 g.setTime(event.startsAt);g.tick();assert.equal(g.api.current(),'gold');
 const expired=boot(event.endsAt,feed);await flush();assert.equal(expired.api.current(),'clear');
 const next=boot(noon+interval,feed);await flush();assert.equal(next.api.current(),boot(noon+interval).api.current());
});

test('Shadow food odds match the requested rates across rarities, upgrade all lower versions and bank after expiry',()=>{
 const g=gameBoot(),rates={common:.05,uncommon:.025,rare:.02,epic:.01,legendary:.005,mythic:.001};
 for(const base of Object.values(g.tierByName).filter(t=>!t.isGolden&&!t.isShiny&&!t.isShadow))for(const prefix of ['','Golden ','Rainbow ']){
   const original=g.tierByName[prefix+base.name];const chance=rates[base.rarity];
   for(const roll of [0,chance-1e-9,chance,.999999]){g.math.random=()=>roll;assert.equal(g.applyFoodWeather(original,'shadow').name,roll<chance?'Shadow '+base.name:original.name);}
 }
 g.math.random=()=>0;assert.equal(g.applyFoodWeather(g.tierByName['Shadow Peanut'],'shadow').name,'Shadow Peanut');
 g.state.running=true;g.state.player={tier:g.tierByName.Peanut};g.setWeather('shadow');g.awardRunFood();g.setWeather('clear');g.endRun();
 assert.equal(g.save.inventory['Shadow Peanut'],1);assert.equal(g.save.discovered['Shadow Peanut'],true);assert.equal(g.save.diamonds,1);
});


const cloverWeatherRates={
 gold:{common:.20,uncommon:.15,rare:.10,epic:.075,legendary:.05,mythic:.025},
 rainbow:{common:.15,uncommon:.10,rare:.075,epic:.05,legendary:.025,mythic:.01},
 shadow:{common:.05,uncommon:.025,rare:.02,epic:.01,legendary:.005,mythic:.001},
};
const cloverRarities=['common','uncommon','rare','epic','legendary','mythic','godly'];
const weatherPrefix={gold:'Golden ',rainbow:'Rainbow ',shadow:'Shadow '};
test('every Clover rarity preserves exact Gold, Rainbow and Shadow weather upgrade odds for every base food',()=>{
 for(const cloverRarity of cloverRarities){
  const g=gameBoot(),key=`${cloverRarity}:clover`;g.save.relics.items[key]=100;g.save.relics.equipped=key;g.state.running=true;g.state.runRelicKey=key;
  g.save.bento.opened=100000;g.save.activePotions.luck={endsAt:Date.now()+60000,stacks:5};
  assert.ok(g.totalLuckBonus()>g.permanentLuckBonus(),'Clover food luck is active during the checks');
  const bases=Object.values(g.tierByName).filter(food=>!food.isGolden&&!food.isShiny&&!food.isShadow);
  for(const [weather,rates]of Object.entries(cloverWeatherRates))for(const base of bases){
   const chance=rates[base.rarity];assert.ok(chance);
   for(const roll of [0,chance-1e-10,chance,.999999]){
    let calls=0;g.math.random=()=>{calls++;return roll;};
    const food=g.applyFoodWeather(base,weather);
    assert.equal(food.name,roll<chance?weatherPrefix[weather]+base.name:base.name,`${cloverRarity} Clover, ${weather}, ${base.name}, ${roll}`);
    assert.equal(calls,1,'weather uses one independent upgrade roll');
   }
  }
 }
});
test('Clover cannot boost weather upgrades when run foods bank after event expiry or death',()=>{
 for(const cloverRarity of cloverRarities)for(const weather of Object.keys(cloverWeatherRates))for(const success of [false,true]){
  const g=gameBoot(),key=`${cloverRarity}:clover`,base=g.tierByName.Peanut,chance=cloverWeatherRates[weather].common;
  g.save.relics.items[key]=1;g.save.relics.equipped=key;g.state.runRelicKey=key;
  // endRun clears running before banking; the earned weather is preserved separately.
  g.state.running=false;g.state.foodsEarned=1;g.state.foodWeather=[weather];g.setWeather('clear');
  g.setPull(()=>base);let calls=0;g.math.random=()=>{calls++;return success?chance-1e-10:chance;};
  const banked=g.bankPendingFoods();assert.deepEqual(Array.from(banked),[success?weatherPrefix[weather]+'Peanut':'Peanut']);assert.equal(calls,1);
  assert.equal(g.save.relics.equipped,key);assert.equal(g.save.relics.items[key],1);
 }
});

const eventEpoch = 1000000000000;
test('all event bonuses require entry during the event and a finish within the inclusive 30-second grace period', () => {
 for (const type of types) for (const role of [null, 'host', 'guest']) for (const died of [false, true]) {
  for (const [startOffset, endOffset, eligible] of [[-1, 2000, false], [1, 2000, true], [0, 330000, true], [1, 330001, false]]) {
   const g = gameBoot();
   g.state.running = true; g.net.role = role; g.state.player = {tier:g.tierByName.Peanut};
   g.state.runStartedAtEpoch = eventEpoch + startOffset;
   g.setWeather(type);
   for (let n = 0; n < 25; n++) g.awardRunFood();
   g.setTime(eventEpoch + endOffset); if (endOffset >= 300000) g.setWeather('clear');
   let upgrades = 0; g.math.random = () => eligible && ['gold','rainbow','shadow'].includes(type) && upgrades++ < 25 ? 0 : .9; g.setPull(() => g.tierByName.Peanut);
   const before = g.save.inventory.Peanut;
   g.endRun(died);
   assert.equal(g.save.diamonds, type === 'triple-diamonds' && eligible ? 75 : 25, `${type}, ${startOffset}, ${endOffset}`);
   const prefix = {gold:'Golden ', rainbow:'Rainbow ', shadow:'Shadow '}[type];
   if (prefix && eligible) assert.equal(g.save.inventory[prefix+'Peanut'], 25);
   else assert.equal(g.save.inventory.Peanut - before, type === 'double-foods' && eligible ? 50 : 25);
   assert.equal(g.save.bento.locked, type === 'bento-frenzy' && eligible ? 2 : 1);
   assert.equal(g.save.bestRun, 25);
  }
 }
});
test('later events cannot affect an older run', () => {
 for (const type of types) {
  const g = gameBoot(); g.state.running = true; g.state.player = {tier:g.tierByName.Peanut};
  g.setEventStart(eventEpoch + 900000); g.setTime(eventEpoch + 901000); g.setWeather(type);
  for (let n = 0; n < 25; n++) g.awardRunFood();
  assert.ok(g.state.foodWeather.every(weather => weather === 'clear'));
  g.math.random = () => .9; g.endRun();
  assert.equal(g.save.inventory.Peanut, 26); assert.equal(g.save.diamonds, 25); assert.equal(g.save.bento.locked, 1);
 }
});
test('captured windows prevent another event of the same type from extending old rewards', () => {
 for (const type of types) {
  const g = gameBoot(); g.state.running = true; g.state.player = {tier:g.tierByName.Peanut}; g.setWeather(type);
  for (let n = 0; n < 25; n++) g.awardRunFood();
  g.setEventStart(eventEpoch + 900000); g.setTime(eventEpoch + 901000);
  g.math.random = () => .9; g.endRun();
  assert.equal(g.save.inventory.Peanut, 26); assert.equal(g.save.diamonds, 25); assert.equal(g.save.bento.locked, 1);
 }
});
test('weather exposes the exact scheduled and shared event windows for run eligibility', async () => {
 const scheduled = boot(noon + 1000).api.event();
 assert.equal(scheduled.startsAt, noon); assert.equal(scheduled.endsAt, noon + duration);
 const event = {id:'timing-window',type:'gold',startsAt:noon+360000,endsAt:noon+540000};
 const shared = boot(event.startsAt+1000, () => ({ok:true,json:async()=>event})); await flush();
 assert.equal(shared.api.event().startsAt, event.startsAt); assert.equal(shared.api.event().endsAt, event.endsAt);
});

test('personal weather changes only the buyer visuals and leaves the shared clock and other players unchanged',()=>{
 const a=boot(noon+600000),b=boot(noon+600000);let personal='shadow';
 a.api.setPersonalWeather(()=>personal);
 assert.equal(a.elements.get('weather-effects').dataset.weather,'shadow');
 assert.equal(b.elements.get('weather-effects').dataset.weather,'clear');
 assert.equal(a.api.current(),'clear');assert.equal(a.api.event().nextRoll,b.api.event().nextRoll);
 personal=null;a.tick();assert.equal(a.elements.get('weather-effects').dataset.weather,'clear');
});
test('retired event feeds are ignored while explicit three-minute Shadow still works',async()=>{
 const start=noon+600000;
 for(const type of ['double-foods','triple-diamonds','bento-frenzy','shadow']){
  const g=boot(start,()=>({ok:true,json:async()=>({id:type,type,startsAt:start,endsAt:start+180000})}));await flush();
  assert.equal(g.api.current(),type==='shadow'?'shadow':'clear');
  g.setTime(start+180000);g.tick();assert.equal(g.api.current(),'clear');
 }
});
