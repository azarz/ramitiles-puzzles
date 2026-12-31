// Une tuile est un entier 0..51 : (valeur - 1) * 4 + couleur.
const val = t => (t >> 2) + 1, col = t => t & 3;

function isValid(set) {
  if (set.length < 3) return false;
  const v = set.map(val).sort((a, b) => a - b), c = set.map(col);
  if (v.every(x => x === v[0])) return set.length <= 4 && new Set(c).size === set.length;
  return c.every(x => x === c[0]) && v.every((x, i) => !i || x === v[i - 1] + 1);
}

// Positions impossibles, partagées entre les appels : la recherche est bien plus rapide.
const dead = new Set();

// La tuile t peut-elle faire partie d'au moins une combinaison ?
function usable(n, t) {
  const c = t & 3, first = t - c;
  if (!!n[first] + !!n[first + 1] + !!n[first + 2] + !!n[first + 3] >= 3) return true;
  let len = 1;
  for (let x = t - 4; x >= 0 && n[x]; x -= 4) len++;
  for (let x = t + 4; x < 52 && n[x]; x += 4) len++;
  return len >= 3;
}

// Découpe toutes les tuiles en combinaisons valides, ou renvoie null.
function solve(tiles) {
  const n = Array(52).fill(0);
  if (dead.size > 200000) dead.clear();
  tiles.forEach(t => n[t]++);
  function rec() {
    const t = n.findIndex(x => x > 0);
    if (t < 0) return [];
    const key = n.join('');
    if (dead.has(key)) return null;
    for (let x = t; x < 52; x++) if (n[x] && !usable(n, x)) return null;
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

// Peut-on poser le chevalet en ne réarrangeant que `depth` combinaisons ?
// (Si c'est possible avec moins, ça l'est aussi avec `depth`.)
function reachable(board, tiles, depth, from = 0) {
  if (!depth) return solve(tiles) !== null;
  for (let i = from; i <= board.length - depth; i++)
    if (reachable(board, [...tiles, ...board[i]], depth - 1, i + 1)) return true;
  return false;
}

// depth : nombre de combinaisons qu'il ne suffit PAS de réarranger.
const LEVELS = {
  facile: { sets: 5, rack: 2, depth: 0 },
  moyen: { sets: 6, rack: 3, depth: 1 },
  difficile: { sets: 8, rack: 4, depth: 2 },
  tresDifficile: { sets: 10, rack: 5, depth: 3 },
  extreme: { sets: 11, rack: 5, depth: 4 },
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
    if (depth && reachable(board, rack, depth)) continue;
    return { board, rack, solution: solve(all) };
  }
}

module.exports = { isValid, solve, generate, LEVELS, val, col };
