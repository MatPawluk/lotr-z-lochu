'use strict';
const $=id=>document.getElementById(id);
const dlg=$('modal'), area=$('row');
const svg=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const corners=svg('corner').repeat(4);
const emblem=n=>'<span class="crest emblem'+n+'" aria-hidden="true"></span>';
const get=(k,fallback='')=>{try{return localStorage.getItem('lotr-print-v2-'+k)??fallback}catch{return fallback}};
const save=(k,v)=>{try{localStorage.setItem('lotr-print-v2-'+k,String(v))}catch{}};
let motion=get('motion',matchMedia('(prefers-reduced-motion: reduce)').matches?'0':'1')==='1';
let sound=get('audio','1')==='1';
let busy=false, r=createRun(!get('trained')), suspended=null,manual=false,log=[],queued='',lastDetail='',savedNote='';
let gameMode='home';
const makeLive=setLivingArt(area,()=>motion&&!document.querySelector('.shell').hidden);
const torchRefresh=initTorches($('torches'),()=>motion);
const route=[tr('Zalana krypta'),tr('Sala kości'),tr('Stara zbrojownia'),tr('Kaplica cienia'),tr('Głębia lochu'),tr('Smocze leże')];
const goalName=()=>route[Math.min(route.length-1,Math.floor((r.roomNo-1)/3))];
const num=i=>['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX'][i-1]||i;
const soundOf=k=>{if(sound)window.gameSound(k)};
const pause=ms=>new Promise(resolve=>setTimeout(resolve,motion?ms:0));
function animate(el,frames,duration,delay=0){
  if(motion&&el?.animate)el.animate(frames,{duration,delay,easing:'cubic-bezier(.16,.76,.32,1)',fill:'backwards'})
}
function pulse(node){
  animate(node,[{color:'#fff8df',scale:1.13},{scale:1}],410)
}
const span=(t,cls='')=>'<span class="'+cls+'">'+t+'</span>';
const hearts=(n,plus=false)=>span((n<0?'−':n>0&&plus?'+':'')+Math.abs(n)+' '+svg('heart'),'inline '+(n<0?'loss':n>0&&plus?'up':''));
const more=()=>r.cards.flatMap((c,i)=>!c||r.played.includes(i)?[]:[i]);
const chosen=()=>r.training?[1,2,3][r.played.length]:-1;
const explain=()=>r.weapon===null?tr('Brak ochrony'):r.ceiling===null?tr('Blokuje ')+r.weapon+tr(' · każdy wróg'):r.ceiling===1?tr('Zużyta · znajdź nową'):tr('Blokuje ')+r.weapon+tr(' · wróg do ')+r.ceiling;
const actionText=(i)=>{
  const c=r.cards[i],allowed=r.canArm(i),amount=r.heal(i),loss=r.loss(i,allowed);
  if(!c||r.played.includes(i))return {line:c?log[i]:'',act:'',hint:''};
  if(c.type==='monster')return {
    line:tr('Siła <strong>')+c.value+'</strong>'+(r.weapon===null?tr(' · bez broni'):allowed?tr(' · blokada ')+Math.min(c.value,r.weapon):tr(' · tylko pięści')),
    act:(loss>=r.hp?tr('Śmierć'):loss?tr('Walcz'):tr('Bez strat'))+(loss?' '+hearts(-loss):''),
    hint:tr('Siła ')+c.value+'. '+(allowed?tr('Z bronią'):tr('Bez broni'))+tr(' stracisz ')+loss+tr(' pkt zdrowia.')};
  if(c.type==='weapon')return {line:tr('Blokuje <strong>')+c.value+tr('</strong> obrażeń'),act:r.weapon===null?tr('Weź broń'):tr('Zmień broń'),hint:tr('Zmniejsza obrażenia o ')+c.value+'.'};
  return {line:tr('Leczy do <strong>')+c.value+tr('</strong> pkt'),act:amount?tr('Wypij ')+hearts(amount,true):r.potionUsed?tr('Zużyta dawka'):tr('Pełne życie'),hint:tr('Teraz odzyskasz ')+amount+tr(' pkt zdrowia.')};
};
const buttons=Array.from({length:4},(_,i)=>{
 const btn=document.createElement('button');
 btn.onclick=()=>selectCard(i);
 btn.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')predict(i)});
 btn.addEventListener('pointerleave',()=>predict(-1));
 btn.addEventListener('focus',()=>{if(btn.matches(':focus-visible'))predict(i)});
 btn.addEventListener('blur',()=>predict(-1));
 area.appendChild(btn);return btn
});
function settingsUI(){
  $('boardHomeLabel').textContent=tr('Menu główne');
  torchRefresh();
  document.body.classList.toggle('calm',!motion);
  const a=$('audio');a.innerHTML=svg(sound?'vol':'mute');
  a.title=sound?tr('Wycisz dźwięk'):tr('Włącz dźwięk');a.setAttribute('aria-label',a.title)
}
function weaponPreview(run,index,weapon){
 const before=run.loss(index,run.canArm(index));
 // A new weapon resets the strength limit for its first hit.
 const after=Math.max(0,run.cards[index].value-weapon.value);
 const tone=after>before?'red':after<before?'green':'neutral';
 return {before,after,tone}
}
// Hover or keyboard focus previews a first strike with the proposed weapon.
const previewHearts=(loss,tone)=>span((loss?'−'+loss:'0')+' '+svg('heart'),'inline '+tone);
function predict(i){
 if(gameMode==='quest')return questPredict(i);
 if(gameMode!=='classic')return;
 if(busy||dlg.open||r.status!=='active')return;
 const tool=r.cards[i],view=tool?.type==='weapon'&&!r.played.includes(i);
 for(const j of more()){
  const m=r.cards[j],btn=buttons[j];
  if(m.type!=='monster'||!btn.card)continue;
  const cta=btn.querySelector('.cta'),result=btn.querySelector('.result');
  if(view){
   const {before,after,tone}=weaponPreview(r,j,tool);
   result.innerHTML=tr('Siła <strong>')+m.value+tr('</strong> · z nową bronią');
   cta.innerHTML=(before===after?'':'<s>'+(before?'−'+before:'0')+'</s> → ')+previewHearts(after,tone);
   btn.classList.add('preview')
  }else if(btn.classList.contains('preview')){
   const a=actionText(j);result.innerHTML=a.line;cta.innerHTML=a.act;
   btn.classList.remove('preview')
  }
 }
}
function selectCard(i){
 if(gameMode==='quest')return questSelect(i);
 if(gameMode!=='classic')return;
 if(dlg.open||busy||r.status!=='active'||buttons[i]?.disabled||!r.cards[i])return;
 predict(-1);
 const c=r.cards[i];
 if(r.training){
   if(i!==chosen())return inspect(i);
   return play(i,c.type==='monster'&&r.canArm(i))
 }
 // A confirmation is reserved for risk, choosing a fighting style or discarding a resource.
 if(c.type==='weapon'&&r.weapon===null||c.type==='potion'&&r.heal(i)>0||
   c.type==='monster'&&!r.canArm(i)&&c.value<r.hp)return play(i,false);
 inspect(i)
}
function canSurvive(){
 // Look only at visible cards, including the option to save the weapon for later.
 function search(indices,hp,weapon,limit,potion,steps){
    if(hp<=0)return false;
    if(!steps)return true;
    for(const i of indices){
       const c=r.cards[i],rest=indices.filter(j=>j!==i);
       if(c.type==='monster'){
          if(weapon&&c.value<=limit&&search(rest,hp-Math.max(0,c.value-weapon),weapon,c.value-1,potion,steps-1))return true;
          if(search(rest,hp-c.value,weapon,limit,potion,steps-1))return true;
       }else if(c.type==='weapon'){
          if(search(rest,hp,c.value,14,potion,steps-1))return true;
       }else if(search(rest,potion?hp:Math.min(20,hp+c.value),weapon,limit,true,steps-1))return true;
    }
    return false;
 }
 return search(more(),r.hp,r.weapon,r.ceiling??14,r.potionUsed,r.target-r.played.length)
}
function hint(){
  if(r.training)return [
    tr('<b>Weź Smoczą klingę.</b> Zablokuje 7 z 10 obrażeń ogra. Stracisz tylko 3 punkty zdrowia.'),
    tr('<b>Uderz ogra.</b> Ma siłę 10. Po tym ciosie klinga zadziała tylko na wrogów o sile do 9.'),
    tr('<b>Wypij Krew feniksa.</b> Odzyskasz brakujące 3 punkty zdrowia. W komnacie działa jedna mikstura.'),
    tr('Wiedźma przechodzi do następnej komnaty.')
  ][r.played.length];
  if(r.status==='cleared')return '<b>'+r.cards[more()[0]].name+tr('</b> przechodzi dalej.');
  if(r.status==='dead'||r.status==='won')return r.status==='won'?tr('Loch zdobyty.'):tr('Koniec wyprawy.');
  if(r.canFlee()&&!canSurvive())return tr('<b>Uciekaj, póki czas.</b> Nie przeżyjesz trzech ruchów w tej komnacie. Użyj wyjścia po prawej.');
  if(queued)return queued;
  if(r.cards.some(c=>!c))return tr('Ostatnia komnata. Rozegraj wszystkie pozostałe karty.');
  if(r.played.length===2)return tr('Wybierz jedną kartę. Drugą spotkasz w kolejnej komnacie.');
  if(r.potionUsed&&more().some(i=>r.cards[i].type==='potion'))return tr('Kolejna mikstura w tej komnacie już Cię nie uleczy.');
  if(r.weapon===null&&more().some(i=>r.cards[i].type==='weapon'))return tr('Weź broń, żeby zmniejszyć obrażenia. Pierwszy cios możesz zadać dowolnemu wrogowi.');
  if(r.weapon!==null&&more().filter(i=>r.canArm(i)).length>1)return tr('Zacznij od silniejszego. Broń wciąż zadziała na słabszego.');
  if(r.ceiling===1)return tr('Po pokonaniu szczura broń jest zużyta. Poszukaj nowej.');
  if(r.ceiling!==null&&more().some(i=>r.cards[i].type==='monster'&&!r.canArm(i)))return tr('Obecna broń działa tylko na wrogów o sile do ')+r.ceiling+tr('. Nowa usunie to ograniczenie.');
  return tr('Rozegraj trzy karty. Czwarta przejdzie dalej.');
}
function paint(){
  const n=r.played.length, steps=r.target-n;
  const training=r.training;
  $('tracker').innerHTML=training?tr('Samouczek'):svg('stack')+r.remaining+tr(' z 44');
  $('life').setAttribute('aria-label',tr('Zdrowie ')+r.hp+tr(' z 20'));
  $('hp').textContent=r.hp;
  $('slashes').innerHTML=Array.from({length:20},(_,i)=>'<i class="'+(i<r.hp?'on':'')+'"></i>').join('');
  $('gear').className='crest emblem'+(r.weapon===null?1:2);
  $('weapon').textContent=r.weaponName;
  $('detail').textContent=explain();
  $('weaponHelp').setAttribute('aria-label',r.weaponName+'. '+explain()+tr('. Jak działa broń?'));
  $('chapter').textContent=training?tr('Krok ')+Math.min(3,n+1)+tr(' z 3'):tr('Komnata ')+num(r.roomNo);
  $('goal').textContent=training?[tr('Weź broń'),tr('Pokonaj ogra'),tr('Ulecz się'),tr('Droga wolna')][n]:goalName();
  $('moves').textContent=steps===0?tr('Koniec tury'):steps===1?tr('Ostatni ruch'):steps+tr(' ruchy');
  $('candles').innerHTML=Array.from({length:r.target},(_,i)=>'<svg viewBox="0 0 14 32" class="'+(i>=steps?'off':'')+'">'+$('candle').innerHTML+'</svg>').join('');
  $('advice').innerHTML=hint();
  const exit=$('escape');
  exit.innerHTML=training?(manual?tr('Wróć do gry'):tr('Pomiń'))+' '+emblem(7):r.canFlee()?tr('Ucieknij ')+emblem(7):tr('Dziennik ')+emblem(5);
  exit.title=training?(manual?tr('Wróć do wyprawy'):tr('Pomiń samouczek')):r.canFlee()?tr('Ucieknij z komnaty (F)'):tr('Sprawdź przebieg wyprawy');
  buttons.forEach((b,i)=>{
    const card=r.cards[i],used=!card||r.played.includes(i);
    const id=card?card.type+card.value:'no-card';
    if(b.dataset.print!==id){
      b.innerHTML=etching(card,i)+tr('<span class="stay">Z poprzedniej</span><span class="title"></span><span class="result"></span><span class="cta"></span>');
      b.dataset.print=id;
    }
    const before=b.querySelector('.cta').innerHTML;
    b.card=card;
    b.className='pick '+(card?.type||'')+(used?' used':training?i===chosen()?' taught':' faded':'');
    b.querySelector('.stay').hidden=used||!card?.carried;
    b.disabled=used||r.status!=='active';
    const title=b.querySelector('.title');
    title.textContent=card?.name||'';
    title.classList.toggle('long',title.textContent.length>=17);
    const {line,act,hint}=actionText(i);
    b.querySelector('.result').innerHTML=line;
    b.querySelector('.cta').innerHTML=training&&!used&&chosen()===i&&card.type==='monster'?tr('Uderz ')+hearts(-r.loss(i,true)):act;
   if(!used&&n&&before!==act&&!training)pulse(b.querySelector('.cta'));
    b.setAttribute('aria-label',card?card.name+'. '+(used?log[i]:hint+' '+b.querySelector('.cta').textContent.trim()+'.'):tr('Pusta arkada'));
  });
  makeLive();
}
function drawEntry(from=null){
  if(!motion)return;
  buttons.forEach((b,i)=>{
    if(!b.card)return;
    if(from&&i===0){
      animate(b.querySelector('.stay'),[{filter:'brightness(1.7)'},{filter:'brightness(1)'}],540);
    }else{
      const keys=Array.from({length:12},(_,step)=>{
         const edge=Array.from({length:34},(_,j)=>{
           const wobble=(Math.sin(j*.83+i)+Math.cos(j*2.7+step*.5))*(1-Math.abs(1-step/5.5));
           return (100*j/33).toFixed(2)+'% '+(100-100*step/11+wobble*7).toFixed(2)+'%'
         });
         return {clipPath:'polygon('+edge.join(',')+',100% 100%,0% 100%)'}
      });
      b.querySelector('.picture').animate?.(keys,{duration:360,delay:i*42,easing:'steps(11)',fill:'backwards'})
    }
  });
}
function cancel(){if(dlg.open)dlg.close()}
const sub=(t)=>'<div class="tear">'+t+'</div>';
function button(id,title,kind='confirm'){return '<button class="'+kind+'" id="'+id+'">'+title+'</button>'}
function panel(tag,title,body,controls={},label=tr('Wróć do komnaty'),seal=''){
  const first=!dlg.open;
  const marks={door:7,crown:3,hood:4,fist:1,blade:2};
  const mark=marks[seal]??({[tr('Łotr z Lochu')]:6,[tr('Zasady')]:5,[tr('Wyprawa')]:5,[tr('Ucieczka')]:7,[tr('Nowa wyprawa')]:7,[tr('Broń')]:2,[tr('Mikstura')]:0,[tr('Walka')]:3}[tag]);
  dlg.innerHTML='<div class="paper"><div class="frame" aria-hidden="true">'+corners+'</div><div class="content">'+(mark!==undefined?'<div class="seal">'+emblem(mark)+'</div>':'')+'<div class="eyebrow">'+tag+'</div><h2 id="modal-heading">'+title+'</h2>'+body+(label?button('back',label,'back'):'')+'</div></div>';
  if(label)$('back').onclick=cancel;
  for(const [id,handler] of Object.entries(controls)){
    const target=dlg.querySelector('button#'+id);
    if(target)target.onclick=handler
  }
  if(first){dlg.showModal();soundOf('open')}else dlg.querySelector('button')?.focus({preventScroll:true});
  dlg.querySelector('.content').scrollTop=0;
}
function info(t){return '<p class="explain">'+t+'</p>'}
function line(t,s,d){return '<div><strong class="'+(d||'')+'">'+t+'</strong><small>'+s+'</small></div>'}
function math(a,b,c,one,two,three,op='−'){
 return '<div class="scoreboard">'+line(a,one)+'<i>'+op+'</i>'+line(b,two)+'<i>=</i>'+line(c,three,c===0?'green':'red')+'</div>'
}
function nextCard(i){
  if(!r.cards.every(Boolean)||r.played.length!==2)return '';
  const c=r.cards[more().find(q=>q!==i)];
  return tr('<small class="tip">Do następnej komnaty przejdzie <b>')+c.name+'</b>.</small>'
}
function compare(i){
 const c=r.cards[i], targets=more().filter(j=>r.cards[j].type==='monster');
 let s=info(tr('Blokuje do <b>')+c.value+tr(' pkt obrażeń</b> w każdej walce. ')+(r.weapon!==null?tr('Zastąpi obecną broń i zadziała nawet na najsilniejszego wroga.'):tr('Pierwszy cios możesz zadać dowolnemu wrogowi.')));
 if(targets.length){
   s+=tr('<div class="table"><span class="label">Przeciwnik</span><span class="label">Teraz</span><span></span><span class="label">Z bronią</span>');
   for(const j of targets){
     const {before,after,tone}=weaponPreview(r,j,c);
     s+=span(r.cards[j].name)+previewHearts(before,'neutral')+'<span>→</span>'+previewHearts(after,tone);
   }
   s+=tr('</div><small>Porównanie dla pierwszej walki po zmianie broni.</small>');
 }
 return s
}
function decision(id,label,extra,loss,main){
 const d=loss>=r.hp?tr('To zakończy wyprawę.'):extra;
 return button(id,emblem(id==='bare'?1:2)+'<span><b>'+label+'</b><small>'+d+'</small></span>'+hearts(-loss),'choice'+(main?' best':''))
}
function inspect(i){
 if(dlg.open||busy||r.status!=='active'||buttons[i]?.disabled||!r.cards[i])return;
 const c=r.cards[i],restricted=r.training&&chosen()!==i, armed=r.canArm(i);
 const shield=armed?Math.min(r.weapon,c.value):0;
 let body='',actions='',handlers={},tag='';
 if(c.type==='weapon'){
   tag=tr('Broń');body=compare(i);
   actions=button('take',r.weapon===null?tr('Weź broń'):tr('Zamień broń'));
   handlers.take=()=>play(i,false)
 }else if(c.type==='potion'){
   const gain=r.heal(i);
   tag=tr('Mikstura');
   body=info(r.potionUsed?tr('W tej komnacie jedna mikstura już zadziałała. Ta przepadnie.'):r.hp===20?tr('Masz pełne zdrowie. Jeśli wypijesz teraz, zmarnujesz miksturę i ruch.'):tr('Przywraca do <b>')+c.value+tr(' punktów zdrowia</b>. Tylko pierwsza mikstura w komnacie działa.'));
   body+='<div class="scoreboard">'+line(r.hp,tr('Zdrowie'))+'<i>+</i>'+line(gain,tr('Leczenie'),'green')+'<i>=</i>'+line((r.hp+gain)+'/20',tr('Po wypiciu'),'green')+'</div>';
   actions=button('take',gain?tr('Wypij miksturę'):tr('Zużyj bez leczenia'),gain?'confirm':'minor');
   handlers.take=()=>play(i,false)
 }else{
   tag=tr('Walka');
   const loss=r.loss(i,true);
   body=math(c.value,shield,loss,tr('Siła wroga'),tr('Blokada'),tr('Tracisz'));
   if(armed){
     let next=more().filter(k=>k!==i&&r.cards[k].type==='monster');
     let consequence=c.value===2?tr('Po tym ciosie ta broń nie zadziała już na żadnego potwora.'):tr('Potem tą bronią pokonasz tylko wrogów <b>słabszych niż ')+c.value+'</b>.';
     if(next.length===1){
       let other=r.cards[next[0]];
       consequence=other.value<c.value?tr('Po walce broń zadziała tylko na słabszych. <b>')+other.name+tr(' (siła ')+other.value+tr(')</b> wciąż jest w jej zasięgu.'):tr('Po walce broń zadziała tylko na słabszych. Na wroga <b>')+other.name+tr(' (siła ')+other.value+tr(')</b> już jej nie użyjesz.');
     }
     body+=info(consequence);
     actions+=decision('armed',r.training?tr('Uderz klingą'):tr('Użyj broni'),r.weaponName+tr(' · zostanie ')+Math.max(0,r.hp-loss)+tr('/20 zdrowia'),loss,true);
     handlers.armed=()=>play(i,true)
   }else if(r.weapon===null)body+=info(tr('Bez broni tracisz tyle zdrowia, ile wynosi siła wroga.'));
   else body+=info(r.ceiling===1?tr('Broń jest zużyta. Poszukaj nowej lub walcz pięściami.'):tr('Wróg ma siłę <b>')+c.value+tr('</b>. Po ostatnim ciosie Twoja broń działa tylko na wrogów o sile <b>do ')+r.ceiling+'</b>.');
   if(!r.training||!armed){
    actions+=decision('bare',tr('Walcz pięściami'),(armed?tr('Oszczędzasz broń · '):'')+tr('zostanie ')+Math.max(0,r.hp-c.value)+tr('/20 zdrowia'),c.value,!armed);
    handlers.bare=()=>play(i,false)
   }else body+=tr('<small>Gołymi rękami stracisz ')+c.value+tr(' punktów zdrowia. W samouczku użyj broni.</small>');
 }
 if(restricted){
   const wanted=r.cards[chosen()].name;
   body+=sub(tr('Samouczek'))+info(tr('To tylko podgląd. Teraz wybierz kartę <b>')+wanted+'</b>.');
   actions=button('go',tr('Pokaż właściwą kartę'));
   handlers={go:()=>{cancel();buttons[chosen()]?.focus({preventScroll:true})}};
 }
 panel(tag,c.name,body+(restricted?'':nextCard(i))+actions,handlers)
}

