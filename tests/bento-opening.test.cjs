const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'bento-opening.js'),'utf8');
function boot(reducedMotion=false){
 const window={};vm.runInNewContext(source,{window});let clock=0,id=0;const timers=new Map(),states=[];
 const api=window.GameBentoOpeningController.createController(state=>states.push(state),{reducedMotion,schedule(fn,ms){const key=++id;timers.set(key,{at:clock+ms,fn});return key;},cancel:key=>timers.delete(key)});
 function advance(ms){const end=clock+ms;for(;;){const next=[...timers].sort((a,b)=>a[1].at-b[1].at).find(([,timer])=>timer.at<=end);if(!next)break;clock=next[1].at;timers.delete(next[0]);next[1].fn();}clock=end;}
 return {api,advance,states,timers};
}
const box=(type='normal')=>({type,foods:[{name:'Cheese',emoji:'🧀',rarity:'rare',odds:5000},{name:'Milk',emoji:'🥛',rarity:'epic',odds:100000},{name:'Rice',emoji:'🍚',rarity:'mythic',odds:100000000}]});
test('one combined opening deals and reveals one food at a time with the live website’s original per-food timing',()=>{
 const g=boot();assert.equal(g.api.show([box()]),true);assert.equal(g.api.snapshot().phase,'opening');
 g.advance(1449);assert.equal(g.api.snapshot().visible,0);g.advance(1);assert.equal(g.api.snapshot().visible,1);assert.equal(g.api.snapshot().revealed,0);
 g.advance(1049);assert.equal(g.api.snapshot().revealed,0);g.advance(1);assert.equal(g.api.snapshot().revealed,1);
 g.advance(449);assert.equal(g.api.snapshot().visible,1);g.advance(1);assert.equal(g.api.snapshot().visible,2);
 g.advance(1549);assert.equal(g.api.snapshot().revealed,1);g.advance(1);assert.equal(g.api.snapshot().revealed,2);
 g.advance(450);assert.equal(g.api.snapshot().visible,3);g.advance(1550);assert.equal(g.api.snapshot().revealed,3);g.advance(450);assert.equal(g.api.snapshot().phase,'complete');g.advance(2200);assert.equal(g.api.isOpen(),false);assert.equal(g.timers.size,0);
});
test('mixed boxes share exactly one opening and preserve every food in ascending rarity order',()=>{
 const g=boot(),input=[box('gold'),box('rainbow'),box()];g.api.show(input);assert.equal(g.api.snapshot().total,3);assert.equal(g.api.snapshot().box.type,'rainbow');
 assert.deepEqual(Array.from(g.api.snapshot().box.foods,food=>food.rarity),['rare','rare','rare','epic','epic','epic','mythic','mythic','mythic']);
 g.advance(30000);assert.equal(g.states.filter(s=>s.phase==='opening').length,1);assert.equal(g.states.filter(s=>s.phase==='complete').length,1);assert.equal(g.states.filter(s=>s.phase==='revealed').length,9);assert.equal(g.states.filter(s=>s.phase==='back').length,9);assert.equal(g.api.isOpen(),false);
});
test('sorting uses ascending food odds within each rarity and leaves the earned batch unchanged',()=>{
 const g=boot(),data=box();data.foods=[{name:'Rare B',rarity:'rare',odds:5000},{name:'Rare A',rarity:'rare',odds:500},{name:'Epic A',rarity:'epic',odds:100}];const before=JSON.stringify(data);g.api.show([data]);assert.deepEqual(Array.from(g.api.snapshot().box.foods,food=>food.name),['Rare A','Rare B','Epic A']);assert.equal(JSON.stringify(data),before);
});
test('duplicate foods reveal once with their full batch quantity, without restarting the box animation',()=>{
 for(const count of [1,5,20]){const g=boot();g.api.show(Array.from({length:count},()=>box()));g.advance(120000);assert.equal(g.states.filter(s=>s.phase==='opening').length,1);assert.equal(g.states.filter(s=>s.phase==='revealed').length,3);assert.equal(g.api.snapshot().box.foodCount,count*3);assert.ok(g.api.snapshot().box.foods.every(food=>food.count===count));assert.equal(g.api.isOpen(),false);}
});
test('closing cancels outstanding callbacks, rewards are never rerolled, and a later opening starts fresh',()=>{
 const g=boot(),data=box();g.api.show([data]);data.foods[0].name='changed';assert.equal(g.api.snapshot().box.foods[0].name,'Cheese');assert.equal(g.api.show([box()]),false);g.advance(1450);g.api.close();const count=g.states.length;g.advance(10000);assert.equal(g.states.length,count);assert.equal(g.api.show([box('gold')]),true);g.advance(10000);assert.equal(g.api.isOpen(),false);
});
test('invalid batches never open and reduced motion still reveals every food then returns',()=>{
 const g=boot(true);for(const batch of [[],null,[{type:'bad',foods:box().foods}],[{type:'normal',foods:[]}],[{type:'normal',foods:[...box().foods.slice(0,2),{name:'bad',rarity:'common'}]}]])assert.equal(g.api.show(batch),false);
 g.api.show([box()]);g.advance(10000);assert.equal(g.states.filter(s=>s.phase==='revealed').length,3);assert.equal(g.api.isOpen(),false);
});
let harness=fs.readFileSync(path.join(__dirname,'bento.test.cjs'),'utf8').split('const thresholds =')[0];
harness=harness.replace('window: {}, Math: math, console,','window: {GameBentoOpening:{isOpen:()=>false,show:batch=>{shown.push(batch);return true;}}}, Math: math, console,').replace('const storage = new Map();','const shown=[];const storage = new Map();').replace('return { ...context.api, math, storage, elements };','return { ...context.api, math, storage, elements,shown };');
const ctx={require,__dirname,console};vm.runInNewContext(harness+'\nglobalThis.boot=boot;',ctx);
test('actual Bento opening saves all rewards once before animation and removes the luck counter from results',()=>{
 const g=ctx.boot();g.save.bento.ready=3;g.save.bento.readyTypes=['gold','rainbow','normal'];g.math.random=()=>0;g.openBento();assert.equal(g.save.bento.ready,0);assert.equal(g.save.bento.opened,3);assert.equal(g.shown.length,1);assert.deepEqual(Array.from(g.shown[0],b=>b.type),['gold','rainbow','normal']);for(const b of g.shown[0]){assert.equal(b.foods.length,3);assert.ok(b.foods.every(food=>food.variant===b.type));}
 assert.equal(Object.values(g.save.inventory).reduce((a,b)=>a+b,0),10);assert.equal(g.readStoredSave().bento.opened,3);assert.doesNotMatch(g.elements.get('bento-results').innerHTML,/Luck \+/);g.openBento();assert.equal(g.shown.length,1);assert.equal(g.save.bento.opened,3);
});
test('rarities share reveal motion while Legendary and Mythic override the blue and purple backgrounds; no currency controls',()=>{
 assert.match(source,/food.rarity === 'rare' \? 'rare' : 'epic'/);assert.doesNotMatch(source,/diamond|displayedLuckPct/);
});

