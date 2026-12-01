import {creditDays,recordVisit,playerReport} from './player-analytics.mjs';
import {createHmac, randomUUID, timingSafeEqual} from 'node:crypto';
const cookieName='eaf_playtime_browser';
const day=86400000;
const json=(value,status=200,headers={})=>Response.json(value,{status,headers:{'Cache-Control':'no-store',...headers}});
function sign(value,secret) {
  const payload=Buffer.from(JSON.stringify(value)).toString('base64url');
  return payload+'.'+createHmac('sha256',secret).update(payload).digest('base64url');
}
function verify(token,secret,kind,now) {
  try {
    if(typeof token!=='string'||token.length>1500) return null;
    const [payload,signature,...extra]=token.split('.'); if(extra.length) return null;
    const actual=Buffer.from(signature,'base64url');
    const expected=createHmac('sha256',secret).update(payload).digest();
    if(actual.length!==expected.length||!timingSafeEqual(actual,expected)) return null;
    const data=JSON.parse(Buffer.from(payload,'base64url'));
    if(data.kind!==kind||!Number.isFinite(data.iat)||!Number.isFinite(data.exp)||data.exp<=now||data.iat>now||!/^[-a-f0-9]{36}$/.test(data.id)) return null;
    return data;
  } catch { return null; }
}
function merge(intervals) {
  const sorted=intervals.filter(([a,b])=>b>a).sort((a,b)=>a[0]-b[0]); const result=[];
  for(const pair of sorted) {
    const last=result[result.length-1];
    if(last && pair[0]<=last[1]) last[1]=Math.max(last[1],pair[1]);
    else result.push([...pair]);
  }
  return result;
}
const length=intervals=>intervals.reduce((sum,[a,b])=>sum+b-a,0);
export function recordIntervals(current,token,offsets,now) {
  const value=current || {totalMs:0,excluded:false,recent:[]};
  if(value.excluded) return null;
  const recent=merge(value.recent.map(([a,b])=>[Math.max(a,now-600000),b]).filter(([a,b])=>b>a));
  const incoming=offsets.map(([a,b])=>[Math.max(token.iat+a,now-120000),Math.min(token.iat+b,now)]).filter(([a,b])=>b>a);
  const combined=merge([...recent,...incoming]);
  const credited=length(combined)-length(recent);
  if(credited<=0) return null;
  return {...value,totalMs:value.totalMs+credited,recent:combined,days:creditDays(value.days||{},combined,recent),updatedAt:now};
}
export function createPlaytimeHandler({store,secret,reportKey,now=Date.now}) {
  return async function handle(request) {
    const clock=now(),url=new URL(request.url);
    if(!secret || secret.length<32) return json({error:'Playtime tracking is not configured'},503);
    if(request.method==='GET' && url.searchParams.get('action')==='stats') {
      const authorization=request.headers.get('authorization')||'';
      const expected=Buffer.from('Bearer '+(reportKey||'')),actual=Buffer.from(authorization);
      if(!reportKey||actual.length!==expected.length||!timingSafeEqual(actual,expected))return json({error:'Private analytics report'},401);
      const days=Number(url.searchParams.get('days')||30);
      if(!Number.isInteger(days)||days<1||days>366)return json({error:'days must be between 1 and 366'},400);
      try { const [startedAt,engagementStartedAt,records]=await Promise.all([store.started(clock),store.started(clock,'engagement-started'),store.records()]); return json(playerReport(records,{now:clock,startedAt,engagementStartedAt,days})); }
      catch { return json({error:'Playtime totals are temporarily unavailable'},503); }
    }
    let browserToken=(request.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1);
    let browser=verify(browserToken,secret,'browser',clock);
    if(request.method==='GET' && url.searchParams.get('action')==='session') {
      try {
        if(!browser) { browser={kind:'browser',id:randomUUID(),iat:clock,exp:clock+365*day}; browserToken=sign(browser,secret); }
        await Promise.all([store.started(clock),store.started(clock,'engagement-started')]);
        const record=await store.readVisitor(browser.id);
        const session={kind:'session',id:browser.id,session:randomUUID(),iat:clock,exp:clock+day};
        const secure=url.protocol==='https:'?'; Secure':'';
        return json({token:sign(session,secret),startedAt:clock,included:!record?.excluded},200,{'Set-Cookie':`${cookieName}=${browserToken}; Path=/api/playtime; HttpOnly; SameSite=Strict; Max-Age=31536000${secure}`});
      } catch { return json({error:'Playtime tracking is temporarily unavailable'},503); }
    }
    if(request.method!=='POST') return json({error:'Method not allowed'},405,{'Allow':'GET, POST'});
    if(request.headers.get('origin')!==url.origin) return json({error:'Origin not allowed'},403);
    if(!browser) return json({error:'Start a new playtime session'},401);
    try {
      const raw=await request.text(); if(raw.length>12000) return json({error:'Request too large'},413);
      let data; try {data=JSON.parse(raw);} catch {return json({error:'Invalid request'},400);}
      const token=verify(data.token,secret,'session',clock);
      if(!token||token.id!==browser.id) return json({error:'Start a new playtime session'},401);
      if(data.action==='preference') {
        if(typeof data.included!=='boolean') return json({error:'Invalid preference'},400);
        await store.updateVisitor(browser.id,value=>({...(value || {totalMs:0,recent:[]}),excluded:!data.included,updatedAt:clock}));
        return json({included:data.included});
      }
      if(data.action!=='heartbeat'||!Number.isSafeInteger(data.seq)||data.seq<1||!Array.isArray(data.intervals)||data.intervals.length>120) return json({error:'Invalid heartbeat'},400);
      let total=0;
      for(const pair of data.intervals) {
        if(!Array.isArray(pair)||pair.length!==2||!pair.every(Number.isSafeInteger)||pair[0]<0||pair[1]<=pair[0]||pair[1]>day+120000) return json({error:'Invalid time interval'},400);
        total+=pair[1]-pair[0];
      }
      if(total>120000) return json({error:'Heartbeat covers too much time'},400);
      let observedAt=data.observedAt;
      if(observedAt===undefined && data.intervals.length)observedAt=Math.min(clock-token.iat,Math.max(...data.intervals.map(pair=>pair[1])));
      if(observedAt!==undefined && (!Number.isSafeInteger(observedAt)||observedAt<0||observedAt>day+120000||token.iat+observedAt>clock+5000))return json({error:'Invalid observation'},400);
      await store.updateVisitor(browser.id,current=>{
        let next=current;
        if(observedAt!==undefined && token.iat+observedAt>=clock-120000)next=recordVisit(next,Math.min(token.iat+observedAt,clock));
        const credited=recordIntervals(next,token,data.intervals,clock);
        return credited || (next!==current?next:null);
      });
      return json({ack:data.seq});
    } catch { return json({error:'Playtime could not be recorded; retry later'},503); }
  };
}
