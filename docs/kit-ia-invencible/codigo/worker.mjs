// worker.mjs - runs the AI outside the UI thread. Every request carries an id, so late answers can be ignored.
//   in : {type:'init', url, rules}
//   out: {type:'ready', table:boolean, rules, error}
//   in : {type:'move', id, me, op, seen, level, ms}
//   out: {type:'move', id, dest, src, rec, balls, source, result, distance}   or {type:'error', id, error}
// `rules` is optional: the table brings its own. If both are given and they differ, the table is not used and
// `error` says why. When there is no legal move, `dest` is missing.
import {setRules, fullRules, sameRules} from './core.mjs';
import {Tablebase} from './tablebase.mjs';
import {chooseAtLevel} from './levels.mjs';
let tb = null, config = null, opening = null;
/** Opens the table. If the network fails, `opening` is emptied so that the next move tries again. */
async function open() {
  let rules = fullRules(config.rules ?? {}), error = null, wrong = false;
  try {
    const t = await new Tablebase(config.url).open();
    wrong = Boolean(config.rules) && !sameRules(rules, t.rules);
    if (wrong) throw new Error(`the table was solved with other rules: ${JSON.stringify(t.rules)}`);
    rules = t.rules;
    tb = t;
  } catch (e) {
    error = String(e.message ?? e);
  }
  setRules(rules);
  if (!tb && !wrong) opening = null;
  self.postMessage({type: 'ready', table: tb !== null, rules, error});
}
self.onmessage = async ({data}) => {
  if (data.type === 'init') {
    config = data;
    opening = open();
  } else if (data.type === 'move') {
    // Phones cut the connection when the user changes app: a table that did not open at first gets another chance.
    if (!tb) await Promise.race([opening ??= open(), new Promise((ok) => setTimeout(ok, 3000))]);
    const opts = {seen: new Set(data.seen ?? [])};
    if (data.ms) opts.ms = data.ms;
    try {
      const answer = await chooseAtLevel(tb, data.me, data.op, data.level, opts);
      self.postMessage({type: 'move', id: data.id, ...answer});
    } catch (e) {
      self.postMessage({type: 'error', id: data.id, error: String(e.message ?? e)});
    }
  }
};
