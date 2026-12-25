// node verify.mjs PACKED_DIR|http://host/packed|TABLE.bin ['{"lines":false}'] [positions] [seed=1]
// Checks that a table really belongs to a set of rules: the value of a position must follow from its children.
// "inconsistent" must be 0. A packed table knows its own rules; for a TABLE.bin write the ones used to solve it.
// Default: 20000 positions from a TABLE.bin, 300 from a packed table (about 15 s).
import {genMoves, popc, RULES} from './core.mjs';
import {openTable} from './open-table.mjs';
const [src, rules, given, seed = '1'] = process.argv.slice(2), tb = await openTable(src, rules),
                           count = given ?? (tb.packed ? 300 : 20000);
/** Value of a position computed from the values of its children. */
async function fromChildren(me, op) {
  const b = [], n = genMoves(me, op, b);
  if (!n) return 1;  // no legal move: the side to move has lost
  let win = 0, loss = 0, draw = false;
  for (let i = 1; i < n; i += 2) {
    const v = await tb.value(op, b[i]);
    if (v === 0)
      draw = true;
    else if (v & 1)
      win = win ? Math.min(win, v + 1) : v + 1;  // the rival is lost: we win one ply later
    else
      loss = Math.max(loss, v + 1);
  }
  return win || (draw ? 0 : loss);
}
let s = +seed * 7919;
const rnd = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 2 ** 32;
let done = 0, bad = 0, example = null;
const kinds = {win: 0, draw: 0, loss: 0};
while (done < +count) {
  let me = 0, op = 0;
  for (let ply = 0; ply < 60 && done < +count; ply++) {
    if ((op >> 29) & 1 || popc(me | op) >= 29) break;
    const got = await tb.value(me, op), want = await fromChildren(me, op);
    done++;
    kinds[got === 0 ? 'draw' : got & 1 ? 'loss' : 'win']++;
    if (got !== want) {
      bad++;
      example ??= {me, op, got, want};
    }
    const b = [], n = genMoves(me, op, b);
    if (!n) break;
    [me, op] = [op, b[1 + 2 * Math.floor(rnd() * n / 2)]];
  }
}
const v0 = await tb.value(0, 0);
console.log(
    `rules ${JSON.stringify(RULES)}\npositions ${done}, inconsistent ${bad}`, JSON.stringify(kinds),
    '\nempty board:', v0 === 0 ? 'DRAW' : `first player ${v0 & 1 ? 'LOSES' : 'WINS'} in ${v0 - 1} plies`);
if (example) console.log('first bad position', JSON.stringify(example));
process.exitCode = bad ? 1 : 0;
tb.close();
