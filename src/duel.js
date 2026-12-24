// Short, frame-by-frame combat interlude. Distances on the stage are in
// units of one standing figure. Only the two HUD coordinates use CSS pixels.
async function playDuel(button, card, effect, hero, enemies, bare, attack, hurt) {
  const armed = !!effect.armed, fatal = !!effect.fatal, rogue = armed ? hero : bare;
  const king=card.value===13 && effect.king===true, fallen=king && effect.kingHP===0;
  const hurtPlayer = !king && (fatal || effect.delta<0);
  const HIT = 440, COUNTER = 696, END = fallen ? 1320 : hurtPlayer ? 1260 : 1100;
  let struck = false, returned = false;
  function contact() {
    if (struck) return;
    struck = true;
    effect.onHit?.();
  }
  if (!effect.motion || document.hidden || !rogue?.naturalWidth || !enemies?.naturalWidth) return contact();
  const film = document.createElement('canvas'), c = film.getContext('2d');
  if (!c) return contact();
  film.setAttribute('aria-hidden','true');
  film.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:500;display:block;margin:0';
  const {min,max,sin,cos,PI} = Math, TAU = 2*PI;
  const ink='#050404', bone='#fff0c8', brass='#ffb951', red='#f64021';
  const sat = x => max(0,min(1,x));
  const ease = x => x*x*(3-2*x);
  const mix = (a,b,t) => a+(b-a)*t;
  // Repeatable texture and trajectories. The visual effects don't consume
  // any random numbers used to shuffle the deck.
  let seed = 95933+card.value;
  function roll() { seed = (1664525*seed+1013904223)>>>0; return seed/4294967296; }
  let w,h,unit,mid,floor,heartX,heartY,dirty=true;
  const markDirty = () => { dirty=true; };
  function measure() {
    dirty=false;
    w=innerWidth; h=innerHeight;
    unit=min(w*.372,h*.312,490);
    mid=h*.505; floor=mid+unit*.41;
    if(king){unit=min(w*.305,h*.258,430);floor=mid+unit*.54;}
    const hp=document.querySelector('#life .crest')?.getBoundingClientRect();
    heartX=hp?min(w-38,max(38,hp.left+hp.width*.5)):w*.15;
    heartY=hp?min(h-22,max(22,hp.top+hp.height*.5)):h*.16;
    const dpr=min(devicePixelRatio||1,2,Math.sqrt(2470000/max(1,w*h)));
    film.width=Math.ceil(w*dpr); film.height=Math.ceil(h*dpr);
    film.style.width=w+'px'; film.style.height=h+'px';
    c.setTransform(dpr,0,0,dpr,0,0);
    c.imageSmoothingEnabled=true;
  }

  // Atlas calibration. Source rectangles and the foot pivot are independent
  // so folds in a cloak or long weapon sweeps cannot displace the character.
  // [foot x, ground y, pixels per standing figure] in original sheet coordinates.
  // Pin heights must remain constant when the hero crouches or leaps.
  const steelPins=[[216,404,342],[647,403,342],[1076,403,342],[1536,401,342],
    [177,839,342],[616,835,342],[1074,840,342],[1551,841,342]];
  const fistPins=[[219,404,342],[644,403,342],[1082,403,342],[1521,394,342],
    [177,838,342],[610,834,342],[1074,840,342],[1552,841,342]];
  const enemyPins=[[176,301,325],[477,301,286],[789,301,268],[1107,302,279],
    [164,613,270],[475,612,282],[796,612,270],[1105,613,261],
    [164,925,251],[466,926,279],[783,921,285],[1106,926,269],
    [167,1230,261],[457,1096,236],[745,1181,316],[1093,1090,308]];
  const attackPins=[[166,299],[474,299],[788,299],[1106,300],[159,604],[483,604],
    [799,606],[1103,605],[166,921],[466,923],[784,921],[1105,924],[167,1230]];
  const recoilPins=[[135,295],[435,296],[757,297],[1057,297],[135,609],[426,610],
    [746,609],[1083,610],[149,920],[451,923],[775,920],[1061,923],[123,1228]];
  function cell(img,id,rows,pins,base) {
    const cw=base/4, ch=cw;
    const px=img.naturalWidth/base, py=img.naturalHeight/(rows*ch);
    const edgeX=pins===enemyPins?[3,313,620,938,1251]:
      pins===attackPins?[0,id===4?297:id===5?300:313,id<4?615:626,id<4?941:939,1253]:[0,cw,cw*2,cw*3,base];
    const left=edgeX[id%4]+1, right=edgeX[id%4+1]-1;
    const top=Math.floor(id/4)*ch+1,bottom=top+ch-2;
    const [ax,ay,scale=enemyPins[id][2]]=pins[id];
    return {img,sx:left*px,sy:top*py,sw:(right-left)*px,sh:(bottom-top)*py,
      x:(left-ax)/scale,y:(top-ay)/scale,w:(right-left)/scale,h:(bottom-top)/scale};
  }
  const poses=Array.from({length:8},(_,i)=>cell(rogue,i,2,armed?steelPins:fistPins,1774));
  const foeIndex=card.value-2;
  const foe=cell(enemies,foeIndex,4,enemyPins,1254);
  const riposte=attack?.naturalWidth ? cell(attack,foeIndex,4,attackPins,1254) : foe;
  const wounded=hurt?.naturalWidth ? cell(hurt,foeIndex,4,recoilPins,1254) : foe;
  const bursts=[13,14,15].map(i=>cell(enemies,i,4,enemyPins,1254));
  function print(s,x,y,size=1,angle=0,alpha=1) {
    c.save(); c.globalCompositeOperation='screen'; c.globalAlpha=alpha;
    c.translate(x,y); c.rotate(angle); c.scale(size,size);
    c.drawImage(s.img,s.sx,s.sy,s.sw,s.sh,s.x,s.y,s.w,s.h);
    c.restore();
  }
  function brush(x,y,dx,dy,thickness,color,opacity) {
    const f=thickness/(Math.sqrt(dx*dx+dy*dy)||1);
    const mx=x+dx*.32,my=y+dy*.32;
    c.globalAlpha=sat(opacity); c.fillStyle=color;
    c.beginPath(); c.moveTo(x,y); c.lineTo(mx+dy*f,my-dx*f);
    c.lineTo(x+dx,y+dy); c.lineTo(mx-dy*f*.52,my+dx*f*.52); c.fill();
  }
  const paper=Array.from({length:110},()=>[roll(),roll(),roll()]);
  const flecks=Array.from({length:44},()=>[roll(),roll(),roll()]);
  function backdrop(ms) {
    const a=ease(sat(ms/112))*ease(sat((END-ms)/166));
    c.fillStyle=fatal && ms>COUNTER?'#210502':'#070504'; c.globalAlpha=a*.78;
    c.fillRect(0,0,w,h);
    const half=king?min(h*.317,unit*1.42):min(h*.246,unit*1.1), tear=min(13,unit*.053);
    c.fillStyle=ink; c.globalAlpha=1;
    c.beginPath();
    for (const sign of [-1,1]) {
      for (let j=0;j<paper.length;j++) {
        const i=sign<0?j:paper.length-1-j, [p,q]=paper[i], u=i/(paper.length-1);
        const edge=mid+sign*(half+(p-.42)*tear+q*4)*ease(sat(a*1.2-.2*u));
        c.lineTo(w*u,edge);
      }
    }
    c.closePath(); c.fill();
    for (const [x,y,r] of paper) {
      const direction=r>.5?1:-1;
      brush(x*w,mid+direction*(half+(y-.45)*tear*2.7)*a,
        (r-.52)*unit,-direction*tear*.25,1.3+r*2,ink,a);
      if(r<.26) brush(x*w,mid+(y>.5?1:-1)*(half-tear)*a,
        unit*r,0,.7,brass,a*.46);
    }
    // Narrow horizontal reflections pick up the first and last footfalls.
    const dash=ease(sat((ms-312)/128));
    for (const [x,y,r] of flecks) {
      brush(w*.5+unit*((x-.5)*2.65-.15*dash),floor+unit*(y-.13)*.11,
        unit*(.045+r*.39),unit*.003,unit*(.002+.004*r),x<.5?red:brass,
        a*(1-y)*.77);
    }
    c.globalAlpha=1;
  }

  // Adjacent shards share their corners right up to impact. Velocity and
  // gravity are evaluated from the clock, not the number of frames drawn.
  const cols=innerWidth<550?4:5, rows=6;
  const mesh=Array.from({length:rows+1},(_,j)=>Array.from({length:cols+1},(_,i)=>[
    (i+(i&&i<cols?(roll()-.5)*.8:0))/cols,
    (j+(j&&j<rows?(roll()-.5)*.65:0))/rows
  ]));
  const pieces=[];
  for(let j=0;j<rows;j++) for(let i=0;i<cols;i++) {
    const pts=[mesh[j][i],mesh[j][i+1],mesh[j+1][i+1],mesh[j+1][i]];
    const xs=pts.map(p=>p[0]), ys=pts.map(p=>p[1]), l=min(...xs), r=max(...xs), top=min(...ys), b=max(...ys);
    const path=new Path2D();
    for(const [x,y] of pts) path.lineTo(x,y);
    path.closePath();
    pieces.push({path,l,top,dw:r-l,dh:b-top,cx:(l+r)*.5,cy:(top+b)*.5,
      delay:.026*(5-i)+.065*roll(),vx:.22+roll()*.78,vy:-.29-roll()*.77,
      spin:(roll()-.5)*4});
  }
  function scatter(sprite,x,y,size,p,side) {
    if(p>=1) return;
    c.save();
    c.globalCompositeOperation='screen';
    c.translate(x+side*p*.18,y-.12*sin(PI*p));c.scale(size,size);
    c.translate(sprite.x,sprite.y);
    c.scale(sprite.w,sprite.h);
    for(const part of pieces) {
      const {path,l,top,dw,dh,cx,cy,delay,vx,vy,spin}=part;
      const a=sat((p-delay)/(1-delay)), scale=1-a*a*.93;
      if(a>.78) continue;
      c.save();
      c.translate(cx+side*vx*a,cy+vy*a+1.5*a*a);
      c.rotate(spin*a); c.scale(scale,scale); c.translate(-cx,-cy);
      c.clip(path); c.globalAlpha=1-ease(sat(a*1.28));
      c.drawImage(sprite.img,sprite.sx+l*sprite.sw,sprite.sy+top*sprite.sh,
        dw*sprite.sw,dh*sprite.sh,l,top,dw,dh);
      c.restore();
    }
    c.restore();
  }
  // Scything crescent; its point gets to the enemy at the contact frame.
  function sweep(ms) {
    const head=ease(sat((ms-317)/151)),tail=ease(sat((ms-425)/86));
    if(head<=tail) return;
    c.save(); c.translate(-.27,-.18); c.rotate(.08);
    for(let i=0;i<4;i++) {
      const r=[.77,.744,.712,.692][i], d=[.002,.021,.015,.006][i];
      c.fillStyle=[bone,red,brass,bone][i];
      c.globalAlpha=1-sat((ms-432)/60);
      c.beginPath();
      for(let j=0;j<=32;j++) {
        const k=j/32, p=mix(tail,head,k), q=-2.06+2.13*p;
        const radius=r+d*sin(PI*k)*(1+.17*sin(62*p));
        c.lineTo(cos(q)*radius,sin(q)*radius*1.08);
      }
      for(let j=32;j>=0;j--) {
        const k=j/32, p=mix(tail,head,k), q=-2.06+2.13*p;
        const radius=r-d*sin(PI*k)*1.76;
        c.lineTo(cos(q)*radius,sin(q)*radius*1.08);
      }
      c.closePath();c.fill();
    }
    c.restore();
  }
  const shards=Array.from({length:46},(_,i)=>({
    angle:i*2.399+roll()*.12,radius:.28+roll()*1.12,weight:.003+roll()*.014,
    life:172+roll()*311,tint:i%7===0?red:i%2?brass:bone
  }));
  function sparks(ms,counter=false) {
    if (ms<0 || ms>500) return;
    c.save();
    c.translate(counter ? -.36 : armed ? .31 : .37,-.52);
    if(counter)c.scale(-.89,.83);
    if(ms<205) {
      const p=ms/205;
      const s=bursts[Math.min(2,Math.floor(ms/63))];
      const k=(armed ? .62 : .5)+p*.47;
      print(s,0,0,k,0,1-p**3);
    }
    for(const {angle,radius,weight,life,tint} of shards) {
      const k=ms/life;
      if(k>=1) continue;
      const dist=(.08+k*(1-.45*k))*radius;
      const vx=cos(angle),vy=sin(angle);
      const tail=(.05+.3*(1-k))*(armed?1:.64);
      brush(vx*dist,vy*dist*.73+.44*k*k,vx*tail,(vy+k)*tail,weight*(1-k),
        counter && tint===brass ? red : tint,1-k*k);
    }
    c.restore();
  }
  // The foe lunges from the right, separate from the rogue's gold crescent.
  function claw(ms) {
    const p=sat((ms+65)/140);
    if(!p||p===1)return;
    c.save();
    c.globalAlpha=sin(p*PI);
    c.translate(-.38*p,-.57);
    c.rotate(-.43);
    for(let i=0;i<3;i++){
      const y=(i-1)*.059;
      c.beginPath();c.moveTo(.48,y-.04);
      c.quadraticCurveTo(.12,y-.04,-.41,y+.14);
      c.quadraticCurveTo(-.11,y,.48,y-.04);
      c.fillStyle=i===1 ? bone : red;c.fill();
    }
    c.restore();
  }
  // The royal halo is printed behind the king. Its last rays escape from the
  // crown at the same instant the separate pieces start to fly.
  function eclipse(ms,x,opacity) {
    const release=fallen?sat((ms-HIT-242)/409):0;
    if(release>=1)return;
    c.save(); c.translate(x,-.95);
    const radius=.49+.026*sin(ms*.013)+release*.88;
    c.globalAlpha=opacity*(1-release)*.74;
    c.fillStyle='#781a0a';c.beginPath();c.arc(0,0,radius,0,TAU);c.fill();
    c.fillStyle=ink;c.beginPath();c.arc(-.05,.05,radius*.92,0,TAU);c.fill();
    for(let i=0;i<36;i++){
      const a=i*TAU/36+ms*.00029;
      const length=(i%3===0 ? .34 : .105)+paper[i][0]*.15;
      brush(cos(a)*radius,sin(a)*radius,cos(a)*length,sin(a)*length,
        i%3===0 ? .011 : .005,i%3===0?brass:red,opacity*(1-release)*.68);
    }
    c.restore();
  }
  function brokenCrown(ms) {
    if(ms<HIT+67)return;
    const take=ease(sat((ms-HIT-67)/208)),fall=sat((ms-HIT-275)/508);
    if(fall===1)return;
    const scale=.41+take*1.04;
    c.save();
    c.translate(mix(.95,.05,take),mix(-1.22,-.86,take)-.12*sin(PI*take));
    c.scale(scale,scale);
    for(let j=-2;j<=2;j++){
      const f=Math.abs(j),side=j||.26;
      const x=j*.18+side*.44*fall;
      const y=fall*(1.73*fall-1.42+f*.42)+.026*f;
      c.save();c.translate(x,y);c.rotate(j*(.12+fall*1.57));
      c.globalAlpha=(1-fall*fall)*sat(take*6);
      const tip=f===1?-.118:f===2?-.265:-.355;
      c.fillStyle='#d27b29';c.strokeStyle=ink;c.lineWidth=.014;
      c.beginPath();c.moveTo(-.103,.204);c.lineTo(-.095,-.024);
      c.lineTo(-.061,tip*.22);c.lineTo(0,tip);c.lineTo(.103,-.012);
      c.lineTo(.069,.084);c.lineTo(.104,.105);c.lineTo(.092,.20);c.closePath();c.fill();c.stroke();
      c.fillStyle=bone;c.beginPath();c.moveTo(-.09,-.01);c.lineTo(0,tip+.018);
      c.lineTo(-.018,.047);c.closePath();c.fill();
      c.fillStyle=brass;c.fillRect(-.089,.069,.178,.118);
      c.fillStyle=ink;c.fillRect(-.086,.092,.172,.016);
      c.fillRect(-.086,.161,.172,.011);
      c.rotate(PI*.25);c.fillStyle=j===0?red:ink;c.fillRect(-.033,-.033,.066,.066);
      c.restore();
    }
    if(fall>0)for(let i=0;i<40;i++){
      const a=i*2.4,f=paper[i][1],r=.12+fall*(.72+f);
      const dx=cos(a),dy=sin(a);
      brush(dx*r,dy*r+.63*fall*fall,dx*(.18+f*.29),dy*(.18+f*.29),
        .004+.014*f,i%3?brass:bone,(1-fall)**2);
    }
    c.restore();
  }
  function royalOutcome(ms) {
    const age=ms-HIT;
    if(age<28)return;
    const open=sat((age-28)/130);
    const win=fallen&&age>=322;
    const x=w*.5+(win?0:.676*unit);
    const y=mid-unit*(win ? .06 : .89+open*.19);
    const size=win?min(84,w*.125,h*.148):min(76,max(31,unit*.32));
    const alpha=win?sat((age-322)/94):open*(fallen?1-sat((age-146)/122):1);
    c.save();c.translate(x,y);
    c.globalAlpha=alpha*sat((END-ms)/140);
    const text=win?tr('Zwycięstwo'):'−'+Math.abs(effect.kingDamage||0);
    c.font=win?'700 '+size+'px "Grenze Gotisch",serif':'600 '+size+'px "Barlow Semi Condensed",sans-serif';
    c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
    c.strokeStyle=ink;c.lineWidth=size*.14;c.fillStyle=win?bone:brass;
    c.strokeText(text,0,0);c.fillText(text,0,0);
    if(win){
      const len=c.measureText(text).width*.58;
      for(const dir of [-1,1])brush(0,size*.69,dir*len,0,size*.027,brass,c.globalAlpha);
    }
    c.restore();
  }
  function figures(ms) {
    const elapsed=ms-HIT, retaliation=ms-COUNTER;
    const finish=hurtPlayer?retaliation-74:elapsed-110;
    const leap=ease(sat((ms-300)/140)), settle=ease(sat(finish/224));
    const reveal=ease(sat((ms-29)/121)), fade=ease(sat((END-ms)/182));
    if(reveal<=0 || fade<=0)return;
    c.save();
    c.translate(w*.5,floor);c.scale(unit,unit);
    const jolt=hurtPlayer&&retaliation>=0?retaliation:elapsed;
    if(jolt>=0 && jolt<185) {
      const kick=(fatal&&retaliation>=0 ? .066 : .043)*(1-jolt/185)**2;
      c.translate(kick*cos(jolt*.149),kick*sin(jolt*.201));
    }
    const rush=hurtPlayer ? ease(sat((retaliation+116)/116)) : 0;
    const zoom=1+leap*.054+rush*.032-settle*.054;
    c.scale(zoom,zoom);
    c.translate(.065*(1-leap)+.069*rush-.055*settle,0);
    const recover=ease(sat((elapsed-95)/115));
    const blowback=hurtPlayer ? ease(sat(retaliation/95)) : 0;
    const frame=ms<138 ? 0 : ms<228 ? 1 : ms<312 ? 2 : ms<HIT ? 3 :
      elapsed<101 ? 4 : hurtPlayer&&retaliation>=0&&finish<36 ? 1 :
      elapsed<214 ? 5 : finish<166 ? 6 : 7;
    const hx=-.69-.057*sin(PI*sat((ms-132)/176))+(armed ? .38 : .4)*leap-
      .107*recover-.18*blowback+.056*settle;
    const hy=-.12*sin(PI*sat((ms-293)/147))-.07*sin(PI*blowback);
    const ex=king ? .621-.082*leap+.16*ease(sat(elapsed/115))-.061*settle :
      .578-.084*leap+.157*ease(sat(elapsed/90))-.46*rush+.235*settle;
    const ey=-.064*sin(PI*sat(elapsed/133))-.041*sin(PI*rush);
    const foeFrame=elapsed<0 ? foe :
      !hurtPlayer||retaliation< -123 ? wounded : retaliation< -87 ? foe :
      fatal&&finish>127 ? foe : riposte;
    const breaking=finish>=0;
    if(king) {
      eclipse(ms,ex,reveal*fade);
      if(fallen&&breaking) scatter(wounded,ex,ey,1.27,finish/520,1);
      else print(elapsed<0||(!fallen&&elapsed>=262)?foe:wounded,ex,ey,1.27,0,reveal*fade);
    }else if(breaking&&!fatal) scatter(foeFrame,ex,ey,1,finish/455,1);
    else print(foeFrame,ex,ey,1,0,reveal*fade);
    if(breaking&&fatal&&!king) scatter(poses[1],hx,0,1,finish/440,-1);
    else print(poses[frame],hx,hy,1,0,reveal*fade*(fallen?1-ease(sat((elapsed-254)/193)):1));
    if(armed) sweep(ms);
    sparks(elapsed);
    if(hurtPlayer){
      claw(retaliation);
      sparks(retaliation,true);
    }
    if(fallen)brokenCrown(ms);
    c.restore();
  }
  function outcome(ms) {
    if(king)return royalOutcome(ms);
    const age=ms-(hurtPlayer?COUNTER+34:HIT+98);
    if(age<0)return;
    const loss=Math.abs(effect.delta), fly=loss?ease(sat((ms-913)/282)):0;
    const open=sat(age/103);
    const x=mix(.5*w+(hurtPlayer?-.35:.29)*unit,heartX,fly);
    const y=mix(mid-.24*unit-.25*unit*open,heartY,fly)-sin(fly*PI)*unit*.24;
    const z=max(.57,min(1.48,unit/245))*(1+.23*sin(open*PI))*(1-.48*fly);
    c.save(); c.translate(x,y); c.scale(z,z);
    c.globalAlpha=open*sat((END-ms)/94);
    c.fillStyle=loss?'#ff6847':bone; c.strokeStyle=ink;
    c.font=loss?'600 62px "Barlow Semi Condensed",sans-serif':'700 48px "Grenze Gotisch",serif';
    c.textAlign='center'; c.textBaseline='middle';
    const text=loss?'−'+loss:tr('Bez obrażeń');
    c.lineJoin='round'; c.lineWidth=7;
    c.strokeText(text,loss?-23:0,0); c.fillText(text,loss?-23:0,0);
    if(loss) {
      c.translate(c.measureText(text).width*.5+4,0);
      c.beginPath();c.moveTo(0,18);c.lineTo(-17,0);c.lineTo(-17,-11);
      c.lineTo(-9,-16);c.lineTo(0,-10);c.lineTo(9,-16);c.lineTo(18,-12);
      c.lineTo(17,0);c.closePath();c.stroke();c.fill();
    }
    c.restore();
  }
  let raf,watchdog;
  try {
    measure();
    document.body.appendChild(film);
    window.addEventListener('resize',markDirty);
    window.addEventListener('scroll',markDirty,true);
    const start=performance.now();
    await new Promise(resolve=>{
      watchdog=setTimeout(resolve,fallen?1395:1350);
      function frame(now) {
        const ms=max(0,now-start);
        if(ms>=END || document.hidden || !button.isConnected) {resolve();return;}
        if(dirty)measure();
        c.clearRect(0,0,w,h);
        if(ms>=HIT) contact();
        if(hurtPlayer&&ms>=COUNTER&&!returned){
          returned=true; effect.onCounter?.();
        }
        backdrop(ms); figures(ms); outcome(ms);
        raf=requestAnimationFrame(frame);
      }
      raf=requestAnimationFrame(frame);
    });
  } finally {
    cancelAnimationFrame(raf); clearTimeout(watchdog);
    window.removeEventListener('resize',markDirty);
    window.removeEventListener('scroll',markDirty,true);
    film.remove();
    contact();
  }
}
