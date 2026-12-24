const tr=typeof window!=='undefined'&&typeof window.gameTranslate==='function'?window.gameTranslate:text=>text;
function createRun(training = false, savedOrder = null) {
  const names = {
    monster: [tr('Szczur z kanałów'), tr('Goblin złodziejaszek'), tr('Szkielet strażnik'), tr('Kultysta cienia'),
      tr('Wilkołak'), tr('Kamienny gargulec'), tr('Wiedźma z bagien'), tr('Rycerz bez głowy'), tr('Ogr wojenny'),
      tr('Wampirzy lord'), tr('Królowa pająków'), tr('Czarny król'), tr('Smok lochu')],
    weapon: [tr('Zardzewiały sztylet'), tr('Krótki miecz'), tr('Topór wojenny'), tr('Srebrna szabla'),
      tr('Runiczny tasak'), tr('Smocza klinga'), tr('Ostrze cienia'), tr('Klinga mrozu'), tr('Królobójca')],
    potion: [tr('Mały tonik'), tr('Ziołowy napar'), tr('Złoty eliksir'), tr('Krew feniksa'), tr('Eliksir odwagi'),
      tr('Boski nektar'), tr('Eliksir księżyca'), tr('Serce lasu'), tr('Nektar bogów')]
  };
  let id = 0, fled = false;
  const card = (type, value) => ({name: names[type][value - 2], type, value, id: ++id, carried: false});
  const deck = [];
  if (training) {
    deck.push(card('potion', 5), card('monster', 10), card('weapon', 7), card('monster', 8));
  } else {
    for (let v = 2; v <= 14; v++) deck.push(card('monster', v), card('monster', v));
    for (let v = 2; v <= 10; v++) deck.push(card('weapon', v), card('potion', v));
    if (savedOrder) deck.splice(0, deck.length, ...savedOrder.map(id => deck[id - 1]));
    else for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
  }

  const unplayed = () => run.cards.filter((c, i) => c && !run.played.includes(i));
  // Store the initial draw order plus legal actions. Slots 4–7 mean using the weapon.
  const moves = [];
  let order = training ? [] : null;
  function initialOrder() {
    return order ??= [...deck, ...run.cards.slice().reverse()].map(c => c.id);
  }
  function deal(carry = null) {
    run.roomNo++;
    run.status = 'active';
    run.played = [];
    run.potionUsed = false;
    if (carry) carry.carried = true;
    run.cards = carry ? [carry] : [];
    while (run.cards.length < 4 && deck.length) run.cards.push(deck.pop());
    run.target = Math.min(3, run.cards.length);
    while (run.cards.length < 4) run.cards.push(null);
  }

  const run = {
    hp: 20, weapon: null, ceiling: null, roomNo: 0, score: null, training, deck,
    dump() {
      return {version: 1, training, order: initialOrder().slice(), moves: moves.slice()};
    },
    get weaponName() { return run.weapon === null ? tr('Gołe ręce') : names.weapon[run.weapon - 2]; },
    get remaining() { return deck.length + unplayed().length; },
    canArm(i) {
      const c = run.cards[i];
      return c?.type === 'monster' && run.weapon !== null &&
        (run.ceiling === null || c.value <= run.ceiling);
    },
    loss(i, armed = false) {
      const c = run.cards[i];
      if (c?.type !== 'monster') return 0;
      return armed && run.canArm(i) ? Math.max(0, c.value - run.weapon) : c.value;
    },
    heal(i) {
      const c = run.cards[i];
      return c?.type === 'potion' && !run.potionUsed ? Math.min(c.value, 20 - run.hp) : 0;
    },
    play(i, armed = false) {
      const c = run.cards[i];
      if (run.status !== 'active' || !Number.isInteger(i) || !c ||
          run.played.includes(i) || (armed && !run.canArm(i))) return false;
      initialOrder();
      moves.push(armed ? i + 4 : i);
      if (c.type === 'monster') {
        run.hp -= run.loss(i, armed);
        if (armed) run.ceiling = c.value - 1;
      } else if (c.type === 'weapon') {
        run.weapon = c.value;
        run.ceiling = null;
      } else {
        run.hp += run.heal(i);
        run.potionUsed = true;
      }
      run.played.push(i);
      if (run.hp <= 0) {
        run.status = 'dead';
        run.score = [...deck, ...unplayed()].reduce((s, x) => x.type === 'monster' ? s - x.value : s, run.hp);
        run.hp = 0;
      } else if (run.played.length === run.target) {
        if (training) run.status = 'trained';
        else if (run.remaining) run.status = 'cleared';
        else {
          run.status = 'won';
          run.score = run.hp + (run.hp === 20 && c.type === 'potion' ? c.value : 0);
        }
      }
      return true;
    },
    canFlee() {
      return !training && !fled && run.status === 'active' && !run.played.length &&
        run.cards.every(Boolean) && deck.length > 0;
    },
    flee() {
      if (!run.canFlee()) return false;
      initialOrder();
      moves.push('flee');
      for (const c of run.cards) c.carried = false;
      deck.unshift(...run.cards);
      fled = true;
      deal();
      return true;
    },
    next() {
      if (run.status !== 'cleared') return false;
      moves.push('next');
      fled = false;
      deal(unplayed()[0]);
      return true;
    }
  };
  deal();
  return run;
}

function restoreRun(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data) || data.version !== 1) return null;
  if (Object.keys(data).length !== 4) return null;
  const {training, order, moves} = data;
  if (typeof training !== 'boolean' || !Array.isArray(order) || !Array.isArray(moves)) return null;
  // At most 44 plays, 14 escapes and 14 room transitions.
  if (order.length !== (training ? 0 : 44) || moves.length > (training ? 3 : 72)) return null;
  if (new Set(order).size !== order.length) return null;
  for (const id of order) if (!Number.isInteger(id) || id < 1 || id > 44) return null;
  const run = createRun(training, order);
  for (const step of moves) {
    const valid = step === 'next' ? run.next() : step === 'flee' ? run.flee() :
      Number.isInteger(step) && step >= 0 && step < 8 && run.play(step % 4, step >= 4);
    if (!valid) return null;
  }
  return run;
}
