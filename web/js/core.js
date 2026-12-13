/* OSSS 2027 — inti aplikasi: Supabase client + util bersama */
(function () {
  const sb = window.supabase.createClient(OSSS.supabaseUrl, OSSS.supabaseKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]
  ));

  function toast(msg, kind) {
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.textContent = msg;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 250);
    }, 2800);
  }

  async function getUser() {
    const { data } = await sb.auth.getSession();
    return data.session ? data.session.user : null;
  }

  async function getProfile() {
    const u = await getUser();
    if (!u) return null;
    const { data } = await sb.from('profiles').select('*').eq('id', u.id).single();
    return data || { id: u.id, email: u.email, full_name: u.email, role: 'parent' };
  }

  async function requireAuth() {
    const u = await getUser();
    if (!u) { location.replace('auth.html?next=' + encodeURIComponent(location.pathname)); return null; }
    return u;
  }

  async function signOut() {
    await sb.auth.signOut();
    localStorage.removeItem('osss_child');
    location.href = 'index.html';
  }

  function initials(name) {
    const parts = String(name || '?').trim().split(/\s+/);
    return ((parts[0] || '?')[0] + (parts[1] || '')[0] || '').toUpperCase();
  }

  // Panitia yang login butuh jalan pintas ke panelnya dari nav mana pun.
  async function applyRoleNav() {
    const prof = await getProfile();
    if (!prof || prof.role !== 'admin') return;
    const links = document.querySelector('.nav-links');
    if (!links || links.querySelector('a[href="admin.html"]')) return;
    const a = document.createElement('a');
    a.href = 'admin.html';
    a.textContent = 'Panel panitia';
    a.style.fontWeight = '800';
    links.insertBefore(a, links.firstChild);
  }

  function levelTitle(level) {
    if (level >= 12) return 'Ilmuwan Cilik';
    if (level >= 9) return 'Peneliti Muda';
    if (level >= 6) return 'Penjelajah';
    if (level >= 3) return 'Pelajar Rajin';
    return 'Pemula';
  }

  async function getChildren(parentId) {
    let q = sb.from('children').select('*').order('created_at', { ascending: true });
    if (parentId) q = q.eq('parent_id', parentId);
    const { data, error } = await q;
    if (error) { console.warn(error); return []; }
    return data || [];
  }

  function activeChildId() { return localStorage.getItem('osss_child'); }
  function setActiveChildId(id) { localStorage.setItem('osss_child', id); }

  function pickChild(list) {
    if (!list.length) return null;
    const id = activeChildId();
    return list.find(c => c.id === id) || list[0];
  }

  async function publishedPack(category) {
    const { data } = await sb.from('question_packs')
      .select('id,title,category,status,kind,milestone_size,release_interval_days,published_at')
      .eq('category', category).eq('status', 'published').eq('kind', 'latsol')
      .order('published_at', { ascending: false }).limit(1);
    return (data && data[0]) || null;
  }

  const stars = n => '★'.repeat(n) + '☆'.repeat(Math.max(0, 3 - n));

  const rupiah = n => 'Rp' + Number(n || 0).toLocaleString('id-ID');

  // ponytail: config di-cache sekali per halaman (harga seldom berubah).
  // Kalau panitia ubah harga saat halaman terbuka, angka lama masih tampil —
  // tagihan server tetap pakai event_config terbaru.
  let _cfg = null;
  async function eventConfig() {
    if (!_cfg) {
      _cfg = sb.from('event_config')
        .select('price,is_open,is_published,announcement,qris_image_path,cash_contact,exam_date')
        .eq('id', 1).maybeSingle()
        .then(r => r.data || null);
    }
    return _cfg;
  }

  // URL aset publik (bucket `publik`). Path absolut http(s) dipakai apa adanya.
  function assetUrl(path) {
    if (!path) return '';
    if (/^https?:\/\//i.test(path)) return path;
    return OSSS.supabaseUrl + '/storage/v1/object/public/publik/' + String(path).replace(/^\//, '');
  }

  // Isi semua elemen [data-price] dengan nominal resmi dari event_config.
  async function applyPrice(root) {
    const cfg = await eventConfig();
    const els = $$('[data-price]', root);
    if (!cfg || !cfg.price) { els.forEach(e => { e.textContent = 'Rp—'; }); return cfg; }
    els.forEach(e => { e.textContent = rupiah(cfg.price); });
    return cfg;
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  function speak(text) {
    if (!('speechSynthesis' in window)) return false;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'id-ID';
    u.rate = 0.92;
    u.pitch = 1.05;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
    return true;
  }

  // MP3 neural pre-generate (assets/audio/<question_id>.mp3), fallback ke TTS device.
  let _audio = null;
  function playQuestion(id, text) {
    if (id) {
      try {
        const a = _audio || (_audio = new Audio());
        a.pause();
        a.onerror = () => speak(text);
        a.src = 'assets/audio/' + id + '.mp3';
        const p = a.play();
        if (p && p.catch) p.catch(() => speak(text));
        return true;
      } catch (e) { /* fallback TTS */ }
    }
    return speak(text);
  }

  window.App = {
    sb, $, $$, esc, toast, getUser, getProfile, requireAuth, signOut, initials,
    applyRoleNav,
    levelTitle, getChildren, activeChildId, setActiveChildId, pickChild,
    publishedPack, stars, fmtDate, speak, playQuestion,
    rupiah, eventConfig, applyPrice, assetUrl, CATS: OSSS.categories
  };
})();
