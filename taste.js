// Chê có lý do: rút ra điểm chung của bộ bị chê để né các bộ tương tự.
(function (root) {
  'use strict';
  const R = typeof module !== 'undefined' ? require('./rules.js') : root.Rules;
  const REASONS = { color: 'Lệch màu', shape: 'Phô dáng', heavy: 'Nặng nề', occ: 'Không hợp dịp', other: 'Không thích vậy thôi' };
  const get = (items, cat) => items.find(i => i.cat === cat);
  const nameOf = i => i.name || R.CATS[i.cat];

  // Trả về các điểm cần né. sure: chỉ rõ món nào thì né hẳn, chưa rõ thì chỉ cho ra ít lại.
  function traits(reason, items, culprits, occasion) {
    const bad = items.filter(i => culprits.includes(i.id)), sure = bad.length > 0;
    const top = get(items, 'top'), bottom = get(items, 'bottom'), coat = get(items, 'coat'), main = [bottom, top].filter(Boolean);
    const other = i => main.find(m => m.id !== i.id) || coat;
    const pair = (kind, a, b) => a && b && a.id !== b.id ? [{ kind, a: a.id, b: b.id }] : [];
    let out = [];
    if (reason === 'color') {
      const [a, b] = bad.length > 1 ? bad : bad.length ? [bad[0], other(bad[0])] : main;
      if (a && b) out = [{ kind: 'color', a: a.cat + ':' + a.color, b: b.cat + ':' + b.color, text: `${R.CATS[a.cat]} ${R.COLORS[a.color][0].toLowerCase()} với ${R.CATS[b.cat].toLowerCase()} ${R.COLORS[b.color][0].toLowerCase()}` }];
    } else if (reason === 'shape') {
      const a = bad[0] || bottom, b = a && other(a);
      if (a) out = [{ kind: 'shape', a: a.id, b: b ? b.cat + ':' + R.fitOf(b) : '', text: b ? `${nameOf(a)} với ${R.CATS[b.cat].toLowerCase()} phom ${{ fitted: 'ôm', regular: 'vừa', loose: 'rộng' }[R.fitOf(b)]}` : nameOf(a) }];
    } else if (reason === 'heavy') {
      const a = bad[0] || coat || top, b = bad[1] || (a && other(a));
      out = pair('pair', a, b).map(t => ({ ...t, text: `${nameOf(a)} với ${nameOf(b)}` }));
    } else if (reason === 'occ') {
      out = sure ? bad.map(i => ({ kind: 'occ', a: i.id, b: '', occ: occasion, text: `${nameOf(i)}, ${R.OCCASIONS[occasion].toLowerCase()}` }))
        : main.length > 1 ? [{ kind: 'occ', a: main[0].id, b: main[1].id, occ: occasion, text: `${nameOf(main[0])} với ${nameOf(main[1])}, ${R.OCCASIONS[occasion].toLowerCase()}` }] : [];
    }
    return out.map(t => ({ ...t, reason, weight: sure ? 2 : 1 }));
  }

  function hits(t, items, occasion) {
    const has = id => items.some(i => i.id === id), like = s => { const [c, v] = s.split(':'); return items.some(i => i.cat === c && i.color === v); };
    if (t.kind === 'color') return t.a === t.b ? false : like(t.a) && like(t.b);
    if (t.kind === 'shape') { if (!has(t.a)) return false; if (!t.b) return true; const [c, f] = t.b.split(':'); return items.some(i => i.cat === c && R.fitOf(i) === f); }
    if (t.kind === 'pair') return has(t.a) && has(t.b);
    if (t.kind === 'occ') return t.occ === occasion && has(t.a) && (!t.b || has(t.b));
    return false;
  }
  // 0: không dính, 1: nên ra ít, từ 2: né hẳn.
  const score = (list, items, occasion) => list.reduce((a, t) => a + (hits(t, items, occasion) ? t.weight : 0), 0);
  const ok = l => Array.isArray(l) && l.every(t => t && typeof t.id === 'string' && ['color', 'shape', 'pair', 'occ'].includes(t.kind) && typeof t.a === 'string' && typeof t.b === 'string' && typeof t.text === 'string' && REASONS[t.reason] && [1, 2].includes(t.weight));

  const api = { REASONS, traits, hits, score, ok };
  if (typeof module !== 'undefined') module.exports = api; else root.Taste = api;
})(this);
