/**
 * OSSS 2027 — store bersama untuk prototipe.
 * Semua halaman memakai kunci yang sama supaya dashboard, ujian, dan admin sinkron.
 * Produksi: ganti seluruh isi file ini dengan pemanggilan API.
 */
(function () {
  const K = {
    accounts: 'osss_accounts',
    user: 'osss_user',
    children: 'osss_children',
    regs: 'osss_registrations',
    tryouts: 'osss_tryouts',
    attempts: 'osss_attempts',
    event: 'osss_event'
  };

  const DEFAULT_EVENT = {
    // Prototipe: dibuka & diumumkan sejak awal supaya pengunjung baru bisa
    // mencoba alur penuh (daftar → ujian → hasil → sertifikat) tanpa setup.
    // Panitia tetap bisa menutup / menarik pengumuman lewat panel admin.
    open: true,
    publish: true,
    price: 20000,
    announcement: 'Selamat datang di OSSS 2027. Cek jadwal sesi ujianmu di dashboard.',
    sessions: [
      { id: 'S1', label: 'Sesi 1', time: '08.00 – 08.20 WITA', cat: 'TK',  cap: 2000 },
      { id: 'S2', label: 'Sesi 2', time: '09.00 – 09.25 WITA', cat: 'SD1', cap: 2000 },
      { id: 'S3', label: 'Sesi 3', time: '13.00 – 13.20 WITA', cat: 'TK',  cap: 2000 },
      { id: 'S4', label: 'Sesi 4', time: '14.00 – 14.25 WITA', cat: 'SD1', cap: 2000 }
    ]
  };

  const read = (k, d) => {
    try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; }
    catch (e) { return d; }
  };
  const write = (k, v) => {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; }
    catch (e) { return false; }
  };

  const S = {
    K,
    get: read,
    set: write,

    /* ---------- akun ---------- */
    user() { return read(K.user, null); },
    login(u) { write(K.user, u); },
    logout() { localStorage.removeItem(K.user); },

    /* ---------- anak ---------- */
    children() { return read(K.children, []); },
    addChild(c) { const l = S.children(); l.push(c); write(K.children, l); return c; },
    removeChild(id) {
      write(K.children, S.children().filter(c => c.id !== id));
      write(K.regs, S.regs().filter(r => r.childId !== id));
    },

    /* ---------- pendaftaran ---------- */
    regs() { return read(K.regs, []); },
    regByChild(id) { return S.regs().find(r => r.childId === id && r.status === 'paid') || null; },
    regByCode(code) {
      if (!code) return null;
      const c = String(code).toUpperCase().trim();
      return S.regs().find(r => String(r.code).toUpperCase() === c && r.status === 'paid') || null;
    },
    addReg(r) { const l = S.regs(); l.push(r); write(K.regs, l); return r; },
    updateReg(id, patch) {
      const l = S.regs().map(r => r.id === id ? Object.assign({}, r, patch) : r);
      write(K.regs, l);
    },

    /* ---------- event / konfigurasi lomba ---------- */
    event() {
      const e = read(K.event, null);
      if (!e) return JSON.parse(JSON.stringify(DEFAULT_EVENT));
      // lengkapi field yang belum ada (migrasi halus)
      return Object.assign(JSON.parse(JSON.stringify(DEFAULT_EVENT)), e);
    },
    saveEvent(patch) {
      const next = Object.assign(S.event(), patch || {});
      write(K.event, next);
      return next;
    },
    price() { return Number(S.event().price || 20000); },
    sessions(cat) {
      const all = S.event().sessions || [];
      return cat ? all.filter(s => s.cat === cat) : all;
    },
    sessionById(id) { return (S.event().sessions || []).find(s => s.id === id) || null; },
    seatsUsed(sessionId) {
      return S.regs().filter(r => r.sessionId === sessionId && r.status === 'paid').length;
    },
    seatsLeft(sessionId) {
      const s = S.sessionById(sessionId);
      if (!s) return 0;
      return Math.max(0, Number(s.cap) - S.seatsUsed(sessionId));
    },

    /* ---------- try out ---------- */
    tryouts() { return read(K.tryouts, []); },
    addTryout(t) {
      const l = S.tryouts();
      l.push(t);
      write(K.tryouts, l);
      return t;
    },
    tryoutStats(cat) {
      const list = S.tryouts().filter(t => t.category === cat);
      if (!list.length) return { attempts: 0, best: 0, last: 0 };
      return {
        attempts: list.length,
        best: Math.max.apply(null, list.map(t => Math.round(t.correct / t.total * 100))),
        last: Math.round(list[list.length - 1].correct / list[list.length - 1].total * 100)
      };
    },

    /* ---------- ujian resmi ---------- */
    attempts() { return read(K.attempts, []); },
    attemptByReg(regId) { return S.attempts().find(a => a.regId === regId) || null; },
    addAttempt(a) { const l = S.attempts(); l.push(a); write(K.attempts, l); return a; },
    updateAttempt(id, patch) {
      write(K.attempts, S.attempts().map(a => a.id === id ? Object.assign({}, a, patch) : a));
    },
    removeAttempt(id) { write(K.attempts, S.attempts().filter(a => a.id !== id)); },

    /* ---------- peringkat ---------- */
    ranking(cat) {
      const regs = S.regs();
      const list = S.attempts()
        .filter(a => a.category === cat && a.status !== 'reset')
        .map(a => {
          const reg = regs.find(r => r.id === a.regId);
          return {
            attemptId: a.id,
            regId: a.regId,
            code: a.code,
            name: a.childName,
            school: a.school,
            correct: a.correct,
            total: a.total,
            ms: a.ms,
            submittedAt: a.submittedAt,
            score: Math.round((a.correct / a.total) * 100)
          };
        })
        .sort((x, y) => (y.correct - x.correct) || (x.ms - y.ms));

      let rank = 0, prev = null, same = 0;
      list.forEach((row, i) => {
        const key = row.correct + '|' + row.ms;
        if (key !== prev) { rank = i + 1; prev = key; }
        row.rank = rank;
      });
      return list;
    }
  };

  window.Store = S;
})();
