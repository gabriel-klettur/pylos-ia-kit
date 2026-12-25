// plantilla-adaptador.mjs - copy it, fill in part 1 with YOUR game's own rule functions, leave part 2 alone.
// Used by:  node compare-rules.mjs ./my-copy.mjs
// The balls of the side to move belong to 'me' and the others to 'op'. Fix the import path after copying.
import {toMasks} from './adapter.mjs';

// ---- 1. Fill in. "state" is whatever your game uses. Never write new rules here: call the ones you have. ----
const todo = (name) => () => {
  throw new Error(`fill in ${name}() with your game's code`);
};
const game = {
  // (me, op) -> state with those balls on the board, 'me' to move, reserve = 15 - balls on the board
  create: todo('create'),
  // (state, level, row, col) -> 'me' | 'op' | null
  owner: todo('owner'),
  // (state) -> true when the side to move has already lost or cannot play
  lost: todo('lost'),
  // (state) -> list of states, one per legal placement from the reserve (before recovering)
  placements: todo('placements'),
  // (state) -> list of states, one per legal lift (before recovering)
  lifts: todo('lifts'),
  // (state) -> true while the player who just moved may still take balls back
  canRecover: todo('canRecover'),
  // (state) -> true when that player is allowed to stop taking balls back now
  canStop: todo('canStop'),
  // (state) -> list of states, one per ball that can be taken back now
  recoveries: todo('recoveries')
};

// ---- 2. Do not change. ----
export function results(me, op) {
  const start = game.create(me, op), out = new Set();
  if (game.lost(start)) return [];
  const close = (s) => {
    const more = game.canRecover(s);
    if (!more || game.canStop(s)) out.add(toMasks((l, r, c) => game.owner(s, l, r, c), 'me').me);
    if (more) game.recoveries(s).forEach(close);
  };
  game.placements(start).forEach(close);
  game.lifts(start).forEach(close);
  return [...out];
}
