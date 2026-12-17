import {createDailyService,createDailyHandler} from '../lib/daily-rewards.mjs';
import {createPostgresRelicShopStore} from '../lib/relic-shop-postgres.mjs';
import {authenticateArcade} from '../lib/arcade-auth.mjs';
import {encodeDaily} from '../lib/daily-codec.mjs';
const store=process.env.DATABASE_URL?createPostgresRelicShopStore({databaseUrl:process.env.DATABASE_URL}):null;
const service=store?createDailyService({store}):null;
export default {fetch(request){return createDailyHandler({service,authenticate:authenticateArcade,encode:encodeDaily,configured:!!store&&(!process.env.VERCEL_ENV||process.env.VERCEL_ENV==='production')})(request);}};
