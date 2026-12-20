'use strict';
// node test-expedition.cjs [--route]    Optionally save the winning replay for UI checks.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = ['run.js', 'expedition.js'].map(file =>
  fs.readFileSync(path.join(__dirname, file), 'utf8')).join('\n');
const {createRun, createExpedition, restoreExpedition} =
  new Function(source + '\nreturn {createRun,createExpedition,restoreExpedition};')();
const json = x => JSON.parse(JSON.stringify(x));
const seq = n => Array.from({length:n}, (_,i) => i);

function act(g, a, i = -1) {
  const before = structuredClone(g.s);
  const forecast = g.preview(a,i);
  assert(forecast, 'Expected valid action ' + [a,i] + ' in ' + g.s.status);
  assert.deepEqual(g.s, before);
  assert(g.do(a,i));
  assert.deepEqual(g.s, forecast, 'Forecast diverged for ' + [a,i]);
  return g.s;
}
function reject(g, a, i = -1) {
  const before = structuredClone(g.s), save = json(g.dump());
  assert.equal(g.preview(a,i), null, 'Unexpected forecast ' + [a,i]);
  assert.equal(g.do(a,i), false);
  assert.deepEqual(g.s, before);
  assert.deepEqual(json(g.dump()), save);
}

// Only these unit-test fixtures edit state. All replay tests below start from a seed.
const classic = createRun(false, seq(44).map(i => i + 1));
const catalog = [...classic.deck,...classic.cards];
function cards(pattern) {
  const pool = catalog.slice();
  return pattern.split(' ').map(key => {
    const i = pool.findIndex(c => c.type[0] + c.value === key);
    assert(i >= 0, 'Unknown test card ' + key);
    return {...pool.splice(i,1)[0]};
  });
}
function deal(pattern, overrides = {}) {
  const g = createExpedition(26);
  assert(g.do('pick',g.s.choices[0]));
  Object.assign(g.s, {
    hp:20, coins:0, weapon:null, ceiling:null, relics:[], keys:0, sharp:false,
    stored:0, heartCount:0, potionUsed:false, rescued:false, cards:cards(pattern)
  }, overrides);
  return g;
}
function boss(overrides = {}) {
  const g = deal('m2 m3 p3 w6', {room:12, floor:2, status:'shop', ...overrides});
  assert.equal(act(g,'leave').status,'throne');
  act(g,'next');
  assert.deepEqual([g.s.room,g.s.floor,g.s.round,g.s.kingHP,g.s.cards[0].value], [13,3,1,42,13]);
  return g;
}

