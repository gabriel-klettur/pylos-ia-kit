// node match.mjs PACKED_DIR|URL [GAMES=40] [random|search|mixed] - perfect player against weaker opponents
import {openTable} from './open-table.mjs';
import {choose} from './player.mjs';
import {genMoves} from './core.mjs';
import {think} from './engine.mjs';
const [dir, games = '40', rival = 'mixed'] = process.argv.slice(2);
const tb = await openTable(dir);
let s = 12345;
const rnd = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 2 ** 32;
const out = {
  first: {win: 0, draw: 0, loss: 0},
  second: {win: 0, draw: 0, loss: 0}
};
const t0 = performance.now();
let worst = 0, moves = 0, longest = 0;
for (let g = 0; g < +games; g++) {
  const ai = g % 2;
  let me = 0, op = 0, ply = 0, res = null;
  const seen = new Set(), smart = rival === 'search' || (rival === 'mixed' && g % 4 >= 2);
  for (; ply < 240; ply++) {
    const buf = [], n = genMoves(me, op, buf);
    if ((op >> 29) & 1 || !n) {
      res = (ply % 2 === ai) ? 'loss' : 'win';
      break;
    }
    let balls;
    if (ply % 2 === ai) {
      const t = performance.now(), m = await choose(tb, me, op, {seen, random: rnd});
      if (m.source !== 'table') throw new Error('table not used');
      worst = Math.max(worst, performance.now() - t);
      moves++;
      balls = m.balls;
      seen.add(op + ',' + balls);
    } else
      balls = smart ? think(me, op, 60).balls : buf[1 + 2 * Math.floor(rnd() * n / 2)];
    [me, op] = [op, balls];
  }
  out[ai ? 'second' : 'first'][res ?? 'draw']++;
  longest = Math.max(longest, ply);
}
console.log(
    `rival=${rival}`, JSON.stringify(out),
    `moves ${moves}, worst move ${worst.toFixed(0)} ms, longest game ${longest} plies, ${
        (tb.bytes / 1e6).toFixed(1)} MB in ${tb.requests} requests, ${
        ((performance.now() - t0) / 1000).toFixed(0)} s`);
tb.close();
