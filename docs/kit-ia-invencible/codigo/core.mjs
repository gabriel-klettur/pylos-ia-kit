// core.mjs - Pylos rules on 30-bit masks. No dependencies.
// Cells: 0..15 level 0 (row*4+col), 16..24 level 1 (row*3+col), 25..28 level 2 (row*2+col), 29 top.
// A position is (me, op): balls of the side to move and of the opponent. reserve = 15 - popcount.
// A move is an integer: dest | (src+1)<<5 | (rec1+1)<<10 | (rec2+1)<<15   (0 in a field = none)
export const TOP = 29, FULL_SIDE = 15;
export const cell = (l, r, c) =>
    (l === 0     ? r * 4 + c :
         l === 1 ? 16 + r * 3 + c :
         l === 2 ? 25 + r * 2 + c :
                   29);
export const LEVEL = new Int8Array(30), SUP = new Int32Array(30),
             PATTERNS = Array.from({length: 30}, () => []);
/**
 * Rule switches. `second`: 0 official, 1 only one ball if just one was free at the start, 2 both free from
 * the start.
 */
export const STANDARD = {
  squares: true,
  lines: true,
  zeroLoses: true,
  second: 0,
  optional: false
};
export const RULES = {...STANDARD};
/** Fills in the missing switches with the standard ones. Throws on a misspelled switch. */
export function fullRules(r = {}) {
  for (const k of Object.keys(r))
    if (!(k in STANDARD)) throw new Error(`unknown rule "${k}"`);
  return {...STANDARD, ...r};
}
export const sameRules = (a, b) => Object.keys(STANDARD).every((k) => fullRules(a)[k] === fullRules(b)[k]);
for (let l = 0; l < 4; l++)
  for (let r = 0; r < 4 - l; r++)
    for (let c = 0; c < 4 - l; c++) {
      const i = cell(l, r, c);
      LEVEL[i] = l;
      if (l)
        SUP[i] = (1 << cell(l - 1, r, c)) | (1 << cell(l - 1, r + 1, c)) | (1 << cell(l - 1, r, c + 1)) |
            (1 << cell(l - 1, r + 1, c + 1));
    }
export function setRules(r) {
  Object.assign(RULES, r);
  for (const p of PATTERNS) p.length = 0;
  const add = (m) => {
    for (let i = 0; i < 30; i++)
      if ((m >> i) & 1) PATTERNS[i].push(m);
  };
  if (RULES.squares)
    for (let l = 0; l < 3; l++)
      for (let r = 0; r + 1 < 4 - l; r++)
        for (let c = 0; c + 1 < 4 - l; c++)
          add((1 << cell(l, r, c)) | (1 << cell(l, r + 1, c)) | (1 << cell(l, r, c + 1)) |
              (1 << cell(l, r + 1, c + 1)));
  if (RULES.lines)
    for (let l = 0; l < 2; l++)
      for (let r = 0; r < 4 - l; r++) {
        let a = 0, b = 0;
        for (let c = 0; c < 4 - l; c++) {
          a |= 1 << cell(l, r, c);
          b |= 1 << cell(l, c, r);
        }
        add(a);
        add(b);
      }
}
setRules({});
export const popc = (x) => {
  x -= (x >>> 1) & 0x55555555;
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return Math.imul((x + (x >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24;
};
const ctz = (x) => 31 - Math.clz32(x & -x);
/** Cells that hold something above them: those balls cannot move nor be recovered. */
export function locked(occ) {
  let k = 0;
  for (let u = occ & 0x3fff0000; u; u &= u - 1) k |= SUP[ctz(u)];
  return k;
}
/** Empty cells that can receive a ball. */
export function available(occ) {
  const l0 = occ & 0xffff, q0 = l0 & (l0 >> 1) & (l0 >> 4) & (l0 >> 5), l1 = (occ >> 16) & 0x1ff,
        q1 = l1 & (l1 >> 1) & (l1 >> 3) & (l1 >> 4);
  const a1 = (q0 & 7) | (((q0 >> 4) & 7) << 3) | (((q0 >> 8) & 7) << 6),
        a2 = (q1 & 3) | (((q1 >> 3) & 3) << 2);
  return (0xffff | (a1 << 16) | (a2 << 25) | (((occ >> 25) & 15) === 15 ? 1 << 29 : 0)) & ~occ;
}
export function makesPattern(balls, dest) {
  const p = PATTERNS[dest];
  for (let i = 0; i < p.length; i++)
    if ((balls & p[i]) === p[i]) return true;
  return false;
}
/**
 * Writes legal moves into `out` (move, resulting mover balls, ...) and returns how many numbers were
 * written.
 */
export function genMoves(me, op, out) {
  const occ = me | op, av = available(occ);
  let n = 0;
  const mine = popc(me);
  const after = (balls, dest, base) => {
    if (!makesPattern(balls, dest)) {
      out[n++] = base;
      out[n++] = balls;
      return;
    }
    if (RULES.optional) {
      out[n++] = base;
      out[n++] = balls;
    }
    const o = balls | op, free = balls & ~locked(o);  // recover 1 or 2 balls
    for (let a = free; a; a &= a - 1) {
      const r1 = a & -a, i = ctz(r1), b1 = balls ^ r1, o1 = o ^ r1;
      out[n++] = base | ((i + 1) << 10);
      out[n++] = b1;
      const f1 = b1 & ~locked(o1);
      let second = f1 & free & ~(r1 | (r1 - 1));
      if (RULES.second === 0 || (RULES.second === 1 && free !== r1)) second |= f1 & ~free;
      for (let t = second; t; t &= t - 1) {
        const r2 = t & -t;
        out[n++] = base | ((i + 1) << 10) | ((ctz(r2) + 1) << 15);
        out[n++] = b1 ^ r2;
      }
    }
  };
  if (mine < FULL_SIDE)
    for (let a = av; a; a &= a - 1) {
      const d = ctz(a);
      after(me | (1 << d), d, d);
    }
  else if (RULES.zeroLoses)
    return 0;
  for (let s = me & ~locked(occ) & 0x01ffffff; s; s &= s - 1) {
    const sb = s & -s, si = ctz(sb), occ1 = occ ^ sb;
    for (let a = av & (LEVEL[si] === 0 ? 0x3fff0000 : 0x3e000000); a; a &= a - 1) {
      const d = ctz(a);
      if ((occ1 & SUP[d]) === SUP[d]) after((me ^ sb) | (1 << d), d, d | ((si + 1) << 5));
    }
  }
  return n;
}
export const decode = (m) => ({
  dest: m & 31,
  src: ((m >> 5) & 31) - 1,
  rec: [((m >> 10) & 31) - 1, ((m >> 15) & 31) - 1].filter((x) => x >= 0)
});
/** Number of leaf positions after `depth` plies. Use it to compare two implementations. */
export function perft(me, op, depth) {
  if (!depth) return 1;
  if ((op >> TOP) & 1) return 0;
  const buf = [];
  const n = genMoves(me, op, buf);
  if (depth === 1) return n / 2;
  let t = 0;
  for (let i = 0; i < n; i += 2) t += perft(op, buf[i + 1], depth - 1);
  return t;
}