function fixtures() {
  // Weapon replacement, strictly decreasing targets and the gargoyle's rounded block.
  {
    const g = deal('w5 m7 m7 m6', {weapon:8, ceiling:2});
    act(g,'use',0);
    assert.deepEqual([g.s.weapon,g.s.ceiling], [5,null]);
    act(g,'strike',1);
    assert.deepEqual([g.s.hp,g.s.ceiling], [15,6]);
    assert(!g.canArm(2) && g.canArm(3));
    reject(g,'strike',2);
    act(g,'strike',3);
    assert.deepEqual([g.s.status,g.s.hp], ['cleared',14]);
  }
  {
    const g = deal('m2 w6 p4 p5', {deck:cards('w3 p2 w8 w9 p6 w10')});
    assert.equal(g.power(0),2);
    for (let n=0; n<2; n++) {
      for (const i of [1,2,3]) act(g,'use',i);
      act(g,'next');
      assert(g.s.cards[0].carried);
      assert.equal(g.power(0),4, 'Rat bonus must not stack');
    }
  }
  {
    const g = deal('m4 m3 m2 w2', {relics:[3]});
    act(g,'fist',0);
    assert.deepEqual([g.s.hp,g.s.left,g.s.kills], [18,3,1]);
    reject(g,'fist',0);
    reject(g,'flee');
    act(g,'fist',1);
    assert.deepEqual([g.s.hp,g.s.left,g.s.coins], [17,2,1]);
    act(g,'fist',2);
    assert.equal(g.s.hp,17);
    act(g,'use',3);
    assert.equal(g.s.status,'cleared');
  }
  {
    const g = deal('m3 m5 m2 p4', {relics:[7]});
    act(g,'fist',0);
    assert.equal(g.s.coins,2);
    const fresh = createExpedition(42);
    fresh.s.choices = [7,0,1];
    const gold = fresh.s.coins;
    act(fresh,'pick',7);
    assert.equal(fresh.s.coins, gold+3);
  }
  {
    const g = deal('m11 m9 m2 p4', {weapon:5,hp:15});
    act(g,'strike',0);
    assert.deepEqual([g.s.hp,g.s.last.loss,g.s.last.heal], [11,6,2]);
    const other = deal('m11 m9 m2 p4', {weapon:6,hp:15});
    assert.equal(act(other,'strike',0).hp,10);
  }
  {
    const g = deal('m8 p6 w10 p2', {hp:10,stored:6,relics:[4],weapon:9});
    assert(g.cursed());
    reject(g,'drink');
    act(g,'use',1);
    assert.equal(g.s.hp,10);
    act(g,'strike',0);
    assert(!g.cursed());
    act(g,'drink');
    assert.deepEqual([g.s.hp,g.s.left,g.s.stored], [16,1,0]);
    reject(g,'drink');
  }
  {
    const g = deal('p4 p5 p3 p6', {hp:10,relics:[4]});
    act(g,'store',0);
    reject(g,'store',1);
    assert.deepEqual([g.s.stored,g.s.left,g.s.hp], [4,2,10]);
    act(g,'drink');
    act(g,'use',1);
    assert.equal(g.s.hp,19);
    act(g,'use',2);
    assert.equal(g.s.hp,19);
  }
  {
    const g = deal('m6 m5 m2 p5', {hp:10,relics:[0],weapon:10,kills:2});
    act(g,'strike',0);
    act(g,'strike',1);
    assert.equal(g.s.hp,10);
    assert.equal(act(g,'strike',2).hp,12);
  }
  {
    const g = deal('m14 m13 m2 p5', {hp:3,relics:[5]});
    act(g,'fist',0);
    assert(g.s.hp === 1 && g.s.rescued && g.s.last.loss === 14);
    act(g,'fist',1);
    assert.deepEqual([g.s.status,g.s.hp], ['dead',0]);
  }
  {
    const g = deal('w5 m9 m8 p5', {relics:[6]});
    act(g,'use',0);
    assert(g.s.sharp);
    act(g,'strike',1);
    assert(!g.s.sharp && g.s.hp === 18);
    assert.equal(act(g,'strike',2).hp,15);
  }
  {
    const g = deal('m9 m6 m4 p4', {relics:[1,2],keys:1});
    const next = structuredClone(g.s.deck[0]);
    act(g,'swap',1);
    assert.deepEqual([g.s.keys,g.s.left], [0,3]);
    assert.deepEqual(g.s.cards[1],next);
    reject(g,'swap',0);
  }
  {
    const g = deal('m9 m6 m4 p4', {deck:cards('w5 p5 p6 m2 m9 p4 w6')});
    const next = g.s.deck.slice(0,4);
    act(g,'flee');
    assert.deepEqual(g.s.cards,next);
    assert.deepEqual([g.s.room,g.s.left,g.s.hp], [1,3,20]);
    reject(g,'flee');
    for (const i of [0,1,2]) act(g,'use',i);
    act(g,'next');
    reject(g,'flee');
    assert.equal(g.s.room,2);
  }
  {
    const g = deal('m9 m6 m4 p4', {room:4,status:'cleared',coins:4,hp:10,weapon:4,ceiling:2});
    assert.equal(act(g,'next').status,'shop');
    assert.equal(g.s.coins,6);
    act(g,'buy',2);
    assert.deepEqual([g.s.coins,g.s.ceiling], [5,null]);
    act(g,'buy',1);
    assert.deepEqual([g.s.coins,g.s.weapon], [2,8]);
    act(g,'buy',0);
    assert.deepEqual([g.s.coins,g.s.hp], [0,16]);
    g.s.coins = 6;
    for (const i of [0,1,2]) reject(g,'buy',i);
    assert.equal(act(g,'leave').status,'relic');
  }
  {
    const g = boss({weapon:8,ceiling:2,relics:[1]});
    reject(g,'flee');
    reject(g,'swap',0);
    assert.equal(g.s.keys,1);
    assert(g.canArm(0));
    assert.equal(g.counter(),5);
    act(g,'strike',0);
    assert.deepEqual([g.s.kingHP,g.s.weapon,g.s.last.kingDamage], [29,null,13]);
    reject(g,'fist',0);
  }
  {
    const g = boss();
    g.s.cards.splice(1,3,...cards('m4 m2 p3'));
    g.s.kingHP = 22;
    assert.equal(g.counter(),5);
    g.s.kingHP = 25;
    act(g,'fist',0);
    assert.equal(g.s.kingHP,21);
    assert.equal(g.counter(),7);
    act(g,'fist',1);
    assert.equal(g.s.left,1);
    assert.equal(g.counter(),5);
    act(g,'fist',2);
    assert.equal(g.counter(),3);
    assert.equal(g.s.status,'retaliate');
    const hp = g.s.hp;
    act(g,'next');
    assert.deepEqual([g.s.round,g.s.left,g.s.hp], [2,3,hp-3]);
    g.s.kingHP = 4;
    act(g,'fist',0);
    assert.deepEqual([g.s.status,g.s.kingHP], ['won',0]);
  }
  {
    const g = boss({weapon:8});
    g.s.cards.splice(1,3,...cards('m4 m2 p3'));
    act(g,'strike',1);
    act(g,'strike',2);
    assert.equal(g.counter(),1);
    act(g,'fist',0);
    assert.equal(g.s.status,'retaliate');
    assert.equal(act(g,'next').hp,19);
    g.s.status='retaliate';
    g.s.hp=1;
    act(g,'next');
    assert.deepEqual([g.s.status,g.s.hp], ['dead',0]);
  }
  {
    // Refill before the queued waves run out. Neither guard pair may repeat or disappear.
    const g = boss();
    const waves = ['2,4,w6','3,5,p4','4,6,w7','2,8,p6','3,6,w8','4,5,p5'];
    for (let i=0;i<12;i++) {
      if (i) {
        g.s.hp=20;
        g.s.status='retaliate';
        act(g,'next');
      }
      const guards = g.s.cards.slice(1,3).map(c=>c.value).sort((a,b)=>a-b);
      const supply = g.s.cards[3];
      assert.equal([...guards,supply.type[0]+supply.value].join(','),waves[i%6], 'Wave '+(i+1));
    }
  }
  {
    const g = boss({weapon:7,ceiling:1,relics:[1]});
    assert(!g.canArm(0));
    reject(g,'strike',0);
    act(g,'swap',3);
    assert.equal(g.s.cards[3].type,'potion');
    assert(g.s.cards.slice(1,3).every(c=>c.type === 'monster'));
    assert.equal(g.s.left,3);
  }
  {
    const g = deal('m8 p4 m6 w8',{room:4,status:'shop',relics:[1,6],keys:0,skipped:true});
    for (const i of [0,1,2]) reject(g,'buy',i);
    act(g,'leave');
    act(g,'pick',g.s.choices[0]);
    assert.deepEqual([g.s.floor,g.s.room,g.s.keys,g.s.skipped], [1,5,1,false]);
    assert(g.allowed('flee'));
  }
}