let record=[],returnRecord=[];
function persist(){
 if(r.training)return;
 save('campaign',r.status==='dead'||r.status==='won'?'':JSON.stringify(r.dump()))
}
function resumeSaved(){
 if(!get('trained'))return;
 try{
  const data=JSON.parse(get('campaign','null')),restored=restoreRun(data);
  if(!restored||restored.training||!['active','cleared'].includes(restored.status))return;
  // Rebuild every displayed entry from genuine game data. Never load markup from storage.
  const history=createRun(false,data.order);
  for(const entry of data.moves){
   if(entry==='flee'||entry==='next'){
    if(entry==='flee'){record.unshift(tr('Komnata ')+history.roomNo+tr(' · ucieczka'));history.flee()}else history.next();
    log=[];continue
   }
   const i=entry%4,c=history.cards[i],armed=entry>3,delta=c.type==='monster'?-history.loss(i,armed):history.heal(i);
   history.play(i,armed);
   log[i]=describeMove(c,delta);
   record.unshift(tr('Komnata ')+history.roomNo+' · '+c.name+' · '+log[i])
  }
  r=restored;
  if(r.status==='cleared'){r.next();log=[];persist()}
  if(data.moves.length)queued=tr('<b>Wyprawa wznowiona.</b> ')+(r.target-r.played.length===1?tr('Wybierz ostatnią kartę.'):tr('Liczba ruchów w tej komnacie — ')+(r.target-r.played.length)+'.')
 }catch{}
}
function describeMove(c,delta){
 return c.type==='weapon'?tr('Broń zabrana'):c.type==='monster'?(delta?tr('Cios · ')+delta+tr(' zdrowia'):tr('Bez obrażeń')):delta?tr('Wypito · +')+delta+tr(' zdrowia'):tr('Zmarnowana')
}
function fresh(training=false){
 cancel();busy=false;
 r=createRun(training);log=[];queued='';lastDetail='';record=[];
 if(!training){suspended=null;manual=false;persist()}
 paint();drawEntry();soundOf('deal')
}
function skip(){
 cancel();
 if(manual&&suspended){
   r=suspended;manual=false;suspended=null;log=savedNote.log;queued=savedNote.queued;record=returnRecord;lastDetail=savedNote.detail;
   paint();drawEntry();return
 }
 save('trained','yes');fresh()
}
function replayTraining(){
 if(!r.training){
   suspended=r;manual=true;savedNote={log,queued,detail:lastDetail};returnRecord=record
 }
 fresh(true)
}
function endPanel(){
 if(r.status==='trained'){
  save('trained','yes');
  panel(tr('Samouczek ukończony'),tr('Droga wolna'),info(tr('Trzy karty zagrane. Została <b>Wiedźma z bagien</b>. W prawdziwej wyprawie ostatnia karta przechodzi do następnej komnaty. Obok niej pojawiają się trzy nowe.'))+
    info(manual?tr('Wrócisz do swojej wyprawy bez utraty postępów.'):tr('Zaczynasz z pełnym zdrowiem i losowym rozdaniem. Przetrwaj wszystkie 44 karty.'))+
    button('begin',manual?tr('Wróć do gry'):tr('Rozpocznij wyprawę'))+button('endHome',tr('Menu główne'),'minor'),{begin:skip,endHome:journeyHome},'','door')
 }else{
   const won=r.status==='won';
   const best=Math.max(Number(get('best','-9999')),r.score);
   save('best',best);
   panel(tr('Koniec wyprawy'),won?tr('Loch zdobyty'):tr('Loch zwycięża'),
     '<div class="scoreboard">'+line(44-r.remaining+'/44',tr('Karty'))+line(r.score,tr('Wynik'),'gold')+line(best,tr('Rekord'))+'</div>'+
     info((won?tr('Wychodzisz z lochu. '):lastDetail+' ')+(won?tr('Liczy się zdrowie na końcu wyprawy.'):tr('Od wyniku odejmujesz siłę potworów, które zostały w lochu.')))+
     button('again',tr('Nowa wyprawa'))+button('endHome',tr('Menu główne'),'minor'),{again:()=>fresh(),endHome:journeyHome},tr('Zobacz planszę'),won?'crown':'hood')
 }
}
function enterNewRoom(from){
  log=[];persist();paint();drawEntry(from);soundOf('deal');
  $('message').textContent=tr('Komnata ')+r.roomNo+'. '+$('advice').textContent;
}
function lock(flag){
 busy=flag;
 document.body.classList.toggle('busy',flag);
}
async function play(i,armed){
 if(busy||r.status!=='active'||r.training&&i!==chosen())return;
 const c=r.cards[i],before=r.hp,delta=c.type==='monster'?-r.loss(i,armed):r.heal(i);
 const keyboard=document.querySelector(':focus-visible');
 cancel();lock(true);
 try{
   if(c.type==='monster'){
     const impact=()=>soundOf(armed?'slash':'punch');
     if(motion&&inks[0].naturalWidth&&inks[1].naturalWidth){
        soundOf('open');
        await playDuel(buttons[i],c,{armed,delta,motion,fatal:before+delta<=0,
          onHit:impact,onCounter:()=>soundOf('punch')},...inks).catch(()=>{})
     }else{
        impact();
        if(motion)await playImpact(buttons[i],c,{armed,delta,motion}).catch(()=>{})
     }
   }else{
      soundOf(c.type==='weapon'?'equip':'heal');
      await playImpact(buttons[i],c,{armed,delta,motion}).catch(()=>{})
   }
   if(!r.play(i,armed))return;
   persist();
   log[i]=describeMove(c,delta);
   lastDetail=c.name+' · '+(c.type==='weapon'?tr('nowa broń'):c.type==='potion'?tr('leczenie +')+delta:(armed?tr('broń'):tr('pięści'))+' · '+delta+tr(' zdrowia'));
   record.unshift(tr('Komnata ')+r.roomNo+' · '+lastDetail);
   queued='';
   paint();pulse(c.type==='weapon'?$('weapon'):$('hp'));
   $('message').textContent=lastDetail+tr('. Zdrowie ')+r.hp+tr(' z 20.');

   if(r.status==='cleared'){
     const left=more()[0],target=buttons[left],from=target.getBoundingClientRect();
     animate(target,[{filter:'brightness(1)'},{filter:'brightness(1.38)'},{filter:'brightness(1)'}],590);
     await pause(620);
     r.next();
     queued='<b>'+r.cards[0].name+tr('</b> wraca z poprzedniej komnaty. Wybierz 3 karty.');
     enterNewRoom(from);
     await pause(180)
   }else if(r.status!=='active'){
     await pause(380);
     soundOf(r.status==='dead'?'lose':'win');endPanel()
   }
   if(keyboard&&!dlg.open){
    const j=r.training?chosen():more()[0];
    buttons[j]?.focus({preventScroll:true})
   }
 }finally{lock(false)}
}
async function flee(){
 if(!r.canFlee()||busy)return;
 cancel();lock(true);
 try{
   soundOf('flee');
   buttons.forEach((b,i)=>animate(b,[{opacity:1},{opacity:0,translate:'0 8px'},{opacity:0}],440,i*30));
   await pause(400);
   record.unshift(tr('Komnata ')+r.roomNo+tr(' · ucieczka'));
   r.flee();
   queued=tr('Po ucieczce musisz rozegrać tę komnatę.');enterNewRoom();await pause(160)
 }finally{lock(false)}
}
function journal(){
 panel(tr('Wyprawa'),tr('Dziennik'),
    '<div class="scoreboard">'+line(r.remaining,tr('Zostało kart'))+line(r.hp,tr('Zdrowie'))+line(get('best','—'),tr('Rekord'))+'</div>'+
   '<div class="left">'+(record.length?record.map(s=>'<p>'+s+'</p>').join(''):tr('<p>Przed Tobą pierwsza komnata.</p>'))+'</div>')
}
function how(){
 panel(tr('Zasady'),tr('Jak przeżyć?'), tr('<div class="left"><p><b>Zagraj trzy z czterech kart.</b> Ostatnia przechodzi dalej. W ostatniej, mniejszej komnacie zagraj wszystkie. Przetrwaj 44 karty, mając choć 1 punkt zdrowia.</p>')+
 tr('<p><b>Broń.</b> Wróg o sile 10 zabiera 10 punktów zdrowia. Jeśli broń blokuje 7, stracisz tylko 3. Po ciosie ta broń zadziała już tylko na wrogów słabszych od pokonanego.</p>')+
 tr('<p><b>Pięści</b> przyjmują pełne obrażenia i oszczędzają broń. Nowa broń zastępuje starą i znów działa na każdego.</p>')+
 tr('<p><b>Mikstura</b> leczy maksymalnie do 20. Tylko pierwsza w komnacie działa.</p>')+
 tr('<p><b>Ucieczka</b> jest możliwa przed pierwszym ruchem. Nie możesz uciec dwa razy z rzędu.</p></div>')+
 button('lesson',r.training?tr('Powtórz od początku'):tr('Powtórz samouczek')),{lesson:replayTraining},tr('Wróć do gry'))
}
function gearInfo(){
 const text=r.weapon===null?tr('Walcząc pięściami, tracisz tyle punktów zdrowia, ile wynosi siła wroga. Znajdź broń, by zmniejszyć tę stratę.'):tr('Ta broń blokuje do <b>')+r.weapon+tr(' pkt obrażeń</b>. ')+(r.ceiling===null?tr('Możesz wybrać dowolnego przeciwnika.'):tr('Ostatni pokonany tą bronią wróg miał siłę ')+(r.ceiling+1)+tr('. Teraz zadziała tylko na słabszych od niego.'));
 panel(tr('W dłoni'),r.weaponName,info(text)+info(tr('Każda nowa broń zastępuje poprzednią. Zacznij od najsilniejszego przeciwnika.'))+button('learn',tr('Zobacz zasady'),'minor'),{learn:how},tr('Wróć do gry'),r.weapon===null?'fist':'blade')
}
function switchSound(){sound=!sound;save('audio',+sound);settingsUI();soundOf('open')}
function menu(){
 const opt=(id,t,v)=>button(id,span(t)+span(v,'gold'),'opt');
 const start=r.training?(manual?tr('Wróć do wyprawy'):tr('Pomiń samouczek')):tr('Nowa gra klasyczna');
 panel(tr('Łotr z Lochu'),tr('Menu gry'),opt('motion',tr('Animacje'),motion?tr('Włączone'):tr('Ograniczone'))+
 opt('speak',tr('Dźwięk'),sound?tr('Włączony'):tr('Wyłączony'))+
 opt('showlog',tr('Dziennik'),'›')+opt('training',r.training?tr('Powtórz od początku'):tr('Samouczek'),'›')+
 opt('newGame',start,'›')+opt('toModes',tr('Menu główne'),'›')+
 tr('<small class="tip">1–4 · wybór karty &nbsp; F · ucieczka &nbsp; Esc · powrót</small>')+
 tr('<small>Mechanika na podstawie Scoundrel<br>Zacha Gage’a i Kurta Biega</small>'),
 {toModes:journeyHome,motion:()=>{motion=!motion;save('motion',+motion);settingsUI();makeLive();menu();$('motion').focus()},speak:()=>{switchSound();menu();$('speak').focus()},showlog:journal,training:replayTraining,newGame:()=>{if(r.training)skip();else restartPrompt()}},tr('Wróć do gry'))
}
function restartPrompt(){
 if(!r.training&&['won','dead'].includes(r.status)){fresh();return}
 panel(tr('Nowa wyprawa'),tr('Potasować karty?'),info(tr('Zaczniesz od początku z 20 punktami zdrowia. Obecna wyprawa się zakończy.'))+button('shuffle',tr('Zacznij od nowa')),{shuffle:()=>fresh()},tr('Graj dalej'))
}
function escapeAction(){
 if(busy||dlg.open)return;
 if(r.training)return skip();
 if(['won','dead'].includes(r.status))return endPanel();
 if(!r.canFlee())return journal();
 panel(tr('Ucieczka'),tr('Opuścić komnatę?'),info(tr('Wszystkie cztery karty wrócą na spód talii. Kolejnej komnaty nie da się pominąć.'))+button('leave',tr('Ucieknij')),{leave:flee},tr('Zostań'), 'door')
}
$('audio').onclick=switchSound;
$('boardHome').onclick=()=>journeyHome();
$('settings').onclick=()=>gameMode==='quest'?questMenu():menu();
$('escape').onclick=()=>gameMode==='quest'?questExit():escapeAction();
$('weaponHelp').onclick=()=>gameMode==='quest'?questEquipment():gearInfo();
$('rules').onclick=()=>gameMode==='quest'?questGuide():how();
dlg.addEventListener('cancel',e=>{if(gameMode==='classic'&&r.status==='trained')e.preventDefault()});
dlg.addEventListener('close',()=>{
 if(gameMode==='classic'&&['won','dead'].includes(r.status)&&!dlg.open){
   $('escape').innerHTML=tr('Wynik ')+svg('crown');$('escape').title=tr('Zobacz wynik');
 }
});
dlg.onclick=e=>{
  if(e.target!==dlg||(gameMode==='classic'&&r.status==='trained'))return;
  const b=dlg.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)cancel();
};
document.addEventListener('keydown',e=>{
 if(e.target?.matches?.('select,input,textarea')||e.repeat||e.altKey||e.ctrlKey||e.metaKey||dlg.open)return;
 if(busy){e.preventDefault();return}
 if(gameMode!=='classic')return journeyKey(e);
 if(/^[1-4]$/.test(e.key))selectCard(Number(e.key)-1);
 if(e.key.toLowerCase()==='f'&&r.canFlee())escapeAction();
 if(e.key.toLowerCase()==='r'&&!r.training)restartPrompt();
 if(e.key==='Escape'){e.preventDefault();menu()}
});
document.addEventListener('click',e=>{if(busy){e.preventDefault();e.stopPropagation()}},true);
resumeSaved();settingsUI();

