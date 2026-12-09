import {createRelicShopService,createRelicShopHandler} from '../lib/relic-shop.mjs';
import {createRelicShopStore} from '../lib/relic-shop-store.mjs';
import {createPostgresRelicShopStore} from '../lib/relic-shop-postgres.mjs';
import {authenticateArcade} from '../lib/arcade-auth.mjs';
const legacy=createRelicShopStore();
const store=process.env.DATABASE_URL?createPostgresRelicShopStore({
  databaseUrl:process.env.DATABASE_URL,legacy,
  // The provider currently blocks archive downloads until January 3, 2027.
  legacyResumeAt:Date.parse('2027-01-03T00:00:00Z'),
}):legacy;
export default {fetch(request){
  const secret=process.env.PLAYTIME_SIGNING_SECRET;
  const service=createRelicShopService({store,secret});
  return createRelicShopHandler({service,authenticate:authenticateArcade,configured:!!secret&&(!process.env.VERCEL_ENV||process.env.VERCEL_ENV==='production')})(request);
}};