// Exercise all public commands, including actions unavailable in this state.
const commandSpace = [
  ...seq(8).map(i=>['pick',i]),
  ...['strike','fist','use','store','swap'].flatMap(a=>seq(4).map(i=>[a,i])),
  ...seq(3).map(i=>['buy',i]),
  ...['next','flee','drink','leave'].map(a=>[a,-1])
];
let saveChecks=0, forecastChecks=0;
const phases = new Set();
function verify(g) {
  const s = g.s, save = json(g.dump()), state = structuredClone(s);
  phases.add(s.status);
  assert(s.hp >= 0 && s.hp <= 20);
  assert.equal(s.hp === 0, s.status === 'dead');
  assert.equal(s.kingHP === 0, s.status === 'won');
  assert.equal(new Set(s.relics).size, s.relics.length);
  if (s.status==='relic') {
    assert.equal(new Set(s.choices).size,3);
    assert(s.choices.every(id=>Number.isInteger(id) && id>=0 && id<=7 && !s.relics.includes(id)));
  }
  if (s.status==='active') {
    assert.equal(s.cards.length,4);
    assert(s.left>=1 && s.left<=3);
    const all=[...s.cards,...s.deck];
    assert(all.every(c=>c.name && c.value>=2 && c.value<=14));
    assert.equal(new Set(all.map(c=>c.id)).size,all.length);
    if (s.room===13) {
      assert.equal(s.cards[0].value,13);
      assert(s.cards.slice(1,3).every(c=>c.type==='monster'));
      assert.notEqual(s.cards[3].type,'monster');
      assert(!g.allowed('flee') && !g.allowed('swap',0));
    }
  }
  const actions = g.actions();
  const listed = new Set(actions.map(String));
  assert.equal(actions.length,listed.size);
  assert(actions.every(m=>Array.isArray(m) && m.length===2 && commandSpace.some(p=>String(p)===String(m))));
  for (const [a,i] of commandSpace) {
    const legal = listed.has(String([a,i]));
    assert.equal(g.allowed(a,i),legal);
    const forecast = g.preview(a,i);
    if (!legal) {
      assert.equal(forecast,null);
      assert.equal(g.do(a,i),false);
      continue;
    }
    // Alter every nested container in the returned prediction, then check the live state.
    const snapshot = structuredClone(forecast);
    for (const card of [...forecast.cards,...forecast.deck]) card.value = -1;
    for (const value of Object.values(forecast)) if (Array.isArray(value)) value.length=0;
    forecast.last.loss=999;
    forecast.hp=-1;
    assert.deepEqual(g.s,state);
    assert.deepEqual(g.preview(a,i),snapshot);
    forecastChecks++;
  }
  assert.deepEqual(g.s,state);
  assert.deepEqual(g.dump(),save);
  const restored = restoreExpedition(save);
  assert(restored,'Valid save rejected');
  assert.deepEqual(restored.s,state);
  assert.deepEqual(restored.actions(),actions);
  assert.deepEqual(restored.dump(),save);
  if (save.moves.length) {
    save.moves[0][1] = -999;
    const exported = g.dump();
    exported.moves[0][1] = -999;
    assert.deepEqual(g.dump(),restored.dump());
    assert.notEqual(restored.dump().moves[0][1],-999);
  }
  saveChecks++;
  return restored;
}

