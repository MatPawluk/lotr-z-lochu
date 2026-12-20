// The two modes share the stage, sounds and illustrations. Only Classic owns r.
const journey=$('journey'), table=document.querySelector('.shell'), hud=$('questHUD');
const floors=['Zalana krypta','Ossuarium','Dwór cierni','Tron nocy'];
const tale=[
 'Król wziął brata za długi. Dziś ukradnę mu koronę i wykupię nas obu.',
 'Wśród żuchw znalazłem miedziany guzik. Sam go przyszyłem do braterskiego płaszcza.',
 'Na schodach ktoś wyciął ostrzem nasz dawny znak. Brat wciąż żyje.',
 'Brat klęczy pod tronem. Król ściąga rękawicę i wskazuje mi wolne miejsce obok.'
];
const questKey='expedition-1';
let quest=null,swapMode=false,storageWarning=false;
try{quest=restoreExpedition(JSON.parse(get(questKey,'null')))}catch{}
const state=()=>quest.s;
const bossRound=()=>state().room===13;
const owns=id=>state().relics.includes(id);
const weaponTitle=w=>w?expeditionLibrary['w'+w]:'Gołe ręce';
const relicImage=i=>'<span class="relicImage" aria-hidden="true" style="background-position:'+((i%4)*100/3)+'% '+(i<4?0:100)+'%"></span>';
const panorama=i=>'<div class="vignette v'+i+'" aria-hidden="true"></div>';
const jam=k=>{if(sound)expeditionSound(k)};
const actBtn=(action,text,cls='',attr='')=>'<button type="button" class="'+cls+'" data-quest="'+action+'" '+attr+'>'+text+'</button>';
const scrollBtn=(action,t)=>actBtn(action,'<span>'+t+'</span>','qScroll');
const marked=(t)=>'<div class="eyebrow">'+t+'</div>';
const crownCoin='<span class="qCoin" aria-hidden="true">'+svg('crown')+'</span>';
const coins=n=>crownCoin+' '+n+' '+(n===1?'moneta':(n%10>=2&&n%10<=4&&(n<12||n>14))?'monety':'monet');
function saveQuest(){
 try{localStorage.setItem('lotr-print-v2-'+questKey,JSON.stringify(quest.dump()));storageWarning=false}
 catch{storageWarning=true}
}
function switchStage(which){
 const isBoard=which==='board';
 table.hidden=!isBoard;journey.hidden=isBoard;
 document.body.dataset.place=which;document.body.dataset.mode=gameMode;
 document.body.classList.toggle('isRoyal',gameMode==='quest'&&isBoard&&bossRound());
 hud.hidden=gameMode!=='quest'||!isBoard;
 if(!isBoard){journey.className='page '+which;makeLive()}
 else journey.innerHTML='';
 torchRefresh()
}
function journeyHome(){
 if(busy)return;
 cancel();swapMode=false;gameMode='home';switchStage('cover');
 const saved=quest&&!['dead','won'].includes(state().status);
 const chapter=saved?state().status==='shop'?'U kupca':floors[state().floor]:'';
 const canResume=!r.training&&r.status==='active'&&r.dump().moves.length>0;
 journey.innerHTML='<div class="coverArt"></div><canvas id="ash" aria-hidden="true"></canvas>'+
 '<section class="selection"><h1>Łotr z Lochu</h1>'+marked('Wybierz tryb')+
 '<div class="modeChoice'+(saved?' saved':'')+'">'+scrollBtn('expedition',saved?'Wznów wyprawę':'Wyprawa')+
 '<p>'+(saved?chapter+' · '+state().hp+' / 20 zdrowia':'Relikty, kupiec i Czarny Król')+'</p></div>'+
 '<div class="modeChoice">'+actBtn('classic','<span>Klasyczny</span>','qBones')+
 '<p>'+(canResume?'Wznów · Komnata '+num(r.roomNo)+' · '+r.hp+' / 20 zdrowia':'Jedna talia · 44 karty')+'</p></div>'+
 '<div class="tinyTools">'+actBtn('intro',emblem(5)+' Jak grać','smallLink')+actBtn('setup',emblem(6)+' Ustawienia','smallLink')+'</div></section>';
 if(motion)ash();
 window.scrollTo(0,0)
}
function ash(){
 const a=$('ash'),ctx=a.getContext('2d');if(!ctx)return;
 a.width=1320;a.height=760;let last=0;
 function step(t){
  if(!a.isConnected||!motion)return;
  requestAnimationFrame(step);
  if(document.hidden||dlg.open||t-last<40)return;
  last=t;t/=1000;ctx.clearRect(0,0,a.width,a.height);
  for(let i=0;i<56;i++){
    const p=(t*(.049+i%5*.014)+i*.381)%1;
    const x=510+i*123.7%820-64*p+19*Math.sin(i+t+p*2),y=760-p*710;
    ctx.globalAlpha=Math.sin(Math.PI*p)*.78;
    ctx.fillStyle=i%3?'#ff8b21':'#ffdf95';
    ctx.fillRect(x,y,1+i%3,1+i%4)
  }
 }
 requestAnimationFrame(step)
}
function startClassic(){
 cancel();gameMode='classic';switchStage('board');swapMode=false;
 buttons.forEach(b=>{b.dataset.print='';b.removeAttribute('title')});
 if(r.status==='won'||r.status==='dead')fresh(false);
 else{paint();persist();drawEntry();soundOf('deal')}
 window.scrollTo(0,0)
}
function enterExpedition(reset=false){
 cancel();gameMode='quest';swapMode=false;
 if(!quest||reset||['dead','won'].includes(state().status))quest=createExpedition();
 saveQuest();renderQuest(true);
 if(state().status==='relic')jam('treasure');else soundOf('deal');
 if(['cleared','retaliate'].includes(state().status))resolveRoom()
}
function journeyKey(e){
 if(e.key==='Escape'){
  e.preventDefault();
  if(gameMode==='home'){if(journey.classList.contains('setup'))journeyHome();else setupPage()}
  else if(swapMode){swapMode=false;paintExpedition()}
  else questMenu();
  return
 }
 const number=Number(e.key);
 if(gameMode==='home'){
   if(number===1)enterExpedition();
   if(number===2)startClassic();
   return
 }
 const s=state();
 if(s.status==='active'){
   if(number>0&&number<5)questSelect(number-1);
   if(e.key.toLowerCase()==='f'&&quest.allowed('flee'))questExit()
 }else if(s.status==='relic'&&number>0&&number<=3)journey.querySelectorAll('[data-quest^="pick-"]')[number-1]?.click();
}
function setupPage(){
 switchStage('setup');
 journey.innerHTML='<section class="smallScene">'+emblem(6)+marked('Łotr z Lochu')+'<h1>Ustawienia</h1>'+
 '<div class="qList">'+actBtn('sound','Dźwięk <b>'+(sound?'Włączony':'Wyłączony')+'</b>')+
 actBtn('motion','Animacje <b>'+(motion?'Pełne':'Ograniczone')+'</b>')+'</div>'+
 '<p>Każdy tryb zapisuje się osobno w tej przeglądarce.</p><p class="muted">1–4 · wybór karty &nbsp; F · ucieczka &nbsp; Esc · menu</p>'+
 scrollBtn('home','Wróć')+'</section>'
}
function jumpLinks(label='Wybór trybu'){
 return '<div class="qLinks">'+actBtn('home','‹ '+label,'smallLink')+
 '<div>'+actBtn('guide',emblem(5)+' Zasady','smallLink')+actBtn('menu',emblem(6),'smallLink qGear','aria-label="Menu gry"')+'</div></div>'
}
function relicPage(){
 const s=state();
 journey.innerHTML='<section class="chapterScene">'+jumpLinks()+
 panorama(s.floor)+marked('Wyprawa · Piętro '+num(s.floor+1)+' z III')+
 '<h1>'+floors[s.floor]+'</h1><p class="voice">'+tale[s.floor]+'</p>'+
 '<h2 class="pickTitle">Wybierz jeden relikt</h2><div class="relicChoices">'+
 s.choices.map((id,k)=>{
    const [name,desc]=relicBook[id];
    return actBtn('pick-'+id,relicImage(id)+'<span class="inscription"><b>'+name+'</b><span>'+desc+'</span></span><span class="binding"><span>Weź</span></span>','relicOption','aria-label="Weź '+name+'. '+desc+'"')
 }).join('')+'</div>'+
 '<p class="footnote">'+(s.floor===0?'Łotr · 20 zdrowia · 12 komnat do tronu':s.relics.map(id=>relicBook[id][0]).join(' &nbsp; · &nbsp; ')+' &nbsp; | &nbsp; '+s.hp+' / 20 zdrowia')+'</p></section>'
}
function shopPage(){
 const s=state();
 journey.innerHTML='<section class="merchant">'+jumpLinks()+
 panorama(1)+marked('Po piętrze '+num(s.floor+1)+' · +2 monety')+
 '<h1>Kupiec kości</h1><p class="voice">'+['„Widziałem twojego brata. Wyrył coś na drzwiach.”','„Szukaj go pod koroną. Jeszcze oddychał, gdy odchodziłem.”','„Przy tronie złoto nic nie waży. Dobrze wybierz.”'][s.floor]+'</p>'+
 '<div class="shopStatus">'+hearts(s.hp)+' / 20 &nbsp; · &nbsp; '+weaponTitle(s.weapon)+' &nbsp; · &nbsp; '+coins(s.coins)+'</div><div class="wares">'+
 expeditionGoods.map(([name,price,desc],i)=>{
    const possible=quest.allowed('buy',i);
    const reason=s.bought.includes(i)?'Kupiono':i===0&&s.hp===20?'Pełne zdrowie':i===2&&(!s.weapon||s.ceiling===null)?'Niepotrzebna':s.coins<price?'Za mało monet':'Kup';
    return actBtn('buy-'+i,(i===0?relicImage(4):i===1?emblem(2):relicImage(6))+
      '<span class="inscription"><b>'+name+'</b><span>'+desc+'</span></span><span class="price">'+crownCoin+' '+price+'<small>'+reason+'</small></span>','ware',possible?'':'disabled')
 }).join('')+'</div>'+scrollBtn('leave',s.floor===2?'Do tronu':'Ruszaj dalej')+'</section>'
}
function thronePage(){
 const s=state();
 journey.innerHTML='<section class="smallScene throneScene">'+jumpLinks()+panorama(3)+marked('Wyprawa · Finał')+
 '<h1>Czarny Król</h1><p class="voice">'+tale[3]+'</p>'+
 '<div class="bossLesson"><p><b>Korona ma '+s.kingHP+' punktów.</b> Uderz króla raz na rundę. Pięści zadają 4 obrażenia. Poświęcona broń zadaje 5 plus jej moc.</p>'+
 '<p><b>Masz trzy ruchy.</b> Pokonanie strażnika osłabia kontratak o 2. Po utracie połowy zdrowia król uderza mocniej.</p></div>'+
 scrollBtn('next','Do walki')+'</section>'
}
function finalPage(){
 const s=state(),won=s.status==='won';
 const score=s.kills+' pokonanych &nbsp; · &nbsp; '+s.tally+' zagranych kart';
 journey.innerHTML='<section class="smallScene finale">'+panorama(won?0:3)+marked(won?'Wyprawa zakończona':'Wyprawa przerwana')+
 '<h1>'+(won?'Cena korony':'Loch zwycięża')+'</h1><p class="voice">'+(won?'Złoto wystarczyło na dwa miejsca w łodzi. Brat zapytał, co ukradłem. „Jutro” — powiedziałem.':s.room===13?'Czarnemu Królowi zostało '+s.kingHP+' pkt zdrowia.':floors[s.floor]+' · Komnata '+num(s.room))+'</p>'+
 '<div class="endRelics">'+s.relics.map(i=>relicImage(i)).join('')+'</div><p>'+score+'</p>'+
 (won?'':'<p class="muted">Ostatni cios · '+s.last.event+' (−'+s.last.loss+')</p>')+
 scrollBtn('restart','Zagraj ponownie')+'<div class="tinyTools">'+actBtn('history','Przebieg wyprawy','smallLink')+actBtn('home','Wybór trybu','smallLink')+'</div></section>'
}
function renderQuest(entry=false){
 const name=state().status;swapMode=false;
 if(['active','cleared','retaliate'].includes(name)){
   if(table.hidden){buttons.forEach(b=>b.dataset.print='');switchStage('board')}
   paintExpedition();if(entry)drawEntry(state().cards[0]?.carried||null);
 }else{
   switchStage(name);
   if(name==='relic')relicPage();else if(name==='shop')shopPage();
   else if(name==='throne')thronePage();else finalPage();
 }
 if(entry)window.scrollTo(0,0)
}

