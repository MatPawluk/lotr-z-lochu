const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createRun, restoreRun} = new Function(fs.readFileSync(path.join(__dirname, 'run.js'), 'utf8') +
  '\nreturn {createRun,restoreRun};')();

// Load only the pure preview calculation, without starting the browser UI.
const play = fs.readFileSync(path.join(__dirname, 'play.js'), 'utf8');
const previewStart = play.indexOf('function weaponPreview(');
const previewEnd = play.indexOf('// Hover or keyboard', previewStart);
assert(previewStart >= 0 && previewEnd > previewStart, 'Cannot isolate weaponPreview in play.js');
const weaponPreview = new Function(play.slice(previewStart, previewEnd) + '\nreturn weaponPreview;')();

let restoredCount = 0;
const json = value => JSON.parse(JSON.stringify(value));
function roundTrip(r) {
  const saved = json(r.dump());
  const copy = restoreRun(saved);
  assert(copy);
  assert.deepEqual(json(copy), json(r));
  assert.deepEqual(copy.dump(), saved);
  assert.equal(copy.canFlee(), r.canFlee());
  for (let i=0; i<4; i++) {
    assert.equal(copy.canArm(i), r.canArm(i));
    assert.equal(copy.loss(i,true), r.loss(i,true));
    assert.equal(copy.heal(i), r.heal(i));
  }
  restoredCount++;
  return copy;
}

// Reorder genuine cards for repeatable scenarios, preserving the rest of the shuffled deck.
function arranged(order) {
  const r = createRun();
  const pool = [...r.cards, ...r.deck];
  const drawn = order.split(/\s+/).map(key => {
    const index = pool.findIndex(c => c.type[0] + c.value === key);
    assert.notEqual(index, -1, key);
    return pool.splice(index, 1)[0];
  });
  r.cards = drawn.splice(0, 4);
  r.deck.splice(0, r.deck.length, ...pool, ...drawn.reverse());
  return r;
}

function locked(r) {
  const before = JSON.stringify(r);
  const saved = r.dump();
  assert.equal(r.flee(), false);
  assert.equal(r.next(), false);
  for (let i = 0; i < 4; i++) assert.equal(r.play(i), false);
  assert.equal(JSON.stringify(r), before);
  assert.deepEqual(r.dump(), saved);
  assert.equal(restoreRun({...saved, moves:[...saved.moves, 0]}), null);
}

{
  // A single replacement can increase the loss on two monsters and leave a third unharmed.
  const r = arranged('m6 p6 w8 w3 m13 m4 m2');
  assert(r.play(0) && r.play(1) && r.play(2) && r.next());
  const before = json(r);
  const weapon = r.cards[0];
  assert.deepEqual(weaponPreview(r, 1, weapon), {before:5, after:10, tone:'red'});
  assert.deepEqual(weaponPreview(r, 2, weapon), {before:0, after:1, tone:'red'});
  assert.deepEqual(weaponPreview(r, 3, weapon), {before:0, after:0, tone:'neutral'});
  assert.deepEqual(json(r), before, 'Preview must not equip the weapon or change the room');
}
{
  const r = arranged('w3 w8 m13 m4');
  assert.deepEqual(weaponPreview(r, 2, r.cards[1]), {before:13, after:5, tone:'green'});
  assert(r.play(0));
  assert.deepEqual(weaponPreview(r, 2, r.cards[1]), {before:10, after:5, tone:'green'});
  assert.deepEqual(weaponPreview(r, 3, r.cards[1]), {before:1, after:0, tone:'green'});
}
{
  // A weaker replacement can help when the current blade cannot strike this monster.
  const r = arranged('w8 m4 w3 m13');
  assert(r.play(0) && r.play(1, true));
  assert(!r.canArm(3));
  assert.deepEqual(weaponPreview(r, 3, r.cards[2]), {before:13, after:10, tone:'green'});
}

