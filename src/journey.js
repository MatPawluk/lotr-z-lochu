// The two modes share the stage, sounds and illustrations. Only Classic owns r.
const journey=$('journey'), table=document.querySelector('.shell'), hud=$('questHUD');
const floors=[tr('Zalana krypta'),tr('Ossuarium'),tr('Dwór cierni'),tr('Tron nocy')];
const tale=[
 tr('Król wziął brata za długi. Dziś ukradnę mu koronę i wykupię nas obu.'),
 tr('Wśród żuchw znalazłem miedziany guzik. Sam go przyszyłem do braterskiego płaszcza.'),
 tr('Na schodach ktoś wyciął ostrzem nasz dawny znak. Brat wciąż żyje.'),
 tr('Brat klęczy pod tronem. Król ściąga rękawicę i wskazuje mi wolne miejsce obok.')
];
const questKey='expedition-1';
let quest=null,swapMode=false,storageWarning=false;
try{quest=restoreExpedition(JSON.parse(get(questKey,'null')))}catch{}
const state=()=>quest.s;
const bossRound=()=>state().room===13;
const owns=id=>state().relics.includes(id);
const weaponTitle=w=>w?expeditionLibrary['w'+w]:tr('Gołe ręce');
const relicImage=i=>'<span class="relicImage" aria-hidden="true" style="background-position:'+((i%4)*100/3)+'% '+(i<4?0:100)+'%"></span>';
const panorama=i=>'<div class="vignette v'+i+'" aria-hidden="true"></div>';
const jam=k=>{if(sound)expeditionSound(k)};
const actBtn=(action,text,cls='',attr='')=>'<button type="button" class="'+cls+'" data-quest="'+action+'" '+attr+'>'+text+'</button>';
const scrollBtn=(action,t)=>actBtn(action,'<span>'+t+'</span>','qScroll');
const marked=(t)=>'<div class="eyebrow">'+t+'</div>';
const crownCoin='<span class="qCoin" aria-hidden="true">'+svg('crown')+'</span>';
const coins=n=>crownCoin+' '+n+' '+(n===1?tr('moneta'):(n%10>=2&&n%10<=4&&(n<12||n>14))?tr('monety'):tr('monet'));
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
 const returning=gameMode!=='home';
 if(gameMode==='quest'&&quest)saveQuest();
 if(gameMode==='classic')persist();
 cancel();swapMode=false;gameMode='home';switchStage('cover');
 const saved=quest&&!['dead','won'].includes(state().status);
 const chapter=saved?state().status==='shop'?tr('U kupca'):floors[state().floor]:'';
 const canResume=!r.training&&r.status==='active'&&(r.dump().moves.length>0||!!get('campaign'));
 const resumeTutorial=r.training&&(manual||r.played.length>0||r.status==='trained');
 const restartLink=(action,label)=>'<span class="modeSeparator" aria-hidden="true">·</span>'+actBtn(action,label,'runRestart');
 journey.innerHTML='<div class="coverArt"></div><canvas id="ash" aria-hidden="true"></canvas>'+
 tr('<section class="selection"><h1>Łotr z Lochu</h1>')+marked(tr('Wybierz tryb'))+
 '<div class="modeChoice'+(saved?' saved':'')+'">'+scrollBtn('expedition',saved?tr('Wznów wyprawę'):tr('Wyprawa'))+
 '<p class="demoSubtitle"><span class="demoMark">'+tr('Demo · Rozdział I')+'</span><span class="modeStatus"><span class="demoDescription">'+(saved?chapter+' · '+state().hp+tr(' / 20 zdrowia'):tr('Relikty, kupiec i Czarny Król'))+'</span>'+(saved?restartLink('newexpedition',tr('Nowa wyprawa')):'')+'</span></p></div>'+
 '<div class="modeChoice">'+actBtn('classic',canResume?'<span>'+tr('Wznów klasyk')+'</span>':resumeTutorial?'<span>'+tr('Wznów samouczek')+'</span>':tr('<span>Klasyczny</span>'),'qBones')+
 '<p class="modeStatus"><span>'+(canResume?tr('Wznów · Komnata ')+num(r.roomNo)+' · '+r.hp+tr(' / 20 zdrowia'):resumeTutorial?tr('Samouczek'):tr('Jedna talia · 44 karty'))+'</span>'+(canResume||resumeTutorial?restartLink('newclassic',tr('Nowa gra')):'')+'</p></div>'+
 '<div class="originTeaser">'+actBtn('origin','<span class="originLabel">'+tr('Inspiracja: Scoundrel (2011)')+'</span><span class="originRule">'+tr('Cztery karty. Trzy wybory. Jedno życie.')+'</span><span class="originAuthors">'+tr('Zach Gage i Kurt Bieg')+' <span aria-hidden="true">·</span> <span class="originMore">'+tr('Poznaj pierwowzór')+' ›</span></span>','originLink')+'</div>'+
 '<div class="tinyTools">'+actBtn('intro',emblem(5)+tr(' Jak grać'),'smallLink')+actBtn('setup',emblem(6)+tr(' Ustawienia'),'smallLink')+'</div>' + window.languagePicker() + '</section>';
 if(motion)ash();
 window.scrollTo(0,0);
 if(returning){const heading=journey.querySelector('h1');heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true})}
}
function originPage(){
 switchStage('origin');
 journey.innerHTML='<section class="smallScene originScene">'+marked(tr('Karta z kroniki'))+
 '<h1>'+tr('Początek w talii kart')+'</h1><p class="originByline">Scoundrel · 2011 · '+tr('Zach Gage i Kurt Bieg')+'</p>'+
 '<p class="originLead">'+tr('W 2011 roku Zach Gage i Kurt Bieg opublikowali Scoundrel, jednoosobową grę o zejściu do lochu, do której wystarcza zwykła talia kart.')+'</p>'+
 '<div class="originRules">'+[
 ['♠ ♣',tr('44 karty i 20 zdrowia'),tr('Po odrzuceniu jokerów, czerwonych figur i czerwonych asów zostają 44 karty. Piki i trefle to potwory, karo to broń, a kiery to mikstury.')],
 ['Ⅲ',tr('Trzy wybory w każdej komnacie'),tr('Odkrywasz cztery karty, rozpatrujesz trzy, a czwarta przechodzi dalej. Możesz ominąć komnatę, ale nie dwie z rzędu.')],
 ['♦ ♥',tr('Każdy cios ma znaczenie'),tr('Broń zmniejsza otrzymane obrażenia, lecz kolejne trafiane nią potwory muszą mieć nie większą wartość niż poprzedni. Leczyć możesz się raz na komnatę. Przetrwaj do końca talii.')]
 ].map(([symbol,title,body])=>'<article><span aria-hidden="true" class="originSymbol">'+symbol+'</span><div><h2>'+title+'</h2><p>'+body+'</p></div></article>').join('')+'</div>'+
 '<h2 class="originChapter">'+tr('Od Scoundrel do Łotra z Lochu')+'</h2><p class="originAdaptation">'+tr('Klasyk czerpie z zasad pierwowzoru. Wyprawa rozwija je o własną historię, relikty, kupca i walkę z Czarnym Królem. To niezależny projekt inspirowany dziełem autorów Scoundrel.')+'</p>'+
 '<a class="originSource" href="https://stfj.net/art/2011/Scoundrel.pdf" target="_blank" rel="noopener noreferrer">'+tr('Oryginalna instrukcja · 15 sierpnia 2011 (PDF)')+' ↗</a>'+
 scrollBtn('home',tr('Powrót do wyboru trybu'))+'</section>';
 window.scrollTo(0,0);
 journey.querySelector('h1').setAttribute('tabindex','-1');
 journey.querySelector('h1').focus({preventScroll:true})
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
function startClassic(reset=false){
 cancel();gameMode='classic';switchStage('board');swapMode=false;
 buttons.forEach(b=>{b.dataset.print='';b.removeAttribute('title')});
 if(reset)fresh(r.training&&!get('trained'));
 else if(r.status==='won'||r.status==='dead')fresh(false);
 else{paint();persist();drawEntry();soundOf('deal');if(r.status==='trained')endPanel()}
 window.scrollTo(0,0)
}
function enterExpedition(reset=false){
 cancel();gameMode='quest';swapMode=false;
 if(!quest||reset||['dead','won'].includes(state().status))quest=createExpedition();
 saveQuest();renderQuest(true);
 if(state().status==='relic')jam('treasure');else soundOf('deal');
 if(['cleared','retaliate'].includes(state().status))resolveRoom()
}
function newClassicFromHome(){
 const tutorial=r.training&&!get('trained');
 panel(tr('Nowa gra klasyczna'),tr('Zacząć od nowa?'),info(tutorial?tr('Zaczniesz samouczek od początku. Zapis Wyprawy nie zmieni się.'):tr('Potasujesz nową talię i zaczniesz z 20 punktami zdrowia. Obecny zapis Klasyka zostanie zastąpiony. Zapis Wyprawy nie zmieni się.'))+button('newClassicConfirm',tr('Zacznij od nowa')),{newClassicConfirm:()=>startClassic(true)},tr('Anuluj'),'door')
}
function newExpeditionFromHome(){
 panel(tr('Nowa wyprawa'),tr('Zacząć od nowa?'),info(tr('Porzucisz obecną wyprawę i wylosujesz nowe relikty. Gra klasyczna zachowa swój zapis.'))+button('newExpeditionConfirm',tr('Zacznij od nowa')),{newExpeditionConfirm:()=>enterExpedition(true)},tr('Anuluj'),'door')
}
function journeyKey(e){
 if(e.key==='Escape'){
  e.preventDefault();
  if(gameMode==='home'){if(journey.classList.contains('setup')||journey.classList.contains('origin'))journeyHome();else setupPage()}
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
 journey.innerHTML='<section class="smallScene">'+emblem(6)+marked(tr('Łotr z Lochu'))+tr('<h1>Ustawienia</h1>')+
 '<div class="qList">'+actBtn('sound',tr('Dźwięk <b>')+(sound?tr('Włączony'):tr('Wyłączony'))+'</b>')+
 actBtn('motion',tr('Animacje <b>')+(motion?tr('Pełne'):tr('Ograniczone'))+'</b>')+'</div>'+
 tr('<p>Każdy tryb zapisuje się osobno w tej przeglądarce.</p><p class="muted">1–4 · wybór karty &nbsp; F · ucieczka &nbsp; Esc · menu</p>')+
 window.languagePicker()+scrollBtn('home',tr('Wróć'))+'</section>'
}
function jumpLinks(label=tr('Menu główne')){
 return '<div class="qLinks">'+actBtn('home','‹ '+label,'smallLink')+
 '<div>'+actBtn('guide',emblem(5)+tr(' Zasady'),'smallLink')+actBtn('menu',emblem(6),'smallLink qGear',tr('aria-label="Menu gry"'))+'</div></div>'
}
function relicPage(){
 const s=state();
 journey.innerHTML='<section class="chapterScene">'+jumpLinks()+
 panorama(s.floor)+marked(tr('Wyprawa · Piętro ')+num(s.floor+1)+tr(' z III'))+
 '<h1>'+floors[s.floor]+'</h1><p class="voice">'+tale[s.floor]+'</p>'+
 tr('<h2 class="pickTitle">Wybierz jeden relikt</h2><div class="relicChoices">')+
 s.choices.map((id,k)=>{
    const [name,desc]=relicBook[id];
    return actBtn('pick-'+id,relicImage(id)+'<span class="inscription"><b>'+name+'</b><span>'+desc+tr('</span></span><span class="binding"><span>Weź</span></span>'),'relicOption',tr('aria-label="Weź ')+name+'. '+desc+'"')
 }).join('')+'</div>'+
 '<p class="footnote">'+(s.floor===0?tr('Łotr · 20 zdrowia · 12 komnat do tronu'):s.relics.map(id=>relicBook[id][0]).join(' &nbsp; · &nbsp; ')+' &nbsp; | &nbsp; '+s.hp+tr(' / 20 zdrowia'))+'</p></section>'
}
function shopPage(){
 const s=state();
 journey.innerHTML='<section class="merchant">'+jumpLinks()+
 panorama(1)+marked(tr('Po piętrze ')+num(s.floor+1)+tr(' · +2 monety'))+
 tr('<h1>Kupiec kości</h1><p class="voice">')+[tr('„Widziałem twojego brata. Wyrył coś na drzwiach.”'),tr('„Szukaj go pod koroną. Jeszcze oddychał, gdy odchodziłem.”'),tr('„Przy tronie złoto nic nie waży. Dobrze wybierz.”')][s.floor]+'</p>'+
 '<div class="shopStatus">'+hearts(s.hp)+' / 20 &nbsp; · &nbsp; '+weaponTitle(s.weapon)+' &nbsp; · &nbsp; '+coins(s.coins)+'</div><div class="wares">'+
 expeditionGoods.map(([name,price,desc],i)=>{
    const possible=quest.allowed('buy',i);
    const reason=s.bought.includes(i)?tr('Kupiono'):i===0&&s.hp===20?tr('Pełne zdrowie'):i===2&&(!s.weapon||s.ceiling===null)?tr('Niepotrzebna'):s.coins<price?tr('Za mało monet'):tr('Kup');
    return actBtn('buy-'+i,(i===0?relicImage(4):i===1?emblem(2):relicImage(6))+
      '<span class="inscription"><b>'+name+'</b><span>'+desc+'</span></span><span class="price">'+crownCoin+' '+price+'<small>'+reason+'</small></span>','ware',possible?'':'disabled')
 }).join('')+'</div>'+scrollBtn('leave',s.floor===2?tr('Do tronu'):tr('Ruszaj dalej'))+'</section>'
}
function thronePage(){
 const s=state();
 journey.innerHTML='<section class="smallScene throneScene">'+jumpLinks()+panorama(3)+marked(tr('Wyprawa · Finał'))+
 tr('<h1>Czarny Król</h1><p class="voice">')+tale[3]+'</p>'+
 tr('<div class="bossLesson"><p><b>Korona ma ')+s.kingHP+tr(' punktów.</b> Uderz króla raz na rundę. Pięści zadają 4 obrażenia. Poświęcona broń zadaje 5 plus jej moc.</p>')+
 tr('<p><b>Masz trzy ruchy.</b> Pokonanie strażnika osłabia kontratak o 2. Po utracie połowy zdrowia król uderza mocniej.</p></div>')+
 scrollBtn('next',tr('Do walki'))+'</section>'
}
function finalPage(){
 const s=state(),won=s.status==='won';
 const score=s.kills+tr(' pokonanych &nbsp; · &nbsp; ')+s.tally+tr(' zagranych kart');
 journey.innerHTML='<section class="smallScene finale">'+panorama(won?0:3)+marked(won?tr('Koniec dema · Rozdział I'):tr('Wyprawa przerwana'))+
 '<h1>'+(won?tr('Cena korony'):tr('Loch zwycięża'))+'</h1><p class="voice">'+(won?tr('Złoto wystarczyło na dwa miejsca w łodzi. Brat zapytał, co ukradłem. „Jutro” — powiedziałem.'):s.room===13?tr('Czarnemu Królowi zostało ')+s.kingHP+tr(' pkt zdrowia.'):floors[s.floor]+tr(' · Komnata ')+num(s.room))+'</p>'+
 '<div class="endRelics">'+s.relics.map(i=>relicImage(i)).join('')+'</div><p>'+score+'</p>'+
 (won?'<p class="demoEnding">'+tr('Pierwszy rozdział dobiegł końca. Co czeka dalej w głębi lochu? Dziękujemy za grę w demo.')+'</p>':tr('<p class="muted">Ostatni cios · ')+s.last.event+' (−'+s.last.loss+')</p>')+
 scrollBtn('restart',tr('Zagraj ponownie'))+'<div class="tinyTools">'+actBtn('history',tr('Przebieg wyprawy'),'smallLink')+actBtn('home',tr('Menu główne'),'smallLink')+'</div></section>'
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
 panel(tr('W dłoni'),weaponTitle(s.weapon),info(s.weapon?tr('Blokada <b>')+s.weapon+(s.sharp?tr(' + 2 z osełki'):'')+'</b>. '+(s.ceiling===null?tr('Pierwszy cios możesz zadać dowolnemu wrogowi.'):s.ceiling===1?tr('Broń jest zużyta. Wymień ją lub napraw u kupca.'):tr('Trafisz wrogów o sile do <b>')+s.ceiling+'</b>.'):tr('Pięści przyjmują ')+(owns(3)?tr('o 2 obrażenia mniej dzięki zębowi ogra.'):tr('pełne obrażenia. Podnieś broń, by je zmniejszyć.')))+
 info(tr('Po każdym ciosie bronią możesz jej użyć już tylko na <b>słabszym wrogu</b>. Pięści oszczędzają broń. Nowa broń usuwa ograniczenie.'))+
 (bossRound()?info(tr('Na króla możesz poświęcić każdą niezużytą broń, nawet jeśli ma już ograniczenie.')):''),{},tr('Wróć do gry'),s.weapon?'blade':'fist')
}
function questGuide(){
 const fromHome=gameMode==='home';
 panel(tr('Zasady'),tr('Jak przeżyć?'), '<div class="left">'+
 (fromHome?tr('<p><b>Klasyczny</b> zaczyna się krótkim samouczkiem. Przetrwaj 44 karty. Ucieczka jest możliwa co drugą komnatę.</p>'):'')+
 tr('<p><b>Wyprawa.</b> Grasz łotrem. Na każdym z trzech pięter wybierz relikt i przejdź cztery komnaty. Przed zejściem kupisz zapasy za monety. Na końcu czeka Czarny Król.</p>')+
 tr('<p><b>Wybierz trzy z czterech kart.</b> Ostatnia przejdzie dalej. Przed pierwszym ruchem możesz uciec, raz na piętro.</p>')+
 tr('<p><b>Broń</b> blokuje obrażenia. Wróg o sile 8 zabierze ci 3 zdrowia, jeśli walczysz szablą o mocy 5. Potem pokonasz nią tylko wrogów o sile poniżej 8. Nowa broń znów działa na każdego.</p>')+
 tr('<p><b>Pięści</b> oszczędzają broń kosztem zdrowia. <b>Mikstura</b> leczy tylko raz na komnatę, maksymalnie do 20.</p>')+
 tr('<p>Dotknij reliktu nad kartami, żeby sprawdzić jego działanie albo go użyć.</p></div>')+
 button('bestiary',tr('Sześć bestii'),'minor'),{bestiary:questBestiary},tr('Wróć'))
}
function questBestiary(){
 panel(tr('Wyprawa'),tr('Sześć bestii'),'<div class="left">'+Object.entries(traitBook).map(([v,[k,t]])=>'<p><b>'+expeditionLibrary['m'+v]+'</b> · '+k+'<br>'+t+'</p>').join('')+'</div>'+button('rulesBack',tr('Zasady'),'minor'),{rulesBack:questGuide},tr('Wróć'),'hood')
}
function journalQuest(){
 const s=state();
 panel(tr('Wyprawa'),tr('Dziennik'),'<div class="scoreboard">'+line(s.kills,tr('Pokonani'))+line(s.hp,tr('Zdrowie'))+line(s.coins,tr('Monety'),'gold')+'</div>'+
 '<div class="left">'+(s.history.map(t=>'<p>'+t+'</p>').join('')||tr('<p>Pierwsza komnata czeka.</p>'))+'</div>',{},tr('Wróć'))
}
function changeMotion(){
 motion=!motion;save('motion',+motion);settingsUI();makeLive()
}
function questMenu(){
 if(busy)return;
 const opt=(id,t,v='›')=>button(id,span(t)+span(v,'gold'),'opt');
 panel(tr('Łotr z Lochu'),tr('Wyprawa'),opt('qMotion',tr('Animacje'),motion?tr('Włączone'):tr('Ograniczone'))+
 opt('qAudio',tr('Dźwięk'),sound?tr('Włączony'):tr('Wyłączony'))+opt('qLearn',tr('Jak grać'))+
 opt('qLog',tr('Dziennik'))+opt('qNew',tr('Nowa wyprawa'))+opt('qHome',tr('Menu główne'))+
 '<small class="tip">'+(storageWarning?tr('Nie udało się zapisać gry w przeglądarce.'):tr('Postęp obu trybów zapisuje się osobno.'))+'</small>',
 {qHome:journeyHome,qMotion:()=>{changeMotion();questMenu();$('qMotion').focus()},qAudio:()=>{switchSound();questMenu();$('qAudio').focus()},qLog:journalQuest,qLearn:questGuide,qNew:()=>{
   panel(tr('Nowa wyprawa'),tr('Zacząć od nowa?'),info(tr('Porzucisz obecną wyprawę i wylosujesz nowe relikty. Gra klasyczna zachowa swój zapis.'))+
   button('qReset',tr('Zacznij od nowa')),{qReset:()=>enterExpedition(true)},tr('Graj dalej'))
 }},tr('Wróć do gry'))
}
function questExit(){
 if(busy||dlg.open)return;
 if(swapMode){swapMode=false;paintExpedition();return}
 if(!quest.allowed('flee'))return journalQuest();
 panel(tr('Ucieczka'),tr('Opuścić komnatę?'),info(tr('Wylosujesz cztery nowe karty. Wciąż jesteś w tej samej komnacie. Następna ucieczka dopiero na kolejnym piętrze.'))+button('qGo',tr('Ucieknij')),{qGo:()=>questCommand('flee')},tr('Zostań'))
}
function relicTag(id){
 const s=state();
 return [tr('Serce ')+s.heartCount+'/3',s.keys?tr('Wytrych'):tr('Zużyty'),tr('Podejrzyj'),tr('Pięści +2'),s.stored?tr('Wypij +')+s.stored:tr('Pusty pas'),s.rescued?tr('Pęknięty'):tr('Amulet'),s.sharp?tr('Ostrze +2'):tr('Osełka'),tr('Mieszek')][id]
}
function viewRelic(id){
 const s=state();
 let body='<div class="showRelic">'+relicImage(id)+'</div>'+info(relicBook[id][1]),f={};
 if(id===1){
   if(quest.actions().some(([k])=>k==='swap')){
     body+=button('swapNow',tr('Wybierz kartę'));
     f.swapNow=()=>{cancel();swapMode=true;paintExpedition()}
   }else body+=info(s.keys?tr('Nie ma karty do podmiany.'):tr('Wytrych został użyty.'))
 }else if(id===2){
   body+=sub(bossRound()?tr('Kolejna runda'):s.room%4?tr('Kolejne karty'):tr('Rezerwa do podmiany'))+
    s.deck.slice(0,2).map(c=>info('<b>'+c.name+'</b> · '+c.value)).join('');
   if(s.room%4===0)body+=info(tr('Na kolejnym piętrze dostaniesz nową talię.'))
 }else if(id===4){
   body+=info(!s.stored?tr('Pas jest pusty.'):quest.cursed()?tr('Wiedźma blokuje leczenie.'):s.hp===20?tr('Masz pełne zdrowie.'):tr('W pasie czeka mikstura o mocy ')+s.stored+'.');
   if(quest.allowed('drink')){body+=button('drinkNow',tr('Wypij +')+quest.preview('drink').last.heal);f.drinkNow=()=>questCommand('drink')}
 }else if(id===5&&s.rescued)body+=info(tr('Amulet już pękł.'));
 else if(id===0)body+=info(tr('Do następnego leczenia brakuje ')+(3-s.heartCount)+tr(' zwycięstw.'));
 panel(tr('Relikt'),relicBook[id][0],body,f,tr('Wróć do gry'))
}
function adviceQuest(){
 const s=state();
 if(swapMode)return tr('<b>Wytrych.</b> Wybierz kartę do wymiany. Zachowasz ruch.');
 if(s.status==='retaliate')return tr('<b>Kontratak!</b> Król zadaje ')+quest.counter()+tr(' obrażeń.');
 if(s.status==='cleared')return s.room%4?tr('Komnata za tobą.'):tr('<b>Piętro ukończone.</b> Kupiec już czeka.');
 if(bossRound()&&s.left===1)return tr('<b>Ostatni ruch.</b> Potem kontra za ')+quest.counter()+tr('. Pokonanie strażnika obniży ją o 2.');
 if(s.room===1&&!get('questLearned')){
   if(!s.tally&&s.cards.some(c=>c.type==='weapon'))return tr('<b>Zagraj trzy karty.</b> Zacznij od złotej broni. Zmniejszy obrażenia od potworów.');
   if(s.left===1)return tr('<b>Jeszcze jedna karta.</b> Tę, którą zostawisz, spotkasz w drugiej komnacie.');
   if(s.weapon&&s.ceiling===null)return tr('<b>Uderz najsilniejszego.</b> Potem tą bronią trafisz tylko słabszych od niego.')
 }
 if(s.notes.length)return '<b>'+s.notes.join(' ')+'</b>';
 if(s.last.action==='swap')return s.last.event+tr('. Ruch zachowany.');
 if(s.last.action==='drink')return tr('Mikstura z pasa. <b>+')+s.last.heal+tr(' zdrowia.</b> Ruch zachowany.');
 if(quest.cursed())return tr('<b>Klątwa wiedźmy.</b> Pokonaj ją, żeby mikstury znów leczyły.');
 if(bossRound())return s.played.includes(0)?tr('Król już trafiony. Każdy pokonany strażnik osłabia kontrę o 2.'):tr('<b>Uderz króla raz na rundę.</b> Broń możesz zachować na straż albo poświęcić na silny cios.');
 if(s.left===1)return s.room===12?tr('Ostatni ruch. Po nim kupiec i walka o koronę.'):tr('Wybierz ostatnią kartę. Pozostała przejdzie dalej.');
 if(!s.weapon&&s.cards.some((c,i)=>c.type==='weapon'&&!s.played.includes(i)))return tr('<b>Weź broń.</b> Zmniejszy obrażenia. Najpierw uderz najsilniejszego wroga.');
 if(s.ceiling===1)return tr('<b>Broń zużyta.</b> Znajdź nowe ostrze lub napraw je u kupca.');
 if(s.cards.some((c,i)=>c.type==='monster'&&c.value===4&&!s.played.includes(i)))return tr('Pokonaj szkielet pięściami, by <b>zachować ruch.</b>');
 if(s.weapon&&s.ceiling===null)return tr('Zacznij od silniejszego. Potem broń zadziała tylko na słabszych.');
 return tr('Rozegraj trzy karty. Czwarta przejdzie do kolejnej komnaty.')
}
function questLabel(i){
 const s=state(),c=s.cards[i],p=quest.power(i);
 if(bossRound()&&i===0)return {line:tr('Korona <strong>')+s.kingHP+' / 42</strong>',act:s.played.includes(i)?tr('Trafiony'):tr('Uderz króla')};
 if(s.played.includes(i))return {line:c.type==='weapon'?tr('Broń zabrana'):c.type==='monster'?tr('Pokonany'):tr('Zużyta'),act:''};
 if(swapMode)return {line:tr('Wytrych · bez ruchu'),act:tr('Wymień')};
 if(c.type==='monster'){
   const traits={2:bossRound()?tr('straż'):c.carried?tr('pościg ×2'):tr('wróci z siłą 4'),3:owns(7)?tr('+2 monety'):tr('+1 moneta'),4:bossRound()?tr('straż'):tr('pięści gratis'),7:tr('½ blokady'),8:tr('blokuje leczenie'),11:tr('srebro leczy')};
   const t=traits[c.value]||(bossRound()?tr('straż'):quest.canArm(i)?tr('blokada ')+Math.min(p,quest.block(i)):tr('tylko pięści'));
   const after=quest.preview(quest.canArm(i)?'strike':'fist',i);
   if(!after)return {line:tr('Siła ')+p,act:''};
   const loss=after.last.loss;
   return {line:tr('Siła <strong>')+p+'</strong> · '+t,act:(after.hp===0?tr('Śmierć'):after.last.revived?tr('Amulet'):loss?tr('Walcz'):tr('Bez strat'))+(loss?' '+hearts(-loss):'')}
 }
 if(c.type==='weapon')return {line:tr('Blokuje <strong>')+p+(owns(6)?' + 2':'')+tr('</strong> obrażeń'),act:s.weapon?tr('Zmień broń'):tr('Weź broń')};
 const heal=quest.preview('use',i)?.last.heal;
 return {line:tr('Leczy do <strong>')+p+tr('</strong> pkt'),act:heal?tr('Wypij ')+hearts(heal,true):quest.allowed('store',i)?tr('Do pasa'):quest.cursed()?tr('Klątwa'):s.potionUsed?tr('Druga dawka'):tr('Pełne życie')}
}
function paintExpedition(){
 const s=state(),royal=bossRound(),active=s.status==='active';
 $('tracker').innerHTML=royal?tr('Kontra ')+hearts(-quest.counter()):tr('Komnata ')+s.room+' / 12';
 $('life').setAttribute('aria-label',tr('Zdrowie ')+s.hp+tr(' z 20'));
 $('hp').textContent=s.hp;
 $('slashes').innerHTML=Array.from({length:20},(_,i)=>'<i class="'+(i<s.hp?'on':'')+'"></i>').join('');
 $('gear').className='crest emblem'+(s.weapon?2:1);
 $('weapon').textContent=weaponTitle(s.weapon);
 $('detail').textContent=!s.weapon?(owns(3)?tr('Blokują 2 obrażenia'):tr('Brak ochrony')):s.ceiling===1?tr('Zużyta · wymień'):tr('Blokuje ')+s.weapon+(s.sharp?'+2':'')+' · '+(s.ceiling===null?tr('każdy wróg'):tr('wróg do ')+s.ceiling);
 $('weaponHelp').setAttribute('aria-label',$('weapon').textContent+'. '+$('detail').textContent+tr('. Jak działa broń?'));
 $('chapter').textContent=royal?tr('Runda ')+s.round+tr(' · Faza ')+(s.kingHP<=21?'II':'I'):tr('Wyprawa · Piętro ')+num(s.floor+1);
 $('goal').textContent=floors[s.floor];
 $('moves').textContent=!s.left?tr('Koniec tury'):s.left===1?tr('Ostatni ruch'):s.left+tr(' ruchy');
 $('candles').innerHTML=Array.from({length:3},(_,i)=>'<svg viewBox="0 0 14 32" class="'+(i>=s.left?'off':'')+'">'+$('candle').innerHTML+'</svg>').join('');
 $('advice').innerHTML=adviceQuest();
 const exit=$('escape'),flee=quest.allowed('flee');
 exit.innerHTML=swapMode?tr('Anuluj ')+emblem(7):flee?tr('Ucieknij ')+emblem(7):tr('Dziennik ')+emblem(5);
 exit.title=swapMode?tr('Anuluj wymianę'):flee?tr('Ucieknij z komnaty (F)'):tr('Sprawdź przebieg wyprawy');
 hud.innerHTML=tr('<span class="purse" title="Monety do wydania u kupca">')+crownCoin+' '+s.coins+'</span>'+
 s.relics.map(id=>actBtn('view-'+id,relicImage(id)+'<span>'+relicTag(id)+'</span>','qSlot','title="'+relicBook[id][0]+'" aria-label="'+relicBook[id][0]+'. '+relicTag(id)+'"')).join('');
 buttons.forEach((b,i)=>{
   const c=s.cards[i],used=s.played.includes(i),king=royal&&!i,id='q'+c.id;
   if(b.dataset.print!==id){
     b.innerHTML=etching(c,i)+tr('<span class="stay">Z poprzedniej</span><span class="title"></span><span class="result"></span><span class="cta"></span>');
     b.dataset.print=id
   }
   b.card=c;b.className='pick '+c.type+(king?' king'+(used?' hit':'')+(s.kingHP<=21?' wrath':''):used?' used':'')+(swapMode&&!king&&!used?' swap':'');
   b.querySelector('.stay').hidden=used||!c.carried;
   b.disabled=used||!active||swapMode&&king;
   if(active&&!swapMode&&s.room===1&&!get('questLearned')&&!s.tally&&c.type==='weapon')b.classList.add('taught');
   const title=b.querySelector('.title');
   title.textContent=king?tr('Czarny Król'):c.name;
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
     result.innerHTML=bossRound()&&j===0?tr('Cios w koronę'):tr('Siła <strong>')+quest.power(j)+tr('</strong> · z nową bronią');
     cta.innerHTML=(before===after?'':'<s>'+(before?'−'+before:'0')+'</s> → ')+show(after,tone);btn.classList.add('preview')
   }else if(btn.classList.contains('preview')){
     const {line,act}=questLabel(j);cta.innerHTML=act;result.innerHTML=line;btn.classList.remove('preview')
   }
 })
}

function counterNote(next){
 if(next?.status!=='retaliate')return '';
 const resulting=quest.afterCounter(next);
 if(resulting.status==='dead')return tr('<b class="danger">Kontra za ')+resulting.last.loss+tr(' zakończy wyprawę.</b>');
 return resulting.last.revived?tr('Kontra rozbije amulet. Zostanie 1/20 zdrowia.'):tr('Po kontrze zostanie ')+resulting.hp+tr('/20 zdrowia.')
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
     body=info(tr('Korona ma <b>')+s.kingHP+tr(' / 42</b> zdrowia. Możesz trafić króla raz na rundę. ')+(steel?tr('Silny cios niszczy broń.'):s.weapon?tr('Zużytego ostrza nie możesz poświęcić.'):tr('Nowa broń pozwoli uderzyć mocniej.')))+
      info(tr('Po trzech ruchach król odpowie. Przy 21 zdrowia kontra rośnie z 5 do 7. Każdy pokonany strażnik odejmuje 2.'))
   }else{
     const strength=quest.power(i),loss=(steel||fist).last.loss;
     body=math(strength,strength-loss,loss,tr('Siła wroga'),steel?tr('Broń'):owns(3)?tr('Ząb ogra'):tr('Blokada'),tr('Tracisz'));
     if(traitBook[c.value]&&!(bossRound()&&[4,2].includes(c.value)))body+=info('<b>'+traitBook[c.value][0]+'.</b> '+(c.carried&&c.value===2?tr('Szczur wrócił dwa razy silniejszy.'):traitBook[c.value][1]));
     if(bossRound())body+=info(tr('Śmierć strażnika osłabi kontrę z <b>')+quest.counter()+tr(' do ')+quest.counter(steel||fist)+'</b>.');
     if(steel)body+=info(strength===2?tr('Po tym ciosie broń będzie zużyta.'):tr('Po ciosie bronią trafisz nią tylko wrogów o sile <b>do ')+(strength-1)+'</b>.'+(bossRound()?tr(' Możesz też poświęcić ją na króla.'):''));
     else if(s.weapon)body+=info(s.ceiling===1?tr('Broń jest zużyta.'):tr('Broń działa na wrogów o sile do ')+s.ceiling+'.')
   }
   for(const [act,pv] of [['strike',steel],['fist',fist]]){
     if(!pv)continue;
     const v=pv.last,blade=act==='strike';
     const title=blade?(king?tr('Poświęć broń'):tr('Użyj broni')):tr('Walcz pięściami');
     const notes=king?pv.status==='won'?tr('Rozbijesz koronę!'):tr('Korona ')+pv.kingHP+tr('/42 · kontra ')+quest.counter(pv):pv.status==='dead'?tr('Ten cios zakończy wyprawę.'):
       (v.revived?tr('Amulet pęknie · '):'')+(v.free?tr('Zachowasz ruch · '):'')+(v.heal?tr('Leczenie +')+v.heal+' · ':'')+tr('Zostanie ')+pv.hp+tr('/20 zdrowia');
     const amount=king?span('−'+v.kingDamage+' '+svg('crown'),'inline gold'):hearts(-v.loss);
     const warning=counterNote(pv);
     actions+=button('q_'+act,emblem(blade?2:1)+span('<b>'+title+'</b><small>'+notes+(warning?'<br>'+warning:'')+'</small>')+amount,'choice'+(blade||!steel?' best':''));
     handlers['q_'+act]=()=>questCommand(act,i)
   }
   return panel(king?tr('Korona · faza ')+(s.kingHP<=21?'II':'I'):tr('Walka'),king?tr('Czarny Król'):c.name,body+actions,handlers,tr('Wróć do gry'),king?'crown':'')
 }
 const afterUse=quest.preview('use',i),counterInfo=counterNote(afterUse);
 if(c.type==='weapon'){
   if(!s.weapon&&!counterInfo)return questCommand('use',i);
   body=info(tr('Blokada <b>')+(s.weapon||0)+(s.sharp?' + 2':'')+' → '+c.value+(owns(6)?' + 2':'')+'</b>. '+(s.weapon?tr('Zastąpisz obecną broń i usuniesz ograniczenie siły wroga.'):tr('Broń będzie gotowa na kolejną rundę.')));
   const rows=s.cards.map((m,j)=>{
      if(s.played.includes(j)||m.type!=='monster')return '';
      const {before,after,tone,show}=expeditionComparison(i,j);
      return span(m.name)+show(before,'neutral')+span('→')+show(after,tone)
   }).join('');
   if(counterInfo)body+=info(counterInfo);
   else if(rows)body+=tr('<div class="table"><span class="label">Przeciwnik</span><span class="label">Teraz</span><span></span><span class="label">Po zmianie</span>')+rows+tr('</div><small>Pierwszy cios po zmianie broni.</small>');
   actions=button('take',s.weapon?tr('Zmień broń'):tr('Weź broń'));
   handlers.take=()=>questCommand('use',i);
   return panel(tr('Broń'),c.name,body+actions,handlers)
 }
 const heal=afterUse.last.heal,store=quest.allowed('store',i);
 if(heal&&!store&&!counterInfo)return questCommand('use',i);
 body=info(quest.cursed()?tr('Wiedźma blokuje leczenie.'):s.potionUsed?tr('Druga mikstura w tej komnacie już nie leczy.'):s.hp===20?tr('Masz pełne zdrowie.'):tr('Odzyskasz ')+heal+tr(' zdrowia. Zostanie ci ')+(s.hp+heal)+' / 20.');
 if(store){
   body+=info(tr('Schowanie mikstury zużyje ruch. Wypicie jej z pasa jest darmowe i nie zużywa dawki w komnacie.'));
   if(counterInfo)actions+=info(tr('Po schowaniu · ')+counterNote(quest.preview('store',i)));
   actions+=button('store',tr('Schowaj do pasa'));handlers.store=()=>questCommand('store',i)
 }
 if(counterInfo)actions+=info(tr('Po wypiciu · ')+counterInfo);
 actions+=button('take',heal?tr('Wypij +')+heal:tr('Zużyj bez leczenia'),store||!heal?'minor':'confirm');
 handlers.take=()=>questCommand('use',i);
 panel(tr('Mikstura'),c.name,body+actions,handlers)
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
     $('message').textContent=v.event+tr('. Zdrowie ')+s.hp+tr(' z 20.')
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
   case 'newclassic':return newClassicFromHome();
   case 'newexpedition':return newExpeditionFromHome();
   case 'setup':return setupPage();
   case 'origin':return originPage();
   case 'home':return journeyHome();
   case 'intro':case 'guide':return questGuide();
   case 'sound':switchSound();setupPage();return;
   case 'motion':changeMotion();setupPage();return;
   case 'history':return journalQuest();
   case 'menu':return questMenu();
   case 'restart':return enterExpedition(true);
   case 'view':return viewRelic(i);
   case 'buy':if(i===1&&state().weapon>=8){
     return panel(tr('Kupiec kości'),tr('Wymienić broń?'),info(tr('Za 3 monety oddasz broń o mocy ')+state().weapon+tr(' i weźmiesz świeże Ostrze cienia o mocy 8.'))+button('buyBlade',tr('Kup ostrze')),{buyBlade:()=>questCommand(a,i,node)},tr('Zostaw broń'),'blade')
   }
 }
 questCommand(a,i,node)
}
journey.addEventListener('click',questClick);hud.addEventListener('click',questClick);
journeyHome();

