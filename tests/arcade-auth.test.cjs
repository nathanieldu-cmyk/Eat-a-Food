const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const auth=import(pathToFileURL(path.resolve(__dirname,'../lib/arcade-auth.mjs')).href);
const setup=(async()=>{
 const jose=await import('jose'),{privateKey,publicKey}=await jose.generateKeyPair('RS256');const jwk=await jose.exportJWK(publicKey);jwk.kid='test';jwk.alg='RS256';
 const clock=Date.parse('2026-12-02T18:00:00Z'),{createArcadeAuthenticator}=await auth;
 const verify=createArcadeAuthenticator({keySet:jose.createLocalJWKSet({keys:[jwk]}),currentDate:()=>new Date(clock)});
 const token=(extra={})=>new jose.SignJWT({sid:'sess_test',azp:'https://eat-a-food-eta.vercel.app',...extra}).setProtectedHeader({alg:'RS256',kid:'test'}).setIssuer('https://fair-chamois-8337.clerk.accounts.dev').setSubject('user_test').setIssuedAt(clock/1000).setNotBefore(clock/1000-5).setExpirationTime(clock/1000+60).sign(privateKey);
 const request=token=>new Request('https://eat-a-food-eta.vercel.app/api/relic-shop',{headers:token?{Authorization:'Bearer '+token}:{}});
 return {verify,token,request,jose,privateKey,clock};
})();
test('shop identity comes from a verified existing Clerk account session',async()=>{
 const g=await setup;assert.equal(await g.verify(g.request(await g.token())),'user_test');assert.equal(await g.verify(g.request()),null);
 assert.equal(await g.verify(g.request(await g.token({azp:'https://play-food-arcade.vercel.app'}))),'user_test');
 assert.equal(await g.verify(g.request(await g.token({azp:'https://eat-a-food.vercel.app'}))),'user_test');
});
test('untrusted origins, pending sessions, unsigned identifiers and expired JWTs cannot select a stock account',async()=>{
 const g=await setup;
 assert.equal(await g.verify(g.request(await g.token({azp:'https://untrusted.test'}))),null);
 assert.equal(await g.verify(g.request(await g.token({sts:'pending'}))),null);
 await assert.rejects(g.verify(g.request('user_someone_else')));
 const expired=await new g.jose.SignJWT({sid:'sess_test',azp:'https://eat-a-food-eta.vercel.app'}).setProtectedHeader({alg:'RS256',kid:'test'}).setIssuer('https://fair-chamois-8337.clerk.accounts.dev').setSubject('user_test').setExpirationTime(g.clock/1000-60).sign(g.privateKey);
 await assert.rejects(g.verify(g.request(expired)));
 const valid=await g.token(),parts=valid.split('.');parts[1]=Buffer.from(JSON.stringify({sub:'user_victim',sid:'sess_test',exp:g.clock/1000+60})).toString('base64url');await assert.rejects(g.verify(g.request(parts.join('.'))));
});
