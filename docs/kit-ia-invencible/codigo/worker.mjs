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
let tb = null;
self.onmessage = async ({data}) => {
  if (data.type === 'init') {
    let rules = fullRules(data.rules ?? {}), error = null;
    try {
      tb = await new Tablebase(data.url).open();
      if (data.rules && !sameRules(rules, tb.rules))
        throw new Error(`the table was solved with other rules: ${JSON.stringify(tb.rules)}`);
      rules = tb.rules;
    } catch (e) {
      tb = null;
      error = String(e.message ?? e);
    }
    setRules(rules);
    self.postMessage({type: 'ready', table: tb !== null, rules, error});
  } else if (data.type === 'move') {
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
