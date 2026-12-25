// open-table.mjs - Node only. Opens a table for the scripts of this kit and switches core.mjs to its rules.
//   openTable('../tabla')             packed folder (served locally, so it also tests the HTTP reader)
//   openTable('https://host/tabla')   packed folder already published
//   openTable('TABLE.bin', '{...}')   raw table from the solver; it does not know its rules, so write them
import fs from 'node:fs';
import {popc, setRules, fullRules, sameRules} from './core.mjs';
import {positionIndex} from './index.mjs';
import {Tablebase} from './tablebase.mjs';
import {serve} from './serve.mjs';
export async function openTable(src, rulesText) {
  if (!src) throw new Error('write the folder, URL or file of the table');
  const asked = rulesText === undefined ? null : fullRules(JSON.parse(rulesText)), web = /^https?:/.test(src);
  if (!web && !fs.existsSync(src)) throw new Error(`not found: ${src}`);
  if (web || fs.statSync(src).isDirectory()) {
    const srv = web ? null : await serve(src, 0);
    const tb = await new Tablebase(web ? src : `http://127.0.0.1:${srv.address().port}`).open();
    tb.packed = true;
    tb.close = () => {
      srv?.close();
      srv?.closeAllConnections();
    };
    if (asked && !sameRules(asked, tb.rules)) {
      tb.close();
      throw new Error(`this table was solved with other rules: ${JSON.stringify(tb.rules)}`);
    }
    setRules(tb.rules);
    return tb;
  }
  setRules(asked ?? fullRules());
  const fd = fs.openSync(src, 'r'), one = Buffer.alloc(1);
  return {
    packed: false,
    value: async (me, op) => {
      if ((op >> 29) & 1) return 1;
      if (popc(me | op) === 29) return popc(me) === 15 ? 1 : 2;
      fs.readSync(fd, one, 0, 1, positionIndex(me, op));
      return one[0];
    },
    close: () => fs.closeSync(fd)
  };
}
