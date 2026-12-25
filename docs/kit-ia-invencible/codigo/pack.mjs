// node pack.mjs TABLE.bin OUTDIR ['{"lines":false}']  -> OUTDIR/index.json + lengths.bin + part files (< 24 MB)
// The rules are written into index.json, so the table can never be used with other rules by mistake. They must be
// the ones the solver was run with; check them first with verify.mjs.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {promisify} from 'node:util';
import {fullRules} from './core.mjs';
import {tableSize} from './index.mjs';
const deflate = promisify(zlib.deflateRaw), [src, dir, r = '{}'] = process.argv.slice(2), rules = fullRules(JSON.parse(r)), B = 32768,
      fd = fs.openSync(src, 'r'), size = fs.fstatSync(fd).size;
if (size !== tableSize()) throw new Error(`unexpected table size ${size}, expected ${tableSize()}`);
fs.mkdirSync(dir, {recursive: true});
const LIMIT = 24e6,  // GitHub and Cloudflare Pages take files of up to 25 MB from a phone or a browser
       blocks = Math.ceil(size / B), lens = new Uint16Array(blocks), parts = [];
let out = null, used = 0;
const openPart = (first) => {
  if (out) fs.closeSync(out);
  const name = `part${parts.length}.bin`;
  parts.push({name, firstBlock: first});
  out = fs.openSync(path.join(dir, name), 'w');
  used = 0;
};
openPart(0);
const G = 256;
for (let i = 0; i < blocks; i += G) {
  const raw = Buffer.alloc(Math.min(G * B, size - i * B));
  fs.readSync(fd, raw, 0, raw.length, i * B);
  const jobs = [];
  for (let o = 0; o < raw.length; o += B) jobs.push(deflate(raw.subarray(o, o + B), {level: 9}));
  const res = await Promise.all(jobs);
  if (used + res.reduce((a, r) => a + r.length, 0) > LIMIT) openPart(i);
  res.forEach((r, k) => {
    lens[i + k] = r.length;
    fs.writeSync(out, r);
    used += r.length;
  });
}
fs.closeSync(out);
fs.writeFileSync(path.join(dir, 'lengths.bin'), Buffer.from(lens.buffer));
fs.writeFileSync(
    path.join(dir, 'index.json'), JSON.stringify({format: 1, rules, blockSize: B, tableSize: size, parts}));
console.log(
    'packed', blocks, 'blocks', parts.length, 'parts', (lens.reduce((a, b) => a + b, 0) / 1e6).toFixed(1),
    'MB');
