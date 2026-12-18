import {createHash,createHmac,randomInt} from 'node:crypto';
export const RESTOCK_MS=5*60*1000;
export const shopPacks=[
  {id:'common',price:250,chance:100,min:3,max:10,odds:{common:9400,uncommon:500,rare:100}},
  {id:'uncommon',price:1000,chance:80,min:2,max:8,odds:{uncommon:9400,rare:500,epic:99,secret:1}},
  {id:'rare',price:4000,chance:60,min:1,max:5,odds:{rare:9400,epic:500,legendary:90,secret:10}},
  {id:'epic',price:12000,chance:40,min:1,max:3,odds:{epic:9400,legendary:500,mythic:75,secret:25}},
  {id:'legendary',price:30000,chance:15,min:1,max:2,odds:{legendary:9400,mythic:500,secret:100}},
  {id:'mythic',price:100000,chance:5,min:1,max:1,odds:{mythic:9700,secret:300}},
];
export const normalFamilies=[['spoon',51],['fork',51],['chili',51],['dish',51],['badge',41],['tooth',51],['magnet',51],['clover',51]];
export const secretFamilies=[['dragon',1],['hat',1],['chopsticks',1],['truffle',1],['forbidden',1]];
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const failure=(message,status)=>Object.assign(new Error(message),{status});
export function weightedQuantity(min,max,unit) {
  if(!Number.isFinite(unit)||unit<0||unit>=1)throw Error('Invalid quantity roll');
  const total=2**(max-min+1)-1;let roll=unit*total;
  for(let amount=min;amount<=max;amount++){const weight=2**(max-amount);if(roll<weight)return amount;roll-=weight;}
  return max;
}
export function stockForSlot(secret,slot) {
  const roll=label=>createHmac('sha256',secret).update('relic-restock/v1/'+slot+'/'+label).digest().readUInt32BE(0)/2**32;
  return Object.fromEntries(shopPacks.map(pack=>[pack.id,roll(pack.id+'/present')<pack.chance/100?weightedQuantity(pack.min,pack.max,roll(pack.id+'/quantity')):0]));
}
function weighted(rows,random) {
  let roll=random(rows.reduce((sum,[,weight])=>sum+weight,0));
  for(const [value,weight]of rows){if(roll<weight)return value;roll-=weight;}
  throw Error('Invalid reward roll');
}
export function rollPacks(pack,quantity,random=randomInt) {
  return Array.from({length:quantity},()=>Array.from({length:3},()=>{
    const rarity=weighted(Object.entries(pack.odds),random);
    return rarity+':'+weighted(rarity==='secret'?secretFamilies:normalFamilies,random);
  }));
}
export function createRelicShopService({store,secret,now=Date.now,random=randomInt}) {
  const pathFor=userId=>'relic-shop/v1/'+createHash('sha256').update(userId).digest('hex')+'.json';
  function view(value,clock) {
    const slot=Math.floor(clock/RESTOCK_MS),stock=stockForSlot(secret,slot),used=value?.slot===slot?value.purchased||{}:{};
    return {slot,serverNow:clock,nextRestockAt:(slot+1)*RESTOCK_MS,packs:shopPacks.map(({odds,...pack})=>({...pack,stock:stock[pack.id],remaining:Math.max(0,stock[pack.id]-(used[pack.id]||0))})),pending:(value?.receipts||[]).filter(receipt=>!receipt.acknowledged).map(({acknowledged,...receipt})=>receipt)};
  }
  return {
    async read(userId){return view(await store.read(pathFor(userId)),now());},
    async purchase(userId,input) {
      const clock=now(),slot=Math.floor(clock/RESTOCK_MS),pack=shopPacks.find(row=>row.id===input.packId);
      if(!uuid.test(input.requestId||'')||!pack||![1,3].includes(input.quantity)||!Number.isSafeInteger(input.slot))throw failure('Invalid pack purchase.',400);
      let receipt;
      const value=await store.update(pathFor(userId),current=>{
        const prior=(current?.receipts||[]).find(row=>row.id===input.requestId);
        if(prior){if(prior.packId!==pack.id||prior.quantity!==input.quantity||prior.slot!==input.slot)throw failure('Purchase reference does not match.',400);receipt=prior;return null;}
        if(input.slot!==slot)throw failure('The shop restocked. Check the new stock.',409);
        if((current?.receipts||[]).filter(row=>!row.acknowledged).length>=32)throw failure('Finish collecting your previous purchases first.',409);
        const purchased=current?.slot===slot?{...current.purchased}:{};
        if((purchased[pack.id]||0)+input.quantity>stockForSlot(secret,slot)[pack.id])throw failure('Not enough packs remain in this restock.',409);
        receipt??={id:input.requestId,slot,packId:pack.id,quantity:input.quantity,totalCost:pack.price*input.quantity,results:rollPacks(pack,input.quantity,random),createdAt:clock,acknowledged:false};
        purchased[pack.id]=(purchased[pack.id]||0)+input.quantity;
        const receipts=[...(current?.receipts||[]),receipt];
        const retained=receipts.filter(row=>!row.acknowledged),acknowledged=receipts.filter(row=>row.acknowledged).slice(-128);
        return {schema:1,slot,purchased,receipts:[...acknowledged,...retained],updatedAt:clock};
      });
      const {acknowledged,...delivery}=receipt;
      return {shop:view(value,clock),receipt:delivery};
    },
    async acknowledge(userId,id) {
      if(!uuid.test(id||''))throw failure('Invalid purchase reference.',400);
      const clock=now(),value=await store.update(pathFor(userId),current=>{
        if(!current?.receipts.some(row=>row.id===id))throw failure('Purchase not found.',404);
        if(current.receipts.find(row=>row.id===id).acknowledged)return null;
        return {...current,receipts:current.receipts.map(row=>row.id===id?{...row,acknowledged:true}:row),updatedAt:clock};
      });
      return view(value,clock);
    },
  };
}
export function createRelicShopHandler({service,authenticate,configured=true}) {
  const origins=new Set(['https://eat-a-food.vercel.app','https://eat-a-food-eta.vercel.app','https://play-food-arcade.vercel.app']);
  return async request=>{
    const origin=request.headers.get('origin'),url=new URL(request.url);
    const allowed=!origin||origin===url.origin||origins.has(origin);
    const headers={'Cache-Control':'private, no-store','Vary':'Origin, Authorization',...(origin&&allowed?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'GET, POST, OPTIONS'}:{})};
    const json=(value,status=200)=>Response.json(value,{status,headers});
    if(!allowed)return json({error:'Origin not allowed.'},403);
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
    if(!configured)return json({error:'The shop is temporarily unavailable.'},503);
    let userId;try{userId=await authenticate(request);}catch{return json({error:'Sign in to load your shop.'},401);}
    if(!userId)return json({error:'Sign in to load your shop.'},401);
    try {
      if(request.method==='GET')return json(await service.read(userId));
      if(request.method!=='POST')return json({error:'Method not allowed.'},405);
      if(!origin)return json({error:'Origin not allowed.'},403);
      const raw=await request.text();if(raw.length>4000)return json({error:'Request too large.'},413);
      let data;try{data=JSON.parse(raw);}catch{return json({error:'Invalid request.'},400);}
      if(data?.action==='purchase')return json(await service.purchase(userId,data));
      if(data?.action==='acknowledge')return json(await service.acknowledge(userId,data.receiptId));
      return json({error:'Invalid request.'},400);
    }catch(error){
      if(!error.status)console.error('Relic shop storage failure', {name:error.name,message:String(error.message).replace(/https?:\/\/\S+|Bearer\s+\S+|vercel_blob_[^\s]+/gi,'[redacted]').slice(0,240)});
      return json({error:error.status?error.message:'The shop is temporarily unavailable. Try again.'},error.status||503);
    }
  };
}
