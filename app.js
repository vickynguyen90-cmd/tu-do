(function () {
  'use strict';
  const R = window.Rules, L = window.Looks;
  const $ = (s, el = document) => el.querySelector(s);
  const view = $('#view'), sheet = $('#sheet');
  const data = { items: [], cosmetics: [], log: [], saved: [] };
  const state = {
    tab: 'today', filter: 'all', cfilter: 'lip',
    ctx: Object.assign({ occasion: 'work', place: 'mild', dresscode: 'free', style: 'basic' }, readCtx()),
    outfit: null, makeup: null, seen: new Set(), seenLooks: new Set(), must: null,
  };

  function readCtx() { try { return JSON.parse(localStorage.getItem('ctx')) || {}; } catch { return {}; } }
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
  const viDate = s => s.split('-').reverse().join('/');
  const byId = id => data.items.find(i => i.id === id);
  const safeHex = h => /^#[0-9a-f]{6}$/i.test(h) ? h : '#888888';
  const safeImg = s => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s || '') ? s : '';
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
      <span class="ph">${img ? `<img src="${img}" alt="">` : dot(R.COLORS[item.color]?.[1])}</span>
      <span>${esc(item.name || R.CATS[item.cat])}</span>${sub ?? restInfo(item)}</button>`;
  }

  const readRejected = () => { try { return new Set(JSON.parse(localStorage.getItem('rejected')) || []); } catch { return new Set(); } };

  // ---------- Màn hình ----------
  function render() {
    document.querySelectorAll('#tabs button').forEach(b => b.toggleAttribute('aria-current', false));
    $(`#tabs [data-tab="${state.tab}"]`).setAttribute('aria-current', 'page');
    view.innerHTML = ({ today: viewToday, closet: viewCloset, makeup: viewMakeup, saved: viewSaved })[state.tab]();
  }

  function viewToday() {
    let h = `<h1>Hôm nay mặc gì?</h1>
      <h2>Dịp</h2>${chips(R.OCCASIONS, state.ctx.occasion, 'occasion')}
      <h2>Ở đâu, thời tiết</h2>${chips(R.PLACES, state.ctx.place, 'place')}
      <h2>Dresscode</h2>${chips(R.DRESSCODES, state.ctx.dresscode, 'dresscode')}
      <h2>Kiểu phối</h2>${chips(R.STYLES, state.ctx.style, 'style')}
      <div class="row"><button class="primary" data-act="suggest">Gợi ý cho tui</button></div>`;
    if (!data.items.length) return h + `<p class="note">Tủ còn trống. Qua mục Tủ đồ để thêm vài món: ít nhất một áo, một quần hoặc váy và một đôi giày.</p>`;
    const o = state.outfit;
    if (!o) return h;
    const items = o.ids.map(byId).filter(Boolean);
    const onePiece = items.some(i => i.onePiece);
    const slots = Object.keys(R.CATS).filter(c => !(c === 'top' && onePiece && !items.some(i => i.cat === 'top')));
    h += `<h2>${o.look ? 'Bộ phối sẵn' : o.newId ? 'Phối thử món mới' : 'Bộ app tự ghép'} (chạm vào món để đổi)</h2>`;
    if (o.newId && byId(o.newId)) h += `<p class="note">Quanh món: ${esc(byId(o.newId).name || R.CATS[byId(o.newId).cat])}. Ưng thì bấm Lưu bộ.</p>`;
    if (o.missing.length) h += `<p class="warn">Không còn món hợp lệ: ${o.missing.map(c => R.CATS[c].toLowerCase()).join(', ')}. Chạm ô trống để tự chọn, kể cả đồ đang nghỉ.</p>`;
    if (state.must && items.some(i => i.id === state.must)) h += `<p class="note">Đang phối quanh: ${esc(byId(state.must).name || R.CATS[byId(state.must).cat])}</p>`;
    if (!o.look) h += R.ruleWarnings(items, state.ctx).map(w => `<p class="warn">${w}</p>`).join('');
    h += board(items, onePiece);
    h += `<div class="chips">${slots.map(cat => `<button type="button" class="chip" data-act="pick" data-v="${cat}">${items.some(i => i.cat === cat) ? 'Đổi' : '+'} ${R.CATS[cat].toLowerCase()}</button>`).join('')}</div>`;
    const notes = o.note ? [o.note] : R.styleNotes(items, state.ctx);
    if (notes.length) h += `<h2>Mặc sao cho đẹp</h2>${notes.map(n => `<div class="line">${esc(n)}</div>`).join('')}`;
    h += `<h2>Make up đi kèm</h2>`;
    const picks = state.makeup?.picks || [];
    h += picks.length ? picks.map(p => `<div class="line">${p.shades.map(s => dot(s.hex)).join('')}<span><b>${R.COSMETICS[p.type]}</b> ${esc(p.name)}
      <span class="note">${esc(p.shades.map(s => s.label).filter(Boolean).join(' + '))}</span></span></div>`).join('')
      : `<p class="note">Chưa có mỹ phẩm. Thêm ở mục Make up.</p>`;
    return h + `<div class="row"><button class="primary" data-act="wear">Mặc bộ này</button></div>
      <div class="row"><button data-act="again">Đổi bộ khác</button><button data-act="remix">Đổi make up</button><button data-act="save">Lưu bộ</button></div>
      ${o.look?.startsWith('p') ? '<div class="row"><button class="danger" data-act="reject">Bộ này xấu, đừng gợi ý nữa</button></div>' : ''}`;
  }

  // Bày cả bộ lên một bảng trắng như trang tạp chí; chạm vào món để đổi.
  function board(items, onePiece) {
    const seen = {};
    return `<div class="board${onePiece ? ' one' : ''}">${items.map(it => {
      const second = seen[it.cat]; seen[it.cat] = true;
      const slot = !second ? it.cat : it.cat === 'top' ? 'over' : it.cat + '2';
      const img = safeImg(it.photo), name = esc(it.name || R.CATS[it.cat]);
      return `<button type="button" class="piece p-${slot}" data-act="swap" data-id="${esc(it.id)}" aria-label="Đổi ${name}">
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
    return `<h1>Tủ đồ · ${data.items.length} món</h1>
      ${chips({ all: 'Tất cả', ...R.CATS, forgotten: 'Bị bỏ quên' }, state.filter, 'filter')}
      <div class="row"><button class="primary" data-act="add-item">Thêm món</button></div>
      ${state.filter === 'forgotten' ? viewForgotten() : `<div class="grid">${list.map(i => tile(i, 'edit-item')).join('')}</div>
      ${list.length ? '' : '<p class="note">Chưa có món nào ở đây.</p>'}`}`;
  }

  function viewMakeup() {
    const list = data.cosmetics.filter(c => c.type === state.cfilter);
    return `<h1>Make up · ${data.cosmetics.length} món</h1>
      ${chips(R.COSMETICS, state.cfilter, 'cfilter')}
      <div class="row"><button class="primary" data-act="add-cos">Thêm mỹ phẩm</button></div>
      <h2>${R.COSMETICS[state.cfilter]}</h2>
      ${list.map(c => `<button type="button" class="line" data-act="edit-cos" data-id="${esc(c.id)}">${c.shades.map(s => dot(s.hex)).join('')}<span>${esc(c.name)} <span class="note">· ${R.INTENSITY[c.intensity].toLowerCase()}</span></span></button>`).join('')
        || '<p class="note">Chưa có món nào.</p>'}`;
  }

  function viewSaved() {
    const names = ids => ids.map(byId).filter(Boolean).map(i => esc(i.name || R.CATS[i.cat])).join(', ') || 'Các món đã bị xoá';
    const log = [...data.log].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 14);
    return `<h1>Đã lưu</h1>
      <h2>Bộ ưng ý</h2>${data.saved.map(s => `<div class="line"><span style="flex:1">${names(s.itemIds)}<br><span class="note">${esc(R.OCCASIONS[s.ctx?.occasion] || '')}</span></span>
        <button data-act="use-saved" data-id="${esc(s.id)}">Xem</button><button class="danger" data-act="del-saved" data-id="${esc(s.id)}">Xoá</button></div>`).join('') || '<p class="note">Chưa lưu bộ nào.</p>'}
      ${readRejected().size ? `<div class="row"><button data-act="unreject">Hiện lại ${readRejected().size} bộ đã bỏ</button></div>` : ''}
      <h2>Đã mặc gần đây</h2>${log.map(e => `<div class="line"><span style="flex:1"><b>${viDate(e.date)}</b><br>${names(e.itemIds)}</span>
        <button class="danger" data-act="del-log" data-id="${esc(e.id)}">Bỏ</button></div>`).join('') || '<p class="note">Chưa có.</p>'}
      <h2>Sao lưu</h2><p class="note">Đồ và ảnh chỉ nằm trên máy này. Thỉnh thoảng lưu một file vào iCloud để không bị mất.</p>
      <div class="row"><button data-act="export">Sao lưu ra file</button><button data-act="import">Khôi phục từ file</button></div>
      <input type="file" id="restore" accept="application/json,.json" hidden>
      <div class="row"><button data-act="merge">Nhập thêm đồ</button></div>
      <p class="note">Chỉ cộng món mới từ file, không xoá hay ghi đè món đang có.</p>
      <input type="file" id="merge" accept="application/json,.json" hidden>`;
  }

  // ---------- Gợi ý ----------
  function suggest() {
    // Ưu tiên bộ phối sẵn và bộ bạn đã lưu; không có bộ hợp mới để app tự ghép.
    const mine = data.saved.map(s => ({ id: 's' + s.id, occ: [s.ctx?.occasion], ids: s.itemIds, note: '' }));
    const all = L.LOOKS.concat(mine), rejected = readRejected();
    const fresh = state.must ? null : L.tryNew(all, data.items, data.log, state.ctx, today(), { rejected, seen: state.seen });
    const found = fresh ? null : L.pickLook(all, data.items, data.log, state.ctx, today(), { seen: state.seenLooks, rejected, must: byId(state.must) });
    if (fresh) state.outfit = { ids: fresh.ids, missing: [], newId: fresh.newId };
    else if (found) state.outfit = { ids: found.ids, missing: [], look: found.id, note: found.note };
    else {
      const r = R.suggest(data.items, data.log, state.ctx, today(), { seen: state.seen, must: byId(state.must) });
      state.outfit = { ids: r.items.map(i => i.id), missing: r.missing };
    }
    mix(false);
  }
  function mix(shuffle) {
    state.makeup = R.suggestMakeup(data.cosmetics, state.outfit.ids.map(byId).filter(Boolean), state.ctx, { shuffle });
  }

  async function wear() {
    const ids = state.outfit.ids.filter(byId);
    if (!ids.length) return toast('Chưa chọn món nào');
    // Mỗi ngày một dòng cho mỗi bộ; bấm lại trong ngày với bộ khác thì cộng thêm (thay đồ giữa ngày).
    const same = data.log.find(e => e.date === today() && e.itemIds.slice().sort().join() === ids.slice().sort().join());
    if (same) return toast('Bộ này đã ghi cho hôm nay rồi');
    const entry = { id: uid(), date: today(), itemIds: ids };
    await DB.put('log', entry); data.log.push(entry);
    render(); toast('Đã ghi. Quần áo sẽ nghỉ 3 ngày.');
  }

  function openSheet(title, html) {
    sheet.innerHTML = `<div class="head"><b>${esc(title)}</b><button type="button" data-act="close">Đóng</button></div>${html}`;
    if (!sheet.open) sheet.showModal();
    sheet.scrollTop = 0;
  }

  function pick(cat) {
    const list = data.items.filter(i => i.cat === cat);
    openSheet('Chọn ' + R.CATS[cat].toLowerCase(), `${list.length ? '' : '<p class="note">Tủ chưa có loại này.</p>'}
      <div class="grid">${list.map(i => tile(i, 'choose')).join('')}</div>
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
  function average(canvas, x, y, r) {
    const x0 = Math.max(0, Math.round(x - r)), y0 = Math.max(0, Math.round(y - r));
    const d = canvas.getContext('2d').getImageData(x0, y0, Math.min(canvas.width - x0, r * 2 + 1), Math.min(canvas.height - y0, r * 2 + 1)).data;
    const sum = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) sum[j] += d[i + j];
    return '#' + sum.map(v => Math.round(v / (d.length / 4)).toString(16).padStart(2, '0')).join('');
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
  function drawItemForm() {
    const d = draft, img = safeImg(d.photo), top = sheet.scrollTop;
    openSheet(d.isNew ? 'Thêm món' : 'Sửa món', `
      <label class="photo">${img ? `<img src="${img}" alt="Ảnh món đồ">` : 'Chụp hoặc chọn ảnh'}<input type="file" id="photo" accept="image/*" hidden></label>
      <h2>Loại</h2>${chips(R.CATS, d.cat, 'f-cat')}
      ${d.cat === 'bottom' ? `<h2>Kiểu</h2>${chips({ long: 'Quần dài/chân váy', shorts: 'Quần đùi, short', one: 'Váy liền, jumpsuit' }, d.onePiece ? 'one' : R.isShorts(d) ? 'shorts' : 'long', 'f-kind')}` : ''}
      ${d.cat === 'top' || (d.cat === 'bottom' && d.onePiece) ? `<h2>Hai dây</h2>${chips({ no: 'Không', yes: 'Có, cần áo khoác' }, R.isStraps(d) ? 'yes' : 'no', 'f-straps')}` : ''}
      ${d.cat === 'shoes' ? `<h2>Mang vớ</h2>${chips({ no: 'Không cần', yes: 'Cần vớ' }, d.needsSocks ? 'yes' : 'no', 'f-socks')}` : ''}
      <h2>Màu chính</h2>${chips(Object.fromEntries(Object.entries(R.COLORS).map(([k, v]) => [k, v[0]])), d.color, 'f-color', k => dot(R.COLORS[k][1]))}
      <h2>Tông</h2>${chips({ no: 'Thường', yes: 'Pastel' }, d.pastel ? 'yes' : 'no', 'f-pastel')}
      ${['top', 'bottom', 'coat'].includes(d.cat) ? `<h2>Phom</h2>${chips({ fitted: 'Ôm gọn', regular: 'Vừa', loose: 'Rộng' }, R.fitOf(d), 'f-fit')}
      <h2>Chất vải</h2>${chips({ flowy: 'Rủ', soft: 'Thường', stiff: 'Đứng form' }, R.drapeOf(d), 'f-drape')}
      <h2>Hoạ tiết</h2>${chips({ no: 'Trơn', yes: 'Có in, hoa, kẻ' }, R.isPatterned(d) ? 'yes' : 'no', 'f-pattern')}` : ''}
      <h2>Độ trang trọng</h2>${chips({ 1: 'Thoải mái', 2: 'Lịch sự', 3: 'Sang' }, String(d.formality), 'f-formality')}
      <h2>Hợp dịp (bỏ trống = dịp nào cũng được)</h2>${chips(R.OCCASIONS, d.occasions, 'f-occ')}
      <h2>Tên gọi (không bắt buộc)</h2><input type="text" id="name" maxlength="60" value="${esc(d.name)}" placeholder="Ví dụ: sơ mi trắng tay dài">
      <div class="row"><button class="primary" data-act="f-save">Lưu vào tủ</button></div>
      ${d.isNew ? '' : `<div class="row"><button data-act="build">Phối với món này</button></div><div class="row"><button data-act="f-worn">Hôm nay đã mặc</button><button class="danger" data-act="f-del">Xoá món</button></div>`}`);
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
    const blob = new Blob([JSON.stringify({ app: 'tu-do', version: 1, ...data })], { type: 'application/json' });
    const name = `tu-do-${today()}.json`;
    const file = new File([blob], name, { type: 'application/json' });
    if (/iPhone|iPad/.test(navigator.userAgent) && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') toast('Không chia sẻ được file'); }
      return;
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function parseBackup(text) {
    const j = JSON.parse(text);
    const ok = j && j.app === 'tu-do' && DB.STORES.every(s => Array.isArray(j[s]) && j[s].every(v => v && typeof v.id === 'string'))
      && j.items.every(i => R.CATS[i.cat] && R.COLORS[i.color])
      && j.cosmetics.every(c => R.COSMETICS[c.type] && R.INTENSITY[c.intensity] && Array.isArray(c.shades))
      && j.log.every(e => /^\d{4}-\d{2}-\d{2}$/.test(e.date) && Array.isArray(e.itemIds))
      && j.saved.every(s => Array.isArray(s.itemIds));
    if (!ok) throw new Error('File không đúng định dạng');
    return j;
  }
  let pendingRestore;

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
          state.must = null; state.ctx[act] = v; localStorage.setItem('ctx', JSON.stringify(state.ctx)); state.seen.clear(); state.outfit = null; render(); break;
        case 'suggest': state.must = null; suggest(); render(); break;
        case 'again': suggest(); render(); break;
        case 'build':
          state.must = id || draft.id; state.seen.clear(); if (sheet.open) sheet.close();
          state.tab = 'today'; suggest(); render(); $('.board')?.scrollIntoView(); break;
        case 'reject': {
          const gone = readRejected().add(state.outfit.look); localStorage.setItem('rejected', JSON.stringify([...gone]));
          suggest(); render(); toast('Đã bỏ bộ đó'); break;
        }
        case 'unreject': localStorage.removeItem('rejected'); render(); toast('Đã hiện lại'); break;
        case 'remix': mix(true); render(); break;
        case 'wear': await wear(); break;
        case 'save': {
          const s = { id: uid(), itemIds: state.outfit.ids, ctx: { ...state.ctx } };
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
        case 'edit-item': itemForm(byId(id)); break;
        case 'f-cat': draft.cat = v; drawItemForm(); break;
        case 'f-kind': draft.onePiece = v === 'one'; draft.shorts = v === 'shorts'; drawItemForm(); break;
        case 'f-fit': draft.fit = v; drawItemForm(); break;
        case 'f-drape': draft.drape = v; drawItemForm(); break;
        case 'f-pattern': draft.pattern = v === 'yes'; drawItemForm(); break;
        case 'f-straps': draft.straps = v === 'yes'; drawItemForm(); break;
        case 'f-socks': draft.needsSocks = v === 'yes'; drawItemForm(); break;
        case 'f-color': draft.color = v; drawItemForm(); break;
        case 'f-pastel': draft.pastel = v === 'yes'; drawItemForm(); break;
        case 'f-formality': draft.formality = Number(v); drawItemForm(); break;
        case 'f-occ': draft.occasions = draft.occasions.includes(v) ? draft.occasions.filter(x => x !== v) : [...draft.occasions, v]; drawItemForm(); break;
        case 'f-save': {
          const { isNew, ...item } = draft;
          item.onePiece = item.cat === 'bottom' && !!item.onePiece;
          item.needsSocks = item.cat === 'shoes' && !!item.needsSocks;
          await DB.put('items', item);
          data.items = data.items.filter(i => i.id !== item.id).concat(item);
          sheet.close(); render(); toast('Đã lưu'); break;
        }
        case 'f-worn': {
          const entry = { id: uid(), date: today(), itemIds: [draft.id] };
          await DB.put('log', entry); data.log.push(entry); sheet.close(); render(); toast('Đã ghi là mặc hôm nay'); break;
        }
        case 'f-del':
          if (!confirmTap(btn, 'Bấm lần nữa để xoá')) return;
          await DB.del('items', draft.id); data.items = data.items.filter(i => i.id !== draft.id);
          state.outfit = null; sheet.close(); render(); break;
        case 'add-cos': cosForm(); break;
        case 'edit-cos': cosForm(data.cosmetics.find(c => c.id === id)); break;
        case 'c-type': cdraft.type = v; drawCosForm(); break;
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
          state.outfit = { ids: s.itemIds.filter(byId), missing: [] };
          Object.assign(state.ctx, s.ctx); mix(false); state.tab = 'today'; render(); window.scrollTo(0, 0); break;
        }
        case 'del-saved': case 'del-log': {
          if (!confirmTap(btn, 'Chắc?')) return;
          const store = act === 'del-saved' ? 'saved' : 'log';
          await DB.del(store, id); data[store] = data[store].filter(x => x.id !== id); render(); break;
        }
        case 'export': await exportData(); break;
        case 'import': $('#restore').click(); break;
        case 'merge': $('#merge').click(); break;
        case 'do-restore':
          await DB.replaceAll(pendingRestore); DB.STORES.forEach(s => data[s] = pendingRestore[s]);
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
    if (!file) return;
    try {
      if (t.id === 'photo') {
        const c = toCanvas(await loadImage(file), 700);
        draft.photo = c.toDataURL('image/jpeg', 0.82);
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
      } else if (t.id === 'merge') {
        const incoming = parseBackup(await file.text());
        const merged = {}, added = {};
        for (const s of DB.STORES) {
          const have = new Set(data[s].map(v => v.id));
          const fresh = incoming[s].filter(v => !have.has(v.id) && have.add(v.id));
          merged[s] = data[s].concat(fresh); added[s] = fresh.length;
        }
        await DB.replaceAll(merged); DB.STORES.forEach(s => data[s] = merged[s]);
        render(); toast(`Đã thêm ${added.items} món đồ, ${added.cosmetics} mỹ phẩm`);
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
    render();
    navigator.storage?.persist?.();
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  })().catch(e => { view.textContent = 'Không mở được dữ liệu: ' + e.message; });
})();
