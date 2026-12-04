const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'bento-opening.js'),'utf8');
function boot(reducedMotion=false){
 const window={};vm.runInNewContext(source,{window});let clock=0,id=0;const timers=new Map(),states=[];
 const api=window.GameBentoOpeningController.createController(state=>states.push(state),{reducedMotion,schedule(fn,ms){const key=++id;timers.set(key,{at:clock+ms,fn});return key;},cancel:key=>timers.delete(key)});
 function advance(ms){const end=clock+ms;for(;;){const next=[...timers].sort((a,b)=>a[1].at-b[1].at).find(([,timer])=>timer.at<=end);if(!next)break;clock=next[1].at;timers.delete(next[0]);next[1].fn();}clock=end;}
 return {api,advance,states,timers};
}
const box=(type='normal')=>({type,foods:[{name:'Cheese',emoji:'🧀',rarity:'rare',odds:5000},{name:'Milk',emoji:'🥛',rarity:'epic',odds:100000},{name:'Rice',emoji:'🍚',rarity:'mythic',odds:100000000}]});
test('three cards emerge and flip sequentially before automatically returning to the shop',()=>{
 const g=boot();assert.equal(g.api.show([box()]),true);assert.equal(g.api.snapshot().phase,'opening');g.advance(800);assert.equal(g.api.snapshot().visible,1);assert.equal(g.api.snapshot().revealed,0);
 g.advance(1250);assert.equal(g.api.snapshot().revealed,1);g.advance(750);assert.equal(g.api.snapshot().visible,2);g.advance(1550+750);assert.equal(g.api.snapshot().visible,3);g.advance(1550+750);assert.equal(g.api.snapshot().phase,'complete');g.advance(1800);assert.equal(g.api.isOpen(),false);assert.equal(g.timers.size,0);
});
test('mixed box batches preserve order, exactly three foods per box, and display every earned box once',()=>{
 const g=boot();g.api.show([box('gold'),box('rainbow'),box()]);g.advance(30000);assert.deepEqual(g.states.filter(s=>s.phase==='opening').map(s=>s.box.type),['gold','rainbow','normal']);assert.equal(g.states.filter(s=>s.phase==='revealed').length,9);assert.equal(g.api.isOpen(),false);
});
test('closing cancels outstanding callbacks, rewards are never rerolled, and a later opening starts fresh',()=>{
 const g=boot(),data=box();g.api.show([data]);data.foods[0].name='changed';assert.equal(g.api.snapshot().box.foods[0].name,'Cheese');assert.equal(g.api.show([box()]),false);g.advance(800);g.api.close();const count=g.states.length;g.advance(10000);assert.equal(g.states.length,count);assert.equal(g.api.show([box('gold')]),true);g.advance(10000);assert.equal(g.api.isOpen(),false);
});
test('invalid batches never open and reduced motion still reveals every food then returns',()=>{
 const g=boot(true);for(const batch of [[],null,[{type:'bad',foods:box().foods}],[{type:'normal',foods:[]}],[{type:'normal',foods:[...box().foods.slice(0,2),{name:'bad',rarity:'common'}]}]])assert.equal(g.api.show(batch),false);
 g.api.show([box()]);g.advance(5000);assert.equal(g.states.filter(s=>s.phase==='revealed').length,3);assert.equal(g.api.isOpen(),false);
});
let harness=fs.readFileSync(path.join(__dirname,'bento.test.cjs'),'utf8').split('const thresholds =')[0];
harness=harness.replace('window: {}, Math: math, console,','window: {GameBentoOpening:{isOpen:()=>false,show:batch=>{shown.push(batch);return true;}}}, Math: math, console,').replace('const storage = new Map();','const shown=[];const storage = new Map();').replace('return { ...context.api, math, storage, elements };','return { ...context.api, math, storage, elements,shown };');
const ctx={require,__dirname,console};vm.runInNewContext(harness+'\nglobalThis.boot=boot;',ctx);
test('actual Bento opening saves all rewards once before animation and removes the luck counter from results',()=>{
 const g=ctx.boot();g.save.bento.ready=3;g.save.bento.readyTypes=['gold','rainbow','normal'];g.math.random=()=>0;g.openBento();assert.equal(g.save.bento.ready,0);assert.equal(g.save.bento.opened,3);assert.equal(g.shown.length,1);assert.deepEqual(Array.from(g.shown[0],b=>b.type),['gold','rainbow','normal']);for(const b of g.shown[0])assert.equal(b.foods.length,3);
 assert.equal(Object.values(g.save.inventory).reduce((a,b)=>a+b,0),10);assert.equal(g.readStoredSave().bento.opened,3);assert.doesNotMatch(g.elements.get('bento-results').innerHTML,/Luck \+/);g.openBento();assert.equal(g.shown.length,1);assert.equal(g.save.bento.opened,3);
});
test('Rare uses blue and Epic, Legendary, Mythic share the same reveal treatment; scene contains no currency controls',()=>{
 assert.match(source,/food.rarity === 'rare' \? 'rare' : 'epic'/);assert.doesNotMatch(source,/<button|diamond|displayedLuckPct/);
});