test('Legendary is yellow and Mythic is red while both retain the Epic animation and sound',()=>{
 const css=fs.readFileSync(path.join(root,'style.css'),'utf8');
 assert.match(css,/data-rarity="legendary"[^}]+--card-fill: #f3c73b/);assert.match(css,/data-rarity="mythic"[^}]+--card-fill: #e7444b/);
 assert.match(source,/rarity === 'rare' \? 'bento-reference-rare' : 'bento-reference-epic'/);
});
test('Bento lifecycle pauses music, plays recorded cues once, cancels them and restores music on dismissal',()=>{
 const calls=[],timers=[],events={};let active;
 function element(tag='div') {const nodes=new Map();return {tagName:tag.toUpperCase(),children:[],hidden:false,inert:false,dataset:{},style:{setProperty(){}},classList:{toggle(){}},attributes:{},isConnected:true,
 setAttribute(k,v){this.attributes[k]=v;},appendChild(n){this.children.push(n);},replaceChildren(){this.children=[];},querySelector(q){if(!nodes.has(q))nodes.set(q,element());return nodes.get(q);},addEventListener(k,fn){this[k]=fn;},focus(){active=this;}};}
 const body=element('body'),app=element();body.appendChild(app);active=app;
 const document={body,createElement:element,get activeElement(){return active;},getElementById:()=>app};
 const window={GameMusic:{setPackOpening:value=>calls.push(['music',value])},GameSfx:{setPackOpening:(value,kind)=>calls.push(['sfx',value,kind]),prepareBento:()=>calls.push(['prepare']),play:(name,delay)=>{calls.push(['play',name,delay]);return()=>calls.push(['stop',name]);}},matchMedia:()=>({matches:false}),addEventListener:(name,fn)=>events[name]=fn};
 vm.runInNewContext(source,{document,window,setTimeout:(fn,ms)=>{timers.push(fn);return timers.length;},clearTimeout(){}});
 window.GameBentoOpening.show([box()]);assert.equal(app.inert,true);assert.deepEqual(calls.filter(c=>c[0]==='music'),[['music',true]]);assert.deepEqual(calls.filter(c=>c[0]==='play'),[['play','bento-reference-opening',0]]);
 timers.shift()();assert.equal(calls.at(-1)[1],'bento-reference-rare');while(timers.length)timers.shift()();assert.deepEqual(calls.filter(c=>c[0]==='play').map(c=>c[1]),['bento-reference-opening','bento-reference-rare','bento-reference-epic','bento-reference-epic']);const revealDelays=calls.filter(c=>c[0]==='play').slice(1).map(c=>c[2]);[0,0,0].forEach((expected,i)=>assert.ok(Math.abs(revealDelays[i]-expected)<1e-9,'full recorded sound starts when each card comes out'));assert.equal(app.inert,false);assert.deepEqual(calls.filter(c=>c[0]==='music'),[['music',true],['music',false]]);assert.deepEqual(calls.filter(c=>c[0]==='stop').map(c=>c[1]),['bento-reference-opening','bento-reference-rare','bento-reference-epic','bento-reference-epic']);
 window.GameBentoOpening.show([box()]);const dialog=body.children.at(-1);let stopped=false;
 events.keydown({key:'Tab',preventDefault(){},stopImmediatePropagation(){}});assert.equal(active,dialog.querySelector('.bento-opening-skip'),'keyboard can reach Skip Reveal');
 const playCount=calls.filter(c=>c[0]==='play').length;
 dialog.querySelector('.bento-opening-skip').click({stopPropagation(){stopped=true;}});
 assert.equal(stopped,true);assert.equal(window.GameBentoOpening.isOpen(),false);assert.equal(dialog.hidden,true);assert.equal(app.inert,false);assert.equal(active,app);assert.deepEqual(calls.filter(c=>c[0]==='music').at(-1),['music',false]);
 while(timers.length)timers.shift()();assert.equal(calls.filter(c=>c[0]==='play').length,playCount,'skipped foods cannot play queued sounds');

});

