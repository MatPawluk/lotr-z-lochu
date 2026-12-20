// One short transition between the last preview and the updated board.
// The game owns the card and the counters; the canvas only draws the impact.
async function playImpact(button, card, effect) {
  if (!effect.motion || document.hidden || !button?.isConnected) return;
  const attack = card.type === 'monster', equip = card.type === 'weapon';
  const drink = card.type === 'potion', delta = effect.delta;
  const art = button.querySelector('.picture') || button;
  const hud = document.querySelector(equip ? '.equipment' : '#life');
  if (!hud) return;
  const target = hud.querySelector('.crest') || hud;
  const paper = document.createElement('canvas'), ctx = paper.getContext('2d');
  if (!ctx) return;
  paper.setAttribute('aria-hidden', 'true');
  paper.style.cssText = 'position:fixed;pointer-events:none;z-index:90;top:0;left:0;display:block;margin:0';
  const bone = '#fff1cb', ink = '#100f0e', gold = '#ffbf56', green = '#b7ea92', red = '#ff613b';
  const color = equip ? gold : delta < 0 ? red : delta > 0 ? green : bone;
  const clamp = x => Math.max(0, Math.min(1, x));
  const ease = x => x * x * (3 - 2 * x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const {sin, cos, PI} = Math;
  let x, y, tx, ty, size, width, height, dirty = true;
  const markDirty = () => { dirty = true; };
  function measure() {
    dirty = false;
    const r = art.getBoundingClientRect(), end = target.getBoundingClientRect();
    size = Math.min(r.width, r.height * .83, 370);
    x = r.left + r.width / 2;
    y = r.top + r.height * (drink ? .61 : .51);
    tx = end.left + end.width / 2;
    ty = end.top + end.height / 2;
    width = innerWidth;
    height = innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3200000 / Math.max(1, width * height)));
    paper.style.width = width + 'px';
    paper.style.height = height + 'px';
    paper.width = Math.ceil(width * dpr);
    paper.height = Math.ceil(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function polygon(fill, points) {
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let j = 2; j < points.length; j += 2) ctx.lineTo(points[j], points[j+1]);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }
  function glint(cx, cy, r, tint) {
    polygon(tint, [cx,cy-r,cx+r*.17,cy-r*.16,cx+r*.68,cy,cx+r*.11,cy+r*.12,
      cx,cy+r,cx-r*.1,cy+r*.1,cx-r*.7,cy,cx-r*.14,cy-r*.1]);
  }
  // Sickle stroke with a bright cutting edge and a separate, broken ink trail.
  function slash(t) {
    const tip = 1 - (1-clamp(t / .23)) ** 2, tail = clamp((t-.18) / .37);
    if (tip <= tail) return;
    ctx.save();
    ctx.rotate(-.8);
    ctx.globalAlpha = 1 - clamp((t-.25)/.3);
    function stroke(offset, depth, pigment, phase, rough) {
      const top = [], bottom = [];
      for (let k=0; k<=32; k++) {
        const u = lerp(tail, tip, k/32), f = (u-.5)*1.46;
        const yy = .32*f*f + offset - .055;
        const v = depth * sin(PI*k/32) * (.8+u*.36);
        top.push(f, yy-v*(1+rough*sin(91*u+phase)));
        bottom.unshift(f, yy+v);
      }
      polygon(pigment, top.concat(bottom));
    }
    stroke(.018,.073,ink,1,.28);
    stroke(.031,.035,red,0,.4);
    stroke(-.018,.032,gold,2,.48);
    stroke(-.027,.017,bone,3,.18);
    stroke(-.079,.004,bone,0,.51);
    ctx.restore();
  }
  function punch(t) {
    const p = clamp((t-.08)/.37);
    if (!p || p===1) return;
    ctx.save();
    ctx.rotate(-.24);
    ctx.scale(.42 + .65*(1-(1-p)**3), .42 + .65*(1-(1-p)**3));
    ctx.globalAlpha = (1-p)**1.4;
    const rays = [];
    for (let j=0; j<38; j++) {
      const a = PI*j/19, length = j%2 === 0 ? .39+.12*sin(j*91) : .15;
      rays.push(cos(a)*length, sin(a)*length);
    }
    polygon(ink, rays);
    ctx.scale(.8,.8); polygon(gold, rays);
    ctx.scale(.75,.75); polygon(bone, rays);
    ctx.restore();
  }
  const shards = Array.from({length:drink ? 21 : 29}, (_, i) => ({
    a: (drink ? -PI/2 + (Math.random()-.5)*1.95 : i*2.4+.22*Math.random()),
    v: .44 + Math.random()*.93, w: .005 + Math.random()*.014,
    start: .09+Math.random()*.1, life: .32+Math.random()*.34
  }));
  function burst(t) {
    for (const [j, s] of shards.entries()) {
      const a = (t-s.start)/s.life;
      if (a<=0 || a>=1) continue;
      const distance = .03 + s.v*a*(1-a*.47);
      ctx.save();
      ctx.translate(cos(s.a)*distance, sin(s.a)*distance + (drink ? -.12 : .23)*a*a);
      ctx.globalAlpha = 1 - a*a;
      const tint = j%5===0 ? bone : j%3===0 && attack ? gold : color;
      if (drink) {
        if (j%3===0) glint(0,0,s.w*2, bone);
        else {
          ctx.beginPath(); ctx.arc(0,0,s.w,0,2*PI);
          ctx.lineWidth = .005; ctx.strokeStyle = tint; ctx.stroke();
          if (j%2) {ctx.fillStyle = '#7baa5d'; ctx.fill();}
          glint(-s.w*.5,-s.w*.6,s.w*.45,bone);
        }
      } else {
        ctx.rotate(s.a + .4*a);
        polygon(tint, [-s.w*(2+3*(1-a)),0, 0,-s.w*.45,s.w,0,0,s.w*.48]);
      }
      ctx.restore();
    }
  }
  function weaponIcon(p) {
    ctx.rotate(-.54+1.32*ease(p));
    ctx.scale(1.38,1.38);
    const axe = card.value===4, dagger = card.value===2;
    ctx.strokeStyle = ink;
    ctx.lineWidth = .13;
    ctx.lineJoin = 'round';
    function cut(points, tint) {
      polygon(tint, points); ctx.stroke(); ctx.fill();
    }
    if (axe) {
      cut([-.07,-.88,.08,-.92,.1,.94,-.09,.94],gold);
      cut([-.64,-.91,0,-.7,.64,-.91,.73,-.42,.59,-.04,0,-.32,-.59,-.04,-.73,-.42],bone);
      polygon(gold, [-.5,-.81,0,-.67,.51,-.81,.49,-.26,0,-.4,-.49,-.26]);
    } else {
      const tip = dagger ? -.64 : -1.08;
      cut([0,tip,.14,tip+.32,.1,.26,-.1,.26,-.14,tip+.32],bone);
      polygon(gold, [0,tip,.14,tip+.32,.1,.26,0,.28]);
      cut([-.55,.09,-.22,.19,.22,.19,.55,.09,.38,.38,.09,.36,.07,.8,.15,.87,0,1.02,-.15,.87,-.07,.8,-.09,.36,-.38,.38],gold);
    }
    glint(.12,-.36,.4*sin(p*PI),bone);
  }
  function badge() {
    const text = (delta<0 ? '−' : delta>0 ? '+' : '') + Math.abs(delta);
    ctx.font = '600 74px "Barlow Semi Condensed", sans-serif';
    const half = (ctx.measureText(text).width / 64 + .87)/2;
    polygon(ink, [-half-.24,-.58,half+.31,-.68,half+.2,.03,half+.38,.5,
      half*.48,.6,-half-.35,.65,-half-.23,.31,-half-.48,.26]);
    ctx.save();
    ctx.scale(1/64,1/64);
    ctx.textBaseline = 'middle'; ctx.fillStyle = color; ctx.fillText(text,-64*half,-1);
    ctx.restore();
    const h = half-.32;
    polygon(color, [h,.34,h-.34,-.03,h-.3,-.25,h-.12,-.31,h,-.16,h+.14,-.31,h+.32,-.24,h+.35,-.06]);
  }
  function transfer(t) {
    const start = equip ? .05 : .13;
    if (t <= start) return;
    const p = clamp((t-start)/(.9-start)), u = ease(clamp((p-.27)/.73));
    const pos = q => [lerp(x,tx,q)+sin(PI*q)*(tx>x?-1:1)*size*.13,
      lerp(y-size*.05,ty,q) - sin(q*PI)*Math.min(size*.31,Math.abs(y-ty)*.41)];
    for (let j=11;j>0;j--) {
      const q = u - j*.023;
      if (q<0) continue;
      const [px,py] = pos(q);
      ctx.globalAlpha = .67*(1-j/12)*clamp((1-t)*7);
      glint(px+sin(j*3)*j*.52,py+sin(j*7)*j*.63,Math.max(1,size*.032*(1-j/12)),j%3 ? color : bone);
    }
    const [px,py] = pos(u);
    const font = Math.max(23, Math.min(37,size*.136));
    const scale = font*(.41+.59*clamp(p*6)+.12*sin(PI*clamp(p*4))-.39*u);
    ctx.save();
    ctx.globalAlpha = clamp((1-p)*9);
    ctx.translate(px,py-(1-u)*size*.11*clamp(p*3));
    ctx.scale(scale,scale);
    if (equip) weaponIcon(p);
    else badge();
    ctx.restore();
    if (t<.8) return;
    const arrival = (t-.8)*5;
    ctx.globalAlpha = sin(PI*arrival);
    const r = Math.min(58,size*.22)*(.47+arrival*.76);
    for (let j=0;j<9;j++) {
      const angle = j*PI*2/9;
      glint(tx+cos(angle)*r,ty+sin(angle)*r, r*(j%3===0 ? .34 : .17), j%2 ? color : bone);
    }
  }

  const animations = [];
  const animate = (element,frames,options) => {
    if (element.animate) animations.push(element.animate(frames, options));
  };
  let raf, timer;
  try {
    measure();
    if (!size) return;
    document.body.appendChild(paper);
    window.addEventListener('resize',markDirty);
    window.addEventListener('scroll',markDirty,true);
    if (attack) {
      const d = Math.min(9, size*.037);
      const shake = [0,-1,.72,-.44,.2,0].map(k=>({translate:(k*d)+'px '+(k*d*(effect.armed?-.45:.57))+'px'}));
      animate(art,shake,{duration:220,delay:74,easing:'ease-out'});
    }
    animate(target,[{scale:'1'},{scale:delta<0 ? '.78' : '1.22'},{scale:'1'}],{duration:142,delay:590});
    const now = performance.now();
    await new Promise(resolve=>{
      timer = setTimeout(resolve,775);
      function frame(time) {
        const t = clamp((time-now)/740);
        if (t>=1 || !button.isConnected || document.hidden) {resolve();return;}
        if (dirty) measure();
        ctx.clearRect(0,0,width,height);
        ctx.save();
        ctx.translate(x,y);
        ctx.scale(size,size);
        if (attack) effect.armed ? slash(t) : punch(t);
        else if (equip) glint(0,-.05,.44*sin(PI*clamp(t/.38)),bone);
        burst(t);
        ctx.restore();
        transfer(t);
        ctx.globalAlpha = 1;
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
    });
  } finally {
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    window.removeEventListener('resize',markDirty);
    window.removeEventListener('scroll',markDirty,true);
    animations.forEach(a=>a.cancel());
    paper.remove();
  }
}
