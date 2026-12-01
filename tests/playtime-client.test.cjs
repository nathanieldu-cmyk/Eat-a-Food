const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {setup}=require('./helpers/playtime.cjs');
const source=fs.readFileSync(path.resolve(__dirname,'../playtime.js'),'utf8');
async function boot(options={}) {
  const backend=options.backend||await setup(),local=options.local||new Map();
  const state={ready:true,entered:true,running:false,focused:true,hidden:false,...options.state};
  const elements=new Map(),events={},timers=new Map(),pending=new Set();let clock=0,cookie='',observer;
  const network={failAfterAcceptOnce:false};
  function element(id) {if(!elements.has(id))elements.set(id,{checked:true,disabled:false,textContent:'',open:false,events:{},classList:{contains:()=>state.entered},addEventListener(name,fn){this.events[name]=fn;}});return elements.get(id);}
  async function fetchApi(url,options={}) {
    const task=(async()=>{
      const response=await backend.raw(new Request(new URL(url,'https://game.test'),{method:options.method||'GET',headers:{cookie,origin:'https://game.test',...options.headers},body:options.body}));
      const set=response.headers.get('set-cookie');if(set)cookie=set.split(';')[0];
      if(network.failAfterAcceptOnce && options.method==='POST' && typeof options.body==='string' && options.body.includes('heartbeat')) {network.failAfterAcceptOnce=false;throw Error('response lost');}
      return response;
    })();pending.add(task);task.then(()=>pending.delete(task),()=>pending.delete(task));return task;
  }
  const context={window:{GameTutorialApi:{snapshot:()=>({ready:state.ready,running:state.running})},addEventListener(name,fn){events[name]=fn;}},document:{get hidden(){return state.hidden;},hasFocus:()=>state.focused,getElementById:element,addEventListener(name,fn){events[name]=fn;}},performance:{now:()=>clock},fetch:fetchApi,localStorage:{getItem:key=>local.get(key)??null,setItem:(key,value)=>local.set(key,value)},navigator:{sendBeacon(url,body){fetchApi(url,{method:'POST',body}).catch(()=>{});return true;}},Blob,Intl,Date,MutationObserver:class{constructor(fn){observer=fn;}observe(){}},setInterval(fn,ms){timers.set(ms,fn);}};
  vm.runInNewContext(source,context);
  async function drain(){for(let i=0;i<5;i++){await Promise.allSettled([...pending]);await new Promise(resolve=>setImmediate(resolve));}}
  await drain();
  return {backend,state,elements,element,events,local,network,drain,
    async advance(ms){for(let spent=0;spent<ms;spent+=1000){clock+=1000;backend.advance(1000);timers.get(1000)();if(clock%60000===0){await timers.get(60000)();await drain();}}},
    async flush(){await timers.get(60000)();await drain();},
    async openSettings(){element('settings-dialog').open=true;observer();await drain();},
  };
}
test('client records focused playtime with no Settings UI or public statistics requests',async()=>{
  const g=await boot();await g.advance(60000);
  const report=await g.backend.stats();assert.equal(report.totalMs,60000);assert.equal(report.overview.visits,1);
  assert.deepEqual([...g.elements.keys()],['overlay']);
  assert.doesNotMatch(source,/player-hours|settings-dialog|action=stats/);
});
test('loading, the welcome screen, hidden tabs and unfocused windows do not accumulate playtime',async()=>{
  const g=await boot({state:{ready:false,entered:false}});await g.advance(60000);assert.equal((await g.backend.stats()).totalMs,0);
  g.state.ready=true;await g.advance(60000);assert.equal((await g.backend.stats()).totalMs,0);
  g.state.entered=true;g.events.focus();await g.advance(60000);assert.equal((await g.backend.stats()).totalMs,60000);
  g.state.hidden=true;g.events.visibilitychange();await g.drain();await g.advance(60000);assert.equal((await g.backend.stats()).totalMs,60000);
  g.state.hidden=false;g.state.focused=false;g.events.focus();await g.advance(60000);assert.equal((await g.backend.stats()).totalMs,60000);
});
test('the existing owner-device exclusion persists after the Settings controls are removed',async()=>{
  const local=new Map([['eatAFoodPlaytimeIncluded','false']]);const g=await boot({local});
  await g.advance(120000);const report=await g.backend.stats();assert.equal(report.totalMs,0);assert.equal(report.overview.visits,0);
  assert.equal(g.local.get('eatAFoodPlaytimeIncluded'),'false');assert.equal(g.elements.size,0);
});
test('a visible welcome screen records a visit without adding playtime',async()=>{
  const g=await boot({state:{ready:false,entered:false}});await g.advance(60000);
  const report=await g.backend.stats();assert.equal(report.totalMs,0);assert.equal(report.overview.uniquePlayers,1);assert.equal(report.overview.visits,1);assert.equal(report.overview.engagedPlayers,0);
});
test('a background tab records no visits until it becomes visible and focused',async()=>{
  const g=await boot({state:{hidden:true,focused:false}});await g.advance(60000);assert.equal((await g.backend.stats()).overview.visits,0);
  g.state.hidden=false;g.state.focused=true;g.events.focus();await g.drain();assert.equal((await g.backend.stats()).overview.visits,1);
});
test('a lost acknowledgement is retried without adding the same time twice',async()=>{
  const g=await boot();g.network.failAfterAcceptOnce=true;await g.advance(60000);
  assert.equal((await g.backend.stats()).totalMs,60000);
  await g.advance(60000);await g.flush();assert.equal((await g.backend.stats()).totalMs,120000);
});
test('leaving a tab sends the final partial minute and duplicate beacons are harmless',async()=>{
  const g=await boot();await g.advance(10000);g.events.pagehide();await g.drain();
  assert.equal((await g.backend.stats()).totalMs,10000);
  g.events.pagehide();await g.drain();assert.equal((await g.backend.stats()).totalMs,10000);
});
