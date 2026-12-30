// Có nên mua không: thử món mới vào các bộ đang có, so với tủ đồ rồi chấm 3 tiêu chí.
(function (root) {
  'use strict';
  const R = typeof module !== 'undefined' ? require('./rules.js') : root.Rules;
  const LEVEL = { work: 2, cafe: 1, party: 3, date: 2, travel: 1, beach: 1 };
  const CLOTHES = ['top', 'bottom', 'coat'];
  const isShort = i => R.isShorts(i) || /ngắn|hoa nhí/i.test(i.name || '');
  const kind = i => i.cat === 'bottom' ? (i.onePiece ? 'one' : isShort(i) ? 'short' : 'long') : i.cat === 'top' ? (R.isStraps(i) ? 'straps' : 'top') : i.cat;
  const sleeveless = i => R.isStraps(i) || /ba lỗ|sát nách|không tay/i.test(i.name || '');
  const isFlat = i => i.cat === 'shoes' && /bệt|ballet|búp bê(?! thể thao)/i.test(i.name || '') && !/sandal/i.test(i.name || '');
  const NEUTRAL = Object.keys(R.COLORS).filter(c => R.COLORS[c][2] === 'neutral');

  // Dịp món này mặc được: theo lựa chọn, bỏ trống thì suy từ độ trang trọng.
  const suits = (i, occ) => R.fitsOccasion(i, occ) && Math.abs((i.formality || 2) - LEVEL[occ]) <= 1;

  // Đặt món vào chỗ món cùng loại trong một bộ, trả về null nếu không hợp chỗ.
  function swapIn(item, its) {
    const one = its.find(i => i.onePiece), old = its.find(i => i.cat === item.cat);
    if (item.cat === 'top' && one) return null;
    if (item.cat === 'coat') {
      const top = its.find(i => i.cat === 'top');
      if (R.isBlazer(item) && top && !sleeveless(top)) return null;
      return its.filter(i => i.cat !== 'coat').concat(item);
    }
    if (item.cat === 'bottom' && !!item.onePiece !== !!one) {
      if (!item.onePiece) return null;
      return its.filter(i => !['top', 'bottom'].includes(i.cat)).concat(item);
    }
    if (item.cat === 'shoes' && !old) return null;
    let out = its.filter(i => i !== old).concat(item);
    if (item.cat === 'top' && !sleeveless(item)) out = out.filter(i => !R.isBlazer(i));
    if (item.cat === 'shoes' && !item.needsSocks) out = out.filter(i => i.cat !== 'socks');
    return out;
  }

  function works(its, occ) {
    if (R.ruleWarnings(its, { occasion: occ, dresscode: 'free' }).length || !R.harmonious(its)) return false;
    const seen = its.filter(i => i.cat !== 'socks');
    if (seen.some(i => i.color === 'grey') && seen.some(i => ['beige', 'brown'].includes(i.color))) return false;
    return R.colorScore(its.filter(i => CLOTHES.includes(i.cat))) >= 0;
  }

  // Các bộ mặc được với món này, mỗi cặp áo quần chỉ tính một lần.
  function matches(item, items, looks) {
    const by = new Map(items.filter(i => i.id !== item.id).map(i => [i.id, i])), found = new Map();
    for (const l of looks) {
      const its = l.ids.filter(id => id !== item.id).map(id => by.get(id)).filter(Boolean);
      if (its.length < l.ids.length - (l.ids.includes(item.id) ? 1 : 0)) continue; // bộ có món không còn trong tủ
      const out = l.ids.includes(item.id) ? its.concat(item) : swapIn(item, its);
      if (!out) continue;
      const occ = l.occ.filter(o => R.OCCASIONS[o] && suits(item, o) && works(out, o));
      if (!occ.length) continue;
      const key = out.filter(i => CLOTHES.includes(i.cat)).map(i => i.id).sort().join();
      const had = found.get(key);
      if (had) had.occ = [...new Set([...had.occ, ...occ])]; else found.set(key, { ids: out.map(i => i.id), occ, items: out });
    }
    return [...found.values()];
  }

  // Biết chắc một cái là váy, một cái là quần thì không tính là giống.
  const skirt = i => i.cat !== 'bottom' || i.onePiece ? '' : /váy/i.test(i.name || '') ? 'v' : /quần|jean|short|legging/i.test(i.name || '') ? 'q' : '';
  const likes = (a, b) => a.id !== b.id && a.cat === b.cat && a.color === b.color && kind(a) === kind(b)
    && Math.abs((a.formality || 2) - (b.formality || 2)) <= (a.cat === 'bottom' || a.cat === 'coat' ? 1 : 0) && !!a.needsSocks === !!b.needsSocks
    && !(skirt(a) && skirt(b) && skirt(a) !== skirt(b)) && R.isPatterned(a) === R.isPatterned(b) && (!CLOTHES.includes(a.cat) || R.fitOf(a) === R.fitOf(b));

  // So với đồ đang có. Mặc đủ nhiều thì món nào hay mặc được tính nặng hơn.
  function styleOf(item, items, log) {
    const worn = {}; for (const e of log) for (const id of e.itemIds) worn[id] = (worn[id] || 0) + 1;
    const weight = i => 1 + (log.length >= 10 ? 2 * (worn[i.id] || 0) : 0);
    const share = (list, test) => { const t = list.reduce((a, i) => a + weight(i), 0); return t ? list.filter(test).reduce((a, i) => a + weight(i), 0) / t : 0; };
    const rest = items.filter(i => i.id !== item.id), same = rest.filter(i => i.cat === item.cat), clothes = rest.filter(i => CLOTHES.includes(i.cat));
    const pool = CLOTHES.includes(item.cat) ? clothes : rest.filter(i => i.cat !== 'socks');
    const why = []; let off = 0, stray = false;
    if (isFlat(item)) return { stray: true, flat: true, score: 0, why: ['Bạn không mang giày bệt.'] };
    const color = R.COLORS[item.color]?.[0].toLowerCase() || 'này';
    if (!NEUTRAL.includes(item.color) && item.color !== 'multi') {
      const c = share(pool, i => i.color === item.color);
      if (c < 0.02) { off += 2; stray = true; why.push(`Tủ của bạn gần như chưa có màu ${color}.`); }
      else if (c < 0.04) { off += 1; why.push(`Màu ${color} bạn ít mặc.`); }
    }
    if (CLOTHES.includes(item.cat) && same.length >= 5) {
      const names = { fitted: 'ôm', regular: 'vừa', loose: 'rộng' }, group = same.filter(i => item.cat !== 'bottom' || !i.onePiece);
      if (!item.onePiece && share(group, i => R.fitOf(i) === R.fitOf(item)) < 0.12) { off += 1; why.push(`${R.CATS[item.cat]} phom ${names[R.fitOf(item)]} bạn có rất ít.`); }
      if (R.isPatterned(item) && share(same, R.isPatterned) < 0.15) { off += 1; why.push(`${R.CATS[item.cat]} bạn chủ yếu là đồ trơn.`); }
    }
    if (same.length >= 5 && share(same, i => (i.formality || 2) === item.formality) < 0.12) { off += 1; why.push(item.formality === 3 ? 'Kiểu này sang hơn đồ bạn hay mặc.' : 'Độ trang trọng khác đồ bạn hay mặc.'); }
    return { stray, score: off === 0 ? 2 : off === 1 ? 1 : 0, why: why.length ? why : ['Màu và kiểu gần với đồ bạn đang mặc.'] };
  }

  function judge(item, items, log, looks) {
    const found = matches(item, items, looks);
    const occ = Object.keys(R.OCCASIONS).filter(o => found.filter(m => m.occ.includes(o)).length >= 2);
    const twins = items.filter(i => likes(item, i));
    const low = CLOTHES.includes(item.cat) ? 3 : 10, high = CLOTHES.includes(item.cat) ? 8 : 25;
    const mix = { score: found.length >= high ? 2 : found.length >= low ? 1 : 0, count: found.length };
    const style = styleOf(item, items, log);
    const use = { score: occ.length >= 3 ? 2 : occ.length === 2 ? 1 : 0, occ };
    const total = mix.score + style.score + use.score;
    let level = !mix.score || style.stray || total <= 2 ? 0 : total >= 5 ? 2 : 1;
    if (twins.length) level = Math.max(0, level - (twins.length >= 3 ? 2 : 1));
    // Mỗi bộ mẫu một dịp hoặc một món đi kèm khác nhau cho dễ hình dung.
    const picks = [], used = new Set();
    for (const m of [...found].sort((a, b) => b.occ.length - a.occ.length)) {
      const others = m.items.filter(i => i.id !== item.id && CLOTHES.includes(i.cat)).map(i => i.id);
      if (picks.length < 4 && !others.some(id => used.has(id))) { picks.push(m); others.forEach(id => used.add(id)); }
    }
    return { level, mix, style, use, twins, picks };
  }

  // Tủ đang thiếu gì: thử vài món cơ bản, giữ món ghép được nhiều hơn hẳn đồ cùng loại đang có.
  const BASICS = [
    ['Áo kiểu lịch sự', 'top', 2, ['work', 'date', 'party', 'cafe'], ['white', 'beige', 'navy', 'brown']],
    ['Áo thun trơn', 'top', 1, ['cafe', 'travel', 'beach'], ['white', 'beige', 'black', 'grey', 'navy']],
    ['Quần ống rộng', 'bottom', 2, ['work', 'cafe', 'date', 'party'], ['brown', 'navy', 'grey'], { fit: 'loose' }],
    ['Chân váy dài', 'bottom', 2, ['work', 'cafe', 'date', 'party'], ['black', 'brown', 'navy', 'beige', 'denim']],
    ['Đầm suông', 'bottom', 2, ['work', 'cafe', 'date', 'party'], ['black', 'brown', 'beige', 'denim'], { onePiece: true }],
    ['Cardigan mỏng', 'coat', 1, ['cafe', 'travel', 'date'], ['white', 'black', 'grey', 'navy'], { fit: 'loose' }],
    ['Sneaker', 'shoes', 1, ['cafe', 'travel', 'date'], ['white', 'black'], { needsSocks: true }],
    ['Sandal cao gót', 'shoes', 3, ['work', 'date', 'party'], ['beige', 'white', 'brown']],
    ['Túi xách', 'bag', 2, ['work', 'cafe', 'date'], ['white', 'black', 'beige', 'brown']],
  ];
  function gaps(items, log, looks) {
    const mid = {};
    for (const cat of ['top', 'bottom', 'coat', 'shoes', 'bag']) {
      const n = items.filter(i => i.cat === cat).map(i => matches(i, items, looks).length).sort((a, b) => a - b);
      mid[cat] = n.length ? n[n.length >> 1] : 0;
    }
    const out = [];
    for (const [name, cat, formality, occasions, colors, more] of BASICS) {
      const best = colors.map(color => {
        const item = { id: 'thieu', name, cat, color, formality, occasions, ...more };
        return { item, r: judge(item, items, log, looks) };
      }).filter(x => x.r.level === 2).sort((a, b) => b.r.mix.count - a.r.mix.count)[0];
      if (best && mid[cat] && best.r.mix.count >= mid[cat] * 1.2) out.push({ name: name + ' ' + R.COLORS[best.item.color][0].toLowerCase(), item: best.item, count: best.r.mix.count, occ: best.r.use.occ, gain: best.r.mix.count / mid[cat] });
    }
    return out.sort((a, b) => b.gain - a.gain).slice(0, 3);
  }

  const api = { judge, matches, gaps };
  if (typeof module !== 'undefined') module.exports = api; else root.Buy = api;
})(this);
