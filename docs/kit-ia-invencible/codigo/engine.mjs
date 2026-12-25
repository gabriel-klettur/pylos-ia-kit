// engine.mjs - fallback search used when no tablebase is available. Negamax + PVS + TT + iterative deepening.
import {genMoves, popc, locked, available, makesPattern, LEVEL, PATTERNS, TOP} from './core.mjs';
export const WIN = 30000,
             WIN_BOUND = 29000;  // WIN - ply: faster wins score higher, slower losses score higher
const BITS = 20, SIZE = 1 << BITS, MASK = SIZE - 1, EXACT = 1, LOWER = 2, UPPER = 3;
const kMe = new Int32Array(SIZE), kOp = new Int32Array(SIZE), tMove = new Int32Array(SIZE),
      tScore = new Int16Array(SIZE), tDepth = new Int8Array(SIZE), tFlag = new Uint8Array(SIZE);
const hashOf = (me, op) => {
  let h = Math.imul(me ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(op + 0x7f4a7c15, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  return (h ^ (h >>> 13)) & MASK;
};
const history = new Int32Array(32 * 32), buffers = Array.from({length: 128}, () => new Int32Array(4096)),
      orders = Array.from({length: 128}, () => new Int32Array(2048));
let nodes = 0, deadline = 0, stopped = false;
const pathMe = new Int32Array(256), pathOp = new Int32Array(256);
/** Static score for the side to move. Every ball saved is what decides the game. */
export function evaluate(me, op) {
  const occ = me | op, lk = locked(occ), av = available(occ);
  let s = 100 * (popc(op) - popc(me)) + 12;
  const threat = (a, b) => {
    let t = 0;
    for (let x = av; x; x &= x - 1) {
      const d = 31 - Math.clz32(x & -x);
      if (makesPattern(a | (1 << d), d)) t++;
    }
    return t;
  };
  const tm = threat(me), to = threat(op);
  if (tm) s += 90 + 10 * tm;
  if (to) s -= 25 + 20 * to;
  return s + 6 * (popc(me & ~lk) - popc(op & ~lk)) + 3 * (popc(me & 0x3fff0000) - popc(op & 0x3fff0000));
}
function search(me, op, depth, alpha, beta, ply) {
  nodes++;
  if ((nodes & 1023) === 0 && performance.now() > deadline) stopped = true;
  if (stopped) return 0;
  if ((op >> TOP) & 1) return -(WIN - ply);
  for (let i = ply - 2; i >= 0; i -= 2)
    if (pathMe[i] === me && pathOp[i] === op) return 0;  // repetition on the current line
  pathMe[ply] = me;
  pathOp[ply] = op;
  const h = hashOf(me, op);
  let hm = 0;
  if (tFlag[h] && kMe[h] === me && kOp[h] === op) {
    hm = tMove[h];
    if (tDepth[h] >= depth && ply) {
      let v = tScore[h];
      if (v > WIN_BOUND)
        v -= ply;
      else if (v < -WIN_BOUND)
        v += ply;
      const f = tFlag[h];
      if (f === EXACT || (f === LOWER && v >= beta) || (f === UPPER && v <= alpha)) return v;
    }
  }
  const buf = buffers[ply], n = genMoves(me, op, buf);
  if (n === 0) return -(WIN - ply);
  if (depth <= 0 || ply > 120) {  // quiescence: only moves that recover balls
    let best = evaluate(me, op);
    if (best >= beta || depth <= -4) return best;
    if (best > alpha) alpha = best;
    for (let i = 0; i < n; i += 2) {
      if (!(buf[i] >> 15)) continue;
      const v = -search(op, buf[i + 1], depth - 1, -beta, -alpha, ply + 1);
      if (stopped) return 0;
      if (v > best) {
        best = v;
        if (v > alpha) alpha = v;
        if (v >= beta) break;
      }
    }
    return best;
  }
  const ord = orders[ply], cnt = n >> 1;
  for (let i = 0; i < cnt; i++) {
    const m = buf[2 * i], d = m & 31;
    ord[i] = m === hm ? 1 << 30 :
                        ((m >> 15)     ? 1 << 24 :
                             (m >> 10) ? 1 << 22 :
                                         0) +
            ((m >> 5) & 31 ? 1 << 18 : 0) + (makesPattern(op | (1 << d), d) ? 1 << 20 : 0) +
            history[(m >> 5 & 31) * 32 + d] + LEVEL[d] * 64;
  }
  let best = -Infinity, bm = 0;
  const a0 = alpha;
  for (let i = 0; i < cnt; i++) {
    let b = i;
    for (let j = i + 1; j < cnt; j++)
      if (ord[j] > ord[b]) b = j;
    if (b !== i) {
      const o = ord[b], m = buf[2 * b], r = buf[2 * b + 1];
      ord[b] = ord[i];
      buf[2 * b] = buf[2 * i];
      buf[2 * b + 1] = buf[2 * i + 1];
      ord[i] = o;
      buf[2 * i] = m;
      buf[2 * i + 1] = r;
    }
    const m = buf[2 * i], nm = buf[2 * i + 1];
    let v;
    if (i === 0)
      v = -search(op, nm, depth - 1, -beta, -alpha, ply + 1);
    else {
      const red = depth >= 3 && i >= 6 && !(m >> 10) ? 1 : 0;
      v = -search(op, nm, depth - 1 - red, -alpha - 1, -alpha, ply + 1);
      if (v > alpha && (red || v < beta)) v = -search(op, nm, depth - 1, -beta, -alpha, ply + 1);
    }
    if (stopped) return 0;  // never store nor use an unfinished node
    if (v > best) {
      best = v;
      bm = m;
      if (v > alpha) alpha = v;
      if (v >= beta) {
        if (!(m >> 10))
          history[(m >> 5 & 31) * 32 + (m & 31)] =
              Math.min(60000, history[(m >> 5 & 31) * 32 + (m & 31)] + depth * depth);
        break;
      }
    }
  }
  kMe[h] = me;
  kOp[h] = op;
  tMove[h] = bm;
  tDepth[h] = depth;
  tFlag[h] = best >= beta ? LOWER : best > a0 ? EXACT : UPPER;
  tScore[h] = best > WIN_BOUND ? best + ply : best < -WIN_BOUND ? best - ply : best;
  return best;
}
/** Best move with a time budget. Always returns a legal move when one exists. */
export function think(me, op, ms = 1000, maxDepth = 60) {
  deadline = performance.now() + ms;
  stopped = false;
  nodes = 0;
  history.fill(0);
  tFlag.fill(0);
  const buf = [];
  const n = genMoves(me, op, buf);
  if (!n) return {move: 0, balls: me, depth: 0, score: -WIN, nodes};
  let res = {move: buf[0], balls: buf[1], depth: 0, score: 0};
  for (let d = 1; d <= maxDepth; d++) {
    const v = search(me, op, d, -Infinity, Infinity, 0);
    if (stopped) break;
    const m = tMove[hashOf(me, op)];
    let k = 0;
    for (; k < n && buf[k] !== m; k += 2);
    if (k < n) res = {move: m, balls: buf[k + 1], depth: d, score: v};
    if (Math.abs(v) > WIN_BOUND) break;
  }
  return {...res, nodes};
}
