// Pure, deterministic rules. Classic script modules also work from file://.
const Garden = (() => {
  'use strict';
  const size = 5, thorn = -1;
  const plus = [[1,0],[0,1],[-1,0],[0,-1]];
  const cross = [[1,1],[-1,1],[-1,-1],[1,-1]];
  const tile = {'.':0, '#':thorn, 1:1, 2:2, 3:3, a:5, b:6, c:7};
  const count = v => v > 0 ? v & 3 : 0;
  const flowers = cells => cells.reduce((n,v) => n + (v > 0 ? 1 : 0), 0);

  function parse(map) {
    const rows = map.split('/');
    if (rows.length !== size || rows.some(r => r.length !== size)) throw Error('Garden shape');
    const cells = [...rows.join('')].map(k => tile[k]);
    if (cells.includes(undefined) || !flowers(cells)) throw Error('Garden tile');
    return cells;
  }

  // The source may already be gone. Its petals determine the directions.
  function targets(cells, at, petals = cells[at]) {
    const result = [];
    if (!(petals > 0) || !Number.isInteger(at) || at < 0 || at >= cells.length) return result;
    for (const [dx,dy] of petals > 4 ? cross : plus) {
      let x = at % size + dx, y = Math.floor(at / size) + dy;
      while (x >= 0 && y >= 0 && x < size && y < size) {
        const i = x + size * y;
        if (cells[i]) {
          if (cells[i] !== thorn) result.push(i);
          break;
        }
        x += dx;
        y += dy;
      }
    }
    return result;
  }

  // One wave is atomic. All flowers that open in it vanish before the next
  // rays are cast. Multiple rays hitting the same flower never duplicate it.
  function cascade(board, at, trace = true) {
    if (!Number.isInteger(at) || at < 0 || at >= board.length || board[at] <= 0) return null;
    const cells = board.slice(), waves = [];
    let hits = new Map([[at,1]]), opened = 0, score = 0, depth = 0;
    while (hits.size) {
      const before = trace ? cells.slice() : null, bursts = [], rays = [];
      for (const [i,n] of hits) {
        if (count(cells[i]) <= n) {
          bursts.push([i,cells[i]]);
          cells[i] = 0;
        } else cells[i] -= n;
      }
      const next = new Map();
      for (const [i,v] of bursts) {
        for (const j of targets(cells,i,v)) {
          next.set(j,(next.get(j) || 0) + 1);
          if (trace) rays.push([i,j]);
        }
      }
      opened += bursts.length;
      if (bursts.length) depth++;
      score += bursts.length * depth * 100;
      if (trace) waves.push({before, after:cells.slice(), bursts, hits:[...hits.keys()], rays, depth});
      hits = next;
    }
    return {cells,waves,opened,depth,score};
  }

  // Iterative deepening provides a shortest witness. The cache is per call.
  function solve(cells, limit, budget = Infinity) {
    const dead = new Map();
    let nodes = 0;
    function visit(board, left) {
      if (!flowers(board)) return [];
      if (left <= 0 || ++nodes > budget) return null;
      const key = board.join('');
      if ((dead.get(key) || 0) >= left) return null;
      const choices = [];
      for (let i=0; i<board.length; i++) {
        if (board[i] > 0) choices.push([i,cascade(board,i,false)]);
      }
      choices.sort((a,b) => b[1].opened - a[1].opened);
      for (const [i,choice] of choices) {
        const tail = visit(choice.cells,left-1);
        if (tail) return [i,...tail];
        if (nodes > budget) return null;
      }
      dead.set(key,left);
      return null;
    }
    for (let depth=0; depth<=limit && nodes<=budget; depth++) {
      const route = visit(cells,depth);
      if (route) return route;
    }
    return null;
  }

  const designs = [
    ['First Light', '..1../..1../.112./..1../..1..', 'Tap away the pearls to burst every flower.'],
    ['Twin Bells', '.2.2./...../.1.1./...../.2.2.', 'Each tap takes one pearl. Empty blooms burst.'],
    ['Dewfall', '..2../.121./1.1.2/.121./..2..', 'Two sparks can strike one flower together.'],
    ['Still Water', '1.2.2/...../2.#.1/...../2.2.1', 'Thorns stop pollen. Go around them.'],
    ['Split Reed', '2.#.2/1...2/..1../2...1/2.#.1', 'A gap lets each spark fly farther.'],
    ['Foxglove', '2.1.2/.2.1./1.#.1/.1.2./3.1.1', 'A burst skips flowers that just opened.'],
    ['Star Silk', 'a...a/.2.2./..a../.2.1./a...a', 'Mint flowers send sparks diagonally.'],
    ['Afterglow', '2.b.1/.a.1./..#../.2.a./1.b.2', 'Follow the long petals to read each path.'],
    ['Night Tide', '1.3.a/.b.2./2.#.1/.1.a./a.3.2', 'A pearl saved now may catch two sparks later.'],
    ['Briar Gate', '2a#b2/.2.2./1.#.2/.b.2./2a#12', 'Thorns block diagonal paths too.'],
    ['Moon Veil', 'a.2.b/11#2a/.b.1./b2#21/a.2.a', 'Meet in the middle to break the veil.'],
    ['Daybreak', '2b1b1/.2#2./a.3.a/.1#1./2b1b2', 'Let the last flowers greet the dawn.']
  ];
  const levels = designs.map(([name,map,tip],i) => ({name,map,tip,cells:parse(map),par:[1,2,2,3,3,4,3,4,4,5,5,6][i],id:i}));
  return {size,thorn,count,flowers,parse,targets,cascade,solve,levels};
})();
if (typeof module !== 'undefined') module.exports = Garden;
