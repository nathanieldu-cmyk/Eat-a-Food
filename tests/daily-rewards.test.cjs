const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{randomUUID,createHash,createDecipheriv}=require('node:crypto'),fs=require('node:fs'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),rules=require('../daily-data.js');
const core=import(pathToFileURL(path.join(root,'lib/daily-rewards.mjs')).href);
async function setup(){
  let clock=1000000000,queue=Promise.resolve();const rows=new Map();
  const store={async read(key){return structuredClone(rows.get(key)||null);},async update(key,change){const task=queue.then(()=>{const next=change(structuredClone(rows.get(key)||null));if(next!==null)rows.set(key,structuredClone(next));return structuredClone(rows.get(key)||null);});queue=task.catch(()=>{});return task;}};
  const {createDailyService,createDailyHandler}=await core;
  let service=createDailyService({store,now:()=>clock,random:()=>0});
  const active=async(user='user_test',sessionId=randomUUID())=>{await service.heartbeat(user,{sessionId,active:true});for(let i=0;i<rules.ACTIVE_MS/10000;i++){clock+=10000;await service.heartbeat(user,{sessionId,active:true});}};
  const handler=createDailyHandler({service,authenticate:async request=>request.headers.get('authorization')?.replace('Bearer ','')||null});
  return {rows,store,get service(){return service;},active,advance:ms=>clock+=ms,now:()=>clock,handler,restart(){service=createDailyService({store,now:()=>clock,random:()=>0});}};
}
test('the exact thirty-day schedule, milestone contents and unlimited reward match the requested balance',()=>{
  assert.deepEqual(rules.schedule,[100,200,{bento:1},300,500,{pack:'common',quantity:3},700,800,{pack:'uncommon',quantity:1},1000,1150,1300,{potion:'gold'},1500,1700,1850,{pack:'rare',quantity:1},2000,2250,2500,{potion:'rainbow'},2750,3000,3250,{pack:'epic',quantity:1},3500,3650,3800,4000,{potion:'shadow',diamonds:2500}].map(value=>typeof value==='number'?{diamonds:value}:value));
  assert.deepEqual(rules.rewardFor(31),{diamonds:1000});assert.deepEqual(rules.rewardFor(400),{diamonds:1000});
});
test('first claim has no waiting period but needs one server-measured minute in the tab',async()=>{
  const g=await setup(),first=await g.service.read('user_test');assert.equal(first.day,1);assert.equal(first.availableAt,g.now());
  await assert.rejects(g.service.claim('user_test',{requestId:randomUUID()}),/one minute/);
  const id=randomUUID();await g.service.heartbeat('user_test',{sessionId:id,active:true});g.advance(179999);
  const missed=await g.service.heartbeat('user_test',{sessionId:id,active:true});assert.equal(missed.activeMs,0);
  await g.active();const claimed=await g.service.claim('user_test',{requestId:randomUUID()});assert.equal(claimed.receipt.reward.diamonds,100);assert.equal(claimed.status.day,2);assert.equal(claimed.status.activeMs,0);
});
test('the one-minute requirement starts only after the twenty-two-hour wait ends',async()=>{
  const g=await setup();await g.active();const first=await g.service.claim('user_test',{requestId:randomUUID()});await g.service.acknowledge('user_test',first.receipt.id);
  await tabTime(g,60000);assert.equal((await g.service.read('user_test')).activeMs,0);
  g.advance(rules.WAIT_MS-60001);await assert.rejects(g.service.claim('user_test',{requestId:randomUUID()}),/counting down/);
  g.advance(1);assert.equal((await g.service.read('user_test')).activeMs,0);await assert.rejects(g.service.claim('user_test',{requestId:randomUUID()}),/one minute/);
  const sessionId=randomUUID();await tabTime(g,59999,sessionId);await assert.rejects(g.service.claim('user_test',{requestId:randomUUID()}),/one minute/);
  g.advance(1);await g.service.heartbeat('user_test',{sessionId,active:false,visible:true});
  const second=await g.service.claim('user_test',{requestId:randomUUID()});assert.equal(second.receipt.day,2);assert.equal(second.receipt.reward.diamonds,200);assert.equal(second.status.activeMs,0);assert.equal(second.status.availableAt,g.now()+rules.WAIT_MS);assert.equal(second.status.expiresAt,g.now()+rules.EXPIRE_MS);
});
test('forty-eight-hour boundary is inclusive and one millisecond later resets streak and tab requirement',async()=>{
  for(const late of [false,true]){const g=await setup();await g.active();const first=await g.service.claim('user_test',{requestId:randomUUID()});await g.service.acknowledge('user_test',first.receipt.id);
    g.advance(rules.EXPIRE_MS-rules.ACTIVE_MS);await g.active();g.advance(late?1:0);
    const status=await g.service.read('user_test');assert.equal(status.day,late?1:2);assert.equal(status.activeMs,late?0:rules.ACTIVE_MS);
    if(late){await assert.rejects(g.service.claim('user_test',{requestId:randomUUID()}),/one minute/);await g.active();}
    const next=await g.service.claim('user_test',{requestId:randomUUID()});assert.equal(next.receipt.day,late?1:2);assert.equal(next.receipt.sequence,2);
  }
});
test('logging in does not extend expiry and account progress survives new sessions, devices and service instances',async()=>{
  const g=await setup();await g.active();const first=await g.service.claim('user_test',{requestId:randomUUID()});await g.service.acknowledge('user_test',first.receipt.id);
  g.advance(40*3600000);const before=await g.service.read('user_test');g.restart();const after=await g.service.read('user_test');assert.equal(after.expiresAt,before.expiresAt);assert.equal(after.day,2);
  g.advance(9*3600000);assert.equal((await g.service.read('user_test')).day,1);assert.equal((await g.service.read('user_other')).day,1);
});
test('inactive observations, stale intervals and overlapping tabs cannot manufacture faster playtime',async()=>{
  const g=await setup(),a=randomUUID(),b=randomUUID();
  await g.service.heartbeat('user_test',{sessionId:a,active:false});g.advance(10000);assert.equal((await g.service.heartbeat('user_test',{sessionId:a,active:false})).activeMs,0);
  await g.service.heartbeat('user_test',{sessionId:a,active:true});await g.service.heartbeat('user_test',{sessionId:b,active:true});
  for(let i=0;i<9;i++){g.advance(10000);await Promise.all([g.service.heartbeat('user_test',{sessionId:a,active:true}),g.service.heartbeat('user_test',{sessionId:b,active:true})]);}
  assert.equal((await g.service.read('user_test')).activeMs,rules.ACTIVE_MS);
  const c=randomUUID();await g.service.heartbeat('user_test',{sessionId:c,active:true});g.advance(30000);assert.equal((await g.service.heartbeat('user_test',{sessionId:c,active:true})).activeMs,rules.ACTIVE_MS);
});
test('concurrent duplicate claims return one receipt; competing references cannot award twice',async()=>{
  const g=await setup();await g.active();const id=randomUUID();
  const replies=await Promise.all(Array.from({length:8},()=>g.service.claim('user_test',{requestId:id})));assert.ok(replies.every(row=>row.receipt.id===id&&row.receipt.sequence===1));
  await assert.rejects(g.service.claim('user_test',{requestId:randomUUID()}),/previous|saved reward/);
  await g.service.acknowledge('user_test',id);assert.equal((await g.service.claim('user_test',{requestId:id})).receipt.sequence,1);
});
test('all thirty days, free pack rolls and recurring days are stable and recoverable',async()=>{
  const g=await setup();for(let day=1;day<=32;day++){
    await g.active();const response=await g.service.claim('user_test',{requestId:randomUUID()});assert.equal(response.receipt.day,day);assert.deepEqual(response.receipt.reward,rules.rewardFor(day));
    if(response.receipt.reward.pack){assert.equal(response.receipt.results.length,response.receipt.reward.quantity);assert.ok(response.receipt.results.every(keys=>keys.length===3&&keys.every(key=>key===response.receipt.reward.pack+':spoon')));}
    g.restart();assert.equal((await g.service.read('user_test')).pending[0].id,response.receipt.id);await g.service.acknowledge('user_test',response.receipt.id);g.advance(rules.WAIT_MS);
  }
});
const relics=()=>{const c=vm.createContext({window:{},Math});vm.runInContext(fs.readFileSync(path.join(root,'relics.js'),'utf8'),c);return c.window.GameRelics;};
const account='a'.repeat(64),receipt=(day,sequence,extra={})=>({id:randomUUID(),account,day,sequence,reward:rules.rewardFor(day),...extra});
const save=()=>({diamonds:0,potions:{gold:0,rainbow:0,shadow:0},activePotions:{},bento:{ready:0,locked:0,readyTypes:[],lockedTypes:[]},relics:relics().emptySave(),dailyRewards:rules.empty()});
test('receipts survive reload without duplicate diamonds, potions or queued gifts',()=>{
  const s=save(),api=relics(),r=receipt(1,1);assert.equal(rules.applyReceipt(s,r,account,api),true);assert.equal(s.diamonds,100);
  s.dailyRewards=rules.normalize(JSON.parse(JSON.stringify(s.dailyRewards)),api);assert.equal(rules.applyReceipt(s,r,account,api),false);assert.equal(s.diamonds,100);
  assert.throws(()=>rules.applyReceipt(s,{...receipt(2,2),reward:{diamonds:999999}},account,api));
  assert.throws(()=>rules.applyReceipt(s,receipt(2,2),'b'.repeat(64),api));
  rules.applyReceipt(s,receipt(30,2),account,api);assert.equal(s.potions.shadow,1);assert.equal(s.diamonds,2600);assert.deepEqual(s.activePotions,{});
});
test('ready Bento safely waits behind a full inventory and fills the next free slot',()=>{
  const s=save();s.bento.locked=5;s.bento.lockedTypes=Array(5).fill('normal');rules.applyReceipt(s,receipt(3,1),account,relics());assert.equal(s.dailyRewards.bentos,1);assert.equal(s.bento.ready,0);
  s.bento.locked--;s.bento.lockedTypes.pop();assert.equal(rules.fillBentos(s),1);assert.equal(s.bento.ready,1);assert.equal(s.dailyRewards.bentos,0);assert.deepEqual(s.bento.readyTypes,['normal']);assert.equal(rules.fillBentos(s),0);
});
test('three free Common packs preserve nine rolled relics until opened and never charge diamonds',()=>{
  const s=save(),api=relics(),results=Array.from({length:3},()=>Array(3).fill('common:spoon'));
  rules.applyReceipt(s,receipt(6,1,{results}),account,api);assert.equal(s.dailyRewards.packs.length,1);assert.equal(s.relics.items['common:spoon']||0,0);
  s.dailyRewards=rules.normalize(JSON.parse(JSON.stringify(s.dailyRewards)),api);assert.deepEqual(rules.openPacks(s,api).results,results);assert.equal(s.relics.items['common:spoon'],9);assert.equal(s.diamonds,0);assert.equal(rules.openPacks(s,api),null);
});
test('handler requires account authentication, permitted origins and valid input',async()=>{
  const g=await setup(),make=(body,auth='user_test',origin='https://game.test')=>new Request('https://game.test'+rules.route,{method:body?'POST':'GET',headers:{...(auth?{Authorization:'Bearer '+auth}:{}),...(origin?{Origin:origin}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  for(const origin of ['https://eat-a-food.vercel.app','https://eat-a-food-eta.vercel.app']){const r=await g.handler(make(null,'user_test',origin));assert.equal(r.status,200);assert.equal(r.headers.get('Access-Control-Allow-Origin'),origin);}
  assert.equal((await g.handler(make(null,''))).status,401);assert.equal((await g.handler(make(null,'user_test','https://evil.test'))).status,403);
  assert.equal((await g.handler(make({action:'claim',requestId:randomUUID()},'user_test',null))).status,403);
  assert.equal((await g.handler(make({action:'heartbeat',active:true,sessionId:'bad'}))).status,400);
  assert.equal((await g.handler(make({action:'claim',requestId:randomUUID()}))).status,409);
});
test('new API responses are encrypted authenticated bytes, including their numeric rules',async()=>{
  const {encodeDaily}=await import(pathToFileURL(path.join(root,'lib/daily-codec.mjs')).href),data=await encodeDaily({diamonds:1500,schedule:rules.schedule}).arrayBuffer(),bytes=Buffer.from(data);
  assert.ok(!bytes.includes(Buffer.from('diamonds')));const key=createHash('sha256').update('eaf-client-daily-v1').digest();
  const decode=value=>{const decipher=createDecipheriv('aes-256-gcm',key,value.subarray(0,12));decipher.setAuthTag(value.subarray(-16));return JSON.parse(Buffer.concat([decipher.update(value.subarray(12,-16)),decipher.final()]));};
  assert.equal(decode(bytes).diamonds,1500);bytes[15]^=1;assert.throws(()=>decode(bytes));
});

test('the actual game receiver saves atomically before delivery and remains idempotent after recovery',()=>{
  const source=fs.readFileSync(path.join(root,'game.js'),'utf8'),start=source.indexOf('  window.GameDailyBridge = {'),end=source.indexOf('\n  window.GameGiveaway =',start),s=save();let fail=true,written;
  const noop=()=>{},context={save:s,saveReloading:false,window:{GameDailyModel:rules,GameRelics:relics(),GameSfx:{play:noop}},
    writeSave:next=>{if(fail)throw Error('Storage unavailable');written=structuredClone(next);return true;},renderDiamonds:noop,renderPotionStatus:noop,shopModal:{classList:{contains:()=>true}}};
  vm.runInNewContext(source.slice(start,end),context);const claim=receipt(1,1);
  assert.throws(()=>context.window.GameDailyBridge.receive(claim,account),/Storage unavailable/);assert.equal(s.diamonds,0);assert.equal(s.dailyRewards.sequence,0);
  fail=false;assert.equal(context.window.GameDailyBridge.receive(claim,account),true);assert.equal(written.diamonds,100);assert.equal(s.diamonds,100);
  assert.equal(context.window.GameDailyBridge.receive(claim,account),false);assert.equal(s.diamonds,100);
});

async function clientFor(g){
  const started=g.now(),timers=[],events={};
  function element(){const children=new Map();return {dataset:{},open:false,events:{},setAttribute(){},appendChild(){},replaceChildren(){},addEventListener(name,fn){this.events[name]=fn;},showModal(){this.open=true;},close(){this.open=false;},querySelector(selector){if(!children.has(selector))children.set(selector,element());return children.get(selector);}};}
  let focused=false,running=false;
  const nodes=[],created={},stage=element(),document={hidden:false,hasFocus:()=>focused,head:element(),body:element(),querySelector:()=>stage,createElement(tag){const node=element();created[tag]=node;nodes.push({tag,node});return node;},addEventListener(name,fn){events[name]=fn;}};
  const window={GameDailyModel:rules,GameDailyBridge:{snapshot:()=>({running,active:running,queuedBentos:0,packs:0}),clearControls(){},receive(){}},addEventListener(){}};
  const flush=()=>new Promise(resolve=>setImmediate(resolve));
  const clientContext=vm.createContext({window,document,location:{hostname:'127.0.0.1'},crypto:{randomUUID},performance:{now:()=>g.now()-started},setInterval:fn=>timers.push(fn),setTimeout,clearTimeout,AbortController,
    fetch:async(url,options)=>g.handler(new Request('https://game.test'+url,{method:options.method,headers:{Authorization:'Bearer user_test',Origin:'https://game.test',...(options.body?{'Content-Type':'application/json'}:{})},...(options.body?{body:options.body}:{})}))});
  vm.runInContext(fs.readFileSync(path.join(root,'reward-art.js'),'utf8'),clientContext);
  vm.runInContext(fs.readFileSync(path.join(root,'daily-rewards.js'),'utf8'),clientContext);
  created.minuteButton=nodes.find(row=>row.node.className==='daily-button minute-button').node;created.minuteDialog=nodes.find(row=>row.node.id==='minute-dialog').node;
  created.button=nodes.find(row=>row.node.className==='daily-button').node;created.dialog=nodes.find(row=>row.node.id==='daily-dialog').node;
  await flush();timers[0]();await flush();
  return {created,document,events,tick:async()=>{timers[0]();await flush();},flush,setRunning:()=>{focused=true;running=true;}};
}
test('the actual client counts an unfocused lobby and open menus for both timers and pauses hidden tabs',async()=>{
  const g=await setup();await seedRecurring(g);const {created,document,events,tick,flush,setRunning}=await clientFor(g);
  g.advance(8000);await tick();let value=await g.service.read('user_test');assert.equal(value.activeMs,8000);assert.equal(value.tabMs,8000);
  created.button.events.click();await flush();assert.equal(created.dialog.open,true);
  g.advance(8000);await tick();value=await g.service.read('user_test');assert.equal(value.activeMs,16000);assert.equal(value.tabMs,16000);
  document.hidden=true;events.visibilitychange();await flush();g.advance(16000);await tick();assert.equal((await g.service.read('user_test')).tabMs,16000);
  document.hidden=false;events.visibilitychange();await flush();g.advance(8000);await tick();assert.equal((await g.service.read('user_test')).tabMs,24000);
  created.dialog.close();setRunning();await tick();g.advance(8000);await tick();value=await g.service.read('user_test');assert.equal(value.activeMs,32000);assert.equal(value.tabMs,32000);
});
async function seedRecurring(g){await g.service.read('user_test');for(const[key,value]of g.rows)g.rows.set(key,{...value,day:30,lastClaimAt:g.now()-rules.WAIT_MS});}
async function tabTime(g,ms,sessionId=randomUUID()){
  await g.service.heartbeat('user_test',{sessionId,active:false,visible:true});
  while(ms>0){const delta=Math.min(10000,ms);g.advance(delta);await g.service.heartbeat('user_test',{sessionId,active:false,visible:true});ms-=delta;}
}
test('recurring rewards pay 1000 after one tab minute, then 1500 once at ten tab minutes without advancing the day or timers',async()=>{
  const g=await setup();await seedRecurring(g);await g.active();const base=await g.service.claim('user_test',{requestId:randomUUID()});
  assert.equal(base.receipt.day,31);assert.equal(base.receipt.reward.diamonds,1000);assert.equal(base.status.bonus.tabMs,60000);await g.service.acknowledge('user_test',base.receipt.id);
  await assert.rejects(g.service.bonus('user_test',{requestId:randomUUID()}),/ten minutes/);
  await tabTime(g,540000);const id=randomUUID(),bonus=await g.service.bonus('user_test',{requestId:id});assert.equal(bonus.receipt.reward.diamonds,1500);assert.equal(bonus.receipt.kind,'bonus');assert.equal(bonus.status.lastClaimAt,base.status.lastClaimAt);assert.equal(bonus.status.availableAt,base.status.availableAt);assert.equal(bonus.status.day,32);
  await g.service.acknowledge('user_test',id);assert.equal((await g.service.bonus('user_test',{requestId:id})).receipt.id,id);await assert.rejects(g.service.bonus('user_test',{requestId:randomUUID()}),/No ten-minute/);
  const s=save();rules.applyReceipt(s,base.receipt,base.status.account,relics());rules.applyReceipt(s,bonus.receipt,bonus.status.account,relics());assert.equal(s.diamonds,2500);assert.equal(rules.applyReceipt(s,bonus.receipt,bonus.status.account,relics()),false);
});
test('waiting ten visible tab minutes unlocks a single 2500 claim without gameplay',async()=>{
  const g=await setup();await seedRecurring(g);await tabTime(g,600000);assert.equal((await g.service.read('user_test')).activeMs,rules.ACTIVE_MS);
  const claimed=await g.service.claim('user_test',{requestId:randomUUID()});assert.equal(claimed.receipt.reward.diamonds,2500);assert.equal(claimed.receipt.full,true);assert.equal(claimed.status.bonus,null);
  const s=save();rules.applyReceipt(s,claimed.receipt,claimed.status.account,relics());assert.equal(s.diamonds,2500);
});
test('earned bonuses must be collected before the next daily claim and cannot be duplicated by concurrent requests',async()=>{
  const g=await setup();await seedRecurring(g);await g.active();const base=await g.service.claim('user_test',{requestId:randomUUID()});await g.service.acknowledge('user_test',base.receipt.id);
  await tabTime(g,540000);g.advance(rules.WAIT_MS-540000);await g.active();await assert.rejects(g.service.claim('user_test',{requestId:randomUUID()}),/bonus first/);
  const results=await Promise.allSettled([g.service.bonus('user_test',{requestId:randomUUID()}),g.service.bonus('user_test',{requestId:randomUUID()})]);assert.equal(results.filter(row=>row.status==='fulfilled').length,1);
});
test('overlapping visible tabs credit time once and expiration removes an unearned bonus',async()=>{
  const g=await setup();await seedRecurring(g);await g.active();const first=await g.service.claim('user_test',{requestId:randomUUID()});await g.service.acknowledge('user_test',first.receipt.id);
  const a=randomUUID(),b=randomUUID();await tabTime(g,0,a);await tabTime(g,0,b);g.advance(10000);await Promise.all([g.service.heartbeat('user_test',{sessionId:a,active:false,visible:true}),g.service.heartbeat('user_test',{sessionId:b,active:false,visible:true})]);
  const value=await g.service.read('user_test');assert.equal(value.tabMs,10000);assert.equal(value.bonus.tabMs,70000);g.advance(rules.EXPIRE_MS);const expired=await g.service.read('user_test');assert.equal(expired.day,1);assert.equal(expired.bonus,null);
});
test('older progress and uncollected 1500-diamond receipts migrate without losing their value',async()=>{
  const g=await setup();await g.service.read('user_test');for(const[key,value]of g.rows)g.rows.set(key,{...value,schema:1,activeMs:180000,tabMs:undefined,tabCreditThrough:undefined});const migrated=await g.service.read('user_test');assert.equal(migrated.activeMs,60000);assert.equal(migrated.tabMs,0);
  const s=save();rules.applyReceipt(s,{...receipt(31,1),reward:{diamonds:1500}},account,relics());assert.equal(s.diamonds,1500);
});

test('a storage retry crossing the ten-minute boundary cannot lose the extra 1500 diamonds',async()=>{
  const {createDailyService}=await core;const clock=1000000000;
  const value={schema:3,day:30,lastClaimAt:clock-rules.WAIT_MS,sequence:30,activeMs:60000,tabMs:590000,bonus:null,creditThrough:clock,tabCreditThrough:clock,sessions:{},receipts:[]};
  let saved;const store={async update(path,change){change(structuredClone(value));saved=change({...structuredClone(value),tabMs:600000});return saved;}};
  const service=createDailyService({store,now:()=>clock});const response=await service.claim('user_test',{requestId:randomUUID()});
  assert.equal(response.receipt.reward.diamonds,2500);assert.equal(saved.bonus,null);
});

test('one visible tab minute unlocks every daily reward without a run, at the exact boundary',async()=>{
 for(const recurring of [false,true]){const g=await setup();if(recurring)await seedRecurring(g);const sessionId=randomUUID();await tabTime(g,59999,sessionId);await assert.rejects(g.service.claim('user_test',{requestId:randomUUID()}),/one minute/);g.advance(1);await g.service.heartbeat('user_test',{sessionId,active:false,visible:true});const claimed=await g.service.claim('user_test',{requestId:randomUUID()});assert.equal(claimed.receipt.reward.diamonds,recurring?1000:100);}
});
test('legacy first-reward tab time is preserved',async()=>{
 const g=await setup();await g.service.read('user_test');for(const[key,value]of g.rows)g.rows.set(key,{...value,schema:2,activeMs:0,tabMs:60000});assert.equal((await g.service.read('user_test')).activeMs,60000);assert.equal((await g.service.claim('user_test',{requestId:randomUUID()})).receipt.reward.diamonds,100);
});

test('an interval crossing the twenty-two-hour boundary only counts the part after it',async()=>{
  const g=await setup();await g.active();const first=await g.service.claim('user_test',{requestId:randomUUID()});await g.service.acknowledge('user_test',first.receipt.id);
  g.advance(rules.WAIT_MS-5000);const sessionId=randomUUID();await tabTime(g,10000,sessionId);
  assert.equal((await g.service.read('user_test')).activeMs,5000);
  await tabTime(g,55000,sessionId);assert.equal((await g.service.claim('user_test',{requestId:randomUUID()})).receipt.day,2);
});
test('being hidden or offline when the wait ends gives no minute credit until returning to the tab',async()=>{
  const g=await setup();await g.active();const first=await g.service.claim('user_test',{requestId:randomUUID()});await g.service.acknowledge('user_test',first.receipt.id);
  const sessionId=randomUUID();await tabTime(g,0,sessionId);g.advance(rules.WAIT_MS+60000);
  assert.equal((await g.service.heartbeat('user_test',{sessionId,active:false,visible:false})).activeMs,0);
  await tabTime(g,0,sessionId);assert.equal((await g.service.read('user_test')).activeMs,0);
  await tabTime(g,30000,sessionId);await g.service.heartbeat('user_test',{sessionId,active:false,visible:false});g.advance(3600000);g.restart();
  await tabTime(g,30000);assert.equal((await g.service.claim('user_test',{requestId:randomUUID()})).receipt.day,2);
});
test('old pre-window time cannot unlock the next reward after migrating or after restart',async()=>{
  for(const remaining of [10000,-10000]){const g=await setup();await g.service.read('user_test');
    for(const[key,value]of g.rows)g.rows.set(key,{...value,schema:2,day:1,lastClaimAt:g.now()-rules.WAIT_MS+remaining,activeMs:60000,tabMs:600000});
    assert.equal((await g.service.read('user_test')).activeMs,0);g.restart();assert.equal((await g.service.read('user_test')).activeMs,0);
    if(remaining>0)g.advance(remaining);await tabTime(g,60000);assert.equal((await g.service.claim('user_test',{requestId:randomUUID()})).receipt.day,2);
  }
});
test('overlapping tabs cannot speed up the minute after the claim window opens',async()=>{
  const g=await setup();await seedRecurring(g);const a=randomUUID(),b=randomUUID();await tabTime(g,0,a);await tabTime(g,0,b);
  for(let i=0;i<6;i++){g.advance(10000);await Promise.all([g.service.heartbeat('user_test',{sessionId:a,active:false,visible:true}),g.service.heartbeat('user_test',{sessionId:b,active:false,visible:true})]);assert.equal((await g.service.read('user_test')).activeMs,(i+1)*10000);}
});

test('the client progress bar stays at zero during cooldown and starts at the opening boundary',async()=>{
  const g=await setup();await seedRecurring(g);for(const[key,value]of g.rows)g.rows.set(key,{...value,lastClaimAt:g.now()-rules.WAIT_MS+12000});
  const {created,tick}=await clientFor(g),progress=created.dialog.querySelector('progress'),copy=created.dialog.querySelector('[data-progress]');
  assert.equal(progress.value,0);assert.match(copy.textContent,/starts after the 22-hour wait/);
  g.advance(8000);await tick();assert.equal(progress.value,0);assert.equal((await g.service.read('user_test')).activeMs,0);
  g.advance(3000);await tick();assert.equal(progress.value,0);
  g.advance(2000);await tick();assert.equal(progress.value,1000);assert.match(copy.textContent,/0:59/);
  g.advance(3000);await tick();assert.equal(progress.value,4000);assert.equal((await g.service.read('user_test')).activeMs,4000);
});

test('the six minute milestones award the requested 2900 diamonds and one Uncommon Pack in total',async()=>{
  assert.deepEqual(rules.minuteSchedule,[{minutes:1,reward:{diamonds:50}},{minutes:5,reward:{diamonds:100}},{minutes:10,reward:{diamonds:250}},{minutes:15,reward:{diamonds:500}},{minutes:30,reward:{diamonds:1000}},{minutes:60,reward:{diamonds:1000,pack:'uncommon',quantity:1}}]);
  const g=await setup(),s=save(),api=relics(),sessionId=randomUUID();let elapsed=0;
  for(let index=0;index<rules.minuteSchedule.length;index++){
    const row=rules.minuteSchedule[index],target=row.minutes*60000;await tabTime(g,target-elapsed-1,sessionId);
    assert.equal((await g.service.read('user_test')).minutes.grants.length,0);
    g.advance(1);let state=await g.service.heartbeat('user_test',{sessionId,active:false,visible:true});const grant=state.minutes.grants[0];assert.equal(grant.milestone,index+1);
    const requestId=randomUUID(),response=await g.service.claimMinute('user_test',{requestId,grantId:grant.id});assert.deepEqual(response.receipt.reward,row.reward);
    assert.equal(rules.applyReceipt(s,response.receipt,state.account,api),true);assert.equal(rules.applyReceipt(s,response.receipt,state.account,api),false);
    await g.service.acknowledge('user_test',requestId);assert.equal((await g.service.read('user_test')).day,1);elapsed=target;
  }
  assert.equal(s.diamonds,2900);assert.equal(s.dailyRewards.packs.length,1);assert.equal(s.dailyRewards.packs[0].pack,'uncommon');assert.equal(s.dailyRewards.packs[0].results.length,1);
  const pack=rules.openPacks(s,api);assert.equal(pack.results[0].length,3);assert.equal(s.relics.items['uncommon:spoon'],3);assert.equal(s.diamonds,2900);
});
test('short tab switches pause minute time; more than one minute away resets only the continuous streak',async()=>{
  const g=await setup(),sessionId=randomUUID();await tabTime(g,70000,sessionId);
  await g.service.heartbeat('user_test',{sessionId,active:false,visible:false});g.advance(60000);
  let status=await g.service.heartbeat('user_test',{sessionId,active:false,visible:true});assert.equal(status.minutes.elapsedMs,70000);assert.equal(status.minutes.grants.length,1);
  await tabTime(g,10000,sessionId);await g.service.heartbeat('user_test',{sessionId,active:false,visible:false});g.advance(60001);
  status=await g.service.heartbeat('user_test',{sessionId,active:false,visible:true});assert.equal(status.minutes.elapsedMs,0);assert.equal(status.minutes.grants.length,1);
  await tabTime(g,60000,sessionId);assert.equal((await g.service.read('user_test')).minutes.grants.length,1);
});
test('minute rewards cannot be claimed early, claimed twice, or accelerated by overlapping tabs',async()=>{
  const g=await setup(),a=randomUUID(),b=randomUUID();let status=await g.service.read('user_test');
  await assert.rejects(g.service.claimMinute('user_test',{requestId:randomUUID(),grantId:status.minutes.cycle+':1'}),/not ready/);
  await tabTime(g,0,a);await tabTime(g,0,b);
  for(let i=0;i<6;i++){g.advance(10000);await Promise.all([g.service.heartbeat('user_test',{sessionId:a,active:false,visible:true}),g.service.heartbeat('user_test',{sessionId:b,active:false,visible:true})]);assert.equal((await g.service.read('user_test')).minutes.elapsedMs,(i+1)*10000);}
  const grant=(await g.service.read('user_test')).minutes.grants[0],id=randomUUID(),input={requestId:id,grantId:grant.id};
  const copies=await Promise.all(Array.from({length:5},()=>g.service.claimMinute('user_test',input)));assert.ok(copies.every(row=>row.receipt.id===id&&row.receipt.sequence===1));
  await g.service.acknowledge('user_test',id);assert.equal((await g.service.claimMinute('user_test',input)).receipt.id,id);
  await assert.rejects(g.service.claimMinute('user_test',{...input,requestId:randomUUID()}),/already been collected/);
  await assert.rejects(g.service.claimMinute('user_test',{requestId:id,grantId:grant.cycle+':2'}),/does not match/);
});
test('earned minute rewards survive daily claims, refresh, service restart, daily expiry, and the next 24-hour track',async()=>{
  const g=await setup();await tabTime(g,60000);let status=await g.service.read('user_test');const original=structuredClone(status.minutes.grants[0]),cycle=status.minutes.cycle;
  const daily=await g.service.claim('user_test',{requestId:randomUUID()});await g.service.acknowledge('user_test',daily.receipt.id);g.restart();status=await g.service.read('user_test');assert.equal(status.minutes.elapsedMs,60000);assert.equal(status.minutes.grants[0].id,original.id);
  g.advance(rules.MINUTE_CYCLE_MS-60000);status=await g.service.read('user_test');assert.equal(status.minutes.cycle,cycle+rules.MINUTE_CYCLE_MS);assert.equal(status.minutes.elapsedMs,0);assert.equal(status.minutes.grants[0].id,original.id);
  await tabTime(g,60000);status=await g.service.read('user_test');assert.equal(status.minutes.grants.length,2);assert.notEqual(status.minutes.grants[0].id,status.minutes.grants[1].id);
  g.advance(rules.EXPIRE_MS+1);g.restart();status=await g.service.read('user_test');assert.equal(status.day,1);assert.equal(status.minutes.grants.length,2);
  const response=await g.service.claimMinute('user_test',{requestId:randomUUID(),grantId:original.id});assert.equal(response.receipt.reward.diamonds,50);
});
test('hidden tabs, stale observations and client-supplied elapsed time cannot earn minute rewards',async()=>{
  const g=await setup(),sessionId=randomUUID();await g.service.heartbeat('user_test',{sessionId,active:false,visible:false,elapsedMs:3600000});g.advance(60000);
  let state=await g.service.heartbeat('user_test',{sessionId,active:false,visible:false,elapsedMs:3600000});assert.equal(state.minutes.elapsedMs,0);assert.equal(state.minutes.grants.length,0);
  await tabTime(g,10000,sessionId);g.advance(60001);state=await g.service.heartbeat('user_test',{sessionId,active:false,visible:true});assert.equal(state.minutes.elapsedMs,0);assert.equal(state.minutes.grants.length,0);
});
test('a minute claim leaves the daily cooldown, daily minute requirement and ten-minute bonus unchanged',async()=>{
  const g=await setup();await seedRecurring(g);await tabTime(g,60000);const base=await g.service.claim('user_test',{requestId:randomUUID()});await g.service.acknowledge('user_test',base.receipt.id);
  const before=await g.service.read('user_test'),grant=before.minutes.grants[0],claimed=await g.service.claimMinute('user_test',{requestId:randomUUID(),grantId:grant.id});
  for(const key of ['day','lastClaimAt','activeMs','availableAt','expiresAt','bonus'])assert.deepEqual(claimed.status[key],before[key]);
});
test('the minute claim API authenticates the account and rejects malformed references',async()=>{
  const g=await setup(),make=(body,user='user_test')=>new Request('https://game.test'+rules.route,{method:'POST',headers:{Origin:'https://game.test',...(user?{Authorization:'Bearer '+user}:{}),'Content-Type':'application/json'},body:JSON.stringify(body)});
  assert.equal((await g.handler(make({action:'minute-claim',requestId:randomUUID(),grantId:'unknown'},''))).status,401);
  assert.equal((await g.handler(make({action:'minute-claim',requestId:'bad',grantId:'unknown'}))).status,400);
  await tabTime(g,60000);const grant=(await g.service.read('user_test')).minutes.grants[0];assert.equal((await g.handler(make({action:'minute-claim',requestId:randomUUID(),grantId:grant.id},'user_other'))).status,409);
  assert.equal((await g.handler(make({action:'minute-claim',requestId:randomUUID(),grantId:grant.id}))).status,200);
});
test('the actual minute screen opens beside Daily Rewards and continues tracking beyond the first daily minute',async()=>{
  const g=await setup(),{created,tick,flush}=await clientFor(g),dialog=created.minuteDialog;
  created.minuteButton.events.click();await flush();assert.equal(dialog.open,true);assert.equal(created.dialog.open,false);
  for(let i=0;i<8;i++){g.advance(8000);await tick();}
  let status=await g.service.read('user_test');assert.equal(status.activeMs,60000);assert.equal(status.minutes.elapsedMs,64000);assert.equal(status.minutes.grants.length,1);
  assert.match(dialog.querySelector('[data-minute-grid]').innerHTML,/Uncommon Pack/);assert.match(dialog.querySelector('[data-minute-grid]').innerHTML,/1,000 diamonds/);
  assert.equal(dialog.querySelector('[data-minute-collect]').disabled,false);
  g.advance(8000);await tick();status=await g.service.read('user_test');assert.equal(status.minutes.elapsedMs,72000);
  created.button.events.click();await flush();assert.equal(dialog.open,false);assert.equal(created.dialog.open,true);
});
test('the minute screen preserves a sixty-second tab switch and resets after sixty seconds plus one millisecond',async()=>{
  const g=await setup(),{created,document,events,tick,flush}=await clientFor(g);
  for(let i=0;i<3;i++){g.advance(8000);await tick();}
  document.hidden=true;events.visibilitychange();await flush();g.advance(60000);
  document.hidden=false;events.visibilitychange();await flush();
  assert.equal((await g.service.read('user_test')).minutes.elapsedMs,24000);
  assert.equal(created.minuteDialog.querySelector('[data-minute-progress]').value,24000);
  document.hidden=true;events.visibilitychange();await flush();g.advance(60001);g.restart();
  document.hidden=false;events.visibilitychange();await flush();
  assert.equal((await g.service.read('user_test')).minutes.elapsedMs,0);
  assert.equal(created.minuteDialog.querySelector('[data-minute-progress]').value,0);
  g.advance(8000);await tick();assert.equal((await g.service.read('user_test')).minutes.elapsedMs,8000);
});
test('minute receipt validation rejects changed rewards and invalid pack contents',()=>{
  const s=save(),api=relics(),value={...receipt(1,1),kind:'minute',milestone:1,cycle:1000,reward:{diamonds:50}};
  assert.throws(()=>rules.applyReceipt(s,{...value,reward:{diamonds:5000}},account,api),/Invalid/);
  assert.throws(()=>rules.applyReceipt(s,{...value,milestone:7},account,api),/Invalid/);
  const hour={...value,milestone:6,reward:{diamonds:1000,pack:'uncommon',quantity:1},results:[['uncommon:missing','uncommon:missing','uncommon:missing']]};assert.throws(()=>rules.applyReceipt(s,hour,account,api),/Invalid/);assert.equal(s.diamonds,0);
});
