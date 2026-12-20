function mapArt(card,i){
  if(!card)return [1,i,1];
  const v=card.value;
  if(card.type==='monster'){
    if(v===8||v===10)return [0,v===8?0:2,1];
    if(v>=12)return [5,v-12,1];
    return [2,[2,3,4,5,6,7,9,11].indexOf(v),2];
  }
  if(card.type==='weapon')return v===7?[0,1,1]:[3,[2,3,4,5,6,8,9,10].indexOf(v),2];
  return v===5?[0,3,1]:[4,[2,3,4,6,7,8,9,10].indexOf(v),2];
}
function etching(card,i){
  const [sheet,cell,rows]=mapArt(card,i);
  return '<span class="picture" aria-hidden="true"><span class="art1 vacant" style="--col:'+(i*100/3)+'%;--line:0%"></span><span class="etch art'+sheet+'" style="--col:'+((cell%4)*100/3)+'%;--line:'+(cell>=4?100:0)+'%;background-size:400% '+(rows*100)+'%"></span><canvas class="live" width="384" height="512"></canvas></span>';
}
function setLivingArt(root,enabled){
  let scenes=[],now=0,last=0;
  const {sin,cos,PI}=Math;
  const skin=(ctx,p,t,x,y,size,color)=>{
    if(size<.1)return;
    ctx.save();ctx.translate(x,y);ctx.rotate(p);ctx.fillStyle=color;
    ctx.beginPath();
    for(let i=0;i<8;i++){
      const m=i%2?.13:1;
      ctx.lineTo(cos(i*PI/4)*size*m,sin(i*PI/4)*size*m*t);
    }
    ctx.fill();ctx.restore();
  };
  function steel(ctx,value,t,h){
    const u=((t*(.33+.14*h))%1);
    const y=123+u*330;
    let x=value===5?198-100*u**3:value===8?190+13*cos(y*.05):value===6?220:value===4?284:196;
    const c=value===9?'#edfaff':'#fff4bf';
    const flare=sin(PI*u)**3;
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=.78*flare;
    if(value===4){x=265+39*sin(u*PI);ctx.translate(0,-95*u-45)}
    skin(ctx,.24,1.35,x,y,flare*(32+14*h),c);
    skin(ctx,.96,1,x,y,flare*(14+10*h),'#ffb83c');
    ctx.beginPath();ctx.moveTo(x,y-38);ctx.lineTo(x-3,y);ctx.lineTo(x,y+31);ctx.lineTo(x+2,y);ctx.fillStyle=c;ctx.fill();
    ctx.restore();
    for(let j=0;j<8;j++){
      const phase=t*.92+j*3.1;
      const p=sin(j*714+t*1.6);
      x=191+cos(j*1.8)*121+sin(phase)*14;
      const yy=282+sin(j*1.7)*123+19*p;
      ctx.globalAlpha=.58+.35*h;
      skin(ctx,phase*.24,1.55,x,yy,Math.pow(Math.max(0,cos(phase)),5)*12,c)
    }
  }
  function brew(ctx,v,t,h){
    const isTiny=v===2;
    const cy=v===8?359:328;
    const r=isTiny?16:v===8?50:v===7?75:94;
    const col=v===5?'#bfffb3':'#d7ff98';
    for(let n=0;n<16;n++){
      const life=(n*.329+t*(.24+n%4*.05)*(1+h*.62))%1;
      const rad=1+life*4.6+sin(n*13);
      const x=192+cos(n*5.2)*r*(.8-.6*life**6)+sin(9*life+n)*4;
      const y=cy+(v===8?48:82)*(1-2*life);
      ctx.beginPath();ctx.strokeStyle=col;ctx.lineWidth=1.6;
      ctx.globalAlpha=sin(life*PI)**.56*.88;ctx.arc(x,y,rad,0,PI*2);ctx.stroke();
      ctx.fillStyle='#fffee4';ctx.fillRect(x-1,y-rad,2,2);
    }
    ctx.save();ctx.globalCompositeOperation='screen';
    const y0=v===2?164:v===5?135:v===10?83:105;
    for(let j=0;j<3;j++){
      ctx.beginPath();
      const f=j*3+t*2.35;ctx.moveTo(190+9*j,y0);
      for(let d=0;d<2;d++){
        for(let l=0;l<=27;l++){
          const a=d?1-l/27:l/27, s=sin(a*PI);
          const x=191+(24+7*j)*sin(6*a+f)*s+(d?9:-9)*(1-a)*(.6+j*.4);
          ctx.lineTo(x,y0-(y0-12)*a);
        }
      }
      ctx.fillStyle=col;ctx.globalAlpha=(.28+h*.17)*(.68+.32*cos(f));ctx.fill()
    }
    for(let j=0;j<7;j++){
      const frac=(t*(.42+.21*h)+j*.16)%1;
      const x=192+sin(j*13+2*frac)*45+sin(t*3)*13;
      ctx.globalAlpha=sin(PI*frac)*.95;skin(ctx,0,1.5,x,y0-frac*(y0-14),3+4*sin(PI*frac),col)
    }
    ctx.restore();
  }
  function tick(ts){
    const dt=Math.min(.13,(ts-last)/1000);
    if(!enabled()||document.hidden){last=ts;return}
    if(dt<.031)return;
    last=ts;
    if(document.querySelector('dialog[open]'))return;
    now+=dt;
    for(const s of scenes){
      const ctx=s.ctx,c=s.card,h=s.h+=(Number(s.focus||s.over)-s.h)*Math.min(1,dt*8);
      const t=now+s.delay;
      ctx.clearRect(0,0,384,512);
      ctx.save();
      if(c.type==='monster')drawBeast(ctx,c.value,t,h);
      else if(c.type==='weapon')steel(ctx,c.value,t,h);
      else brew(ctx,c.value,t,h);
      ctx.restore();
      ctx.save();
      ctx.strokeStyle=c.type==='potion'?'#d4ffba':c.type==='weapon'?'#fff5b4':'#ffb07d';
      for(let n=0;n<13;n++){
        const life=(n*.317+t*(.25+.016*n))%1;
        const x=181+sin(n*70.33)*121+life*13;
        const y=467+((n*77)%38)+sin(5*life+n)*2;
        ctx.globalAlpha=sin(life*PI)**2*.56;
        ctx.lineWidth=1.2+n%3*.45;
        ctx.beginPath();ctx.ellipse(x,y,life*35+1,life*4+.3,0,.2*PI,1.21*PI);ctx.stroke()
      }
      if(c.type==='monster'){
        for(let j=0;j<11;j++){
          const a=(t*.19*(1+h*.35)+j*.149)%1;
          const x=174+142*cos(j*57.1)+sin(a*9+j)*15;
          ctx.globalAlpha=sin(a*PI)*.92;ctx.fillStyle=j%3?'#fb7933':'#ffd889';
          ctx.fillRect(x,451-290*a,1.8+j%2,3+j%3);
        }
      }
      ctx.restore();
    }
  }
  let raf;
  function loop(ts){tick(ts);raf=requestAnimationFrame(loop)}
  function reset(){
    cancelAnimationFrame(raf);
    scenes=[];
    [...root.children].forEach((el,i)=>{
      if(!el.querySelector('canvas'))return;
      const ctx=el.querySelector('canvas').getContext('2d');
      ctx.clearRect(0,0,384,512);
      if(!enabled()||el.disabled||!el.card)return;
      const scene={ctx,card:el.card,h:0,focus:el.matches(':focus-visible'),over:false,delay:i*1.075+.41};
      scene.over=el.matches(':hover')&&matchMedia('(hover:hover)').matches;
      el.onpointerenter=e=>{if(e.pointerType!=='touch')scene.over=true};
      el.onpointerleave=()=>scene.over=false;
      el.onfocus=()=>scene.focus=true;
      el.onblur=()=>scene.focus=false;
      scenes.push(scene)
    });
    if(scenes.length)raf=requestAnimationFrame(loop)
  }
  return reset;
}
