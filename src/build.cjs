const fs = require('node:fs');
const path = require('node:path');
const out = path.resolve(__dirname, '..');
const fonts = [['grenze-gotisch',700],['alegreya',600],['barlow-semi-condensed',600]];
const read = f=>fs.readFileSync(f,'utf8');
const url = (f,t)=>'data:'+t+';base64,'+fs.readFileSync(f).toString('base64');
const css = fonts.map(([name,weight])=>{
  const dir = path.join(__dirname,'fonts',name);
  const src = read(path.join(dir,weight+'.css'));
  return '/* '+read(path.join(dir,'LICENSE')).replaceAll('*/','* /')+' */\n'+src.slice(src.indexOf('/* '+name+'-latin-ext-')).replace(/src: url\((.*?)\).*?;/g,(_,p)=>'src: url('+url(path.join(dir,p),'font/woff2')+') format("woff2");');
}).join('\n');
const asset=n=>url(path.resolve(__dirname,'packed',n+'.webp'),'image/webp');
const art=Array.from({length:6},(_,i)=>'.art'+i+'{background-image:url("'+asset(i)+'")}').join('\n')+
  '\n.stage{background-image:url("'+asset(6)+'")}\n.crest{background-image:url("'+asset(7)+'")}\n.qScroll:before,.qBones:before,.binding:before,.trim,.pick .cta:before,.content .confirm:before{background-image:url("'+asset(8)+'")}';
const journeyArt='\n.relicImage{background-image:url("'+asset(14)+'")}\n.coverArt{background-image:url("'+asset(15)+'")}\n.vignette{background-image:url("'+asset(16)+'")}';
const sheets=[9,10,11,12,13].map(asset);
const js='\'use strict\';\nconst inks='+JSON.stringify(sheets)+'.map(src=>{let im=new Image();im.src=src;return im});\n'+['i18n','run','expedition','sound','combat','monster','living','duel','torch','regalia','play','journey'].map(n=>read(path.join(__dirname,n+'.js'))).join('\n;\n');
new Function(js);
const html=read(path.join(__dirname,'scene.html')).replace('/*FONTS*/',()=>css)
  .replace('/*LESSON*/',()=>['lesson','print','journey'].map(n=>read(path.join(__dirname,n+'.css'))).join('\n'))
  .replace('/*ART*/',()=>art+journeyArt)
  .replace('<!--ICONS-->',()=>read(path.join(__dirname,'icons.svg')))
  .replace('/*GAME*/',()=>js);
fs.writeFileSync(path.join(out,'index.html'),html);
console.log('Build OK',html.length);

