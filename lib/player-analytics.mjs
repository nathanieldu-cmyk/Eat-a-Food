const minute=60000, day=86400000;
export const analyticsTimeZone='America/Chicago';
const dateFormat=new Intl.DateTimeFormat('en-CA',{timeZone:analyticsTimeZone,year:'numeric',month:'2-digit',day:'2-digit'});
export function dayKey(timestamp) {return dateFormat.format(new Date(timestamp));}
const ordinal=key=>Math.floor(Date.parse(key+'T00:00:00Z')/day);
const dateKey=value=>new Date(value*day).toISOString().slice(0,10);
const emptyDay=()=>({playtimeMs:0,visits:0});
// Split only at local calendar boundaries, including Chicago's DST changes.
function intervalDays(intervals) {
  const result={};
  for(const [start,end] of intervals) {
    let cursor=start;
    while(cursor<end) {
      const key=dayKey(cursor);let boundary=end;
      if(dayKey(end-1)!==key) {
        let low=cursor+1,high=end;
        while(low<high) {const middle=Math.floor((low+high)/2);if(dayKey(middle)===key)low=middle+1;else high=middle;}
        boundary=low;
      }
      result[key]=(result[key]||0)+boundary-cursor;cursor=boundary;
    }
  }
  return result;
}
export function creditDays(existing,combined,recent) {
  const days={...existing},added=intervalDays(combined),previous=intervalDays(recent);
  for(const [key,length] of Object.entries(added)) {
    const credited=length-(previous[key]||0);
    if(credited>0)days[key]={...(days[key]||emptyDay()),playtimeMs:(days[key]?.playtimeMs||0)+credited};
  }
  return days;
}
export function recordVisit(current,at) {
  const value=current||{totalMs:0,excluded:false,recent:[]};
  if(value.excluded||at<=(value.lastSeenAt??-1))return current;
  const newVisit=value.lastSeenAt===undefined||at-value.lastSeenAt>=30*minute;
  const key=dayKey(at),days={...value.days},entry=days[key]||emptyDay();
  days[key]={...entry,visits:entry.visits+(newVisit?1:0)};
  return {...value,firstSeenAt:value.firstSeenAt??at,lastSeenAt:at,visits:(value.visits||0)+(newVisit?1:0),days};
}
export function playerReport(records,{now,startedAt,engagementStartedAt,days=30}) {
  const players=records.filter(value=>!value.excluded),today=ordinal(dayKey(now)),rows=new Map();
  let totalMs=0,visits=0,uniquePlayers=0,returningPlayers=0,engagedPlayers=0,trackedMs=0;
  const cohorts=new Map();const activeWindows={today:0,last7Days:0,last30Days:0};let activeDayCount=0;
  for(const value of players) {
    totalMs+=value.totalMs||0;
    if(value.firstSeenAt===undefined)continue;
    uniquePlayers++;visits+=value.visits||0;if(value.visits>1)returningPlayers++;
    const first=dayKey(value.firstSeenAt),firstOrdinal=ordinal(first),activity=value.days||{};
    if(Object.values(activity).some(entry=>entry.playtimeMs>0))engagedPlayers++;
    const activeDates=Object.keys(activity).map(ordinal);activeDayCount+=activeDates.length;
    if(activeDates.includes(today))activeWindows.today++;
    if(activeDates.some(date=>date>=today-6&&date<=today))activeWindows.last7Days++;
    if(activeDates.some(date=>date>=today-29&&date<=today))activeWindows.last30Days++;
    for(const [date,entry] of Object.entries(activity)) {
      trackedMs+=entry.playtimeMs;
      const row=rows.get(date)||{date,players:0,newPlayers:0,returningPlayers:0,engagedPlayers:0,visits:0,playtimeMs:0};
      row.players++;row[first===date?'newPlayers':'returningPlayers']++;if(entry.playtimeMs>0)row.engagedPlayers++;
      row.visits+=entry.visits;row.playtimeMs+=entry.playtimeMs;rows.set(date,row);
    }
    const cohort=cohorts.get(first)||{date:first,players:0,retention:{}};cohort.players++;
    for(const interval of [1,7,30]) {
      const metric=cohort.retention['day'+interval]||{eligiblePlayers:0,returnedPlayers:0};
      // Wait for the return day to finish, so an incomplete day is not a failure.
      if(firstOrdinal+interval<today) {metric.eligiblePlayers++;if(activity[dateKey(firstOrdinal+interval)])metric.returnedPlayers++;}
      cohort.retention['day'+interval]=metric;
    }
    cohorts.set(first,cohort);
  }
  const daily=[];
  for(let index=today-days+1;index<=today;index++) {
    const date=dateKey(index),row=rows.get(date)||{date,players:0,newPlayers:0,returningPlayers:0,engagedPlayers:0,visits:0,playtimeMs:0};
    daily.push({...row,playtimeHours:row.playtimeMs/3600000,visitsPerPlayer:row.players?row.visits/row.players:0,averagePlaytimeMinutesPerVisit:row.visits?row.playtimeMs/row.visits/minute:null});
  }
  const retention={};
  for(const interval of [1,7,30]) {
    const key='day'+interval,metric={eligiblePlayers:0,returnedPlayers:0};
    for(const cohort of cohorts.values()){metric.eligiblePlayers+=cohort.retention[key].eligiblePlayers;metric.returnedPlayers+=cohort.retention[key].returnedPlayers;}
    retention[key]={...metric,returnRate:metric.eligiblePlayers?metric.returnedPlayers/metric.eligiblePlayers:null};
  }
  return {schemaVersion:2,timeZone:analyticsTimeZone,startedAt,engagementStartedAt,updatedAt:now,totalMs,totalHours:totalMs/3600000,
    overview:{uniquePlayers,engagedPlayers,visits,returningPlayers,activePlayers:activeWindows,averageActiveDaysPerPlayer:uniquePlayers?activeDayCount/uniquePlayers:null,returningPlayerRate:uniquePlayers?returningPlayers/uniquePlayers:null,averageVisitsPerPlayer:uniquePlayers?visits/uniquePlayers:null,averagePlaytimeMinutesPerVisit:visits?trackedMs/visits/minute:null},
    retention,daily,cohorts:[...cohorts.values()].filter(row=>ordinal(row.date)>=today-days+1).sort((a,b)=>a.date.localeCompare(b.date)),
    definitions:{player:'Anonymous browser, not a person. Different devices and cleared cookies count separately.',visit:'A focused, visible visit; a new visit begins after at least 30 minutes without visible activity. Reloads and overlapping tabs are grouped.',playtime:'Focused, visible in-game time. Welcome/loading screens and hidden tabs do not add playtime.',retention:'Returned on the exact 1st, 7th or 30th Chicago calendar day after first observation. Only completed return days are eligible.',exclusions:'Excluded browsers are omitted from every metric.',history:'Lifetime playtime includes the earlier counter; visits, daily details and return rates begin at engagementStartedAt.'}};
}
