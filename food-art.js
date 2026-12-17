(() => {
  let serial=0;
  const paints=new Map();
  const naturalColors={'#e56854':'#c94532','#f4a03e':'#ed8d1c','#f3aa8b':'#e99a70','#e36e54':'#d43c27','#f9dc69':'#eaca32','#a08ac8':'#704383','#7f94c9':'#4c6593','#d6686c':'#a8343d','#e78075':'#bc3c42','#e9847c':'#d5473c','#b8d67b':'#a0c449','#ee8c81':'#de5350','#8cb877':'#578543','#ddba84':'#c8a573','#eea15b':'#e58632','#f3cf6d':'#eac147','#e5c392':'#cfac79','#d8b48c':'#bd966c','#f4cb70':'#eac05e','#c87a70':'#9e5b42','#e7a0b9':'#d98daa','#ecc58c':'#d39b58','#93674b':'#68432e','#98ba77':'#729a41','#edab92':'#e88d72','#91af69':'#557d38','#d6d79b':'#cbda89','#b4875f':'#91633e','#815440':'#57382b','#a26a4a':'#76503a','#e2b16b':'#cda065','#edcb86':'#dfb16a','#f5e6c9':'#e8dcc4','#f7e6bd':'#f1e3c9','#94bd7b':'#719c4d','#c3dad0':'#d1ded9','#f0c6a3':'#b38a60'};
  const natural=color=>naturalColors[color]||color;
  function shade(hex,target,amount){const n=parseInt(hex.slice(1),16),t=parseInt(target.slice(1),16);return '#'+[16,8,0].map(shift=>Math.round(((n>>shift)&255)*(1-amount)+((t>>shift)&255)*amount).toString(16).padStart(2,'0')).join('');}
  function paint(color,round=false){
    color=natural(color);
    if(!/^#[a-f\d]{6}$/i.test(color))return color;
    const key=(round?'r':'l')+color.slice(1).toLowerCase();
    if(!paints.has(key)){
      const stops=`<stop stop-color="${shade(color,'#fff9e8',.27)}"/><stop offset=".36" stop-color="${color}"/><stop offset=".78" stop-color="${shade(color,'#382b24',.17)}"/><stop offset="1" stop-color="${shade(color,'#29241e',.35)}"/>`;
      paints.set(key,round?`<radialGradient id="PAINT" cx=".3" cy=".22" r=".85">${stops}</radialGradient>`:`<linearGradient id="PAINT" x1=".15" y1="0" x2=".8" y2="1">${stops}</linearGradient>`);
    }
    return `url(#food-paint-${key})`;
  }
  const edge=(fill,stroke)=>stroke==='#654632'&&/^#[a-f\d]{6}$/i.test(fill)?shade(natural(fill),'#362d24',.4):stroke;
  const p=(d,fill,stroke='#654632',w=2.1)=>`<path d="${d}" fill="${paint(fill)}" stroke="${edge(fill,stroke)}" stroke-width="${fill==='none'?w*.55:Math.min(.75,w*.4)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const c=(x,y,r,fill,stroke='#654632',w=2.1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${r>5?paint(fill,true):natural(fill)}" stroke="${edge(fill,stroke)}" stroke-width="${Math.min(.75,w*.4)}"/>`;
  const e=(x,y,rx,ry,fill,stroke='none')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${paint(fill,true)}" stroke="${edge(fill,stroke)}" stroke-width=".65"/>`;
  const r=(x,y,w,h,fill,rx=5)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${paint(fill)}" stroke="${edge(fill,'#654632')}" stroke-width=".65"/>`;
  const leaf=(x=48,y=20)=>p(`M${x} ${y}q2-16 20-12-3 16-20 12`,'#68904c','#496f43')+p(`m${x+2} ${y-1} 13-8m-7 4 1-5m1 5 6 0`,'none','#b0c487',.9);
  const dots=(a,color,size=2)=>a.map(([x,y])=>c(x,y,size,color,'none')).join('');
  const shine=p('M28 42q2-8 9-10','none','#fff8df',4);
  const fruit=(color,shape='M48 29c-31-19-42 16-28 37 16 24 20 9 28 13 9-4 17 12 29-14 13-27-5-48-29-36Z')=>p(shape,color)+p('M48 29q-4-14 3-19','none','#775039',4)+leaf()+shine;
  const bowl=(inside)=>e(48,53,34,12,'#f3e3be','#725541')+inside+p('M14 53q4 31 34 32 29-1 34-32-30 19-68 0Z','#c3dad0')+p('M23 65q5 12 16 13','none','#eff9de',3);
  const cup=(color,inside)=>p('M25 26h46l-6 55H31Z',color)+inside+p('M30 31v31','none','#fff8df',4);
  const scoop=(x,y,color)=>c(x,y,15,color)+p(`M${x-9} ${y-3}q1-5 6-6`,'none','#fff8e7',3);
  function scalloped(cx,cy,rx,ry,lobes=16){
    let d=`M${cx+rx} ${cy}`;
    for(let i=0;i<lobes;i++){const a=(i+.5)*Math.PI*2/lobes,b=(i+1)*Math.PI*2/lobes;d+=`Q${(cx+Math.cos(a)*rx*1.095).toFixed(2)} ${(cy+Math.sin(a)*ry*1.095).toFixed(2)} ${(cx+Math.cos(b)*rx).toFixed(2)} ${(cy+Math.sin(b)*ry).toFixed(2)}`;}
    return d+'Z';
  }
  const art={
    Apple:fruit('#e56854')+p('M60 69q9-5 11-15','none','#c45e48',2),
    Orange:c(48,53,32,'#f4a03e')+leaf(46,24)+p('m46 25 2-11','none','#7d6139',3)+p('M27 44q3-9 10-12','none','#ffe4a3',3)+dots([[30,57],[35,68],[47,73],[62,64],[68,49],[53,32],[25,50]],'#d88b38',1.2),
    Peach:p('M48 31C21 8 5 45 20 67q15 17 28 16 19 0 30-22C91 33 68 12 48 31Z','#f3aa8b')+leaf(46,24)+p('M49 32q-10 24-1 44','none','#d17d65',2)+p('M26 43q2-9 9-10','none','#ffe5bf',3),
    Tomato:p('M48 31C20 15 8 40 18 64q8 18 30 18 29 1 34-26C87 30 69 19 48 31Z','#e36e54')+p('m48 32-19-10 14 1 6-13 4 14 17-4-13 11 5 9-13-5-12 6Z','#7fa760','#496f43',1.8)+p('M27 45q3-7 8-8','none','#ffc1a0',3),
    Lemon:p('M16 47q11-30 35-24 20 2 28 22l4 6-7 5Q57 84 35 74 19 68 16 55l-4-3Z','#f9dc69')+leaf(49,23)+shine,
    Grapes:leaf(40,21)+[[34,31],[54,31],[25,46],[45,47],[65,46],[35,63],[55,64],[46,78]].map(([x,y])=>c(x,y,11,'#a08ac8')+c(x-3,y-3,2.5,'#dbc8e9','none')).join(''),
    Blueberry:[[31,44],[60,40],[48,66]].map(([x,y])=>c(x,y,19,'#7f94c9')+p(`m${x} ${y-7} 3 4 5-1-2 4 2 4-5-1-3 4-1-5-4-1 4-3Z`,'#495f93','#495f93',1)).join('')+leaf(39,23),
    Cherry:p('M30 58q13-24 19-43 7 25 18 36','none','#6c8b4e',4)+leaf(49,20)+c(29,65,19,'#d6686c')+c(66,63,19,'#e78075')+p('m20 58 5-4m31 2 5-3','none','#ffd5b3',4),
    Strawberry:p('M18 36q5-21 30-10 26-12 31 10-3 27-30 47Q20 65 18 36Z','#e9847c')+p('m48 29-19-9 12 0 7-12 6 14 14-3-12 12Z','#8caf71','#496f43')+dots([[30,40],[46,44],[64,39],[36,55],[57,56],[48,69]],'#ffe2a3',2.3),
    Kiwi:e(48,51,33,32,'#a67e56','#654632')+e(48,49,27,27,'#b8d67b')+e(48,49,8,14,'#fff1bd')+dots([[34,33],[29,48],[35,64],[60,33],[66,49],[60,65],[48,26],[48,74]],'#4e573b'),
    Watermelon:p('M12 31h72Q80 78 48 84 16 77 12 31Z','#8cb877')+p('M19 33h58Q72 69 48 77 24 69 19 33Z','#fff0bc','none')+p('M23 33h50Q68 63 48 71 28 62 23 33Z','#ee8c81','none')+dots([[34,43],[48,54],[61,43],[39,58],[57,59]],'#775140',2.4),
    Candy:p('m31 41-20-9 4 17-4 16 21-9m32-15 20-9-4 17 4 16-21-9','#c0a1d8')+r(26,30,44,40,'#ec9bb4',13)+p('m36 32 24 35m-12-35 15 23','none','#ffdfb2',7),
    Cookie:p('M48 16q11-2 20 7 15 4 12 18 7 11 0 23-3 14-17 15-13 9-25 1-17 1-21-14-8-10-2-23-1-15 12-20 8-10 21-7Z','#e2b16b')+dots([[28,34],[38,23],[65,58],[30,68],[50,75],[73,42],[55,29]],'#bd8d53',1.4)+[[33,31],[59,34],[44,51],[26,58],[62,66],[62,49],[43,71]].map(([x,y])=>p(`m${x-4} ${y-3} 6-1 2 6-7 2Z`,'#82533b','#70462f',1.2)).join('')+p('M24 43q0-9 6-13','none','#f9dca3',2.5),
    Popcorn:p('M22 42h52l-7 41H29Z','#e6b0a2')+p('m31 44 4 36m13-36v37m16-37-4 36','none','#fff0ca',8)+[[27,39],[41,33],[59,32],[73,38],[32,23],[50,20],[65,22]].map(([x,y])=>p(`M${x-8} ${y}q-4-9 4-9 6-8 11 1 9 0 5 9-8 8-20-1Z`,'#f3dd9d','#b29961',1.8)).join(''),
    Cupcake:p('m21 49 9 33h36l9-33Z','#b8cdb5')+p('m32 55 5 22m11-22v22m15-22-5 22','none','#8ca690',2)+p('M18 47q-4-13 10-17-5-11 12-14 12-18 19 4 17-1 15 14 15 4 4 16Z','#e8b2bd')+p('M31 31q16 4 31-4M25 43q23 5 45-2','none','#f9d7ce',3)+c(48,12,5,'#d17d6d'),
    Croissant:p('M13 63q-8-24 15-33 20-17 43 0 24 10 13 35-4 10-16 5l-5-14q-16-9-29 1l-6 14q-13 4-15-8Z','#deb078')+p('m30 31 6 24m11-30v26m17-22-4 26m-42-7 8 9m52-10-9 11','none','#b88753',2.5)+p('m36 31 6 16m10-18 2 15','none','#ffda9b',4),
    Toast:p('M22 41c-21-29 73-31 53 0v39H22Z','#c88b54')+p('M29 42c-17-23 57-25 39 0v31H29Z','#f5dca5','none')+r(38,43,22,18,'#f3bd68',4),
    Peanut:`<g transform="rotate(27 48 48)">${p('M48 10C30 9 23 25 31 38c7 10 7 13 0 23-13 19 0 29 15 25 19-4 22-17 15-30-5-9-5-13 1-23 8-14 0-24-14-23Z','#caa36e')}${p('M47 14C32 19 34 30 40 39q8 12-1 24-9 15 5 19M51 14q15 7 6 23-9 13 1 27 6 11-7 18','none','#9c794a',1.3)}${p('m33 23 26 2M32 29l27 4M35 36l21 3M39 44l15 2M38 53l17 2M33 62l27 3M32 70l30 3M36 78l23 2M43 15q-8 13 3 29t-5 38m12-65q6 14-3 30t4 32','none','#e6c68d',1.4)}${p('M48 12q-2 17 2 31t-3 40','none','#ae8754',1.1)}</g>`,
    Carrot:p('M61 27Q16 41 20 82 56 69 74 40Z','#eea15b')+p('m60 29 1-20 9 14 12-11-5 22Z','#9abb76','#496f43')+p('m38 47 10 7m-19 7 9 6m11-28 10 7','none','#ce783f',3),
    Corn:p('M38 17q27-4 28 26v35H28V40Z','#f3cf6d')+p('M38 24v49m10-49v49m10-46v43M30 38h34M29 49h36M29 60h36','none','#c89b49',2)+p('M12 44q30 6 35 40Q19 87 12 44Z','#87b27b','#496f43')+p('M82 39Q55 49 47 84q28 4 35-45Z','#a4c58b','#496f43'),
    Onion:p('M47 14q-2 14-18 25C-2 71 29 86 48 84c29 1 51-23 18-47Q51 28 51 14Z','#e5c392')+p('M46 25Q16 70 43 78m8-50q26 38 4 49M47 16l-4-9m8 10 5-11','none','#ba925f',2.5),
    Potato:p('M17 41q1-27 27-24 24-6 33 17 18 36-11 45-31 15-45-6-9-15-4-32Z','#d8b48c')+dots([[30,34],[58,28],[66,50],[39,61],[56,75],[26,58]],'#a17c56',2.5)+shine,
    Cheese:p('m16 46 53-27 13 24v34H16Z','#f4cb70')+p('M16 46h66L69 19Z','#ffe4a0')+c(31,61,7,'#d7a454','none')+c(61,65,9,'#d7a454','none')+c(66,35,4,'#e5b85f','none'),
    Coffee:e(48,79,35,7,'#c8d9ce','#725541')+p('M68 39q29-8 17 16-7 7-19 3','none','#e5e4ce',7)+p('M21 36h49v27Q66 80 46 78 24 77 21 60Z','#e6e7d5')+e(45,36,25,8,'#855945','#654632')+e(45,34,18,4,'#c59368')+p('M38 24q-9-7 0-14m14 14q-7-7 0-14','none','#d9c7ac',3),
    Pancakes:[69,58,47].map(y=>e(48,y,34,12,'#d99c5d','#765039')+e(48,y-4,33,10,'#f6d59a')).join('')+p('M26 40q6-9 21-6 15-7 25 7l-9 3v14q-5 7-9-1V45l-13-3-5 12q-8 3-7-6Z','#bc7946','none')+r(38,29,22,12,'#f9e2a0',2),
    Baugette:p('M14 65 61 18q20-10 23 10 2 7-9 18L33 83Q11 94 14 65Z','#e0ae6d')+p('m55 29 13 11M42 42l13 11M29 55l13 11','none','#ffdda3',7),
    Pepper:p('M71 28Q88 67 18 83q32-23 24-45 2-21 29-10Z','#df7971')+p('M58 30q-1-21 16-20','none','#78985e',6)+p('M54 39q6 14-6 28','none','#ffc0a0',4),
    Salad:bowl(p('M17 48q-5-14 10-13-6-16 10-14 5-15 16-1 13-15 17 3 20-2 11 14 13 11-3 19Z','#94bd7b','#4e7946')+c(31,40,8,'#e88d77')+c(62,44,8,'#e88d77')+r(40,36,12,12,'#e8d090',2)),
    SnowCone:p('m25 50 23 35 23-35Z','#ebd5b5')+p('M17 49q-4-20 15-26 16-25 34-1 19 6 14 28Z','#9ecbda')+p('M18 43q7-23 28-17 15 0 12 23H18Z','#e8a4ba','none')+p('m38 55 15 21m5-21L43 74','none','#c1a17c',2),
    Egg:p('M48 13C31 13 17 47 20 64q4 21 28 21 28 0 29-25C77 42 63 13 48 13Z','#f5e6c9')+p('M32 36q5-9 12-11','none','#fffbed',5),
    Soda:cup('#dc8c80',p('M29 45h38l-3 25H32Z','#f3dca5','none')+p('m44 52 12 3-12 8 8-10','none','#c36b62',3))+e(48,26,27,5,'#ecd9b6','#654632')+p('m51 46 7-33 13-6','none','#95c4b3',5),
    LavaCake:e(48,80,37,7,'#ccdbd1')+p('m25 35-8 39q32 15 63 0l-9-39Z','#98624b')+e(48,35,24,12,'#714a3c','#654632')+p('M29 34q18-13 35-1l-5 9-4-1v20q-6 8-9 0V42l-9 1-2 14q-5 5-8-2Z','#d99666','none')+c(48,31,7,'#f5b973','none'),
    Pudding:e(48,78,36,8,'#cbdcd1')+p('m29 33-11 39q31 17 61 0L67 33Z','#edcb86')+e(48,34,20,9,'#b8754d','#654632')+p('M25 65q6 5 13 5','none','#fff0be',4),
    Chocolate:r(21,15,54,68,'#815440',6)+[0,1,2].map(y=>[0,1].map(x=>r(27+x*23,22+y*18,18,13,'#a26a4a',2)).join('')).join('')+p('m19 59 58 9v15H19Z','#d5a5ae')+p('m19 58 28 25H19Z','#e7d4b2'),
    CakeSlice:p('m18 49 47-27 16 29v26q-32 5-63-6Z','#dcb17c')+p('m19 58 61 1v8q-28 5-61-2Z','#c67d85','none')+p('m19 67 61 1v5q-30 5-61-2Z','#f2d5ad','none')+p('M18 46 63 21q3-2 6 3l13 24q2 5-3 7l-56 5q-7 0-6-6Z','#f4e8d4')+p('m23 52 53-3','none','#fff8e8',1.6)+p('M54 28q-2-8 5-10 9-1 9 7l-6 10Z','#c84e3d')+p('m58 21 4 3m-5 3 4 3','none','#eac38e',1.3)+p('m59 18 4-6','none','#628045',1.4),
    Milk:cup('#e6eee0',p('M29 43h38l-4 34H33Z','#fff5dc','none'))+e(48,26,23,6,'#fff6dd','#654632'),
    Taco:p('M12 63q8-44 35-44 30 0 38 45Z','#a5bb7c')+p('M18 55q-5-15 13-15 1-18 17-8 15-13 19 5 18-1 13 20Z','#87ac67','#4e7946')+dots([[32,43],[51,36],[69,47]],'#d78d72',6)+p('M12 64q7-35 35-31 33-4 38 31-35 27-73 0Z','#f0ca7c')+dots([[27,61],[46,53],[67,63],[50,72]],'#cfa260',2),
    Pie:e(48,67,36,15,'#b97f4b','#654632')+e(48,58,34,20,'#d6a26a','#654632')+e(48,54,29,16,'#ba7880')+p('m25 45 42 23m-26-30 35 20M24 63l42-21M40 70l34-19','none','#f1ca88',5)+p('M17 56q29 26 63 0','none','#f1ca88',5),
    Burger:p('M16 65h64v9q-31 16-64 0Z','#deb377')+r(13,56,70,13,'#93674b',5)+p('m15 53 13-5 13 5 15-6 13 6 13-5v11l-14 4-15-3-12 3-13-6-13 1Z','#98ba77','#527849',2)+p('M14 48q2-31 34-31 30 0 34 31Z','#ecc58c')+dots([[31,33],[45,26],[62,34],[48,39]],'#fff0c5',2),
    Banana:p('M18 30q16 38 51-10l9 4Q81 70 38 79 11 79 10 50Z','#f3d06e')+p('M17 44q17 35 53-12','none','#ffe5a1',5)+p('m69 20 2-8 9 3-2 9M10 48l7-2-3-9-5 1Z','#936d46'),
    Sundae:p('m20 56 28 23 28-23Z','#bddace')+p('M48 77v9m-15 0h30','none','#719e95',5)+scoop(32,49,'#edbf8e')+scoop(65,49,'#e3a5b2')+scoop(48,31,'#f7e6bd')+p('M34 28q15-16 28 1l-5 8-8-5-8 5Z','#9c6d53','none')+c(49,16,6,'#d16d64')+p('m49 10 5-5','none','#7a995c',2),
    Mooncake:p(scalloped(48,57,33,25),'#a16d32')+Array.from({length:13},(_,i)=>{const a=Math.PI*(i+1)/14,x=48+Math.cos(a)*32,y=44+Math.sin(a)*24;return p(`M${x} ${y}v13`,'none','#c08b44',1.7);}).join('')+p(scalloped(48,43,33,25),'#d2a04f')+e(48,43,27,20,'#bd843c')+e(48,42,25,18,'#dbb069')+p('M32 30q16-9 32 0l4 23q-20 11-40 0Z','#bd8b43')+p('M35 33q13-6 26 0l3 18q-15 7-32 0Z','#d5a657')+p('M40 36h16m-8 0v13m-9-7h18m-16 6h14m-16-10 3 9m15-9-3 9','none','#9b692f',2.2)+Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return e(48+Math.cos(a)*28,43+Math.sin(a)*20,1.2,1.1,'#e6bf7b');}).join(''),
    Bacon:[25,48].map(y=>p(`m15 ${y}q14-14 31 0 14 13 31-1l7 18q-21 16-40 0-12-9-22 1Z`,'#d68778')+p(`m20 ${y+7}q13-9 25 2 16 11 32-1`,'none','#f1ceac',5)).join(''),
    Pizza:p('m21 21 62 14-43 49Z','#f0cb7c')+p('m26 30 46 10-33 35Z','#f2d696','none')+p('M21 21q32-1 62 14','none','#c58d57',10)+c(41,42,6,'#cf8070')+c(58,46,6,'#cf8070')+c(41,63,6,'#cf8070')+dots([[31,32],[58,36],[48,55]],'#769860',2),
    Cake:p('M16 40c0-16 64-16 64 0v32c0 17-64 17-64 0Z','#dfb082')+p('M17 56q31 14 62 0v8q-31 15-62 0Z','#d38c93','none')+p('M17 66q31 14 62 0v4q-31 14-62 0Z','#f0d4ae','none')+p('M16 39q32 17 64 0v11q-5 11-11 1v6q-5 9-10-2l-2-3v6q-6 8-11-2l-4-5v6q-6 8-11-4l-2-3q-8 11-13 0Z','#f4e9d6','none')+e(48,39,32,12,'#f8eedb')+p('M22 40q26 11 52 0','none','#fff9e9',1.5)+[30,48,66].map((x,i)=>{const y=i===1?40:37;return p(`M${x} ${y}v-19`,'none',i===1?'#c47e8c':'#88a9a0',6)+p(`M${x-1} ${y-2}v-15`,'none','#f7e7cb',1.1)+p(`M${x} ${y-21}q-6-5 0-13 6 8 0 13Z`,'#e7a740','#ad7834',1)+p(`M${x} ${y-23}q-2-3 0-6 3 4 0 6Z`,'#ffe4a2','none');}).join(''),
    Coconut:e(48,57,32,28,'#947459','#654632')+e(48,44,32,22,'#f9e9c8','#654632')+e(48,43,23,14,'#d8c3a0')+p('M24 60q2 13 14 18m20-3 9-13','none','#b79770',3),
    Waffle:r(18,18,62,62,'#e4b276',12)+[0,1,2].map(y=>[0,1,2].map(x=>r(25+x*17,25+y*17,12,12,'#bf8a51',2)).join('')).join('')+p('M37 29h24v16H37Z','#f2d59c')+p('m18 65 14 5 2 10H19Z','#c08750','none'),
    Dumpling:p('M12 63q5-43 35-41 31-1 38 41-33 34-73 0Z','#f0dcc0')+p('M15 61q27 12 67 0M24 45l7 15m5-26 6 28m10-29-1 30m16-24-7 22','none','#c5a786',2.5),
    Mango:p('M49 15c18-7 33 5 34 22 2 18-9 34-25 43-10 6-21 9-30 5-13-5-17-18-12-33 5-15 16-31 33-37Z','#e8a82c')+`<g opacity=".37">${p('M26 41q10-19 30-22 21-2 23 15-19-5-30 6T18 66q0-14 8-25Z','#cb632d','none')}</g>`+p('M53 17q0-8 5-10','none','#706239',2.2)+leaf(55,15)+p('M26 53q-5 15 3 23','none','#f8d67e',2)+p('M59 77q13-7 18-21','none','#bf8d23',1.2),
    Ricecake:p('M36 20q12-13 23 1l26 46q5 15-11 16H23q-17-1-10-17Z','#eee4cc')+p('M36 51h25v32H36Z','#628077')+dots([[31,38],[65,55],[24,67],[53,31]],'#fff8e6',2.5),
    Rice:bowl(p('M15 51q-5-14 10-16-3-16 14-14 11-16 23 0 19-4 17 15 13 6 3 17Z','#fff1d2')+p('m27 33 4-2m14-2 3 3m13-8 2 4m9 11 4 1m-31 1 4-2m12 9 4-2m-32-2 4 1','none','#d7c7a5',2)),
    Ramen:bowl(e(48,50,32,11,'#d4ab68')+p('M20 47q12-15 18 0t16 0 22 0M24 55q12-15 20 0t22 0','none','#ffe1a3',3)+e(33,40,10,12,'#fff0d1','#765940')+c(33,41,5,'#e6b75f','none')+p('m53 36 20 7-4 10-20-7Z','#9abb80','#527849',1.5))+p('M49 29 82 9M56 32 90 15','none','#a67950',3),
    Steak:p('M20 31q8-20 27-11 8 4 21 0 25-3 17 24-5 15-15 21-12 4-24 15-22 12-29-11-11-24 3-38Z','#f0c6a3')+p('M25 35q5-16 23-8 12 5 22 0 16 0 8 17-6 11-13 15-15 5-25 15-15 7-18-8-8-20 3-31Z','#c87a70')+p('M29 39q13 14 8 28m14-35q-8 18 15 19M24 53l47-16','none','#e4b3a0',3)+c(63,35,7,'#f3d7b5'),
    Boba:cup('#d4b795',p('M29 42h38l-4 36H33Z','#bb957d','none')+dots([[38,69],[49,74],[58,68],[46,61],[59,58]],'#5f5147',4))+e(48,26,25,6,'#d8bc97','#654632')+p('m49 51 9-39','none','#9b80a5',6),
    Hotdog:p('M19 67q-14-11 1-27l38-20q23-3 24 16-1 11-18 24L36 78q-12 5-17-11Z','#e9c08b')+p('m27 58 37-26','none','#c77565',18)+p('m24 54 10 2 1-10 12 1 2-10 12 1 4-6','none','#f6d67e',4),
    Sushi:p('M18 51q27-13 61 0v19q-29 23-61 0Z','#ede4cc')+p('m17 49 51-24 15 19-51 24Z','#edab92')+p('m30 45 9 17m6-25 9 17m6-24 10 18','none','#fce2b7',4)+p('m44 37 10-5 15 19-11 5Z','#567264'),
    Avocado:p('M45 15c20-5 17 17 28 29 27 32 2 45-24 42-29 1-41-20-21-43 11-13 4-22 17-28Z','#91af69')+p('M46 22c13-4 10 17 22 29 14 23 1 31-19 29-22 0-32-13-16-32 9-10 5-20 13-26Z','#d6d79b','none')+c(49,60,16,'#b4875f')+p('M41 53q1-5 6-5','none','#dfb88a',3),
    Donut:p('M83 52a35 32 0 1 1-70 0 35 32 0 1 1 70 0ZM59 46a11 9 0 1 0-22 0 11 9 0 1 0 22 0Z','#c99451')+p('M15 46c0-17 14-27 33-27 20 0 34 11 34 27 0 12-7 21-16 24l-5-2q-4 8-10 2l-7 3q-7-4-12-3-18-4-17-24ZM61 45a13 10 0 1 0-26 0 13 10 0 1 0 26 0Z','#dd91ad')+p('M23 38q4-10 15-12m24 35 9-7','none','#f5c6d5',2)+p('m28 35 4 2m28-6-2 4m12 11 4-1m-50 4-4 1m24-24v3m-13 29 4 2m18 7 1-4','none','#f3dfa0',2.6)+p('m66 61 3 2m-30 4-4 2m25-40 4 2m-41 30 3-2','none','#a3c6b4',2.5)+p('m26 42-3 2m44-8 3 3m-23 30 4 1m-13-4-2 3','none','#9e6264',2.2),
  };
  const grains=(coords,color='#f6edda')=>coords.map(([x,y,a=0])=>`<g transform="rotate(${a} ${x} ${y})">${e(x,y,3.1,1.15,color)}</g>`).join('');
  art.Rice=bowl(p('M15 51q1-16 16-20 15-20 31-4 16 2 19 24Z','#e4dbc8')+grains(Array.from({length:45},(_,i)=>{const x=22+(i*13%55),y=30+(i*7%23);return [x,y,(i*47)%170];}).filter(([x,y])=>((x-48)/32)**2+((y-51)/25)**2<1)));
  art.Ramen=bowl(e(48,50,32,11,'#a97637')+p('M18 49q10-12 18-1t17 0 23-1M22 53q5-13 14-5t18 1 23 3M26 43q7-9 14 1t17-1 15 1M25 58q7-11 15-3t19-2 12 1','none','#edc377',2.8)+e(33,39,10,12,'#f5ebd1','#b0a08a')+e(34,40,5.4,6.1,'#dda137')+p('m56 28 17 8-6 19-16-9Z','#354735','#30432f')+e(64,48,6,4,'#dbaf9b')+e(64,48,3,2,'#e7d2c0')+p('m41 47 3 2m3-7 3 1m-4 14 3 2','none','#6b8d43',3))+p('M49 26 83 9M56 29 91 14','none','#996c43',3.2);
  art.Steak=p('M20 31q8-20 27-11 8 4 21 0 25-3 17 24-5 15-15 21-12 4-24 15-22 12-29-11-11-24 3-38Z','#754b31')+p('M25 35q5-16 23-8 12 5 22 0 16 0 8 17-6 11-13 15-15 5-25 15-15 7-18-8-8-20 3-31Z','#9b6547')+p('M29 39q13 14 8 28m14-35q-8 18 15 19M24 53l47-16','none','#c49a7d',1.4)+p('m29 33 33 26m-39-15 28 24M45 28l29 23m-45 5 34-26M36 67l37-29','none','#543925',2.1)+r(48,33,14,9,'#e0c985',2)+p('m59 72 13-7m-10 6 1-4m3 2 1-5m3 3 1-5','none','#547547',1.5);
  art.Burger=p('M16 67h64v9q-31 14-64 0Z','#c88e47')+r(13,57,70,13,'#65422e',5)+p('m15 54 10-4 8 2 11-5 12 5 14-4 11 5-2 7-12 1-10-3-15 5-14-6-9 2Z','#648c35','#406126')+p('m18 55 21-5 23 3 17-3-4 8-22 7-13-7-20 3Z','#edc15c')+p('M17 49q34-9 62 0l-1 6q-29 5-60-1Z','#bc452b')+p('M14 47q2-30 34-30 30 0 34 30Z','#d39b58')+grains([[29,34,25],[44,26,-10],[61,33,-30],[49,40,20],[67,42,10],[35,42,-30]],'#f5dfb1');
  art.Corn=p('M39 16q23-5 25 18v43H29V35Z','#c99835')+Array.from({length:6},(_,y)=>Array.from({length:4},(_,x)=>r(31+x*8,24+y*8,7.5,7.5,'#e8c24d',3)).join('')).join('')+p('M12 44q30 6 35 40Q19 87 12 44Z','#79994e','#496c35')+p('M82 39Q55 49 47 84q28 4 35-45Z','#8fa85c','#496c35')+p('M18 51q9 22 23 28m35-33Q62 70 52 80','none','#b5c57f',1.2);
  art.Kiwi=e(48,51,33,32,'#8e7349')+e(48,49,28.5,28,'#98ba45')+Array.from({length:20},(_,i)=>{const a=i*Math.PI/10,x=48+Math.cos(a)*23,y=49+Math.sin(a)*23;return p(`M48 49 ${x.toFixed(2)} ${y.toFixed(2)}`,'none','#d4d998',1.2);}).join('')+e(48,49,7,12,'#eee0b0')+Array.from({length:17},(_,i)=>{const a=i*Math.PI*2/17,x=48+Math.cos(a)*17,y=49+Math.sin(a)*18;return `<g transform="rotate(${i*360/17} ${x} ${y})">${e(x,y,1,1.8,'#3f4529')}</g>`;}).join('');
  art.Strawberry=p('M18 36q5-21 30-10 26-12 31 10-3 27-30 47Q20 65 18 36Z','#cd4832')+p('m48 29-19-9 12 0 7-12 6 14 14-3-12 12Z','#67863d','#496f43',1.2)+grains([[29,39,60],[44,39,70],[60,38,100],[35,51,60],[52,52,90],[66,48,110],[40,64,65],[55,65,110],[48,75,90]],'#d5ad69');
  art.Coffee=e(48,79,35,7,'#d0d7d0','#a5aba0')+p('M68 39q29-8 17 16-7 7-19 3','none','#e0e4dc',11)+p('M21 36h49v27Q66 80 46 78 24 77 21 60Z','#d5dfdc')+e(45,36,25,8,'#644231','#9c8c70')+e(45,35,20,5,'#a6764f')+p('M44 39q-17-8-3-8-2 7 5 6-7-9 2-7 10 2-1 9Z','#ead2ab','none')+p('M46 39v2','none','#f6e2bb',1.2)+p('M38 24q-9-7 0-14m14 14q-7-7 0-14','none','#d9c7ac',1.7);
  art.Sushi=p('M20 49c7-12 27-15 43-11 16 3 23 13 16 25-10 16-36 21-53 11-10-6-13-16-6-25Z','#e3dfcb')+grains([[24,61,20],[37,71,-20],[54,74,30],[69,66,-30],[29,69,0],[43,76,10]],'#faf6e5')+p('M17 47c12-10 31-19 44-21 13-2 20 5 23 16 3 7-8 11-21 15L35 68c-11 5-19-2-22-9-3-6-1-9 4-12Z','#e88d72')+p('M24 44q-2 10 10 19m-1-24q0 11 11 20m-1-24q2 11 12 20m-1-24q3 11 13 20m-2-23q4 10 13 16','none','#f6cfb2',1.8)+p('M45 34q4-3 9-4l14 23q-2 12-8 19l-10 4q7-13 7-19Z','#344e3c')+p('M48 35q3-2 5-2l12 20','none','#718a66',1.2);
  art.Pizza=p('m21 21 62 14-43 49Z','#bd8549')+p('m25 28 51 12-36 37Z','#ddba68','none')+p('M21 21q32-1 62 14','none','#b37b3c',10)+p('M22 19q31 1 59 14','none','#dbad68',4)+c(41,42,6,'#a6432c')+c(58,46,6,'#b34b2d')+c(41,63,6,'#aa432d')+dots([[31,32],[58,36],[48,55],[37,52],[59,56]],'#6d7839',1.1)+dots([[37,40],[55,44],[43,66],[61,49],[28,35]],'#d98642',1.1);
  for(const [name,key] of [['Snow Cone','SnowCone'],['Lava Cake','LavaCake'],['Cake Slice','CakeSlice']]){art[name]=art[key];delete art[key];}
  const surfaceCache=new Map();
  const skins=new Set(['Apple','Orange','Peach','Tomato','Lemon','Grapes','Blueberry','Cherry','Strawberry','Kiwi','Watermelon','Carrot','Corn','Onion','Potato','Pepper','Banana','Mango','Avocado']);
  const baked=new Set(['Cookie','Toast','Popcorn','Croissant','Peanut','Pancakes','Baugette','Lava Cake','Cake Slice','Taco','Pie','Burger','Mooncake','Pizza','Cake','Coconut','Waffle','Dumpling','Ricecake','Steak','Hotdog','Donut']);
  function surface(name){
    if(surfaceCache.has(name))return surfaceCache.get(name);
    if(!skins.has(name)&&!baked.has(name))return '';
    let seed=[...name].reduce((v,ch)=>Math.imul(v,31)+ch.charCodeAt(0),19)>>>0;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const paths=['',''];for(let i=0;i<76;i++){const x=13+random()*71,y=24+random()*60;paths[i%2]+=`M${x.toFixed(2)} ${y.toFixed(2)}l${(.1+random()*.45).toFixed(2)} ${(.1+random()*.35).toFixed(2)}`;}
    const value=`<g opacity=".27"><path d="${paths[0]}" fill="none" stroke="${skins.has(name)?'#f2d7a0':'#ebcf9b'}" stroke-width=".55" stroke-linecap="round"/><path d="${paths[1]}" fill="none" stroke="#543e29" stroke-width=".45" stroke-linecap="round"/></g>`;surfaceCache.set(name,value);return value;
  }
  function identity(food={}){
    const raw=food.baseName||food.name||'',base=raw.replace(/^(?:Golden |Rainbow |Shiny |Shadow )/,'');
    const variant=food.isShadow||food.variant==='shadow'||/^Shadow /.test(food.name||'')?'shadow':food.isShiny||food.variant==='rainbow'||/^(Rainbow|Shiny) /.test(food.name||'')?'rainbow':food.isGolden||['gold','golden'].includes(food.variant)||/^Golden /.test(food.name||'')?'golden':'';
    return {base,variant};
  }
  function render(food={}){
    const {base,variant}=identity(food),drawing=art[base];
    const prefix='food-art-'+(++serial),used=new Set();
    const body=drawing?.replace(/url\(#food-paint-([lr][a-f\d]{6})\)/g,(_,key)=>{used.add(key);return `url(#${prefix}-${key})`;});
    const texture=surface(base),gloss=['Apple','Orange','Tomato','Grapes','Blueberry','Cherry','Peach','Mango','Pepper','Egg','Pudding','Donut'].includes(base);
    const defs=[...used].map(key=>paints.get(key).replace('PAINT',prefix+'-'+key)).join('')+`<clipPath id="${prefix}-surface"><use href="#${prefix}-shape"/></clipPath>`+(gloss?`<radialGradient id="${prefix}-gloss"><stop stop-color="#fff9e6" stop-opacity=".35"/><stop offset="1" stop-color="#fff9e6" stop-opacity="0"/></radialGradient>`:'');
    const image=drawing?`<svg class="food-illustration" viewBox="0 0 96 96" aria-hidden="true" focusable="false"><defs>${defs}</defs><ellipse cx="49" cy="86" rx="29" ry="3.5" fill="#211813" opacity=".17"/><g id="${prefix}-shape">${body}</g><g clip-path="url(#${prefix}-surface)">${texture}${gloss?`<ellipse cx="33" cy="39" rx="15" ry="19" transform="rotate(25 33 39)" fill="url(#${prefix}-gloss)"/>`:''}</g></svg>`:'<span class="food-fallback">'+String(food.emoji||'🍽️').replace(/[&<>"']/g,'')+'</span>';
    return `<span class="food-icon${variant?' food-icon-'+variant:''}" data-food-art="${art[base]?base:'unknown'}" data-food-variant="${variant||'normal'}" aria-hidden="true"><span class="food-icon-emoji">${image}</span>${variant?`<span class="food-icon-sparkles">${'<span class="food-icon-sparkle">✦</span>'.repeat(6)}</span><span class="food-variant-seal">${variant==='golden'?'✦':variant==='rainbow'?'✧':'☾'}</span>`:''}</span>`;
  }
  window.GameFoodArt={render,identity,names:Object.keys(art)};
})();
