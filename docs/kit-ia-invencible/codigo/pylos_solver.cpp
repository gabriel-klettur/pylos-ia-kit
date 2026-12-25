// pylos_solver.cpp - Strong solver for Pylos by retrograde value iteration.
//
// Computes, for EVERY position, whether the side to move wins or loses with
// perfect play and in how many plies (DTW = distance to win).
//
// Build (Windows, MSVC):  cl /O2 /arch:AVX2 /std:c++20 /EHsc pylos_solver.cpp
// Build (Linux x64):      g++ -O3 -march=haswell -std=c++20 -pthread pylos_solver.cpp -o pylos_solver
// Build (Mac ARM):        clang++ -O3 -std=c++20 -pthread pylos_solver.cpp -o pylos_solver
// Run:  pylos_solver OUT.bin [--children] [--no-lines] [--zero-can-lift]
//                    [--second-1 | --second-2] [--optional] [--threads N]
// Needs 2.2 GB of free RAM and of disk. Takes about 5 minutes on a 6-core desktop.
//
// Cells: 0..15 level 0 (row*4+col), 16..24 level 1 (row*3+col),
//        25..28 level 2 (row*2+col), 29 top.
// Position: me = cells of the side to move, op = cells of the opponent.
//           reserve = 15 - popcount. Side to move is therefore implicit.
// Stored byte: 0 = unknown (never resolved: draw by infinite play)
//              v = distance+1. Even distance -> side to move LOSES,
//              odd distance -> side to move WINS.
// 29-ball positions are not stored, they are trivial (see probe29).
#define _CRT_SECURE_NO_WARNINGS
#include <algorithm>
#include <atomic>
#include <chrono>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <thread>
#include <vector>
#ifdef _MSC_VER
#include <intrin.h>
#define POPC(x) ((int)__popcnt(x))
static inline int ctz32(uint32_t x) {
  unsigned long r;
  _BitScanForward(&r, x);
  return (int)r;
}
#else
#define POPC(x) (__builtin_popcount(x))
static inline int ctz32(uint32_t x) { return __builtin_ctz(x); }
#endif
// Bit gather/scatter: hardware instruction on x64 with BMI2, plain loops elsewhere (ARM). Force loops with
// -DPYLOS_SOFT.
#if !defined(PYLOS_SOFT) && (defined(__BMI2__) || (defined(_MSC_VER) && defined(_M_X64)))
#include <immintrin.h>
static inline uint32_t pext32(uint32_t x, uint32_t m) { return _pext_u32(x, m); }
static inline uint32_t pdep32(uint32_t x, uint32_t m) { return _pdep_u32(x, m); }
#else
static inline uint32_t pext32(uint32_t x, uint32_t m) {
  uint32_t r = 0;
  for (uint32_t b = 1; m; m &= m - 1, b <<= 1)
    if (x & m & (0u - m)) r |= b;
  return r;
}
static inline uint32_t pdep32(uint32_t x, uint32_t m) {
  uint32_t r = 0;
  for (uint32_t b = 1; m; m &= m - 1, b <<= 1)
    if (x & b) r |= m & (0u - m);
  return r;
}
#endif
using u8 = uint8_t;
using u32 = uint32_t;
using u64 = uint64_t;

static bool SQUARES = true;     // false = children rules, nothing is ever recovered
static bool LINES = true;       // expert variant: lines also recover
static bool ZERO_LOSES = true;  // side to move with empty reserve loses at once

// How the SECOND recovered ball works:
//  0 official: any ball free at that moment, even if the first removal freed it
//  1 capped:   like 0, but only one ball may be taken if just one was free at the start
//  2 strict:   both balls had to be free before removing the first one
static int RECMODE = 0;
static bool OPTIONAL = false;  // true = the player may also decide to recover nothing

static u32 SUP[30], LEVELMASK[4], ABOVE_LEVEL[4];
static int LEVEL[30];
static u32 PAT[30][8];
static int NPAT[30];
static u32 C[31][31];
static u32 RL[1 << 15];
static u32 RH[16][1 << 14];
static u32 KOFF[31][17];
static u32 TS[8][2][1 << 15];

