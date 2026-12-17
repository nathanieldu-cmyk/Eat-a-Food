const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {pathToFileURL}=require('node:url'),root=path.resolve(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const canonical=html=>html.replace(/food-art-\d+-/g,'food-art-ID-');
function boot(){const context=vm.createContext({window:{}});for(const name of ['foods.js','food-art.js','bento-opening.js'])vm.runInContext(read(name),context);return context.window;}
test('all foods have distinct vector illustrations; all four variants retain their food identity',()=>{
 const {FOOD_LIST,GameFoodArt:a}=boot();assert.equal(a.names.length,FOOD_LIST.length);const images=new Set();
 for(const food of FOOD_LIST){const html=a.render(food);assert.match(html,/<svg class="food-illustration"/);assert.ok(html.includes(`data-food-art="${food.name}"`));assert.doesNotMatch(html,/food-fallback|undefined|NaN|<script/);images.add(html);
   for(const [prefix,flag,variant] of [['Golden ','isGolden','golden'],['Rainbow ','isShiny','rainbow'],['Shadow ','isShadow','shadow']]){
     const icon=a.render({...food,name:prefix+food.name,baseName:food.name,[flag]:true});assert.ok(icon.includes(`data-food-art="${food.name}"`));assert.ok(icon.includes(`data-food-variant="${variant}"`));assert.equal((icon.match(/class="food-icon-sparkle"/g)||[]).length,6);assert.equal(canonical(icon.match(/<svg[\s\S]*?<\/svg>/)[0]),canonical(html.match(/<svg[\s\S]*?<\/svg>/)[0]));
   }
 }assert.equal(images.size,FOOD_LIST.length);
});
test('inventory and mixed Bento reveals use identical icons for every eligible food and variant',()=>{
 const w=boot(),game=read('game.js'),start=game.indexOf('  function foodIconHtml('),end=game.indexOf('\n  const POTION_DURATION_MS',start),c=vm.createContext({window:w});vm.runInContext(game.slice(start,end)+'\nglobalThis.icon=foodIconHtml;',c);
 const controller=w.GameBentoOpeningController.createController(()=>{},{schedule:()=>0,cancel(){}});
 for(const food of w.FOOD_LIST.filter(f=>['rare','epic','legendary','mythic'].includes(f.rarity))){
   for(const [variant,prefix,flag] of [['normal','',null],['gold','Golden ','isGolden'],['rainbow','Rainbow ','isShiny']]){
     const tier={...food,name:prefix+food.name,...(flag?{[flag]:true,baseName:food.name}:{})},record={name:tier.name,emoji:food.emoji,rarity:food.rarity,odds:food.odds,variant};
     assert.equal(controller.show([{type:variant,foods:[record,record,record]}]),true);const pull=controller.snapshot().box.foods[0];assert.equal(pull.count,3);assert.equal(canonical(w.GameFoodArt.render(pull)),canonical(c.icon(tier)),tier.name);controller.close();
   }
 }
});
test('the three stands have finite geometry, distinct displays and a bounded render cost',async()=>{
 const THREE=await import(pathToFileURL(path.join(root,'vendor/three.module.js')).href),window={};vm.runInNewContext(read('market-stands.js'),{window});const signatures=[];
 for(const type of ['shop','craft','relic']){const {group,focal}=window.GameMarketStands.create(THREE,type);group.updateMatrixWorld(true);let meshes=0,triangles=0;group.traverse(node=>{if(!node.isMesh)return;meshes++;triangles+=(node.geometry.index?.count||node.geometry.attributes.position.count)/3;assert.ok([...node.geometry.attributes.position.array].every(Number.isFinite));assert.ok(node.material.isMeshStandardMaterial);});assert.ok(meshes<25,`${type}: ${meshes} drawables`);assert.ok(triangles<18000,`${type}: ${triangles} triangles`);if(type!=='shop')assert.ok(focal?.parent===group);const box=new THREE.Box3().setFromObject(group),size=box.getSize(new THREE.Vector3());assert.ok(size.x<100&&size.z<215&&size.y<165);signatures.push(triangles);}
 assert.equal(new Set(signatures).size,3);
});

test('adjacent shaded icons have unique paint references across repeated foods and variants',()=>{
 const w=boot(),ids=new Set();
 for(const food of [...w.FOOD_LIST,...w.FOOD_LIST])for(const variant of ['normal','gold','rainbow','shadow']){
   const html=w.GameFoodArt.render({...food,variant}),local=[...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]);assert.ok(local.length>0,food.name);
   for(const id of local){assert.ok(!ids.has(id),'duplicate paint reference '+id);ids.add(id);}
   for(const [,ref] of html.matchAll(/url\(#([^)]+)\)/g))assert.ok(local.includes(ref),'missing paint '+ref);
   assert.doesNotMatch(html,/food-paint-|NaN|undefined/);
 }
});
