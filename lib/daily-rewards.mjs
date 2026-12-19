import {createHash,randomInt} from 'node:crypto';
import rules from '../daily-data.js';
import {rollPacks,shopPacks} from './relic-shop.mjs';
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const fail=(message,status=400)=>Object.assign(Error(message),{status});
export function createDailyService({store,now=Date.now,random=randomInt}){
  const accountFor=user=>createHash('sha256').update(user).digest('hex');
  const pathFor=user=>'daily-rewards/v1/'+accountFor(user)+'.json';
  function minuteState(current,clock){
    let value=current?structuredClone(current):null;
    if(!value||clock>=value.resetAt){
      const cycle=value?value.cycle+Math.floor((clock-value.cycle)/rules.MINUTE_CYCLE_MS)*rules.MINUTE_CYCLE_MS:clock;
      value={cycle,resetAt:cycle+rules.MINUTE_CYCLE_MS,elapsedMs:0,earned:[],bank:value?.bank||[],lastPresenceAt:null,creditThrough:clock,sessions:{}};
    }else if(value.lastPresenceAt!==null&&clock-value.lastPresenceAt>rules.MINUTE_GRACE_MS){
      value.elapsedMs=0;value.lastPresenceAt=null;value.creditThrough=clock;value.sessions={};
    }
    return value;
  }
  function minuteObservation(value,input,clock){
    const shown=input.visible??input.active,previous=value.sessions[input.sessionId];
    if(shown&&(previous?.visible)&&clock>=previous.at&&clock-previous.at<=20000){
      const delta=Math.max(0,clock-Math.max(previous.at,value.creditThrough));
      value.elapsedMs=Math.min(3600000,value.elapsedMs+delta);value.creditThrough=Math.max(value.creditThrough,clock);
      rules.minuteSchedule.forEach((row,index)=>{if(value.elapsedMs>=row.minutes*60000&&!value.earned.includes(index+1)){
        value.earned.push(index+1);value.bank.push({id:value.cycle+':'+(index+1),cycle:value.cycle,milestone:index+1});
      }});
    }
    if(shown||previous?.visible)value.lastPresenceAt=clock;
    value.sessions=Object.fromEntries(Object.entries(value.sessions).filter(([,session])=>clock-session.at<=20000).slice(-7));
    value.sessions[input.sessionId]={at:clock,visible:shown};
  }
  function fresh(current,clock){
    if(!current||current.lastClaimAt!==null&&clock-current.lastClaimAt>rules.EXPIRE_MS)return {schema:3,day:0,lastClaimAt:null,sequence:current?.sequence||0,activeMs:0,tabMs:0,bonus:null,creditThrough:clock,tabCreditThrough:clock,sessions:{},receipts:current?.receipts||[],minutes:minuteState(current?.minutes,clock)};
    const value=structuredClone(current);value.minutes=minuteState(value.minutes,clock);
    value.tabMs??=0;value.bonus??=null;value.tabCreditThrough??=clock;
    if((value.schema||1)<3){
      value.activeMs=value.lastClaimAt===null?Math.min(rules.ACTIVE_MS,Math.max(value.activeMs||0,value.tabMs)):0;
      value.creditThrough=clock;value.sessions={};value.schema=3;
    }
    if(value.lastClaimAt!==null&&clock<value.lastClaimAt+rules.WAIT_MS)value.activeMs=0;
    return value;
  }
  function view(value,clock,user){
    const nextDay=value.day+1;
    return {minutes:value.minutes?{cycle:value.minutes.cycle,resetAt:value.minutes.resetAt,elapsedMs:value.minutes.elapsedMs,earned:value.minutes.earned,grants:value.minutes.bank.map(row=>({...row,reward:rules.minuteSchedule[row.milestone-1].reward}))}:null,serverNow:clock,account:accountFor(user),day:nextDay,lastClaimAt:value.lastClaimAt,activeMs:value.activeMs,tabMs:value.tabMs,activeRequired:rules.ACTIVE_MS,tabRequired:rules.TAB_MS,bonus:value.bonus?{day:value.bonus.day,tabMs:value.bonus.tabMs,reward:{diamonds:rules.BONUS_DIAMONDS}}:null,availableAt:value.lastClaimAt===null?clock:value.lastClaimAt+rules.WAIT_MS,expiresAt:value.lastClaimAt===null?null:value.lastClaimAt+rules.EXPIRE_MS,schedule:rules.schedule,reward:nextDay>30&&value.tabMs>=rules.TAB_MS?{diamonds:rules.TOTAL_DIAMONDS}:rules.rewardFor(nextDay),pending:value.receipts.filter(row=>!row.acknowledged).map(({acknowledged,...receipt})=>receipt)};
  }
  async function update(user,change){const clock=now();const value=await store.update(pathFor(user),current=>change(fresh(current,clock),clock));return {value,clock};}
  return {
    async read(user){const {value,clock}=await update(user,value=>value);return view(value,clock,user);},
    async heartbeat(user,input){
      if(!uuid.test(input.sessionId||'')||typeof input.active!=='boolean'||(input.visible!==undefined&&typeof input.visible!=='boolean'))throw fail('Invalid playtime observation.');
      const visible=input.visible??input.active,active=visible;
      const {value,clock}=await update(user,(value,clock)=>{
        minuteObservation(value.minutes,input,clock);
        const previous=value.sessions[input.sessionId];
        if(visible&&(previous?.visible??previous?.active)&&clock-previous.at<=20000&&clock>=previous.at){
          const delta=Math.max(0,clock-Math.max(previous.at,value.tabCreditThrough));
          const availableAt=value.lastClaimAt===null?0:value.lastClaimAt+rules.WAIT_MS;
          const eligibleDelta=Math.max(0,clock-Math.max(previous.at,value.creditThrough,availableAt));
          value.activeMs=Math.min(rules.ACTIVE_MS,value.activeMs+eligibleDelta);
          value.creditThrough=Math.max(value.creditThrough,clock);
          value.tabMs=Math.min(rules.TAB_MS,value.tabMs+delta);
          if(value.bonus)value.bonus.tabMs=Math.min(rules.TAB_MS,value.bonus.tabMs+delta);
          value.tabCreditThrough=Math.max(value.tabCreditThrough,clock);
        }
        value.sessions=Object.fromEntries(Object.entries(value.sessions).filter(([,session])=>clock-session.at<=20000).slice(-7));
        value.sessions[input.sessionId]={at:clock,active,visible};return value;
      });return view(value,clock,user);
    },
    async claim(user,input){
      if(!uuid.test(input.requestId||''))throw fail('Invalid claim reference.');
      let receipt;
      const {value,clock}=await update(user,(value,clock)=>{
        const prior=value.receipts.find(row=>row.id===input.requestId);
        if(prior){receipt=prior;return value;}
        if(value.receipts.some(row=>!row.acknowledged))throw fail('Finish collecting your saved reward first.',409);
        if(value.lastClaimAt!==null&&clock-value.lastClaimAt<rules.WAIT_MS)throw fail('Your next reward is still counting down.',409);
        if(value.bonus?.tabMs>=rules.TAB_MS)throw fail('Collect your earned ten-minute bonus first.',409);
        if(value.activeMs<rules.ACTIVE_MS)throw fail('Spend one minute in the game tab to claim this reward.',409);
        const day=value.day+1,full=day>30&&value.tabMs>=rules.TAB_MS,reward=full?{diamonds:rules.TOTAL_DIAMONDS}:rules.rewardFor(day);
        const results=reward.pack?(receipt?.reward.pack===reward.pack?receipt.results:rollPacks(shopPacks.find(pack=>pack.id===reward.pack),reward.quantity,random)):undefined;
        receipt={id:input.requestId,kind:'daily',full,account:accountFor(user),day,sequence:value.sequence+1,reward,...(results?{results}:{}),createdAt:clock,acknowledged:false};
        return {...value,day,lastClaimAt:clock,sequence:receipt.sequence,activeMs:0,tabMs:0,bonus:day>30&&!full?{day,tabMs:value.tabMs}:null,creditThrough:clock,tabCreditThrough:clock,sessions:{},receipts:[...value.receipts.filter(row=>row.acknowledged).slice(-127),receipt]};
      });const {acknowledged,...delivery}=receipt;return {status:view(value,clock,user),receipt:delivery};
    },
    async bonus(user,input){
      if(!uuid.test(input.requestId||''))throw fail('Invalid claim reference.');let receipt;
      const {value,clock}=await update(user,(value,clock)=>{
        const prior=value.receipts.find(row=>row.id===input.requestId);if(prior){if(prior.kind!=='bonus')throw fail('Claim reference does not match.');receipt=prior;return value;}
        if(value.receipts.some(row=>!row.acknowledged))throw fail('Finish collecting your saved reward first.',409);
        if(!value.bonus)throw fail('No ten-minute bonus is waiting.',409);
        if(value.bonus.tabMs<rules.TAB_MS)throw fail('Spend ten minutes in the game tab to collect this bonus.',409);
        receipt??={id:input.requestId,kind:'bonus',account:accountFor(user),day:value.bonus.day,sequence:value.sequence+1,reward:{diamonds:rules.BONUS_DIAMONDS},createdAt:clock,acknowledged:false};
        return {...value,sequence:receipt.sequence,bonus:null,receipts:[...value.receipts.filter(row=>row.acknowledged).slice(-127),receipt]};
      });const {acknowledged,...delivery}=receipt;return {status:view(value,clock,user),receipt:delivery};
    },
    async claimMinute(user,input){
      if(!uuid.test(input.requestId||'')||typeof input.grantId!=='string'||input.grantId.length>40)throw fail('Invalid minute reward reference.');
      let receipt;
      const {value,clock}=await update(user,(value,clock)=>{
        const prior=value.receipts.find(row=>row.id===input.requestId);
        if(prior){if(prior.kind!=='minute'||prior.grantId!==input.grantId)throw fail('Claim reference does not match.');receipt=prior;return value;}
        if(value.receipts.some(row=>!row.acknowledged))throw fail('Finish collecting your saved reward first.',409);
        const grant=value.minutes.bank.find(row=>row.id===input.grantId);if(!grant)throw fail('This minute reward is not ready or has already been collected.',409);
        const reward={...rules.minuteSchedule[grant.milestone-1].reward};
        const results=reward.pack?(receipt?.results||rollPacks(shopPacks.find(pack=>pack.id===reward.pack),reward.quantity,random)):undefined;
        receipt={id:input.requestId,kind:'minute',grantId:grant.id,milestone:grant.milestone,cycle:grant.cycle,account:accountFor(user),day:value.day+1,sequence:value.sequence+1,reward,...(results?{results}:{}),createdAt:clock,acknowledged:false};
        value.sequence=receipt.sequence;value.minutes.bank=value.minutes.bank.filter(row=>row.id!==grant.id);
        value.receipts=[...value.receipts.filter(row=>row.acknowledged).slice(-127),receipt];return value;
      });const {acknowledged,...delivery}=receipt;return {status:view(value,clock,user),receipt:delivery};
    },
    async acknowledge(user,id){
      if(!uuid.test(id||''))throw fail('Invalid claim reference.');
      const {value,clock}=await update(user,value=>{
        if(!value.receipts.some(row=>row.id===id))throw fail('Reward not found.',404);
        value.receipts=value.receipts.map(row=>row.id===id?{...row,acknowledged:true}:row);return value;
      });return view(value,clock,user);
    },
  };
}
export function createDailyHandler({service,authenticate,encode=value=>Response.json(value),configured=true}){
  return async request=>{
    const origin=request.headers.get('origin'),own=new URL(request.url).origin;
    const allowed=!origin||origin===own||['https://eat-a-food.vercel.app','https://eat-a-food-eta.vercel.app','https://play-food-arcade.vercel.app'].includes(origin);
    const headers={'Cache-Control':'private, no-store','Vary':'Origin, Authorization',...(origin&&allowed?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'GET, POST, OPTIONS'}:{})};
    const response=(value,status=200)=>{const result=encode(value);return new Response(result.body,{status,headers:{...headers,'Content-Type':result.headers.get('content-type')}});};
    if(!allowed)return response({error:'Origin not allowed.'},403);
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
    if(!configured)return response({error:'Daily rewards are temporarily unavailable.'},503);
    let user;try{user=await authenticate(request);}catch{}if(!user)return response({error:'Sign in to collect daily rewards.'},401);
    try{
      if(request.method==='GET')return response(await service.read(user));
      if(request.method!=='POST')return response({error:'Method not allowed.'},405);
      if(!origin)return response({error:'Origin not allowed.'},403);
      const raw=await request.text();if(raw.length>2000)return response({error:'Request too large.'},413);
      let data;try{data=JSON.parse(raw);}catch{throw fail('Invalid request.');}
      if(data?.action==='heartbeat')return response(await service.heartbeat(user,data));
      if(data?.action==='claim')return response(await service.claim(user,data));
      if(data?.action==='minute-claim')return response(await service.claimMinute(user,data));
      if(data?.action==='bonus')return response(await service.bonus(user,data));
      if(data?.action==='acknowledge')return response(await service.acknowledge(user,data.receiptId));
      throw fail('Invalid request.');
    }catch(error){if(!error.status)console.error('Daily reward storage failed',{name:error.name});return response({error:error.status?error.message:'Daily rewards are temporarily unavailable. Try again.'},error.status||503);}
  };
}
