// Lưu toàn bộ dữ liệu trong IndexedDB trên máy, không gửi đi đâu.
(function () {
  'use strict';
  const STORES = ['items', 'cosmetics', 'log', 'saved', 'wish', 'worn'];
  const done = req => new Promise((ok, no) => { req.onsuccess = () => ok(req.result); req.onerror = () => no(req.error); });
  const open = () => new Promise((ok, no) => {
    const req = indexedDB.open('tu-do', 2);
    req.onupgradeneeded = () => STORES.forEach(s => { if (!req.result.objectStoreNames.contains(s)) req.result.createObjectStore(s, { keyPath: 'id' }); }); // thêm ngăn mới, giữ nguyên ngăn cũ
    req.onsuccess = () => { req.result.onversionchange = () => req.result.close(); ok(req.result); };
    req.onerror = () => no(req.error);
    req.onblocked = () => no(new Error('app đang mở ở chỗ khác, tắt hẳn rồi mở lại giúp tui'));
  });
  let dbp;
  const db = () => dbp || (dbp = open());
  const finish = tx => new Promise((ok, no) => { tx.oncomplete = () => ok(); tx.onerror = tx.onabort = () => no(tx.error); });

  window.DB = {
    async all(store) { return done((await db()).transaction(store).objectStore(store).getAll()); },
    async put(store, value) { const tx = (await db()).transaction(store, 'readwrite'); tx.objectStore(store).put(value); await finish(tx); },
    async del(store, id) { const tx = (await db()).transaction(store, 'readwrite'); tx.objectStore(store).delete(id); await finish(tx); },
    // Thay toàn bộ dữ liệu trong một giao dịch: lỗi giữa chừng thì giữ nguyên dữ liệu cũ.
    async replaceAll(data) {
      const tx = (await db()).transaction(STORES, 'readwrite');
      for (const s of STORES) { const os = tx.objectStore(s); os.clear(); data[s].forEach(v => os.put(v)); }
      await finish(tx);
    },
    STORES,
  };
})();