function questEquipment(){
 const s=state();
 panel('W dłoni',weaponTitle(s.weapon),info(s.weapon?'Blokada <b>'+s.weapon+(s.sharp?' + 2 z osełki':'')+'</b>. '+(s.ceiling===null?'Pierwszy cios możesz zadać dowolnemu wrogowi.':s.ceiling===1?'Broń jest zużyta. Wymień ją lub napraw u kupca.':'Trafisz wrogów o sile do <b>'+s.ceiling+'</b>.'):'Pięści przyjmują '+(owns(3)?'o 2 obrażenia mniej dzięki zębowi ogra.':'pełne obrażenia. Podnieś broń, by je zmniejszyć.'))+
 info('Po każdym ciosie bronią możesz jej użyć już tylko na <b>słabszym wrogu</b>. Pięści oszczędzają broń. Nowa broń usuwa ograniczenie.')+
 (bossRound()?info('Na króla możesz poświęcić każdą niezużytą broń, nawet jeśli ma już ograniczenie.'):''),{},'Wróć do gry',s.weapon?'blade':'fist')
}
function questGuide(){
 const fromHome=gameMode==='home';
 panel('Zasady','Jak przeżyć?', '<div class="left">'+
 (fromHome?'<p><b>Klasyczny</b> zaczyna się krótkim samouczkiem. Przetrwaj 44 karty. Ucieczka jest możliwa co drugą komnatę.</p>':'')+
 '<p><b>Wyprawa.</b> Grasz łotrem. Na każdym z trzech pięter wybierz relikt i przejdź cztery komnaty. Przed zejściem kupisz zapasy za monety. Na końcu czeka Czarny Król.</p>'+
 '<p><b>Wybierz trzy z czterech kart.</b> Ostatnia przejdzie dalej. Przed pierwszym ruchem możesz uciec, raz na piętro.</p>'+
 '<p><b>Broń</b> blokuje obrażenia. Wróg o sile 8 zabierze ci 3 zdrowia, jeśli walczysz szablą o mocy 5. Potem pokonasz nią tylko wrogów o sile poniżej 8. Nowa broń znów działa na każdego.</p>'+
 '<p><b>Pięści</b> oszczędzają broń kosztem zdrowia. <b>Mikstura</b> leczy tylko raz na komnatę, maksymalnie do 20.</p>'+
 '<p>Dotknij reliktu nad kartami, żeby sprawdzić jego działanie albo go użyć.</p></div>'+
 button('bestiary','Sześć bestii','minor'),{bestiary:questBestiary},'Wróć')
}
function questBestiary(){
 panel('Wyprawa','Sześć bestii','<div class="left">'+Object.entries(traitBook).map(([v,[k,t]])=>'<p><b>'+expeditionLibrary['m'+v]+'</b> · '+k+'<br>'+t+'</p>').join('')+'</div>'+button('rulesBack','Zasady','minor'),{rulesBack:questGuide},'Wróć','hood')
}
function journalQuest(){
 const s=state();
 panel('Wyprawa','Dziennik','<div class="scoreboard">'+line(s.kills,'Pokonani')+line(s.hp,'Zdrowie')+line(s.coins,'Monety','gold')+'</div>'+
 '<div class="left">'+(s.history.map(t=>'<p>'+t+'</p>').join('')||'<p>Pierwsza komnata czeka.</p>')+'</div>',{},'Wróć')
}
function changeMotion(){
 motion=!motion;save('motion',+motion);settingsUI();makeLive()
}
function questMenu(){
 if(busy)return;
 const opt=(id,t,v='›')=>button(id,span(t)+span(v,'gold'),'opt');
 panel('Łotr z Lochu','Wyprawa',opt('qMotion','Animacje',motion?'Włączone':'Ograniczone')+
 opt('qAudio','Dźwięk',sound?'Włączony':'Wyłączony')+opt('qLearn','Jak grać')+
 opt('qLog','Dziennik')+opt('qNew','Nowa wyprawa')+opt('qHome','Wybór trybu')+
 '<small class="tip">'+(storageWarning?'Nie udało się zapisać gry w przeglądarce.':'Postęp obu trybów zapisuje się osobno.')+'</small>',
 {qHome:journeyHome,qMotion:()=>{changeMotion();questMenu();$('qMotion').focus()},qAudio:()=>{switchSound();questMenu();$('qAudio').focus()},qLog:journalQuest,qLearn:questGuide,qNew:()=>{
   panel('Nowa wyprawa','Zacząć od nowa?',info('Porzucisz obecną wyprawę i wylosujesz nowe relikty. Gra klasyczna zachowa swój zapis.')+
   button('qReset','Zacznij od nowa'),{qReset:()=>enterExpedition(true)},'Graj dalej')
 }},'Wróć do gry')
}
function questExit(){
 if(busy||dlg.open)return;
 if(swapMode){swapMode=false;paintExpedition();return}
 if(!quest.allowed('flee'))return journalQuest();
 panel('Ucieczka','Opuścić komnatę?',info('Wylosujesz cztery nowe karty. Wciąż jesteś w tej samej komnacie. Następna ucieczka dopiero na kolejnym piętrze.')+button('qGo','Ucieknij'),{qGo:()=>questCommand('flee')},'Zostań')
}
function relicTag(id){
 const s=state();
 return ['Serce '+s.heartCount+'/3',s.keys?'Wytrych':'Zużyty','Podejrzyj','Pięści +2',s.stored?'Wypij +'+s.stored:'Pusty pas',s.rescued?'Pęknięty':'Amulet',s.sharp?'Ostrze +2':'Osełka','Mieszek'][id]
}
function viewRelic(id){
 const s=state();
 let body='<div class="showRelic">'+relicImage(id)+'</div>'+info(relicBook[id][1]),f={};
 if(id===1){
   if(quest.actions().some(([k])=>k==='swap')){
     body+=button('swapNow','Wybierz kartę');
     f.swapNow=()=>{cancel();swapMode=true;paintExpedition()}
   }else body+=info(s.keys?'Nie ma karty do podmiany.':'Wytrych został użyty.')
 }else if(id===2){
   body+=sub(bossRound()?'Kolejna runda':s.room%4?'Kolejne karty':'Rezerwa do podmiany')+
    s.deck.slice(0,2).map(c=>info('<b>'+c.name+'</b> · '+c.value)).join('');
   if(s.room%4===0)body+=info('Na kolejnym piętrze dostaniesz nową talię.')
 }else if(id===4){
   body+=info(!s.stored?'Pas jest pusty.':quest.cursed()?'Wiedźma blokuje leczenie.':s.hp===20?'Masz pełne zdrowie.':'W pasie czeka mikstura o mocy '+s.stored+'.');
   if(quest.allowed('drink')){body+=button('drinkNow','Wypij +'+quest.preview('drink').last.heal);f.drinkNow=()=>questCommand('drink')}
 }else if(id===5&&s.rescued)body+=info('Amulet już pękł.');
 else if(id===0)body+=info('Do następnego leczenia brakuje '+(3-s.heartCount)+' zwycięstw.');
 panel('Relikt',relicBook[id][0],body,f,'Wróć do gry')
}
function adviceQuest(){
 const s=state();
 if(swapMode)return '<b>Wytrych.</b> Wybierz kartę do wymiany. Zachowasz ruch.';
 if(s.status==='retaliate')return '<b>Kontratak!</b> Król zadaje '+quest.counter()+' obrażeń.';
 if(s.status==='cleared')return s.room%4?'Komnata za tobą.':'<b>Piętro ukończone.</b> Kupiec już czeka.';
 if(bossRound()&&s.left===1)return '<b>Ostatni ruch.</b> Potem kontra za '+quest.counter()+'. Pokonanie strażnika obniży ją o 2.';
 if(s.room===1&&!get('questLearned')){
   if(!s.tally&&s.cards.some(c=>c.type==='weapon'))return '<b>Zagraj trzy karty.</b> Zacznij od złotej broni. Zmniejszy obrażenia od potworów.';
   if(s.left===1)return '<b>Jeszcze jedna karta.</b> Tę, którą zostawisz, spotkasz w drugiej komnacie.';
   if(s.weapon&&s.ceiling===null)return '<b>Uderz najsilniejszego.</b> Potem tą bronią trafisz tylko słabszych od niego.'
 }
 if(s.notes.length)return '<b>'+s.notes.join(' ')+'</b>';
 if(s.last.action==='swap')return s.last.event+'. Ruch zachowany.';
 if(s.last.action==='drink')return 'Mikstura z pasa. <b>+'+s.last.heal+' zdrowia.</b> Ruch zachowany.';
 if(quest.cursed())return '<b>Klątwa wiedźmy.</b> Pokonaj ją, żeby mikstury znów leczyły.';
 if(bossRound())return s.played.includes(0)?'Król już trafiony. Każdy pokonany strażnik osłabia kontrę o 2.':'<b>Uderz króla raz na rundę.</b> Broń możesz zachować na straż albo poświęcić na silny cios.';
 if(s.left===1)return s.room===12?'Ostatni ruch. Po nim kupiec i walka o koronę.':'Wybierz ostatnią kartę. Pozostała przejdzie dalej.';
 if(!s.weapon&&s.cards.some((c,i)=>c.type==='weapon'&&!s.played.includes(i)))return '<b>Weź broń.</b> Zmniejszy obrażenia. Najpierw uderz najsilniejszego wroga.';
 if(s.ceiling===1)return '<b>Broń zużyta.</b> Znajdź nowe ostrze lub napraw je u kupca.';
 if(s.cards.some((c,i)=>c.type==='monster'&&c.value===4&&!s.played.includes(i)))return 'Pokonaj szkielet pięściami, by <b>zachować ruch.</b>';
 if(s.weapon&&s.ceiling===null)return 'Zacznij od silniejszego. Potem broń zadziała tylko na słabszych.';
 return 'Rozegraj trzy karty. Czwarta przejdzie do kolejnej komnaty.'
}
function questLabel(i){
 const s=state(),c=s.cards[i],p=quest.power(i);
 if(bossRound()&&i===0)return {line:'Korona <strong>'+s.kingHP+' / 42</strong>',act:s.played.includes(i)?'Trafiony':'Uderz króla'};
 if(s.played.includes(i))return {line:c.type==='weapon'?'Broń zabrana':c.type==='monster'?'Pokonany':'Zużyta',act:''};
 if(swapMode)return {line:'Wytrych · bez ruchu',act:'Wymień'};
 if(c.type==='monster'){
   const traits={2:bossRound()?'straż':c.carried?'pościg ×2':'wróci z siłą 4',3:owns(7)?'+2 monety':'+1 moneta',4:bossRound()?'straż':'pięści gratis',7:'½ blokady',8:'blokuje leczenie',11:'srebro leczy'};
   const t=traits[c.value]||(bossRound()?'straż':quest.canArm(i)?'blokada '+Math.min(p,quest.block(i)):'tylko pięści');
   const after=quest.preview(quest.canArm(i)?'strike':'fist',i);
   if(!after)return {line:'Siła '+p,act:''};
   const loss=after.last.loss;
   return {line:'Siła <strong>'+p+'</strong> · '+t,act:(after.hp===0?'Śmierć':after.last.revived?'Amulet':loss?'Walcz':'Bez strat')+(loss?' '+hearts(-loss):'')}
 }
 if(c.type==='weapon')return {line:'Blokuje <strong>'+p+(owns(6)?' + 2':'')+'</strong> obrażeń',act:s.weapon?'Zmień broń':'Weź broń'};
 const heal=quest.preview('use',i)?.last.heal;
 return {line:'Leczy do <strong>'+p+'</strong> pkt',act:heal?'Wypij '+hearts(heal,true):quest.allowed('store',i)?'Do pasa':quest.cursed()?'Klątwa':s.potionUsed?'Druga dawka':'Pełne życie'}
}
function paintExpedition(){
 const s=state(),royal=bossRound(),active=s.status==='active';
 $('tracker').innerHTML=royal?'Kontra '+hearts(-quest.counter()):'Komnata '+s.room+' / 12';
 $('life').setAttribute('aria-label','Zdrowie '+s.hp+' z 20');
 $('hp').textContent=s.hp;
 $('slashes').innerHTML=Array.from({length:20},(_,i)=>'<i class="'+(i<s.hp?'on':'')+'"></i>').join('');
 $('gear').className='crest emblem'+(s.weapon?2:1);
 $('weapon').textContent=weaponTitle(s.weapon);
 $('detail').textContent=!s.weapon?(owns(3)?'Blokują 2 obrażenia':'Brak ochrony'):s.ceiling===1?'Zużyta · wymień':'Blokuje '+s.weapon+(s.sharp?'+2':'')+' · '+(s.ceiling===null?'każdy wróg':'wróg do '+s.ceiling);
 $('weaponHelp').setAttribute('aria-label',$('weapon').textContent+'. '+$('detail').textContent+'. Jak działa broń?');
 $('chapter').textContent=royal?'Runda '+s.round+' · Faza '+(s.kingHP<=21?'II':'I'):'Wyprawa · Piętro '+num(s.floor+1);
 $('goal').textContent=floors[s.floor];
 $('moves').textContent=!s.left?'Koniec tury':s.left===1?'Ostatni ruch':s.left+' ruchy';
 $('candles').innerHTML=Array.from({length:3},(_,i)=>'<svg viewBox="0 0 14 32" class="'+(i>=s.left?'off':'')+'">'+$('candle').innerHTML+'</svg>').join('');
 $('advice').innerHTML=adviceQuest();
 const exit=$('escape'),flee=quest.allowed('flee');
 exit.innerHTML=swapMode?'Anuluj '+emblem(7):flee?'Ucieknij '+emblem(7):'Dziennik '+emblem(5);
 exit.title=swapMode?'Anuluj wymianę':flee?'Ucieknij z komnaty (F)':'Sprawdź przebieg wyprawy';
 hud.innerHTML='<span class="purse" title="Monety do wydania u kupca">'+crownCoin+' '+s.coins+'</span>'+
 s.relics.map(id=>actBtn('view-'+id,relicImage(id)+'<span>'+relicTag(id)+'</span>','qSlot','title="'+relicBook[id][0]+'" aria-label="'+relicBook[id][0]+'. '+relicTag(id)+'"')).join('');
 buttons.forEach((b,i)=>{
   const c=s.cards[i],used=s.played.includes(i),king=royal&&!i,id='q'+c.id;
   if(b.dataset.print!==id){
     b.innerHTML=etching(c,i)+'<span class="stay">Z poprzedniej</span><span class="title"></span><span class="result"></span><span class="cta"></span>';
     b.dataset.print=id
   }
   b.card=c;b.className='pick '+c.type+(king?' king'+(used?' hit':'')+(s.kingHP<=21?' wrath':''):used?' used':'')+(swapMode&&!king&&!used?' swap':'');
   b.querySelector('.stay').hidden=used||!c.carried;
   b.disabled=used||!active||swapMode&&king;
   if(active&&!swapMode&&s.room===1&&!get('questLearned')&&!s.tally&&c.type==='weapon')b.classList.add('taught');
   const title=b.querySelector('.title');
   title.textContent=king?'Czarny Król':c.name;
   title.classList.toggle('long',title.textContent.length>=17);
   const {line,act}=questLabel(i);
   b.querySelector('.result').innerHTML=line;
   b.querySelector('.cta').innerHTML=act;
   b.setAttribute('aria-label',title.textContent+'. '+b.querySelector('.result').textContent+'. '+b.querySelector('.cta').textContent.trim()+'.');
   if(king)b.querySelector('.picture').insertAdjacentHTML('beforeend',b.querySelector('.royalHP')?'':'<span class="royalHP"></span>');
   if(king)b.querySelector('.royalHP').style.setProperty('--health',100*s.kingHP/42+'%')
 });
 makeLive()
}
function expeditionComparison(i,j){
 const s=state(),king=bossRound()&&j===0;
 const prior=quest.preview(quest.canArm(j)?'strike':'fist',j);
 const equipped=quest.forecast('strike',j,s.cards[i].value);
 const before=king?prior.last.kingDamage:prior.last.loss;
 const after=king?equipped.last.kingDamage:equipped.last.loss;
 const tone=after===before?'neutral':(king?after>before:after<before)?'green':'red';
 const show=(n,t)=>king?span('−'+n+' '+svg('crown'),'inline '+t):previewHearts(n,t);
 return {before,after,tone,show}
}
function questPredict(i){
 if(busy||dlg.open||swapMode||state().status!=='active')return;
 const s=state(),view=s.cards[i]?.type==='weapon'&&!s.played.includes(i);
 s.cards.forEach((c,j)=>{
   const btn=buttons[j];if(c.type!=='monster'||s.played.includes(j))return;
   const result=btn.querySelector('.result'),cta=btn.querySelector('.cta');
   if(view){
     const {before,after,tone,show}=expeditionComparison(i,j);
     result.innerHTML=bossRound()&&j===0?'Cios w koronę':'Siła <strong>'+quest.power(j)+'</strong> · z nową bronią';
     cta.innerHTML=(before===after?'':'<s>'+(before?'−'+before:'0')+'</s> → ')+show(after,tone);btn.classList.add('preview')
   }else if(btn.classList.contains('preview')){
     const {line,act}=questLabel(j);cta.innerHTML=act;result.innerHTML=line;btn.classList.remove('preview')
   }
 })
}