// A simple player acting on visible options. Never edit the game, its RNG or its deck here.
function choose(g, reckless = false) {
  const s=g.s, actions=g.actions();
  function priority([a,i]) {
    if (a==='pick') return (reckless ? [4,2,1,0,7,3,5,6] : [6,8,2,10,5,7,9,4])[i];
    if (a==='next') return 1;
    if (a==='leave') return 0;
    if (a==='buy') {
      if (reckless) return -1;
      if (i===0) return s.hp<=14 ? 12 : 4;
      if (i===1) return s.weapon>=8 ? -1 : 8;
      return s.weapon>=7 ? 9 : 2;
    }
    if (reckless) return a==='fist' ? 100+g.power(i) : a==='use' ? 5 : -1;
    const n=g.preview(a,i);
    if (n.status==='dead') return -1000;
    if (n.status==='won') return 1000;
    if (a==='flee') return 0;
    if (a==='swap') return s.cards[i].type==='monster' && !g.canArm(i) && g.power(i)>7 ? 5 : -2;
    if (a==='store') return 7;
    if (a==='drink') return s.hp<=14 ? 14 : 1;
    if (a==='use') {
      const c=s.cards[i];
      if (c.type==='potion') return n.last.heal ? 6+n.last.heal*2 : 1;
      if (s.room===13 && !g.canArm(0) && !s.played.includes(0)) return 50;
      return !s.weapon || s.ceiling!==null ? 11+c.value*.6 : 6+(c.value-s.weapon);
    }
    if (s.room===13 && i===0) return a==='strike' ? 70 : 25;
    return (a==='strike' ? 10+g.power(i)*.6 : 7)+(n.last.free ? 6 : 0)+(n.hp-s.hp)*2;
  }
  return actions.map(m=>[m,priority(m)]).sort((a,b)=>b[1]-a[1])[0][0];
}

function route(seed, reckless=false, audit=false) {
  let g = createExpedition(seed);
  const marks={};
  for (let t=0;t<200;t++) {
    if (audit) g = verify(g);
    const s = g.s;
    if (s.status==='active' && !s.played.length) {
      if (s.room===7) marks.midgame ??= t;
      if (s.room===13) {
        marks.boss ??= t;
        if (s.kingHP<=21) marks.phase2 ??= t;
      }
    }
    if (s.room===13 && s.kingHP<=21) marks.threshold ??= t;
    if (s.status==='shop') marks['shop'+s.floor] ??= t;
    if (s.status==='throne' || s.status==='retaliate') marks[s.status] ??= t;
    if (s.status==='dead' || s.status==='won') {
      assert.equal(g.actions().length,0);
      return {game:g, marks};
    }
    const move = choose(g,reckless);
    if (audit) act(g,...move);
    else assert(g.do(...move));
  }
  assert.fail('Unexpectedly long playthrough');
}

function invalidSaves(dump) {
  const invalid = [null, {}, false, [], 'invalid', {...dump,version:2}, {...dump,moves:{}},
    {...dump,moves:Array(1025).fill(['next',-1])}, {...dump,moves:[...dump.moves,['next',-1]]}];
  for (const seed of [0,-1,2**32,0.5,'1',null]) invalid.push({...dump,seed});
  for (const move of [null, 'pick', ['pick'], ['pick',1,0], [1,1], ['pick','1'],
      ['pick',-1], ['flee',-1], ['pick',100], ['unknown',0]]) {
    invalid.push({...dump,moves:[move]});
  }
  for (const bad of invalid) assert.equal(restoreExpedition(bad),null);
}

