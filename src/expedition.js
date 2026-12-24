// Wyprawa. All play and previews go through the same deterministic transition.
const relicBook=[
 [tr('Serce wampira'),tr('Co trzeci pokonany potwór przywraca 2 punkty zdrowia.'),tr('Dar krwi')],
 [tr('Wytrych'),tr('Raz na piętro wymień kartę bez straty ruchu. Działa też przy tronie.'),tr('Podmiana')],
 [tr('Czarna świeca'),tr('Widzisz dwie następne karty. Płomień odkrywa też karty kolejnej rundy króla.'),tr('Przeczucie')],
 [tr('Ząb ogra'),tr('W walce pięściami otrzymujesz o 2 obrażenia mniej.'),tr('Siła')],
 [tr('Pas alchemika'),tr('Schowaj miksturę zamiast ją pić. Wypij ją z pasa bez straty ruchu.'),tr('Zapas')],
 [tr('Kościany amulet'),tr('Raz w tej wyprawie przeżyjesz śmiertelny cios z 1 punktem zdrowia.'),tr('Ocalenie')],
 [tr('Osełka'),tr('Pierwszy cios każdym nowym ostrzem blokuje o 2 więcej. Także na obecnej broni.'),tr('Ostrzenie')],
 [tr('Mieszek pasera'),tr('Od razu dostajesz 3 monety. Każdy goblin daje 2 monety zamiast jednej.'),tr('Bogactwo')]
];
const traitBook={
 2:[tr('Pościg'),tr('Jeśli zabierzesz szczura do kolejnej komnaty, jego siła wzrośnie z 2 do 4.')],
 3:[tr('Łup'),tr('Za pokonanie goblina dostajesz monetę. Mieszek pasera podwaja łup.')],
 4:[tr('Kruche kości'),tr('Pokonaj szkielet pięściami, by zachować ruch. Przy tronie każdy cios kosztuje ruch.')],
 7:[tr('Pancerz'),tr('Gargulec przepuszcza tylko połowę blokady broni, zaokrągloną w dół.')],
 8:[tr('Klątwa'),tr('Dopóki wiedźma żyje, mikstury nie leczą. Możesz je schować do pasa.')],
 11:[tr('Srebro'),tr('Po zabiciu wampira Srebrną szablą odzyskasz 2 punkty zdrowia, jeśli przeżyjesz cios.')]
};
const expeditionGoods=[
 [tr('Napar zielarki'),2,tr('Odzyskaj do 6 punktów zdrowia.')],
 [tr('Ostrze cienia'),3,tr('Zastąp swoją broń nową. Blokuje 8 obrażeń.')],
 [tr('Naprawa broni'),1,tr('Twoja broń znowu zadziała na każdego.')]
];
const expeditionLibrary=(()=>{
 const ref=createRun(false,Array.from({length:44},(_,i)=>i+1));
 return Object.fromEntries([...ref.cards,...ref.deck].map(c=>[c.type[0]+c.value,c.name]))
})();
function createExpedition(seed=Math.floor(1+Math.random()*4294967294)){
 const moves=[];
 const game={s:{rng:seed>>>0,uid:0,hp:20,weapon:null,ceiling:null,coins:0,kills:0,
   status:'relic',floor:0,room:1,round:0,kingHP:42,choices:[],relics:[],cards:[],deck:[],
   stored:0,keys:0,rescued:false,heartCount:0,sharp:false,potionUsed:false,skipped:false,
   tally:0,played:[],left:3,bought:[],notes:[],last:{},history:[],fled:0}};
 const has=(s,id)=>s.relics.includes(id);
 const alive=(s,i)=>s.cards[i]&&!s.played.includes(i);
 const witch=s=>s.cards.some((c,i)=>alive(s,i)&&c.type==='monster'&&c.value===8);
 const power=(s,i)=>s.cards[i]?.value===2&&s.cards[i]?.type==='monster'&&s.cards[i]?.carried?4:s.cards[i]?.value||0;
 const king=(s,i)=>s.room===13&&i===0;
 const armed=(s,i)=>!!(alive(s,i)&&s.cards[i].type==='monster'&&s.weapon&&
    (king(s,i)?s.ceiling!==1:power(s,i)<=(s.ceiling??14)));
 const counter=s=>Math.max(0,(s.kingHP<=21?7:5)-2*s.played.filter(i=>i>0&&s.cards[i].type==='monster').length);
 const block=(s,i)=>Math.floor(((s.weapon||0)+(s.sharp?2:0))/(s.cards[i].value===7?2:1));
 const freshCard=(s,id)=>({id:++s.uid,name:expeditionLibrary[id],value:Number(id.slice(1)),
  type:{m:'monster',p:'potion',w:'weapon'}[id[0]],carried:false});
 function random(s){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296}
 function shuffle(s,arr){
    for(let i=arr.length-1;i>0;i--){let j=Math.floor(random(s)*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}
    return arr
 }
 function offer(s){
   s.status='relic';s.choices=shuffle(s,relicBook.map((_,i)=>i).filter(i=>!has(s,i))).slice(0,3)
 }
 offer(game.s);
 function prepareFloor(s){
    // Each group is shuffled separately. Every floor has a weapon early and both threats and supplies.
    const lists=[
     ['m2 m3 w5 m5','p4 m4 m6','w6 m3 m7','m5 p5 m4','m2 m6 w4 p4 m5 m4 w5 m2'],
     ['w5 m8 m4 p5','m7 m3 w7','m11 m6 p6','w8 m9 m2','p6 m8 m5 m9 w7 p6 m7 m4'],
     ['m11 w5 m8 p7','m10 m3 w8','m7 m9 p7','w9 m12 m6','m4 w9 m11 p8 m9 m3 w8 m10']
    ][s.floor];
    const groups=lists.map(l=>shuffle(s,l.split(' ')));
    // Rotate secondary groups, varying the timing of the shop's supplies.
    if(random(s)<.5)[groups[1],groups[2]]=[groups[2],groups[1]];
    const optional=[[4,5,6],[5,6,7],[7,8,9]][s.floor];
    let ids=groups.flat();
    if(s.floor===0){
      ids[ids.indexOf('w5')]='w'+optional[Math.floor(random(s)*3)];
      // Vary the opening dilemma, preserving both the guaranteed weapon and the floor budget.
      const pair=[null,['m2','m4'],['m5','m6'],['m3','m4']][s.rng>>>30];
      if(pair){
        const [i,j]=pair.map(k=>ids.indexOf(k));[ids[i],ids[j]]=[ids[j],ids[i]]
      }
    }
    if(s.floor===2&&random(s)<.5)ids[ids.indexOf('m12')]='m14';
    s.deck=ids.map(id=>freshCard(s,id));s.skipped=false;s.keys=has(s,1)?1:0;
 }
 function fillGuards(s){
   const waves=['m2 m4 w6','m3 m5 p4','m4 m6 w7','m8 m2 p6','m3 m6 w8','m4 m5 p5'];
   const idx=(s.round-1+Math.floor(s.deck.length/3))%waves.length;
   for(let j=0;j<3;j++){
     const [a,b,x]=waves[(idx+j)%waves.length].split(' ');
     s.deck.push(...[...shuffle(s,[a,b]),x].map(id=>freshCard(s,id)))
   }
 }
 function deal(s,carry=null){
   s.status='active';s.played=[];s.left=3;s.potionUsed=false;
   if(s.room===13){
     s.round++;if(s.deck.length<5)fillGuards(s);
     s.cards=[freshCard(s,'m13'),...s.deck.splice(0,3)]
   }else{
     s.cards=carry?[{...carry,carried:true}]:[];
     s.cards.push(...s.deck.splice(0,4-s.cards.length))
   }
 }
 function gold(s,n){s.coins+=n;s.last.gold+=n}
 function heal(s,n){
   const gain=Math.min(20-s.hp,n);
   s.hp+=gain;s.last.heal+=gain;return gain
 }
 function hurt(s,n){
   s.last.loss=n;s.hp-=n;
   if(s.hp<=0){
     if(has(s,5)&&!s.rescued){s.hp=1;s.rescued=true;s.last.revived=true;s.notes.push(tr('Amulet ocalił ci życie.'))}
     else{s.hp=0;s.status='dead'}
   }
 }
 function equip(s,n){s.weapon=n;s.ceiling=null;s.sharp=has(s,6)&&!!n}
 function allowed(s,action,i){
    if(!Number.isInteger(i))return false;
    switch(s.status){
      case 'relic':return action==='pick'&&s.choices.includes(i);
      case 'cleared':case 'throne':case 'retaliate':return action==='next'&&i===-1;
      case 'shop':
        return action==='leave'?i===-1:action==='buy'&&i>=0&&i<3&&!s.bought.includes(i)&&s.coins>=expeditionGoods[i][1]&&
          (i!==0||s.hp<20)&&(i!==2||!!(s.weapon&&s.ceiling!==null));
      case 'active':break;
      default:return false;
    }
    if(action==='flee')return i===-1&&s.room<13&&!s.skipped&&!s.played.length&&s.deck.length>=4;
    if(action==='drink')return i===-1&&s.stored>0&&s.hp<20&&!witch(s);
    if(i<0||i>3||!alive(s,i))return false;
    const c=s.cards[i];
    if(action==='swap')return !!s.keys&&!king(s,i)&&s.deck.length>0;
    if(action==='strike')return armed(s,i);
    if(action==='fist')return c.type==='monster';
    if(action==='use')return c.type!=='monster';
    if(action==='store')return c.type==='potion'&&has(s,4)&&!s.stored;
    return false
 }
 function actions(){
   const s=game.s,res=[];
   const push=(k,i=-1)=>{if(allowed(s,k,i))res.push([k,i])};
   if(s.status==='active'){
     for(let i=0;i<4;i++)for(let k of ['strike','fist','use','store','swap'])push(k,i);
     push('drink');push('flee')
   }else if(s.status==='shop'){for(let i=0;i<3;i++)push('buy',i);push('leave')}
   else if(s.status==='relic')for(let i of s.choices)push('pick',i);
   else push('next');
   return res
 }
 function resolve(s,act,i){
   if(act==='pick'){
     s.relics.push(i);s.choices=[];
     if(i===7)gold(s,3);
     if(i===6&&s.weapon)s.sharp=true;
     prepareFloor(s);deal(s,s.cards.find((_,j)=>!s.played.includes(j)));
     return tr('Relikt • ')+relicBook[i][0]
   }
   if(act==='leave'){
     s.floor++;s.room++;
     if(s.floor===3){s.status='throne';s.deck=[];s.keys=has(s,1)?1:0}
     else offer(s);
     return tr('Dalej w głąb lochu')
   }
   if(act==='buy'){
     s.bought.push(i);gold(s,-expeditionGoods[i][1]);
     if(i===0)heal(s,6);
     if(i===1)equip(s,8);
     if(i===2)equip(s,s.weapon);
     return tr('Kupiec • ')+expeditionGoods[i][0]
   }
   if(act==='next'){
     if(s.status==='retaliate'){
       const n=counter(s);hurt(s,n);
       if(s.hp>0)deal(s);
       return tr('Czarny Król • ')+(n?tr('cios'):tr('odparty cios'))
     }
     if(s.status==='throne'){deal(s);return tr('Król wstaje z tronu')}
     if(s.room%4===0){
        s.status='shop';s.bought=[];gold(s,2);
        return tr('Skarbiec • nagroda za piętro')
     }
     s.room++;deal(s,s.cards.find((_,j)=>!s.played.includes(j)));
     return ''
   }
   if(act==='flee'){
     s.skipped=true;s.fled++;s.deck.push(...s.cards.map(c=>({...c,carried:false})));deal(s);
     return tr('Ucieczka bocznym przejściem')
   }
   if(act==='drink'){heal(s,s.stored);s.stored=0;return tr('Mikstura z pasa')}
   const c=s.cards[i];
   if(act==='swap'){
     s.keys--;
     // Keep the two guard slots separate from the supply slot in every boss round.
     let at=s.room===13?s.deck.findIndex(x=>(x.type==='monster')===(c.type==='monster')):0;
     s.cards[i]=s.deck[at];s.deck[at]={...c,carried:false};
     if(s.room!==13)s.deck.push(s.deck.shift());
     return tr('Wytrych • ')+c.name+' → '+s.cards[i].name
   }
   let text=c.name,free=false;
   if(act==='store'){s.stored=c.value;text+=tr(' • do pasa')}
   else if(c.type==='weapon'){equip(s,c.value);text+=tr(' • wyposażono')}
   else if(c.type==='potion'){
     if(!s.potionUsed&&!witch(s))heal(s,c.value);
     s.potionUsed=true;
     if(!s.last.heal)text+=tr(' • bez leczenia')
   }else if(king(s,i)){
     const n=act==='strike'?5+s.weapon:4;
     s.last.kingDamage=Math.min(s.kingHP,n);
     s.kingHP-=s.last.kingDamage;
     if(act==='strike')equip(s,null);
     text+=' • −'+s.last.kingDamage+tr(' z korony');
     if(s.kingHP===0){s.status='won';s.kills++}
   }else{
     const strength=power(s,i),steel=act==='strike';
     const mitigation=steel?block(s,i):has(s,3)?2:0;
     hurt(s,Math.max(0,strength-mitigation));
     if(steel){s.ceiling=strength-1;s.sharp=false}
     text+=steel?tr(' • ostrze'):tr(' • pięści');
     if(s.hp>0){
       s.kills++;
       if(c.value===4&&!steel&&s.room<13){
          free=true;s.last.free=true;s.notes.push(tr('Kruche kości. Zachowujesz ruch.'))
       }
       if(c.value===3){gold(s,has(s,7)?2:1);s.notes.push(tr('Łup goblina.'))}
       if(c.value===11&&steel&&s.weapon===5){
          const n=heal(s,2);if(n)s.notes.push(tr('Srebro • +')+n+tr(' zdrowia.'))
       }
       if(has(s,0)){
         s.heartCount=(s.heartCount+1)%3;
         if(!s.heartCount){const n=heal(s,2);s.notes.push(n?tr('Serce wampira • +')+n+tr(' zdrowia.'):tr('Serce wampira • pełne zdrowie.'))}
       }
     }
   }
   s.played.push(i);s.tally++;
   if(!free)s.left--;
   s.left=Math.min(s.left,4-s.played.length);
   if(s.left===0&&s.status==='active')s.status=s.room===13?'retaliate':'cleared';
   return text
 }
 function transition(s,action,arg){
   if(!allowed(s,action,arg))return null;
   // Card records are immutable. Every modified collection is isolated from live play.
   const next={...s,notes:[],last:{action,arg,loss:0,heal:0,gold:0,kingDamage:0}};
   for(const a of ['cards','played','deck','relics','choices','bought'])next[a]=s[a].slice();
   const event=resolve(next,action,arg);
   const v=next.last;
   v.event=event;
   if(event){
     const effect=(v.loss?' · −'+v.loss+tr(' zdr.'):'')+(v.heal?' · +'+v.heal+tr(' zdr.'):'')+(v.gold?' · '+(v.gold>0?'+':'')+v.gold+tr(' mon.'):'');
     next.history=[(s.room===13?tr('Tron'):s.room)+'. '+event+effect,...s.history].slice(0,160);
   }
   return next
 }
 game.actions=actions;
 game.allowed=(act,i=-1)=>allowed(game.s,act,i);
 game.preview=(act,i=-1)=>{
   const next=transition(game.s,act,i);if(!next)return null;
   next.cards=next.cards.map(c=>({...c}));next.deck=next.deck.map(c=>({...c}));
   if(next.history===game.s.history)next.history=next.history.slice();
   return next
 };
 game.do=(a,i=-1)=>{
   const next=transition(game.s,a,i);if(!next)return false;
   moves.push([a,i]);game.s=next;return true
 };
 game.canArm=i=>armed(game.s,i);
 game.power=i=>power(game.s,i);
 game.block=i=>block(game.s,i);
 game.cursed=()=>witch(game.s);
 game.counter=(s=game.s)=>counter(s);
 game.afterCounter=s=>transition(s,'next',-1);
 game.forecast=(action,i,w)=>{
    const snapshot={...game.s};equip(snapshot,w);
    return transition(snapshot,action,i)
 };
 game.dump=()=>({version:1,seed,moves:moves.map(m=>m.slice())});
 return game
}
function restoreExpedition(data){
 if(!data||data.version!==1||!Number.isInteger(data.seed)||data.seed<1||data.seed>4294967295||
   !Array.isArray(data.moves)||data.moves.length>1024)return null;
 const game=createExpedition(data.seed);
 for(const m of data.moves){
   if(!Array.isArray(m)||m.length!==2||typeof m[0]!=='string'||!Number.isInteger(m[1])||!game.do(m[0],m[1]))return null
 }
 return game
}

