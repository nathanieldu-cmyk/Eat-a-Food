import {createBlobStore} from '../lib/playtime-store.mjs';
import {createPlaytimeHandler} from '../lib/playtime.mjs';
const store=createBlobStore();
export default {fetch(request) {
  if(process.env.VERCEL_ENV && process.env.VERCEL_ENV!=='production') return Response.json({error:'Tracking is enabled only in production'}, {status:503});
  return createPlaytimeHandler({store,secret:process.env.PLAYTIME_SIGNING_SECRET,reportKey:process.env.PLAYTIME_REPORT_KEY})(request);
}};