// Branch from the real save at the throne. Exhaust the amulet, then die to the fourth counter.
function counterDeath(dump, bossStart) {
  let g = restoreExpedition({...dump, moves:dump.moves.slice(0,bossStart)});
  const steps = [
    ['use',3], ['strike',0], ['fist',2], ['next'],
    ['fist',2], ['fist',1], ['fist',0], ['next'],
    ['fist',2], ['use',3], ['fist',1], ['next'],
    ['fist',2], ['use',3], ['fist',1]
  ];
  for (const command of steps) {
    act(g,...command);
    g = verify(g);
  }
  assert.deepEqual([g.s.status,g.s.hp,g.s.rescued,g.counter()], ['retaliate',1,true,1]);
  act(g,'next');
  g=verify(g);
  assert.deepEqual([g.s.status,g.s.hp,g.s.kingHP], ['dead',0,27]);
  reject(g,'next');
}

function main() {
  fixtures();
  const starts=new Set();
  for(let seed=1;seed<=128;seed++){
    const g=createExpedition(seed);
    g.do('pick',g.s.choices[0]);
    assert(g.s.cards.some(c=>c.type==='weapon'));
    starts.add(g.s.cards.filter(c=>c.type==='monster').map(c=>c.value).sort().join(','))
  }
  assert.equal(starts.size,4);
  const comparison=deal('m7 m11 w5 m2',{hp:12,weapon:9,relics:[6]});
  const saved=structuredClone(comparison.s);
  assert.equal(comparison.forecast('strike',0,5).last.loss,4);
  assert.equal(comparison.forecast('strike',1,5).last.heal,2);
  assert.deepEqual(comparison.s,saved);
  const {game, marks} = route(2,false,true);
  const dump = json(game.dump());
  const counter=restoreExpedition({...dump,moves:dump.moves.slice(0,marks.retaliate)});
  assert.deepEqual(counter.afterCounter(counter.s),counter.preview('next'));
  assert.equal(counter.s.status,'retaliate');
  assert.equal(game.s.status,'won');
  assert.equal(game.s.kingHP,0);
  assert(marks.boss < marks.threshold && marks.threshold <= marks.phase2);
  assert.deepEqual(route(2).game.dump(),dump);
  for (const [label,n] of Object.entries(marks)) {
    const restored = restoreExpedition({...dump, moves:dump.moves.slice(0,n)});
    assert(restored,label);
    for (const [a,i] of dump.moves.slice(n)) assert(restored.do(a,i));
    assert.deepEqual(restored.s,game.s);
  }
  invalidSaves(dump);
  counterDeath(dump, marks.boss);
  assert.equal(route(1,true,true).game.s.status,'dead');
  const commands = new Set(dump.moves.map(m=>m[0]));
  for (const seed of [4,10,11]) {
    const other=route(seed,false,true).game;
    for (const [a] of other.dump().moves) commands.add(a);
  }
  assert.deepEqual(commands,new Set(commandSpace.map(m=>m[0])));
  assert.deepEqual(phases,new Set(['active','cleared','shop','relic','throne','retaliate','won','dead']));
  verify(createExpedition(0xffffffff));
  const acquired = new Set();
  for (let seed=1;seed<=64 && acquired.size<8;seed++) {
    const initial = createExpedition(seed);
    for (const id of initial.s.choices) if (!acquired.has(id)) {
      const start = createExpedition(seed);
      act(start,'pick',id);
      const copy=verify(start);
      assert.deepEqual(copy.s.relics,[id]);
      assert.deepEqual([copy.s.keys,copy.s.coins],[id===1 ? 1 : 0,id===7 ? 3 : 0]);
      assert(copy.s.deck.length>=2);
      acquired.add(id);
    }
  }
  assert.equal(acquired.size,8);
  if (process.argv.includes('--route')) {
    const file = path.join(__dirname,'test-route.json');
    fs.writeFileSync(file,JSON.stringify(dump)+'\n');
    const restored = restoreExpedition(JSON.parse(fs.readFileSync(file,'utf8')));
    assert.deepEqual(restored.s,game.s);
  }
  console.log('PASS', {seed:dump.seed, moves:dump.moves.length, marks, phases:phases.size,
    commands:commands.size, saveChecks, forecastChecks});
}
main();
