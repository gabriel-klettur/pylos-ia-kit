// tablebase.mjs - reads the packed table through HTTP Range requests (browser or Node 20.12+). No dependencies.
import {popc, fullRules} from './core.mjs';
import {positionIndex} from './index.mjs';
/**
 * Downloads something and returns its bytes. Phones lose the network for a moment all the time, so it tries twice, and
 * never waits forever: after that the player falls back to the search engine.
 */
async function download(url, status, headers) {
  for (const ms of [8000, 12000]) {
    try {
      const r = await fetch(url, {headers, signal: AbortSignal.timeout(ms)});
      if (r.status === status) return await r.arrayBuffer();
      r.body?.cancel().catch(() => {});  // do not go on downloading an answer nobody wants
      const e = new Error(
          status === 206 && r.ok ? `the server must support HTTP Range (got ${r.status})` : `tablebase not found (${r.status})`);
      e.final = r.status < 500 && r.status !== 429;  // asking again would not help
      throw e;
    } catch (e) {
      if (e.final || ms === 12000) throw e;
      await new Promise((ok) => setTimeout(ok, 300));
    }
  }
}
export class Tablebase {
  constructor(baseUrl, {maxBlocks = 600} = {}) {
    this.base = baseUrl.replace(/\/$/, '');
    this.cache = new Map();
    this.max = maxBlocks;
    this.bytes = 0;
    this.requests = 0;
  }
  async open() {
    const [i, l] = await Promise.all(['index.json', 'lengths.bin'].map((f) => download(`${this.base}/${f}`, 200)));
    this.meta = JSON.parse(new TextDecoder().decode(i));
    this.rules = fullRules(this.meta.rules);  // the rules the table was solved with
    const lens = new Uint16Array(l);
    this.lens = lens;
    this.start = new Float64Array(lens.length);
    let p = -1, o = 0;
    for (let k = 0; k < lens.length; k++) {
      if (this.meta.parts[p + 1]?.firstBlock === k) {
        p++;
        o = 0;
      }
      this.start[k] = o;
      o += lens[k];
    }
    return this;
  }
  block(k) {
    let b = this.cache.get(k);
    if (b) {
      this.cache.delete(k);
      this.cache.set(k, b);
      return b;
    }
    b = (async () => {
      let part = this.meta.parts.length - 1;
      while (this.meta.parts[part].firstBlock > k) part--;
      const from = this.start[k], to = from + this.lens[k] - 1;
      const data = await download(`${this.base}/${this.meta.parts[part].name}`, 206, {Range: `bytes=${from}-${to}`});
      this.bytes += data.byteLength;
      this.requests++;
      return new Uint8Array(
          await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')))
              .arrayBuffer());
    })();
    b.catch(() => this.cache.delete(k));
    this.cache.set(k, b);
    if (this.cache.size > this.max) this.cache.delete(this.cache.keys().next().value);
    return b;
  }
  /** 0 = draw. v>0: distance = v-1 plies; v odd -> side to move loses, v even -> side to move wins. */
  async value(me, op) {
    if ((op >> 29) & 1) return 1;
    if (popc(me | op) === 29) return popc(me) === 15 ? 1 : 2;
    const i = positionIndex(me, op), k = Math.floor(i / this.meta.blockSize);
    return (await this.block(k))[i - k * this.meta.blockSize];
  }
}
