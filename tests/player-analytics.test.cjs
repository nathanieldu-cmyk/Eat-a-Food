const {test}=require('node:test');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const {setup}=require('./helpers/playtime.cjs');
const analytics=import(pathToFileURL(path.resolve(__dirname,'../lib/player-analytics.mjs')).href);
const heartbeat=(browser,observedAt,intervals=[])=>browser.post({action:'heartbeat',seq:1,observedAt,intervals});
test('reports are private, have bounded date ranges, and never expose anonymous identifiers',async()=>{
  const g=await setup(),a=await g.browser();await heartbeat(a,0);
  for(const authorization of ['', 'Bearer incorrect'])assert.equal((await g.raw(new Request(g.url+'?action=stats',{headers:{authorization}}))).status,401);
  assert.equal((await g.raw(new Request(g.url+'?action=stats&days=367',{headers:{authorization:'Bearer '+g.reportKey}}))).status,400);
  const report=await g.stats();assert.equal(report.daily.length,30);assert.equal(report.timeZone,'America/Chicago');
  assert.doesNotMatch(JSON.stringify(report),/"(?:token|cookie|session|id|records|excluded)":|[-a-f0-9]{8}-[-a-f0-9]{4}-/i);
});
test('reloads and overlapping tabs group into a visit; another visit begins after 30 minutes away',async()=>{
  const g=await setup(),a=await g.browser();await heartbeat(a,0);
  const b=await g.browser(a.cookie);await heartbeat(b,0);await heartbeat(a,0);
  assert.equal((await g.stats()).overview.visits,1);
  g.advance(29*60000);const c=await g.browser(a.cookie);await heartbeat(c,0);
  assert.equal((await g.stats()).overview.visits,1);
  g.advance(30*60000);const d=await g.browser(a.cookie);await heartbeat(d,0);
  const report=await g.stats();assert.equal(report.overview.visits,2);assert.equal(report.overview.uniquePlayers,1);assert.equal(report.overview.returningPlayers,1);assert.equal(report.overview.averageVisitsPerPlayer,2);
});
test('new, returning and engaged browsers are distinct and owner exclusion removes all their metrics',async()=>{
  const g=await setup();g.setTime(Date.parse('2026-12-01T18:00:00Z'));
  const a=await g.browser();await heartbeat(a,0);g.advance(60000);await heartbeat(a,60000,[[0,60000]]);
  g.advance(86400000);const returning=await g.browser(a.cookie),b=await g.browser();await heartbeat(returning,0);await heartbeat(b,0);
  let report=await g.stats(),today=report.daily.at(-1);
  assert.equal(report.overview.uniquePlayers,2);assert.equal(report.overview.visits,3);assert.equal(report.overview.engagedPlayers,1);assert.equal(today.players,2);assert.equal(today.newPlayers,1);assert.equal(today.returningPlayers,1);assert.equal(today.visitsPerPlayer,1);
  await returning.post({action:'preference',included:false});report=await g.stats();today=report.daily.at(-1);
  assert.equal(report.totalMs,0);assert.equal(report.overview.uniquePlayers,1);assert.equal(report.overview.visits,1);assert.equal(today.returningPlayers,0);
});
test('playtime splits across local midnight and retries keep both daily and lifetime totals exact',async()=>{
  const g=await setup();g.setTime(Date.parse('2026-12-02T05:59:30Z'));const a=await g.browser();await heartbeat(a,0);
  g.advance(60000);await heartbeat(a,60000,[[0,60000]]);await heartbeat(a,60000,[[0,60000]]);
  const report=await g.stats();assert.equal(report.totalMs,60000);assert.equal(report.daily.at(-2).date,'2026-12-01');assert.equal(report.daily.at(-2).playtimeMs,30000);assert.equal(report.daily.at(-1).playtimeMs,30000);
  assert.equal(report.overview.averagePlaytimeMinutesPerVisit,1);
});
test('Chicago days use calendar dates across daylight-saving transitions',async()=>{
  const {dayKey,creditDays}=await analytics;
  assert.equal(dayKey(Date.parse('2026-11-01T05:30:00Z')),'2026-11-01');
  const start=Date.parse('2026-11-02T05:59:30Z');
  const days=creditDays({},[[start,start+60000]],[]);
  assert.equal(days['2026-11-01'].playtimeMs,30000);assert.equal(days['2026-11-02'].playtimeMs,30000);
});
test('return rates use exact return days, mature cohorts, and no-data rates stay null',async()=>{
  const {playerReport}=await analytics,day=86400000,start=Date.parse('2026-10-01T18:00:00Z');
  const records=[{firstSeenAt:start,totalMs:0,visits:4,days:{'2026-10-01':{playtimeMs:0,visits:1},'2026-10-02':{playtimeMs:0,visits:1},'2026-10-08':{playtimeMs:0,visits:1},'2026-10-31':{playtimeMs:0,visits:1}}},{firstSeenAt:start,totalMs:0,visits:1,days:{'2026-10-01':{playtimeMs:0,visits:1}}},{firstSeenAt:start+31*day,totalMs:0,visits:1,days:{'2026-11-01':{playtimeMs:0,visits:1}}}];
  const report=playerReport(records,{now:start+31*day,startedAt:start,engagementStartedAt:start,days:60});
  for(const key of ['day1','day7','day30'])assert.deepEqual(report.retention[key],{eligiblePlayers:2,returnedPlayers:1,returnRate:0.5});
  const pending=playerReport(records.slice(0,1),{now:start+day,startedAt:start,engagementStartedAt:start});
  assert.equal(pending.retention.day1.returnRate,null);assert.equal(pending.retention.day30.eligiblePlayers,0);
});
test('late and duplicated observations cannot create extra visits or move last-seen time backward',async()=>{
  const g=await setup(),a=await g.browser();g.advance(60000);await heartbeat(a,60000);await heartbeat(a,0);await heartbeat(a,60000);
  assert.equal((await g.stats()).overview.visits,1);
  assert.equal((await heartbeat(a,66000)).status,400);
  assert.equal((await heartbeat(a,-1)).status,400);
});
test('old cumulative playtime is preserved without inventing historical visits or daily details',async()=>{
  const {playerReport}=await analytics;
  const report=playerReport([{totalMs:3600000,recent:[]}],{now:Date.now(),startedAt:1,engagementStartedAt:Date.now()});
  assert.equal(report.totalHours,1);assert.equal(report.overview.uniquePlayers,0);assert.equal(report.overview.visits,0);assert.equal(report.overview.averagePlaytimeMinutesPerVisit,null);assert.equal(report.daily.reduce((sum,day)=>sum+day.playtimeMs,0),0);
});
