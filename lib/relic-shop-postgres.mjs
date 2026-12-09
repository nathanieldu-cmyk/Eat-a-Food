import {neon} from '@neondatabase/serverless';

export function createPostgresRelicShopStore({databaseUrl,sql=neon(databaseUrl),legacy,legacyResumeAt=0,now=Date.now,pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))}) {
  let schema,legacyRetryAt=legacyResumeAt;
  function ready() {
    return schema??=sql.transaction([
      sql.query("SELECT pg_advisory_xact_lock(hashtext('eat_a_food_relic_shop_v1'))"),
      sql.query(`CREATE TABLE IF NOT EXISTS eat_a_food_relic_shop_v1 (
        player_key text PRIMARY KEY,
        revision bigint NOT NULL DEFAULT 1,
        payload jsonb NOT NULL,
        legacy_imported boolean NOT NULL DEFAULT false
      )`),
    ]).catch(error=>{schema=undefined;throw error;});
  }
  async function row(path) {
    await ready();
    const [value]=await sql.query('SELECT revision::text AS revision, payload AS value, legacy_imported FROM eat_a_food_relic_shop_v1 WHERE player_key = $1',[path]);
    return value||null;
  }
  async function write(path,value,current,imported=current?.legacy_imported||!legacy) {
    const params=[path,JSON.stringify(value),imported];
    const rows=current
      ? await sql.query('UPDATE eat_a_food_relic_shop_v1 SET payload = $2::jsonb, legacy_imported = $3, revision = revision + 1 WHERE player_key = $1 AND revision = $4::bigint RETURNING revision::text AS revision',[...params,current.revision])
      : await sql.query('INSERT INTO eat_a_food_relic_shop_v1 (player_key, payload, legacy_imported) VALUES ($1, $2::jsonb, $3) ON CONFLICT (player_key) DO NOTHING RETURNING revision::text AS revision',params);
    return rows[0]?{revision:rows[0].revision,value,legacy_imported:imported}:null;
  }
  async function load(path) {
    let current=await row(path);
    if(!legacy||current?.legacy_imported||now()<legacyRetryAt)return current;
    let old;
    try {old=await legacy.read(path);}
    catch(error){
      // Keep the suspended archive intact and retry after its access recovers.
      if(!/403|suspended|quota/i.test(error.message))throw error;
      legacyRetryAt=now()+60*60*1000;return current;
    }
    for(let attempt=0;attempt<12;attempt++){
      if(current?.legacy_imported)return current;
      let merged=current?.value||old||null;
      if(old&&current?.value){
        const receipts=new Map((old.receipts||[]).map(receipt=>[receipt.id,receipt]));
        for(const receipt of current.value.receipts||[])receipts.set(receipt.id,receipt);
        const latest=current.value.slot>=old.slot?current.value:old;
        merged={...latest,receipts:[...receipts.values()]};
      }
      const saved=await write(path,merged,current,true);
      if(saved)return saved;
      current=await row(path);
    }
    throw Error('The shop is busy. Please try again.');
  }
  return {
    async read(path){return (await load(path))?.value||null;},
    async update(path,change){
      for(let attempt=0;attempt<12;attempt++){
        const current=await load(path),next=change(current?.value||null);
        if(next===null)return current?.value||null;
        if(await write(path,next,current))return next;
        await pause(10+attempt*10);
      }
      throw Error('The shop is busy. Please try again.');
    },
  };
}
