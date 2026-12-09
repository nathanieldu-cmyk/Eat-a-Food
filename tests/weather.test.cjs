const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {test} = require('node:test');
const root = path.resolve(__dirname, '..');
const interval = 1800000, duration = 300000;
const noon = Date.parse('2026-11-14T12:00:00-06:00');
const types = ['triple-diamonds','double-foods','bento-frenzy'];
const naturalTypes = types;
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

test('each half hour has one equal-probability reward event for exactly five minutes',()=>{
 const g=boot();for(let n=0;n<96;n++){const start=noon+n*interval;g.setTime(start-1);assert.equal(g.api.current(),'clear');g.setTime(start);g.tick();const type=g.api.current();assert.ok(types.includes(type));assert.equal(g.elements.get('weather-countdown').textContent,'Event ends in 5:00');g.setTime(start+duration-1);assert.equal(g.api.current(),type);g.setTime(start+duration);g.tick();assert.equal(g.api.current(),'clear');assert.equal(g.elements.get('weather-countdown').textContent,'Next event in 25:00');}
 for(const [roll,type]of [[0,types[0]],[1/3-1e-10,types[0]],[1/3,types[1]],[2/3-1e-10,types[1]],[2/3,types[2]],[.999999,types[2]]])assert.equal(g.api.typeForRoll(roll),type);
 const counts=Object.fromEntries(types.map(type=>[type,0]));for(let n=0;n<30000;n++)counts[g.api.typeForRoll((n+.5)/30000)]++;for(const type of types)assert.equal(counts[type],10000);
});
test('late arrivals, refreshes and visibility restoration share the same global clock without gameplay randomness',()=>{
 const a=boot(noon),b=boot(noon+60000);assert.equal(a.api.current(),b.api.current());assert.equal(a.rolls(),0);assert.equal(b.rolls(),0);a.setTime(noon+duration);a.events.visibilitychange();assert.equal(a.api.current(),'clear');a.setTime(noon+interval);a.windowEvents.pageshow();assert.equal(a.api.current(),boot(noon+interval).api.current());
});
const flush=()=>new Promise(resolve=>setImmediate(resolve));
test('Triple Diamonds displays its name, three-times reward and diamond weather visuals',async()=>{
 const start=noon+600000,g=boot(start,()=>({ok:true,json:async()=>({id:'triple',type:'triple-diamonds',startsAt:start,endsAt:start+duration})}));
 await flush();assert.equal(g.api.current(),'triple-diamonds');assert.equal(g.elements.get('weather-name').textContent,'💎 Triple Diamonds');assert.equal(g.elements.get('weather-detail').textContent,'3× diamonds from eligible run foods');assert.equal(g.elements.get('weather-effects').dataset.weather,'triple-diamonds');
});
test('valid five-minute shared events work, while retired types and invalid durations are rejected',async()=>{
 for(const type of [...types,'gold','rainbow','shadow','double-diamonds'])for(const length of [duration,180000,duration+1]){const start=noon+600000,g=boot(start,()=>({ok:true,json:async()=>({id:'feed',type,startsAt:start,endsAt:start+length})}));await flush();assert.equal(g.api.current(),types.includes(type)&&length===duration?type:'clear');g.setTime(start+length);g.tick();assert.equal(g.api.current(),'clear');}
});
test('personal potion visuals do not change the shared weather or other players',()=>{
 const a=boot(noon),b=boot(noon);let personal='shadow';a.api.setPersonalWeather(()=>personal);assert.equal(a.elements.get('weather-effects').dataset.weather,'shadow');assert.equal(a.api.current(),b.api.current());assert.notEqual(b.elements.get('weather-effects').dataset.weather,'shadow');personal=null;a.tick();assert.equal(a.elements.get('weather-effects').dataset.weather,a.api.current());
});
let harness=fs.readFileSync(path.join(__dirname,'bento.test.cjs'),'utf8').split('const thresholds =')[0];
harness=harness.replace('window: {}, Math: math, console,','window: {GameWeather:{current:()=>weather, event:()=>({type:weather,startsAt:eventStart,endsAt:eventStart+300000})}}, Date: class extends Date {static now(){return now;}}, Math: math, console,')
 .replace('function boot(saved) {','function boot(saved) {\n  let weather="clear", eventStart=1000000000000, now=eventStart+1000;')
 .replace('globalThis.api = { save, state, net,','state.runStartedAtEpoch=1000000000001; globalThis.api = { relics:window.GameRelics, setPull: fn => {pullFood=fn;}, awardRunFood, applyFoodWeather, save, state, net,')
 .replace('return { ...context.api, math, storage, elements };','return { ...context.api, math, storage, elements, setWeather:w=>{weather=w;}, setTime:n=>{now=n;}, setEventStart:n=>{eventStart=n;} };');
