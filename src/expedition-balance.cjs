// Run with node expedition-balance.cjs [number of seeds] [--seed=123] [--detail] [--sweep].
// The default compares 400 deals on the exact current expedition.js rules.
// Optional what-if flags: --crown=40,20,4,6 --shop=4 --first-choice
// The first two edit only the in-memory copy used by the experiment. No files are written.
// Crown parameters: initial HP, phase threshold, first counter, second counter.
// Paired comparisons on the actual rules engine. These are policy tests, not human playtimes.
// No policy reads future cards or forecasts a redeal. Only publicly visible room actions
// enter the room search. Flee and swap are evaluated as commitments without seeing the draw.
'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
let source=['run.js','expedition.js'].map(x=>fs.readFileSync(path.join(__dirname,x),'utf8')).join('\n;\n');
const args=process.argv.slice(2);
const count=Number(args.find(x=>/^\d+$/.test(x))||400);
const start=Number(args.find(x=>x.startsWith('--seed='))?.slice(7)??178159);
const detail=args.includes('--detail'), sweep=args.includes('--sweep');
assert(count>0&&Number.isSafeInteger(count)&&Number.isSafeInteger(start));
function patch(pattern,value){
 assert(pattern.test(source),'The rule changed. Update the simulation patch before comparing variants.');
 source=source.replace(pattern,value);
}
const tune=args.find(x=>x.startsWith('--crown='));
if(tune){
 const settings=tune.slice(8).split(',').map(Number);
 assert(settings.length===4&&settings.every(x=>Number.isSafeInteger(x)&&x>0));
 const [hp,threshold,base,enraged]=settings;
 patch(/kingHP:\d+/, 'kingHP:'+hp);
 patch(/s\.kingHP<=\d+\?\d+:\d+/, 's.kingHP<='+threshold+'?'+enraged+':'+base);
}
const shop=args.find(x=>x.startsWith('--shop='));
if(shop){
 const heal=Number(shop.slice(7));assert(Number.isSafeInteger(heal)&&heal>0&&heal<=20);
 patch(/if\(i===0\)heal\(s,\d+\)/,'if(i===0)heal(s,'+heal+')');
}
const {createExpedition}=Function(source+'\nreturn {createExpedition};')();
const names=['odruch','rozwaga','plan'];
const sum=x=>x.reduce((a,b)=>a+b,0);
const pct=(k,n)=>n?(k*100/n).toFixed(1)+'%':'—';
const mean=a=>a.length?+(sum(a)/a.length).toFixed(2):'—';
function median(a){
 if(!a.length)return '—';
 const x=[...a].sort((a,b)=>a-b),k=x.length>>1;
 return x.length%2?x[k]:(x[k-1]+x[k])/2;
}
function seeds(n){
 let x=start>>>0;const out=[];
 while(out.length<n){x=(Math.imul(x,1664525)+1013904223)>>>0;if(x)out.push(x)}
 return out;
}
function best(list,value){
 let result=null,score=-Infinity;
 for(const entry of list){
  const v=value(entry);
  if(v>score){score=v;result=entry}
 }
 assert(result);return result;
}
const isKing=(s,i)=>s.room===13&&i===0;
const has=(s,id)=>s.relics.includes(id);
const revival=s=>has(s,5)&&!s.rescued;
const usable=(s,i)=>s.cards[i]&&!s.played.includes(i);
function chooseMeta(g,moves){
 const s=g.s;
 if(s.status==='relic'){
  // Keep the same relic and shop policy across all three tactics.
  if(args.includes('--first-choice'))return moves[0];
  const values=[7,5.5,1,7.7,5.6,6.6,6,3];
  return best(moves,([a,i])=>values[i]+(i===5&&s.hp<=8?3:0)+(i===6&&s.floor===2?1:0));
 }
 if(s.status==='shop'){
  const byId=i=>moves.find(([a,j])=>a==='buy'&&i===j);
  const heal=byId(0),blade=byId(1),hone=byId(2);
  const last=s.room>=12;
  if(heal&&s.hp<=9)return heal;
  if(blade&&(last?(s.weapon??0)<8:(s.weapon??0)<5))return blade;
  if(heal&&s.hp<=15)return heal;
  if(hone&&s.ceiling!==null&&(s.weapon??0)>=4&&(!last||s.ceiling<6))return hone;
  if(blade&&(s.weapon??0)<7&&s.coins>=4)return blade;
  if(last&&heal&&s.hp<20)return heal;
  return moves.find(([a])=>a==='leave');
 }
 return moves.find(([a])=>a==='next');
}
function options(g,moves){
 const s=g.s, result=[];
 for(const a of moves){
  const [k,i]=a;
  if(k==='flee'||k==='swap')continue;
  const next=g.preview(...a);
  assert(next,'Illegal forecast '+a);
  const card=s.cards[i];
  const delta=next.hp-s.hp;
  result.push({a,k,i,card,next,delta,loss:Math.max(0,-delta),king:isKing(s,i),
    v:i<0?0:card?.type==='monster'?g.power(i):card?.value||0});
 }
 return result;
}
// Value of a replacement draw is intentionally unknown. Bad rooms trigger a skip or
// a single exchange, even when it may turn out worse than the hand that was skipped.
function escape(g,moves,danger,policy){
 const s=g.s;
 const swap=moves.filter(([a])=>a==='swap'), flee=moves.find(([a])=>a==='flee');
 const threshold=policy===0?999:(s.room%4===0?4.7:7);
 if(danger<threshold&&danger<s.hp)return null;
 if(!policy&&danger<s.hp+1)return null;
 if(flee&&danger>threshold+4)return flee;
 if(swap.length&&policy){
  const chosen=best(swap,([,i])=>{
   const c=s.cards[i];
   if(c.type==='monster')return g.power(i)+(c.value===8?3:0);
   return c.type==='weapon'?-c.value:-(c.value+1);
  });
  if(s.cards[chosen[1]].type==='monster')return chosen;
 }
 return flee??null;
}
function hazard(s,opts){
 const cost=[Infinity,Infinity,Infinity,Infinity];
 for(const o of opts){
  if(o.i<0)continue;
  cost[o.i]=Math.min(cost[o.i],o.next.status==='dead'?s.hp:-o.delta);
 }
 return sum(cost.sort((a,b)=>a-b).slice(0,s.left));
}
function reflex(g,moves,careful){
 const s=g.s,boss=s.room===13, opts=options(g,moves);
 if(!boss){
  const skip=escape(g,moves,hazard(s,opts),careful?1:0);
  if(skip)return skip;
 }
 const canHit=opts.some(o=>o.k==='strike'&&!o.king&&o.next.status!=='dead');
 const canEquip=opts.some(o=>o.card?.type==='weapon'&&o.k==='use');
 const rank=o=>{
  const {next,k,card,loss,v,delta,king}=o;
  if(next.status==='won')return 2000;
  if(next.status==='dead')return -1000;
  if(revival(s)&&!revival(next))return -300;
  if(boss){
   if(king){
    if(k==='strike')return 110;
    if(canEquip&&s.left>=2)return 30;
    return 95;
   }
   if(k==='use'&&card.type==='weapon')return s.weapon?40:100+v*.5;
   if(k==='drink'||k==='use')return delta>0?60+delta:-20;
   if(k==='store')return 35+v;
   if(k==='strike')return (loss<2?55:15)-loss;
   return 25-loss;
  }
  if(k==='drink'||(k==='use'&&card.type==='potion')){
   if(delta<=0)return -90;
   if(!careful)return 17+delta;
   const waste=(k==='drink'?s.stored:v)-delta;
   return 11+delta-(s.hp<9?0:Math.min(11,2*waste));
  }
  if(k==='store')return careful?9+v*.45:2;
  if(k==='use'){
   if(!careful)return s.weapon&&s.weapon>=v&&canHit?-5:11+v;
   if(!canHit)return 14+v;
   if(s.weapon&&v>s.weapon+3)return 14+v*.52;
   return 5+v*.3;
  }
  if(k==='strike'){
   if(!careful)return 11-loss;
   if(v<=3&&(s.ceiling??14)>=8&&s.weapon>=4)return 4;
   return 11+v*.8-1.6*loss+(v===8?2:0);
  }
  if(!careful)return 9-loss;
  if(v<=3&&(s.ceiling??14)>=8&&s.weapon>=4)return 10-loss;
  return 7-loss-(v===4?1:0);
 };
 return best(opts,rank).a;
}
// Evaluate each possible order of the present room. No preview of the next room.
// A room-clearing plan can deliberately take a small injury to preserve its blade.
function blade(s){
 const cap=s.ceiling??14;
 return Math.min(cap,(s.weapon??0)+(s.sharp&&s.weapon?1:0))*Math.max(0,cap-1)/13;
}
function resources(s){
 return s.hp+Math.min(0,s.hp-5)*.8+blade(s)*1.01+
   (s.stored||0)*.75+(revival(s)?5:0)+
   Math.min(s.coins,5)*.6+(s.heartCount||0)*.32;
}
function score(g){
 const s=g.s;
 if(s.status==='dead')return -1e5+s.tally;
 if(s.status==='won')return 1e5+s.hp;
 if(s.room===13){
  const dmg=g.counter(),hp=s.hp-dmg, skull=revival(s);
  if(hp<=0&&!skull)return -1e4-s.kingHP;
  const hpValue=hp>0?hp+(skull?5:0):3;
  return -1.34*s.kingHP+hpValue+Math.min(0,hpValue-4)*.7+
    (s.weapon||0)*.84+(s.stored||0)*.6;
 }
 let value=resources(s);
 for(let i=0;i<4;i++)if(usable(s,i)){
  const c=s.cards[i];
  if(c.type==='monster')value-=.49*(c.value===2?4:c.value)+(c.value===8?1.1:0);
  if(c.type==='weapon')value+=.6*c.value;
  if(c.type==='potion')value+=.6*c.value;
 }
 return value;
}
function plan(g,moves){
 const initial=g.s,boss=initial.room===13;
 let top=-Infinity,choice=null;
 function search(actions,first,penalty,depth){
  assert(depth<8,'Unexpected cycle inside room');
  const before=g.s;
  for(const a of actions){
   if(a[0]==='swap'||a[0]==='flee')continue;
   const next=g.preview(...a);assert(next,'Illegal forecast '+a);
   const p=penalty+(a[0]==='use'&&before.cards[a[1]].type==='potion'&&next.hp===before.hp ? .05 : 0);
   g.s=next;
   if(next.status==='active')search(g.actions(),first||a,p,depth+1);
   else{
    const v=score(g)-p;
    if(v>top){top=v;choice=first||a}
   }
   g.s=before;
  }
 }
 search(moves,null,0,0);
 assert(choice,'No progress possible');
 if(!boss){
  const skip=escape(g,moves,resources(initial)-top,2);
  if(skip)return skip;
 }else if(top<-1000){
  const sw=moves.filter(([a])=>a==='swap');
  if(sw.length)return best(sw,([,i])=>initial.cards[i].type==='monster'?g.power(i):0);
 }
 return choice;
}
function decide(g,policy){
 const moves=g.actions();
 assert(moves.length,'No actions at '+g.s.status);
 if(moves.length===1)return moves[0];
 if(g.s.status!=='active')return chooseMeta(g,moves);
 return policy===2?plan(g,moves):reflex(g,moves,policy===1);
}
function travel(seed,policy){
 const g=createExpedition(seed), out={seed,policy,flee:0,swap:0,fist:0,strike:0,store:0,waste:0,buy:0};
 for(let turn=0;turn<150;turn++){
   const s=g.s;
   if(s.status==='dead'||s.status==='throne'){
    const reached=s.status==='throne';
    return Object.assign(out,{reached,room:s.room,hp:s.hp,weapon:s.weapon||0,stock:s.stored||0,
      skull:revival(s),relics:s.relics,entry:reached?s:null});
   }
   const a=decide(g,policy);
   if(a[0] in out)out[a[0]]++;
   if(a[0]==='use'&&s.cards[a[1]].type==='potion'&&g.preview(...a).last.heal===0)out.waste++;
   assert(g.do(...a),seed+': '+a);
 }
 throw Error('Journey limit '+seed);
}
function battle(run,policy,changes={}){
 const g=createExpedition(run.seed);
 g.s={...run.entry,...changes};
 let self=0,retaliation=0,healed=0;
 for(let turn=0;turn<150;turn++){
  const s=g.s;
  if(s.status==='dead'||s.status==='won'){
   return {won:s.status==='won',round:s.round,hp:s.hp,left:s.kingHP,
     cause:s.status==='won'?'win':s.last.action==='next'?'reply':'guard',self,retaliation,healed};
  }
  const a=decide(g,policy);
  assert(g.do(...a));
  if(a[0]==='next')retaliation+=g.s.last.loss;
  else self+=g.s.last.loss;
  healed+=g.s.last.heal;
 }
 throw Error('Boss limit '+run.seed);
}
const ordinary=[],boss=[],sensitivity=[];
const check=createExpedition(1);
const hp=check.s.kingHP, base=check.counter(), last=check.counter({...check.s,kingHP:1});
let threshold=0;
while(threshold<hp&&check.counter({...check.s,kingHP:threshold+1})===last)threshold++;
console.log('Liczba rozdań',count,'· ziarno',start,'· korona',hp,'· II faza od',threshold,'· kontra',base+'/'+last);
console.log('Odruch i rozwaga atakują króla bez planowania. Plan przeszukuje również rundę finałową.');
if(args.some(a=>a.startsWith('--')))console.log('Opcje',args.filter(a=>a.startsWith('--')).join(' '));
for(const policy of [0,1,2]){
 const all=seeds(count).map(seed=>travel(seed,policy));
 const entries=all.filter(x=>x.reached);
 const matrix=entries.map(run=>[0,2].map(p=>battle(run,p)));
 const normal=matrix.map(b=>b[policy===2?1:0]);
 const wins=normal.filter(b=>b.won).length;
 ordinary.push({strategia:names[policy],n:all.length,
   'po 4':pct(all.filter(x=>x.room>=5).length,all.length),
   'po 8':pct(all.filter(x=>x.room>=9).length,all.length),
   tron:entries.length,'tron %':pct(entries.length,all.length),
   'HP med.':median(entries.map(x=>x.hp)),'broń med.':median(entries.map(x=>x.weapon)),
   'wygrane':wins,'wygrane %':pct(wins,all.length),'z tronu %':pct(wins,entries.length)});
 for(const [j,label] of ['atak','plan'].entries()){
  const fights=matrix.map(x=>x[j]),win=fights.filter(x=>x.won),loss=fights.filter(x=>!x.won);
  boss.push({droga:names[policy],walka:label,n:fights.length,'szansa':pct(win.length,fights.length),
    'rundy wygr.':median(win.map(v=>v.round)),'HP wygr.':median(win.map(v=>v.hp)),
    'rundy przegr.':median(loss.map(v=>v.round)),'królowi zost.':median(loss.map(v=>v.left)),
    'zabił król':loss.filter(x=>x.cause==='reply').length,
    'zabił strażnik':loss.filter(x=>x.cause==='guard').length,
    'śr. kontr':mean(fights.map(b=>b.retaliation)), 'śr. straż':mean(fights.map(b=>b.self))});
 }
 if(detail){
  console.log(names[policy],'deaths per room 1–12:',Array.from({length:12},(_,i)=>all.filter(x=>x.room===i+1).length).join(' '));
  console.log('Mean actions:',Object.fromEntries(['flee','fist','strike','store','waste','swap','buy'].map(k=>[k,mean(all.map(x=>x[k]))])));
  console.log('Boss entries: hp 1–5, 6–10, 11–15, 16–20',Array.from({length:4},(_,i)=>entries.filter(x=>x.hp>i*5&&x.hp<=i*5+5).length),'without weapons',entries.filter(x=>!x.weapon).length);
  console.table(Array.from({length:8},(_,id)=>{
   const chosen=all.filter(x=>x.relics[0]===id),reached=chosen.filter(x=>x.reached);
   return {first:id,n:chosen.length,reach:pct(reached.length,chosen.length),hp:mean(reached.map(x=>x.hp))};
  }));
 }
 if(sweep&&policy>0){
   for(const [scenario,changes] of Object.entries({
      hp20:{hp:20},hp12:{hp:12},hp7:{hp:7},hp4:{hp:4},king30:{kingHP:30},king36:{kingHP:36},king42:{kingHP:42},king48:{kingHP:48},
      bare:{weapon:null,ceiling:null,sharp:false},
      low:{weapon:null,ceiling:null,sharp:false,hp:8,stored:0},
    })){
    const row={policy:names[policy],scenario,n:entries.length};
    for(const p of [0,2]){
      const f=entries.map(x=>battle(x,p,changes));
      row[names[p]]=pct(f.filter(x=>x.won).length,f.length);
      row['rounds '+names[p]]=median(f.map(x=>x.round));
    }
    sensitivity.push(row);
   }
 }
}
console.table(ordinary);
console.table(boss);
if(sweep){console.log('Sensitivity only. Edited starting states; phase threshold remains unchanged.');console.table(sensitivity)}

