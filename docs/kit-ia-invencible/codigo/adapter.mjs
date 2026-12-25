// adapter.mjs - translates between "board as a grid" and the two masks used by the AI.
import {cell, popc} from './core.mjs';
/** getCell(level,row,col) must return the owner of the ball or null. */
export function toMasks(getCell, sideToMove) {
  let me = 0, op = 0;
  for (let l = 0; l < 4; l++)
    for (let r = 0; r < 4 - l; r++)
      for (let c = 0; c < 4 - l; c++) {
        const v = getCell(l, r, c);
        if (v === null || v === undefined) continue;
        if (v === sideToMove)
          me |= 1 << cell(l, r, c);
        else
          op |= 1 << cell(l, r, c);
      }
  return {me, op};
}
export function toCoords(i) {
  if (i < 16) return {level: 0, row: i >> 2, col: i & 3};
  if (i < 25) return {level: 1, row: Math.floor((i - 16) / 3), col: (i - 16) % 3};
  if (i < 29) return {level: 2, row: (i - 25) >> 1, col: (i - 25) & 1};
  return {level: 3, row: 0, col: 0};
}
export const reserveOf = (mask) => 15 - popc(mask);
/**
 * Turns an AI answer into what a UI needs. `recover` must be applied IN ORDER: the second ball may only be
 * free after the first.
 */
export const toUiMove = (m) => ({
  kind: m.src >= 0 ? 'lift' : 'place',
  src: m.src >= 0 ? toCoords(m.src) : undefined,
  dest: toCoords(m.dest),
  recover: m.rec.map(toCoords)
});
