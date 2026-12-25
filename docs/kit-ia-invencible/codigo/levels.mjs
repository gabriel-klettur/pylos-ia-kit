// levels.mjs - difficulty levels on top of the perfect player.
// `perfect` = probability of playing the table move; the rest of the time a short search moves.
import {genMoves, decode} from './core.mjs';
import {think} from './engine.mjs';
import {choose} from './player.mjs';
export const LEVELS = {
  easy: {perfect: 0, ms: 5, blunder: 0.35},
  medium: {perfect: 0.25, ms: 40, blunder: 0.05},
  hard: {perfect: 0.7, ms: 300, blunder: 0},
  invincible: {perfect: 1, ms: 1500, blunder: 0}
};
/** Same answer as choose(). `level` is a key of LEVELS; unknown levels play perfectly. */
export async function chooseAtLevel(tb, me, op, level = 'invincible', opts = {}) {
  const {perfect, ms, blunder} = LEVELS[level] ?? LEVELS.invincible, random = opts.random ?? Math.random;
  if (perfect >= 1 || random() < perfect) return choose(tb, me, op, {ms, ...opts});
  const buf = [], n = genMoves(me, op, buf);
  if (!n) return null;
  if (random() < blunder) {
    const i = 2 * Math.floor(random() * n / 2);
    return {...decode(buf[i]), balls: buf[i + 1], source: 'random', result: null, distance: null};
  }
  const r = think(me, op, ms);
  return {...decode(r.move), balls: r.balls, source: 'search', result: null, distance: null};
}
