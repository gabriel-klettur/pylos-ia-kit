// node compare-rules.mjs ./my-adapter.mjs [auto|'{"second":1}'] [positions=20000]
//   auto (default): finds out which variant of the kit YOUR game plays and prints the solver options for it.
//   with rules:     checks your game against exactly those rules. "different" must be 0.
// The adapter exports results(me, op), sync or async: an array with the balls of the side to move after EVERY
// legal turn, recoveries included; empty when that side cannot play or has already lost. Everything is a 30-bit
// mask (see 1-REGLAS-Y-MODELO.md). Start from plantilla-adaptador.mjs. If the rules are in TypeScript, use
// "npx tsx" instead of "node".
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {genMoves, setRules, popc, STANDARD, fullRules} from './core.mjs';
import {toCoords} from './adapter.mjs';
const [file, wanted = 'auto', count = '20000'] = process.argv.slice(2);
const {results} = await import(pathToFileURL(path.resolve(file)).href);
const fixed = wanted === 'auto' ? null : fullRules(JSON.parse(wanted));

const kit = (rules, me, op) => {
  setRules(rules);
  const b = [], n = genMoves(me, op, b), s = new Set();
  for (let i = 1; i < n; i += 2) s.add(b[i]);
  return s;
};
const same = (a, b) => {
  if (a.size !== b.size) return false;
  for (const x of a)
    if (!b.has(x)) return false;
  return true;
};
const cells = (m) => {
  const r = [];
  for (let i = 0; i < 30; i++)
    if ((m >> i) & 1) r.push(Object.values(toCoords(i)).join(''));
  return r.join(' ') || '-';
};

// ---- 1. Positions: random games, plus rare cases looked for on purpose. Random games alone almost never show
// the difference between some variants.
const WIDE = {...STANDARD, zeroLoses: false, optional: true};
const RARE = {
  'empty reserve but a ball can be lifted': (me, op) => popc(me) === 15 && kit(WIDE, me, op).size > 0,
  'only one free ball when the figure is made': (me, op) =>
      !same(kit(STANDARD, me, op), kit({...STANDARD, second: 1}, me, op)),
  'second ball freed by the first': (me, op) =>
      !same(kit(STANDARD, me, op), kit({...STANDARD, second: 2}, me, op))
};
const EACH = 300, pool = new Map(), rare = Object.fromEntries(Object.keys(RARE).map((k) => [k, 0]));
let s = 4242;
const rnd = () => {  // mulberry32
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};
const t0 = Date.now();
while (Date.now() - t0 < 60000) {
  const general = pool.size < +count, missing = Object.keys(RARE).filter((k) => rare[k] < EACH);
  if (!general && !missing.length) break;
  let me = 0, op = 0;
  const greedy = rnd();  // some games keep as many balls as possible on the board, to empty the reserves
  for (let ply = 0; ply < 80; ply++) {
    if ((op >> 29) & 1 || popc(me | op) >= 30) break;
    const key = me + ',' + op;
    if (!pool.has(key)) {
      const kinds = missing.filter((k) => RARE[k](me, op));
      for (const k of kinds) rare[k]++;
      if (kinds.length || (general && pool.size < +count)) pool.set(key, [me, op]);
    }
    setRules(WIDE);
    const b = [], n = genMoves(me, op, b);
    if (!n) break;
    let i = 1 + 2 * Math.floor(rnd() * n / 2);
    if (rnd() < greedy)
      for (let k = 0; k < 6; k++) {
        const j = 1 + 2 * Math.floor(rnd() * n / 2);
        if (popc(b[j]) > popc(b[i])) i = j;
      }
    [me, op] = [op, b[i]];
  }
}
for (const [k, v] of Object.entries(rare)) {
  console.log(`rare case "${k}": ${v} positions`);
  if (v < 30) console.log('  WARNING: too few, the answer may be wrong. Use more positions.');
}

// ---- 2. Ask your game. Its own log messages are silenced.
const cases = [], keep = {log: console.log, info: console.info, debug: console.debug};
console.log = console.info = console.debug = () => {};
try {
  let last = Date.now();
  for (const [me, op] of pool.values()) {
    cases.push([me, op, new Set(await results(me, op))]);
    if (Date.now() - last > 5000) {
      last = Date.now();
      process.stderr.write(`asking your game... ${Math.round(100 * cases.length / pool.size)} %\n`);
    }
  }
} finally {
  Object.assign(console, keep);
}
const differences = (rules) => cases.filter(([me, op, theirs]) => !same(kit(rules, me, op), theirs));
const show = (rules, list) => {
  for (const [me, op, t] of list.slice(0, 3)) {
    const a = kit(rules, me, op), lacks = [...a].filter((x) => !t.has(x)), adds = [...t].filter((x) => !a.has(x));
    console.log(
        `DIFFERENT (cells are level-row-col)\n  side to move: ${cells(me)}\n  opponent:     ${cells(op)}\n` +
        `  your game lacks: ${lacks.slice(0, 3).map(cells).join(' | ') || 'nothing'}\n` +
        `  your game adds:  ${adds.slice(0, 3).map(cells).join(' | ') || 'nothing'}`);
  }
};
const short = (r) => JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k, v]) => STANDARD[k] !== v)));
const solver = (r) => [!r.squares ? '--children' : !r.lines ? '--no-lines' : '', r.zeroLoses ? '' : '--zero-can-lift',
                       r.second ? `--second-${r.second}` : '', r.optional ? '--optional' : '']
                          .filter(Boolean)
                          .join(' ') || '(none)';

// ---- 3. Verdict.
if (fixed) {
  const d = differences(fixed);
  show(fixed, d);
  console.log(`rules ${short(fixed)}\npositions ${cases.length}, different ${d.length}`);
  process.exitCode = d.length ? 1 : 0;
} else {
  const variants = [];
  for (const zeroLoses of [true, false]) {
    variants.push({...STANDARD, squares: false, lines: false, zeroLoses});
    for (const lines of [true, false])
      for (const second of [0, 1, 2])
        for (const optional of [false, true]) variants.push({squares: true, lines, zeroLoses, second, optional});
  }
  const ranked = variants.map((r) => ({r, n: differences(r).length})).sort((a, b) => a.n - b.n);
  const hits = ranked.filter((x) => x.n === 0);
  console.log(`positions ${cases.length}, variants tried ${variants.length}`);
  if (hits.length === 1)
    console.log(`YOUR GAME PLAYS: ${short(hits[0].r)}\nsolver options:  ${solver(hits[0].r)}`);
  else if (hits.length)
    console.log(`NOT CLEAR, several variants match: ${hits.map((x) => short(x.r)).join(' ')}`);
  else {
    show(ranked[0].r, differences(ranked[0].r));
    console.log(
        `NO VARIANT MATCHES. Closest: ` +
        ranked.slice(0, 3).map((x) => `${short(x.r)} (${x.n} different)`).join(', '));
  }
  process.exitCode = hits.length === 1 ? 0 : 1;
}
