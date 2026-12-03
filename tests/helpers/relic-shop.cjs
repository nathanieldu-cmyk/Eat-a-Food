const {pathToFileURL}=require('node:url'),path=require('node:path');
const core=import(pathToFileURL(path.resolve(__dirname,'../../lib/relic-shop.mjs')).href);
async function setupShop() {
  const {createRelicShopService,createRelicShopHandler}=await core;
  const rows=new Map();let queue=Promise.resolve(),clock=30000000,rolls=0;
  const store={async read(path){return structuredClone(rows.get(path)||null);},async update(path,change){const task=queue.then(()=>{const next=change(structuredClone(rows.get(path)||null));if(next!==null)rows.set(path,structuredClone(next));return structuredClone(rows.get(path)||null);});queue=task.catch(()=>{});return task;}};
  const secret='test-restock-secret-'.repeat(3),make=()=>createRelicShopService({store,secret,now:()=>clock,random:()=>{rolls++;return 0;}});
  let service=make();const url='https://game.test/api/relic-shop';
  const handle=createRelicShopHandler({service,authenticate:async request=>request.headers.get('authorization')?.replace(/^Bearer /,'')||null});
  return {rows,store,secret,url,handle,get service(){return service;},now:()=>clock,advance:ms=>{clock+=ms;},setTime:value=>{clock=value;},rolls:()=>rolls,restart:()=>{service=make();},async request(user,body,origin='https://game.test'){return handle(new Request(url,{method:body?'POST':'GET',headers:{...(user?{Authorization:'Bearer '+user}:{}),origin,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}));}};
}
module.exports={core,setupShop};
