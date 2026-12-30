'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const G=require('../src/garden.js');
const {Session,read,wild,rng}=require('../src/session.js');

function memory(value=null) {
  return {getItem:()=>value,setItem:(_,data)=>{value=data;}};
}
function game(id=0,store=memory()) {
  const run=new Session(store);
  assert(run.start(id,47));
  return run;
}
function turn(run,i) {
  assert(run.tap(i));
  while(run.fx) run.tick(run.duration()-run.fx.age+1e-8);
}
function play(run,taps) {taps.forEach(i=>turn(run,i));return run;}

// Independent breadth-first enumeration. Never uses the hint engine to
// choose a move or prune a state when verifying the published star budgets.
function shortest(cells,limit) {
  const visited=new Set([cells.join(',')]);
  let front=[cells];
  for(let n=1;n<=limit;n++) {
    const next=[];
    for(const a of front) for(let i=0;i<25;i++) if(a[i]>0) {
      const b=G.cascade(a,i,false).cells;
      if(!G.flowers(b))return n;
      const key=b.join(',');
      if(!visited.has(key)){visited.add(key);next.push(b);}
    }
    front=next;
  }
  return null;
}
test('12 unique gardens, bounded legal cells',()=>{
  assert.equal(G.levels.length,12);
  assert.equal(new Set(G.levels.map(l=>l.map)).size,12);
  for (const bad of ['','.....','...../...../...../...../.....','..4../..#../..1../..1../.....'])
    assert.throws(()=>G.parse(bad));
  for (const l of G.levels) {
    assert.equal(l.cells.length,25);
    assert(l.cells.every(v=>[-1,0,1,2,3,5,6,7].includes(v)));
  }
});
for(const l of G.levels) test(l.name+' / '+l.par+' tap minimum, real three-star completion',()=>{
  assert.equal(shortest(l.cells,l.par),l.par);
  const run=game(l.id), store=run.store;
  const route=G.solve(l.cells,l.par,40000);
  assert.equal(route.length,l.par);
  play(run,route);
  assert.equal(run.scene,'won');
  assert.equal(run.stars,3);
  assert.equal(G.flowers(run.cells),0);
  assert.equal(read(store).scores[l.id],run.points);
  assert(!run.tap(0)); assert(!run.undo());
  assert.deepEqual(l.cells,G.parse(l.map));
});
test('invalid levels, edges, empty space, thorns and duplicate taps are inert',()=>{
  const run=game(3), original=run.cells.slice();
  for(const i of [-2,12,Infinity,NaN,'0',0.5,null]) assert(!run.start(i));
  for(const i of [-1,25,0.5,Infinity,NaN,null,'0',undefined,1,12]) assert(!run.tap(i));
  assert.deepEqual(run.cells,original);assert.equal(run.moves,0);assert(!run.undo());
  assert(run.tap(0));assert(!run.tap(2));assert(!run.assist());assert.equal(run.moves,1);
  assert(run.undo());run.tick(5);
  assert.deepEqual(run.cells,original);
  assert.equal(run.points,0);assert.equal(run.combo,0);assert.equal(run.fx,null);
});
test('rays stop at the nearest flower, border or thorn without wrapping rows',()=>{
  const b=G.parse('1.1.1/..#../1.1.1/1...1/..2..');
  assert.deepEqual(G.targets(b,12),[14,22,10]);
  assert.deepEqual(G.targets(b,0),[2,10]);
  assert.deepEqual(G.targets(b,14),[19,12,4]);
  assert.deepEqual(G.targets(b,-1),[]);
  assert.deepEqual(G.targets(G.parse('a...a/.#.../..a../...1./a...a'),12),[18,20,4]);
  const c=G.parse('1..21/...../...../...../.....');
  assert.deepEqual(G.cascade(c,0).cells.slice(0,5),[0,0,0,1,1]);
});
test('simultaneous hits remove multiple pearls once and settle diagonals correctly',()=>{
  // At the third beat the two straight flowers hit the same corner.
  for(const [tile,left] of [['1',0],['2',0],['3',1],['c',5]]) {
    const b=G.parse('1.1../...../1.'+tile+'../...../.....');
    const r=G.cascade(b,0);
    assert.equal(r.cells[12],left);
    assert.equal(r.waves[1].rays.filter(pair=>pair[1]===12).length,2);
    assert.equal(r.waves[2].hits.length,1);
    assert.equal(r.opened,left?3:4);
    assert.equal(r.score,left?500:800);
  }
});
test('rays pass through simultaneously vacated cells',()=>{
  const b=G.parse('...../...../11112/...../.....');
  const w=G.cascade(b,12).waves;
  assert(w[1].rays.some(([i,j])=>i===11&&j===14));
  assert(w[1].rays.some(([i,j])=>i===13&&j===10));
  assert.equal(w[2].bursts.length,2);
});
test('loss can be undone, last tap wins before exhaustion, best marks persist independently',()=>{
  const store=memory(),r=game(1,store);
  play(r,[1,3,21,23]);assert.equal(r.scene,'lost');assert.equal(r.left,0);
  assert(!r.tap(1));assert(r.undo());assert.equal(r.left,1);assert.equal(r.scene,'play');
  assert(r.undo());play(r,[1,21]);assert.equal(r.scene,'won');assert.equal(r.stars,1);
  const two=play(game(1,store),[1,3,11]);assert.equal(two.stars,2);
  const three=play(game(1,store),[1,1]);assert.equal(three.stars,3);
  play(game(1,store),[1,21,3,23]);
  assert.equal(read(store).stars[1],3);
  assert.equal(read(store).scores[1],Math.max(r.points,two.points,three.points));
});
test('pause freezes an active wave, resume and retry restore consistent state',()=>{
  const run=game();
  run.tap(2);run.tick(0.12);run.pause();
  const frozen=JSON.stringify(run);
  run.tick(200);assert(!run.tap(7));assert(!run.undo());assert(!run.assist());
  assert.equal(JSON.stringify(run),frozen);
  run.pause();run.tick(10);
  assert.equal(run.scene,'won');assert.equal(run.points,3150);assert.equal(run.best,7);
  assert.equal(run.next,1);
  run.start(0);assert.equal(run.left,3);assert.equal(run.points,0);assert(!run.fx);
  for (const dt of [NaN,-1,Infinity,0]) run.tick(dt);
  assert(run.assist());assert.equal(G.solve(run.cells,1)[0],run.hint);
});
test('all twelve hint paths work with the actual node budget',()=>{
  const save=memory();
  for (const l of G.levels) {
    const run=game(l.id,save);
    for(let step=0;step<l.par;step++) {
      assert(run.assist());assert(run.hint>=0);
      turn(run,run.hint);
    }
    assert.equal(run.stars,3);
  }
  const r=new Session(save);
  assert.equal(r.next,0);assert.equal(r.book.stars.reduce((a,b)=>a+b),36);
  assert.equal(G.solve(G.levels[0].cells,0),null);
});
test('corrupt and inaccessible storage are safe',()=>{
  const r=game(0,{getItem:()=>{throw Error();},setItem:()=>{throw Error();}});
  r.settings(true,3);assert.equal(r.book.volume,1);turn(r,2);assert.equal(r.scene,'won');
  const b=read(memory('{"scores":[-1],"stars":[99],"high":"bad","mute":2,"volume":-2}'));
  assert.equal(b.high,0);assert.equal(b.mute,false);assert.equal(b.volume,0);
  assert.equal(b.stars[0],3);assert.equal(b.scores[0],0);
  assert.equal(read(memory('broken')).volume,0.6);
  const store=memory();game(0,store).settings(true,0.4);
  assert.equal(read(store).mute,true);assert.equal(read(store).volume,0.4);
});
test('endless clock, pause, loss, restart and banking time without farming undo',()=>{
  const r=game(-1),original=r.cells.slice();
  assert(!r.assist());r.tick(10);r.pause();r.tick(99);assert.equal(r.time,50);
  r.pause();let i=r.cells.findIndex(v=>G.count(v)===1);
  assert(r.tap(i));r.tick(0.03);assert.equal(r.time,50);assert(r.undo());
  assert.equal(r.points,0);assert.deepEqual(r.cells,original);assert.equal(r.time,50);
  for(let n=0;n<100 && r.round===1;n++)turn(r,r.cells.findIndex(v=>v>0));
  assert.equal(r.round,2);assert(Math.abs(r.time-58)<0.001);
  assert(!r.undo());assert(r.points>500);
  r.tick(58);assert.equal(r.scene,'over');assert(!r.tap(0));assert.equal(r.time,0);
  assert.equal(read(r.store).high,r.points);
  r.start(-1,47);assert.deepEqual(r.cells,original);assert.equal(r.points,0);
  assert.equal(r.time,60);assert.equal(r.round,1);
});
test('1,000 seeded wild gardens terminate and trace matches fast execution',()=>{
  const rand=rng(42);
  for(let seed=0;seed<1000;seed++) {
    const round=seed%32+1;
    let a=wild(seed,round),n=0;
    assert.deepEqual(a,wild(seed,round));assert(G.flowers(a)>=9);
    while(G.flowers(a)) {
      const valid=a.map((v,i)=>v>0?i:-1).filter(i=>i>=0);
      const i=valid[Math.floor(rand()*valid.length)];
      const r=G.cascade(a,i),f=G.cascade(a,i,false);
      assert.deepEqual(f.cells,r.cells);assert.equal(f.score,r.score);assert.equal(f.opened,r.opened);
      assert.equal(r.opened,G.flowers(a)-G.flowers(r.cells));
      assert(r.waves.length<=25);
      assert(r.cells.every((v,k)=>a[k]===-1?v===-1:G.count(v)<=G.count(a[k])));
      assert(++n<=57);a=r.cells;
    }
  }
});
test('audio graph only starts after wake, schedules finite envelopes, and obeys mute',()=>{
  const voices=[],gains=[];
  function param() {
    return {
      setValueAtTime(v,t){assert(Number.isFinite(t+v));},
      exponentialRampToValueAtTime(v,t){assert(v>0 && Number.isFinite(t));},
      setTargetAtTime(v){this.value=v;}
    };
  }
  class Context {
    constructor(){this.currentTime=0;this.state='running';}
    createGain(){const gain=param();gains.push(gain);return {gain,connect(){}};}
    createOscillator(){return {frequency:param(),connect(){},start(t){this.startAt=t;},
      stop(t){assert(t>this.startAt);voices.push(this);}};}
  }
  const ctx={window:{AudioContext:Context}};
  const audio=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/audio.js'),'utf8')+'\nSound',ctx);
  audio.tap();assert.equal(voices.length,0);
  const prefs={volume:0.5,mute:false};audio.wake(prefs);
  audio.drift();audio.tap();audio.wave({depth:2,bursts:[1,2]});audio.flourish();
  assert.equal(voices.length,13);assert(gains[0].value>0);
  audio.set(prefs,true);assert.equal(gains[0].value,0);
  audio.set({...prefs,mute:true});assert.equal(gains[0].value,0);
});
