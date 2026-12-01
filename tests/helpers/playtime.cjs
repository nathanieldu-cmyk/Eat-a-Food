const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const core=import(pathToFileURL(path.resolve(__dirname,'../../lib/playtime.mjs')).href);
function memoryStore() {
  const visitors=new Map();let startedAt;
  return {visitors,async started(now){return startedAt??=now;},async readVisitor(id){return visitors.get(id)||null;},async updateVisitor(id,fn){const next=fn(visitors.get(id)||null);if(next!==null)visitors.set(id,next);return visitors.get(id)||null;},async totals(){return [...visitors.values()].reduce((sum,v)=>sum+(v.excluded?0:v.totalMs),0);}};
}
async function setup() {
  const {createPlaytimeHandler}=await core;const store=memoryStore();let clock=1000000000;
  const secret='test-only-secret-'.repeat(4),url='https://game.test/api/playtime';
  let handle=createPlaytimeHandler({store,secret,now:()=>clock});
  async function browser(cookie) {
    const response=await handle(new Request(url+'?action=session',{headers:cookie?{cookie}:{}}));assert.equal(response.status,200);
    const session=await response.json();cookie=response.headers.get('set-cookie').split(';')[0];
    return {cookie,session,post:async(body,origin='https://game.test')=>handle(new Request(url,{method:'POST',headers:{cookie,origin,'Content-Type':'application/json'},body:JSON.stringify({token:session.token,...body})}))};
  }
  return {store,url,browser,now:()=>clock,setTime:v=>{clock=v;},advance:ms=>{clock+=ms;},stats:async()=>{const response=await handle(new Request(url+'?action=stats'));assert.equal(response.status,200);return response.json();},restart:()=>{handle=createPlaytimeHandler({store,secret,now:()=>clock});},raw:request=>handle(request)};
}

module.exports={setup,core};
