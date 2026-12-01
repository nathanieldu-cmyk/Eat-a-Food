import {get, put, list, BlobPreconditionFailedError} from '@vercel/blob';
const prefix = 'playtime/v1/';
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
async function read(path) {
  const result = await get(path, {access:'private', useCache:false});
  if (!result) return null;
  return {value:await new Response(result.stream).json(), etag:result.blob.etag};
}
export function createBlobStore() {
  return {
    async started(now) {
      const path=prefix+'started.json';
      const found=await read(path); if(found) return found.value.startedAt;
      try { await put(path,JSON.stringify({startedAt:now}),{access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:'application/json'}); return now; }
      catch(error) { const existing=await read(path); if(existing) return existing.value.startedAt; throw error; }
    },
    async readVisitor(id) { return (await read(prefix+'visitors/'+id+'.json'))?.value || null; },
    async updateVisitor(id, change) {
      const path=prefix+'visitors/'+id+'.json';
      for(let attempt=0;attempt<6;attempt++) {
        const current=await read(path); const next=change(current?.value || null);
        if(next===null) return current?.value || null;
        try {
          await put(path,JSON.stringify(next),{access:'private',addRandomSuffix:false,allowOverwrite:!!current,ifMatch:current?.etag,contentType:'application/json',cacheControlMaxAge:60});
          return next;
        } catch(error) {
          if(attempt===5) throw error;
          if(!(error instanceof BlobPreconditionFailedError) && !/already exists|rate limit|too many requests/i.test(error.message)) throw error;
          await pause(200*2**attempt+Math.random()*100);
        }
      }
    },
    async totals() {
      let cursor, totalMs=0;
      do {
        const page=await list({prefix:prefix+'visitors/',limit:1000,cursor});
        for(let i=0;i<page.blobs.length;i+=8) {
          const batch=await Promise.all(page.blobs.slice(i,i+8).map(blob=>read(blob.pathname)));
          for(const item of batch) if(item && !item.value.excluded) totalMs+=item.value.totalMs;
        }
        cursor=page.hasMore?page.cursor:undefined;
      } while(cursor);
      return totalMs;
    },
  };
}
