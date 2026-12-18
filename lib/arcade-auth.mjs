import {createRemoteJWKSet,jwtVerify} from 'jose';
const issuer='https://fair-chamois-8337.clerk.accounts.dev';
const keys=createRemoteJWKSet(new URL(issuer+'/.well-known/jwks.json'));
const parties=new Set(['https://eat-a-food.vercel.app','https://eat-a-food-eta.vercel.app','https://play-food-arcade.vercel.app']);
export function createArcadeAuthenticator({keySet=keys,currentDate}={}) {
 return async function authenticateArcade(request) {
  const header=request.headers.get('authorization')||'';if(!header.startsWith('Bearer '))return null;
  const {payload}=await jwtVerify(header.slice(7),keySet,{issuer,...(currentDate?{currentDate:currentDate()}:{}),algorithms:['RS256'],clockTolerance:5});
  if(typeof payload.sub!=='string'||!/^user_[a-zA-Z0-9]+$/.test(payload.sub)||typeof payload.sid!=='string'||!payload.sid.startsWith('sess_')||!Number.isFinite(payload.exp)||payload.sts==='pending'||(payload.azp!==undefined&&!parties.has(payload.azp)))return null;
  return payload.sub;
 };
}
export const authenticateArcade=createArcadeAuthenticator();
