(() => {
  function create(THREE,type){
    const root=new THREE.Group(),accent={shop:0xe8bb72,craft:0xbca3df,relic:0x9bc7ad}[type]||0xe8bb72;
    const material=(color,metalness=0,roughness=.65)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
    const wood=material(0x684632),dark=material(0x382b25),cream=material(0xf1dcb7),trim=material(0xc99e61,.45,.35),cloth=material(accent),lightCloth=material(0xf4e3c5),accentMat=material(accent,.15,.4);
    function mesh(geometry,mat,x,y,z,parent=root){const item=new THREE.Mesh(geometry,mat);item.position.set(x,y,z);parent.add(item);return item;}
    const box=(w,h,d,mat,x,y,z,parent)=>mesh(new THREE.BoxGeometry(w,h,d),mat,x,y,z,parent);
    const cylinder=(a,b,h,mat,x,y,z,n=12)=>mesh(new THREE.CylinderGeometry(a,b,h,n),mat,x,y,z);
    // Layered walnut base, brass foot rail, inset cabinet panels and cream counter.
    box(65,5,182,dark,0,3,0);box(58,40,170,wood,0,25,0);box(64,4,178,trim,0,47,0);box(69,5,183,cream,0,51,0);
    for(const x of [-30,30])for(const z of [-57,0,57]){box(2,27,45,dark,x,25,z);box(2.5,2,37,trim,x*1.03,36,z);box(3,2,34,trim,x*1.03,13,z);}
    for(const x of [-27,27])for(const z of [-82,82]){cylinder(2.8,3.5,88,wood,x,96,z);cylinder(4,4,5,trim,x,57,z);cylinder(4,4,5,trim,x,131,z);}
    // Pitched striped canvas with a scalloped valance; shared palette with the menus.
    for(let i=0;i<8;i++){
      const z=-84+i*24,mat=i%2?lightCloth:cloth;
      const left=box(44,4,24,mat,-20,143,z),right=box(44,4,24,mat,20,143,z);left.rotation.z=.22;right.rotation.z=-.22;
      for(const x of [-40,40]){box(3,12,24,mat,x,132,z);const scallop=mesh(new THREE.CylinderGeometry(6,6,3,10),mat,x,126,z);scallop.rotation.z=Math.PI/2;scallop.scale.x=2;}
    }
    box(4,4,198,trim,0,150,0);
    // Brass medallion and inlaid glowing emblem on the customer side.
    const medallion=cylinder(12,12,3,dark,-32,27,0,24);medallion.rotation.z=Math.PI/2;
    const emblem=mesh(new THREE.OctahedronGeometry(6),accentMat,-35,27,0);emblem.scale.x=.3;
    const lanternMat=new THREE.MeshStandardMaterial({color:0xffdda1,emissive:0xe5ac55,emissiveIntensity:.65,roughness:.4});
    for(const z of [-77,77]){box(6,10,6,lanternMat,-34,112,z);box(9,2,9,dark,-34,118,z);box(8,2,8,trim,-34,106,z);}
    let focal=null;
    if(type==='shop'){
      for(const [i,color] of [0xeec566,0xb7c2e5,0xb295d9].entries()){
        const z=-49+i*46,liquid=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.15,roughness:.28,metalness:.15});
        mesh(new THREE.SphereGeometry(8,12,8),liquid,0,64,z);cylinder(3,3,10,cream,0,74,z);cylinder(3.5,3.5,3,wood,0,81,z);
        box(3,9,7,cream,-7,64,z);box(8,2,10,trim,0,55,z);
      }
      const bento=new THREE.Group();box(21,7,33,dark,18,58,56,bento);box(22,3,34,accentMat,18,63,56,bento);box(2,2,31,trim,18,65,56,bento);root.add(bento);
    }else if(type==='craft'){
      cylinder(17,12,5,trim,0,56,-34,20);
      const bowl=mesh(new THREE.SphereGeometry(15,16,10,0,Math.PI*2,0,Math.PI/2),accentMat,0,61,-34);bowl.rotation.z=Math.PI;
      cylinder(16,16,2,cream,0,61,-34,24);
      const spoon=cylinder(1.5,1.5,27,wood,0,75,-34,8);spoon.rotation.x=.5;
      cylinder(15,18,5,dark,2,57,31,20);cylinder(13,13,2,trim,2,60,31,20);
      focal=mesh(new THREE.OctahedronGeometry(12),new THREE.MeshStandardMaterial({color:0xded3f3,emissive:0x9470bb,emissiveIntensity:.4,metalness:.35,roughness:.3}),2,81,31);
      for(const z of [56,66]){const scroll=cylinder(3.5,3.5,30,cream,-6,58,z,10);scroll.rotation.z=Math.PI/2;}
    }else{
      for(const [i,color] of [0xdacbb0,0xb8a1d9,0xa5cbb5].entries()){
        const z=-53+i*45,m=material(color,.25,.4);box(23,4,33,dark,0,56,z);box(17,27,8,m,0,72,z);box(19,3,10,trim,0,86,z);box(19,3,10,trim,0,58,z);
        const crest=mesh(new THREE.OctahedronGeometry(5),cream,-9,72,z);crest.scale.x=.3;
      }
      focal=mesh(new THREE.OctahedronGeometry(10),new THREE.MeshStandardMaterial({color:0xc1e0c4,emissive:0x4c8d75,emissiveIntensity:.4,metalness:.4,roughness:.3}),0,108,0);
    }
    // Bake stationary details by material so the richer stalls stay inexpensive on phones.
    root.updateMatrixWorld(true);
    const batches=new Map(),stationary=[];
    root.traverse(node=>{if(node.isMesh&&node!==focal)stationary.push(node);});
    for(const node of stationary){
      const geometry=node.geometry.index?node.geometry.toNonIndexed():node.geometry.clone();geometry.applyMatrix4(node.matrixWorld);
      if(!batches.has(node.material))batches.set(node.material,[]);batches.get(node.material).push(geometry);
      node.parent.remove(node);node.geometry.dispose();
    }
    for(const [mat,geometries] of batches){
      const merged=new THREE.BufferGeometry();
      for(const name of ['position','normal','uv']){
        const size=geometries[0].getAttribute(name).itemSize,total=geometries.reduce((sum,g)=>sum+g.getAttribute(name).array.length,0),values=new Float32Array(total);let offset=0;
        for(const geometry of geometries){const data=geometry.getAttribute(name).array;values.set(data,offset);offset+=data.length;}
        merged.setAttribute(name,new THREE.BufferAttribute(values,size));
      }
      merged.computeBoundingSphere();root.add(new THREE.Mesh(merged,mat));for(const geometry of geometries)geometry.dispose();
    }
    return {group:root,focal};
  }
  window.GameMarketStands={create};
})();