const ctx={require,__dirname,console};vm.runInNewContext(harness+'\nglobalThis.gameBoot=boot;',ctx);
const gameBoot=ctx.gameBoot;

const rates={gold:{common:.15,uncommon:.10,rare:.075,epic:.05,legendary:.025,mythic:.01},rainbow:{common:.10,uncommon:.075,rare:.05,epic:.025,legendary:.01,mythic:.005},shadow:{common:.05,uncommon:.04,rare:.02,epic:.01,legendary:.005,mythic:.001}};
const prefixes={gold:'Golden ',rainbow:'Rainbow ',shadow:'Shadow '};
test('all eighteen potion upgrade odds have exact boundaries independent of food luck and preserve better variants',()=>{
 for(const boosted of [false,true]){const g=gameBoot();if(boosted){g.save.bento.opened=100000;g.save.relics.items['mythic:clover']=1;g.state.runRelicKey='mythic:clover';}
 for(const [type,chances]of Object.entries(rates))for(const base of Object.values(g.tierByName).filter(t=>!t.isGolden&&!t.isShiny&&!t.isShadow))for(const roll of [0,chances[base.rarity]-1e-10,chances[base.rarity],.999999]){g.math.random=()=>roll;assert.equal(g.applyFoodWeather(base,type).name,roll<chances[base.rarity]?prefixes[type]+base.name:base.name);}
 g.math.random=()=>0;for(const type of Object.keys(rates))assert.equal(g.applyFoodWeather(g.tierByName['Shadow Peanut'],type).name,'Shadow Peanut');assert.equal(g.applyFoodWeather(g.tierByName['Rainbow Peanut'],'gold').name,'Rainbow Peanut');}
});
test('Double Foods doubles food and Triple Diamonds triples diamonds, banking each reward once',()=>{
 for(const type of types)for(const role of [null,'host','guest'])for(const died of [false,true]){const g=gameBoot();g.state.running=true;g.net.role=role;g.state.player={tier:g.tierByName.Peanut};g.setWeather(type);for(let n=0;n<3;n++)g.awardRunFood();g.math.random=()=>.2;g.endRun(died);assert.equal(g.save.inventory.Peanut,1+(type==='double-foods'?6:3));assert.equal(g.save.diamonds,type==='triple-diamonds'?9:3);assert.equal(g.save.bento.locked,type==='bento-frenzy'?1:0);g.endRun(died);assert.equal(g.save.diamonds,type==='triple-diamonds'?9:3);}
});
test('Frenzy doubles chance boundaries, preserves guaranteed counts and never doubles the actual box count',()=>{
 const g=gameBoot();for(const [foods,normal,frenzy]of [[1,.125,.25],[4,.125,.25],[5,.25,.5],[19,.25,.5]])for(const roll of [0,normal-1e-10,normal,frenzy-1e-10,frenzy,.999999]){g.math.random=()=>roll;assert.equal(g.rollRunBentoCount(foods,1),roll<normal?1:0);assert.equal(g.rollRunBentoCount(foods,2),roll<frenzy?1:0);}
 for(const [foods,guaranteed]of [[20,0],[25,1],[50,2],[500,6]])for(const roll of [0,.25,.499999,.5,.999999]){g.math.random=()=>roll;assert.equal(g.rollRunBentoCount(foods,2),guaranteed+(roll<.5?2:1));}
});
test('existing event entry and inclusive thirty-second banking grace apply to every new weather',()=>{
 const epoch=1000000000000;
 for(const type of types)for(const [start,end,eligible]of [[-1,2000,false],[1,2000,true],[0,330000,true],[1,330001,false]]){const g=gameBoot();g.state.running=true;g.state.runStartedAtEpoch=epoch+start;g.state.player={tier:g.tierByName.Peanut};g.setWeather(type);for(let n=0;n<3;n++)g.awardRunFood();g.setTime(epoch+end);if(end>=duration)g.setWeather('clear');g.math.random=()=>.2;g.endRun();assert.equal(g.save.inventory.Peanut,1+(eligible&&type==='double-foods'?6:3));assert.equal(g.save.diamonds,eligible&&type==='triple-diamonds'?9:3);assert.equal(g.save.bento.locked,eligible&&type==='bento-frenzy'?1:0);}
});
test('an older run cannot inherit a later event and shop Bento contents retain normal rarity odds during Frenzy',()=>{
 for(const type of types){const g=gameBoot();g.state.running=true;g.state.player={tier:g.tierByName.Peanut};g.setEventStart(1000000900000);g.setTime(1000000901000);g.setWeather(type);g.awardRunFood();g.math.random=()=>.9;g.endRun();assert.equal(g.save.inventory.Peanut,2);assert.equal(g.save.diamonds,1);}
 const g=gameBoot(),before=JSON.stringify(g.bentoRarityChances());g.setWeather('bento-frenzy');assert.equal(JSON.stringify(g.bentoRarityChances()),before);
});
