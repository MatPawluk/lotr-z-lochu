// Both effects use viewport coordinates. Put the film in the active dialog
// when needed so the native modal backdrop doesn't hide the engraving.
async function regaliaFilm(target,loss,motion) {
  if(!motion || !target?.isConnected || document.hidden)return;
  const taking=loss===null, blocked=loss===0, duration=taking?485:645;
  const source=taking?target:target.querySelector('.picture')||target;
  const life=document.querySelector('#life .crest')||document.querySelector('#life');
  if(!taking&&!life)return;
  const host=target.closest('dialog[open]')||document.body;
  const film=document.createElement('canvas'), c=film.getContext('2d');
  if(!c)return;
  film.setAttribute('aria-hidden','true');
  film.style.cssText='position:fixed;inset:auto;top:0;left:0;display:block;margin:0;padding:0;max-width:none;max-height:none;pointer-events:none;z-index:9999';
  const {PI,sin,cos,min,max,hypot}=Math;
  const ink='#0b0604', red='#fe4823', gold='#ffb951', bone='#fff0c8';
  const sat=x=>max(0,min(1,x)), mix=(a,b,t)=>a+(b-a)*t;
  const ease=x=>x*x*(3-2*x);
  let w,h,x,y,tx,ty,unit,dirty=true,raf,watchdog,pulse;
  function invalidate(){dirty=true;}
  function measure(){
    dirty=false;
    w=innerWidth;h=innerHeight;
    const dpr=min(devicePixelRatio||1,2,Math.sqrt(2048000/max(1,w*h)));
    film.width=Math.ceil(w*dpr);film.height=Math.ceil(h*dpr);
    film.style.width=w+'px';film.style.height=h+'px';
    film.style.transform='none';
    const origin=film.getBoundingClientRect();
    film.style.transform='translate('+(-origin.left)+'px,'+(-origin.top)+'px)';
    c.setTransform(dpr,0,0,dpr,0,0);
    const box=source.getBoundingClientRect(),to=life?.getBoundingClientRect()||box;
    x=box.left+box.width*.5;y=box.top+box.height*(taking ? .5 : .41);
    tx=to.left+to.width*.5;ty=to.top+to.height*.5;
    unit=taking?min(125,max(31,min(box.width,box.height)*.64)):min(76,max(34,to.height));
  }
  // Jagged, tapered marks, with stable trajectories across frame rates.
  function mark(x,y,dx,dy,size,color,opacity) {
    const f=size/(hypot(dx,dy)||1);
    c.globalAlpha=sat(opacity);c.fillStyle=color;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+.31*dx+dy*f,y+.31*dy-dx*f);
    c.lineTo(x+dx,y+dy);c.lineTo(x+.22*dx-.42*dy*f,y+.22*dy+.42*dx*f);
    c.closePath();c.fill();
  }
  function burst(cx,cy,p,color,radius) {
    if(p<0||p>=1)return;
    c.save();c.translate(cx,cy);c.scale(radius,radius);
    for(let i=0;i<42;i++){
      const a=i*2.39996+.19*p,dx=cos(a),dy=sin(a),v=.55+.44*sin(79*i);
      const r=.27+(1+v*1.8)*p;
      const len=(i%3===0 ? 1.4 : .39)*v*(1-p);
      mark(dx*r,dy*r+.88*p*p,dx*len,dy*len,(.022+v*.035)*(1-p),
        i%4?color:bone,1-p*p);
    }
    c.restore();
  }
  function relic(p) {
    const rise=sat(p/.23), glow=sin(PI*p)**.68;
    c.save();c.translate(x,y);c.scale(unit,unit);
    for(let i=0;i<48;i++){
      const a=i*PI/24+.16*ease(p), dx=cos(a),dy=sin(a);
      const r=.69+.13*sin(i*31)+.75*p*p, len=(i%6===0?2.36:i%2?1.18:.57)*ease(rise)*(1-p);
      mark(dx*r,dy*r,dx*len,dy*len,.055,i%2?gold:bone,glow);
      if(i%3===0)mark(dx*r-.048*dy,dy*r+.048*dx,dx*len*.8,dy*len*.8,.014,gold,glow);
    }
    const flash=sat(1-Math.abs(p-.23)*3.1);
    c.rotate(-.16);
    for(let i=0;i<4;i++){
      c.rotate(PI*.5);
      mark(0,0,(i%2?1.43:2.33)*rise,0,.115*flash,bone,flash);
    }
    c.restore();
    burst(x,y,(p-.18)/.82,gold,unit);
  }
  function strike(p) {
    const hit=(p-.52)/.48;
    const shade=.32*min(sat(p*6),sat((1-p)*3));
    c.globalAlpha=shade;c.fillStyle=hit>=0&&!blocked?'#730e04':ink;c.fillRect(0,0,w,h);
    burst(x,y,p/.49,red,unit*.85);
    const head=ease(sat((p-.11)/.41)), tail=ease(sat((p-.29)/.42));
    let impactX=tx,impactY=ty;
    if(head>tail) {
      // The leading edge lands on the crest, even if the player scrolls.
      const dx=tx-x,dy=ty-y, len=hypot(dx,dy)||1;
      const nx=-dy/len,ny=dx/len;
      const bend=min(len*.27,unit*2.5)*(nx*(w*.5-x)>=0?1:-1);
      for(let j=0;j<4;j++) {
        c.fillStyle=[ink,'#8e1208',red,bone][j];c.globalAlpha=.96;
        c.beginPath();
        for(const sign of [-1,1])for(let i=0;i<=26;i++) {
          const f=sign===1?i/26:1-i/26, z=mix(tail,head,f);
          const wide=unit*sin(PI*f)*[.29,.21,.15,.043][j]*(1+.113*sin(z*59));
          const offset=sin(z*PI)*bend+sign*wide;
          c.lineTo(x+dx*z+nx*offset,y+dy*z+ny*offset);
        }
        c.fill();
      }
      const tip=sin(head*PI)*bend;
      const a=x+dx*head+nx*tip,b=y+dy*head+ny*tip;
      impactX=a;impactY=b;
      mark(a-unit*.7,b+unit*.29,unit*1.4,-unit*.58,unit*.078,bone,1-tail);
      mark(a-unit*.25,b-unit*.58,unit*.5,unit*1.16,unit*.074,gold,1-tail);
    }
    if(hit<-.1&&(blocked||p<.1))return;
    const tint=blocked?gold:'#ff6545';
    burst(tx,ty,hit,tint,unit*.98);
    const alpha=(blocked?sat((hit+.1)*6):sat((p-.1)*8))*sat((1-hit)*4);
    const size=unit*(1+.19*sin(PI*sat(hit*3)));
    c.save();
    c.translate(max(size,min(w-size,impactX)),max(size*.88,min(h-size*.88,impactY)));
    c.globalAlpha=alpha;c.lineJoin='round';
    if(blocked) {
      c.save();c.scale(size,size);
      c.lineWidth=.085;c.strokeStyle=gold;c.fillStyle=ink;
      c.beginPath();c.moveTo(0,-.8);c.lineTo(.64,-.59);
      c.quadraticCurveTo(.59,.51,0,.82);c.quadraticCurveTo(-.59,.51,-.64,-.59);
      c.closePath();c.fill();c.stroke();
      c.fillStyle=gold;c.beginPath();c.moveTo(0,-.64);c.lineTo(.49,-.48);
      c.quadraticCurveTo(.41,.37,0,.62);c.fill();c.restore();
    }
    const text=blocked?tr('Blok'):'−'+loss;
    const fy=blocked?size*.22:size*.16*(1-sat(hit*2));
    c.font=blocked?'700 '+size*.8+'px "Grenze Gotisch",serif':'600 '+size*1.04+'px "Barlow Semi Condensed",sans-serif';
    c.textAlign='center';c.textBaseline='middle';c.strokeStyle=ink;
    c.lineWidth=size*.14;c.fillStyle=blocked?bone:tint;
    c.strokeText(text,0,fy);c.fillText(text,0,fy);c.restore();
  }
  try {
    host.appendChild(film);
    window.addEventListener('resize',invalidate);
    window.addEventListener('scroll',invalidate,true);
    const element=taking?source:life;
    pulse=element.animate?.([
      {scale:'1',filter:'brightness(1)'},
      {scale:taking?'1.24':'1.14',filter:'brightness(1.65)',offset:.28},
      {scale:'1',filter:'brightness(1)'}
    ],{duration:taking?472:268,delay:taking?0:329,easing:'ease-out'});
    const start=performance.now();
    await new Promise(resolve=>{
      watchdog=setTimeout(resolve,duration);
      function frame(now) {
        const p=sat((now-start)/duration);
        if(p>=1||!target.isConnected||document.hidden){resolve();return;}
        if(dirty)measure();
        c.globalAlpha=1;c.clearRect(0,0,w,h);
        if(taking)relic(p);else strike(p);
        raf=requestAnimationFrame(frame);
      }
      raf=requestAnimationFrame(frame);
    });
  } finally {
    clearTimeout(watchdog);cancelAnimationFrame(raf);
    window.removeEventListener('resize',invalidate);
    window.removeEventListener('scroll',invalidate,true);
    pulse?.cancel();film.remove();
  }
}
async function royalStrike(target,loss,motion) {
  return regaliaFilm(target,Math.abs(Number(loss)||0),motion);
}
async function claimRelic(target,motion) {
  return regaliaFilm(target,null,motion);
}

