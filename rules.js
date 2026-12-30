// Quy tắc gợi ý. Không đụng tới giao diện nên test được bằng node.
(function (root) {
  'use strict';

  const CATS = { bottom: 'Quần/váy', top: 'Áo', coat: 'Áo khoác', shoes: 'Giày', socks: 'Vớ', bag: 'Túi xách', acc: 'Phụ kiện' };
  const REST_CATS = ['bottom', 'top', 'coat', 'socks']; // phải giặt nên nghỉ
  const REST_DAYS = 3;

  const COLORS = {
    white: ['Trắng', '#f7f7f5', 'neutral'], beige: ['Be/kem', '#d9c5a0', 'neutral'],
    grey: ['Xám', '#8e8e8e', 'neutral'], black: ['Đen', '#1d1d1d', 'neutral'],
    brown: ['Nâu', '#7a5236', 'neutral'], navy: ['Xanh navy', '#1f2d55', 'neutral'],
    denim: ['Xanh jean', '#5b7fa6', 'neutral'], blue: ['Xanh dương', '#2f7fd8', 'cool'],
    green: ['Xanh lá', '#4c8a4a', 'cool'], purple: ['Tím', '#8456a8', 'cool'],
    red: ['Đỏ', '#c0262c', 'warm'], pink: ['Hồng', '#e58aa5', 'warm'],
    orange: ['Cam', '#e07a35', 'warm'], yellow: ['Vàng', '#e8c23a', 'warm'],
    multi: ['Nhiều màu', '#b9a7c9', 'multi'],
  };

  const OCCASIONS = { work: 'Đi làm', cafe: 'Cà phê, shopping', party: 'Tiệc', date: 'Hẹn hò', travel: 'Du lịch', beach: 'Đi biển' };
  const PLACES = { mild: 'Bình thường', ac: 'Phòng máy lạnh', hot: 'Ngoài trời nóng', cold: 'Trời lạnh' };
  const DRESSCODES = { free: 'Không có', smart: 'Smart casual', formal: 'Trang trọng', black: 'Tông đen', white: 'Tông trắng', pastel: 'Pastel', red: 'Có màu đỏ' };
  const OCCASION_LEVEL = { work: 2, cafe: 1, party: 3, date: 2, travel: 1, beach: 1, home: 1 };

  function dayNumber(s) { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); }

  // Ngày mặc gần nhất của mỗi món, tính từ lịch đã mặc.
  function lastWornMap(log) {
    const map = {};
    for (const e of log) for (const id of e.itemIds) if (!map[id] || e.date > map[id]) map[id] = e.date;
    return map;
  }

  // Còn phải nghỉ mấy ngày. Mặc thứ Hai thì thứ Năm (cách 3 ngày) mới được gợi ý lại.
  function restLeft(item, lastWorn, today) {
    const last = lastWorn[item.id];
    if (!last || !REST_CATS.includes(item.cat)) return 0;
    return Math.max(0, REST_DAYS - (dayNumber(today) - dayNumber(last)));
  }

  const FORGOTTEN_DAYS = 30;
  // Số ngày từ lần mặc gần nhất, null là chưa mặc lần nào.
  const idleDays = (item, lastWorn, today) => lastWorn[item.id] ? dayNumber(today) - dayNumber(lastWorn[item.id]) : null;

  function targetLevel(ctx) {
    if (ctx.dresscode === 'formal') return 3;
    if (ctx.dresscode === 'smart') return 2;
    return OCCASION_LEVEL[ctx.occasion] || 2;
  }

  function fitsDresscodeColor(item, code) {
    if (code === 'black') return item.color === 'black';
    if (code === 'white') return item.color === 'white' || item.color === 'beige';
    if (code === 'pastel') return !!item.pastel || item.color === 'white' || item.color === 'beige';
    return true;
  }

  // Đồ đã nhập chưa gắn "Đi biển", nên lấy đồ du lịch rồi bỏ những món không hợp ra biển.
  const NOT_BEACH = /^jean|hoodie|tay dài|khoác|blazer|túi hộp|tote|chạy bộ|cao gót|hở gót/i;
  // Đi du lịch, đi biển thì không mặc sơ mi, trừ khi tự chọn.
  const tripShirt = (i, occasion) => ['top', 'coat'].includes(i.cat) && ['travel', 'beach'].includes(occasion) && /sơ mi/i.test(i.name || '');
  function fitsOccasion(i, occasion) {
    const occ = i.occasions || [];
    if (tripShirt(i, occasion)) return false;
    if (/cardigan len/i.test(i.name || '')) return occasion === 'beach';
    if (!occ.length || occ.includes(occasion)) return true;
    return occasion === 'beach' && (/cardigan len|cói/i.test(i.name || '') || (occ.includes('travel') && !NOT_BEACH.test(i.name || '')));
  }
  const beachOk = i => (i.occasions || []).includes('beach') || /cardigan len|cói/i.test(i.name || '') || ((i.occasions || []).includes('travel') && !NOT_BEACH.test(i.name || ''));

  // Món nhập từ trước chưa có cờ thì nhận theo tên.
  const isShorts = i => i.cat === 'bottom' && (i.shorts ?? /(^|\s)(shorts?|quần đùi|quần soóc)(\s|$)/i.test(i.name || ''));
  const isStraps = i => (i.cat === 'top' || !!i.onePiece) && (i.straps ?? /(hai|2) dây/i.test(i.name || ''));

  const STYLES = { basic: 'Cơ bản', layer: 'Phá cách, nhiều lớp' };
  const named = (i, re) => re.test(i.name || '');
  // Phom, chất vải, hoạ tiết: lấy theo lựa chọn của người dùng, chưa chọn thì đoán theo tên.
  const fitOf = i => i.fit ?? (named(i, /rộng|hoodie|tầng|blazer|khoác gió|khoác jean|túi hộp/i) ? 'loose' : named(i, /ba lỗ|hai dây|bút chì|ôm|croptop/i) ? 'fitted' : 'regular');
  const drapeOf = i => i.drape ?? (named(i, /rũ|rủ|lụa|voan|tầng/i) ? 'flowy' : named(i, /đứng|blazer|jean|tây/i) ? 'stiff' : 'soft');
  const isPatterned = i => ['top', 'bottom', 'coat'].includes(i.cat) && (i.pattern ?? (i.color === 'multi' || named(i, /(^|\s)(in|hoa|sọc|kẻ|mickey|donald|chữ|xí ngầu)(\s|$)/i)));
  const shoeBlocked = (i, occasion) => i.cat === 'shoes' && ((['work', 'party'].includes(occasion) && named(i, /chạy bộ|giày lỗ/i)) || (['travel', 'beach'].includes(occasion) && named(i, /cao gót|hở gót/i)));
  const colorCount = items => new Set(items.filter(i => i.cat !== 'socks').map(i => i.color)).size;
  const harmonious = items => colorCount(items) <= 3 && items.filter(isPatterned).length <= 1;
  const accKind = i => named(i, /thắt lưng/i) ? 'belt' : named(i, /nón|mũ/i) ? 'hat' : 'other';

  // Chân váy hồng không đi với sơ mi, kể cả sơ mi khoác ngoài.
  const skirtShirt = items => items.some(i => i.cat === 'bottom' && !i.onePiece && i.color === 'pink' && named(i, /váy/i)) && items.some(i => i.cat === 'top' && named(i, /sơ mi/i));

  // Đồ ngắn thì cần áo gọn và vớ thấp; short sáng màu hay quần ống ôm cần áo khoác dài để mở; váy bèo cần áo sáng.
  const isShortBottom = i => i.cat === 'bottom' && (isShorts(i) || named(i, /ngắn|hoa nhí/i));
  const highSocks = i => i.cat === 'socks' && named(i, /cổ cao|sọc|vớ hồng|vớ đen/i);
  function shapeScore(items) {
    const b = items.find(i => i.cat === 'bottom'), t = items.find(i => i.cat === 'top'), coat = items.find(i => i.cat === 'coat');
    if (!b) return 0;
    let s = 0;
    // Quai cổ chân cắt ngang chân, đi với đồ ngắn hay váy bút chì thì né.
    if ((isShortBottom(b) || named(b, /bút chì/i)) && items.some(i => i.cat === 'shoes' && named(i, /sandal cao gót/i))) s -= 3;
    if (t && isShortBottom(b) && named(t, /hoodie/i)) s -= 3;
    if (named(b, /short kaki|quần tây xanh rêu/i) && !(coat && (isBlazer(coat) || isOver(coat)))) s -= 3;
    if (coat && isOver(coat) && isWide(b)) s -= 12;
    if (t && named(b, /hoa nhí/i) && isDark(t)) s -= 3;
    return s;
  }

  const hatBlocked = (i, occasion) => occasion === 'work' && i.cat === 'acc' && accKind(i) === 'hat';

  // Gợi ý cách mặc cho bộ đang chọn.
  function styleNotes(items, ctx) {
    const tops = items.filter(i => i.cat === 'top'), top = tops[0], over = tops[1];
    const bottom = items.find(i => i.cat === 'bottom'), coat = items.find(i => i.cat === 'coat');
    const shoes = items.find(i => i.cat === 'shoes'), belt = items.find(i => i.cat === 'acc' && accKind(i) === 'belt');
    const notes = [];
    if (bottom?.onePiece) notes.push(belt ? 'Thắt lưng ngang eo nhỏ nhất để đầm có dáng.' : 'Để đầm suông tự nhiên, nhấn bằng túi và giày.');
    else if (top && bottom) {
      if (named(top, /hoodie/i)) notes.push('Kéo gấu hoodie lên ngang eo, đẩy tay áo lên cho đỡ nặng.');
      else if (named(top, /sơ mi/i)) notes.push(`Sơ vin gọn cả vạt, xắn tay tới khuỷu, mở ${drapeOf(top) === 'flowy' ? 2 : 1} nút trên.`);
      else if (isShortBottom(bottom)) notes.push('Sơ vin gọn cho cạp nằm cao, đừng để áo che mất quần hay váy.');
      else if (fitOf(top) === 'fitted') notes.push('Bỏ áo vào trong cạp để khoe eo.');
      else if (fitOf(bottom) === 'loose') notes.push('Sơ vin gọn để phần dưới rộng không nuốt dáng.');
      else notes.push('Sơ vin một góc trước, phần sau để buông.');
    }
    if (over) notes.push('Mặc hai lớp áo: để lớp trong lộ ra ở cổ hoặc gấu.');
    if (belt && !bottom?.onePiece) notes.push('Đeo thắt lưng lộ ra để chia eo, chân trông dài hơn.');
    if (coat && isOver(coat)) notes.push('Sơ mi mở hết nút, xắn tay, áo trong bỏ gọn vào cạp.');
    else if (coat && isVest(coat)) notes.push('Gile để mở cho thoải mái, hoặc cài hết nút khi muốn chỉn chu.');
    else if (coat) notes.push(named(coat, /blazer/i) ? (targetLevel(ctx) >= 3 ? 'Blazer khoác hờ trên vai cho sang.' : 'Đẩy tay blazer lên, để mở không cài.')
      : named(coat, /cardigan/i) ? 'Cài một nút giữa hoặc buộc hờ cardigan lên vai.' : 'Để khoác mở hoặc kéo khoá nửa, lộ lớp áo trong.');
    if (shoes && items.some(i => i.cat === 'socks')) notes.push(bottom && isShortBottom(bottom) ? 'Vớ để thật thấp hoặc mang vớ ẩn, chân nhìn liền và dài hơn.' : 'Kéo vớ lên cho lộ cổ vớ, lặp lại một màu trên người càng hay.');
    if (shoes && named(shoes, /cao gót|hở gót/i) && bottom && fitOf(bottom) === 'loose') notes.push('Ống hoặc tà dài vừa chạm mu giày.');
    return notes;
  }

  // Quy tắc riêng bị phạm, dùng để nhắc khi tự chọn món.
  function ruleWarnings(items, ctx) {
    const out = [];
    if (ctx.occasion === 'work' && items.some(isShorts)) out.push('Đi làm thì không mặc quần đùi.');
    if (items.some(isStraps) && !items.some(i => i.cat === 'coat' && !isVest(i))) out.push('Áo hai dây phải có áo khoác.');
    if (items.some(isOver) && items.some(isWide)) out.push('Sơ mi oversize đã rộng nên phần dưới cần gọn.');
    if (items.some(i => shoeBlocked(i, ctx.occasion))) out.push('Đôi giày này không hợp dịp đã chọn.');
    if (items.filter(isPatterned).length > 1) out.push('Đang có hơn một món hoạ tiết.');
    if (items.some(i => hatBlocked(i, ctx.occasion))) out.push('Đi làm thì không đội nón.');
    if (ctx.dresscode !== 'black' && allDark(items)) out.push('Cả bộ đang tối màu, thử đổi một món sáng hơn.');
    if (skirtShirt(items)) out.push('Chân váy hồng không hợp với sơ mi.');
    if (colorCount(items) > 3) out.push('Bộ này hơn 3 màu.');
    return out;
  }

  function colorScore(items) {
    const accents = items.map(i => i.color).filter(c => COLORS[c] && COLORS[c][2] !== 'neutral');
    const unique = [...new Set(accents)];
    if (unique.length === 0) return 2;
    if (unique.length === 1) return 3;               // nền trung tính + 1 màu nhấn
    let s = 2 - (unique.length - 1) * 2;
    const tones = new Set(unique.map(c => COLORS[c][2]));
    if (tones.has('warm') && tones.has('cool')) s -= 2;
    if (unique.includes('multi')) s -= 3;            // họa tiết đi với màu khác dễ rối
    return s;
  }

  // Trung tính cũng có tông: be, nâu là ấm; đi với xám thì lệch. Áo khoác phải ăn màu với áo hoặc quần váy.
  const EARTH = ['beige', 'brown'];
  function toneScore(items) {
    const clothes = items.filter(i => ['top', 'bottom', 'coat'].includes(i.cat));
    let s = clothes.some(i => i.color === 'grey') && clothes.some(i => EARTH.includes(i.color)) ? -4 : 0;
    const coat = clothes.find(i => i.cat === 'coat');
    if (coat) {
      const under = clothes.filter(i => i !== coat).map(i => i.color);
      if (under.includes(coat.color) || ['black', 'white'].includes(coat.color)) s += 3;
      else if (EARTH.includes(coat.color) && !under.some(c => EARTH.includes(c) || c === 'white')) s -= 4;
    }
    return s;
  }

  // Nguyên cây tối thì chìm, chỉ để vậy khi người dùng chọn Tông đen.
  const isDark = i => ['black', 'navy'].includes(i.color) || (i.color === 'grey' && !/nhạt|sáng/i.test(i.name || ''));
  const allDark = items => { const c = items.filter(i => ['top', 'bottom', 'coat'].includes(i.cat)); return c.length > 1 && c.every(isDark); };
  // Áo có tay khoác thêm blazer thì nặng nề.
  const isSleeveless = i => isStraps(i) || /sát nách|ba lỗ|không tay|tank|áo ống/i.test(i.name || '');
  // Gile không che vai, không giữ ấm: chỉ là lớp ngoài cho sơ mi, áo thun, không thay áo khoác được.
  const isVest = i => i.cat === 'coat' && /gile|ghi lê/i.test(i.name || '');
  // Sơ mi oversize mặc mở như áo khoác: phần dưới phải gọn, và quá mỏng để giữ ấm.
  const isOver = i => i.cat === 'coat' && /sơ mi/i.test(i.name || '');
  const isThin = i => isVest(i) || isOver(i);
  const isWide = i => i.cat === 'bottom' && (!!i.onePiece || i.fit === 'loose' || /ống rộng|quần tây xám|túi hộp|dài|tầng|voan|rách/i.test(i.name || ''));
  const isBlazer = i => i.cat === 'coat' && /blazer/i.test(i.name || '');

  function itemScore(item, ctx) {
    // Blazer mặc đi cà phê, mua sắm vẫn đẹp dù món đó chỉ gắn dịp đi làm.
    if (ctx.occasion === 'cafe' && ctx.dresscode === 'free' && /blazer/i.test(item.name || '')) return 2;
    let s = -2 * Math.abs((item.formality || 2) - targetLevel(ctx));
    const occ = item.occasions || [];
    if (occ.length) s += fitsOccasion(item, ctx.occasion) ? 2 : -2;
    if (ctx.occasion === 'beach' && /cardigan len|cói/i.test(item.name || '')) s += 2;
    return s;
  }

  function outfitScore(items, ctx) {
    let s = items.reduce((a, i) => a + itemScore(i, ctx), 0) / Math.max(1, items.length) * 3 + colorScore(items) + toneScore(items);
    if (ctx.dresscode === 'red') s += items.some(i => i.color === 'red') ? 6 : 0;
    return s;
  }

  function needsCoat(ctx) { return ctx.place === 'cold' || ctx.place === 'ac' || ctx.dresscode === 'formal'; }

  // Bốc ngẫu nhiên, bộ điểm cao hơn thì dễ trúng hơn.
  function sample(list, rand) {
    const weights = list.map(c => Math.exp(c.score - list[0].score));
    let r = rand() * weights.reduce((a, b) => a + b, 0);
    return list.find((c, i) => (r -= weights[i]) < 0) || list[list.length - 1];
  }

  // Trả về { items, key, missing } — missing là loại bắt buộc đang không còn món hợp lệ.
  function suggest(allItems, log, ctx, today, opts = {}) {
    const rand = opts.random || Math.random;
    const seen = opts.seen || new Set();
    const lastWorn = lastWornMap(log);
    const musts = [].concat(opts.must || []); // các món người dùng chọn trước, giữ kể cả khi đang nghỉ
    const isMust = i => musts.includes(i);
    const extras = musts.filter(i => !['top', 'bottom', 'shoes'].includes(i.cat));
    // Cardigan len kem chỉ mặc đi biển. Đi biển thì chỉ lấy đồ hợp biển.
    const ready = allItems.filter(i => isMust(i) || (!tripShirt(i, ctx.occasion) && !(ctx.place === 'hot' && i.cat === 'top' && /hoodie|tay dài/i.test(i.name || '')) && restLeft(i, lastWorn, today) === 0 && (ctx.occasion === 'beach' ? beachOk(i) : !/cardigan len/i.test(i.name || ''))));
    // Món càng lâu chưa mặc càng được cộng điểm, tối đa 3.
    const fresh = items => 3 * items.reduce((a, i) => { const d = idleDays(i, lastWorn, today); return a + (d === null ? 1 : Math.min(d, FORGOTTEN_DAYS) / FORGOTTEN_DAYS); }, 0) / Math.max(1, items.length);
    const strict = ['black', 'white', 'pastel'].includes(ctx.dresscode);
    const of = cat => {
      const chosen = musts.filter(i => i.cat === cat);
      if (chosen.length) return chosen;
      let list = ready.filter(i => i.cat === cat);
      // Dresscode theo màu áp cho quần áo; giày, túi, phụ kiện được nới nếu không có món đúng tông.
      if (strict) {
        const match = list.filter(i => fitsDresscodeColor(i, ctx.dresscode));
        if (['top', 'bottom', 'coat'].includes(cat) || match.length) list = match;
      }
      return list;
    };

    // Đi làm không quần đùi; không có áo khoác nào mặc được thì không gợi ý hai dây.
    const hasCoat = of('coat').some(i => !isVest(i));
    const bottoms = of('bottom').filter(b => isMust(b) || (!(ctx.occasion === 'work' && isShorts(b)) && (hasCoat || !isStraps(b))));
    const tops = of('top').filter(t => isMust(t) || hasCoat || !isStraps(t)), shoes = of('shoes').filter(s => isMust(s) || !shoeBlocked(s, ctx.occasion));
    const missing = [];
    const onePieces = bottoms.filter(b => b.onePiece);
    const separates = bottoms.filter(b => !b.onePiece);
    const bases = onePieces.map(b => [b]);
    for (const b of separates) for (const t of tops) bases.push([b, t]);
    if (!bases.length) {
      if (!bottoms.length) missing.push('bottom');
      if (!tops.length) missing.push('top');
    }
    if (!shoes.length) missing.push('shoes');

    const inBase = musts.filter(i => ['top', 'bottom'].includes(i.cat));
    const usable = bases.filter(b => inBase.every(i => b.includes(i)));
    const shoeList = shoes.length ? shoes : [null];
    const combos = [];
    for (const base of (usable.length ? usable : [bottoms.slice(0, 1).concat(tops.slice(0, 1))])) {
      for (const sh of shoeList) {
        const items = sh ? base.concat(sh) : base;
        if (!items.length) continue;
        const [b, t] = base;
        const bulky = t && fitOf(b) === 'loose' && fitOf(t) === 'loose' ? 4 : 0;
        const full = items.concat(extras); // tính luôn túi, áo khoác đã chọn để quần áo ăn màu với chúng
        const heavy = t && !isSleeveless(t) && extras.some(isBlazer) ? 3 : 0;
        const sockless = sh && !sh.needsSocks && extras.some(i => i.cat === 'socks') ? 3 : 0;
        combos.push({ items, score: outfitScore(full, ctx) + shapeScore(full) - heavy - sockless + fresh(items) - bulky - (harmonious(full) ? 0 : 20) - (skirtShirt(items) ? 40 : 0) - (ctx.dresscode !== 'black' && allDark(base) ? 20 : 0) + rand() * 0.5 });
      }
    }
    if (!combos.length) return { items: [], key: '', missing };
    combos.sort((a, b) => b.score - a.score);
    const keyOf = c => c.items.map(i => i.id).sort().join('|');
    // Mỗi áo hoặc đầm chỉ góp 2 bộ, để một món điểm cao không chiếm hết lượt gợi ý.
    const count = {};
    const good = combos.filter(c => c.score >= combos[0].score - 4).filter(c => { const k = (c.items.find(i => i.cat === 'top') || c.items[0]).id; return (count[k] = (count[k] || 0) + 1) <= 2; });
    let pool = good.filter(c => !seen.has(keyOf(c)));
    if (!pool.length) pool = combos.filter(c => !seen.has(keyOf(c))).slice(0, 5);
    if (!pool.length) { seen.clear(); pool = good; }
    const pick = sample(pool.slice(0, 8), rand);
    const items = pick.items.slice();
    seen.add(keyOf(pick));
    for (const i of musts) if (!items.includes(i)) items.push(i);

    // Món bắt buộc thì vẫn lấy dù phá quy tắc màu; món thêm cho đẹp thì bỏ qua.
    const best = (cat, required, filter = () => true) => {
      const free = of(cat).filter(i => !items.includes(i) && filter(i));
      let pool = free.filter(i => harmonious(items.concat(i)));
      if (!pool.length && required) pool = free;
      if (cat === 'coat' && ctx.dresscode !== 'black') { const light = pool.filter(i => !allDark(items.concat(i))); if (light.length) pool = light; }
      const list = pool.map(i => ({ i, s: outfitScore(items.concat(i), ctx) + shapeScore(items.concat(i)) + fresh([i]) + rand() * 1.5 }));
      list.sort((a, b) => b.s - a.s);
      return list.length ? list[0].i : null;
    };
    const has = cat => items.some(i => i.cat === cat);
    // Với áo có tay, blazer chỉ thỉnh thoảng mới ra; trời lạnh hoặc dresscode trang trọng thì vẫn khoác.
    const sleeved = items.some(i => i.cat === 'top' && !isSleeveless(i));
    const blazerOk = !sleeved || ctx.place === 'cold' || ctx.dresscode === 'formal' || rand() < 0.2;
    const coatOk = i => i.cat !== 'coat' || blazerOk || !isBlazer(i);
    const add = cat => {
      if (has(cat)) return;
      const low = cat === 'socks' && items.some(isShortBottom);
      const i = best(cat, true, x => coatOk(x) && !isVest(x) && !(ctx.place === 'cold' && isThin(x)) && !(isOver(x) && items.some(isWide)) && !(low && highSocks(x))) || (low ? best(cat, true) : null);
      if (i) items.push(i);
      else if (!(cat === 'coat' && of('coat').some(isBlazer) && !blazerOk)) missing.push(cat);
    };
    const layering = ctx.style === 'layer';
    if (needsCoat(ctx) || items.some(isStraps)) add('coat');
    else if (layering && ctx.place !== 'hot' && !has('coat')) { const c = best('coat', false, i => coatOk(i) && !(isOver(i) && items.some(isWide))); if (c) items.push(c); }
    if (ctx.occasion !== 'beach' && items.some(i => i.cat === 'shoes' && i.needsSocks)) add('socks');
    if (ctx.occasion !== 'home' && !has('bag')) { const bag = best('bag'); if (bag) items.push(bag); }
    const beltOk = i => !hatBlocked(i, ctx.occasion) && (accKind(i) !== 'belt' || !items.some(b => b.cat === 'bottom' && named(b, /túi hộp/i)));
    const acc = items.find(i => i.cat === 'acc') || best('acc', false, beltOk); if (acc && !items.includes(acc)) items.push(acc);
    if (layering && acc) { const more = best('acc', false, i => beltOk(i) && accKind(i) !== accKind(acc)); if (more) items.push(more); }
    return { items, key: keyOf(pick), missing };
  }

  // ---------- Make up ----------
  const COSMETICS = { lip: 'Son', blush: 'Má hồng', eye: 'Phấn mắt', liner: 'Kẻ mắt', nail: 'Sơn móng' };
  const INTENSITY = { 1: 'Nhẹ', 2: 'Vừa', 3: 'Đậm' };

  function hsl(hex) {
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
    if (!d) return { h: 0, s: 0, l };
    const s = d / (1 - Math.abs(2 * l - 1));
    let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: (h * 60 + 360) % 360, s, l };
  }

  // Tông ấm: cam, nâu, đỏ gạch. Tông lạnh: hồng tím, đỏ rượu ánh xanh, mận.
  function shadeTone(hex) {
    const { h, s } = hsl(hex);
    if (s < 0.12) return 'neutral';
    return h >= 8 && h < 70 ? 'warm' : 'cool';
  }

  const WARM_COLORS = ['beige', 'brown', 'red', 'orange', 'yellow', 'green'];
  const COOL_COLORS = ['navy', 'blue', 'purple', 'pink', 'denim', 'grey'];

  function outfitTone(items) {
    let w = 0, c = 0;
    for (const i of items) {
      const weight = ['top', 'bottom', 'coat'].includes(i.cat) ? (i.cat === 'top' ? 2 : 1) : 0.3;
      if (WARM_COLORS.includes(i.color)) w += weight;
      if (COOL_COLORS.includes(i.color)) c += weight;
    }
    return w > c ? 'warm' : c > w ? 'cool' : 'neutral';
  }

  function suggestMakeup(cosmetics, items, ctx, opts = {}) {
    const rand = opts.random || Math.random;
    const tone = opts.tone || outfitTone(items);   // má đã chọn tông nào thì son, mắt theo tông đó
    let level = targetLevel(ctx);
    if (ctx.dresscode === 'pastel' || ctx.occasion === 'home') level = 1;
    const out = [];
    for (const type of Object.keys(COSMETICS)) {
      const options = [];
      for (const c of cosmetics.filter(c => c.type === type)) {
        if (!c.shades.length) continue;
        const shades = c.shades.map(sh => {
          const t = shadeTone(sh.hex);
          return { sh, s: tone === 'neutral' || t === 'neutral' ? 1 : t === tone ? 2 : -1 };
        }).sort((a, b) => b.s - a.s);
        let chosen = [shades[0].sh];
        // Phấn mắt: một ô nền sáng và một ô nhấn đậm hơn, ưu tiên cùng tông.
        if (type === 'eye' && shades.length > 1) {
          const top = shades.slice(0, Math.max(2, shades.filter(x => x.s === shades[0].s).length)).map(x => x.sh);
          top.sort((a, b) => hsl(b.hex).l - hsl(a.hex).l);
          chosen = [top[0], top[top.length - 1]];
        }
        const score = shades[0].s * 2 - Math.abs((c.intensity || 2) - level) * 2 + rand() * (opts.shuffle ? 6 : 0.5);
        options.push({ cosmetic: c, shades: chosen, score });
      }
      options.sort((a, b) => b.score - a.score);
      if (options.length) out.push({ type, cosmeticId: options[0].cosmetic.id, name: options[0].cosmetic.name, shades: options[0].shades });
    }
    return { tone, level, picks: out };
  }

  const api = { isVest, isOver, isThin, isWide, tripShirt, harmonious, shoeBlocked, fitsOccasion, shoeBlocked, colorCount, isBlazer, CATS, REST_CATS, REST_DAYS, COLORS, OCCASIONS, PLACES, DRESSCODES, COSMETICS, INTENSITY, lastWornMap, restLeft, suggest, suggestMakeup, shadeTone, outfitTone, colorScore, isShorts, isStraps, ruleWarnings, STYLES, FORGOTTEN_DAYS, idleDays, fitOf, drapeOf, isPatterned, styleNotes };
  if (typeof module !== 'undefined') module.exports = api; else root.Rules = api;
})(this);
