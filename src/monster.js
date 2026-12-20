// All positions refer to the untrimmed 384 × 512 arch, including its stonework.
// The clock is shared with the water and embers. No persistent per-card sprites.
function drawBeast(ctx, v, t, hot) {
  const {sin,cos,PI,abs,pow} = Math, tau = PI*2;
  const bone='#fff0c1', coal='#110d09', ochre='#ffc15b', ember='#f04415';
  const sat = n => Math.max(0,Math.min(1,n));
  const pulse = (sin(t*3.1)+1)/2;
  const opacity = ctx.globalAlpha;
  ctx.save();
  function ink(color, a=1) {
    ctx.fillStyle = color;
    ctx.globalAlpha = opacity * sat(a);
  }
  function oval(x,y,rx,ry,c,a=1,angle=0) {
    ink(c,a); ctx.beginPath(); ctx.ellipse(x,y,rx,ry,angle,0,tau); ctx.fill();
  }
  function spark(x,y,r,c,a) {
    ink(c,a); ctx.beginPath();
    ctx.moveTo(x,y-r); ctx.lineTo(x+r*.16,y-r*.12); ctx.lineTo(x+r*.72,y);
    ctx.lineTo(x+r*.13,y+r*.12); ctx.lineTo(x,y+r); ctx.lineTo(x-r*.13,y+r*.13);
    ctx.lineTo(x-r*.75,y); ctx.lineTo(x-r*.15,y-r*.15); ctx.fill();
  }
  // Thin marks with independent control of each edge, as in the hatch lines.
  function curl(x,y,x1,y1,x2,y2,ex,ey,w,c,a) {
    const dx = ex-x, dy = ey-y, s = w/(Math.sqrt(dx*dx+dy*dy)||1);
    ink(c,a); ctx.beginPath(); ctx.moveTo(x,y);
    ctx.bezierCurveTo(x1-dy*s,y1+dx*s,x2+dy*s*.36,y2-dx*s*.36,ex,ey);
    ctx.bezierCurveTo(x2-dy*s*.68,y2+dx*s*.68,x1+dy*s,y1-dx*s,x,y);
    ctx.fill();
  }
  function eye(x,y,r,h,angle,dir=1) {
    const cycle = (t + v*.23)%4.42;
    const lid = sat(abs(cycle-1.42)*10-.16)*sat(abs(cycle-3.98)*13-.09);
    const look = r*(dir*(.12+.31*hot)+.23*Math.tanh(6*sin(1.43*t)));
    ctx.save(); ctx.translate(x,y); ctx.rotate(angle);
    oval(0,0,r*1.22,h*1.3,coal);
    if (lid>.05) {
      ctx.scale(1,lid);
      oval(0,0,r*1.73,h*1.69,ember,.18+.18*pulse+.25*hot);
      ink(hot>.65 ? bone : ochre);
      ctx.beginPath(); ctx.moveTo(-r,0); ctx.quadraticCurveTo(-.08*r,-2*h,r,0);
      ctx.quadraticCurveTo(.12*r,1.9*h,-r,0);ctx.fill();
      oval(look,0,r*.18,h,coal);
      oval(look-r*.15,-.38*h,r*.13,h*.27,bone);
    }
    ctx.restore();
  }
  function vapor(x,y,dx,dy,w,offset,period=3.45) {
    const a=((t+offset)%period)/period;
    const power=sin(a*PI)**1.5;
    if (power<.02) return;
    for (let i=0;i<3;i++) {
      const e=a*(.78+i*.07)+.13;
      const q=sin(t*3.4+i*1.8);
      const bend=q*w*.88;
      curl(x,y, x+dx*.38+bend,y+dy*.11-w*.28,
           x+dx*.63-bend*2,y+dy*.66+q*w,
           x+dx*e+sin(i+t*2.7)*w,y+dy*e-bend*1.8,
           w*(.76-i*.175),i===2?ochre:bone,power*(.36+.19*hot));
    }
  }
  function drip(x,y,time,span,tint,fall) {
    const p=(time%span)/span, u=sat((p-.64)/.22);
    if (p>.86) return;
    const r=2.65*sat(p*2.5);
    const tip=y+9*sat(p/.64)+fall*u*u;
    curl(x,y,x+1,y+5,x-1,tip-6,x,tip,r,tint,.85*sat(1-u*5));
    oval(x,tip,r,r*(1.3+u),tint,.94*(1-u*u));
    if (r>1) oval(x-.55,tip-1,.72,1.5,bone,.72*(1-u));
  }
  // Side tongues curl in opposite directions and break into separate sparks.
  function flame(x,y,w,h,clock,bright) {
    const f=clock*5.2, bend=sin(f)*.61+sin(2.4*f)*.18;
    const height=h*(.85+.11*sin(f*1.63)+.11*sin(f*.67));
    for (let i=0;i<3;i++) {
      const k=1-i*.25, d=k*w, b=height*k;
      const sway=bend*d, lean=sin(f+i*.73)*d;
      ink(i===0 ? bright?ember:coal : i===1 ? ochre : bone);
      ctx.beginPath();ctx.moveTo(x,y);
      ctx.bezierCurveTo(x-d*1.5,y-b*.23,x+lean,y-b*.56,x+sway,y-b);
      ctx.bezierCurveTo(x+sway+d*.28,y-b*.56,x+d*1.2,y-b*.32,x,y);
      ctx.fill();
    }
    for (let j=0;j<4;j++) {
      const p=(clock*(.74+j*.13)+j*.34)%1;
      const ex=x+sin(j*3+clock*3.9+p*4)*w*(.74+p*.42);
      oval(ex,y-h*(.42+.86*p),1.45,3.8-p*2,j%2?bone:ochre,sin(p*PI),sin(p*4+j)*.5);
    }
  }
  switch (v) {
    case 2: { // Rat: twitching whiskers, almost still between sniffs.
      eye(284,213.5,6.1,3.8,.22);
      const sniff=pow((1+sin(t*3.7))*.5,4)*sin(t*32)*(6+hot*4);
      for (let i=0;i<4;i++) {
        curl(319,227,334,223+i*3,348,216+i*6+sniff,362,216+i*10+sniff,1.4,coal,1);
      }
      drip(319,266,t,3.5,bone,146);
      break;
    }
    case 3:
      eye(123.4,221.4,7.3,4.7,-.36,-1);
      spark(123,263,12*pow(pulse,8),bone,.93);
      vapor(108,271,-63,30,9,1.1);
      break;
    case 4:
      for (const x of [151,192]) {
        const r=3+hot*1.6+pulse;
        oval(x,132,r*2,r*1.4,ember,.45);
        oval(x,132,r*.82,r,ochre,.85);
        spark(x,132,r*1.75,bone,.6+pulse*.36);
      }
      spark(68,95+25*sin(t*1.7),15*pow(pulse,6),bone,.98);
      break;
    case 5:
      eye(192,174,6,2.1,.28);
      eye(220,172,6,2.1,-.28,-1);
      oval(287,174,36,55,ochre,.04+.16*pulse);
      flame(289,215,19+hot*5,89+hot*9,t,true);
      drip(304,226,t+1,4.8,ochre,61);
      break;
    case 6:
      eye(282,186,8.7,5,.65);
      vapor(323,253,34,-71,13,.83,2.2);
      vapor(322,258,23,71,11,1.04,2.2);
      drip(309,273,t,2.7,bone,142);
      break;
    case 7:
      eye(258,179,6.6,3,.4);
      eye(283,180,4.5,2.6,-.46,-1);
      drip(270,224,t,4,ochre,87);
      drip(181,74,t+1.6,4.9,bone,110);
      break;
    case 8: { // Witch: a tiny will-o'-the-wisp bound to the upturned fingertips.
      eye(260,201,6.2,3.35,.27);
      const fx=319+sin(t*1.72)*6, fy=225+sin(t*2.95)*6-hot*7;
      const fire=1+hot*.5;
      curl(300,259,335,240,300+13*sin(3*t),247,fx,fy,3.6,coal,.93);
      curl(351,264,346,230,339+13*cos(t*2),243,fx,fy,2.4,ochre,.92);
      for(let j=0;j<5;j++) {
        const a=t*2.8+tau*j/5;
        const reach=fire*(18+4*sin(2*t+j));
        spark(fx+reach*cos(a),fy-15+reach*.67*sin(a*2),3.7+1.5*sin(a),j%2?coal:bone,.95);
      }
      flame(fx,fy,14*fire,39*fire,t,false);
      const wind=sin(t*2)*4+sin(t*3.7)*2;
      curl(284,182,302,202,280+wind,210,293+wind,236,2.2,coal,.99);
      curl(244,251,253,267,241+wind,288,247+wind,324,2.3,bone,.77);
      break;
    }
    case 9:
      vapor(197,114,11,-83,19,.3,3.2);
      vapor(194,115,-26,-68,12,1.81,3.2);
      for (let j=0;j<4;j++) {
        const p=(j*.25+t*.44)%1;
        spark(195+10*cos(t*3+j),111-61*p,4,ochre,sin(p*PI));
      }
      oval(279,257,17,2,ember,.18+pulse*.72,-.06);
      break;
    case 10: { // Ogre: nostril, lower jaw, and a drop from the reaching claw.
      eye(119.5,192.4,8.6,4.55,-.56,-1);
      vapor(91,223,-60,40,13,0,2.9);
      vapor(104,257,-72,30,16,.22,2.9);
      drip(87,252,t+1.3,3.3,ochre,73);
      const p=(t%2.61)/2.61;
      oval(188,462+6*sat(p*2),2.65,4.6,bone,.76*sat(1-p*1.87));
      if(p>.42 && p<.85){
        const u=(p-.42)/.43;
        ctx.beginPath();ctx.ellipse(188,469,4+49*u,1+6*u,0,0,tau);
        ctx.strokeStyle=ochre;ctx.lineWidth=2.4-u;ctx.globalAlpha=(1-u)*opacity;ctx.stroke();
      }
      spark(286,316,12*pow(pulse,7),bone,.97);
      break;
    }
    case 11:
      eye(223,116,7.3,2.65,-.25);
      drip(276,156,t+2,3.11,'#cc260d',103);
      oval(264,304,6.8,12.5,ember,.34+.53*pulse,-.41);
      spark(261,300,9*pulse,bone,.75);
      break;
    case 12:
      for(const [x,y,r] of [[173,250,6],[190,240,7],[213,240,7],[233,250,6],[177,265,3],[190,263,5.4],[212,263,5.4],[229,265,3]]) {
        const s=t*2+x*.011;
        oval(x+r*.32*cos(s),y+r*.4*sin(s),r*.7,r*.83,coal);
        oval(x+1.6,y-2.6,r*.35,r*.26,ochre);
      }
      for(let j=0;j<5;j++){
        const p=(t*.48+j*.2)%1, a=PI*(j+1)/6;
        spark(202+120*p*cos(a),362+97*p*sin(a),5*sin(p*PI),bone,.9);
      }
      break;
    case 13:
      for(const x of [180,216]) {
        oval(x,140,8,6,ember,.18+.25*pulse+.42*hot);
        flame(x,144,6.3,13+hot*5,t+x,true);
      }
      spark(195,114,12*pulse,ochre,.84);
      for(const x of [98,313]) spark(x,287,5*pow(pulse,3),ember,.9);
      break;
    case 14:
      eye(169,177,7.3,4.1,-.47,-1);
      ctx.save();
      ctx.beginPath(); ctx.rect(22,180,180,235); ctx.clip();
      ctx.translate(167,249); ctx.rotate(-2.17);
      for(let j=-1;j<2;j++) {
        flame(j*3,0,16+hot*8,139+hot*20-abs(j)*52,t+j*.73,true);
        ctx.rotate(.13);
      }
      ctx.restore();
      break;
  }
  ctx.restore();
}
