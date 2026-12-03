import {get,head,put,BlobPreconditionFailedError} from '@vercel/blob';
const opaque=value=>String(value).replace(/^W\//,'').replace(/^"|"$/g,'');
export function createRelicShopStore() {
  async function read(path) {
    const result=await get(path,{access:'private',useCache:false,headers:{'Accept-Encoding':'identity'}});
    if(!result||result.statusCode!==200)return null;
    let etag=result.blob.etag;
    if(etag.startsWith('W/')){const metadata=await head(path);if(opaque(metadata.etag)!==opaque(etag))throw Error('Shop changed while loading');etag=metadata.etag;}
    return {value:await new Response(result.stream).json(),etag};
  }
  return {
    async read(path){return (await read(path))?.value||null;},
    async update(path,change){
      for(let attempt=0;attempt<6;attempt++){
        const current=await read(path),next=change(current?.value||null);if(next===null)return current?.value||null;
        try{
          await put(path,JSON.stringify(next),{access:'private',addRandomSuffix:false,allowOverwrite:!!current,...(current?{ifMatch:current.etag}:{}),contentType:'application/json',cacheControlMaxAge:60});
          return next;
        }catch(error){
          if(attempt===5||(!(error instanceof BlobPreconditionFailedError)&&!/already exists|rate limit|too many requests/i.test(error.message)))throw error;
          await new Promise(resolve=>setTimeout(resolve,150*2**attempt+Math.random()*100));
        }
      }
    },
  };
}