struct Block {
  u64 off;
  u32 canon, avail, locked;
  int n;
};
static std::vector<Block> blocks;
static std::vector<u32> entry;  // block id | sym<<24
static u32 upBase[65536];
static u32 upAvail[65536];
static u8* tab = nullptr;
static u64 total = 0;

static inline int cell(int l, int r, int c) {
  return l == 0 ? r * 4 + c : l == 1 ? 16 + r * 3 + c : l == 2 ? 25 + r * 2 + c : 29;
}

static u32 lockedOf(u32 occ) {
  u32 lock = 0;
  for (u32 u = occ >> 16; u; u &= u - 1) lock |= SUP[16 + ctz32(u)];
  return lock;
}
// all empty supported cells (top excluded), bit-parallel
static inline u32 availOf(u32 occ) {
  u32 l0 = occ & 0xFFFF, q0 = l0 & (l0 >> 1) & (l0 >> 4) & (l0 >> 5);  // bit r*4+c set -> 2x2 at (r,c) full
  u32 l1 = (occ >> 16) & 0x1FF, q1 = l1 & (l1 >> 1) & (l1 >> 3) & (l1 >> 4);
  u32 a1 = (q0 & 7) | ((q0 >> 4 & 7) << 3) | ((q0 >> 8 & 7) << 6), a2 = (q1 & 3) | ((q1 >> 3 & 3) << 2);
  return (0xFFFFu | a1 << 16 | a2 << 25) & ~occ;
}

static inline u32 rankOf(u32 x) {
  u32 lo = x & 0x7FFF;
  return RL[lo] + RH[POPC(lo)][x >> 15];
}
static u32 unrank(int n, int k, u32 r) {  // colex
  u32 x = 0;
  for (int i = n - 1; i >= 0 && k > 0; i--)
    if (r >= C[i][k]) {
      r -= C[i][k];
      x |= 1u << i;
      k--;
    }
  return x;
}
static inline u32 shapeEntry(u32 occ) {
  u32 l0 = occ & 0xFFFF;
  return entry[upBase[l0] + pext32(occ >> 16, upAvail[l0])];
}

static inline u8 probe(u32 me, u32 occ) {
  int n = POPC(occ), k = POPC(me);
  if (n == 29) return k == 15 ? 1 : 2;  // no reserve -> lost now ; else place the top -> win in 1
  u32 e = shapeEntry(occ);
  const Block& b = blocks[e & 0xFFFFFF];
  int s = e >> 24;
  u32 m = TS[s][0][me & 0x7FFF] | TS[s][1][me >> 15];
  return tab[b.off + KOFF[n][k] + rankOf(pext32(m, b.canon))];
}

static std::vector<std::vector<int>> stab;  // non trivial symmetries of each canonical shape
// Marks a position as a win in distance d (all symmetric copies). Returns how many cells changed.
static inline int markWin(u32 me, u32 occ, u8 val, u32& blk) {
  int n = POPC(occ);
  if (n == 29) return 0;
  u32 e = shapeEntry(occ);
  blk = e & 0xFFFFFF;
  const Block& b = blocks[blk];
  int s = e >> 24;
  int k = POPC(me);
  u32 m = TS[s][0][me & 0x7FFF] | TS[s][1][me >> 15];
  u64 base = b.off + KOFF[n][k];
  int c = 0;
  auto put = [&](u32 mm) {
    std::atomic_ref<u8> r(tab[base + rankOf(pext32(mm, b.canon))]);
    u8 z = 0;
    if (r.load(std::memory_order_relaxed) == 0 &&
        r.compare_exchange_strong(z, val, std::memory_order_relaxed))
      c++;
  };
  put(m);
  for (int q : stab[blk]) put(TS[q][0][m & 0x7FFF] | TS[q][1][m >> 15]);
  return c;
}
static inline bool scores(u32 me, int c) {
  for (int i = 0; i < NPAT[c]; i++)
    if ((me & PAT[c][i]) == PAT[c][i]) return true;
  return false;
}