// One-shots share the table's AudioContext. Every voice has a scheduled stop.
function expeditionSound(key) {
  try {
    if(!window.gameAudio||window.gameAudio.state==='closed')window.gameSound?.('unlock');
    const ctx=window.gameAudio;
    if(!ctx)return;
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
    const now=ctx.currentTime+.006;
    function note(at,from,to,duration,volume,wave='sine',attack=.005) {
      const start=now+at,end=start+duration;
      const envelope=ctx.createGain(),air=wave==='air';
      const src=air?ctx.createBufferSource():ctx.createOscillator();
      const voice=air?ctx.createBiquadFilter():src;
      if(air) {
        src.buffer=ctx.createBuffer(1,Math.ceil(duration*ctx.sampleRate),ctx.sampleRate);
        const samples=src.buffer.getChannelData(0);
        let seed=127;
        for(let i=0;i<samples.length;i++){
          seed=(1664525*seed+1013904223)>>>0;
          samples[i]=seed/2147483648-1;
        }
        voice.type='bandpass';voice.Q.value=.94;src.connect(voice);
      }else voice.type=wave;
      voice.frequency.setValueAtTime(from,start);
      voice.frequency.exponentialRampToValueAtTime(to,end);
      envelope.gain.setValueAtTime(0,start);
      envelope.gain.linearRampToValueAtTime(volume,start+attack);
      envelope.gain.exponentialRampToValueAtTime(.0001,end);
      voice.connect(envelope).connect(ctx.destination);src.start(start);src.stop(end+.004);
    }
    function bell(at,f,duration,vol) {
      note(at,f*1.006,f,duration,vol);
      note(at,f*2.71,f*2.7,duration*.41,vol*.31);
      note(at,f*4.18,f*4.16,duration*.2,vol*.14);
    }
    function drum(at,pitch) {
      note(at,pitch*3,pitch,.31,.095,'triangle');
      note(at,950,138,.19,.093,'air');
    }
    switch(key) {
      case 'coin':
        bell(0,1280,.18,.029);bell(.044,1713,.29,.033);break;
      case 'treasure':
        drum(0,96);note(.034,400,3200,.31,.068,'air',.08);
        [587,880,1175].forEach((f,i)=>bell(.09+i*.084,f,.61,.035));break;
      case 'claim':
        note(0,400,2590,.24,.046,'air',.085);
        bell(.061,740,.54,.052);bell(.12,1108,.42,.028);break;
      case 'gate':
        note(0,156,62,.42,.043,'triangle',.064);
        note(0,1500,290,.48,.108,'air',.08);
        drum(.092,67);drum(.339,52);bell(.344,179,.32,.021);break;
      case 'king':
        drum(0,49);
        [73.42,110,146.83,155.56].forEach((f,i)=>note(i*.044,f*1.065,f,.98,.038,'triangle',.11));
        bell(.18,220,1.04,.034);break;
      case 'royal':
        note(0,86,360,.33,.041,'triangle',.16);
        note(.1,245,4530,.28,.105,'air',.15);
        drum(.325,56);note(.326,3200,240,.205,.083,'air');break;
      case 'phase':
        [146.83,138.59,110].forEach((f,i)=>{
          drum(.139*i,52);note(.139*i,f*1.08,f,.58,.041,'triangle',.024);
        });break;
      case 'break':
        note(0,4700,450,.31,.13,'air');drum(0,65);
        [1690,1073,1568,828,655].forEach((f,i)=>bell(i*.043,f,.27,.024));break;
      case 'revive':
        drum(0,84);drum(.148,78);
        note(.156,217,860,.55,.033,'sine',.105);
        [440,554,880].forEach((f,i)=>bell(.229+i*.104,f,.65,.031));break;
      case 'win':
        drum(0,73);
        [293.66,440,587.33,739.99,880,1174.66].forEach((f,i)=>{
          bell(i*.094,f,.89,.036);
          if(i%2===0)note(i*.094,f*.497,f*.5,.71,.043,'triangle',.031);
        });
        break;
    }
  } catch { /* Optional on devices without Web Audio. */ }
}
