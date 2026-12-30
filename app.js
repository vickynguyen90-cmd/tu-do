(function () {
  'use strict';
  const R = window.Rules, L = window.Looks, T = window.Trip, Taste = window.Taste;
  const $ = (s, el = document) => el.querySelector(s);
  const view = $('#view'), sheet = $('#sheet');
  const data = { items: [], cosmetics: [], log: [], saved: [], wish: [], worn: [] };
  const state = {
    tab: 'today', filter: 'all', cfilter: 'lip',
    ctx: Object.assign({ occasion: 'work', place: 'mild', dresscode: 'free', style: 'basic' }, readCtx()),
    outfit: null, makeup: null, showFilter: false, seen: new Set(), seenLooks: new Set(), want: [], wantCat: 'top', wantTrip: false, tripOpen: false, formFor: null, carriedWant: '',
    trip: null, tripForm: null, tripDay: 0, tripSeen: new Set(), tripAuto: new Set(),
  };

  // Dịp đã bỏ (Ở nhà) thì chuyển về Cà phê.
  function okCtx(c) { return c.occasion && !R.OCCASIONS[c.occasion] ? { ...c, occasion: 'cafe' } : c; }
  function readCtx() { try { return okCtx(JSON.parse(localStorage.getItem('ctx')) || {}); } catch { return {}; } }
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
  const viDate = s => s.split('-').reverse().join('/');
  const byId = id => data.items.find(i => i.id === id);
  const safeHex = h => /^#[0-9a-f]{6}$/i.test(h) ? h : '#888888';
  const safeImg = s => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s || '') ? s : '';
  const raw = s => /^data:image\/jpeg/.test(s || '') ? ' class="raw"' : '';
  const dot = hex => `<span class="dot" style="background:${safeHex(hex)}"></span>`;
  const chips = (map, current, act, extra) => `<div class="chips">${Object.entries(map).map(([k, v]) =>
    `<button type="button" class="chip" data-act="${act}" data-v="${k}" aria-pressed="${[].concat(current).includes(k)}">${extra ? extra(k) : ''}${esc(v)}</button>`).join('')}</div>`;

  let toastTimer;
  const toastEl = $('#toast'); // giữ tham chiếu vì khung sheet bị vẽ lại
  function toast(msg) {
    const t = toastEl; t.textContent = msg; t.classList.add('show');
    (sheet.open ? sheet : document.body).appendChild(t);
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  }

  // Nút cần bấm hai lần cho việc xoá / ghi đè.
  function confirmTap(btn, label) {
    if (btn.dataset.armed) return true;
    btn.dataset.armed = '1'; const old = btn.textContent; btn.textContent = label;
    setTimeout(() => { delete btn.dataset.armed; btn.textContent = old; }, 3500);
    return false;
  }

  function restInfo(item) {
    const left = R.restLeft(item, R.lastWornMap(data.log), today());
    return left ? `<small class="rest">Đang nghỉ, còn ${left} ngày</small>` : '';
  }
  function tile(item, act, sub) {
    const img = safeImg(item.photo);
    return `<button type="button" class="tile" data-act="${act}" data-id="${esc(item.id)}">
      <span class="ph">${img ? `<img${raw(img)} src="${img}" alt="">` : dot(R.COLORS[item.color]?.[1])}</span>
      <span>${esc(item.name || R.CATS[item.cat])}</span>${sub ?? restInfo(item)}</button>`;
  }

  const readRejected = () => { try { return new Set(JSON.parse(localStorage.getItem('rejected')) || []); } catch { return new Set(); } };

  const readDislikes = () => { try { const l = JSON.parse(localStorage.getItem('dislikes')); return Taste.ok(l) ? l : []; } catch { return []; } };
  const comboKey = ids => 'x:' + ids.slice().sort().join();

  // ---------- Danh sách chờ mua ----------
  const WAIT = 7;
  const daysTo = d => Math.round((Date.parse(d) - Date.parse(today())) / 86400000);
  const dueWish = () => data.wish.filter(w => daysTo(w.due) <= 0);
  const okWish = w => R.CATS[w.item?.cat] && R.COLORS[w.item?.color] && Array.isArray(w.item.occasions) && /^\d{4}-\d{2}-\d{2}$/.test(w.due);
  function wishSheet() {
    const list = [...data.wish].sort((a, b) => a.due.localeCompare(b.due)), looks = tasteLooks(null, true), gap = data.items.length >= 15 ? Buy.gaps(data.items, data.log, looks) : [];
    openSheet('Danh sách chờ mua', `
      ${list.map(w => { const n = daysTo(w.due); return `<button type="button" class="line" data-act="wish-open" data-id="${esc(w.id)}"><span class="mini">${safeImg(w.item.photo) ? `<img${raw(w.item.photo)} src="${safeImg(w.item.photo)}" alt="">` : dot(R.COLORS[w.item.color][1])}</span><span><b>${esc(w.item.name || R.CATS[w.item.cat])}</b><br><small class="${n <= 0 ? 'warn' : 'note'}">${n <= 0 ? 'Tới hẹn rồi, còn muốn mua không?' : `Còn ${n} ngày nữa hãy quyết`}</small></span></button>`; }).join('') || `<p class="note">Chưa có món nào. Khi chấm một món, bấm "Để đó ${WAIT} ngày" thì nó nằm ở đây.</p>`}
      <h2 class="tag">Tủ đang thiếu gì</h2>
      ${gap.length ? `<p class="note">Có thêm mấy món này thì phối được nhiều hơn. Không gấp, cũng không cần mua hết.</p>${gap.map(g => `<div class="line">${dot(R.COLORS[g.item.color][1])}<span><b>${esc(g.name)}</b><br><small class="note">Ghép được ${g.count} ${['shoes', 'bag'].includes(g.item.cat) ? 'bộ' : 'cách'}: ${g.occ.map(o => SHORT_OCC[o].toLowerCase()).join(', ')}</small></span></div>`).join('')}` : '<p class="note">Tủ của bạn đang đủ đồ, chưa thấy thiếu món nào.</p>'}`);
  }

  // ---------- Ảnh mặc thật ----------
  const mainKey = ids => ids.map(byId).filter(i => i && ['top', 'bottom', 'coat'].includes(i.cat)).map(i => i.id).sort().join();
  const wornShots = ids => { const k = mainKey(ids); return k ? data.worn.filter(w => mainKey(w.itemIds) === k).sort((a, b) => b.date.localeCompare(a.date)) : []; };
  function shotSheet(w) {
    openSheet('Bạn mặc ngày ' + viDate(w.date), `<img class="shot" src="${safeImg(w.photo)}" alt="Ảnh bạn mặc bộ này">
      <div class="row"><button data-act="shot-use" data-id="${esc(w.id)}">Xem bộ này</button><button class="danger" data-act="shot-del" data-id="${esc(w.id)}">Xoá ảnh</button></div>`);
  }

  // ---------- Biểu tượng ----------
  const ICONS = {"work":"<rect x=\"3\" y=\"7\" width=\"18\" height=\"13\" rx=\"2\"/><path d=\"M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 12h18\"/>","cafe":"<path d=\"M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M12 3v3\"/>","party":"<path d=\"M5 4h14l-7 8zM12 12v8M8 20h8\"/>","date":"<path d=\"M12 20S4 14.6 4 9a4.2 4.2 0 0 1 8-1.8A4.2 4.2 0 0 1 20 9c0 5.600-8 11-8 11z\"/>","travel":"<rect x=\"5\" y=\"7\" width=\"14\" height=\"13\" rx=\"2\"/><path d=\"M9 7V4h6v3M9 11v5M15 11v5\"/>","beach":"<path d=\"M3 12a9 9 0 0 1 18 0zM12 12v7a2 2 0 0 0 4 0M12 3v0\"/>","home":"<path d=\"M4 11l8-7 8 7M6 10v10h12V10\"/>","today":"<path d=\"M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.800-5.2L5 10l5.200-1.8zM19 16v4M17 18h4\"/>","closet":"<path d=\"M10 6a2 2 0 1 1 2 2v2l9 6.500a1 1 0 0 1-.6 1.800H3.600a1 1 0 0 1-.6-1.800L12 10\"/>","makeup":"<path d=\"M9 11h6v10H9zM10 11V6l4-3v8M8 15h8\"/>","saved":"<path d=\"M6 4h12v17l-6-4-6 4z\"/>","all":"<rect x=\"4\" y=\"4\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"13\" y=\"4\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"4\" y=\"13\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"13\" y=\"13\" width=\"7\" height=\"7\" rx=\"1\"/>","top":"<path d=\"M8 4l-5 3 2 4 2-1v10h10V10l2 1 2-4-5-3a4 4 0 0 1-8 0z\"/>","bottom":"<path d=\"M7 4h10l2 16h-5l-2-10-2 10H5z\"/>","coat":"<path d=\"M8 3L4 6v15h6V9zM16 3l4 3v15h-6V9zM8 3l4 6 4-6z\"/>","shoes":"<path d=\"M3 8l5 1 4 5 7 2a2 2 0 0 1 2 2v1H3z\"/>","socks":"<path d=\"M9 3h7v9l-5 7a3.500 3.500 0 0 1-5-5l3-3zM9 6h7\"/>","bag":"<path d=\"M4 9h16l-1 11H5zM9 9V7a3 3 0 0 1 6 0v2\"/>","acc":"<circle cx=\"7\" cy=\"14\" r=\"3.500\"/><circle cx=\"17\" cy=\"14\" r=\"3.500\"/><path d=\"M10.500 14a1.500 1.500 0 0 1 3 0M3.500 14L5 7M20.500 14L19 7\"/>","forgotten":"<circle cx=\"12\" cy=\"12\" r=\"8.500\"/><path d=\"M12 7v5l3 2\"/>","filter":"<path d=\"M4 7h16M7 12h10M10 17h4\"/>","down":"<path d=\"M8 4v10M8 14l3 6a2 2 0 0 0 3-2v-3h4a2 2 0 0 0 2-2.300l-1-6A2 2 0 0 0 17 5H8H4v9h4\"/>","refresh":"<path d=\"M19 8a8 8 0 0 0-14 1M5 4v5h5M5 16a8 8 0 0 0 14-1M19 20v-5h-5\"/>"};
  const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k] || ''}</svg>`;
  const circles = (map, current, act) => `<div class="circles">${Object.entries(map).map(([k, v]) =>
    `<button type="button" data-act="${act}" data-v="${k}" aria-pressed="${current === k}"><i>${icon(k)}</i>${esc(v)}</button>`).join('')}</div>`;
  const header = (small, title) => `<header><span>${esc(small)}</span><h1>${esc(title)}</h1></header>`;
  const SHORT_OCC = { work: 'Đi làm', cafe: 'Cà phê', party: 'Tiệc', date: 'Hẹn hò', travel: 'Du lịch', beach: 'Đi biển' };
  const dateLine = () => new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'numeric' });

  // Ngày lệch so với hôm nay, theo giờ trên máy.
  const dayOff = n => { const d = new Date(); d.setDate(d.getDate() + n); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-'); };
  const needBackup = () => data.items.length > 0 && (localStorage.getItem('lastBackup') || '') < dayOff(-14) && (localStorage.getItem('backupLater') || '') <= today();

  // Nhớ bộ đang xem để tắt app mở lại trong ngày vẫn còn.
  function keepOutfit() {
    if (state.outfit) localStorage.setItem('outfit', JSON.stringify({ date: today(), outfit: state.outfit, face: Object.fromEntries(faceMixes().map(([t, m]) => [t, m.id])) }));
    else localStorage.removeItem('outfit');
  }
  // Món chọn trước, nhớ trong ngày. Mỗi loại một món.
  // Soạn vali dùng chung bảng chọn, danh sách riêng nằm trong tripForm.
  const wanted = () => state.want.map(byId).filter(Boolean);
  const chosen = () => state.wantTrip ? state.tripForm.want.map(byId).filter(Boolean) : wanted();
  function setWant(ids) {
    state.want = ids; state.seen.clear(); state.seenLooks.clear();
    localStorage.setItem('want', JSON.stringify({ date: today(), ids }));
  }
  // Mở Soạn vali: giữ phần đang chọn dở, và mang theo món đã chọn trước ở màn Hôm nay.
  function openTripForm(t) {
    const key = t ? t.start + t.days.length : '';
    if (!state.tripForm || state.formFor !== key) {
      state.tripForm = t ? { start: t.start, days: t.days.length, beach: t.days.filter(d => d.type === 'beach').length, place: t.place, want: (t.want || []).filter(byId) } : { start: dayOff(1), days: 5, beach: 0, place: 'mild', want: [] };
      state.formFor = key; state.tripOpen = false;
    }
    const mine = state.want.join();
    if (mine && mine !== state.carriedWant && !(t && t.start <= today())) {
      state.wantTrip = true;
      for (const i of wanted()) if (i.cat !== 'socks' && !state.tripForm.want.includes(i.id)) toggleTrip(i);
    }
    state.carriedWant = mine;
  }
  const sour = (its, type) => Taste.score(readDislikes(), its, type) > 0 ? 1 : 0; // bộ giống điều đã chê
  const wantChanged = t => state.tripForm.want.slice().sort().join() !== (t.want || []).filter(byId).sort().join();
  function toggleTrip(item) {
    const f = state.tripForm; // chọn bao nhiêu cũng được, app không tự bỏ món nào
    if (f.want.includes(item.id)) { f.want = f.want.filter(x => x !== item.id); return; }
    f.want = f.want.concat(item.id);
  }
  function toggleWant(item) {
    if (state.want.includes(item.id)) return setWant(state.want.filter(x => x !== item.id));
    setWant(wanted().filter(i => i.cat !== item.cat && !(item.onePiece && i.cat === 'top') && !(item.cat === 'top' && i.onePiece)).map(i => i.id).concat(item.id));
  }
  function recallWant() {
    try { const k = JSON.parse(localStorage.getItem('want')); if (k.date === today() && Array.isArray(k.ids)) state.want = k.ids.filter(byId); } catch { /* chưa chọn món nào */ }
  }
  function wantBar(trip = false) {
    const list = trip ? state.tripForm.want.map(byId).filter(Boolean) : wanted(), k = trip ? ' data-v="trip"' : '';
    if (!list.length) return `<button type="button" class="wantadd" data-act="want"${k}><i>+</i><span><b>${trip ? 'Chọn trước món muốn mang' : 'Chọn trước món muốn mặc'}</b><small>${trip ? 'Để trống thì app tự soạn cả chuyến' : 'Để trống thì app gợi ý cả bộ'}</small></span></button>`;
    return `<div class="want"><small>${trip ? 'Soạn quanh món bạn chọn' : 'Phối theo món bạn chọn'}</small><div>${list.map(i => `<button type="button" data-act="want-off"${k} data-id="${esc(i.id)}" aria-label="Bỏ chọn ${esc(i.name || R.CATS[i.cat])}">${safeImg(i.photo) ? `<img${raw(i.photo)} src="${safeImg(i.photo)}" alt="">` : dot(R.COLORS[i.color]?.[1])}<em>×</em></button>`).join('')}<button type="button" class="more" data-act="want"${k} aria-label="Chọn thêm món">+</button></div></div>`;
  }
  function wantSheet() {
    const worn = R.lastWornMap(data.log), trip = state.wantTrip, mine = chosen(), cat = state.wantCat, n = mine.length;
    const list = data.items.filter(i => i.cat === cat), fit = i => trip ? R.fitsOccasion(i, 'travel') || (state.tripForm.beach > 0 && R.fitsOccasion(i, 'beach')) : R.fitsOccasion(i, state.ctx.occasion);
    const card = i => `<button type="button" class="tile" data-act="want-pick" data-id="${esc(i.id)}" aria-pressed="${mine.includes(i)}"><span class="ph">${safeImg(i.photo) ? `<img${raw(i.photo)} src="${safeImg(i.photo)}" alt="">` : dot(R.COLORS[i.color]?.[1])}</span><span>${esc(i.name || R.CATS[i.cat])}</span>${R.restLeft(i, worn, today()) ? restInfo(i) : ''}</button>`;
    const part = (title, l) => l.length ? `<h2>${title} · ${l.length}</h2><div class="grid three">${l.map(card).join('')}</div>` : '';
    const names = {}; for (const [k, v] of Object.entries(R.CATS)) { const c = mine.filter(i => i.cat === k).length; if (!(trip && k === 'socks')) names[k] = v + (c ? ` (${c})` : ''); }
    openSheet(trip ? 'Muốn mang món nào?' : 'Hôm nay muốn mặc gì?', `${chips(names, cat, 'want-cat')}
      ${part(trip ? 'Hợp đi chơi' : 'Hợp ' + SHORT_OCC[state.ctx.occasion].toLowerCase(), list.filter(fit))}${part('Món khác', list.filter(i => !fit(i)))}
      ${list.length ? '' : '<p class="note">Tủ chưa có loại này.</p>'}
      <div class="wantgo"><button class="primary" data-act="${trip ? 't-plan' : 'want-go'}">${trip ? `Soạn ${state.tripForm.days} ngày${n ? ` với ${n} món đã chọn` : ', app tự chọn'}` : n ? `Phối với ${n} món đã chọn` : 'Gợi ý cả bộ'}</button></div>`);
  }
  function recallOutfit() {
    try {
      const k = JSON.parse(localStorage.getItem('outfit'));
      if (!k || k.date !== today() || !Array.isArray(k.outfit.ids) || !Array.isArray(k.outfit.missing)) return;
      const ids = k.outfit.ids.filter(byId);
      if (!ids.length) return;
      state.outfit = { ...k.outfit, ids, missing: k.outfit.missing.filter(c => R.CATS[c]) }; mix(false);
      for (const t of Object.keys(FACE)) { const m = Mix.all(data.cosmetics, t).find(x => x.id === k.face?.[t]); if (m) state.makeup.mixes[t] = m; }
    } catch { /* dữ liệu nhớ bị hỏng thì bỏ qua */ }
  }

  // ---------- Soạn vali ----------
  const TRIP_PLACES = { mild: 'Mát', hot: 'Nóng', cold: 'Lạnh' };
  const okTrip = t => !!t && /^\d{4}-\d{2}-\d{2}$/.test(t.start) && !!TRIP_PLACES[t.place] && Array.isArray(t.days) && t.days.length > 0 && t.days.length <= T.MAX_DAYS
    && t.days.every(d => d && ['travel', 'beach'].includes(d.type) && Array.isArray(d.ids)) && Array.isArray(t.checked) && (t.want === undefined || Array.isArray(t.want));
  const readTrip = () => { try { const t = JSON.parse(localStorage.getItem('trip')); return okTrip(t) ? t : null; } catch { return null; } };
  // Giày, túi của các chuyến đã đi, để chuyến sau đổi cái khác.
  const okPast = p => Array.isArray(p) && p.every(x => x && typeof x.start === 'string' && Array.isArray(x.ids));
  const readPast = () => { try { const p = JSON.parse(localStorage.getItem('tripPast')); return okPast(p) ? p : []; } catch { return []; } };
  const carried = t => [...new Set(t.days.flatMap(d => d.ids))].filter(id => ['shoes', 'bag'].includes(byId(id)?.cat));
  const saveTrip = t => {
    const old = state.trip;
    if (old && old.start <= today() && (!t || t.start !== old.start)) localStorage.setItem('tripPast', JSON.stringify([{ start: old.start, ids: carried(old) }, ...readPast().filter(x => x.start !== old.start)].slice(0, 6)));
    state.trip = t; if (t) localStorage.setItem('trip', JSON.stringify(t)); else localStorage.removeItem('trip'); };
  const tripEnd = t => T.dateAdd(t.start, t.days.length - 1);
  const tripShape = t => ({ start: t.start, place: t.place, types: t.days.map(d => d.type) });
  const wornId = n => `trip-${state.trip.start}-${n}`;
  const isWorn = n => data.log.some(e => e.id === wornId(n));
  const shortDate = s => s.slice(8) + '/' + s.slice(5, 7);
  // Bộ phối sẵn cộng với bộ bạn đã lưu.
  function allLooks() {
    const mine = data.saved.map(s => ({ id: 's' + s.id, occ: [okCtx(s.ctx || {}).occasion], ids: s.itemIds, note: savedNote(s) }))
      .filter(m => !L.lookOf(m.ids)?.occ.includes(m.occ[0])); // trùng bộ phối sẵn thì thôi, khỏi ra gấp đôi
    return L.LOOKS.concat(mine);
  }
  // Bỏ bộ dính điều bạn đã chê: dính nặng thì né hẳn, dính nhẹ thì thỉnh thoảng mới ra.
  function tasteLooks(occasion, all) {
    const list = readDislikes(); if (!list.length) return allLooks();
    return allLooks().filter(l => {
      if (l.id.startsWith('s')) return true; // bộ bạn tự lưu thì luôn giữ
      const its = l.ids.map(byId).filter(Boolean), n = Taste.score(list, its, occasion);
      return n === 0 || (n === 1 && (all || Math.random() < 0.25));
    });
  }
  // Còn 1-2 ngày là đi thì để dành đồ trong vali, coi như đang nghỉ giặt.
  function dailyLog() {
    const t = state.trip, now = today();
    if (!t || now >= t.start || T.dateAdd(now, 2) < t.start) return data.log;
    return data.log.concat({ id: 'vali', date: now, itemIds: t.days.flatMap(d => d.ids) });
  }
  function tripCard() {
    const t = state.trip, now = today();
    if (t && now <= tripEnd(t)) {
      const n = t.days.findIndex((d, k) => T.dateAdd(t.start, k) === now);
      return `<button type="button" class="tripcard" data-act="trip">${icon('travel')}<span><b>${n < 0 ? 'Vali cho chuyến ' + shortDate(t.start) : 'Đang đi chơi, ngày ' + (n + 1)}</b><small>${n < 0 ? `${t.days.length} ngày, chạm để xem lịch mặc và xếp đồ` : 'Chạm để xem bộ hôm nay'}</small></span></button>`;
    }
    return ['travel', 'beach'].includes(state.ctx.occasion) ? `<button type="button" class="tripcard" data-act="trip">${icon('travel')}<span><b>Đi dài ngày?</b><small>Soạn vali: app chọn đồ cho từng ngày</small></span></button>` : '';
  }
  function viewTrip() {
    const t = state.trip, f = state.tripForm;
    const opts = (from, to, cur) => Array.from({ length: to - from + 1 }, (_, k) => `<option${k + from === cur ? ' selected' : ''}>${k + from}</option>`).join('');
    const form = `<div class="tripform"><label>Ngày đi<input type="date" id="t-start" value="${esc(f.start)}"></label>
        <label>Số ngày<select id="t-days">${opts(2, T.MAX_DAYS, f.days)}</select></label>
        <label>Mấy ngày đi biển<select id="t-beach">${opts(0, f.days, f.beach)}</select></label></div>
      <h2>Thời tiết</h2>${chips(TRIP_PLACES, f.place, 't-place')}
      ${wantBar(true)}
      <div class="row"><button class="primary" data-act="t-plan">${t ? 'Soạn lại từ đầu' : 'Soạn đồ cho tui'}</button></div>`;
    let h = `<button class="back" data-act="t-back">‹ Hôm nay</button>` + header(t ? `${shortDate(t.start)} tới ${shortDate(tripEnd(t))}, ${t.days.length} ngày` : 'Đi chơi dài ngày', 'Soạn vali');
    if (!t) return h + form + '<p class="note">Ưu tiên đồ chưa mặc hoặc ít mặc. Quần, váy, áo khoác có thể mặc lại một lần, app chỉ lấy 1 đôi giày và 1 túi, chuyến sau đổi cái khác. Tự chọn trước thì mang bao nhiêu cũng được.</p>';
    const now = today(), asked = (t.want || []).map(byId).filter(Boolean), rp = T.report(asked, data.items, t.days, t.place), out = rp.left.map(x => x.item);
    const nm = i => esc(i.name || R.CATS[i.cat]);
    if (asked.length) h += `<div class="tripsay"><b>${rp.left.length ? `Đã xếp ${rp.placed}/${rp.total} món bạn chọn` : `Đủ ${rp.total} món bạn chọn`}</b>${[...new Set(rp.left.map(x => x.why))].map(why => `<p class="miss">Chưa xếp được <b>${rp.left.filter(x => x.why === why).map(x => nm(x.item)).join(', ')}</b>: ${esc(why)}.</p>`).join('')}${rp.added.map(x => `<p>App thêm ${x.items.map(nm).join(', ')}: ${esc(x.why)}.</p>`).join('')}</div>`;
    if (wantChanged(t)) h += `<div class="remind"><span>Món muốn mang đã đổi, lịch dưới đây chưa theo.</span><button data-act="t-plan">Soạn lại</button></div>`;
    h += `<h2>Lịch mặc</h2><div class="days">${t.days.map((d, n) => {
      const its = d.ids.map(byId).filter(Boolean), date = T.dateAdd(t.start, n);
      return `<button type="button" data-act="t-day" data-v="${n}"${date === now ? ' class="now"' : ''}><span class="cover">${its.filter(i => ['top', 'bottom', 'coat', 'shoes'].includes(i.cat)).slice(0, 4).map(i => safeImg(i.photo) ? `<img${raw(i.photo)} src="${safeImg(i.photo)}" alt="${esc(i.name)}">` : dot(R.COLORS[i.color]?.[1])).join('') || '<small>Chưa có đồ hợp</small>'}</span>
        <b>Ngày ${n + 1}</b><small>${shortDate(date)} · ${d.type === 'beach' ? 'Đi biển' : 'Đi phố'}${isWorn(n) ? ' · Đã mặc' : ''}</small></button>`;
    }).join('')}</div>`;
    const p = T.packing(data.items, t.days, t.place); p.list.push(...out.map(item => ({ item, on: [] }))); const all = p.list.length + p.extras.length;
    const key = x => x.item ? x.item.id : 'x:' + x.split(':')[0], done = p.list.concat(p.extras).filter(x => t.checked.includes(key(x))).length;
    const tick = (k, body) => `<button type="button" class="tick" role="checkbox" aria-checked="${t.checked.includes(k)}" data-act="t-check" data-id="${esc(k)}"><i></i>${body}</button>`;
    h += `<h2>Xếp vali · ${done}/${all}</h2>${p.list.map(x => tick(key(x), `<span class="mini">${safeImg(x.item.photo) ? `<img${raw(x.item.photo)} src="${safeImg(x.item.photo)}" alt="">` : dot(R.COLORS[x.item.color]?.[1])}</span><span>${esc(x.item.name || R.CATS[x.item.cat])}<small>${x.on.length ? 'Ngày ' + x.on.join(', ') : 'Mang thêm, chưa xếp ngày nào'}${asked.length && !asked.includes(x.item) ? ' · app thêm' : ''}</small></span>`)).join('')}
      ${p.extras.map(x => tick(key(x), `<span>${esc(x)}</span>`)).join('')}`;
    return h + `<details${state.tripOpen ? ' open' : ''}><summary>Đổi ngày đi, thời tiết, món muốn mang</summary>${form}<p class="note">Soạn lại sẽ thay hết lịch mặc và dấu đã xếp.</p></details>
      <div class="row"><button class="danger" data-act="t-del">Xoá chuyến này</button></div>`;
  }
  function daySheet(n) {
    const t = state.trip, d = t.days[n], date = T.dateAdd(t.start, n), its = d.ids.map(byId).filter(Boolean), worn = isWorn(n);
    state.tripDay = n;
    const notes = d.note ? [d.note] : R.styleNotes(its, { occasion: d.type, place: t.place, dresscode: 'free', style: 'basic' });
    openSheet(`Ngày ${n + 1}, ${shortDate(date)}`, `${its.length ? board(its, its.some(i => i.onePiece), 'none') : '<p class="warn">Không còn món hợp cho ngày này. Thử đổi đi phố hoặc đi biển.</p>'}
      ${d.auto ? `<p class="note">${d.own ? 'Bộ này app ghép quanh món bạn chọn.' : 'Bộ này app tự ghép vì hết bộ phối sẵn hợp.'}</p>` : ''}
      ${notes.map(x => `<div class="line">${esc(x)}</div>`).join('')}
      <p class="note">${its.map(i => esc(i.name || R.CATS[i.cat])).join(', ')}</p>
      ${worn ? '' : `<div class="row"><button data-act="t-swap">Đổi bộ khác</button><button data-act="t-type">${d.type === 'beach' ? 'Đổi thành đi phố' : 'Đổi thành đi biển'}</button></div>`}
      ${date <= today() && its.length ? `<div class="row"><button class="${worn ? '' : 'primary'}" data-act="t-worn">${worn ? 'Bỏ dấu đã mặc' : 'Mặc bộ này'}</button></div>` : ''}`);
  }
  function changeDay(n, type) {
    const t = state.trip, days = t.days.map((d, k) => k === n && type ? { ...d, type } : d);
    const old = t.days[n].look; if (old) state.tripSeen.add(old);
    const opts = { must: (t.want || []).map(byId).filter(Boolean), seen: state.tripSeen, seenAuto: state.tripAuto, rejected: readRejected(), sour }, shape = tripShape({ ...t, days });
    let next = T.swapDay(tasteLooks(days[n].type), data.items, data.log, shape, days, n, opts);
    if (!next) { toast('Hết đồ hợp cho ngày này'); return; }
    // Đi hết vòng bộ phối sẵn thì quay lại từ đầu, khỏi phải tự ghép.
    if (next.auto && !next.own && state.tripSeen.size > 1) { state.tripSeen.clear(); if (!type && old) state.tripSeen.add(old); const again = T.swapDay(tasteLooks(days[n].type), data.items, data.log, shape, days, n, opts); if (again && !again.auto) next = again; }
    const list = t.days.slice(); list[n] = next; const packed = new Set(list.flatMap(d => d.ids));
    saveTrip({ ...t, days: list, checked: t.checked.filter(k => k.startsWith('x:') || packed.has(k) || (t.want || []).includes(k)) });
    render(); daySheet(n);
  }

  // ---------- Màn hình ----------
  function render() {
    keepOutfit();
    document.querySelectorAll('#tabs button').forEach(b => b.toggleAttribute('aria-current', false));
    $(`#tabs [data-tab="${state.tab === 'trip' ? 'today' : state.tab}"]`).setAttribute('aria-current', 'page');
    view.innerHTML = ({ today: viewToday, closet: viewCloset, makeup: viewMakeup, saved: viewSaved, trip: viewTrip })[state.tab]();
  }

  function viewToday() {
    const extra = (state.ctx.dresscode !== 'free' ? 1 : 0) + (state.ctx.style !== 'basic' ? 1 : 0);
    let h = header(dateLine(), 'Hôm nay mặc gì?') + circles(SHORT_OCC, state.ctx.occasion, 'occasion') + `
      <div class="bar"><select id="place" aria-label="Ở đâu, thời tiết">${Object.entries(R.PLACES).map(([k, v]) => `<option value="${k}"${k === state.ctx.place ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select>
        <button data-act="toggle-filter" aria-expanded="${state.showFilter}">${icon('filter')}Lọc${extra ? ' · ' + extra : ''}</button></div>
      ${state.showFilter ? `<h2>Dresscode</h2>${chips(R.DRESSCODES, state.ctx.dresscode, 'dresscode')}<h2>Kiểu phối</h2>${chips(R.STYLES, state.ctx.style, 'style')}` : ''}
      ${data.items.length ? wantBar() : ''}
      ${state.outfit ? '' : '<div class="row"><button class="primary" data-act="suggest">Gợi ý cho tui</button></div>'}`;
    if (needBackup()) h += `<div class="remind"><span>${localStorage.getItem('lastBackup') ? 'Hơn 2 tuần chưa sao lưu tủ đồ.' : 'Nhớ sao lưu tủ đồ, đồ chỉ nằm trên máy này.'}</span><button data-act="export">Sao lưu</button><button data-act="backup-later">Để sau</button></div>`;
    if (dueWish().length) h += `<div class="remind"><span>${dueWish().length} món chờ mua đã tới hẹn. Còn muốn mua không?</span><button data-act="wish">Xem</button></div>`;
    if (data.items.length) h += tripCard();
    if (!data.items.length) return h + `<p class="note">Tủ còn trống. Qua mục Tủ đồ để thêm vài món: ít nhất một áo, một quần hoặc váy và một đôi giày.</p>`;
    const o = state.outfit;
    if (!o) return h;
    const items = o.ids.map(byId).filter(Boolean);
    const onePiece = items.some(i => i.onePiece);
    const slots = Object.keys(R.CATS).filter(c => !(c === 'top' && onePiece && !items.some(i => i.cat === 'top')));
    h += `<h2 class="tag">${o.look?.startsWith('s') ? 'Bộ bạn đã lưu' : o.look ? 'Bộ phối sẵn' : o.newId ? 'Phối thử món mới' : wanted().length ? 'Phối theo món bạn chọn' : 'Bộ app tự ghép'}<small>Chạm vào món để đổi</small></h2>`;
    if (o.newId && byId(o.newId)) h += `<p class="note">Quanh món: ${esc(byId(o.newId).name || R.CATS[byId(o.newId).cat])}. Ưng thì bấm Lưu bộ.</p>`;
    if (o.missing.length) h += `<p class="warn">Không còn món hợp lệ: ${o.missing.map(c => R.CATS[c].toLowerCase()).join(', ')}. Chạm ô trống để tự chọn, kể cả đồ đang nghỉ.</p>`;
    if (!o.look) h += R.ruleWarnings(items, state.ctx).map(w => `<p class="warn">${w}</p>`).join('');
    h += board(items, onePiece);
    h += `<div class="actions">
      ${!o.look?.startsWith('s') && !o.missing.length ? `<button data-act="reject" aria-label="Chê bộ này">${icon('down')}</button>` : ''}
      <button data-act="save" aria-label="Lưu bộ">${icon('saved')}</button>
      <button data-act="again" aria-label="Đổi bộ khác">${icon('refresh')}</button>
      <button class="primary" data-act="wear">Mặc bộ này</button></div>
      <div class="duo"><button class="quiet" data-act="wear-yesterday">Hôm qua tui mặc</button><button class="quiet" data-act="shot-add">Thêm ảnh mặc thật</button></div><input type="file" id="wphoto" accept="image/*" hidden>`;
    const shots = wornShots(o.ids);
    if (shots.length) h += `<button type="button" class="line" data-act="shot-open" data-id="${esc(shots[0].id)}"><img class="thumb" src="${safeImg(shots[0].photo)}" alt=""><span><b>Bạn mặc bộ này rồi</b><br><small class="note">${viDate(shots[0].date)}, chạm để xem ảnh</small></span></button>`;
    h += `<div class="chips swap">${slots.filter(cat => !items.some(i => i.cat === cat)).map(cat => `<button type="button" class="chip" data-act="pick" data-v="${cat}">+ ${R.CATS[cat].toLowerCase()}</button>`).join('')}</div>`;
    const notes = o.note ? [o.note] : R.styleNotes(items, state.ctx);
    if (notes.length) h += `<h2>Mặc sao cho đẹp</h2>${notes.map(n => `<div class="line">${esc(n)}</div>`).join('')}`;
    h += `<h2>Make up đi kèm</h2>${makeupLines()}`;
    return h;
  }

  // Bày cả bộ lên một bảng trắng như trang tạp chí; chạm vào món để đổi.
  function board(items, onePiece, act = 'swap') {
    const seen = {};
    return `<div class="board${onePiece ? ' one' : ''}">${items.map(it => {
      const second = seen[it.cat]; seen[it.cat] = true;
      const slot = !second ? it.cat : it.cat === 'top' ? 'over' : it.cat + '2';
      const img = safeImg(it.photo), name = esc(it.name || R.CATS[it.cat]);
      return `<button type="button" class="piece p-${slot}${raw(img) ? ' raw' : ''}" data-act="${act}" data-id="${esc(it.id)}" aria-label="${act === 'swap' ? 'Đổi ' : ''}${name}">
        ${img ? `<img src="${img}" alt="">` : `${dot(R.COLORS[it.color]?.[1])}<small>${name}</small>`}</button>`;
    }).join('')}</div>`;
  }

  function viewForgotten() {
    const worn = R.lastWornMap(data.log), now = today();
    const idle = data.items.map(i => ({ i, d: R.idleDays(i, worn, now) }));
    const never = idle.filter(x => x.d === null);
    const old = idle.filter(x => x.d !== null && x.d > R.FORGOTTEN_DAYS).sort((a, b) => b.d - a.d);
    const grid = list => `<div class="grid">${list.map(x => tile(x.i, 'build', `<small>${x.d === null ? 'Chưa mặc lần nào' : x.d + ' ngày chưa mặc'}</small>`)).join('')}</div>`;
    return `<p class="note">Chạm vào một món, app phối cả bộ quanh món đó theo dịp đang chọn ở mục Hôm nay.</p>
      ${old.length ? `<h2>Hơn ${R.FORGOTTEN_DAYS} ngày chưa mặc · ${old.length}</h2>${grid(old)}` : ''}
      ${never.length ? `<h2>Chưa mặc lần nào · ${never.length}</h2>${grid(never)}` : ''}
      ${old.length || never.length ? '' : '<p class="note">Không có món nào bị bỏ quên.</p>'}`;
  }

  function viewCloset() {
    const list = data.items.filter(i => state.filter === 'all' || i.cat === state.filter);
    return `${header(data.items.length + ' món', 'Tủ đồ')}
      ${circles({ all: 'Tất cả', ...R.CATS, forgotten: 'Bị quên' }, state.filter, 'filter')}
      <button class="fab" data-act="add-item" aria-label="Thêm món"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>
      <button type="button" class="wantadd" data-act="buy"><i>?</i><span>Có nên mua không?<small>Đang ở tiệm thì chấm thử trước khi mua</small></span></button>
      <button type="button" class="quiet wishlink" data-act="wish">Danh sách chờ mua${data.wish.length ? ' · ' + data.wish.length : ''}, tủ đang thiếu gì ›</button>
      ${state.filter === 'forgotten' ? viewForgotten() : `<div class="grid three">${list.map(i => tile(i, 'edit-item')).join('')}</div>
      ${list.length ? '' : '<p class="note">Chưa có món nào ở đây.</p>'}`}`;
  }

  const FACE = { eye: 'Mắt', blush: 'Má', lip: 'Môi' };
  const faceMixes = () => Object.keys(FACE).map(t => [t, state.makeup?.mixes[t]]).filter(([, m]) => m);
  const myCosmetics = () => data.cosmetics.filter(c => R.COSMETICS[c.type]);
  // Bản gọn ở màn Hôm nay, chạm vào thì mở cách đánh từng bước.
  function makeupLines() {
    const m = faceMixes();
    return m.length ? `${m.map(([t, x]) => `<button type="button" class="line" data-act="mk-open" data-v="${t}"><span class="dots">${x.steps.map(s => dot(safeHex(s.shade.hex))).join('')}</span><span style="flex:1"><b>${FACE[t]}</b> ${esc(x.name)}</span><span class="note">›</span></button>`).join('')}
      <div class="row"><button data-act="remix">Đổi make up</button><button data-act="mk-open">Xem cách đánh</button></div>`
      : '<p class="note">Chưa có mỹ phẩm. Thêm ở mục Make up.</p>';
  }
  function viewMakeup() {
    const items = (state.outfit?.ids || []).map(byId).filter(Boolean), m = faceMixes(), n = myCosmetics().length;
    let h = header(items.length ? `${R.OCCASIONS[state.ctx.occasion]} · ${R.PLACES[state.ctx.place]}` : dateLine(), 'Make up');
    if (!n) h += '<p class="note">Chưa có mỹ phẩm nào. Vào Đã lưu, bấm Nhập thêm đồ, hoặc tự thêm ở dưới.</p>';
    else if (!items.length) h += `<p>Chọn bộ đồ trước, tui phối mắt, má, môi theo bộ đó.</p>
      <div class="row"><button data-act="mk-outfit">Qua chọn đồ</button>${data.items.length ? '<button class="primary" data-act="suggest">Gợi ý luôn cho tui</button>' : ''}</div>`;
    else h += `<button type="button" class="mkfit" data-act="mk-outfit"><span class="mkpics">${items.map(i => safeImg(i.photo) ? `<img${raw(i.photo)} src="${safeImg(i.photo)}" alt="${esc(i.name || R.CATS[i.cat])}">` : dot(R.COLORS[i.color]?.[1])).join('')}</span><small>Bộ đang chọn, chạm để đổi ›</small></button>
      <p>${esc(Mix.why(items, m.map(x => x[1])))}</p>
      <p class="note">Đánh mắt trước để phấn rơi còn lau được, rồi tới má, môi sau cùng.</p>
      ${m.map(([t, x], k) => mixCard(t, x, k + 1)).join('')}
      <div class="row"><button class="primary" data-act="remix">Đổi make up</button></div>`;
    return h + `<details class="stock" data-mix="stock"${!n || state.mixOpen?.stock ? ' open' : ''}><summary>Kho mỹ phẩm · ${n} món</summary>${stock()}</details>`;
  }
  function stock() {
    const list = data.cosmetics.filter(c => c.type === state.cfilter);
    return `${chips(R.COSMETICS, state.cfilter, 'cfilter')}
      <div class="row"><button data-act="add-cos">Thêm mỹ phẩm</button></div>
      <h2>${R.COSMETICS[state.cfilter]}</h2>
      ${list.map(c => `<button type="button" class="line" data-act="edit-cos" data-id="${esc(c.id)}">${c.shades.length > 4 ? `<span class="pal full" style="grid-template-columns:repeat(${Number(c.cols) || 5},1fr)">${c.shades.map(s => `<i style="background:${safeHex(s.hex)}"></i>`).join('')}</span>` : c.shades.map(s => dot(s.hex)).join('')}<span>${esc(c.name)} <span class="note">· ${R.INTENSITY[c.intensity].toLowerCase()}</span></span></button>`).join('')
        || '<p class="note">Chưa có món nào.</p>'}
      ${Mix.MIXES[state.cfilter] && list.length ? `<h2>Cách mix ${R.COSMETICS[state.cfilter].toLowerCase()}</h2>${Mix.all(data.cosmetics, state.cfilter).filter(m => m.steps.length > 1).map(m => `<details><summary>${m.steps.map(s => dot(safeHex(s.shade.hex))).join('')} ${esc(m.name)} <span class="note">· ${esc(m.occ.map(o => SHORT_OCC[o] || R.OCCASIONS[o]).join(', '))}</span></summary>${mixSteps(m)}</details>`).join('') || '<p class="note">Chưa đủ màu để mix.</p>'}` : ''}`;
  }

  function viewSaved() {
    const names = ids => ids.map(byId).filter(Boolean).map(i => esc(i.name || R.CATS[i.cat])).join(', ') || 'Các món đã bị xoá';
    const log = [...data.log].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 14);
    const cover = ids => ids.map(byId).filter(i => i && ['top', 'bottom', 'coat', 'shoes'].includes(i.cat)).slice(0, 4)
      .map(i => safeImg(i.photo) ? `<img${raw(i.photo)} src="${safeImg(i.photo)}" alt="${esc(i.name)}">` : dot(R.COLORS[i.color]?.[1])).join('');
    return `${header('Lookbook của bạn', 'Đã lưu')}
      ${data.saved.length ? `<div class="looks">${data.saved.map(s => `<div><button type="button" class="cover" data-act="use-saved" data-id="${esc(s.id)}" aria-label="Xem ${names(s.itemIds)}">${cover(s.itemIds)}</button>
        <div class="cap"><span>${esc(SHORT_OCC[okCtx(s.ctx || {}).occasion] || '')}</span><button class="danger" data-act="del-saved" data-id="${esc(s.id)}">Xoá</button></div></div>`).join('')}</div>` : '<p class="note">Chưa lưu bộ nào. Ở màn Hôm nay, bấm hình dấu trang để lưu.</p>'}
      ${readRejected().size ? `<div class="row"><button data-act="unreject">Hiện lại ${readRejected().size} bộ đã bỏ</button></div>` : ''}
      ${readDislikes().length ? `<details><summary>Điều bạn đã chê · ${readDislikes().length}</summary>${readDislikes().map(t => `<div class="line"><span style="flex:1"><b>${Taste.REASONS[t.reason]}</b><br><small class="note">${esc(t.text)}</small></span><button data-act="g-undo" data-id="${esc(t.id)}">Bỏ</button></div>`).join('')}</details>` : ''}
      ${data.worn.length ? `<details open><summary>Ảnh mặc thật · ${data.worn.length}</summary><div class="grid three">${[...data.worn].sort((a, b) => b.date.localeCompare(a.date)).map(w => `<button type="button" class="shotbtn" data-act="shot-open" data-id="${esc(w.id)}" aria-label="Ảnh ngày ${viDate(w.date)}"><img src="${safeImg(w.photo)}" alt=""></button>`).join('')}</div></details>` : ''}
      <details><summary>Đã mặc gần đây</summary>${log.map(e => `<div class="line"><span style="flex:1"><b>${viDate(e.date)}</b><br>${names(e.itemIds)}</span>
        <button class="danger" data-act="del-log" data-id="${esc(e.id)}">Bỏ</button></div>`).join('') || '<p class="note">Chưa có.</p>'}</details>
      <details open><summary>Sao lưu</summary><p class="note">Đồ và ảnh chỉ nằm trên máy này. Thỉnh thoảng lưu một file vào iCloud để không bị mất.</p>
      <div class="row"><button data-act="export">Sao lưu ra file</button><button data-act="import">Khôi phục từ file</button></div>
      <input type="file" id="restore" accept="application/json,.json" hidden>
      <div class="row"><button data-act="merge">Nhập thêm đồ</button></div>
      <p class="note">Chỉ cộng món mới từ file, không xoá hay ghi đè món đang có.</p>
      <div class="row"><button data-act="photos">Chỉ thay ảnh</button></div>
      <p class="note">Thay ảnh đồ bằng file ảnh đã tách nền. Nhãn, bộ đã lưu và lịch mặc giữ nguyên.</p>
      <input type="file" id="photos" accept="application/json,.json" hidden>
      <input type="file" id="merge" accept="application/json,.json" hidden></details>`;
  }

  function gripeSheet() {
    const g = state.gripe, its = state.outfit.ids.map(byId).filter(Boolean), reasons = { ...Taste.REASONS, occ: 'Không hợp ' + SHORT_OCC[state.ctx.occasion].toLowerCase() };
    openSheet('Chê chỗ nào?', `${chips(reasons, g.reason, 'g-reason')}
      ${g.reason === 'other' ? '<p class="note">Chỉ bỏ đúng bộ này.</p>' : `<h2>Tại món nào? Chọn tối đa 2, không rõ thì bỏ qua</h2><div class="grid three">${its.filter(i => i.cat !== 'socks').map(i => tile(i, 'g-item', '').replace('<button', `<button aria-pressed="${g.bad.includes(i.id)}"`)).join('')}</div>
      <p class="note">${g.bad.length ? 'App sẽ né hẳn các bộ tương tự.' : 'App sẽ cho các bộ tương tự ra ít lại.'}</p>`}
      <div class="wantgo"><button class="primary" data-act="g-save">Bỏ bộ này</button></div>`);
  }

  // ---------- Gợi ý ----------
  const savedNote = s => s.note || L.lookOf(s.itemIds)?.note || '';
  function suggest() {
    // Ưu tiên bộ phối sẵn và bộ bạn đã lưu; không có bộ hợp mới để app tự ghép.
    const occ = state.ctx.occasion, bad = readDislikes(), rejected = readRejected(), log = dailyLog();
    const fine = ids => !rejected.has(comboKey(ids)) && Taste.score(bad, ids.map(byId).filter(Boolean), occ) < 1;
    const must = wanted(), all = tasteLooks(occ);
    let fresh = must.length ? null : L.tryNew(all, data.items, log, state.ctx, today(), { rejected, seen: state.seen });
    if (fresh && !fine(fresh.ids)) fresh = null;
    const found = fresh ? null : L.pickLook(all, data.items, log, state.ctx, today(), { seen: state.seenLooks, rejected, must, once: must.length > 0 });
    if (fresh) state.outfit = { ids: fresh.ids, missing: [], newId: fresh.newId };
    else if (found) state.outfit = { ids: found.ids, missing: [], look: found.id, note: found.note };
    else {
      // Tự ghép thì thử vài lần cho ra bộ không dính điều đã chê.
      let r; for (let n = 0; n < 12; n++) { r = R.suggest(data.items, log, state.ctx, today(), { seen: state.seen, must }); if (fine(r.items.map(i => i.id))) break; }
      state.outfit = { ids: r.items.map(i => i.id), missing: r.missing };
    }
    mix(false);
  }
  const mixMode = type => localStorage.getItem('mixMode-' + type) === 'one' ? 'one' : 'mix';
  // Sơ đồ nhỏ của bảng mắt, ô cần dùng được khoanh lại.
  const palette = (c, pan) => pan && c.cols && c.shades.every((x, n) => x.pan === n + 1)
    ? `<span class="pal" style="grid-template-columns:repeat(${Number(c.cols)},1fr)" role="img" aria-label="Hàng ${Math.ceil(pan / c.cols)}, ô ${(pan - 1) % c.cols + 1}">${c.shades.map(x => `<i style="background:${safeHex(x.hex)}"${x.pan === pan ? ' class="on"' : ''}></i>`).join('')}</span>` : '';
  const stepKind = s => s.pan ? (s.cosmetic.cols ? `hàng ${Math.ceil(s.pan / s.cosmetic.cols)}, ô ${(s.pan - 1) % s.cosmetic.cols + 1}` : '') : (Mix.TEXTURES[s.cosmetic.type]?.[Mix.textureOf(s.cosmetic)] || '').toLowerCase();
  const mixSteps = m => m.steps.map((s, n) => `<div class="line"><b class="stepno">${n + 1}</b>${dot(safeHex(s.shade.hex))}<span style="flex:1"><b>${esc(s.pan ? s.shade.label : s.cosmetic.name)}</b> <span class="note">${s.pan ? esc(s.cosmetic.name) + ', ' : '· '}${stepKind(s)}</span><br>${esc(s.zone)}<br><span class="note">${esc(s.role)}</span></span>${palette(s.cosmetic, s.pan)}</div>`).join('');
  function mixCard(type, m, step) {
    const eye = type === 'eye';
    return `<details class="mixcard" data-mix="${type}"${(state.mixOpen ||= {})[type] === false ? '' : ' open'}><summary>${m.steps.map(s => dot(safeHex(s.shade.hex))).join('')} ${step}. ${FACE[type]}: ${esc(m.name)}</summary>
      ${chips(eye ? { mix: 'Nhiều ô', one: 'Một ô' } : { mix: 'Mix nhiều màu', one: 'Một màu' }, mixMode(type), 'mix-' + type)}
      ${mixSteps(m)}<ul class="tips">${Mix.tips(m, state.ctx).map(t => `<li>${esc(t)}</li>`).join('')}</ul></details>`;
  }
  document.addEventListener('toggle', ev => { const t = ev.target.dataset?.mix; if (t) (state.mixOpen ||= {})[t] = ev.target.open; }, true);
  // only: chỉ chọn lại một phần, hai phần kia giữ nguyên.
  function mix(shuffle, only) {
    const items = state.outfit.ids.map(byId).filter(Boolean), seen = state.mixSeen ||= {};
    const pick = (type, opts) => {
      if (only && only !== type) return state.makeup?.mixes[type] || null;
      const last = shuffle ? seen[type] || [] : [], m = Mix.suggest(data.cosmetics, items, state.ctx, { type, mode: mixMode(type), avoid: last, ...opts });
      seen[type] = m ? [...last, m.id].slice(-4) : [];
      return m;
    };
    // Má chọn trước, son theo tông má; má đậm thì son dịu lại.
    const blush = pick('blush'), lip = pick('lip', { tone: blush?.tone, with: blush?.level }), tone = blush?.tone || (lip?.tone === 'neutral' ? undefined : lip?.tone);
    const eye = pick('eye', { tone, with: Math.max(blush?.level || 0, lip?.level || 0) });
    state.makeup = { mixes: { eye, blush, lip } };
  }

  async function wear(date = today()) {
    const ids = state.outfit.ids.filter(byId);
    if (!ids.length) return toast('Chưa chọn món nào');
    // Mỗi ngày một dòng cho mỗi bộ; bấm lại trong ngày với bộ khác thì cộng thêm (thay đồ giữa ngày).
    const same = data.log.find(e => e.date === date && e.itemIds.slice().sort().join() === ids.slice().sort().join());
    if (same) return toast('Bộ này đã ghi cho ngày đó rồi');
    const entry = { id: uid(), date, itemIds: ids };
    await DB.put('log', entry); data.log.push(entry);
    render(); toast(date === today() ? 'Đã ghi. Quần áo sẽ nghỉ 3 ngày.' : 'Đã ghi là mặc hôm qua.');
  }

  function openSheet(title, html) {
    sheet.innerHTML = `<div class="head"><b>${esc(title)}</b><button type="button" data-act="close">Đóng</button></div>${html}`;
    if (!sheet.open) sheet.showModal();
    sheet.scrollTop = 0;
  }

  function pick(cat) {
    const list = data.items.filter(i => i.cat === cat), worn = R.lastWornMap(data.log), groups = { fit: [], other: [], rest: [] };
    // Món đơn lẻ thì bỏ qua lời nhắc hai dây cần áo khoác.
    const fits = i => R.fitsOccasion(i, state.ctx.occasion) && R.ruleWarnings([i], state.ctx).every(w => /hai dây/.test(w));
    for (const i of list) groups[R.restLeft(i, worn, today()) ? 'rest' : fits(i) ? 'fit' : 'other'].push(i);
    const part = (title, l) => l.length ? `<h2>${title} · ${l.length}</h2><div class="grid three">${l.map(i => tile(i, 'choose')).join('')}</div>` : '';
    openSheet('Chọn ' + R.CATS[cat].toLowerCase(), `${list.length ? '' : '<p class="note">Tủ chưa có loại này.</p>'}
      ${part('Hợp ' + SHORT_OCC[state.ctx.occasion].toLowerCase(), groups.fit)}${part('Món khác', groups.other)}${part('Đang nghỉ giặt', groups.rest)}
      <div class="row"><button data-act="unpick" data-v="${cat}">Không dùng ${R.CATS[cat].toLowerCase()}</button></div>`);
  }
  function setSlot(cat, item) {
    // Đổi một món đang có hai lớp thì chỉ thay đúng lớp đó.
    let ids = state.outfit.ids.filter(id => byId(id) && (state.swapId && item ? id !== state.swapId && id !== item.id : byId(id).cat !== cat));
    if (item?.onePiece) ids = ids.filter(id => byId(id).cat !== 'top');
    if (item?.cat === 'top') ids = ids.filter(id => !byId(id).onePiece);
    // Thay đúng vị trí cũ để lớp trong, lớp ngoài không bị đảo.
    if (item) { const at = state.swapId ? state.outfit.ids.indexOf(state.swapId) : -1; ids.splice(at < 0 ? ids.length : Math.min(at, ids.length), 0, item.id); }
    state.outfit = { ids, missing: state.outfit.missing.filter(c => c !== cat) };
    mix(false); sheet.close(); render();
  }

  // ---------- Ảnh ----------
  function loadImage(file) {
    return new Promise((ok, no) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); ok(img); };
      img.onerror = () => { URL.revokeObjectURL(url); no(new Error('Không đọc được ảnh')); };
      img.src = url;
    });
  }
  function toCanvas(img, max) {
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    return c;
  }
  // Ảnh món đồ: ảnh đã tách nền thì giữ trong suốt và cắt sát, ảnh thường thì lưu JPEG.
  function itemPhoto(img) {
    const k = Math.min(1, 700 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, c.width, c.height);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1, clear = 0;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      if (d[(y * c.width + x) * 4 + 3] < 20) { clear++; continue; }
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (x1 < 0 || clear < c.width * c.height * 0.02) { const j = toCanvas(img, 700); return { canvas: j, url: j.toDataURL('image/jpeg', 0.82) }; }
    const cut = document.createElement('canvas'), w = x1 - x0 + 1, h = y1 - y0 + 1, z = Math.min(1, 600 / Math.max(w, h));
    cut.width = Math.round(w * z); cut.height = Math.round(h * z);
    cut.getContext('2d').drawImage(c, x0, y0, w, h, 0, 0, cut.width, cut.height);
    // Máy không ghi được WebP thì trình duyệt tự trả về PNG, vẫn trong suốt.
    return { canvas: cut, url: cut.toDataURL('image/webp', 0.85) };
  }
  function average(canvas, x, y, r) {
    const x0 = Math.max(0, Math.round(x - r)), y0 = Math.max(0, Math.round(y - r));
    const d = canvas.getContext('2d').getImageData(x0, y0, Math.min(canvas.width - x0, r * 2 + 1), Math.min(canvas.height - y0, r * 2 + 1)).data;
    const sum = [0, 0, 0];
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 127) { n++; for (let j = 0; j < 3; j++) sum[j] += d[i + j]; }
    return '#' + sum.map(v => Math.round(v / (n || 1)).toString(16).padStart(2, '0')).join('');
  }
  function nearestColor(hex) {
    const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const a = rgb(hex);
    let best = 'white', min = Infinity;
    for (const [k, v] of Object.entries(R.COLORS)) {
      if (k === 'multi') continue;
      const d = rgb(v[1]).reduce((s, x, i) => s + (x - a[i]) ** 2, 0);
      if (d < min) { min = d; best = k; }
    }
    return best;
  }

  // ---------- Form món đồ ----------
  let draft;
  function itemForm(item) {
    draft = item ? { ...item, occasions: [...(item.occasions || [])] }
      : { id: uid(), cat: ['all', 'forgotten'].includes(state.filter) ? 'top' : state.filter, color: 'white', formality: 2, occasions: [], name: '' };
    draft.isNew = !item;
    drawItemForm();
  }
  // Kết quả chấm: kết luận, 3 tiêu chí, món giống đã có, vài bộ mẫu.
  function drawJudge() {
    const d = draft, r = Buy.judge(cleanItem(d), data.items, data.log, tasteLooks(null, true).filter(l => !readRejected().has(l.id)));
    const pic = i => safeImg(i.photo) ? `<img${raw(i.photo)} src="${safeImg(i.photo)}" alt="${esc(i.name || '')}">` : dot(R.COLORS[i.color]?.[1]);
    const word = ['Khoan mua', 'Cân nhắc thêm', 'Nên mua'][r.level];
    const main = ['top', 'bottom', 'coat'].includes(d.cat);
    const lead = r.level === 2 ? 'Hợp tủ đồ của bạn. Mặc thử thấy vừa và thoải mái thì mua.'
      : r.twins.length ? `Trong tủ đã có ${r.twins.length} món gần giống. Chỉ mua khi món cũ đã hư hoặc không còn mặc.`
      : !r.mix.score ? 'Mua về dễ nằm trong tủ vì khó phối với đồ đang có.'
      : r.style.flat ? 'Bạn không mang giày bệt, mua về sẽ để đó.'
      : r.style.stray ? 'Màu này lạ so với đồ bạn đang mặc, dễ mua về rồi bỏ quên.'
      : r.level ? 'Mặc được, nhưng chưa hợp hẳn. Về nhà nghĩ thêm một hôm rồi tính.' : 'Ít hợp với tủ đồ của bạn.';
    const row = (score, title, text) => `<div class="score s${score}"><i aria-hidden="true">${['✕', '~', '✓'][score]}</i><span><b>${title}</b><small>${text}</small></span></div>`;
    openSheet('Có nên mua không?', `
      <div class="verdict v${r.level}"><span class="mini">${pic(d)}</span><div><b>${word}</b><p>${lead}</p></div></div>
      ${row(r.mix.score, 'Phối được với đồ đang có', r.mix.count ? `${r.mix.count} ${main ? 'cách phối với quần áo' : 'bộ dùng được món này'} trong tủ` : 'Chưa tìm được bộ nào hợp')}
      ${row(r.style.score, 'Hợp kiểu mặc thường ngày', r.style.why.join(' '))}
      ${row(r.use.score, 'Mặc được nhiều dịp', r.use.occ.length ? r.use.occ.map(o => R.OCCASIONS[o]).join(', ') : 'Hầu như không có dịp mặc')}
      ${r.twins.length ? `<h2>Gần giống món bạn đã có</h2><div class="grid three">${r.twins.slice(0, 6).map(i => `<div class="tile"><span class="ph">${pic(i)}</span><span>${esc(i.name || R.CATS[i.cat])}</span></div>`).join('')}</div>` : ''}
      ${r.picks.length ? `<h2>Mua về thì mặc như vầy</h2><div class="looks">${r.picks.map(m => `<div><div class="cover">${[...m.items].sort((a, b) => (b.id === d.id) - (a.id === d.id)).filter(i => i.cat !== 'socks').slice(0, 4).map(pic).join('')}</div><div class="cap"><span>${m.occ.map(o => SHORT_OCC[o]).join(', ')}</span></div></div>`).join('')}</div>` : ''}
      <div class="row"><button data-act="buy-edit">Sửa lại</button><button data-act="wish-drop">Thôi, không mua</button></div>
      <div class="row"><button data-act="wish-add">${d.wishId ? 'Để thêm' : 'Để đó'} ${WAIT} ngày</button><button data-act="f-save">Mua rồi, thêm vào tủ</button></div>`);
  }
  function cleanItem(d) {
    const { isNew, more, buy, wishId, ...item } = d;
    item.onePiece = item.cat === 'bottom' && !!item.onePiece;
    item.needsSocks = item.cat === 'shoes' && !!item.needsSocks;
    return item;
  }
  function drawItemForm() {
    const d = draft, img = safeImg(d.photo), top = sheet.scrollTop;
    const nameBox = `<h2>${d.buy ? 'Món gì? Ghi rõ kiểu để chấm đúng' : 'Tên gọi (không bắt buộc)'}</h2><input type="text" id="name" maxlength="60" value="${esc(d.name)}" placeholder="${d.buy ? 'Ví dụ: chân váy ngắn, áo ba lỗ, giày cao gót' : 'Ví dụ: sơ mi trắng tay dài'}">`;
    openSheet(d.buy ? 'Có nên mua không?' : d.isNew ? 'Thêm món' : 'Sửa món', `
      <label class="photo">${img ? `<img src="${img}" alt="Ảnh món đồ">` : 'Chụp hoặc chọn ảnh'}<input type="file" id="photo" accept="image/*" hidden></label>
      ${d.buy ? nameBox : ''}
      <h2>Loại</h2>${chips(R.CATS, d.cat, 'f-cat')}
      ${d.cat === 'bottom' ? `<h2>Kiểu</h2>${chips({ long: 'Quần dài/chân váy', shorts: 'Quần đùi, short', one: 'Váy liền, jumpsuit' }, d.onePiece ? 'one' : R.isShorts(d) ? 'shorts' : 'long', 'f-kind')}` : ''}
      ${d.cat === 'top' || (d.cat === 'bottom' && d.onePiece) ? `<h2>Hai dây</h2>${chips({ no: 'Không', yes: 'Có, cần áo khoác' }, R.isStraps(d) ? 'yes' : 'no', 'f-straps')}` : ''}
      ${d.cat === 'shoes' ? `<h2>Mang vớ</h2>${chips({ no: 'Không cần', yes: 'Cần vớ' }, d.needsSocks ? 'yes' : 'no', 'f-socks')}` : ''}
      <h2>Màu chính</h2>${chips(Object.fromEntries(Object.entries(R.COLORS).map(([k, v]) => [k, v[0]])), d.color, 'f-color', k => dot(R.COLORS[k][1]))}
      <h2>Độ trang trọng</h2>${chips({ 1: 'Thoải mái', 2: 'Lịch sự', 3: 'Sang' }, String(d.formality), 'f-formality')}
      <h2>${d.buy ? 'Bạn sẽ mặc nó đi đâu? Chọn thật lòng nha' : 'Hợp dịp (bỏ trống = dịp nào cũng được)'}</h2>${chips(R.OCCASIONS, d.occasions, 'f-occ')}
      <button type="button" class="more" data-act="f-more" aria-expanded="${!!d.more}">Chi tiết thêm${['top', 'bottom', 'coat'].includes(d.cat) ? ': phom, chất vải, hoạ tiết' : ''}<span>${d.more ? '−' : '+'}</span></button>
      ${d.more ? `<h2>Tông</h2>${chips({ no: 'Thường', yes: 'Pastel' }, d.pastel ? 'yes' : 'no', 'f-pastel')}
      ${['top', 'bottom', 'coat'].includes(d.cat) ? `<h2>Phom</h2>${chips({ fitted: 'Ôm gọn', regular: 'Vừa', loose: 'Rộng' }, R.fitOf(d), 'f-fit')}
      <h2>Chất vải</h2>${chips({ flowy: 'Rủ', soft: 'Thường', stiff: 'Đứng form' }, R.drapeOf(d), 'f-drape')}
      <h2>Hoạ tiết</h2>${chips({ no: 'Trơn', yes: 'Có in, hoa, kẻ' }, R.isPatterned(d) ? 'yes' : 'no', 'f-pattern')}` : ''}` : ''}
      ${d.buy ? '' : nameBox}
      <div class="row"><button class="primary" data-act="${d.buy ? 'buy-judge' : 'f-save'}">${d.buy ? 'Chấm món này' : 'Lưu vào tủ'}</button></div>
      ${d.isNew ? '' : `<div class="row"><button data-act="build">Phối với món này</button></div><div class="row"><button data-act="f-worn">Hôm nay đã mặc</button><button data-act="f-worn" data-v="-1">Hôm qua đã mặc</button></div><div class="row"><button class="danger" data-act="f-del">Xoá món</button></div>`}`);
    sheet.scrollTop = top;
  }

  // ---------- Form mỹ phẩm ----------
  let cdraft, pickCanvas;
  function cosForm(c) {
    cdraft = c ? { ...c, shades: c.shades.map(s => ({ ...s })) } : { id: uid(), type: state.cfilter, name: '', intensity: 2, shades: [] };
    cdraft.isNew = !c; pickCanvas = null;
    drawCosForm();
  }
  function drawCosForm() {
    const d = cdraft, top = sheet.scrollTop;
    openSheet(d.isNew ? 'Thêm mỹ phẩm' : 'Sửa mỹ phẩm', `
      <h2>Loại</h2>${chips(R.COSMETICS, d.type, 'c-type')}
      <h2>Tên</h2><input type="text" id="name" maxlength="60" value="${esc(d.name)}" placeholder="Hãng, mã son, tên bảng">
      ${Mix.TEXTURES[d.type] ? `<h2>Chất</h2>${chips(Mix.TEXTURES[d.type], Mix.textureOf(d), 'c-tex')}` : ''}
      <h2>Độ đậm</h2>${chips({ 1: 'Nhẹ', 2: 'Vừa', 3: 'Đậm' }, String(d.intensity), 'c-int')}
      <h2>Màu</h2>
      ${d.shades.map((s, i) => `<div class="shade"><input type="color" data-shade="${i}" value="${safeHex(s.hex)}" aria-label="Màu ${i + 1}">
        <input type="text" data-label="${i}" maxlength="30" value="${esc(s.label)}" aria-label="Tên ô ${i + 1}"><button data-act="c-remove" data-v="${i}">Bỏ</button></div>`).join('')}
      <div class="row"><label><button type="button" class="wide" data-act="c-photo">Lấy màu từ ảnh</button><input type="file" id="cphoto" accept="image/*" hidden></label><button data-act="c-add">Tự chọn màu</button></div>
      <div id="picker">${pickCanvas ? '<p class="note">Chạm vào từng ô màu trên ảnh để thêm.</p>' : ''}</div>
      <div class="row"><button class="primary" data-act="c-save">Lưu</button></div>
      ${d.isNew ? '' : '<div class="row"><button class="danger" data-act="c-del">Xoá món này</button></div>'}`);
    if (pickCanvas) $('#picker').appendChild(pickCanvas);
    sheet.scrollTop = top;
  }
  function addShade(hex) { cdraft.shades.push({ hex, label: 'ô ' + (cdraft.shades.length + 1) }); drawCosForm(); }

  // ---------- Sao lưu ----------
  async function exportData() {
    const blob = new Blob([JSON.stringify({ app: 'tu-do', version: 1, ...data, rejected: [...readRejected()], dislikes: readDislikes(), trip: state.trip || undefined, tripPast: readPast() })], { type: 'application/json' });
    const name = `tu-do-${today()}.json`;
    const file = new File([blob], name, { type: 'application/json' });
    if (/iPhone|iPad/.test(navigator.userAgent) && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); backedUp(); } catch (e) { if (e.name !== 'AbortError') toast('Không chia sẻ được file'); }
      return;
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000); backedUp();
  }
  function backedUp() { localStorage.setItem('lastBackup', today()); render(); toast('Đã sao lưu'); }
  function parseBackup(text) {
    const j = JSON.parse(text);
    if (j) for (const s of ['wish', 'worn']) j[s] ??= []; // file cũ chưa có hai mục này
    const ok = j && j.app === 'tu-do' && DB.STORES.every(s => Array.isArray(j[s]) && j[s].every(v => v && typeof v.id === 'string'))
      && j.items.every(i => R.CATS[i.cat] && R.COLORS[i.color])
      && j.cosmetics.every(c => (R.COSMETICS[c.type] || ['liner', 'nail'].includes(c.type)) && R.INTENSITY[c.intensity] && Array.isArray(c.shades))
      && j.log.every(e => /^\d{4}-\d{2}-\d{2}$/.test(e.date) && Array.isArray(e.itemIds))
      && j.saved.every(s => Array.isArray(s.itemIds)) && j.wish.every(okWish) && (j.dislikes === undefined || Taste.ok(j.dislikes))
      && j.worn.every(w => Array.isArray(w.itemIds) && safeImg(w.photo) && /^\d{4}-\d{2}-\d{2}$/.test(w.date))
      && (j.rejected === undefined || (Array.isArray(j.rejected) && j.rejected.every(x => typeof x === 'string')));
    if (!ok) throw new Error('File không đúng định dạng');
    return j;
  }
  let pendingRestore, pendingPhotos;
  // Dấu nhận ra ảnh gốc, để không đè lên ảnh người dùng đã tự thay.
  const photoMark = p => p ? p.length + ':' + p.slice(-24) : '';
  async function putPhotos(list) {
    const next = data.items.map(i => { const p = list.find(x => x.id === i.id); return p ? { ...i, photo: p.photo } : i; });
    await DB.replaceAll({ ...data, items: next }); data.items = next;
  }

  // ---------- Sự kiện ----------
  document.addEventListener('click', async ev => {
    const tab = ev.target.closest('#tabs button');
    if (tab) { state.tab = tab.dataset.tab; render(); window.scrollTo(0, 0); return; }
    const btn = ev.target.closest('[data-act]');
    if (!btn) return;
    const { act, v, id } = btn.dataset;
    try {
      switch (act) {
        case 'occasion': case 'place': case 'dresscode': case 'style':
          state.ctx[act] = v; localStorage.setItem('ctx', JSON.stringify(state.ctx)); state.seen.clear(); state.outfit = null; render(); break;
        case 'toggle-filter': state.showFilter = !state.showFilter; render(); break;
        case 'suggest': suggest(); render(); break;
        case 'want': state.wantTrip = v === 'trip'; if (state.wantTrip) state.tripOpen = true; state.wantCat = chosen()[0]?.cat || 'top'; wantSheet(); break;
        case 'want-cat': state.wantCat = v; wantSheet(); break;
        case 'want-pick': { const y = sheet.scrollTop; if (state.wantTrip) toggleTrip(byId(id)); else { toggleWant(byId(id)); state.outfit = null; } wantSheet(); sheet.scrollTop = y; render(); break; }
        case 'want-off': if (v === 'trip') { state.tripForm.want = state.tripForm.want.filter(x => x !== id); state.tripOpen = true; render(); break; }
          setWant(state.want.filter(x => x !== id)); state.outfit = null; render(); break;
        case 'want-go': sheet.close(); suggest(); render(); window.scrollTo(0, 0); break;
        case 'again': suggest(); render(); break;
        case 'build':
          setWant([id || draft.id]); if (sheet.open) sheet.close();
          state.tab = 'today'; suggest(); render(); $('.board')?.scrollIntoView(); break;
        case 'reject': state.gripe = { reason: 'other', bad: [] }; gripeSheet(); break;
        case 'g-reason': state.gripe.reason = v; gripeSheet(); break;
        case 'g-item': state.gripe.bad = state.gripe.bad.includes(id) ? state.gripe.bad.filter(x => x !== id) : [...state.gripe.bad, id].slice(-2); gripeSheet(); break;
        case 'g-save': {
          const o = state.outfit, g = state.gripe, gone = readRejected().add(o.look || comboKey(o.ids));
          localStorage.setItem('rejected', JSON.stringify([...gone]));
          const now = Taste.traits(g.reason, o.ids.map(byId).filter(Boolean), g.bad, state.ctx.occasion).map(t => ({ ...t, id: uid() }));
          if (now.length) localStorage.setItem('dislikes', JSON.stringify(readDislikes().concat(now)));
          sheet.close(); suggest(); render(); toast(now.length ? (now[0].weight > 1 ? 'Đã nhớ, né luôn bộ tương tự' : 'Đã nhớ, bộ tương tự sẽ ra ít lại') : 'Đã bỏ bộ đó'); break;
        }
        case 'g-undo': localStorage.setItem('dislikes', JSON.stringify(readDislikes().filter(t => t.id !== id))); render(); toast('Đã bỏ điều này'); break;
        case 'wish': wishSheet(); break;
        case 'wish-open': { const w = data.wish.find(x => x.id === id); draft = { ...w.item, occasions: [...w.item.occasions], isNew: true, buy: true, more: true, wishId: w.id }; drawJudge(); break; }
        case 'wish-add': {
          const w = { id: draft.wishId || uid(), item: cleanItem(draft), date: today(), due: dayOff(WAIT) };
          await DB.put('wish', w); data.wish = data.wish.filter(x => x.id !== w.id).concat(w);
          sheet.close(); render(); toast(`Đã để đó, ${WAIT} ngày nữa tui hỏi lại`); break;
        }
        case 'wish-drop':
          if (draft.wishId) { await DB.del('wish', draft.wishId); data.wish = data.wish.filter(w => w.id !== draft.wishId); }
          sheet.close(); render(); toast('Giỏi, đỡ tốn một món'); break;
        case 'shot-add': $('#wphoto').click(); break;
        case 'shot-open': shotSheet(data.worn.find(w => w.id === id)); break;
        case 'shot-use': {
          const w = data.worn.find(x => x.id === id);
          setWant([]); state.outfit = { ids: w.itemIds.filter(byId), missing: [], look: L.lookOf(w.itemIds)?.id, note: L.lookOf(w.itemIds)?.note };
          mix(false); state.tab = 'today'; sheet.close(); render(); window.scrollTo(0, 0); break;
        }
        case 'shot-del':
          if (!confirmTap(btn, 'Bấm lần nữa để xoá')) return;
          await DB.del('worn', id); data.worn = data.worn.filter(w => w.id !== id); sheet.close(); render(); break;
        case 'unreject': localStorage.removeItem('rejected'); render(); toast('Đã hiện lại'); break;
        case 'remix': mix(true); render(); break;
        case 'mk-outfit': state.tab = 'today'; render(); window.scrollTo(0, 0); break;
        case 'mk-open': if (v) (state.mixOpen ||= {})[v] = true; state.tab = 'makeup'; render(); window.scrollTo(0, 0); if (v) $(`[data-mix="${v}"]`)?.scrollIntoView(); break;
        case 'wear': await wear(); break;
        case 'wear-yesterday': await wear(dayOff(-1)); break;
        case 'save': {
          const s = { id: uid(), itemIds: state.outfit.ids, ctx: { ...state.ctx }, note: state.outfit.note || '' };
          if (data.saved.some(x => x.itemIds.slice().sort().join() === s.itemIds.slice().sort().join())) return toast('Bộ này lưu rồi');
          await DB.put('saved', s); data.saved.push(s); toast('Đã lưu bộ'); break;
        }
        case 'swap': pick(byId(id).cat); state.swapId = id; break;
        case 'pick': pick(v); state.swapId = null; break;
        case 'choose': setSlot(byId(id).cat, byId(id)); break;
        case 'unpick': setSlot(v, null); break;
        case 'filter': state.filter = v; render(); break;
        case 'cfilter': state.cfilter = v; render(); break;
        case 'close': sheet.close(); break;
        case 'add-item': itemForm(); break;
        case 'buy': itemForm(); draft.buy = true; draft.more = true; drawItemForm(); sheet.scrollTop = 0; break;
        case 'buy-edit': drawItemForm(); sheet.scrollTop = 0; break;
        case 'buy-judge':
          if (!draft.name.trim() && ['top', 'bottom', 'shoes'].includes(draft.cat)) return toast('Ghi tên món giúp tui, ví dụ: chân váy ngắn');
          if (!draft.occasions.length) return toast('Chọn ít nhất một dịp bạn sẽ mặc');
          drawJudge(); break;
        case 'edit-item': itemForm(byId(id)); break;
        case 'f-cat':
          if (draft.buy && draft.cat !== v) for (const k of ['fit', 'drape', 'pattern', 'straps', 'shorts', 'onePiece']) delete draft[k];
          draft.cat = v; drawItemForm(); break;
        case 'f-kind': draft.onePiece = v === 'one'; draft.shorts = v === 'shorts'; drawItemForm(); break;
        case 'f-fit': draft.fit = v; drawItemForm(); break;
        case 'f-drape': draft.drape = v; drawItemForm(); break;
        case 'f-pattern': draft.pattern = v === 'yes'; drawItemForm(); break;
        case 'f-straps': draft.straps = v === 'yes'; drawItemForm(); break;
        case 'f-socks': draft.needsSocks = v === 'yes'; drawItemForm(); break;
        case 'f-more': draft.more = !draft.more; drawItemForm(); break;
        case 'f-color': draft.color = v; drawItemForm(); break;
        case 'f-pastel': draft.pastel = v === 'yes'; drawItemForm(); break;
        case 'f-formality': draft.formality = Number(v); drawItemForm(); break;
        case 'f-occ': draft.occasions = draft.occasions.includes(v) ? draft.occasions.filter(x => x !== v) : [...draft.occasions, v]; drawItemForm(); break;
        case 'f-save': {
          const item = cleanItem(draft);
          await DB.put('items', item);
          data.items = data.items.filter(i => i.id !== item.id).concat(item);
          if (draft.wishId) { await DB.del('wish', draft.wishId); data.wish = data.wish.filter(w => w.id !== draft.wishId); }
          sheet.close(); render(); toast('Đã lưu'); break;
        }
        case 'f-worn': {
          const entry = { id: uid(), date: dayOff(Number(v) || 0), itemIds: [draft.id] };
          await DB.put('log', entry); data.log.push(entry); sheet.close(); render(); toast(v ? 'Đã ghi là mặc hôm qua' : 'Đã ghi là mặc hôm nay'); break;
        }
        case 'f-del':
          if (!confirmTap(btn, 'Bấm lần nữa để xoá')) return;
          await DB.del('items', draft.id); data.items = data.items.filter(i => i.id !== draft.id);
          state.outfit = null; sheet.close(); render(); break;
        case 'trip': {
          const t = state.trip && today() <= tripEnd(state.trip) ? state.trip : null;
          if (!t) saveTrip(null);
          openTripForm(t);
          state.tab = 'trip'; render(); window.scrollTo(0, 0); break;
        }
        case 't-back': state.tab = 'today'; render(); window.scrollTo(0, 0); break;
        case 't-place': state.tripForm.place = v; btn.parentElement.querySelectorAll('.chip').forEach(b => b.setAttribute('aria-pressed', b === btn)); break;
        case 't-plan': {
          const f = state.tripForm;
          if (!/^\d{4}-\d{2}-\d{2}$/.test(f.start)) return toast('Chọn ngày đi trước nha');
          if (T.dateAdd(f.start, f.days - 1) < today()) return toast('Chuyến này qua rồi, chọn lại ngày đi');
          if (state.trip && (state.trip.checked.length || state.trip.days.some((_, n) => isWorn(n))) && !confirmTap(btn, 'Bấm lần nữa để thay')) return;
          const shape = { start: f.start, place: f.place, types: T.dayTypes(f.days, f.beach) };
          const past = (state.trip ? [carried(state.trip)] : []).concat(readPast().filter(x => x.start !== state.trip?.start).map(x => x.ids));
          const days = T.plan(tasteLooks('travel'), data.items, data.log, shape, { rejected: readRejected(), past, sour, must: f.want.map(byId).filter(Boolean) });
          if (!days.some(d => d.ids.length)) return toast('Tủ chưa đủ đồ để soạn');
          saveTrip({ start: f.start, place: f.place, days, checked: [], want: f.want.slice() }); state.tripOpen = false; state.formFor = f.start + days.length;
          if (sheet.open) sheet.close(); state.tripSeen.clear(); state.tripAuto.clear(); render(); window.scrollTo(0, 0); break;
        }
        case 't-day': state.tripSeen.clear(); state.tripAuto.clear(); daySheet(Number(v)); break;
        case 't-swap': changeDay(state.tripDay); break;
        case 't-type': state.tripSeen.clear(); changeDay(state.tripDay, state.trip.days[state.tripDay].type === 'beach' ? 'travel' : 'beach'); break;
        case 't-check': { const t = state.trip; saveTrip({ ...t, checked: t.checked.includes(id) ? t.checked.filter(x => x !== id) : [...t.checked, id] }); render(); break; }
        case 't-worn': {
          const n = state.tripDay, key = wornId(n);
          if (isWorn(n)) { await DB.del('log', key); data.log = data.log.filter(e => e.id !== key); }
          else { const e = { id: key, date: T.dateAdd(state.trip.start, n), itemIds: state.trip.days[n].ids }; await DB.put('log', e); data.log.push(e); }
          sheet.close(); render(); toast(isWorn(n) ? 'Đã ghi là đã mặc' : 'Đã bỏ dấu'); break;
        }
        case 't-del': if (!confirmTap(btn, 'Bấm lần nữa để xoá')) return; saveTrip(null); state.tripForm = null; state.tab = 'today'; render(); window.scrollTo(0, 0); break;
        case 'add-cos': cosForm(); break;
        case 'edit-cos': cosForm(data.cosmetics.find(c => c.id === id)); break;
        case 'c-type': cdraft.type = v; drawCosForm(); break;
        case 'c-tex': cdraft.texture = v; drawCosForm(); break;
        case 'mix-blush': case 'mix-lip': case 'mix-eye': localStorage.setItem('mixMode-' + act.slice(4), v); state.mixSeen = {}; mix(false, act.slice(4)); render(); break;
        case 'c-int': cdraft.intensity = Number(v); drawCosForm(); break;
        case 'c-add': addShade('#c4675a'); break;
        case 'c-remove': cdraft.shades.splice(Number(v), 1); drawCosForm(); break;
        case 'c-photo': $('#cphoto').click(); break;
        case 'c-save': {
          if (!cdraft.shades.length) return toast('Thêm ít nhất một màu');
          const { isNew, ...c } = cdraft;
          c.name = c.name.trim() || R.COSMETICS[c.type];
          await DB.put('cosmetics', c);
          data.cosmetics = data.cosmetics.filter(x => x.id !== c.id).concat(c);
          state.cfilter = c.type; sheet.close(); if (state.outfit) mix(false); render(); toast('Đã lưu'); break;
        }
        case 'c-del':
          if (!confirmTap(btn, 'Bấm lần nữa để xoá')) return;
          await DB.del('cosmetics', cdraft.id); data.cosmetics = data.cosmetics.filter(c => c.id !== cdraft.id);
          if (state.outfit) mix(false); sheet.close(); render(); break;
        case 'use-saved': {
          const s = data.saved.find(x => x.id === id);
          setWant([]); state.outfit = { ids: s.itemIds.filter(byId), missing: [], look: 's' + s.id, note: savedNote(s) };
          Object.assign(state.ctx, okCtx(s.ctx || {})); mix(false); state.tab = 'today'; render(); window.scrollTo(0, 0); break;
        }
        case 'del-saved': case 'del-log': {
          if (!confirmTap(btn, 'Chắc?')) return;
          const store = act === 'del-saved' ? 'saved' : 'log';
          await DB.del(store, id); data[store] = data[store].filter(x => x.id !== id); render(); break;
        }
        case 'export': await exportData(); break;
        case 'backup-later': localStorage.setItem('backupLater', dayOff(3)); render(); break;
        case 'import': $('#restore').click(); break;
        case 'merge': $('#merge').click(); break;
        case 'photos': $('#photos').click(); break;
        case 'photos-rest': await putPhotos(pendingPhotos); sheet.close(); render(); toast(`Đã thay thêm ${pendingPhotos.length} ảnh`); break;
        case 'do-restore':
          await DB.replaceAll(pendingRestore); DB.STORES.forEach(s => data[s] = pendingRestore[s]);
          saveTrip(okTrip(pendingRestore.trip) ? pendingRestore.trip : null);
          if (okPast(pendingRestore.tripPast)) localStorage.setItem('tripPast', JSON.stringify(pendingRestore.tripPast));
          if (pendingRestore.dislikes) localStorage.setItem('dislikes', JSON.stringify(pendingRestore.dislikes));
          if (pendingRestore.rejected) localStorage.setItem('rejected', JSON.stringify(pendingRestore.rejected));
          state.outfit = null; sheet.close(); render(); toast('Đã khôi phục'); break;
      }
    } catch (e) { console.error(e); toast('Có lỗi: ' + e.message); }
  });

  document.addEventListener('input', ev => {
    const t = ev.target;
    if (t.id === 'name') { if ($('#cphoto')) cdraft.name = t.value; else draft.name = t.value; }
    if (t.dataset.shade !== undefined) cdraft.shades[t.dataset.shade].hex = t.value;
    if (t.dataset.label !== undefined) cdraft.shades[t.dataset.label].label = t.value;
  });

  document.addEventListener('change', async ev => {
    const t = ev.target, file = t.files?.[0];
    if (t.id === 'place') { state.ctx.place = t.value; localStorage.setItem('ctx', JSON.stringify(state.ctx)); state.seen.clear(); state.outfit = null; render(); return; }
    if (t.id.startsWith('t-')) {
      const f = state.tripForm;
      if (t.id === 't-start') f.start = t.value;
      if (t.id === 't-days') { f.days = Number(t.value); f.beach = Math.min(f.beach, f.days); $('#t-beach').innerHTML = Array.from({ length: f.days + 1 }, (_, k) => `<option${k === f.beach ? ' selected' : ''}>${k}</option>`).join(''); }
      if (t.id === 't-beach') f.beach = Number(t.value);
      return;
    }
    if (!file) return;
    try {
      if (t.id === 'photo') {
        const { canvas: c, url } = itemPhoto(await loadImage(file));
        draft.photo = url;
        if (draft.isNew) draft.color = nearestColor(average(c, c.width / 2, c.height / 2, Math.round(Math.min(c.width, c.height) / 10)));
        drawItemForm();
        if (draft.isNew) toast('Màu tui đoán từ giữa ảnh, sai thì chọn lại');
      } else if (t.id === 'cphoto') {
        pickCanvas = toCanvas(await loadImage(file), 900);
        const canvas = pickCanvas;
        canvas.addEventListener('click', e => {
          const r = canvas.getBoundingClientRect();
          addShade(average(canvas, (e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height, 4));
          toast('Đã thêm màu ' + cdraft.shades.length);
        });
        drawCosForm();
      } else if (t.id === 'wphoto') {
        const ids = state.outfit.ids.filter(byId); if (!mainKey(ids)) return toast('Bộ này chưa có quần áo');
        const w = { id: uid(), date: today(), itemIds: ids, photo: toCanvas(await loadImage(file), 1000).toDataURL('image/jpeg', 0.8) };
        await DB.put('worn', w); data.worn.push(w); render(); toast('Đã gắn ảnh vào bộ này');
        return;
      } else if (t.id === 'merge') {
        const incoming = parseBackup(await file.text());
        const merged = {}, added = {};
        for (const s of DB.STORES) {
          const have = new Set(data[s].map(v => v.id));
          const fresh = incoming[s].filter(v => !have.has(v.id) && have.add(v.id));
          merged[s] = data[s].concat(fresh); added[s] = fresh.length;
        }
        await DB.replaceAll(merged); DB.STORES.forEach(s => data[s] = merged[s]);
        if (state.outfit && added.cosmetics) mix(false);
        render(); toast(`Đã thêm ${added.items} món đồ, ${added.cosmetics} mỹ phẩm`);
      } else if (t.id === 'photos') {
        const j = JSON.parse(await file.text());
        if (!j || j.app !== 'tu-do-anh' || !Array.isArray(j.photos) || !j.photos.every(p => p && typeof p.id === 'string' && safeImg(p.photo))) throw new Error('Đây không phải file ảnh tách nền');
        const todo = j.photos.filter(p => byId(p.id) && byId(p.id).photo !== p.photo);
        const same = todo.filter(p => photoMark(byId(p.id).photo) === p.from);
        pendingPhotos = todo.filter(p => !same.includes(p));
        if (same.length) await putPhotos(same);
        render(); toast(todo.length ? `Đã thay ${same.length} ảnh` : 'Ảnh đã mới sẵn rồi');
        if (pendingPhotos.length) openSheet('Còn vài ảnh', `<p>${pendingPhotos.length} món đang có ảnh khác bản gốc, có thể bạn đã tự thay. Thay luôn bằng ảnh tách nền?</p>
          <div class="grid three">${pendingPhotos.map(p => tile(byId(p.id), 'none')).join('')}</div>
          <div class="row"><button data-act="close">Giữ ảnh của tui</button><button class="primary" data-act="photos-rest">Thay luôn</button></div>`);
      } else if (t.id === 'restore') {
        pendingRestore = parseBackup(await file.text());
        openSheet('Khôi phục', `<p>File có ${pendingRestore.items.length} món đồ và ${pendingRestore.cosmetics.length} mỹ phẩm.</p>
          <p class="warn">Dữ liệu đang có trên máy (${data.items.length} món đồ, ${data.cosmetics.length} mỹ phẩm) sẽ bị thay hết.</p>
          <div class="row"><button class="danger" data-act="do-restore">Thay bằng file này</button></div>`);
      }
    } catch (e) { console.error(e); toast('Có lỗi: ' + e.message); }
    t.value = '';
  });

  (async function start() {
    for (const s of DB.STORES) data[s] = await DB.all(s);
    // Ai đã nhập bản đầu của áo này thì đổi nhãn: áo rất rộng, mặc như áo khoác.
    const shirt = data.items.find(i => i.id === 'f-so-mi-soc-xanh' && i.cat === 'top' && i.name === 'Sơ mi sọc xanh nhạt');
    if (shirt) { Object.assign(shirt, { cat: 'coat', name: 'Sơ mi sọc xanh oversize', fit: 'loose', formality: 1 }); await DB.put('items', shirt); }
    state.trip = readTrip(); recallWant(); recallOutfit(); render();
    navigator.storage?.persist?.();
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  })().catch(e => { view.textContent = 'Không mở được dữ liệu: ' + e.message; });
})();