function counterNote(next){
 if(next?.status!=='retaliate')return '';
 const resulting=quest.afterCounter(next);
 if(resulting.status==='dead')return '<b class="danger">Kontra za '+resulting.last.loss+' zakończy wyprawę.</b>';
 return resulting.last.revived?'Kontra rozbije amulet. Zostanie 1/20 zdrowia.':'Po kontrze zostanie '+resulting.hp+'/20 zdrowia.'
}
function questSelect(i){
 const s=state(),c=s.cards[i];
 if(busy||dlg.open||s.status!=='active'||!c||buttons[i].disabled)return;
 questPredict(-1);
 if(swapMode)return questCommand('swap',i);
 const king=bossRound()&&i===0;
 let body='',actions='',handlers={};
 if(c.type==='monster'){
   const fist=quest.preview('fist',i),steel=quest.preview('strike',i);
   if(king){
     body=info('Korona ma <b>'+s.kingHP+' / 42</b> zdrowia. Możesz trafić króla raz na rundę. '+(steel?'Silny cios niszczy broń.':s.weapon?'Zużytego ostrza nie możesz poświęcić.':'Nowa broń pozwoli uderzyć mocniej.'))+
      info('Po trzech ruchach król odpowie. Przy 21 zdrowia kontra rośnie z 5 do 7. Każdy pokonany strażnik odejmuje 2.')
   }else{
     const strength=quest.power(i),loss=(steel||fist).last.loss;
     body=math(strength,strength-loss,loss,'Siła wroga',steel?'Broń':owns(3)?'Ząb ogra':'Blokada','Tracisz');
     if(traitBook[c.value]&&!(bossRound()&&[4,2].includes(c.value)))body+=info('<b>'+traitBook[c.value][0]+'.</b> '+(c.carried&&c.value===2?'Szczur wrócił dwa razy silniejszy.':traitBook[c.value][1]));
     if(bossRound())body+=info('Śmierć strażnika osłabi kontrę z <b>'+quest.counter()+' do '+quest.counter(steel||fist)+'</b>.');
     if(steel)body+=info(strength===2?'Po tym ciosie broń będzie zużyta.':'Po ciosie bronią trafisz nią tylko wrogów o sile <b>do '+(strength-1)+'</b>.'+(bossRound()?' Możesz też poświęcić ją na króla.':''));
     else if(s.weapon)body+=info(s.ceiling===1?'Broń jest zużyta.':'Broń działa na wrogów o sile do '+s.ceiling+'.')
   }
   for(const [act,pv] of [['strike',steel],['fist',fist]]){
     if(!pv)continue;
     const v=pv.last,blade=act==='strike';
     const title=blade?(king?'Poświęć broń':'Użyj broni'):'Walcz pięściami';
     const notes=king?pv.status==='won'?'Rozbijesz koronę!':'Korona '+pv.kingHP+'/42 · kontra '+quest.counter(pv):pv.status==='dead'?'Ten cios zakończy wyprawę.':
       (v.revived?'Amulet pęknie · ':'')+(v.free?'Zachowasz ruch · ':'')+(v.heal?'Leczenie +'+v.heal+' · ':'')+'Zostanie '+pv.hp+'/20 zdrowia';
     const amount=king?span('−'+v.kingDamage+' '+svg('crown'),'inline gold'):hearts(-v.loss);
     const warning=counterNote(pv);
     actions+=button('q_'+act,emblem(blade?2:1)+span('<b>'+title+'</b><small>'+notes+(warning?'<br>'+warning:'')+'</small>')+amount,'choice'+(blade||!steel?' best':''));
     handlers['q_'+act]=()=>questCommand(act,i)
   }
   return panel(king?'Korona · faza '+(s.kingHP<=21?'II':'I'):'Walka',king?'Czarny Król':c.name,body+actions,handlers,'Wróć do gry',king?'crown':'')
 }
 const afterUse=quest.preview('use',i),counterInfo=counterNote(afterUse);
 if(c.type==='weapon'){
   if(!s.weapon&&!counterInfo)return questCommand('use',i);
   body=info('Blokada <b>'+(s.weapon||0)+(s.sharp?' + 2':'')+' → '+c.value+(owns(6)?' + 2':'')+'</b>. '+(s.weapon?'Zastąpisz obecną broń i usuniesz ograniczenie siły wroga.':'Broń będzie gotowa na kolejną rundę.'));
   const rows=s.cards.map((m,j)=>{
      if(s.played.includes(j)||m.type!=='monster')return '';
      const {before,after,tone,show}=expeditionComparison(i,j);
      return span(m.name)+show(before,'neutral')+span('→')+show(after,tone)
   }).join('');
   if(counterInfo)body+=info(counterInfo);
   else if(rows)body+='<div class="table"><span class="label">Przeciwnik</span><span class="label">Teraz</span><span></span><span class="label">Po zmianie</span>'+rows+'</div><small>Pierwszy cios po zmianie broni.</small>';
   actions=button('take',s.weapon?'Zmień broń':'Weź broń');
   handlers.take=()=>questCommand('use',i);
   return panel('Broń',c.name,body+actions,handlers)
 }
 const heal=afterUse.last.heal,store=quest.allowed('store',i);
 if(heal&&!store&&!counterInfo)return questCommand('use',i);
 body=info(quest.cursed()?'Wiedźma blokuje leczenie.':s.potionUsed?'Druga mikstura w tej komnacie już nie leczy.':s.hp===20?'Masz pełne zdrowie.':'Odzyskasz '+heal+' zdrowia. Zostanie ci '+(s.hp+heal)+' / 20.');
 if(store){
   body+=info('Schowanie mikstury zużyje ruch. Wypicie jej z pasa jest darmowe i nie zużywa dawki w komnacie.');
   if(counterInfo)actions+=info('Po schowaniu · '+counterNote(quest.preview('store',i)));
   actions+=button('store','Schowaj do pasa');handlers.store=()=>questCommand('store',i)
 }
 if(counterInfo)actions+=info('Po wypiciu · '+counterInfo);
 actions+=button('take',heal?'Wypij +'+heal:'Zużyj bez leczenia',store||!heal?'minor':'confirm');
 handlers.take=()=>questCommand('use',i);
 panel('Mikstura',c.name,body+actions,handlers)
}
async function resolveRoom(){
 lock(true);
 try{
    const royal=state().status==='retaliate';
    if(royal){
      jam('royal');await royalStrike(buttons[0],quest.counter(),motion).catch(()=>{})
    }else{
      const carried=buttons.find((_,j)=>!state().played.includes(j));
      if(carried)animate(carried,[{filter:'brightness(1)'},{filter:'brightness(1.38)'},{filter:'brightness(1)'}],520);
      await pause(560)
    }
    if(state().room===1)save('questLearned','yes');
    quest.do('next');saveQuest();renderQuest(true);
    if(state().status==='dead')soundOf('lose');
    else if(state().last.revived)jam('revive');
    else if(state().status==='shop')jam('treasure');
    else soundOf('deal');
    if(royal)pulse($('hp'));
    await pause(160)
 }finally{lock(false)}
}
async function questCommand(a,i=-1,node=null){
 if(busy||gameMode!=='quest'||!quest.allowed(a,i))return;
 const prev=state(),c=prev.cards[i],pv=quest.preview(a,i),v=pv.last,armed=a==='strike',keyFocus=document.querySelector(':focus-visible');
 cancel();lock(true);
 try{
   if(a==='pick'){
     jam('claim');await claimRelic(node?.querySelector('.relicImage'),motion).catch(()=>{})
   }else if(armed||a==='fist'){
     const king=bossRound()&&i===0;
     const impact=()=>soundOf(armed?'slash':'punch');
     if(motion&&inks[0].naturalWidth&&inks[1].naturalWidth){
       soundOf('open');
       await playDuel(buttons[i],c,{armed,delta:-v.loss,motion,fatal:pv.status==='dead',king,kingHP:pv.kingHP,
         kingDamage:v.kingDamage,onHit:impact,onCounter:()=>soundOf('punch')},...inks).catch(()=>{})
     }else impact();
     if(king&&prev.kingHP>21&&pv.kingHP<=21)jam('phase');
     if(v.revived)jam('revive');else if(v.gold)jam('coin');else if(v.heal)soundOf('heal')
   }else if(a==='use'){
     soundOf(c.type==='weapon'?'equip':v.heal?'heal':'deal');
     await playImpact(buttons[i],c,{armed:false,delta:v.heal,motion}).catch(()=>{})
   }else if(a==='flee'){soundOf('flee');await pause(170)}
   else if(a==='buy')jam('coin');
   else if(a==='next')jam('king');
   else if(a==='leave')jam('gate');
   else if(a==='drink')soundOf('heal');
   else soundOf('deal');
   quest.do(a,i);saveQuest();
   const s=state();
   renderQuest(['pick','leave','next','flee'].includes(a)||['won','dead'].includes(s.status));
   if(a==='swap')animate(buttons[i].querySelector('.picture'),[{clipPath:'inset(0 0 100%)'},{clipPath:'inset(0)'}],340);
   if(!table.hidden){
     if(s.hp!==prev.hp)pulse($('hp'));if(s.weapon!==prev.weapon)pulse($('weapon'));
     $('message').textContent=v.event+'. Zdrowie '+s.hp+' z 20.'
   }
   if(s.status==='dead')soundOf('lose');
   else if(s.status==='won')jam('win');
   else if(['cleared','retaliate'].includes(s.status))await resolveRoom();
   if(keyFocus&&state().status==='active')buttons.find(b=>!b.disabled)?.focus({preventScroll:true})
 }finally{lock(false)}
}
function questClick(e){
 const node=e.target.closest('button[data-quest]');if(!node||busy||dlg.open||node.disabled)return;
 const [a,k]=node.dataset.quest.split('-'),i=k===undefined?-1:Number(k);
 switch(a){
   case 'expedition':return enterExpedition();
   case 'classic':return startClassic();
   case 'setup':return setupPage();
   case 'home':return journeyHome();
   case 'intro':case 'guide':return questGuide();
   case 'sound':switchSound();setupPage();return;
   case 'motion':changeMotion();setupPage();return;
   case 'history':return journalQuest();
   case 'menu':return questMenu();
   case 'restart':return enterExpedition(true);
   case 'view':return viewRelic(i);
   case 'buy':if(i===1&&state().weapon>=8){
     return panel('Kupiec kości','Wymienić broń?',info('Za 3 monety oddasz broń o mocy '+state().weapon+' i weźmiesz świeże Ostrze cienia o mocy 8.')+button('buyBlade','Kup ostrze'),{buyBlade:()=>questCommand(a,i,node)},'Zostaw broń','blade')
   }
 }
 questCommand(a,i,node)
}
journey.addEventListener('click',questClick);hud.addEventListener('click',questClick);
journeyHome();

