// tablebase.mjs - reads the packed table through HTTP Range requests (browser or Node 20.12+). No dependencies.
import {popc, fullRules} from './core.mjs';
import {positionIndex} from './index.mjs';
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
/**
 * Downloads something and returns its bytes. Phones lose the network for a moment all the time, and GitHub Pages
 * sometimes leaves a file without an answer until its cache is filled. So a second request, to the mirror if there is
 * one, starts when the first fails or after 4 s without finishing, and the first good answer wins. It never takes more
 * than 20 s: after that the player falls back to the search engine.
 */
async function download(sources, file, status, headers) {
  const stop = new AbortController(), limit = setTimeout(() => stop.abort(new Error('no answer in 20 s')), 20000);
  const [main, mirror = main] = sources;
  let done = false, timer;
  const get = async (base) => {
    const r = await fetch(`${base}/${file}`, {headers, signal: stop.signal});
    if (r.status !== status) {
      r.body?.cancel().catch(() => {});  // do not go on downloading an answer nobody wants
      const e = new Error(
          status === 206 && r.ok ? `the server must support HTTP Range (got ${r.status})` : `tablebase not found (${r.status})`);
      e.final = mirror === main && r.status < 500 && r.status !== 429;  // asking the same server again would not help
      throw e;
    }
    const data = await r.arrayBuffer();
    if (!done && base !== main && sources[0] === main) sources.reverse();  // from now on, ask the one that answered first
    done = true;
    return data;
  };
  const first = get(main);
  const second = (async () => {
    const e = await Promise.race([first.then(() => null, (e) => e), new Promise((ok) => timer = setTimeout(ok, 4000))]);
    if (e?.final) throw e;
    if (e) await sleep(300);
    return done ? first : get(mirror);
  })();
  try {
    return await Promise.any([first, second]);
  } catch (e) {
    throw e.errors?.[0] ?? e;
  } finally {
    clearTimeout(limit);
    clearTimeout(timer);
    stop.abort();
  }
}
/** GitHub serves the files of a public Pages site at a second address, with its own cache. */
const mirrorOf = (url) => {
  const m = url.match(/^https:\/\/([\w-]+)\.github\.io\/([\w.-]+)(\/.*)?$/);
  return m ? [`https://raw.githubusercontent.com/${m[1]}/${m[2]}/main${m[3] ?? ''}`] : [];
};
export class Tablebase {
  constructor(baseUrl, {maxBlocks = 600} = {}) {
    const base = baseUrl.replace(/\/$/, '');
    this.sources = [base, ...mirrorOf(base)];
    this.cache = new Map();
    this.max = maxBlocks;
    this.bytes = 0;
    this.requests = 0;
  }
  async open() {
    const [i, l] = await Promise.all(['index.json', 'lengths.bin'].map((f) => download(this.sources, f, 200)));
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
      const data = await download(this.sources, this.meta.parts[part].name, 206, {Range: `bytes=${from}-${to}`});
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
