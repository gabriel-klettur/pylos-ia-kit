// player.mjs - perfect play with the table; timed search when the table cannot be reached.
import {genMoves, decode} from './core.mjs';
import {think} from './engine.mjs';
const resultOf = (v) => {
  if (v === 0) return 0;
  return v & 1 ? 1 : -1;
};
/** Value of each move from the mover's point of view: {result: 1 win | 0 draw | -1 loss, distance} */
export async function analyse(tb, me, op) {
  const buf = [], n = genMoves(me, op, buf), moves = [];
  for (let i = 0; i < n; i += 2) moves.push({move: buf[i], balls: buf[i + 1]});
  const vals =
      await Promise.all(moves.map((m) => tb.value(op, m.balls)));  // value for the rival, who moves next
  return moves.map((m, i) => ({...m, result: resultOf(vals[i]), distance: vals[i] ? vals[i] : Infinity}));
}
/**
 * seen: Set with the positions already left to the rival in this game, written as "op,balls" (op before moving,
 * balls = own balls after moving), so draws do not loop on the same position.
 * Answer: {dest, src, rec, balls, source, result, distance}. result and distance are null without the table;
 * distance is also null in a draw. `error` explains why the table could not be used.
 */
export async function choose(tb, me, op, {seen = new Set(), ms = 1500, random = Math.random} = {}) {
  if (!genMoves(me, op, [])) return null;
  try {
    if (!tb) throw new Error('no table');
    return await fromTable(tb, me, op, seen, random);
  } catch (e) {  // no table, or the connection failed halfway
    const r = think(me, op, ms), error = String(e.message ?? e);
    return {...decode(r.move), balls: r.balls, source: 'search', result: null, distance: null, error};
  }
}
async function fromTable(tb, me, op, seen, random) {
  const list = await analyse(tb, me, op);
  const best = Math.max(...list.map((m) => m.result));
  let c = list.filter((m) => m.result === best);
  if (best === 1) {
    const d = Math.min(...c.map((m) => m.distance));
    c = c.filter((m) => m.distance === d);
  }  // shortest win: always makes progress
  else if (best === -1) {
    const d = Math.max(...c.map((m) => m.distance));
    c = c.filter((m) => m.distance === d);
  }       // longest resistance
  else {  // draw: keep it, avoid repeating, and set the hardest problem (fewest rival replies that hold)
    const fresh = c.filter((m) => !seen.has(op + ',' + m.balls));
    if (fresh.length) c = fresh;
    const hard = await Promise.all(c.map(async (m) => {
      const r = await analyse(tb, op, m.balls);
      return r.filter((x) => x.result >= 0).length / r.length;
    }));
    const h = Math.min(...hard);
    c = c.filter((_, i) => hard[i] === h);
  }
  const m = c[Math.floor(random() * c.length)];
  return {...decode(m.move), balls: m.balls, source: 'table', result: best, distance: best ? m.distance : null};
}