{
  let r = roundTrip(createRun(true));
  assert.deepEqual(r.cards.map(c => c.name), ['Wiedźma z bagien', 'Smocza klinga', 'Ogr wojenny', 'Krew feniksa']);
  assert.deepEqual([r.remaining, r.hp, r.weapon, r.ceiling, r.canFlee(), r.heal(3)], [4, 20, null, null, false, 0]);
  for (const i of [undefined, -1, 0.1, '1', 4, NaN]) assert.equal(r.play(i), false);
  assert(!r.play(2, true) && !r.play(1, true) && !r.next() && !r.flee());
  assert(r.play(1) && !r.play(1));
  r = roundTrip(r);
  assert.equal(r.weaponName, 'Smocza klinga');
  assert.equal(r.loss(2, true), 3);
  assert(r.play(2, true));
  assert.deepEqual([r.hp, r.ceiling, r.heal(3)], [17, 9, 3]);
  assert(r.play(3));
  assert.deepEqual([r.status, r.remaining, r.hp, r.score], ['trained', 1, 20, null]);
  locked(roundTrip(r));
}
{
  let r = arranged('w7 m8 m10 p5 m8 m7 w2');
  assert(r.play(0) && r.play(1, true));
  assert.equal(r.ceiling, 7);
  assert(!r.canArm(2) && !r.play(2, true));
  assert.equal(r.loss(2, true), 10);
  assert(r.play(3));
  assert.equal(r.status, 'cleared');
  assert(!r.play(2) && !r.flee());
  r = roundTrip(r);
  const carry = r.cards[2];
  assert(r.next());
  assert.equal(r.cards[0], carry);
  assert.deepEqual(r.cards.map(c => c.carried), [true, false, false, false]);
  r = roundTrip(r);
  assert(!r.canArm(1) && r.canArm(2));
  assert(r.play(2));
  assert.equal(r.ceiling, 7);
  assert(r.play(3));
  assert.equal(r.ceiling, null);
  assert(r.canArm(0) && r.canArm(1));
}
{
  let r = arranged('p2 m2 p3 m3 p4 w3 p5 w4 m4 p6 m6');
  assert(r.play(0) && r.potionUsed && r.play(1));
  r = roundTrip(r);
  assert.equal(r.heal(2), 0);
  assert(r.play(2) && r.next() && !r.potionUsed);
  assert.equal(r.hp, 18);
  assert.equal(r.heal(1), 2);
  const old = r.cards.slice();
  assert(r.flee());
  r = roundTrip(r);
  assert.deepEqual(r.deck.slice(0, 4), old);
  assert(!r.deck.some(c => c.carried));
  assert.deepEqual([r.remaining, r.roomNo, r.hp], [41, 3, 18]);
  assert(!r.canFlee() && !r.flee());
  assert(r.play(0) && !r.flee());
  assert(r.play(1, true) && r.play(2));
  assert(r.next() && r.canFlee());
}
{
  const r = arranged('m14 m13 m2 p2');
  assert(r.play(0) && r.play(1));
  assert.deepEqual([r.status, r.hp, r.remaining, r.score], ['dead', 0, 42, -7 - (208 - 14 - 13)]);
  locked(roundTrip(r));
}

// Arrange the same victory with the maximum 14 legal escapes.
function withEscapes(order) {
  const desired = order.split(' ');
  const queue = desired.map((_,i) => i);
  const initial = [];
  while (queue.length > 2) {
    queue.push(...queue.splice(0,4).reverse());
    for (const index of queue.splice(0,3)) initial[index] = desired.shift();
  }
  for (const index of queue) initial[index] = desired.shift();
  return initial.join(' ');
}

