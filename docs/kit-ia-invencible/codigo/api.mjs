// node api.mjs PACKED_DIR|URL [port=8790]
// The AI as a small local HTTP service, for games that are not written in JavaScript.
//   GET /move?me=0&op=1[&level=invincible][&seen=op,balls;op,balls]
//   -> {"dest":3,"src":-1,"rec":[],"balls":8,"source":"table","result":0,"distance":null}   null = no legal move
//   GET /results?me=0&op=1 -> every legal result, to compare rules from another language
import http from 'node:http';
import {genMoves, RULES} from './core.mjs';
import {openTable} from './open-table.mjs';
import {chooseAtLevel} from './levels.mjs';
const [src, port = '8790'] = process.argv.slice(2), tb = await openTable(src);
const mask = (q, name) => {
  const v = Number(q.get(name));
  if (!q.has(name) || !Number.isInteger(v) || v < 0 || v >= 2 ** 30) throw new Error(`bad ${name}`);
  return v;
};
http.createServer(async (req, res) => {
      const u = new URL(req.url, 'http://x'), send = (code, body) => {
        res.writeHead(code, {'Content-Type': 'application/json'});
        res.end(JSON.stringify(body));
      };
      try {
        const me = mask(u.searchParams, 'me'), op = mask(u.searchParams, 'op');
        if (me & op) throw new Error('me and op share a cell');
        if (u.pathname === '/move') {
          const seen = new Set((u.searchParams.get('seen') ?? '').split(';').filter(Boolean));
          send(200, await chooseAtLevel(tb, me, op, u.searchParams.get('level') ?? 'invincible', {seen}));
        } else if (u.pathname === '/results') {
          const b = [], n = genMoves(me, op, b);
          send(200, [...new Set(b.slice(0, n).filter((_, i) => i % 2))]);
        } else
          send(404, {error: 'unknown path'});
      } catch (e) {
        send(400, {error: String(e.message ?? e)});
      }
    })
    .listen(+port, '127.0.0.1', () => console.log(`AI ready on http://127.0.0.1:${port}`, JSON.stringify(RULES)));
