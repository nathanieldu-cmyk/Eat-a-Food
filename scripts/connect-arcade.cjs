const fs=require('node:fs');
const path=require('node:path');
const file=path.join(__dirname,'../dist/index.html');
let html=fs.readFileSync(file,'utf8');
html=html.replace(/<script\b([^>]*?)src="([^"]+)"([^>]*)>\s*<\/script>/gi,(_,before,src,after)=>`<script type="application/food-arcade" data-game-src="${src}" data-game-type="${(before+after).includes('module')?'module':''}"></script>`);
html=html.replace('</head>','<script defer src="https://play-food-arcade.vercel.app/original-client/eat-a-food"></script></head>');
fs.writeFileSync(file,html);