for (const [bonus, escapes] of [[true,false],[false,false],[true,true]]) {
  const order = 'w10 m14 m13 p7 m12 m11 m10 w9 m14 p8 m13 m12 m11 m10 p10 ' +
    'w8 m9 m8 m7 w7 m9 m8 m7 p6 w6 m6 m5 m4 w5 m6 m5 m4 p4 w4 m3 m2 w3 m3 m2 ' +
    (bonus ? 'w2 p2 p3 p5 p9' : 'p9 p2 p3 p5 w2');
  let r = roundTrip(arranged(escapes ? withEscapes(order) : order));
  for (let room = 1; room <= 15; room++) {
    assert.equal(r.roomNo, escapes ? 2 * room - 1 : room);
    assert.equal(r.target, room === 15 ? 2 : 3);
    assert.equal(r.canFlee(), room < 15);
    if (escapes && room < 15) {
      assert(r.flee());
      r = roundTrip(r);
      assert(!r.canFlee());
    }
    if (room === 15) {
      assert.deepEqual(r.cards.slice(2), [null, null]);
      assert(!r.play(2) && !r.play(3));
    }
    for (let i = 0; i < r.target; i++) {
      assert(r.play(i, r.cards[i].type === 'monster'));
      r = roundTrip(r);
      assert(!r.canFlee());
      assert.equal(r.remaining, 44 - (room - 1) * 3 - i - 1);
    }
    if (room < 15) {
      assert(r.status === 'cleared' && r.next());
      r = roundTrip(r);
    }
  }
  assert.equal(r.status, 'won');
  assert.equal(r.score, bonus ? 29 : 20);
  assert.equal(r.dump().moves.length, escapes ? 72 : 58);
  locked(r);
}

{
  const r = arranged('m14 w7 m8 p5');
  const snapshot = r.dump();
  const original = json(snapshot);
  assert(r.play(0));
  assert.deepEqual(snapshot, original);
  const random = Math.random;
  let copy;
  try {
    Math.random = () => { throw Error('Restore must not reshuffle the deck'); };
    copy = restoreRun(snapshot);
  } finally { Math.random = random; }
  snapshot.moves.push('flee');
  snapshot.order.reverse();
  assert(copy.play(0));
  assert.deepEqual(copy.dump(), r.dump());
  assert.deepEqual(json(copy), json(r));
  const invalid = [null, 3, 'bad', [], true, {}, {...original,version:2}, {...original,training:0},
    {...original,hp:100}, {...original,order:null}, {...original,order:original.order.slice(1)},
    {...original,training:true}, {...original,moves:{}}, {...original,moves:new Array(73).fill(0)}];
  for (const id of [original.order[1], 0, 45, -1, 1.5, '2', null, {}]) {
    invalid.push({...original,order:[id,...original.order.slice(1)]});
  }
  for (const moves of [[null], [true], ['0'], [{}], [-1], [1.5], [8], ['next'], ['flee','flee'],
    [0,0], [1,'flee'], [4], [5], [1,6,4], [0,1,'next']]) invalid.push({...original,moves});
  for (const data of invalid) assert.equal(restoreRun(data), null, JSON.stringify(data));
}

const shuffled = new Set();
for (let t = 0; t < 250; t++) {
  let r = roundTrip(createRun());
  shuffled.add(r.dump().order.join(','));
  const all = [...r.cards, ...r.deck];
  assert.equal(new Set(all.map(c => c.id)).size, 44);
  assert.equal(new Set(all.map(c => c.name)).size, 31);
  for (const type of ['monster', 'weapon', 'potion']) {
    const cards = all.filter(c => c.type === type);
    assert.equal(cards.length, type === 'monster' ? 26 : 9);
    for (let v = 2; v <= (type === 'monster' ? 14 : 10); v++)
      assert.equal(cards.filter(c => c.value === v).length, type === 'monster' ? 2 : 1);
  }
  const used = new Set();
  while (r.status === 'active') {
    assert(r.roomNo <= 29);
    if (r.canFlee() && Math.random() < 0.4) assert(r.flee() && !r.canFlee());
    const slots = [0, 1, 2, 3].filter(i => r.cards[i] && !r.played.includes(i));
    const i = slots[Math.floor(Math.random() * slots.length)];
    assert(!used.has(r.cards[i].id));
    used.add(r.cards[i].id);
    assert(r.play(i, r.canArm(i)));
    r = roundTrip(r);
    if (r.status === 'cleared') assert(r.next());
    assert.equal(r.remaining, 44 - used.size);
  }
  assert(['dead', 'won'].includes(r.status));
}
assert(shuffled.size > 200);
console.log('PASS: weapon previews, tutorial, three 44-card wins including 14 escapes, death, invalid saves,',
  shuffled.size, 'distinct shuffles,', restoredCount, 'save/restore checks');
