// Soạn vali: chọn mỗi ngày một bộ cho cả chuyến đi, ít giày túi, quần váy mặc lại được.
(function (root) {
  'use strict';
  const R = typeof require === 'function' ? require('./rules.js') : root.Rules;
  const MAX_DAYS = 14, MAX_SHOES = 1, MAX_BAGS = 1, MAX_ACC = 2; // mỗi chuyến 1 đôi giày, 1 túi
  const CLOTHES = ['top', 'bottom', 'coat'];
  const WARM = /hoodie|tay dài/i;
  const dateAdd = (s, n) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
  const ctxOf = (type, place) => ({ occasion: type, place, dresscode: 'free', style: 'basic' });
  const name = i => i.name || '';
  const mixed = its => its.some(i => i.color === 'grey') && its.some(i => i.color === 'beige' || i.color === 'brown');

  // Xếp ngày đi biển vào giữa chuyến; người dùng đổi từng ngày được.
  function dayTypes(days, beach) {
    const from = Math.max(0, Math.ceil((days - beach) / 2));
    return Array.from({ length: days }, (_, n) => n >= from && n < from + beach ? 'beach' : 'travel');
  }

  // Đồ đi được chuyến này: mỗi bộ tách ra quần áo, giày, túi, phụ kiện.
  function candidates(looks, items, trip, rejected, want = []) {
    const by = new Map(items.map(i => [i.id, i])), out = { travel: [], beach: [] };
    for (const l of looks) {
      if (rejected.has(l.id) || (trip.place === 'hot' && l.keepCoat && !want.some(i => i.cat === 'coat' && l.ids.includes(i.id)))) continue;
      let its = l.ids.map(id => by.get(id));
      const asked = its.some(i => i && CLOTHES.includes(i.cat) && want.includes(i)), free = i => !want.includes(i);
      if (its.some((i, k) => !i && k < 2)) continue;
      its = its.filter(Boolean);
      for (const type of ['travel', 'beach']) {
        const own = l.occ.includes(type);
        if (!own && !(type === 'travel' && (asked || l.occ.includes('cafe')))) continue;
        if (its.some(i => free(i) && R.tripShirt(i, type))) continue; // đi chơi không mặc sơ mi
        let c = its.filter(i => CLOTHES.includes(i.cat));
        if (!c.some(i => i.cat === 'bottom') || !c.some(i => i.cat === 'top' || i.onePiece)) continue;
        if (trip.place === 'hot' && c.some(i => free(i) && WARM.test(name(i)))) continue;
        if (trip.place === 'hot' && type !== 'beach' && !c.some(R.isStraps)) c = c.filter(i => i.cat !== 'coat' || !free(i));
        if (trip.place === 'cold' && !c.some(i => i.cat === 'coat' || WARM.test(name(i)))) continue;
        out[type].push({ id: l.id, note: l.note || '', c, shoes: its.find(i => i.cat === 'shoes'), bag: its.find(i => i.cat === 'bag'),
          acc: its.filter(i => i.cat === 'acc'), base: (own ? 2 : 0.5) - (c.some(R.isBlazer) ? 1.5 : 0) });
      }
    }
    return out;
  }

  // Áo mặc một lần. Quần, váy, áo khoác mặc lại một lần, cách ít nhất một ngày. Trời lạnh thì áo khoác mặc lại thoải mái.
  function allowed(c, n, use, place) {
    return c.every(i => {
      const at = use.get(i.id) || [];
      if (!at.length) return true;
      if (i.cat === 'top' || i.onePiece) return false;
      if (i.cat === 'coat' && place === 'cold') return true;
      return at.length < 2 && at.every(d => Math.abs(d - n) >= 2);
    });
  }

  // Giày, túi của bộ không có trong vali thì thay bằng cái hợp màu nhất đang mang theo.
  function pickFrom(own, set, base) {
    if (own && set.includes(own)) return { item: own, cost: 0 };
    let best = null;
    for (const s of set) {
      const its = base.concat(s), cost = 0.8 + (R.colorCount(its) > 3 ? 2 : 0) + (mixed(its) && !mixed(base) ? 1.5 : 0);
      if (!best || cost < best.cost) best = { item: s, cost };
    }
    return best || { item: null, cost: 0 };
  }

  function scoreDay(k, n, env) {
    const { use, shoes, bags, acc, worn, trip } = env, date = dateAdd(trip.start, n);
    if (!allowed(k.c, n, use, trip.place) || k.c.some(i => !env.want.includes(i) && R.restLeft(i, worn, date) > 0)) return null;
    const s = pickFrom(k.shoes, shoes, k.c), b = pickFrom(k.bag, bags, k.c.concat(s.item || []));
    const extra = k.acc.filter(a => acc.has(a.id) || acc.size < MAX_ACC).slice(0, 1);
    const items = k.c.concat(s.item || [], b.item || [], extra);
    // Đồ chưa mặc hoặc lâu chưa mặc được ưu tiên.
    const fresh = k.c.reduce((a, i) => { const d = R.idleDays(i, worn, trip.start); return a + (d === null ? 1 : Math.min(d, R.FORGOTTEN_DAYS) / R.FORGOTTEN_DAYS); }, 0) / k.c.length;
    // Thêm quần, váy, áo khoác mới vào vali thì nặng hơn.
    const heavy = k.c.filter(i => i.cat !== 'top' && !use.has(i.id)).length * 0.6;
    // Túi, giày, nón đã đổi thì bỏ câu dặn nhắc tới món cũ.
    const note = k.note.split(', ').filter(x => !(/túi/i.test(x) && b.item !== k.bag) && !(/giày/i.test(x) && s.item !== k.shoes) && !(/nón|thắt lưng/i.test(x) && !extra.length)).join(', ');
    return { items, note: note && note[0].toUpperCase() + note.slice(1), look: k.id, score: k.base + 2.5 * fresh - s.cost - b.cost * 0.6 - heavy };
  }
  function mark(env, n, items) {
    for (const i of items) {
      if (CLOTHES.includes(i.cat)) env.use.set(i.id, (env.use.get(i.id) || []).concat(n));
      if (i.cat === 'acc') env.acc.add(i.id);
    }
  }
  const sampleN = (list, n, rand) => { const a = list.slice(), out = []; while (out.length < n && a.length) out.push(a.splice(Math.floor(rand() * a.length), 1)[0]); return out; };

  // Hết bộ phối sẵn thì ghép theo quy tắc, chỉ từ đồ còn được mặc.
  function compose(n, type, items, env, log, rand, seen, must = [], loose = false) {
    const { trip, shoes, bags, use, acc } = env, date = dateAdd(trip.start, n), ctx = ctxOf(type, trip.place);
    const held = must.concat(env.want.filter(i => shoes.includes(i) || bags.includes(i)));
    const pool = items.filter(i => held.includes(i) || CLOTHES.includes(i.cat) ? !!i.photo && R.fitsOccasion(i, type) && !R.isBlazer(i) && allowed([i], n, use, trip.place)
      : i.cat === 'shoes' ? shoes.includes(i) : i.cat === 'bag' ? bags.includes(i) : i.cat === 'acc' && acc.has(i.id));
    for (let t = 0; t < 8; t++) {
      const r = R.suggest(pool, log, ctx, date, { must: held, random: rand, seen: seen || new Set() });
      const its = r.items.filter(i => i.cat !== 'socks');
      if (r.missing.every(c => c === 'socks') && its.length && (loose || !R.ruleWarnings(its, ctx).length)) return { ids: its.map(i => i.id), note: '', look: null, auto: true };
    }
    return null;
  }

  const comfy = (i, log) => Math.min(3, log.filter(e => e.itemIds.includes(i.id)).length) * 0.4;
  const pools = (items, want = []) => ({
    shoes: want.some(i => i.cat === 'shoes') ? want.filter(i => i.cat === 'shoes').slice(0, MAX_SHOES) : items.filter(i => i.cat === 'shoes' && R.fitsOccasion(i, 'travel') && !R.shoeBlocked(i, 'travel')),
    bags: want.some(i => i.cat === 'bag') ? want.filter(i => i.cat === 'bag').slice(0, MAX_BAGS) : items.filter(i => i.cat === 'bag' && R.fitsOccasion(i, 'travel')),
  });

  // Giày, túi của mấy chuyến gần đây thì né, chuyến càng gần càng né mạnh. past: [[id, ...], ...], mới nhất đứng đầu.
  const AGAIN = { shoes: [2.5, 1.2, 0.5], bag: [4, 2.5, 1.5, 0.7] };
  const again = (i, past) => i ? past.reduce((a, ids, k) => a + (ids.includes(i.id) ? AGAIN[i.cat][k] || 0 : 0), 0) : 0;

  // Ghép thêm phụ kiện đã chọn vào bộ, thay phụ kiện đang có.
  const withAcc = (its, acc) => its.filter(i => i.cat !== 'acc').concat(acc);
  const clash = (a, b) => a.cat === b.cat || (a.onePiece && b.cat === 'top') || (b.onePiece && a.cat === 'top');
  const toDay = (type, its, old = {}) => ({ type, ids: its.map(i => i.id), note: old.note || '', look: old.look || null, ...(old.auto ? { auto: true } : {}) });

  // opts.must: các món muốn mang, món nào cũng phải có mặt ít nhất một ngày nếu còn chỗ.
  // trip: { start, place, types: ['travel' | 'beach', ...] }. Trả về [{ type, ids, note, look, auto }], ids rỗng là không còn đồ hợp.
  function plan(looks, items, log, trip, opts = {}) {
    const rand = opts.random || Math.random, worn = R.lastWornMap(log), want = opts.must || [], wantC = want.filter(i => CLOTHES.includes(i.cat)), wantA = want.filter(i => i.cat === 'acc').slice(0, MAX_ACC);
    const cand = candidates(looks, items, trip, opts.rejected || new Set(), want), p = pools(items, want);
    const order = trip.types.map((_, n) => n);
    // Mỗi cặp giày, túi được xếp thử vài lần, giữ lần tốt nhất rồi mới so các cặp với nhau.
    const pairs = [];
    for (const s of p.shoes.length ? p.shoes : [null]) for (const b of p.bags.length ? p.bags : [null]) pairs.push([s, b]);
    let best = null;
    for (const [shoe, bag] of pairs) {
     let mine = null;
     for (let t = 0; t < 12; t++) {
      const env = { trip, worn, want, use: new Map(), acc: new Set(wantA.map(i => i.id)), shoes: shoe ? [shoe] : [], bags: bag ? [bag] : [] };
      let total = shoe ? comfy(shoe, log) : 0;
      const days = [];
      // Món đã chọn được xếp trước, món ít bộ nhất đi đầu; bộ có nhiều món đã chọn được ưu tiên.
      const has = (k, i) => k.c.includes(i), many = i => cand.travel.concat(cand.beach).filter(k => has(k, i)).length;
      let left = wantC.length ? wantC.slice().sort((a, b) => many(a) - many(b)) : [];
      for (const w of left.slice()) {
        if (!left.includes(w)) continue;
        let top = null;
        for (const n of order) if (!days[n]) for (const k of cand[trip.types[n]]) if (has(k, w)) { const r = scoreDay(k, n, env); if (r) { r.rank = r.score + 4 * left.filter(i => has(k, i)).length + rand() * 1.5; r.n = n; if (!top || r.rank > top.rank) top = r; } }
        if (!top) continue;
        days[top.n] = top; total += top.score; mark(env, top.n, top.items); left = left.filter(i => !top.items.includes(i));
      }
      total -= 5 * left.length;
      // Ngày đi biển ít bộ hợp hơn nên xếp trước.
      for (const n of order.filter(n => !days[n]).sort((a, b) => (trip.types[b] === 'beach') - (trip.types[a] === 'beach') || a - b)) {
        let top = null;
        for (const k of cand[trip.types[n]]) { const r = scoreDay(k, n, env); if (r) { r.rank = r.score + rand() * 1.5; if (!top || r.rank > top.rank) top = r; } }
        if (!top) { total -= 8; continue; }
        days[n] = top; total += top.score; mark(env, n, top.items);
      }
      if (!mine || total > mine.total) mine = { total, days, env };
     }
     const off = mine.days.filter(d => d && (R.colorCount(d.items) > 3 || mixed(d.items))).length;
     mine.rank = (mine.total - 2 * off) / trip.types.length - again(shoe, opts.past || []) - again(bag, opts.past || []) + rand() * 0.8;
     if (!best || mine.rank > best.rank) best = mine;
    }
    const { days, env } = best;
    const by = new Map(items.map(i => [i.id, i])), of = d => d.ids.map(id => by.get(id)).filter(Boolean);
    const out = trip.types.map((type, n) => {
      if (days[n]) return toDay(type, days[n].items, days[n]);
      const r = compose(n, type, items, env, log, rand);
      if (r) mark(env, n, r.ids.map(id => items.find(i => i.id === id)));
      return { type, ...(r || { ids: [], note: '', look: null }) };
    });
    // Món đã chọn chưa có trong bộ sẵn nào vừa chuyến này thì ghép riêng một ngày quanh nó.
    for (const w of wantC) {
      for (const loose of [false, true]) {
        if (out.some(d => d.ids.includes(w.id))) break;
        // Món đã chọn chỉ nằm ở ngày này thì phải giữ lại.
        const keep = out.map((d, n) => of(d).filter(i => wantC.includes(i) && !out.some((x, k) => k !== n && x.ids.includes(i.id))));
        const fits = n => R.fitsOccasion(w, trip.types[n]) ? 0 : 1;
        for (const n of order.filter(n => !keep[n].some(i => clash(i, w))).sort((a, b) => keep[a].length - keep[b].length || fits(a) - fits(b) || out[a].ids.length - out[b].ids.length)) {
          const e = { ...env, use: new Map(), acc: new Set(env.acc) }; out.forEach((d, k) => { if (k !== n) mark(e, k, of(d)); });
          if (!allowed([w].concat(keep[n]), n, e.use, trip.place)) continue;
          const r = compose(n, trip.types[n], items, e, log, rand, null, keep[n].concat(w), loose);
          if (r && keep[n].concat(w).every(i => r.ids.includes(i.id))) { out[n] = { type: trip.types[n], ...r }; break; }
        }
      }
    }
    for (const a of wantA) {
      if (out.some(d => d.ids.includes(a.id))) continue;
      const cost = d => { const its = withAcc(of(d), a); return R.ruleWarnings(its, ctxOf(d.type, trip.place)).length * 2 + (mixed(its) ? 1 : 0) + (/thắt lưng/i.test(name(a)) && its.some(i => i.onePiece) ? 1 : 0); };
      const free = out.map((d, n) => n).filter(n => out[n].ids.length && !of(out[n]).some(i => wantA.includes(i))).sort((x, y) => cost(out[x]) - cost(out[y]));
      if (free.length) out[free[0]] = toDay(out[free[0]].type, withAcc(of(out[free[0]]), a), { ...out[free[0]], note: '' });
    }
    return out;
  }

  // Đổi bộ của một ngày, giữ nguyên các ngày khác và giày túi đang mang.
  function swapDay(looks, items, log, trip, days, n, opts = {}) {
    const rand = opts.random || Math.random, seen = opts.seen || new Set(), by = new Map(items.map(i => [i.id, i])), want = opts.must || [], p = pools(items, want);
    // Món đã chọn mà chỉ có ở ngày này thì đổi bộ vẫn giữ.
    const hold = want.filter(i => (CLOTHES.includes(i.cat) || i.cat === 'acc') && days[n].ids.includes(i.id) && !days.some((d, k) => k !== n && d.ids.includes(i.id)));
    const holdC = hold.filter(i => i.cat !== 'acc'), holdA = hold.filter(i => i.cat === 'acc');
    const finish = d => holdA.length && !holdA.every(a => d.ids.includes(a.id)) ? toDay(d.type, withAcc(d.ids.map(id => by.get(id)), holdA), { ...d, note: '' }) : d;
    const env = { trip, want, worn: R.lastWornMap(log), use: new Map(), acc: new Set(), shoes: [], bags: [] };
    days.forEach((d, k) => {
      if (k === n) return;
      const its = d.ids.map(id => by.get(id)).filter(Boolean); mark(env, k, its);
      for (const i of its) { if (i.cat === 'shoes' && !env.shoes.includes(i)) env.shoes.push(i); if (i.cat === 'bag' && !env.bags.includes(i)) env.bags.push(i); }
    });
    for (const id of days[n].ids) { const i = by.get(id); if (i?.cat === 'shoes' && !env.shoes.includes(i) && env.shoes.length < MAX_SHOES) env.shoes.push(i); if (i?.cat === 'bag' && !env.bags.includes(i) && env.bags.length < MAX_BAGS) env.bags.push(i); }
    if (!env.shoes.length) env.shoes = sampleN(p.shoes, 1, rand);
    if (!env.bags.length) env.bags = sampleN(p.bags, 1, rand);
    const type = trip.types[n], list = candidates(looks, items, trip, opts.rejected || new Set(), want)[type].filter(k => !seen.has(k.id) && holdC.every(i => k.c.includes(i))).map(k => scoreDay(k, n, env)).filter(Boolean);
    list.forEach(r => { r.rank = r.score + rand() * 2; });
    list.sort((a, b) => b.rank - a.rank);
    if (list.length) { seen.add(list[0].look); return finish(toDay(type, list[0].items, list[0])); }
    const r = compose(n, type, items, env, log, rand, opts.seenAuto, holdC) || (holdC.length ? compose(n, type, items, env, log, rand, opts.seenAuto, holdC, true) : null);
    return r ? finish({ type, ...r }) : null;
  }

  // Danh sách xếp vali: món nào mặc ngày nào, và mấy thứ hay quên.
  function packing(items, days, place) {
    const by = new Map(items.map(i => [i.id, i])), map = new Map();
    days.forEach((d, n) => d.ids.forEach(id => { if (by.has(id)) map.set(id, (map.get(id) || []).concat(n + 1)); }));
    const list = [...map].map(([id, on]) => ({ item: by.get(id), on })).sort((a, b) => Object.keys(R.CATS).indexOf(a.item.cat) - Object.keys(R.CATS).indexOf(b.item.cat) || a.on[0] - b.on[0]);
    const socks = days.filter(d => d.ids.some(id => by.get(id)?.needsSocks)).length, beach = days.some(d => d.type === 'beach');
    const extras = [`Đồ lót: ${days.length + 1} bộ`, ...(socks ? [`Vớ: ${socks} đôi`] : []), 'Đồ ngủ', ...(beach ? ['Đồ bơi', 'Dép đi biển'] : []), ...(beach || place === 'hot' ? ['Kem chống nắng', 'Kính râm'] : []),
      ...(list.some(x => x.item.cat === 'coat') ? [] : ['Áo khoác mỏng mặc trên xe, máy bay']), 'Mỹ phẩm, đồ vệ sinh', 'Sạc, pin dự phòng', 'Giấy tờ, thuốc'];
    return { list, extras };
  }

  const api = { MAX_DAYS, dayTypes, plan, swapDay, packing, dateAdd };
  if (typeof module !== 'undefined') module.exports = api; else root.Trip = api;
})(this);
