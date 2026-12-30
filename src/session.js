const Run = (() => {
  'use strict';
  const rules = typeof module === 'undefined' ? Garden : require('./garden.js');
  const key = 'mothwake.1';
  const clamp = (n, max) => Number.isFinite(n) ? Math.max(0,Math.min(n,max)) : 0;
  function read(store) {
    let data;
    try { data = JSON.parse(store.getItem(key)); } catch {}
    const record = n => Math.floor(clamp(n,Number.MAX_SAFE_INTEGER));
    return {
      stars:rules.levels.map((_,i) => Math.min(3,record(data?.stars?.[i]))),
      scores:rules.levels.map((_,i) => record(data?.scores?.[i])),
      high:record(data?.high), mute:data?.mute === true,
      volume:Number.isFinite(data?.volume) ? clamp(data.volume,1) : 0.6
    };
  }
  function rng(seed) {
    let x = seed >>> 0;
    return () => {
      x = (Math.imul(1664525,x)+1013904223) >>> 0;
      return x / 4294967296;
    };
  }
  // Time, not a move budget, limits the wild gardens. Every tap strictly
  // reduces total pearls so even a disconnected layout can always be cleared.
  function wild(seed, round) {
    const random = rng(seed + round * 9377);
    const cells = Array(25).fill(0), bag = [...cells.keys()];
    const take = () => bag.splice(Math.floor(random()*bag.length),1)[0];
    const n = Math.min(19,8 + round);
    for (let j=0; j<n; j++) {
      const diagonal = round > 1 && random() < 0.32;
      const p = (j < 3 || random() < 0.54) ? 1 : (round >= 4 && random()<0.22 ? 3 : 2);
      cells[take()] = (diagonal ? 4 : 0) + p;
    }
    for (let j=0; j<Math.min(3,Math.floor(round/3)); j++) cells[take()] = rules.thorn;
    return cells;
  }

  class Session {
    constructor(store) {
      this.store = store;
      this.book = read(store);
      this.scene = 'home';
      this.fx = null;
      this.toast = '';
      this.endless = false;
      this.time = 0;
      this.history = [];
    }
    save() {
      try { this.store.setItem(key, JSON.stringify(this.book)); } catch {}
    }
    settings(mute, volume) {
      this.book.mute = Boolean(mute);
      this.book.volume = clamp(volume,1);
      this.save();
    }
    start(id = 0, seed = Date.now()) {
      if (id !== -1 && (!Number.isInteger(id) || !rules.levels[id])) return false;
      this.endless = id === -1;
      this.id = id;
      this.seed = seed;
      this.round = 1;
      this.time = 60;
      this.points = 0;
      this.resetBoard();
      return true;
    }
    resetBoard() {
      this.scene = 'play';
      this.level = this.endless ? null : rules.levels[this.id];
      this.cells = this.endless ? wild(this.seed,this.round) : this.level.cells.slice();
      this.history = [];
      this.fx = null;
      this.hint = this.id === 0 ? 2 : -1;
      this.combo = this.best = this.stars = 0;
      this.toast = '';
    }
    get moves() { return this.history.length; }
    get left() { return this.endless ? Infinity : this.level.par + 2 - this.moves; }
    get next() {
      const i = this.book.stars.indexOf(0);
      return i < 0 ? 0 : i;
    }
    tap(i) {
      if (this.scene !== 'play' || this.fx || this.left <= 0 || this.time <= 0) return false;
      const result = rules.cascade(this.cells,i);
      if (!result) return false;
      const {cells,points,combo,best} = this;
      this.history.push({cells,points,combo,best});
      this.fx = {result, step:0, age:0};
      this.hint = -1;
      this.toast = '';
      this.combo = 0;
      this.applyWave();
      return true;
    }
    applyWave() {
      const w = this.fx.result.waves[this.fx.step];
      this.cells = w.after;
      this.combo += w.bursts.length;
      this.points += w.bursts.length * w.depth * 100;
      this.best = Math.max(this.best,this.combo);
      this.onWave?.(w);
    }
    undo() {
      if (!this.history.length || (this.scene !== 'play' && this.scene !== 'lost')) return false;
      Object.assign(this,this.history.pop());
      this.fx = null;
      this.scene = 'play';
      this.hint = -1;
      this.toast = '';
      return true;
    }
    assist() {
      if (this.scene !== 'play' || this.endless || this.fx) return false;
      const path = rules.solve(this.cells,this.left,40000);
      this.hint = path ? path[0] : -1;
      this.toast = path ? 'Try the golden ring.' : 'Undo a tap and try again.';
      return true;
    }
    pause() {
      if (this.scene === 'play') this.scene = 'pause';
      else if (this.scene === 'pause') this.scene = 'play';
    }
    tick(dt) {
      if (this.scene !== 'play' || !Number.isFinite(dt) || dt <= 0) return;
      if (this.fx) {
        const f = this.fx;
        f.age += dt;
        while (this.fx && f.age >= this.duration()) {
          f.age -= this.duration();
          if (++f.step === f.result.waves.length) {
            this.fx = null;
            this.settle();
            if (this.endless && f.age > 0) this.tick(f.age);
          } else this.applyWave();
        }
      } else if (this.endless) {
        this.time = Math.max(0,this.time-dt);
        if (this.time === 0) {
          this.scene = 'over';
          this.book.high = Math.max(this.book.high,this.points);
          this.save();
        }
      }
    }
    duration() {
      const w = this.fx.result.waves[this.fx.step];
      return w.rays.length ? 0.235 : w.bursts.length ? 0.28 : 0.095;
    }
    settle() {
      if (!rules.flowers(this.cells)) {
        if (this.endless) {
          this.points += 500;
          this.round++;
          this.time += 8;
          this.resetBoard();
          this.toast = '+8 seconds    /    +500';
        } else {
          this.stars = Math.min(3,1+this.left);
          this.points += this.stars * 250;
          this.book.stars[this.id] = Math.max(this.stars,this.book.stars[this.id]);
          this.book.scores[this.id] = Math.max(this.points,this.book.scores[this.id]);
          this.scene = 'won';
        }
      } else if (this.left === 0) this.scene = 'lost';
      if (this.endless) this.book.high = Math.max(this.book.high,this.points);
      if (this.scene === 'won' || this.endless) this.save();
    }
  }
  return {Session,read,wild,rng};
})();
if (typeof module !== 'undefined') module.exports = Run;