// Calls f(childMe, childOcc) for every legal move; stops when f returns true.
template <class F>
static inline bool afterMove(u32 me, u32 op, int dest, F&& f) {
  u32 occ = me | op;
  if (!scores(me, dest)) return f(op, occ);
  if (OPTIONAL && f(op, occ)) return true;
  u32 fr = me & ~lockedOf(occ);  // mandatory recovery of 1 or 2
  for (u32 a = fr; a; a &= a - 1) {
    u32 r1 = a & (0u - a);
    u32 occ1 = occ ^ r1;
    if (f(op, occ1)) return true;
    u32 fr1 = (me ^ r1) & ~lockedOf(occ1);
    // second ball: either free from the start (only r2 > r1, avoids duplicates) or just freed by r1
    u32 second = (fr1 & fr & ~(r1 | (r1 - 1))) | (RECMODE == 2 || (RECMODE == 1 && fr == r1) ? 0 : fr1 & ~fr);
    for (u32 t = second; t; t &= t - 1) {
      u32 r2 = t & (0u - t);
      if (f(op, occ1 ^ r2)) return true;
    }
  }
  return false;
}
template <class F>
static inline bool forMoves(u32 me, u32 op, u32 avail, u32 locked, F&& f) {
  u32 occ = me | op;
  if (POPC(me) < 15)
    for (u32 a = avail; a; a &= a - 1) {
      int c = ctz32(a);
      if (afterMove(me | (1u << c), op, c, f)) return true;
    }
  else if (ZERO_LOSES)
    return false;
  for (u32 s = me & ~locked & ~LEVELMASK[2]; s; s &= s - 1) {
    u32 src = s & (0u - s);
    int sc = ctz32(s);
    u32 occ1 = occ ^ src;
    for (u32 a = avail & ABOVE_LEVEL[LEVEL[sc]]; a; a &= a - 1) {
      int c = ctz32(a);
      if ((occ1 & SUP[c]) != SUP[c]) continue;
      if (afterMove((me ^ src) | (1u << c), op, c, f)) return true;
    }
  }
  return false;
}

// Calls f(prevMe, prevOp) for every position from which the opponent could have
// moved INTO the position (me to move, op just moved). Exact inverse of forMoves.
template <class F>
static inline void forPreds(u32 me, u32 op, F&& f) {
  u32 occ = me | op;
  auto undo = [&](u32 b1, u32 occ1, bool recovered, u32 two = 0) {  // b1 = mover's balls before recovering
    if (POPC(b1) > 15) return;
    if (two && RECMODE) {
      u32 fr = b1 & ~lockedOf(occ1);
      if (RECMODE == 2 ? (fr & two) != two : POPC(fr) < 2) return;
    }
    for (u32 t = b1 & ~lockedOf(occ1); t; t &= t - 1) {
      u32 cb = t & (0u - t);
      int c = ctz32(t);
      if (scores(b1, c) != recovered && !(OPTIONAL && !recovered)) continue;
      u32 b0 = b1 ^ cb, occ0 = occ1 ^ cb;
      f(b0, me);  // it was a placement
      if (LEVEL[c] > 0 && (!ZERO_LOSES || POPC(b1) < 15))
        for (u32 a = availOf(occ0) & (LEVEL[c] == 1 ? LEVELMASK[0] : LEVELMASK[0] | LEVELMASK[1]); a;
             a &= a - 1)
          f(b0 | (a & (0u - a)), me);  // it was a lift
    }
  };
  undo(op, occ, false);
  u32 av = availOf(occ);
  for (u32 a = av; a; a &= a - 1) {
    u32 r2 = a & (0u - a);
    undo(op | r2, occ | r2, true);
    u32 av2 = availOf(occ | r2);
    u32 more = (av2 & av & ~(r2 | (r2 - 1))) | (av2 & ~av);
    for (u32 t = more; t; t &= t - 1) {
      u32 r1 = t & (0u - t);
      undo(op | r2 | r1, occ | r2 | r1, true, r1 | r2);
    }
  }
}

