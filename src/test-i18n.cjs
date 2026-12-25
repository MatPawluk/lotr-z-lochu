'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const langSrc=read('i18n.js'),engine=read('run.js')+'\n'+read('expedition.js');
function boot(locale,manual){
 const store=new Map(manual?[['lotr-print-v2-language',manual]]:[]);
 const doc={documentElement:{},querySelector:()=>null,querySelectorAll:()=>[],addEventListener:()=>{}};
 const box={window:{},document:doc,navigator:{languages:[locale],language:locale},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},console};
 vm.createContext(box);
 vm.runInContext(langSrc+'\n'+engine+'\nwindow.api={createRun,restoreRun,createExpedition,restoreExpedition};',box);
 return box.window;
}
assert.equal(boot('pl-PL').gameLanguage,'pl');
assert.equal(boot('en-US').gameLanguage,'en');
assert.equal(boot('de-DE').gameLanguage,'en');
assert.equal(boot('ja-JP').gameLanguage,'en');
assert.equal(boot('pl-PL','en').gameLanguage,'en');
assert.equal(boot('en-US','pl').gameLanguage,'pl');
assert.equal(boot('en-US','invalid').gameLanguage,'en');
const pl=boot('pl-PL'),en=boot('en-US');
assert.equal(en.gameTranslate('Łotr z Lochu'),'Dungeon Rogue');
assert.equal(pl.gameTranslate('Łotr z Lochu'),'Łotr z Lochu');
assert.equal(en.gameTranslate('Gołe ręce'),'Bare Hands');
assert.equal(en.gameTranslate('Blok'),'Block');
assert.equal(en.gameTranslate('Menu główne'),'Main menu');
assert.equal(en.gameTranslate('Wznów klasyk'),'Resume Classic');
assert(en.languagePicker().includes('data-locale="auto" aria-pressed="true"'));
assert(boot('pl-PL','en').languagePicker().includes('data-locale="en" aria-pressed="true"'));
assert(!en.languagePicker().includes('<select'));

const plain=x=>JSON.parse(JSON.stringify(x));
const classic=pl.api.createRun(false,Array.from({length:44},(_,i)=>i+1));
const slot=classic.cards.findIndex(c=>c.type!=='monster');
assert(classic.play(slot,false));
const data=plain(classic.dump()),replay=en.api.restoreRun(data);
assert.deepEqual(plain(replay.dump()),data);
assert.equal(replay.hp,classic.hp);assert.equal(replay.weapon,classic.weapon);
assert.notEqual(replay.cards[0].name,classic.cards[0].name);
const quest=pl.api.createExpedition(2);
assert(quest.do('pick',quest.s.choices[0]));
const weapon=quest.s.cards.findIndex(c=>c.type==='weapon');
assert(quest.do('use',weapon));
const save=plain(quest.dump()),restored=en.api.restoreExpedition(save);
assert.deepEqual(plain(restored.dump()),save);
assert.equal(restored.s.hp,quest.s.hp);assert.equal(restored.s.weapon,quest.s.weapon);
assert.notDeepEqual(plain(restored.s.history),plain(quest.s.history));
assert(!/[ąćęłńóśźż]/i.test(restored.s.history.join(' ')));
console.log('PASS: PL/EN automatic detection, override, unsupported fallback, and language-neutral saves/journal');

