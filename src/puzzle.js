// Une tuile est un entier 0..51 : (valeur - 1) * 4 + couleur.
const val = t => (t >> 2) + 1, col = t => t & 3;

function isValid(set) {
  if (set.length < 3) return false;
  const v = set.map(val).sort((a, b) => a - b), c = set.map(col);
  if (v.every(x => x === v[0])) return set.length <= 4 && new Set(c).size === set.length;
  return c.every(x => x === c[0]) && v.every((x, i) => !i || x === v[i - 1] + 1);
}

// Découpe toutes les tuiles en combinaisons valides, ou renvoie null.
function solve(tiles) {
  const n = Array(52).fill(0), dead = new Set();
  tiles.forEach(t => n[t]++);
  function rec() {
    const t = n.findIndex(x => x > 0);
    if (t < 0) return [];
    const key = n.join('');
    if (dead.has(key)) return null;
    const take = set => {
      set.forEach(x => n[x]--);
      const rest = rec();
      set.forEach(x => n[x]++);
      return rest && [set, ...rest];
    };
    // Suites commençant par t (la plus petite tuile restante)
    const run = [t];
    for (let x = t + 4; x < 52 && n[x]; x += 4) {
      run.push(x);
      if (run.length >= 3) { const r = take([...run]); if (r) return r; }
    }
    // Séries de même valeur contenant t
    const o = [1, 2, 3].map(i => t + i).filter(x => val(x) === val(t) && n[x]);
    for (let m = 1; m < 1 << o.length; m++) {
      const g = [t, ...o.filter((_, i) => m & (1 << i))];
      if (g.length >= 3) { const r = take(g); if (r) return r; }
    }
    dead.add(key);
    return null;
  }
  return rec();
}

function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// depth : nombre de combinaisons qu'il ne suffit PAS de réarranger.
const LEVELS = {
  facile: { sets: 5, rack: 2, depth: 0 },
  moyen: { sets: 6, rack: 3, depth: 1 },
  difficile: { sets: 8, rack: 4, depth: 2 },
};

function generate(level, number) {
  const { sets, rack: k, depth } = LEVELS[level];
  const rnd = random(number * 31 + sets);
  const int = x => Math.floor(rnd() * x);
  const shuffle = a => {
    for (let i = a.length - 1; i > 0; i--) { const j = int(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  for (;;) {
    const used = Array(52).fill(0), all = [];
    for (let made = 0; made < sets;) {
      let s;
      if (rnd() < 0.6) {
        const len = 3 + int(3), c = int(4), v = int(14 - len);
        s = Array.from({ length: len }, (_, i) => (v + i) * 4 + c);
      } else {
        const v = int(13);
        s = shuffle([0, 1, 2, 3]).slice(0, 3 + int(2)).map(c => v * 4 + c);
      }
      if (s.every(t => used[t] < 2)) { s.forEach(t => used[t]++); all.push(...s); made++; }
    }
    shuffle(all);
    const rack = all.slice(0, k), board = solve(all.slice(k));
    if (!board) continue;
    if (rack.some(t => board.some(s => isValid([...s, t]))) && depth) continue;
    if (depth >= 1 && board.some(s => solve([...s, ...rack]))) continue;
    if (depth >= 2 && board.some((s, i) => board.slice(i + 1).some(u => solve([...s, ...u, ...rack])))) continue;
    return { board, rack, solution: solve(all) };
  }
}

module.exports = { isValid, solve, generate, LEVELS, val, col };
