// index.mjs - maps a position to its byte number in the table. Must match pylos_solver.cpp exactly.
import {cell, SUP, popc} from './core.mjs';
const PERM = Array.from({length: 8}, () => new Int32Array(30)),
      C = Array.from({length: 31}, () => new Float64Array(31));
for (let s = 0; s < 8; s++)
  for (let l = 0; l < 4; l++) {
    const z = 4 - l;
    for (let r = 0; r < z; r++)
      for (let c = 0; c < z; c++) {
        let a = r, b = c;
        if (s & 4) [a, b] = [b, a];
        for (let q = 0; q < (s & 3); q++) {
          const t = a;
          a = b;
          b = z - 1 - t;
        }
        PERM[s][cell(l, r, c)] = cell(l, a, b);
      }
  }
for (let n = 0; n <= 30; n++) {
  C[n][0] = 1;
  for (let k = 1; k <= 30; k++) C[n][k] = n ? C[n - 1][k - 1] + C[n - 1][k] : 0;
}
// colourings of n balls are grouped by how many belong to the side to move (max 15 per side)
const KOFF = Array.from({length: 31}, (_, n) => {
  const a = new Float64Array(17);
  let o = 0;
  for (let k = 0; k <= 15; k++) {
    a[k] = o;
    if (k <= n && n - k <= 15) o += C[n][k];
  }
  a[16] = o;
  return a;
});
const applySym = (s, m) => {
  let o = 0;
  for (let t = m; t; t &= t - 1) o |= 1 << PERM[s][31 - Math.clz32(t & -t)];
  return o;
};
function canonical(occ) {
  let best = Infinity, bs = 0;
  for (let s = 0; s < 8; s++) {
    const t = applySym(s, occ);
    if (t < best) {
      best = t;
      bs = s;
    }
  }
  return [best, bs];
}
let offsets = null, total = 0;
function build() {  // canonical shapes sorted by (number of balls, mask)
  const list = [];
  const isCanon = (o) => {
    for (let s = 1; s < 8; s++)
      if (applySym(s, o) < o) return false;
    return true;
  };
  for (let a = 0; a < 65536; a++) {
    if (!isCanon(a)) continue;
    let v1 = 0;
    for (let i = 16; i < 25; i++)
      if ((a & SUP[i]) === SUP[i]) v1 |= 1 << i;
    for (let b = v1;; b = (b - 1) & v1) {
      let v2 = 0;
      for (let i = 25; i < 29; i++)
        if ((b & SUP[i]) === SUP[i]) v2 |= 1 << i;
      for (let c = v2;; c = (c - 1) & v2) {
        list.push(a | b | c);
        if (!c) break;
      }
      if (!b) break;
    }
  }
  const all = new Set(list.map((o) => canonical(o)[0]));
  offsets = new Map();
  let o = 0;
  for (const s of [...all].sort((x, y) => popc(x) - popc(y) || x - y)) {
    offsets.set(s, o);
    const n = popc(s);
    if (n < 29) o += KOFF[n][16];
  }
  total = o;
}
export function tableSize() {
  if (!offsets) build();
  return total;
}
export function positionIndex(me, op) {
  if (!offsets) build();
  const occ = me | op, [can, s] = canonical(occ), m = applySym(s, me), n = popc(occ);
  let r = 0, j = 0, p = 0;
  for (let t = can; t; t &= t - 1, p++)
    if (m & t & -t) r += C[p][++j];
  return offsets.get(can) + KOFF[n][j] + r;
}