test('fifteen distinct foods still get fifteen separate charge/reveal pairs in sorted order',()=>{
 const g=boot();g.api.show(Array.from({length:5},(_,index)=>{const b=box();b.foods.forEach(food=>food.name+=' '+index);return b;}));g.advance(120000);
 assert.equal(g.states.filter(s=>s.phase==='opening').length,1);
 const charges=g.states.filter(s=>s.phase==='back'),reveals=g.states.filter(s=>s.phase==='revealed');assert.equal(charges.length,15);assert.equal(reveals.length,15);
 charges.forEach((s,i)=>{assert.equal(s.visible,i+1);assert.equal(s.revealed,i);});reveals.forEach((s,i)=>{assert.equal(s.visible,i+1);assert.equal(s.revealed,i+1);});
 assert.deepEqual(Array.from(reveals,s=>s.box.foods[s.revealed-1].rarity),[...Array(5).fill('rare'),...Array(5).fill('epic'),...Array(5).fill('mythic')]);
});

test('combined sorting preserves each food variant instead of applying the best box variant to all foods',()=>{
 const g=boot();g.api.show([box('gold'),box('rainbow'),box('normal')]);
 const foods=Array.from(g.api.snapshot().box.foods);assert.equal(g.api.snapshot().box.type,'rainbow');
 for(const rarity of ['rare','epic','mythic'])assert.deepEqual(foods.filter(food=>food.rarity===rarity).map(food=>food.variant),['gold','rainbow','normal']);
 const explicit=boot(),data=box('rainbow');data.foods[0].variant='normal';data.foods[1].variant='gold';explicit.api.show([data]);assert.deepEqual(Array.from(explicit.api.snapshot().box.foods,food=>food.variant),['normal','gold','rainbow']);
});

test('all identical foods across five boxes show one card with quantity fifteen',()=>{
 const g=boot(),input=Array.from({length:5},()=>({type:'normal',foods:Array.from({length:3},()=>({name:'Cheese',rarity:'rare',odds:5000,count:999}))}));
 g.api.show(input);assert.equal(g.api.snapshot().box.foods.length,1);assert.equal(g.api.snapshot().box.foods[0].count,15);assert.equal(g.api.snapshot().box.foodCount,15);g.advance(20000);assert.equal(g.states.filter(s=>s.phase==='back').length,1);assert.equal(g.states.filter(s=>s.phase==='revealed').length,1);assert.equal(input[0].foods[0].count,999);
});
test('Normal, Gold and Rainbow copies stay separate when the same food repeats',()=>{
 const g=boot();g.api.show(['normal','gold','rainbow','gold','normal'].map(type=>({type,foods:Array.from({length:3},()=>({name:'Cheese',rarity:'rare',odds:5000}))})));
 assert.deepEqual(Array.from(g.api.snapshot().box.foods,food=>[food.variant,food.count]),[['normal',6],['gold',6],['rainbow',3]]);
});