static void init() {
  for (int l = 0; l < 4; l++) {
    LEVELMASK[l] = 0;
    int s = 4 - l;
    for (int r = 0; r < s; r++)
      for (int c = 0; c < s; c++) {
        int i = cell(l, r, c);
        LEVEL[i] = l;
        LEVELMASK[l] |= 1u << i;
        SUP[i] = l ? (1u << cell(l - 1, r, c)) | (1u << cell(l - 1, r + 1, c)) |
                         (1u << cell(l - 1, r, c + 1)) | (1u << cell(l - 1, r + 1, c + 1))
                   : 0;
      }
  }
  ABOVE_LEVEL[0] = LEVELMASK[1] | LEVELMASK[2];
  ABOVE_LEVEL[1] = LEVELMASK[2];
  ABOVE_LEVEL[2] = ABOVE_LEVEL[3] = 0;
  auto addPat = [&](u32 m) {
    for (int i = 0; i < 30; i++)
      if (m >> i & 1) PAT[i][NPAT[i]++] = m;
  };
  if (SQUARES)
    for (int l = 0; l < 3; l++) {
      int s = 4 - l;
      for (int r = 0; r + 1 < s; r++)
        for (int c = 0; c + 1 < s; c++)
          addPat((1u << cell(l, r, c)) | (1u << cell(l, r + 1, c)) | (1u << cell(l, r, c + 1)) |
                 (1u << cell(l, r + 1, c + 1)));
    }
  if (LINES)
    for (int l = 0; l < 2; l++) {
      int s = 4 - l;
      for (int r = 0; r < s; r++) {
        u32 a = 0, b = 0;
        for (int c = 0; c < s; c++) {
          a |= 1u << cell(l, r, c);
          b |= 1u << cell(l, c, r);
        }
        addPat(a);
        addPat(b);
      }
    }
  for (int n = 0; n <= 30; n++) {
    C[n][0] = 1;
    for (int k = 1; k <= 30; k++) C[n][k] = n ? C[n - 1][k - 1] + C[n - 1][k] : 0;
  }
  for (u32 x = 0; x < (1u << 15); x++) {
    u32 r = 0;
    int j = 0;
    for (u32 t = x; t; t &= t - 1) r += C[ctz32(t)][++j];
    RL[x] = r;
  }
  for (int kl = 0; kl < 16; kl++)
    for (u32 x = 0; x < (1u << 14); x++) {
      u32 r = 0;
      int j = kl;
      for (u32 t = x; t; t &= t - 1) {
        ++j;
        int p = 15 + ctz32(t);
        r += j <= 30 ? C[p][j] : 0;
      }
      RH[kl][x] = r;
    }
  for (int n = 0; n <= 30; n++) {
    u32 o = 0;
    for (int k = 0; k <= 15; k++) {
      KOFF[n][k] = o;
      if (k <= n && n - k <= 15) o += C[n][k];
    }
    KOFF[n][16] = o;
  }
  for (int s = 0; s < 8; s++) {
    int perm[30];
    for (int l = 0; l < 4; l++) {
      int z = 4 - l;
      for (int r = 0; r < z; r++)
        for (int c = 0; c < z; c++) {
          int a = r, b = c;
          if (s & 4) std::swap(a, b);
          for (int q = 0; q < (s & 3); q++) {
            int t = a;
            a = b;
            b = z - 1 - t;
          }
          perm[cell(l, r, c)] = cell(l, a, b);
        }
    }
    for (int h = 0; h < 2; h++)
      for (u32 x = 0; x < (1u << 15); x++) {
        u32 m = 0;
        for (u32 t = x; t; t &= t - 1) {
          int i = ctz32(t) + 15 * h;
          if (i < 30) m |= 1u << perm[i];
        }
        TS[s][h][x] = m;
      }
  }
  // shapes
  u32 slots = 0;
  for (u32 l0 = 0; l0 < 65536; l0++) {
    u32 av1 = 0;
    for (int i = 16; i < 25; i++)
      if ((l0 & SUP[i]) == SUP[i]) av1 |= 1u << i;
    u32 av2 = 0;
    for (int i = 25; i < 29; i++)
      if ((av1 & SUP[i]) == SUP[i]) av2 |= 1u << i;
    upAvail[l0] = (av1 | av2) >> 16;
    upBase[l0] = slots;
    slots += 1u << POPC(upAvail[l0]);
  }
  entry.assign(slots, 0xFFFFFFFF);
  std::vector<u32> cs;
  std::vector<std::pair<u32, u32>> occSlot;
  for (u32 l0 = 0; l0 < 65536; l0++)
    for (u32 p = 0; p < (1u << POPC(upAvail[l0])); p++) {
      u32 occ = l0 | (pdep32(p, upAvail[l0]) << 16);
      bool ok = true;
      for (u32 t = occ >> 25; t; t &= t - 1)
        if ((occ & SUP[25 + ctz32(t)]) != SUP[25 + ctz32(t)]) ok = false;
      if (!ok) continue;
      u32 best = 0xFFFFFFFF;
      for (int s = 0; s < 8; s++) best = std::min(best, TS[s][0][occ & 0x7FFF] | TS[s][1][occ >> 15]);
      if (best == occ) cs.push_back(occ);
      occSlot.push_back({occ, upBase[l0] + p});
    }
  std::sort(cs.begin(), cs.end(), [](u32 a, u32 b) {
    int x = POPC(a), y = POPC(b);
    return x != y ? x < y : a < b;
  });
  std::vector<std::pair<u32, u32>> idOf;
  u64 off = 0;
  for (u32 c : cs) {
    Block b;
    b.canon = c;
    b.n = POPC(c);
    b.avail = availOf(c);
    b.locked = lockedOf(c);
    b.off = off;
    if (b.n < 29) off += KOFF[b.n][16];
    idOf.push_back({c, (u32)blocks.size()});
    blocks.push_back(b);
  }
  total = off;
  stab.resize(blocks.size());
  for (size_t i = 0; i < blocks.size(); i++)
    for (int q = 1; q < 8; q++)
      if ((TS[q][0][blocks[i].canon & 0x7FFF] | TS[q][1][blocks[i].canon >> 15]) == blocks[i].canon)
        stab[i].push_back(q);
  std::sort(idOf.begin(), idOf.end());
  for (auto& os : occSlot) {
    u32 occ = os.first, best = 0xFFFFFFFF;
    int bs = 0;
    for (int s = 0; s < 8; s++) {
      u32 t = TS[s][0][occ & 0x7FFF] | TS[s][1][occ >> 15];
      if (t < best) {
        best = t;
        bs = s;
      }
    }
    u32 id = std::lower_bound(idOf.begin(), idOf.end(), std::make_pair(best, 0u))->second;
    entry[os.second] = id | ((u32)bs << 24);
  }
}

