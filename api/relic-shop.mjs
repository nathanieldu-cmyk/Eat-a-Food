import {createRelicShopService,createRelicShopHandler} from '../lib/relic-shop.mjs';
import {createRelicShopStore} from '../lib/relic-shop-store.mjs';
import {authenticateArcade} from '../lib/arcade-auth.mjs';
const store=createRelicShopStore();
export default {fetch(request){
  const secret=process.env.PLAYTIME_SIGNING_SECRET;
  const service=createRelicShopService({store,secret});
  return createRelicShopHandler({service,authenticate:authenticateArcade,configured:!!secret&&(!process.env.VERCEL_ENV||process.env.VERCEL_ENV==='production')})(request);
}};
