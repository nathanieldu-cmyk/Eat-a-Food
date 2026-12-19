(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.GameDailyModel=api;})(typeof window==='object'?window:null,()=>{
  const ACTIVE_MS=60000,TAB_MS=600000,BASE_DIAMONDS=1000,TOTAL_DIAMONDS=2500,BONUS_DIAMONDS=1500,WAIT_MS=22*60*60*1000,EXPIRE_MS=48*60*60*1000;
  const schedule=[100,200,{bento:1},300,500,{pack:'common',quantity:3},700,800,{pack:'uncommon',quantity:1},1000,1150,1300,{potion:'gold'},1500,1700,1850,{pack:'rare',quantity:1},2000,2250,2500,{potion:'rainbow'},2750,3000,3250,{pack:'epic',quantity:1},3500,3650,3800,4000,{potion:'shadow',diamonds:2500}].map(value=>typeof value==='number'?{diamonds:value}:value);
  const MINUTE_CYCLE_MS=24*60*60*1000,MINUTE_GRACE_MS=30000;
  const minuteSchedule=[{minutes:1,reward:{diamonds:50}},{minutes:5,reward:{diamonds:100}},{minutes:10,reward:{diamonds:250}},{minutes:15,reward:{diamonds:500}},{minutes:30,reward:{diamonds:1000}},{minutes:60,reward:{diamonds:1000,pack:'uncommon',quantity:1}}];
  const route='/api/d3a4f1976ab94897b140f6f3936e7201';
  const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
  const integer=value=>Number.isSafeInteger(value)&&value>=0;
  const rewardFor=day=>({...schedule[day-1]||{diamonds:BASE_DIAMONDS}});
  const empty=()=>({account:'',sequence:0,bentos:0,packs:[]});
  function validPacks(pack,quantity,results,relics){
    const definition=relics.packs.find(row=>row.id===pack);
    return definition&&Array.isArray(results)&&results.length===quantity&&results.every(keys=>Array.isArray(keys)&&keys.length===3&&keys.every(key=>{const relic=relics.getRelic(key);return relic&&definition.odds.some(row=>row.rarity===relic.rarity);}));
  }
  function normalize(raw,relics){
    const value=empty();
    if(!raw||typeof raw.account!=='string'||!/^[a-f0-9]{64}$/.test(raw.account))return value;
    value.account=raw.account;value.sequence=integer(raw.sequence)?raw.sequence:0;
    value.bentos=integer(raw.bentos)?raw.bentos:0;
    value.packs=Array.isArray(raw.packs)?raw.packs.filter(row=>uuid.test(row?.id||'')&&validPacks(row.pack,row.results?.length,row.results,relics)).map(row=>({id:row.id,pack:row.pack,results:row.results.map(keys=>keys.slice())})):[];
    return value;
  }
  function fillBentos(save){
    const free=Math.max(0,5-save.bento.ready-save.bento.locked),count=Math.min(free,save.dailyRewards.bentos);
    if(count){save.bento.ready+=count;save.bento.readyTypes.push(...Array(count).fill('normal'));save.dailyRewards.bentos-=count;}
    return count;
  }
  function applyReceipt(save,receipt,account,relics){
    if(!receipt||!uuid.test(receipt.id||'')||receipt.account!==account||!/^[a-f0-9]{64}$/.test(account)||!Number.isSafeInteger(receipt.sequence)||receipt.sequence<1||!Number.isSafeInteger(receipt.day)||receipt.day<1)throw Error('Invalid daily reward.');
    if(receipt.kind==='minute'&&(!Number.isSafeInteger(receipt.milestone)||!minuteSchedule[receipt.milestone-1]||!integer(receipt.cycle)))throw Error('Invalid minute reward.');
    const reward=receipt.kind==='minute'?minuteSchedule[receipt.milestone-1].reward:receipt.kind==='bonus'&&receipt.day>30?{diamonds:BONUS_DIAMONDS}:receipt.full===true&&receipt.day>30?{diamonds:TOTAL_DIAMONDS}:!receipt.kind&&receipt.day>30&&receipt.reward?.diamonds===1500?{diamonds:1500}:rewardFor(receipt.day);
    if(Object.keys(receipt.reward||{}).length!==Object.keys(reward).length||Object.keys(reward).some(key=>receipt.reward[key]!==reward[key])||(reward.pack&&!validPacks(reward.pack,reward.quantity,receipt.results,relics)))throw Error('Invalid daily reward contents.');
    const ledger=normalize(save.dailyRewards,relics);
    if(ledger.account===account&&ledger.sequence>=receipt.sequence)return false;
    if(ledger.account!==account){ledger.account=account;ledger.sequence=0;}
    if(reward.diamonds){const total=save.diamonds+reward.diamonds;if(!Number.isSafeInteger(total))throw Error('Diamond limit reached.');save.diamonds=total;}
    if(reward.potion)save.potions[reward.potion]=(save.potions[reward.potion]||0)+1;
    if(reward.bento)ledger.bentos+=reward.bento;
    if(reward.pack)ledger.packs.push({id:receipt.id,pack:reward.pack,results:receipt.results.map(keys=>keys.slice())});
    ledger.sequence=receipt.sequence;save.dailyRewards=ledger;fillBentos(save);return true;
  }
  function openPacks(save,relics){
    const group=save.dailyRewards.packs[0];if(!group)return null;
    if(!validPacks(group.pack,group.results.length,group.results,relics))throw Error('Invalid saved pack.');
    for(const key of group.results.flat())save.relics.items[key]=(save.relics.items[key]||0)+1;
    save.dailyRewards.packs.shift();return group;
  }
  return {MINUTE_CYCLE_MS,MINUTE_GRACE_MS,minuteSchedule,ACTIVE_MS,TAB_MS,BASE_DIAMONDS,TOTAL_DIAMONDS,BONUS_DIAMONDS,WAIT_MS,EXPIRE_MS,schedule,route,rewardFor,empty,normalize,fillBentos,applyReceipt,openPacks};
});