int main(int argc, char** argv) {
  if (argc < 2) {
    printf(
        "usage: pylos_solver OUT.bin [--children] [--no-lines] [--zero-can-lift] [--second-1 | "
        "--second-2] [--optional] [--threads N]\n");
    return 1;
  }
  int T = std::max(1u, std::thread::hardware_concurrency());
  for (int i = 2; i < argc; i++) {
    std::string a = argv[i];
    if (a == "--no-lines")
      LINES = false;
    else if (a == "--optional")
      OPTIONAL = true;
    else if (a == "--second-1")
      RECMODE = 1;
    else if (a == "--second-2")
      RECMODE = 2;
    else if (a == "--children")
      SQUARES = LINES = false;
    else if (a == "--zero-can-lift")
      ZERO_LOSES = false;
    else if (a == "--threads" && i + 1 < argc)
      T = std::max(1, atoi(argv[++i]));
    else {
      printf("unknown option %s\n", a.c_str());
      return 1;
    }
  }
  init();
  printf("rules: squares=%d lines=%d zeroLoses=%d second=%d optional=%d\n", SQUARES, LINES, ZERO_LOSES,
         RECMODE, OPTIONAL);
  printf("canonical shapes=%zu table=%.0f MB threads=%d\n", blocks.size(), total / 1e6, T);
  fflush(stdout);
  tab = (u8*)calloc(total, 1);
  if (!tab) {
    printf("out of memory\n");
    return 1;
  }
  size_t B = blocks.size();
  // block dependency graph (shape level, ignores colours) used to skip work
  std::vector<std::vector<u32>> dep(B);
  {
    std::atomic<u32> nx{0};
    std::vector<std::thread> th;
    for (int t = 0; t < T; t++)
      th.emplace_back([&] {
        for (u32 i; (i = nx++) < B;) {
          u32 occ = blocks[i].canon;
          std::vector<u32> v;
          auto add = [&](u32 o) {
            if (o & (1u << 29)) return;
            v.push_back(shapeEntry(o) & 0xFFFFFF);
          };
          auto after = [&](u32 o) {
            add(o);
            u32 fr = o & ~lockedOf(o);
            for (u32 a = fr; a; a &= a - 1) {
              u32 r1 = a & (0u - a), o1 = o ^ r1;
              add(o1);
              u32 f1 = o1 & ~lockedOf(o1);
              for (u32 t2 = f1; t2; t2 &= t2 - 1) add(o1 ^ (t2 & (0u - t2)));
            }
            std::sort(v.begin(), v.end());
            v.erase(std::unique(v.begin(), v.end()), v.end());
          };
          for (u32 a = blocks[i].avail; a; a &= a - 1) after(occ | (a & (0u - a)));
          for (u32 s = occ & ~blocks[i].locked; s; s &= s - 1) {
            u32 src = s & (0u - s), o1 = occ ^ src;
            for (u32 a = availOf(o1) & ABOVE_LEVEL[LEVEL[ctz32(s)]]; a; a &= a - 1)
              after(o1 | (a & (0u - a)));
          }
          dep[i] = v;
        }
      });
    for (auto& x : th) x.join();
  }
  std::vector<int> chg(B, -1);
  std::vector<std::atomic<u64>> left(B);
  std::vector<std::atomic<u8>> now(B);
  for (size_t i = 0; i < B; i++) left[i] = blocks[i].n < 29 ? KOFF[blocks[i].n][16] : 0;
  struct Chunk {
    u32 b;
    int k;
    u32 start, cnt;
  };
  auto t0 = std::chrono::steady_clock::now();
  u64 resolved = 0;
  for (int d = 0; d < 250; d++) {
    std::vector<Chunk> ch;
    const u32 CS = 1 << 16;
    bool back = d & 1;
    for (int i = (int)B - 1; i >= 0; i--) {
      const Block& b = blocks[i];
      bool need;
      if (back)
        need = chg[i] == d - 1;  // source blocks: new losses
      else {
        if (b.n >= 29 || left[i] == 0) continue;
        need = d <= 2;
        if (!need)
          for (u32 x : dep[i])
            if (chg[x] == d - 1) {
              need = true;
              break;
            }
      }
      if (!need) continue;
      for (int k = std::max(0, b.n - 15); k <= std::min(15, b.n); k++) {
        if (b.n == 29 && k != 15) continue;
        for (u32 s = 0; s < C[b.n][k]; s += CS) ch.push_back({(u32)i, k, s, std::min(CS, C[b.n][k] - s)});
      }
    }
    for (size_t i = 0; i < B; i++) now[i] = 0;
    std::atomic<size_t> nx{0};
    std::atomic<u64> found{0};
    std::vector<std::thread> th;
    for (int t = 0; t < T; t++)
      th.emplace_back([&] {
        size_t ci;
        while ((ci = nx++) < ch.size()) {
          const Chunk& c = ch[ci];
          const Block& b = blocks[c.b];
          u8* p = b.n < 29 ? tab + b.off + KOFF[b.n][c.k] + c.start : nullptr;
          u32 x = unrank(b.n, c.k, c.start);
          u64 f = 0;
          for (u32 i = 0; i < c.cnt; i++) {
            if (back) {  // a position lost in d-1: everything that can move into it wins in d
              if (!p || p[i] == (u8)d) {
                u32 me = pdep32(x, b.canon);
                forPreds(me, b.canon ^ me, [&](u32 pm, u32 po) {
                  u32 blk = 0;
                  int q = markWin(pm, pm | po, (u8)(d + 1), blk);
                  if (q) {
                    f += q;
                    left[blk] -= q;
                    now[blk].store(1, std::memory_order_relaxed);
                  }
                });
              }
            } else if (!p[i]) {  // lost in d when every move leads to a position already won by the opponent
              u32 me = pdep32(x, b.canon);
              if (!forMoves(me, b.canon ^ me, b.avail, b.locked, [&](u32 cm, u32 co) {
                    u8 v = probe(cm, co);
                    return d == 0 || v == 0 || (v & 1);
                  })) {
                p[i] = (u8)(d + 1);
                f++;
                left[c.b]--;
                now[c.b].store(1, std::memory_order_relaxed);
              }
            }
            if (x) {
              u32 lo = x & (0u - x), r = x + lo;
              x = (((r ^ x) >> 2) / lo) | r;
            }  // Gosper: next word with same popcount
          }
          found += f;
        }
      });
    for (auto& x : th) x.join();
    for (size_t i = 0; i < B; i++)
      if (now[i] || (blocks[i].n == 29 && d <= 1)) chg[i] = d;
    resolved += found;
    double sec = std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count();
    u8 r = probe(0, 0);
    printf("d=%d chunks=%zu new=%llu resolved=%llu/%llu root=%d t=%.0fs\n", d, ch.size(),
           (unsigned long long)found.load(), (unsigned long long)resolved, (unsigned long long)total, r, sec);
    fflush(stdout);
    if (d > 2 && found == 0) break;
  }
  u8 r = probe(0, 0);
  printf("INITIAL POSITION: %s, distance %d plies\n",
         r == 0    ? "DRAW"
         : (r & 1) ? "side to move LOSES"
                   : "side to move WINS",
         (int)r - 1);
  {  // self check: forward Bellman equation on random positions, independent of forPreds
    std::atomic<u64> bad{0}, cnt{0};
    std::vector<std::thread> th;
    for (int t = 0; t < T; t++)
      th.emplace_back([&, t] {
        u64 z = 88172645463325252ull + 977 * t;
        auto rnd = [&] {
          z ^= z << 13;
          z ^= z >> 7;
          z ^= z << 17;
          return z;
        };
        for (int it = 0; it < 1000000; it++) {
          u64 pos = rnd() % total;
          size_t lo = std::upper_bound(blocks.begin(), blocks.end(), pos,
                                       [](u64 a, const Block& b) { return a < b.off; }) -
                      blocks.begin() - 1;
          while (blocks[lo].n >= 29) lo--;
          const Block& b = blocks[lo];
          u64 r = pos - b.off;
          int k = 0;
          while (r >= KOFF[b.n][k + 1]) k++;
          u32 me = pdep32(unrank(b.n, k, (u32)(r - KOFF[b.n][k])), b.canon);
          int minLoss = 999, maxWin = 0;
          bool unk = false;
          forMoves(me, b.canon ^ me, b.avail, b.locked, [&](u32 cm, u32 co) {
            int v = probe(cm, co);
            if (!v)
              unk = true;
            else if (v & 1)
              minLoss = std::min(minLoss, v);
            else
              maxWin = std::max(maxWin, v);
            return false;
          });
          int want = minLoss < 999 ? minLoss + 1 : unk ? 0 : maxWin + 1;
          if (want != tab[pos]) bad++;
          cnt++;
        }
      });
    for (auto& x : th) x.join();
    printf("SELF CHECK: %llu random positions, %llu inconsistent\n", (unsigned long long)cnt.load(),
           (unsigned long long)bad.load());
  }
  // statistics per number of balls, weighted to undo the symmetry reduction
  std::vector<u64> w(31), l(31), dr(31), weight(B);
  for (u32 e : entry)
    if (e != 0xFFFFFFFF) weight[e & 0xFFFFFF]++;
  int maxd = 0;
  for (size_t i = 0; i < B; i++)
    if (blocks[i].n < 29) {
      u64 a = 0, b = 0, c = 0;
      for (u64 j = blocks[i].off, e = j + KOFF[blocks[i].n][16]; j < e; j++) {
        u8 v = tab[j];
        if (!v)
          c++;
        else {
          if (v & 1)
            b++;
          else
            a++;
          if (v > maxd) maxd = v;
        }
      }
      int n = blocks[i].n;
      w[n] += a * weight[i];
      l[n] += b * weight[i];
      dr[n] += c * weight[i];
    }
  for (int n = 0; n < 29; n++)
    printf("n=%2d win=%llu loss=%llu draw=%llu\n", n, (unsigned long long)w[n], (unsigned long long)l[n],
           (unsigned long long)dr[n]);
  printf("longest distance=%d\n", maxd - 1);
  FILE* f = fopen(argv[1], "wb");
  if (!f) {
    printf("cannot write\n");
    return 1;
  }
  bool ok = true;
  for (u64 o = 0; o < total; o += 1 << 26) {
    size_t len = (size_t)std::min<u64>(1 << 26, total - o);
    ok = ok && fwrite(tab + o, 1, len, f) == len;
  }
  if (fclose(f) != 0 || !ok) {
    printf("WRITE FAILED, is the disk full?\n");
    return 1;
  }
  printf("saved %s\n", argv[1]);
  return 0;
}
