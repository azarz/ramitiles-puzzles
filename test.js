const { isValid, generate, LEVELS } = require('./src/puzzle');
for (const level in LEVELS) {
  const start = Date.now();
  const count = LEVELS[level].depth > 2 ? 10 : 100;
  for (let n = 1; n <= count; n++) {
    const p = generate(level, n);
    const all = [...p.board.flat(), ...p.rack].sort().join();
    if (![...p.board, ...p.solution].every(isValid) || p.solution.flat().sort().join() !== all)
      throw new Error(`${level} ${n}`);
  }
  console.log(level, 'OK', (Date.now() - start) / count, 'ms/puzzle');
}
