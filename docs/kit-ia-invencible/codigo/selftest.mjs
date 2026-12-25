// node selftest.mjs [PACKED_DIR | http://host/packed | TABLE.bin]   Everything must print OK.
import {genMoves, perft, setRules, sameRules, RULES} from './core.mjs';
import {positionIndex, tableSize} from './index.mjs';
import {think} from './engine.mjs';
import {toMasks, toCoords} from './adapter.mjs';
import {openTable} from './open-table.mjs';
import {choose} from './player.mjs';
let bad = 0;
const check = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) bad++;
  console.log(
      ok ? 'OK  ' : 'FAIL', name, ok ? '' : `got ${JSON.stringify(got)} want ${JSON.stringify(want)}`);
};
// me, op, then perft(1), perft(2) for second=0, 1, 2, then table value (rules: squares + lines, zeroLoses,
// second=0)
const G = [
  [20457534, 444353, 24, 450, 24, 447, 22, 379, 14], [3600, 32966, 24, 1092, 24, 1092, 24, 1092, 0],
  [541, 30080, 35, 1278, 35, 1278, 35, 1278, 30], [306832, 2097516, 31, 597, 31, 597, 31, 591, 42],
  [4145, 2182, 24, 239, 24, 239, 24, 239, 38], [45420, 5246594, 21, 195, 21, 195, 21, 195, 24],
  [625, 118790, 23, 646, 23, 646, 23, 626, 33], [4217618, 17343532, 11, 81, 11, 81, 10, 71, 23],
  [594088, 41815, 47, 914, 47, 914, 44, 832, 20], [5890, 1048689, 31, 674, 31, 674, 31, 603, 30],
  [8976, 18596, 23, 222, 23, 222, 23, 222, 43], [25171730, 4253888, 35, 721, 35, 721, 35, 711, 22],
  [4239618, 1768, 20, 1382, 20, 1382, 17, 1105, 34], [10519456, 16804932, 23, 209, 23, 209, 21, 174, 24]
];
check(
    'perft from the empty board', [1, 2, 3, 4, 5].map((d) => perft(0, 0, d)), [16, 240, 3360, 43680, 524376]);
for (const second of [0, 1, 2]) {
  setRules({second});
  check(
      `perft with recoveries, second=${second}`, G.map((g) => [perft(g[0], g[1], 1), perft(g[0], g[1], 2)]),
      G.map((g) => [g[2 + 2 * second], g[3 + 2 * second]]));
}
setRules({second: 0});
check('table size', tableSize(), 2102741049);
check('index of the empty board', positionIndex(0, 0), 0);
{
  const grid = (l, r, c) => ({
    '0,1,2': 'A', '1,2,0': 'B', '2,1,1': 'A', '3,0,0': 'B'
  }[[l, r, c]] ?? null);
  const m = toMasks(grid, 'A');
  check('adapter masks', [m.me, m.op], [(1 << 6) | (1 << 28), (1 << 22) | (1 << 29)]);
  check(
      'adapter coords', [6, 22, 28, 29].map((i) => Object.values(toCoords(i)).join()),
      ['0,1,2', '1,2,0', '2,1,1', '3,0,0']);
}
{
  let legal = true;
  for (const g of G) {
    const b = [];
    const n = genMoves(g[0], g[1], b);
    const r = think(g[0], g[1], 60);
    let ok = false;
    for (let i = 1; i < n; i += 2)
      if (b[i] === r.balls) ok = true;
    legal &&= ok;
  }
  check('fallback engine returns legal moves', legal, true);
}
const src = process.argv[2], tb = src ? await openTable(src) : null;
if (tb && !sameRules(RULES, {}))
  console.log(`--   this table uses other rules, ${JSON.stringify(RULES)}: check it with verify.mjs`);
else if (tb) {
  check('table values', await Promise.all(G.map((g) => tb.value(g[0], g[1]))), G.map((g) => g[8]));
  const first = [];
  for (let c = 0; c < 16; c++) first.push(await tb.value(0, 1 << c));
  check(
      'first moves (0 = draw, 50 = rival wins in 49)', first,
      [0, 50, 50, 0, 50, 0, 0, 50, 50, 0, 0, 50, 0, 50, 50, 0]);
  const kept = [];
  for (const g of G.filter((x) => x[8] && x[8] % 2 === 0)) {
    const m = await choose(tb, g[0], g[1]);
    kept.push(await tb.value(g[1], m.balls) === g[8] - 1);
  }
  check('perfect player wins one ply faster every move', kept.every(Boolean), true);
}
console.log(bad ? `${bad} FAILED` : 'ALL OK');
process.exitCode = bad ? 1 : 0;
tb?.close();
