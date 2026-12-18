const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'..','collection-ui.js'),'utf8');
function boot(){
 const handlers={},globalHandlers={},capture=new Set(),classes=new Set();
 const scroller={scrollTop:100,clientLeft:1,clientWidth:390,getBoundingClientRect:()=>({left:10}),classList:{add:n=>classes.add(n),remove:n=>classes.delete(n)},addEventListener:(n,f)=>handlers[n]=f,setPointerCapture:id=>capture.add(id),hasPointerCapture:id=>capture.has(id),releasePointerCapture:id=>capture.delete(id)};
 const context={window:{addEventListener:(n,f)=>globalHandlers[n]=f}};vm.runInNewContext(source.slice(source.indexOf('  function enableInventoryDrag('),source.indexOf('  const art='))+'\nglobalThis.attach=enableInventoryDrag;',context);context.attach(scroller);
 function fire(type,overrides={}){const event={pointerType:'mouse',button:0,pointerId:1,clientX:100,clientY:300,detail:1,target:{closest:()=>null},prevented:false,stopped:false,preventDefault(){this.prevented=true;},stopPropagation(){this.stopped=true;},...overrides};handlers[type](event);return event;}
 return {scroller,handlers,globalHandlers,capture,classes,fire};
}
test('inventory follows a held mouse immediately before release and capture keeps a drag connected',()=>{
 const g=boot();g.fire('pointerdown');assert.ok(g.capture.has(1));g.fire('pointermove',{clientY:270});assert.equal(g.scroller.scrollTop,130,'scroll changes before pointerup');assert.ok(g.classes.has('inventory-dragging'));g.fire('pointermove',{clientY:200});assert.equal(g.scroller.scrollTop,200);g.fire('pointerup',{clientY:200});assert.equal(g.capture.size,0);assert.equal(g.classes.size,0);g.fire('pointermove',{clientY:100});assert.equal(g.scroller.scrollTop,200);assert.ok(g.fire('click').stopped,'release cannot accidentally equip a card');
});
test('touch, pen, control clicks, secondary clicks and native scrollbar drags keep their default behavior',()=>{
 for(const event of [{pointerType:'touch'},{pointerType:'pen'},{button:2},{target:{closest:()=>({})}},{clientX:402}]){const g=boot(),down=g.fire('pointerdown',event);g.fire('pointermove',{clientY:200});assert.equal(g.scroller.scrollTop,100);assert.equal(g.capture.size,0);assert.equal(down.prevented,false);assert.equal(g.fire('click').stopped,false);}
});
test('small movements remain clicks; cancellation and losing focus stop dragging cleanly',()=>{
 const g=boot();g.fire('pointerdown');g.fire('pointermove',{clientY:298});assert.equal(g.scroller.scrollTop,100);assert.equal(g.classes.size,0);g.fire('pointerup');assert.equal(g.fire('click').stopped,false);
 for(const end of ['pointercancel','lostpointercapture','blur']){const h=boot();h.fire('pointerdown');h.fire('pointermove',{clientY:250});if(end==='blur')h.globalHandlers.blur();else h.fire(end);assert.equal(h.capture.size,0);assert.equal(h.classes.size,0);h.fire('pointermove',{clientY:150});assert.equal(h.scroller.scrollTop,150);h.fire('pointerdown',{target:{closest:()=>({})}});assert.equal(h.fire('click').stopped,false,'the next button click still works');}
});
