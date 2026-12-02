/* NEXCYBER — core app: auth, shell, views, owner panel */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sha = async (s) => hexOf(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('nx::' + s)));
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const today = () => new Date().toISOString().slice(0, 10);
const ago = (t) => { if (!t) return '—'; const s = (Date.now() - t) / 1000; if (s < 60) return 'baru saja'; if (s < 3600) return Math.floor(s / 60) + 'm lalu'; if (s < 86400) return Math.floor(s / 3600) + 'j lalu'; return Math.floor(s / 86400) + 'h lalu'; };
const fmtT = (t) => new Date(t).toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
const COLORS = ['#00f0ff', '#ff2bd6', '#3dff8a', '#ffb800', '#8b5cff', '#ff6b3d'];
const icons = () => window.lucide && lucide.createIcons();

/* ===== DATA LAYER ===== */
const DB = {
  users: () => Store.get('users', []),
  saveUsers: (u) => Store.set('users', u),
  user: (id) => DB.users().find((u) => u.id === id),
  updateUser(id, fn) { const us = DB.users(); const u = us.find((x) => x.id === id); if (u) { fn(u); DB.saveUsers(us); } return u; },
  settings: () => Object.assign({ maintenance: false, registration: true, disabled: [], announcement: null, siteName: 'NEXCYBER', maxUses: 0 }, Store.get('settings', {})),
  saveSettings: (s) => Store.set('settings', s),
  logs: () => Store.get('logs', []),
  log(user, action, detail = '') { const l = DB.logs(); l.unshift({ t: Date.now(), u: user || 'system', a: action, d: detail }); Store.set('logs', l.slice(0, 500)); },
  broadcasts: () => Store.get('broadcasts', []),
  toolStats: () => Store.get('toolstats', {}),
};

/* ===== APP ===== */
const App = {
  user: null, view: 'dashboard', cat: 'all', q: '', sound: Store.get('sound', true), matrix: Store.get('matrix', true), low: false,

  async init() {
    if (!this._loaded) { await Store.load(); this._loaded = 1;
      const saved = Store.get('low', null);
      const weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4 || matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.low = saved === null ? weak : saved; this.applyLow();
      if (saved === null && weak) setTimeout(() => this.toast('Perangkat terdeteksi ringan, Low Mode aktif otomatis', 'info'), 1500);
    }
    if (!DB.users().length) {
      DB.saveUsers([{ id: uid(), username: 'owner', name: 'System Owner', pass: '8a886326bad27774f7a1fe16a91d7787d77286ccf372510ef9fe088f1daad137', role: 'owner', status: 'active', created: Date.now(), last: null, uses: 0, favs: ['pwgen', 'subnet', 'aes', 'jwt'], recent: [], notes: [], tasks: [], usage: {}, color: '#ff2bd6', bio: 'Root access.' }]);
      DB.log('system', 'INIT', 'Database dibuat, akun owner default disiapkan');
    }
    const sid = Store.get('session'); if (sid) { const u = DB.user(sid); if (u && u.status === 'active') this.user = u; }
    this.fx(); await this.boot(); this.render();
  },

  boot() {
    return new Promise((res) => {
      const L = ['[ OK ] Memuat kernel NEXCYBER v6.6...', '[ OK ] Memeriksa integritas sistem', '[ OK ] Inisialisasi modul kriptografi', '[ OK ] Menghubungkan node jaringan', `[ OK ] Memuat ${TOOLS.length} tools ke memori`, '[ OK ] Menyiapkan kanal Live Chat & AutoMod', '[ OK ] Mengaktifkan lapisan liquid glass', '[ OK ] Firewall aktif — akses dikendalikan', '> Sistem siap.'];
      const box = $('#bootLines'), bar = $('#bootBar'), pct = $('#bootPct'); let i = 0, shown = 0;
      const per = this.low ? 150 : 400;
      const anim = (to) => { const from = shown, t0 = performance.now(); const f = () => { const p = Math.min(1, (performance.now() - t0) / per); shown = Math.round(from + (to - from) * p); if (pct) pct.textContent = shown + '%'; if (p < 1) requestAnimationFrame(f); }; f(); };
      const step = () => { if (i < L.length) { const d = document.createElement('div'); d.className = 'ln' + (i === L.length - 1 ? ' last' : ''); d.textContent = L[i]; box.appendChild(d); const to = Math.round(((i + 1) / L.length) * 100); bar.style.width = to + '%'; anim(to); i++; setTimeout(step, per + (this.low ? 0 : FX.rand(140))); } else setTimeout(() => { $('#boot').classList.add('done'); res(); }, this.low ? 350 : 1000); };
      step();
    });
  },

  refreshUser() { if (this.user) this.user = DB.user(this.user.id); },
  isStaff() { return this.user && (this.user.role === 'owner' || this.user.role === 'admin'); },
  isOwner() { return this.user && this.user.role === 'owner'; },

  render() {
    this.refreshUser();
    const st = DB.settings();
    if (!this.user) return this.renderAuth();
    if (st.maintenance && !this.isStaff()) return this.renderMaint();
    this.renderShell();
  },

  /* ===== AUTH ===== */
  renderAuth(tab = 'login') {
    const st = DB.settings();
    $('#root').innerHTML = `
    <section id="auth">
      <div class="auth-hero">
        <div class="eyebrow">// secure access terminal</div>
        <h1><span class="glitch" data-text="NEXCYBER">NEXCYBER</span><br><span class="grad-text">Control Hub</span></h1>
        <p class="typing" id="typer"></p>
        <div class="tags">${Object.values(CATS).map((c, i) => `<span class="tag ${i % 2 ? '' : 'on'}">${c.name}</span>`).join('')}<span class="tag on">${TOOLS.length}+ tools</span></div>
      </div>
      <div class="auth-card glass"><div class="sheen"></div>
        <div class="tabs"><button data-tab="login" class="${tab === 'login' ? 'on' : ''}">Login</button><button data-tab="register" class="${tab === 'register' ? 'on' : ''}">Daftar</button></div>
        <form id="authForm" autocomplete="on">
          ${tab === 'register' ? `<div class="field"><label>Nama tampilan</label><input class="inp" name="name" required maxlength="32" placeholder="Neo Anderson"></div>` : ''}
          <div class="field"><label>Username</label><input class="inp" name="username" required maxlength="24" placeholder="username" autocomplete="username"></div>
          <div class="field"><label>Password</label><input class="inp" type="password" name="pass" required minlength="${tab === 'register' ? 6 : 1}" placeholder="••••••••" autocomplete="${tab === 'register' ? 'new-password' : 'current-password'}"></div>
          ${tab === 'register' ? `<div class="field"><label>Ulangi password</label><input class="inp" type="password" name="pass2" required placeholder="••••••••"></div>` : ''}
          <div class="err" id="authErr"></div>
          <button class="btn" style="width:100%" type="submit"><i data-lucide="${tab === 'login' ? 'log-in' : 'user-plus'}"></i>${tab === 'login' ? 'Masuk ke sistem' : 'Buat akun'}</button>
        </form>
        ${tab === 'login' ? '' : st.registration ? '' : `<div class="hint" style="border-color:var(--danger)">Pendaftaran sedang ditutup oleh owner.</div>`}
        ${Store.persistent ? '' : `<div class="hint" style="border-color:var(--warn)">Server offline: data hanya tersimpan sementara di sesi ini.</div>`}
      </div>
    </section>`;
    icons();
    $$('.tabs button').forEach((b) => (b.onclick = () => { this.beep(); this.renderAuth(b.dataset.tab); }));
    this.typer($('#typer'), [TOOLS.length + ' tools keamanan, jaringan & kriptografi.', 'Panel owner untuk kontrol penuh user & sistem.', 'Liquid glass interface. Ada Low Mode untuk HP kentang.']);
    $('#authForm').onsubmit = async (e) => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); const err = $('#authErr'); err.textContent = '';
      const uname = f.username.trim().toLowerCase();
      if (tab === 'register') {
        if (!DB.settings().registration) return (err.textContent = 'Pendaftaran ditutup.');
        if (!/^[a-z0-9_.]{3,24}$/.test(uname)) return (err.textContent = 'Username 3-24 karakter: huruf, angka, _ .');
        if (f.pass !== f.pass2) return (err.textContent = 'Password tidak sama.');
        if (DB.users().some((u) => u.username === uname)) return (err.textContent = 'Username sudah dipakai.');
        const u = { id: uid(), username: uname, name: f.name.trim() || uname, pass: await sha(f.pass), role: 'user', status: 'active', created: Date.now(), last: Date.now(), uses: 0, favs: [], recent: [], notes: [], tasks: [], usage: {}, color: COLORS[Math.floor(Math.random() * COLORS.length)], bio: '' };
        const us = DB.users(); us.push(u); DB.saveUsers(us); DB.log(uname, 'REGISTER', 'Akun baru dibuat');
        this.login(u); this.toast('Akun dibuat. Selamat datang, ' + u.name, 'ok');
      } else {
        const u = DB.users().find((x) => x.username === uname);
        if (!u || u.pass !== (await sha(f.pass))) { DB.log(uname, 'LOGIN_FAIL', 'Password salah / user tidak ada'); this.shake($('.auth-card')); return (err.textContent = 'Akses ditolak: kredensial salah.'); }
        if (u.status === 'banned') { DB.log(uname, 'LOGIN_BLOCKED', 'Akun dibanned'); return (err.textContent = 'Akun ini diblokir oleh owner.' + (u.banReason ? ' Alasan: ' + u.banReason : '')); }
        this.login(u); this.toast('Akses diterima. Halo, ' + u.name, 'ok');
      }
    };
  },
  async login(u) { DB.updateUser(u.id, (x) => (x.last = Date.now())); DB.log(u.username, 'LOGIN', 'Masuk ke sistem'); Store.set('session', u.id); this.user = DB.user(u.id); this.view = 'dashboard'; this.beep(1100, .08); await FX.granted(this.low); this.render(); },
  async logout() { DB.log(this.user.username, 'LOGOUT'); Store.del('session'); this.user = null; this._tbuf = null; this._tBooted = false; this.beep(220, .2); await FX.crtOff(this.low); this.render(); const r = $('#root'); r.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 }); this.toast('Sesi diakhiri', 'info'); },

  renderMaint() {
    $('#root').innerHTML = `<div class="maint"><div class="glass card" style="max-width:460px;text-align:center;padding:40px"><i data-lucide="construction" style="width:48px;height:48px;color:var(--warn)"></i><h2 style="margin:14px 0 6px" class="glitch" data-text="MAINTENANCE">MAINTENANCE</h2><p style="color:var(--muted)">Sistem sedang dalam perawatan oleh owner. Silakan kembali nanti.</p><button class="btn ghost" style="margin-top:20px" id="mo"><i data-lucide="log-out"></i>Logout</button></div></div>`;
    icons(); $('#mo').onclick = () => this.logout();
  },

  /* ===== SHELL ===== */
  renderShell() {
    const u = this.user;
    const nav = [['dashboard', 'layout-dashboard', 'Dashboard'], ['tools', 'boxes', 'Semua Tools'], ['favorites', 'star', 'Favorit'], ['terminal', 'square-terminal', 'Terminal'], ['chat', 'messages-square', 'Live Chat'], ['games', 'gamepad-2', 'Mini Games'], ['notes', 'notebook-pen', 'Notes & Tasks'], ['profile', 'user-cog', 'Profil']];
    $('#root').innerHTML = `
    <div id="app">
      <aside class="side" id="side"><div class="side-in glass">
        <div class="brand"><span class="dot"></span><span class="glitch" data-text="${esc(DB.settings().siteName)}">${esc(DB.settings().siteName)}</span></div>
        <nav class="nav" id="nav">
          <div class="nav-label">Menu</div>
          ${nav.map(([v, ic, l]) => `<a data-v="${v}"><i data-lucide="${ic}"></i>${l}${v === 'favorites' ? `<span class="badge kbd">${u.favs.length}</span>` : v === 'chat' ? `<span class="badge kbd chatN" id="chatN" ${this.unread ? '' : 'hidden'}>${this.unread || 0}</span>` : ''}</a>`).join('')}
          ${this.isStaff() ? `<div class="nav-label">Kontrol</div><a data-v="owner"><i data-lucide="crown"></i>${u.role === 'owner' ? 'Owner Panel' : 'Admin Panel'}</a>` : ''}
          <div class="nav-label">Kategori</div>
          ${Object.entries(CATS).map(([k, c]) => `<a data-cat="${k}"><i data-lucide="${c.icon}"></i>${c.name}</a>`).join('')}
        </nav>
        <div class="side-user"><div class="avatar" style="background:${u.color}">${esc(u.name[0].toUpperCase())}</div><div class="meta"><b>${esc(u.name)}</b><span class="role ${u.role}">${u.role}</span></div><button class="icon-btn" id="logout" title="Logout" aria-label="Logout"><i data-lucide="log-out"></i></button></div>
      </div></aside>
      <main class="main">
        <header class="top glass">
          <button class="icon-btn menu-btn" id="menuBtn" aria-label="Menu"><i data-lucide="menu"></i></button>
          <div class="search" id="openPal"><i data-lucide="search" style="width:16px"></i><span>Cari tools, menu, perintah...</span><span class="kbd">Ctrl K</span></div>
          <div class="clock" id="clock"></div>
          <div class="acts">
            <button class="icon-btn ${this.low ? 'on' : ''}" id="tLow" title="Low Mode (hemat performa)" aria-label="Low Mode"><i data-lucide="${this.low ? 'battery-low' : 'battery-full'}"></i></button>
            <button class="icon-btn ${this.matrix ? 'on' : ''}" id="tMatrix" title="Matrix rain" aria-label="Matrix rain"><i data-lucide="binary"></i></button>
            <button class="icon-btn ${this.sound ? 'on' : ''}" id="tSound" title="Suara" aria-label="Suara"><i data-lucide="${this.sound ? 'volume-2' : 'volume-x'}"></i></button>
            <div style="position:relative"><button class="icon-btn" id="bell" aria-label="Notifikasi"><i data-lucide="bell"></i><span id="bellN"></span></button><div id="notifBox"></div></div>
          </div>
        </header>
        <div id="ann"></div>
        <div id="view"></div>
      </main>
    </div>`;
    icons();
    $$('#nav a[data-v]').forEach((a) => (a.onclick = () => this.go(a.dataset.v)));
    $$('#nav a[data-cat]').forEach((a) => (a.onclick = () => { this.cat = a.dataset.cat; this.go('tools'); }));
    $('#logout').onclick = () => this.logout();
    $('#menuBtn').onclick = (e) => { e.stopPropagation(); $('#side').classList.toggle('open'); };
    if (!this._sideBound) { this._sideBound = 1; document.addEventListener('click', (e) => { const s = $('#side'); if (s && s.classList.contains('open') && !s.contains(e.target)) s.classList.remove('open'); }); }
    $('#openPal').onclick = () => this.palette();
    $('#tMatrix').onclick = () => { this.matrix = !this.matrix; Store.set('matrix', this.matrix); $('#matrix').style.display = this.matrix ? '' : 'none'; $('#tMatrix').classList.toggle('on', this.matrix); this.toast('Matrix rain ' + (this.matrix ? 'ON' : 'OFF'), 'info'); };
    $('#tLow').onclick = () => this.setLow(!this.low);
    $('#tSound').onclick = () => { this.sound = !this.sound; Store.set('sound', this.sound); this.renderShellKeep(); };
    $('#bell').onclick = (e) => { e.stopPropagation(); this.notifs(); };
    this.bellCount(); this.renderAnn(); this.social();
    this.go(this.view, true);
  },
  applyLow() { document.body.classList.toggle('low', this.low); },
  setLow(on) { this.low = on; Store.set('low', on); this.applyLow(); DB.log(this.user?.username, 'LOW_MODE', on ? 'on' : 'off'); this.toast('Low Mode ' + (on ? 'AKTIF — animasi & efek berat dimatikan' : 'MATI — efek penuh'), 'info'); if (this.user) this.renderShellKeep(); },
  renderShellKeep() { const v = this.view; this.renderShell(); this.view = v; },
  go(v, silent) {
    if (v === 'owner' && !this.isStaff()) v = 'dashboard';
    this.view = v; if (!silent) this.beep(520, .03);
    $$('#nav a').forEach((a) => a.classList.toggle('on', a.dataset.v === v || (v === 'tools' && a.dataset.cat === this.cat)));
    $('#side')?.classList.remove('open');
    const el = $('#view'); el.style.animation = 'none'; el.offsetHeight; el.style.animation = '';
    this.refreshUser();
    ({ dashboard: () => this.vDash(), tools: () => this.vTools(), favorites: () => this.vTools(true), terminal: () => this.vTerm(), notes: () => this.vNotes(), chat: () => this.vChat(), games: () => this.vGames(), profile: () => this.vProfile(), owner: () => this.vOwner() })[v]();
    icons(); window.scrollTo({ top: 0, behavior: this.low ? 'auto' : 'smooth' });
    if (!silent && !this.low) FX.sweep();
    const h = $('#view .page-h h2'); if (h && !silent) FX.scramble(h.querySelector('.glitch') || h, this.low ? 250 : 600);
  },
  renderAnn() { const a = DB.settings().announcement; const el = $('#ann'); if (!el) return; el.innerHTML = a ? `<div class="announce glass ${a.type}"><i data-lucide="megaphone"></i><div><b>${esc(a.title || 'Pengumuman')}</b><div style="color:var(--muted);font-size:13.5px">${esc(a.text)}</div></div></div>` : ''; icons(); },

  /* ===== DASHBOARD ===== */
  vDash() {
    const u = this.user, users = DB.users(), ts = DB.toolStats();
    const days = [...Array(7)].map((_, i) => { const d = new Date(Date.now() - (6 - i) * 864e5); return { k: d.toISOString().slice(0, 10), l: d.toLocaleDateString('id-ID', { weekday: 'short' }) }; });
    const vals = days.map((d) => u.usage[d.k] || 0), mx = Math.max(1, ...vals);
    const recent = u.recent.map((id) => TOOLS.find((t) => t.id === id)).filter(Boolean).slice(0, 6);
    const top = Object.entries(ts).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const hr = new Date().getHours(); const greet = hr < 11 ? 'Selamat pagi' : hr < 15 ? 'Selamat siang' : hr < 19 ? 'Selamat sore' : 'Selamat malam';
    $('#view').innerHTML = `
      <div class="hero-card glass"><div class="ring"></div><div class="sheen"></div><div class="particles">${Array.from({ length: 18 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-duration:${4 + (i % 5)}s;animation-delay:${(i * .45).toFixed(2)}s"></i>`).join('')}</div>
        <div class="eyebrow">// ${greet}, operator</div>
        <h1><span class="glitch" data-text="${esc(u.name)}">${esc(u.name)}</span><br><span class="grad-text">sistem online.</span></h1>
        <p>Kamu punya akses ke <b class="neon">${TOOLS.length - DB.settings().disabled.length}</b> tools aktif di ${Object.keys(CATS).length} kategori. Tekan <span class="kbd">Ctrl K</span> untuk lompat ke mana saja.</p>
        <div class="row"><button class="btn" data-go="tools"><i data-lucide="boxes"></i>Jelajahi tools</button><button class="btn mag" data-go="terminal"><i data-lucide="square-terminal"></i>Buka terminal</button>${this.isStaff() ? '<button class="btn ghost" data-go="owner"><i data-lucide="crown"></i>Panel kontrol</button>' : ''}</div>
      </div>
      <div class="grid g4" style="margin-bottom:16px">
        ${[['c1', 'boxes', 'Total tools', TOOLS.length, 'siap dipakai'], ['c2', 'zap', 'Pemakaianmu', u.uses, 'eksekusi tool'], ['c3', 'star', 'Favorit', u.favs.length, 'tools disimpan'], ['c4', 'users', 'Operator', users.length, users.filter((x) => x.status === 'active').length + ' aktif']].map(([c, ic, l, v, s]) => `<div class="glass card stat ${c}"><div class="lbl"><i data-lucide="${ic}"></i>${l}</div><div class="val" data-count="${v}">0</div><div class="sub">${s}</div></div>`).join('')}
      </div>
      <div class="grid g21" style="margin-bottom:16px">
        <div class="glass card"><h3><i data-lucide="bar-chart-3"></i>Aktivitas 7 hari</h3><div class="chart">${days.map((d, i) => `<div class="c"><i style="height:${(vals[i] / mx) * 100}%;animation-delay:${i * 60}ms" title="${vals[i]} eksekusi"></i><span>${d.l}</span></div>`).join('')}</div></div>
        <div class="glass card"><h3><i data-lucide="flame"></i>Tools terpopuler</h3>${top.length ? `<div class="bar-list">${top.map(([id, n]) => { const t = TOOLS.find((x) => x.id === id); return t ? `<div class="b" style="grid-template-columns:1fr 60px 30px"><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${t.name}</span><div class="t"><i style="width:${(n / top[0][1]) * 100}%"></i></div><span class="mono" style="color:var(--muted)">${n}</span></div>` : ''; }).join('')}</div>` : '<p style="color:var(--muted);font-size:13px">Belum ada data. Jalankan tool pertamamu.</p>'}</div>
      </div>
      <div class="glass card" style="margin-bottom:16px"><h3><i data-lucide="history"></i>Terakhir dipakai</h3>${recent.length ? `<div class="tools-grid">${recent.map((t, i) => this.toolCard(t, i)).join('')}</div>` : '<p style="color:var(--muted);font-size:13px">Belum ada riwayat.</p>'}</div>
      <div class="glass card"><h3><i data-lucide="layers"></i>Kategori</h3><div class="grid g4">${Object.entries(CATS).map(([k, c]) => `<button class="glass card" data-cat="${k}" style="text-align:left;padding:16px"><i data-lucide="${c.icon}" style="color:var(--cyan);width:22px;height:22px"></i><div style="font-weight:600;margin-top:8px">${c.name}</div><div class="mono" style="font-size:12px;color:var(--muted)">${TOOLS.filter((t) => t.cat === k).length} tools</div></button>`).join('')}</div></div>`;
    $$('[data-go]').forEach((b) => (b.onclick = () => this.go(b.dataset.go)));
    $$('#view [data-cat]').forEach((b) => (b.onclick = () => { this.cat = b.dataset.cat; this.go('tools'); }));
    this.bindCards(); this.countUp(); FX.scramble($('#view .hero-card h1 .glitch'), this.low ? 300 : 800);
  },

  /* ===== TOOLS ===== */
  toolCard(t, i) {
    const off = DB.settings().disabled.includes(t.id); const fav = this.user.favs.includes(t.id);
    return `<div class="tool glass ${off ? 'off' : ''}" data-tool="${t.id}" style="animation-delay:${this.low ? Math.min(i, 10) * 15 : Math.min(i, 24) * 25}ms" tabindex="0" role="button" aria-label="${esc(t.name)}">
      <div class="ic"><i data-lucide="${t.icon}"></i></div><h4>${esc(t.name)}</h4><p>${esc(t.desc)}</p>
      <div class="cat"><span>${off ? '⛔ dinonaktifkan' : CATS[t.cat].name}</span><button class="fav ${fav ? 'on' : ''}" data-fav="${t.id}" aria-label="Favorit"><i data-lucide="star"></i></button></div></div>`;
  },
  vTools(favOnly) {
    const list = () => TOOLS.filter((t) => (favOnly ? this.user.favs.includes(t.id) : true) && (this.cat === 'all' || favOnly || t.cat === this.cat) && (!this.q || (t.name + t.desc + t.cat).toLowerCase().includes(this.q.toLowerCase())));
    $('#view').innerHTML = `
      <div class="page-h"><div><div class="eyebrow">// ${favOnly ? 'tools tersimpan' : 'arsenal'}</div><h2>${favOnly ? 'Favorit' : 'Semua Tools'}</h2><p>${favOnly ? 'Tools yang kamu tandai bintang.' : `${TOOLS.length} tools yang benar-benar berfungsi, langsung di browser.`}</p></div>
        <div style="width:min(320px,100%)"><input class="inp" id="tq" placeholder="Filter tools..." value="${esc(this.q)}"></div></div>
      ${favOnly ? '' : `<div class="chips"><button class="chip ${this.cat === 'all' ? 'on' : ''}" data-c="all">Semua <small>${TOOLS.length}</small></button>${Object.entries(CATS).map(([k, c]) => `<button class="chip ${this.cat === k ? 'on' : ''}" data-c="${k}">${c.name} <small>${TOOLS.filter((t) => t.cat === k).length}</small></button>`).join('')}</div>`}
      <div class="tools-grid" id="tg"></div>`;
    const draw = () => { const l = list(); $('#tg').innerHTML = l.length ? l.map((t, i) => this.toolCard(t, i)).join('') : `<div class="empty" style="grid-column:1/-1"><i data-lucide="${favOnly ? 'star-off' : 'search-x'}"></i><div>${favOnly ? 'Belum ada favorit. Klik ikon bintang di kartu tool.' : 'Tidak ada tool yang cocok.'}</div></div>`; icons(); this.bindCards(); };
    draw();
    $('#tq').oninput = (e) => { this.q = e.target.value; draw(); };
    $$('.chip').forEach((c) => (c.onclick = () => { this.cat = c.dataset.c; $$('.chip').forEach((x) => x.classList.toggle('on', x === c)); $$('#nav a[data-cat]').forEach((a) => a.classList.toggle('on', a.dataset.cat === this.cat)); this.beep(600, .02); draw(); }));
  },
  bindCards() {
    $$('[data-tool]').forEach((c) => {
      c.onclick = (e) => { if (e.target.closest('[data-fav]')) return; this.openTool(c.dataset.tool); };
      c.onkeydown = (e) => { if (e.key === 'Enter') this.openTool(c.dataset.tool); };
      c.onpointermove = (e) => { if (App.low) return; const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; c.style.transform = `perspective(700px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-4px)`; };
      c.onpointerleave = () => (c.style.transform = '');
    });
    $$('[data-fav]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); const id = b.dataset.fav; DB.updateUser(this.user.id, (u) => { u.favs = u.favs.includes(id) ? u.favs.filter((x) => x !== id) : [...u.favs, id]; }); this.refreshUser(); const on = this.user.favs.includes(id); b.classList.toggle('on', on); this.toast(on ? 'Ditambahkan ke favorit' : 'Dihapus dari favorit', 'ok'); this.beep(on ? 880 : 400, .05); const bd = $('#nav .badge'); if (bd) bd.textContent = this.user.favs.length; if (this.view === 'favorites') this.go('favorites', true); }));
  },
  openTool(id) {
    const t = TOOLS.find((x) => x.id === id); if (!t) return;
    if (DB.settings().disabled.includes(id) && !this.isStaff()) return this.toast('Tool ini dinonaktifkan oleh owner', 'bad');
    this.beep(700, .04);
    const field = (f) => f.type === 'textarea' ? `<div class="field full"><label>${esc(f.label)}</label><textarea class="inp" data-f="${f.id}">${esc(f.def)}</textarea></div>`
      : f.type === 'select' ? `<div class="field"><label>${esc(f.label)}</label><select class="inp" data-f="${f.id}">${f.opts.map((o) => `<option ${o === f.def ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></div>`
      : f.type === 'file' ? `<div class="field full"><label>${esc(f.label)}</label><label class="drop"><input type="file" data-f="${f.id}" ${f.accept ? `accept="${f.accept}"` : ''}><i data-lucide="upload-cloud"></i><span class="dz-t">Klik atau seret file ke sini</span></label></div>`
      : f.type === 'check' ? `<div class="field" style="justify-content:flex-end"><label class="check"><input type="checkbox" data-f="${f.id}" ${f.def ? 'checked' : ''}><span class="bx"></span>${esc(f.label)}</label></div>`
      : `<div class="field ${f.type === 'text' && f.label.length > 30 ? 'full' : ''}"><label>${esc(f.label)}</label><input class="inp" type="${f.type === 'number' ? 'number' : 'text'}" data-f="${f.id}" value="${esc(f.def)}"></div>`;
    const ov = this.modal(`
      <div class="modal-h"><div class="tool" style="padding:0;opacity:1;animation:none;background:none;box-shadow:none"><div class="ic" style="margin:0"><i data-lucide="${t.icon}"></i></div></div><div><h3>${esc(t.name)}</h3><p>${esc(t.desc)}</p></div><button class="icon-btn x" data-close aria-label="Tutup"><i data-lucide="x"></i></button></div>
      <div class="form-grid">${t.inputs.map(field).join('')}</div>
      <div style="display:flex;gap:8px;margin:4px 0 16px;flex-wrap:wrap"><button class="btn" id="run"><i data-lucide="play"></i>Jalankan</button><button class="btn ghost" id="fav2"><i data-lucide="star"></i>${this.user.favs.includes(id) ? 'Hapus favorit' : 'Favoritkan'}</button>${t.live ? '<span class="tag on" style="align-self:center">LIVE</span>' : ''}</div>
      <div class="out-wrap"><div class="out-h"><label>Output</label><div style="display:flex;gap:6px"><button class="btn sm ghost" id="cp"><i data-lucide="copy"></i>Salin</button><button class="btn sm ghost" id="dl"><i data-lucide="download"></i>.txt</button></div></div><div class="out" id="out"><span style="color:var(--faint)">// tekan Jalankan...</span></div></div>`);
    const st = {}; let last = '';
    const vals = () => Object.fromEntries($$('[data-f]', ov).map((el) => [el.dataset.f, el.type === 'checkbox' ? el.checked : el.type === 'file' ? el.files[0] || null : el.value]));
    const run = async (track) => {
      const out = $('#out', ov);
      if (track && DB.settings().maxUses && this.user.role === 'user' && (this.user.usage[today()] || 0) >= DB.settings().maxUses) { out.className = 'out'; out.innerHTML = `<span style="color:var(--danger)">✖ Batas harian (${DB.settings().maxUses}) tercapai. Hubungi owner.</span>`; return; }
      out.className = 'out'; out.innerHTML = '<span style="color:var(--cyan)">⟳ memproses...</span>';
      try { const r = await t.run(vals(), st); out.classList.remove('flash'); void out.offsetWidth; if (r && r.html) { out.className = 'out html flash'; out.innerHTML = r.html; last = out.innerText; } else { out.className = 'out flash'; out.textContent = last = String(r ?? ''); } }
      catch (err) { out.className = 'out'; out.innerHTML = `<span style="color:var(--danger)">✖ ${esc(err.message || err)}</span>`; last = ''; }
      if (track) this.track(t);
    };
    $('#run', ov).onclick = () => { this.beep(980, .04); run(true); };
    $('#cp', ov).onclick = () => this.copy(last);
    $('#dl', ov).onclick = () => { if (!last) return this.toast('Output kosong', 'bad'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([last], { type: 'text/plain' })); a.download = t.id + '-output.txt'; a.click(); this.toast('File diunduh', 'ok'); };
    $('#fav2', ov).onclick = () => { DB.updateUser(this.user.id, (u) => { u.favs = u.favs.includes(id) ? u.favs.filter((x) => x !== id) : [...u.favs, id]; }); this.refreshUser(); $('#fav2', ov).lastChild.textContent = this.user.favs.includes(id) ? 'Hapus favorit' : 'Favoritkan'; this.toast('Favorit diperbarui', 'ok'); const bd = $('#nav .badge'); if (bd) bd.textContent = this.user.favs.length; };
    if (t.live) { let tm; $$('[data-f]', ov).forEach((el) => (el.oninput = el.onchange = () => { clearTimeout(tm); tm = setTimeout(() => run(false), 120); })); run(true); }
    else if (t.auto) run(true);
    $$('.drop', ov).forEach((dz) => { const inp = $('input', dz); const show = () => { const f = inp.files[0]; $('.dz-t', dz).textContent = f ? `${f.name} · ${f.size < 1024 ? f.size + ' B' : f.size < 1048576 ? (f.size / 1024).toFixed(1) + ' KB' : (f.size / 1048576).toFixed(2) + ' MB'}` : 'Klik atau seret file ke sini'; dz.classList.toggle('has', !!f); };
      inp.addEventListener('change', show); ['dragenter', 'dragover'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('over'); })); ['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, () => dz.classList.remove('over')));
      dz.addEventListener('drop', (e) => { e.preventDefault(); if (e.dataTransfer.files.length) { inp.files = e.dataTransfer.files; inp.dispatchEvent(new Event('change')); } }); });
    if (t.tick) { const iv = setInterval(() => { if (!document.body.contains(ov)) return clearInterval(iv); run(false); }, t.tick); }
    const out0 = $('#out', ov); new MutationObserver(() => icons()).observe(out0, { childList: true });
    $('[data-f]:not([type=file])', ov)?.focus();
    ov._onclose = () => { if ($('#view') && (this.view === 'dashboard' || this.view === 'tools' || this.view === 'favorites')) { /* refresh fav state */ $$('[data-fav]').forEach((b) => b.classList.toggle('on', this.user.favs.includes(b.dataset.fav))); } };
  },
  track(t) {
    DB.updateUser(this.user.id, (u) => { u.uses++; u.usage[today()] = (u.usage[today()] || 0) + 1; u.recent = [t.id, ...u.recent.filter((x) => x !== t.id)].slice(0, 12); });
    const ts = DB.toolStats(); ts[t.id] = (ts[t.id] || 0) + 1; Store.set('toolstats', ts);
    DB.log(this.user.username, 'TOOL', t.name); this.refreshUser();
  },

  /* ===== TERMINAL ===== */
  vTerm() {
    $('#view').innerHTML = `<div class="page-h"><div><div class="eyebrow">// shell interaktif</div><h2>Terminal</h2><p>Ketik <b class="neon">help</b> untuk daftar perintah. Panah ↑↓ untuk riwayat, Tab untuk autocomplete.</p></div></div>
      <div class="glass term"><div class="term-h"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i><span>${esc(this.user.username)}@nexcyber: ~</span></div>
      <div class="term-body" id="tb"></div><div class="term-in"><span class="p" style="color:var(--mag)">${esc(this.user.username)}@nx</span><span style="color:var(--cyan)">~$</span><input id="ti" autocomplete="off" spellcheck="false" aria-label="Perintah terminal"></div></div>`;
    let tb = $('#tb'), ti = $('#ti'), term = $('.term');
    const rebind = () => { if (!document.body.contains(tb) && $('#tb')) { tb = $('#tb'); ti = $('#ti'); term = $('.term'); } };
    const save = () => { this._tbuf = tb.innerHTML; }; const hist = Store.get('termhist_' + this.user.id, []); let hi = hist.length;
    this._tbusy = this._tbusy || false; const L = () => this.low;
    const wait = (ms) => (this._tskip ? Promise.resolve() : FX.sleep(L() ? ms * .35 : ms));
    const scroll = () => (tb.scrollTop = tb.scrollHeight);
    const out = (s, c = '') => { rebind(); const d = document.createElement('div'); d.className = 'l in ' + c; d.innerHTML = s; tb.appendChild(d); scroll(); clearTimeout(this._tsv); this._tsv = setTimeout(save, 300); return d; };
    const typeEl = async (d, speed = 10) => { if (this._tskip || L()) return d; const ns = []; const w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT); while (w.nextNode()) ns.push([w.currentNode, w.currentNode.data]); ns.forEach(([n]) => (n.data = '')); d.classList.add('typing');
      const total = ns.reduce((a, [, t]) => a + t.length, 0), per = Math.max(1, Math.ceil(total / 80));
      for (const [n, t] of ns) { for (let i = 0; i < t.length && !this._tskip; i += per) { n.data = t.slice(0, i + per); scroll(); await FX.sleep(speed); } n.data = t; }
      d.classList.remove('typing'); return d; };
    const type = async (s, c, sp) => typeEl(out(s, c), sp);
    const cascade = async (lines, c = '', ms = 35) => { for (const s of lines) { out(s, c); await wait(ms); } };
    const bar = (label, ms = 700) => new Promise((res) => { const d = out(''); const W = L() ? 14 : 24, dur = L() ? ms * .35 : ms, t0 = performance.now();
      const draw = () => { const p = this._tskip || !dur ? 1 : Math.min(1, (performance.now() - t0) / dur), n = Math.round(p * W); d.innerHTML = `<span class="m">${label}</span> <span class="c">[${'█'.repeat(n)}<span class="dim">${'░'.repeat(W - n)}</span>]</span> <span class="${p < 1 ? 'y' : 'g'}">${p < 1 ? String(Math.round(p * 100)).padStart(3) + '%' : ' OK'}</span>`; scroll();
        if (p < 1) requestAnimationFrame(draw); else res(d); }; draw(); });
    const spin = async (label, ms = 600) => { const fr = '⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏', d = out('', 'm'); let i = 0; const t0 = performance.now(), dur = L() ? ms * .35 : ms;
      while (!this._tskip && performance.now() - t0 < dur) { d.innerHTML = `<span class="c">${fr[i++ % fr.length]}</span> ${label}`; scroll(); await FX.sleep(70); } d.innerHTML = `<span class="g">✔</span> ${label}`; return d; };
    const scr = (el, dur = 600) => el && FX.scramble(el, this._tskip ? 1 : L() ? 200 : dur);
    const count = async (el, to, dur = 700) => { if (this._tskip || L() || !isFinite(to)) { el.textContent = to; return; } const t0 = performance.now(), dec = String(to).includes('.') ? String(to).split('.')[1].length : 0;
      await new Promise((r) => { const f = () => { const p = Math.min(1, (performance.now() - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = (to * e).toFixed(Math.min(dec, 6)); if (p < 1 && !this._tskip) requestAnimationFrame(f); else { el.textContent = to; r(); } }; f(); }); };
    const fx = (cls) => { if (L() && cls === 'shake') return; term.classList.remove(cls); void term.offsetWidth; term.classList.add(cls); setTimeout(() => term.classList.remove(cls), 700); };
    const CMDS = {
      help: async () => { await type('<span class="c">╔═ NXSH COMMANDS ═══════════════════════╗</span>', '', 6);
        await cascade(Object.entries({ help: 'tampilkan bantuan', whoami: 'info akun', tools: 'daftar tools [kategori]', open: 'open &lt;id&gt; — buka tool', run: 'run &lt;id&gt; &lt;teks&gt; — jalankan cepat tool dengan input utama', go: 'go &lt;menu&gt; — pindah halaman', date: 'waktu sekarang', echo: 'cetak teks', calc: 'calc &lt;ekspresi&gt;', ip: 'IP publik', hack: 'hack [target] — animasi hacking layar penuh', low: 'low on|off — mode hemat performa', matrix: 'toggle matrix rain', neofetch: 'info sistem', history: 'riwayat perintah', users: 'daftar user (staff)', chat: 'chat [pesan] — kirim / buka live chat', games: 'daftar mini game', play: 'play &lt;id&gt; — mainkan game', sudo: 'minta akses root', weather: 'weather [kota] — cuaca real-time', dns: 'dns &lt;domain&gt; [A|MX|TXT|NS]', ping: 'ping &lt;host&gt; [n] — latensi HTTP', hash: 'hash &lt;teks&gt; — SHA-1/256/512', pass: 'pass [panjang] — password kuat', b64: 'b64 enc|dec &lt;teks&gt;', uuid: 'uuid [n]', dice: 'dice [sisi] [n]', coin: 'lempar koin', timer: 'timer &lt;detik&gt;', color: 'color [#hex] — palet warna', uptime: 'statistik sesi', clear: 'bersihkan layar', logout: 'keluar' }).map(([k, v]) => `<span class="c">║</span> <span class="c">${k.padEnd(10)}</span> <span class="m">${v}</span>`), '', 30);
        out('<span class="c">╚═══════════════════════════════════════╝</span> <span class="m">ESC = percepat animasi</span>'); },
      whoami: async () => { await spin('memindai identitas biometrik...', 650); const d = out(`<div class="idcard"><span class="m">ID      </span> <b class="g sc">${esc(this.user.username)}</b>\n<span class="m">NAMA    </span> ${esc(this.user.name)}\n<span class="m">ROLE    </span> <span class="p sc">${this.user.role.toUpperCase()}</span>\n<span class="m">USES    </span> <span class="cnt">0</span>\n<span class="m">SEJAK   </span> ${new Date(this.user.created).toLocaleDateString('id-ID')}</div>`);
        d.querySelectorAll('.sc').forEach((e) => scr(e, 700)); await count(d.querySelector('.cnt'), this.user.uses || 0); fx('flashG'); },
      tools: async (a) => { await bar('memuat indeks tools', 550); const list = TOOLS.filter((t) => !a[0] || t.cat === a[0]); if (!list.length) { fx('shake'); return out('kategori tidak ada: ' + esc(a[0]), 'r err'); }
        await cascade(list.map((t) => `<span class="c">${t.id.padEnd(10)}</span> ${esc(t.name)} <span class="m">[${t.cat}]</span>`), '', 14);
        await type(`<span class="g">${list.length} tools</span> <span class="m">· kategori: ${Object.keys(CATS).join(', ')}</span>`, '', 8); },
      open: async (a) => { const t = TOOLS.find((x) => x.id === a[0]); if (!t) { fx('shake'); return out('tool tidak ditemukan: ' + esc(a[0] || ''), 'r err'); } await bar(`loading module ${esc(t.id)}`, 600); await type('membuka ' + esc(t.name) + '...', 'g', 12); await wait(150); this.openTool(t.id); },
      run: async (a) => { const t = TOOLS.find((x) => x.id === a[0]); if (!t) { fx('shake'); return out('tool tidak ditemukan', 'r err'); } const v = Object.fromEntries(t.inputs.map((f) => [f.id, f.def])); const main = t.inputs.find((f) => f.type === 'textarea' || f.type === 'text'); if (main && a.length > 1) v[main.id] = a.slice(1).join(' ');
        await spin(`executing ${esc(t.id)}...`, 500);
        try { const r = await t.run(v, {}); await type(r && r.html ? esc(new DOMParser().parseFromString(r.html, 'text/html').body.innerText) : esc(r), 'g', 8); this.track(t); fx('flashG'); } catch (e) { fx('shake'); fx('flashR'); out('✖ ' + esc(e.message), 'r err'); } },
      go: async (a) => { const v = ['dashboard', 'tools', 'favorites', 'notes', 'profile', 'owner'].find((x) => x.startsWith(a[0] || '~')); if (!v) { fx('shake'); return out('menu: dashboard, tools, favorites, notes, profile, owner', 'r err'); } await bar(`routing → /${v}`, 450); await wait(120); this.go(v); },
      date: async () => { const d = out(`<span class="c">⏱</span> <span class="g dt">${new Date().toString()}</span>`); scr(d.querySelector('.dt'), 650); await wait(650); },
      echo: async (a) => type(esc(a.join(' ')) || ' ', '', 22),
      calc: async (a) => { const ex = a.join(' '); if (!ex) return out('pakai: calc 2*(3+4)', 'r err'); await spin('menghitung ' + esc(ex), 400); let r; try { const t = TOOLS.find((x) => x.id === 'calc'); r = t ? await t.run({ ...Object.fromEntries(t.inputs.map((f) => [f.id, f.def])), [t.inputs[0].id]: ex }, {}) : Function('"use strict";return (' + ex.replace(/[^-()\d/*+.%\s^]/g, '') + ')')(); } catch (e) { fx('shake'); return out('✖ ekspresi tidak valid', 'r err'); }
        const txt = (r && r.html ? new DOMParser().parseFromString(r.html, 'text/html').body.innerText : String(r)).replace(/^\s*=\s*/, ''); const n = Number(txt); const d = out(`<span class="m">${esc(ex)} =</span> <b class="g cnt">${esc(txt)}</b>`); if (isFinite(n) && txt.trim() !== '') await count(d.querySelector('.cnt'), n); else scr(d.querySelector('.cnt')); fx('flashG'); },
      ip: async () => { const p = fetch('https://api.ipify.org?format=json').then((r) => r.json()).catch(() => null); out('<span class="c">traceroute</span> → api.ipify.org', 'm');
        for (let i = 1; i <= 4; i++) { await wait(170); out(`<span class="m"> ${i}  ${10 + FX.rand(200)}.${FX.rand(255)}.${FX.rand(255)}.${FX.rand(255)}</span>  <span class="c">${(4 + Math.random() * 30 * i).toFixed(1)} ms</span>`); }
        const d = await p; if (!d) { fx('shake'); return out('✖ gagal mengambil IP', 'r err'); } const el = out(`<span class="c">◉</span> IP publik: <b class="g ipv">${esc(d.ip)}</b>`); scr(el.querySelector('.ipv'), 700); fx('flashG'); },
      hack: async (a) => { const tg = a[0] || 'mainframe.gov'; out(`[*] meluncurkan operasi ke ${esc(tg)}...`, 'c'); fx('glitchT');
        for (const n of ['3', '2', '1']) { out(`<span class="cd">${n}</span>`); this.beep(600 + +n * 120, .04); await wait(320); }
        const r = await FX.hack(tg, this.low); ti.focus(); const d = out(r.skipped ? '[!] operasi dibatalkan' : `[+] ACCESS GRANTED → root@<span class="sc">${r.ip}</span>\n<span class="m">// simulasi visual saja, tidak ada sistem nyata yang disentuh</span>`, r.skipped ? 'r err' : 'g'); scr(d.querySelector('.sc')); fx(r.skipped ? 'flashR' : 'flashG'); DB.log(this.user.username, 'HACK_SIM', tg); },
      low: async (a) => { const on = a[0] ? a[0] === 'on' : !this.low; await bar(on ? 'menurunkan daya render ▼' : 'mengaktifkan efek penuh ▲', 600); this.setLow(on); out(`low mode <b class="${on ? 'y' : 'g'}">${on ? 'ON' : 'OFF'}</b>`); },
      matrix: async () => { const d = out('', 'mx'); const cs = 'アイウエオカキクケコ01ABCDEF<>/\\'; const rows = L() ? 3 : 6, t0 = performance.now(), dur = L() ? 300 : 900;
        while (!this._tskip && performance.now() - t0 < dur) { d.textContent = Array.from({ length: rows }, () => Array.from({ length: 46 }, () => (Math.random() > .3 ? cs[FX.rand(cs.length)] : ' ')).join('')).join('\n'); scroll(); await FX.sleep(55); }
        d.remove(); $('#tMatrix').click(); out('matrix ' + (this.matrix ? 'ON' : 'OFF'), 'g'); },
      neofetch: async () => { await spin('mengumpulkan info sistem...', 450); const logo = ['   ◆◆◆      ', '  ◆◆ ◆◆     ', ' ◆◆   ◆◆    ', '  ◆◆ ◆◆     ', '   ◆◆◆      ', '            '];
        const info = [`<span class="g">${esc(this.user.username)}@nexcyber</span>`, 'OS: NexOS 6.6 (liquid)', 'Shell: nxsh 2.0', `Tools: ${TOOLS.length}`, `Users: ${DB.users().length}`, `CPU: ${navigator.hardwareConcurrency || '?'} core · ${screen.width}×${screen.height}`];
        for (let i = 0; i < logo.length; i++) { await typeEl(out(`<span class="c">${logo[i]}</span>${info[i]}`), 6); await wait(40); }
        const pal = out('            <span class="pal">' + ['#ff2bd6', '#00f0ff', '#39ff88', '#febc2e', '#7b61ff', '#ff5f57', '#e6f1ff'].map((c) => `<span style="background:${c}"></span>`).join('') + '</span>');
        if (!L()) pal.querySelectorAll('.pal span').forEach((s, i) => s.animate([{ transform: 'scaleX(0)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, delay: i * 60, fill: 'backwards' })); },
      history: async () => { if (!hist.length) return out('(kosong)', 'm'); await cascade(hist.slice(-60).map((h, i, arr) => `<span class="m">${String(hist.length - arr.length + i + 1).padStart(3)}</span>  ${esc(h)}`), '', 12); },
      users: async () => { if (!this.isStaff()) { fx('shake'); fx('flashR'); return out('permission denied', 'r err'); } await spin('query database operator...', 550); out(`<span class="c">${'USERNAME'.padEnd(14)} ${'ROLE'.padEnd(6)} STATUS</span>`);
        await cascade(DB.users().map((u) => `${esc(u.username).padEnd(14)} <span class="p">${u.role.padEnd(6)}</span> <span class="${u.status === 'active' ? 'g' : 'r'}">${u.status}</span>`), '', 45); },
      clear: async () => { const ls = [...tb.children]; if (!this._tskip && !L()) { ls.slice(-40).forEach((el, i, arr) => el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(30px)', filter: 'blur(3px)' }], { duration: 260, delay: (arr.length - i) * 10, fill: 'forwards' })); await FX.sleep(260 + Math.min(40, ls.length) * 10); }
        else if (!this._tskip) { tb.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150 }); await FX.sleep(150); } tb.innerHTML = ''; type('<span class="m">// layar dibersihkan</span>', '', 10); },
      logout: async () => { out('menutup sesi terenkripsi...', 'm'); for (const n of ['3', '2', '1']) { out(`<span class="cd r">${n}</span>`); await wait(300); } fx('flashR'); await wait(200); this.logout(); },
      chat: async (a) => { if (!a.length) { await bar('membuka kanal global', 400); return this.go('chat'); } await spin('mengirim ke kanal global...', 350); try { await this.chatSend(a.join(' ')); out('✔ terkirim ke Live Chat', 'g'); fx('flashG'); } catch (e) { fx('shake'); out('✖ ' + esc(e.message), 'r err'); } },
      games: async () => { await bar('memuat arcade', 400); await cascade(Object.entries(GAMES).map(([k, g]) => `<span class="c">${k.padEnd(10)}</span> ${esc(g.name)} <span class="m">— ${esc(g.desc)}</span>`), '', 40); out('<span class="m">main: play &lt;id&gt;</span>'); },
      play: async (a) => { const g = GAMES[a[0]]; if (!g) { fx('shake'); return out('game tidak ada. ketik: games', 'r err'); } await bar(`booting ${esc(g.name)}`, 500); this.go('games'); this.playGame(a[0]); },
      sudo: async () => { await bar('verifikasi kredensial root', 750);
        if (this.isOwner()) { fx('flashG'); const d = out('<b class="g sc">ROOT ACCESS GRANTED</b> — kamu sudah root.'); scr(d.querySelector('.sc')); }
        else { fx('shake'); fx('flashR'); this.beep(160, .25); out(`<b class="r glitch" data-text="ACCESS DENIED">ACCESS DENIED</b>\n${esc(this.user.username)} tidak ada di sudoers. Insiden ini akan dilaporkan.`, 'r err'); } },
      weather: async (a) => { const q = a.join(' ') || 'Jakarta'; await spin('memindai radar cuaca ' + esc(q) + '...', 450);
        try { const g = await (await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=id&name=' + encodeURIComponent(q))).json(); const p = g.results && g.results[0]; if (!p) { fx('shake'); return out('✖ kota tidak ditemukan: ' + esc(q), 'r err'); }
          const w = (await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.latitude}&longitude=${p.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code&timezone=auto`)).json()).current;
          const W = { 0: 'cerah', 1: 'cerah berawan', 2: 'berawan', 3: 'mendung', 45: 'berkabut', 48: 'berkabut', 51: 'gerimis', 53: 'gerimis', 55: 'gerimis lebat', 61: 'hujan ringan', 63: 'hujan', 65: 'hujan lebat', 80: 'hujan lokal', 81: 'hujan lokal', 82: 'hujan deras', 95: 'badai petir', 96: 'badai petir', 99: 'badai petir' };
          out(`<span class="c">◎</span> <b class="g">${esc(p.name)}</b><span class="m">, ${esc(p.admin1 || '')} ${esc(p.country || '')}</span>`);
          const d = out(`<span class="m">SUHU     </span> <b class="g cnt">0</b> °C <span class="m">(terasa ${w.apparent_temperature}°C)</span>\n<span class="m">KONDISI  </span> <span class="c sc">${W[w.weather_code] || 'kode ' + w.weather_code}</span>\n<span class="m">LEMBAP   </span> ${w.relative_humidity_2m}%\n<span class="m">ANGIN    </span> ${w.wind_speed_10m} km/j`);
          scr(d.querySelector('.sc')); await count(d.querySelector('.cnt'), w.temperature_2m); fx('flashG'); } catch (e) { fx('shake'); out('✖ gagal ambil data cuaca', 'r err'); } },
      dns: async (a) => { const n = (a[0] || '').replace(/^https?:\/\//, '').split('/')[0]; if (!n) return out('pakai: dns google.com [A|AAAA|MX|TXT|NS]', 'r err'); const ty = (a[1] || 'A').toUpperCase(); await spin(`resolve ${esc(n)} ${ty} via 1.1.1.1...`, 400);
        try { const r = await (await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(n)}&type=${ty}`, { headers: { accept: 'application/dns-json' } })).json(); const ans = r.Answer || []; if (!ans.length) { fx('shake'); return out('✖ tidak ada record ' + ty, 'r err'); }
          await cascade(ans.map((x) => `<span class="c">${esc(x.name).padEnd(22)}</span> <span class="m">TTL ${String(x.TTL).padEnd(6)}</span> <span class="g">${esc(x.data)}</span>`), '', 50); fx('flashG'); } catch (e) { fx('shake'); out('✖ query DNS gagal', 'r err'); } },
      ping: async (a) => { let u = a[0] || 'google.com'; if (!/^https?:/.test(u)) u = 'https://' + u; const n = Math.min(8, +a[1] || 4); out(`PING ${esc(u)}`, 'c'); const ts = [];
        for (let i = 1; i <= n; i++) { const t0 = performance.now(); let ok = true; try { await fetch(u + (u.includes('?') ? '&' : '?') + '_=' + Date.now() + i, { mode: 'no-cors', cache: 'no-store' }); } catch { ok = false; } const ms = performance.now() - t0; if (ok) ts.push(ms);
          out(ok ? `<span class="m">seq=${i}</span> <span class="${ms < 150 ? 'g' : ms < 400 ? 'y' : 'r'}">${ms.toFixed(1)} ms</span> <span class="c">${'▮'.repeat(Math.min(30, Math.ceil(ms / 25)))}</span>` : `<span class="r">seq=${i} timeout / diblokir</span>`); await wait(200); }
        if (!ts.length) { fx('shake'); return out('✖ host tidak merespon', 'r err'); } out(`<span class="m">${ts.length}/${n} ok · min</span> ${Math.min(...ts).toFixed(1)} <span class="m">avg</span> <b class="g">${(ts.reduce((x, y) => x + y, 0) / ts.length).toFixed(1)}</b> <span class="m">max</span> ${Math.max(...ts).toFixed(1)} ms`); fx('flashG'); },
      hash: async (a) => { const s = a.join(' '); if (!s) return out('pakai: hash &lt;teks&gt;', 'r err'); await bar('menghitung digest', 450); const enc = new TextEncoder().encode(s);
        for (const al of ['SHA-1', 'SHA-256', 'SHA-512']) { const h = [...new Uint8Array(await crypto.subtle.digest(al, enc))].map((b) => b.toString(16).padStart(2, '0')).join(''); const d = out(`<span class="c">${al.padEnd(8)}</span> <span class="g sc" style="word-break:break-all">${h}</span>`); scr(d.querySelector('.sc'), 500); await wait(180); } fx('flashG'); },
      pass: async (a) => { const len = Math.max(8, Math.min(64, +a[0] || 20)), cs = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*-_=+?'; const r = crypto.getRandomValues(new Uint32Array(len)); const pw = [...r].map((x) => cs[x % cs.length]).join('');
        await spin('mengumpulkan entropi kriptografis...', 400); let cp = true; try { await navigator.clipboard.writeText(pw); } catch { cp = false; } const d = out(`<span class="c">⚿</span> <b class="g sc">${esc(pw)}</b>\n<span class="m">${len} karakter · ~${Math.round(len * Math.log2(cs.length))} bit entropi${cp ? ' · disalin ke clipboard' : ''}</span>`); scr(d.querySelector('.sc'), 700); fx('flashG'); },
      b64: async (a) => { const m = a[0], s = a.slice(1).join(' '); if (!['enc', 'dec'].includes(m) || !s) return out('pakai: b64 enc|dec &lt;teks&gt;', 'r err'); await spin(m === 'enc' ? 'encoding...' : 'decoding...', 300);
        try { const r = m === 'enc' ? btoa(String.fromCharCode(...new TextEncoder().encode(s))) : new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0))); const d = out(`<b class="g sc" style="word-break:break-all">${esc(r)}</b>`); scr(d.querySelector('.sc'), 500); fx('flashG'); } catch { fx('shake'); out('✖ input base64 tidak valid', 'r err'); } },
      uuid: async (a) => { const n = Math.max(1, Math.min(10, +a[0] || 1)); await spin('menghasilkan UUID v4...', 300); for (let i = 0; i < n; i++) { const d = out(`<span class="m">${String(i + 1).padStart(2)}</span> <b class="g sc">${crypto.randomUUID()}</b>`); scr(d.querySelector('.sc'), 450); await wait(80); } fx('flashG'); },
      dice: async (a) => { const sides = Math.max(2, Math.min(1000, +a[0] || 6)), rolls = Math.max(1, Math.min(10, +a[1] || 1)); const res = [...crypto.getRandomValues(new Uint32Array(rolls))].map((x) => (x % sides) + 1); const d = out(`<span class="c">◈ d${sides}</span> → <b class="g cnt">0</b>${rolls > 1 ? ` <span class="m">[${res.join(', ')}] total ${res.reduce((x, y) => x + y, 0)}</span>` : ''}`); await count(d.querySelector('.cnt'), res[0], 500); fx('flashG'); },
      coin: async () => { const h = crypto.getRandomValues(new Uint8Array(1))[0] & 1; const d = out('<b class="c sc">.....</b>'); if (!L()) { for (let i = 0; i < 8 && !this._tskip; i++) { d.querySelector('.sc').textContent = i % 2 ? 'GAMBAR' : 'ANGKA'; await FX.sleep(70 + i * 15); } } d.querySelector('.sc').textContent = h ? 'ANGKA' : 'GAMBAR'; d.querySelector('.sc').className = 'g sc'; fx('flashG'); },
      timer: async (a) => { const s = Math.max(1, Math.min(600, +a[0] || 10)); const d = out(''); const t0 = performance.now(); this._tskip = false;
        while (true) { const left = Math.max(0, s - (performance.now() - t0) / 1000); const p = 1 - left / s, W = 24, n = Math.round(p * W); d.innerHTML = `<span class="c">◷</span> <b class="${left < 4 ? 'r' : 'g'}">${left.toFixed(1).padStart(5)}s</b> <span class="c">[${'█'.repeat(n)}<span class="dim">${'░'.repeat(W - n)}</span>]</span> <span class="m">ESC = batal</span>`; scroll(); if (left <= 0 || this._tskip) break; await FX.sleep(100); }
        if (this._tskip) { this._tskip = false; return out('timer dibatalkan', 'y'); } this.beep(880, .15); setTimeout(() => this.beep(1100, .2), 200); fx('flashG'); out('<b class="g">WAKTU HABIS</b>'); },
      color: async (a) => { const base = /^#?[0-9a-f]{6}$/i.test(a[0] || '') ? parseInt(a[0].replace('#', ''), 16) : crypto.getRandomValues(new Uint32Array(1))[0] & 0xffffff; const r = base >> 16, g = (base >> 8) & 255, b = base & 255; const mx = Math.max(r, g, b) / 255, mn = Math.min(r, g, b) / 255; let h = 0, l = (mx + mn) / 2, sa = mx === mn ? 0 : l > .5 ? (mx - mn) / (2 - mx - mn) : (mx - mn) / (mx + mn);
        if (mx !== mn) { const R = r / 255, G = g / 255, B = b / 255, dd = mx - mn; h = mx === R ? (G - B) / dd + (G < B ? 6 : 0) : mx === G ? (B - R) / dd + 2 : (R - G) / dd + 4; h *= 60; }
        const hsl = (hh) => `hsl(${Math.round((hh + 360) % 360)},${Math.round(sa * 100)}%,${Math.round(l * 100)}%)`; const hex = '#' + base.toString(16).padStart(6, '0');
        out(`<span class="pal"><span style="background:${hex};width:46px"></span></span> <b class="g">${hex}</b> <span class="m">rgb(${r},${g},${b}) · ${hsl(h)}</span>`);
        const d = out('<span class="m">harmoni  </span><span class="pal">' + [0, 30, 150, 180, 210, 330].map((o) => `<span style="background:${hsl(h + o)}"></span>`).join('') + '</span>'); if (!L()) d.querySelectorAll('.pal span').forEach((sp, i) => sp.animate([{ transform: 'scaleY(0)' }, { transform: 'none' }], { duration: 300, delay: i * 60, fill: 'backwards' })); },
      uptime: async () => { const up = (performance.now() / 1000) | 0; const d = out(`<span class="m">SESI     </span> <b class="g">${Math.floor(up / 3600)}j ${Math.floor(up / 60) % 60}m ${up % 60}d</b>\n<span class="m">PERINTAH </span> <b class="g cnt">0</b>\n<span class="m">MEMORI   </span> ${performance.memory ? (performance.memory.usedJSHeapSize / 1048576).toFixed(1) + ' MB' : 'n/a'}\n<span class="m">KONEKSI  </span> ${navigator.connection ? esc(navigator.connection.effectiveType) + ' · ' + navigator.connection.downlink + ' Mbps' : (navigator.onLine ? 'online' : 'offline')}`); await count(d.querySelector('.cnt'), hist.length); },
    };
    const restored = this._tbuf && this.user && this._tbufU === this.user.id; if (!restored && !this._tBooted) { this._tBooted = true; FX.term('boot', 'nxsh --login ' + this.user.username, this.low); } this._tbufU = this.user.id;
    if (restored) { tb.innerHTML = this._tbuf; tb.querySelectorAll('.l').forEach((l) => l.classList.remove('in', 'typing', 'cmd', 'err')); scroll(); }
    else { const banner = out(`<span class="c"> _  _ _____  _____   _____  ___ ___ \n| \\| | __\\ \\/ / __| \\ / / _ )| __| _ \\\n| .\` | _| >  < (__ \\ V /| _ \\| _||   /\n|_|\\_|___/_/\\_\\___| |_| |___/|___|_|_\\</span>`, 'banner');
    if (!L()) banner.animate([{ opacity: 0, filter: 'blur(6px)', transform: 'scale(1.04)' }, { opacity: 1, filter: 'none', transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.2,.8,.3,1)' });
    type(`<span class="c">NEXCYBER shell v2.0</span> — login sebagai <span class="g">${esc(this.user.username)}</span>\n<span class="m">ketik 'help' untuk mulai</span>`, '', 12); }
    ti.focus(); tb.onclick = () => ti.focus();
    ti.onkeydown = async (e) => {
      if (e.key === 'Escape' || (e.ctrlKey && e.key === 'c')) { if (this._tbusy) { this._tskip = true; e.preventDefault(); } return; }
      if (this._tbusy) { if (e.key === 'Enter') e.preventDefault(); return; }
      if (e.key === 'ArrowUp') { hi = Math.max(0, hi - 1); ti.value = hist[hi] || ''; e.preventDefault(); }
      else if (e.key === 'ArrowDown') { hi = Math.min(hist.length, hi + 1); ti.value = hist[hi] || ''; }
      else if (e.key === 'Tab') { e.preventDefault(); const p = ti.value.split(' '); const pool = p.length > 1 ? TOOLS.map((t) => t.id) : Object.keys(CMDS); const m = pool.filter((c) => c.startsWith(p[p.length - 1])); if (m.length === 1) { p[p.length - 1] = m[0]; ti.value = p.join(' ') + ' '; term.classList.remove('tabok'); void term.offsetWidth; term.classList.add('tabok'); } else if (m.length) cascade([m.join('  ')], 'm'); }
      else if (e.key === 'Enter') { const line = ti.value.trim(); ti.value = ''; out(`<span class="p">${esc(this.user.username)}@nx</span> <span class="c">~$</span> ${esc(line)}`, 'cmd'); if (!line) return; hist.push(line); Store.set('termhist_' + this.user.id, hist.slice(-100)); hi = hist.length; this.beep(440, .02);
        const [c, ...a] = line.split(/\s+/); const fn = CMDS[c.toLowerCase()]; this._tbusy = true; this._tskip = false; term.classList.add('busy');
        try { const k = fn ? c.toLowerCase() : '?', fk = (k === 'users' && !this.isStaff()) || (k === 'sudo' && !this.isOwner()) ? 'deny' : k;
          await FX.term(fk, line, this.low, () => false); rebind(); if (document.body.contains(ti)) ti.focus();
          if (fn) await fn(a); else { fx('shake'); this.beep(180, .08); const d = out(`nxsh: perintah tidak ditemukan: <span class="sc">${esc(c)}</span>`, 'r err'); scr(d.querySelector('.sc'), 400); } }
        catch (err) { out('✖ ' + esc(err.message), 'r err'); }
        finally { this._tbusy = false; this._tskip = false; rebind(); term.classList.remove('busy'); save(); if (document.body.contains(ti)) ti.focus(); } }
    };
  },

  /* ===== NOTES & TASKS ===== */
  vNotes() {
    const u = this.user;
    $('#view').innerHTML = `<div class="page-h"><div><div class="eyebrow">// workspace pribadi</div><h2>Notes & Tasks</h2><p>Catatan dan to-do tersimpan di akunmu.</p></div><button class="btn" id="nn"><i data-lucide="plus"></i>Catatan baru</button></div>
      <div class="grid" style="grid-template-columns:1fr 360px;align-items:start" id="nwrap">
        <div class="note-list" id="nl"></div>
        <div class="glass card"><h3><i data-lucide="list-checks"></i>Tasks <span class="kbd" style="margin-left:auto">${u.tasks.filter((t) => t.done).length}/${u.tasks.length}</span></h3>
          <form id="tf" style="display:flex;gap:8px;margin-bottom:12px"><input class="inp" id="tin" placeholder="Tambah tugas..." maxlength="120"><button class="btn icon" aria-label="Tambah"><i data-lucide="plus"></i></button></form>
          <div id="tl"></div></div>
      </div>`;
    if (innerWidth < 860) $('#nwrap').style.gridTemplateColumns = '1fr';
    const nl = $('#nl');
    nl.innerHTML = u.notes.length ? u.notes.map((n) => `<div class="note glass"><h4>${esc(n.title)}</h4><p>${esc(n.body)}</p><div class="ft"><span>${fmtT(n.t)}</span><span><button class="icon-btn" data-ne="${n.id}" aria-label="Edit" style="width:30px;height:30px"><i data-lucide="pencil"></i></button><button class="icon-btn" data-nd="${n.id}" aria-label="Hapus" style="width:30px;height:30px"><i data-lucide="trash-2"></i></button></span></div></div>`).join('')
      : `<div class="empty glass" style="grid-column:1/-1;border-radius:var(--r)"><i data-lucide="notebook"></i><div>Belum ada catatan.</div></div>`;
    $('#tl').innerHTML = u.tasks.length ? u.tasks.map((t) => `<div class="task ${t.done ? 'done' : ''}"><button class="cb" data-tt="${t.id}" aria-label="Selesai">${t.done ? '<i data-lucide="check"></i>' : ''}</button><span>${esc(t.text)}</span><button class="icon-btn" data-td="${t.id}" style="width:28px;height:28px" aria-label="Hapus"><i data-lucide="x"></i></button></div>`).join('') : '<p style="color:var(--muted);font-size:13px">Tidak ada tugas.</p>';
    icons();
    const editNote = (n) => { const ov = this.modal(`<div class="modal-h"><h3>${n ? 'Edit' : 'Catatan baru'}</h3><button class="icon-btn x" data-close><i data-lucide="x"></i></button></div><div class="field"><label>Judul</label><input class="inp" id="nt" maxlength="80" value="${esc(n?.title || '')}"></div><div class="field"><label>Isi</label><textarea class="inp" id="nb" style="min-height:180px">${esc(n?.body || '')}</textarea></div><button class="btn" id="ns"><i data-lucide="save"></i>Simpan</button>`, 'sm');
      $('#nt', ov).focus(); $('#ns', ov).onclick = () => { const title = $('#nt', ov).value.trim() || 'Tanpa judul', body = $('#nb', ov).value; DB.updateUser(u.id, (x) => { if (n) Object.assign(x.notes.find((y) => y.id === n.id), { title, body, t: Date.now() }); else x.notes.unshift({ id: uid(), title, body, t: Date.now() }); }); this.close(ov); this.toast('Catatan disimpan', 'ok'); this.go('notes', true); }; };
    $('#nn').onclick = () => editNote();
    $$('[data-ne]').forEach((b) => (b.onclick = () => editNote(u.notes.find((n) => n.id === b.dataset.ne))));
    $$('[data-nd]').forEach((b) => (b.onclick = async () => { if (await this.confirm('Hapus catatan?', 'Catatan akan dihapus permanen.')) { DB.updateUser(u.id, (x) => (x.notes = x.notes.filter((n) => n.id !== b.dataset.nd))); this.go('notes', true); } }));
    $('#tf').onsubmit = (e) => { e.preventDefault(); const v = $('#tin').value.trim(); if (!v) return; DB.updateUser(u.id, (x) => x.tasks.push({ id: uid(), text: v, done: false })); this.go('notes', true); setTimeout(() => $('#tin')?.focus(), 50); };
    $$('[data-tt]').forEach((b) => (b.onclick = () => { DB.updateUser(u.id, (x) => { const t = x.tasks.find((y) => y.id === b.dataset.tt); t.done = !t.done; }); this.beep(900, .03); this.go('notes', true); }));
    $$('[data-td]').forEach((b) => (b.onclick = () => { DB.updateUser(u.id, (x) => (x.tasks = x.tasks.filter((y) => y.id !== b.dataset.td))); this.go('notes', true); }));
  },

  /* ===== PROFILE ===== */
  vProfile() {
    const u = this.user;
    $('#view').innerHTML = `<div class="page-h"><div><div class="eyebrow">// identitas operator</div><h2>Profil</h2><p>Atur identitas dan keamanan akunmu.</p></div></div>
      <div class="grid g2">
        <div class="glass card"><div style="display:flex;gap:16px;align-items:center;margin-bottom:20px"><div class="avatar" style="width:64px;height:64px;font-size:26px;border-radius:18px;background:${u.color}">${esc(u.name[0].toUpperCase())}</div><div><div style="font-size:20px;font-weight:700">${esc(u.name)}</div><div class="mono" style="color:var(--muted);font-size:13px">@${esc(u.username)} · <span class="role ${u.role}">${u.role}</span></div></div></div>
          <div class="field"><label>Nama tampilan</label><input class="inp" id="pn" maxlength="32" value="${esc(u.name)}"></div>
          <div class="field"><label>Bio</label><textarea class="inp" id="pb" maxlength="160" style="min-height:70px">${esc(u.bio || '')}</textarea></div>
          <div class="field"><label>Warna avatar</label><div style="display:flex;gap:8px">${COLORS.map((c) => `<button data-col="${c}" aria-label="Warna ${c}" style="width:34px;height:34px;border-radius:10px;background:${c};${c === u.color ? 'outline:2px solid #fff;outline-offset:2px' : ''}"></button>`).join('')}</div></div>
          <button class="btn" id="ps"><i data-lucide="save"></i>Simpan profil</button></div>
        <div class="grid" style="gap:16px;align-content:start">
          <div class="glass card"><h3><i data-lucide="lock"></i>Ganti password</h3><div class="field"><label>Password lama</label><input class="inp" type="password" id="po"></div><div class="field"><label>Password baru</label><input class="inp" type="password" id="pw1"></div><button class="btn mag" id="pc"><i data-lucide="key-round"></i>Perbarui password</button></div>
          <div class="glass card"><h3><i data-lucide="activity"></i>Statistik</h3>${kv({ 'Total eksekusi': u.uses, 'Favorit': u.favs.length, 'Catatan': u.notes.length, 'Tasks': u.tasks.length, 'Bergabung': new Date(u.created).toLocaleDateString('id-ID'), 'Login terakhir': u.last ? fmtT(u.last) : '-' })}</div>
          <div class="glass card"><h3><i data-lucide="battery-low"></i>Performa</h3><label class="check"><input type="checkbox" id="plow" ${this.low ? 'checked' : ''}><span class="bx"></span>Low Mode — matikan blur, matrix & animasi berat</label><p style="color:var(--muted);font-size:12.5px;margin-top:8px">Cocok untuk HP / PC spek rendah. Tampilan tetap sama, hanya lebih ringan.</p></div>
          <div class="glass card"><h3><i data-lucide="database"></i>Data</h3><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost sm" id="pex"><i data-lucide="download"></i>Ekspor data saya</button>${u.role !== 'owner' ? '<button class="btn danger sm" id="pdel"><i data-lucide="trash-2"></i>Hapus akun</button>' : ''}</div></div>
        </div></div>`;
    $('#plow').onchange = (e) => this.setLow(e.target.checked);
    let col = u.color;
    $$('[data-col]').forEach((b) => (b.onclick = () => { col = b.dataset.col; $$('[data-col]').forEach((x) => (x.style.outline = x === b ? '2px solid #fff' : 'none')); }));
    $('#ps').onclick = () => { const n = $('#pn').value.trim(); if (!n) return this.toast('Nama wajib diisi', 'bad'); DB.updateUser(u.id, (x) => { x.name = n; x.bio = $('#pb').value; x.color = col; }); DB.log(u.username, 'PROFILE', 'Profil diperbarui'); this.toast('Profil disimpan', 'ok'); this.renderShellKeep(); };
    $('#pc').onclick = async () => { const o = $('#po').value, n = $('#pw1').value; if ((await sha(o)) !== u.pass) return this.toast('Password lama salah', 'bad'); if (n.length < 6) return this.toast('Password baru minimal 6 karakter', 'bad'); const h = await sha(n); DB.updateUser(u.id, (x) => (x.pass = h)); DB.log(u.username, 'PASSWORD', 'Password diganti'); $('#po').value = $('#pw1').value = ''; this.toast('Password diperbarui', 'ok'); };
    $('#pex').onclick = () => { const { pass, ...rest } = this.user; this.download('nexcyber-' + u.username + '.json', JSON.stringify(rest, null, 2)); };
    $('#pdel') && ($('#pdel').onclick = async () => { if (await this.confirm('Hapus akun?', 'Semua data kamu akan hilang permanen.', true)) { DB.saveUsers(DB.users().filter((x) => x.id !== u.id)); DB.log(u.username, 'DELETE_SELF'); Store.del('session'); this.user = null; this.render(); } });
  },

  /* ===== OWNER PANEL ===== */
  otab: 'overview',
  vOwner() {
    const own = this.isOwner();
    const tabs = [['overview', 'gauge', 'Overview'], ['users', 'users', 'Users'], ['logs', 'scroll-text', 'Activity Log']].concat(own ? [['tools', 'toggle-right', 'Kontrol Tools'], ['broadcast', 'megaphone', 'Broadcast'], ['system', 'settings', 'Sistem']] : []);
    if (!tabs.some((t) => t[0] === this.otab)) this.otab = 'overview';
    $('#view').innerHTML = `<div class="page-h"><div><div class="eyebrow" style="color:var(--mag)">// ${own ? 'root access' : 'staff access'}</div><h2><span class="glitch" data-text="${own ? 'Owner Panel' : 'Admin Panel'}">${own ? 'Owner Panel' : 'Admin Panel'}</span></h2><p>Kendali penuh atas user, tools, dan sistem.</p></div></div>
      <div class="otabs">${tabs.map(([k, ic, l]) => `<button class="chip ${this.otab === k ? 'on' : ''}" data-ot="${k}"><i data-lucide="${ic}" style="width:14px;height:14px;vertical-align:-2px;margin-right:4px"></i>${l}</button>`).join('')}</div><div id="ob"></div>`;
    $$('[data-ot]').forEach((b) => (b.onclick = () => { this.otab = b.dataset.ot; this.beep(600, .02); this.go('owner', true); }));
    this['o_' + this.otab](); icons();
  },
  o_overview() {
    const us = DB.users(), logs = DB.logs(), ts = DB.toolStats(), st = DB.settings();
    const total = Object.values(ts).reduce((a, b) => a + b, 0); const top = Object.entries(ts).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const day = Date.now() - 864e5;
    $('#ob').innerHTML = `<div class="grid g4" style="margin-bottom:16px">
      ${[['c1', 'users', 'Total user', us.length], ['c3', 'user-check', 'Aktif 24 jam', us.filter((u) => u.last > day).length], ['c2', 'ban', 'Dibanned', us.filter((u) => u.status === 'banned').length], ['c4', 'zap', 'Eksekusi tool', total]].map(([c, ic, l, v]) => `<div class="glass card stat ${c}"><div class="lbl"><i data-lucide="${ic}"></i>${l}</div><div class="val" data-count="${v}">0</div></div>`).join('')}</div>
      <div class="grid g2">
        <div class="glass card"><h3><i data-lucide="trending-up"></i>Tools teratas (global)</h3>${top.length ? `<div class="bar-list">${top.map(([id, n]) => `<div class="b"><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(TOOLS.find((t) => t.id === id)?.name || id)}</span><div class="t"><i style="width:${(n / top[0][1]) * 100}%"></i></div><span class="mono">${n}</span></div>`).join('')}</div>` : '<p style="color:var(--muted)">Belum ada data.</p>'}</div>
        <div class="glass card"><h3><i data-lucide="shield"></i>Status sistem</h3>${kv({ 'Maintenance': st.maintenance ? 'AKTIF' : 'Mati', 'Pendaftaran': st.registration ? 'Dibuka' : 'Ditutup', 'Tools nonaktif': st.disabled.length, 'Limit harian': st.maxUses || 'Tanpa batas', 'Pengumuman': st.announcement ? 'Tayang' : '-', 'Log tercatat': logs.length, 'Login gagal (24j)': logs.filter((l) => l.a === 'LOGIN_FAIL' && l.t > day).length, 'Penyimpanan': Store.persistent ? 'Server (permanen)' : 'memori sesi' })}</div>
      </div>
      <div class="glass card" style="margin-top:16px"><h3><i data-lucide="radio"></i>Aktivitas terbaru</h3>${logs.slice(0, 8).map((l) => `<div class="log"><time>${fmtT(l.t)}</time><span><b>${esc(l.u)}</b> · ${esc(l.a)} <span style="color:var(--muted)">${esc(l.d)}</span></span></div>`).join('')}</div>`;
    this.countUp();
  },
  o_users() {
    const own = this.isOwner(); let q = '';
    $('#ob').innerHTML = `<div class="glass card"><div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px"><input class="inp" id="uq" placeholder="Cari user..." style="max-width:280px"><button class="btn sm" id="uadd"><i data-lucide="user-plus"></i>Tambah user</button></div><div class="tbl-wrap"><table><thead><tr><th>User</th><th>Role</th><th>Status</th><th>Uses</th><th>Login</th><th>Aksi</th></tr></thead><tbody id="ut"></tbody></table></div></div>`;
    const draw = () => {
      const me = this.user;
      $('#ut').innerHTML = DB.users().filter((u) => (u.username + u.name).toLowerCase().includes(q)).map((u) => {
        const can = u.id !== me.id && u.role !== 'owner' && (own || u.role === 'user');
        return `<tr><td><div style="display:flex;gap:10px;align-items:center"><div class="avatar" style="width:30px;height:30px;font-size:13px;border-radius:9px;background:${u.color}">${esc(u.name[0].toUpperCase())}</div><div><div style="font-weight:600">${esc(u.name)}</div><div class="mono" style="font-size:11.5px;color:var(--muted)">@${esc(u.username)}</div></div></div></td>
        <td><span class="role ${u.role}">${u.role}</span></td><td><span class="status ${u.status}">${u.status}</span></td><td class="mono">${u.uses}</td><td class="mono" style="font-size:12px;color:var(--muted)">${ago(u.last)}</td>
        <td>${can ? `<div class="row-acts">
          <button class="btn sm ghost" data-ua="ban" data-id="${u.id}">${u.status === 'banned' ? 'Unban' : 'Ban'}</button>
          ${own ? `<button class="btn sm ghost" data-ua="role" data-id="${u.id}">${u.role === 'admin' ? 'Jadikan user' : 'Jadikan admin'}</button>` : ''}
          <button class="btn sm ghost" data-ua="reset" data-id="${u.id}">Reset PW</button>
          <button class="btn sm ghost" data-ua="view" data-id="${u.id}">Detail</button>
          ${own ? `<button class="btn sm danger" data-ua="del" data-id="${u.id}">Hapus</button>` : ''}</div>` : `<span class="mono" style="font-size:12px;color:var(--faint)">${u.id === me.id ? 'kamu' : 'terlindungi'}</span>`}</td></tr>`;
      }).join('');
      $$('[data-ua]').forEach((b) => (b.onclick = () => act(b.dataset.ua, b.dataset.id)));
    };
    const act = async (a, id) => {
      const u = DB.user(id), me = this.user.username;
      if (a === 'ban') { if (u.status === 'banned') { DB.updateUser(id, (x) => { x.status = 'active'; x.banReason = ''; }); DB.log(me, 'UNBAN', u.username); this.toast(u.username + ' di-unban', 'ok'); } else { const r = await this.prompt('Ban ' + u.username, 'Alasan ban (opsional)'); if (r === null) return; DB.updateUser(id, (x) => { x.status = 'banned'; x.banReason = r; }); DB.log(me, 'BAN', u.username + (r ? ' — ' + r : '')); this.toast(u.username + ' dibanned', 'bad'); } }
      if (a === 'role') { const nr = u.role === 'admin' ? 'user' : 'admin'; DB.updateUser(id, (x) => (x.role = nr)); DB.log(me, 'ROLE', `${u.username} → ${nr}`); this.toast(`${u.username} sekarang ${nr}`, 'ok'); }
      if (a === 'reset') { const p = await this.prompt('Reset password ' + u.username, 'Password baru (min 6)'); if (!p) return; if (p.length < 6) return this.toast('Minimal 6 karakter', 'bad'); const h = await sha(p); DB.updateUser(id, (x) => (x.pass = h)); DB.log(me, 'RESET_PW', u.username); this.toast('Password direset', 'ok'); }
      if (a === 'del') { if (!(await this.confirm('Hapus ' + u.username + '?', 'Akun & semua datanya dihapus permanen.', true))) return; DB.saveUsers(DB.users().filter((x) => x.id !== id)); DB.log(me, 'DELETE_USER', u.username); this.toast('User dihapus', 'bad'); }
      if (a === 'view') { const ov = this.modal(`<div class="modal-h"><div class="avatar" style="background:${u.color}">${esc(u.name[0].toUpperCase())}</div><div><h3>${esc(u.name)}</h3><p>@${esc(u.username)}</p></div><button class="icon-btn x" data-close><i data-lucide="x"></i></button></div>${kv({ 'ID': u.id, 'Role': u.role, 'Status': u.status + (u.banReason ? ' (' + u.banReason + ')' : ''), 'Bio': u.bio || '-', 'Bergabung': new Date(u.created).toLocaleString('id-ID'), 'Login terakhir': u.last ? new Date(u.last).toLocaleString('id-ID') : '-', 'Total eksekusi': u.uses, 'Favorit': u.favs.join(', ') || '-', 'Terakhir dipakai': u.recent.slice(0, 5).join(', ') || '-', 'Catatan': u.notes.length, 'Tasks': u.tasks.length })}`, 'sm'); return; }
      draw();
    };
    $('#uq').oninput = (e) => { q = e.target.value.toLowerCase(); draw(); };
    $('#uadd').onclick = () => { const ov = this.modal(`<div class="modal-h"><h3>Tambah user</h3><button class="icon-btn x" data-close><i data-lucide="x"></i></button></div><div class="field"><label>Username</label><input class="inp" id="au"></div><div class="field"><label>Nama</label><input class="inp" id="an"></div><div class="field"><label>Password</label><input class="inp" id="ap" value="${Math.random().toString(36).slice(2, 10)}"></div>${own ? `<div class="field"><label>Role</label><select class="inp" id="ar"><option>user</option><option>admin</option></select></div>` : ''}<div class="err" id="ae"></div><button class="btn" id="as"><i data-lucide="user-plus"></i>Buat</button>`, 'sm');
      $('#as', ov).onclick = async () => { const un = $('#au', ov).value.trim().toLowerCase(); if (!/^[a-z0-9_.]{3,24}$/.test(un)) return ($('#ae', ov).textContent = 'Username tidak valid'); if (DB.users().some((x) => x.username === un)) return ($('#ae', ov).textContent = 'Username sudah ada'); const pw = $('#ap', ov).value; if (pw.length < 6) return ($('#ae', ov).textContent = 'Password min 6');
        const us = DB.users(); us.push({ id: uid(), username: un, name: $('#an', ov).value.trim() || un, pass: await sha(pw), role: own ? $('#ar', ov).value : 'user', status: 'active', created: Date.now(), last: null, uses: 0, favs: [], recent: [], notes: [], tasks: [], usage: {}, color: COLORS[Math.floor(Math.random() * 6)], bio: '' }); DB.saveUsers(us); DB.log(this.user.username, 'CREATE_USER', un); this.close(ov); this.toast('User ' + un + ' dibuat', 'ok'); draw(); }; };
    draw();
  },
  o_logs() {
    let f = 'all', q = '';
    const types = ['all', ...new Set(DB.logs().map((l) => l.a))];
    $('#ob').innerHTML = `<div class="glass card"><div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px"><select class="inp" id="lf" style="max-width:200px">${types.map((t) => `<option>${t}</option>`).join('')}</select><input class="inp" id="lq" placeholder="Cari log..." style="max-width:260px"><button class="btn sm ghost" id="lex"><i data-lucide="download"></i>Ekspor</button>${this.isOwner() ? '<button class="btn sm danger" id="lcl"><i data-lucide="trash-2"></i>Bersihkan</button>' : ''}</div><div id="ll" style="max-height:60vh;overflow:auto"></div></div>`;
    const draw = () => { const L = DB.logs().filter((l) => (f === 'all' || l.a === f) && (l.u + l.a + l.d).toLowerCase().includes(q)); $('#ll').innerHTML = L.length ? L.slice(0, 300).map((l) => `<div class="log"><time>${fmtT(l.t)}</time><span><b>${esc(l.u)}</b> · <span style="color:${/FAIL|BAN|DELETE|BLOCK/.test(l.a) ? 'var(--danger)' : 'var(--mag)'}">${esc(l.a)}</span> <span style="color:var(--muted)">${esc(l.d)}</span></span></div>`).join('') : '<div class="empty">Tidak ada log.</div>'; };
    $('#lf').onchange = (e) => { f = e.target.value; draw(); }; $('#lq').oninput = (e) => { q = e.target.value.toLowerCase(); draw(); };
    $('#lex').onclick = () => this.download('nexcyber-logs.json', JSON.stringify(DB.logs(), null, 2));
    $('#lcl') && ($('#lcl').onclick = async () => { if (await this.confirm('Bersihkan semua log?', 'Tindakan ini tidak bisa dibatalkan.', true)) { Store.set('logs', []); DB.log(this.user.username, 'CLEAR_LOGS'); draw(); } });
    draw();
  },
  o_tools() {
    const st = DB.settings();
    $('#ob').innerHTML = `<div class="glass card"><div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:16px"><span style="color:var(--muted);font-size:13.5px">Nonaktifkan tool untuk user biasa. <b class="neon">${TOOLS.length - st.disabled.length}</b>/${TOOLS.length} aktif.</span><span style="margin-left:auto;display:flex;gap:6px"><button class="btn sm ghost" id="ton">Aktifkan semua</button><button class="btn sm danger" id="toff">Matikan semua</button></span></div>
      ${Object.entries(CATS).map(([k, c]) => `<div style="margin-bottom:18px"><div class="nav-label" style="padding-left:0">${c.name}</div><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px">${TOOLS.filter((t) => t.cat === k).map((t) => `<label class="check" style="padding:9px 12px;border-radius:10px;border:1px solid var(--line);background:rgba(0,0,0,.15)"><input type="checkbox" data-tg="${t.id}" ${st.disabled.includes(t.id) ? '' : 'checked'}><span class="bx"></span>${esc(t.name)}</label>`).join('')}</div></div>`).join('')}</div>`;
    const save = (d) => { const s = DB.settings(); s.disabled = d; DB.saveSettings(s); };
    $$('[data-tg]').forEach((c) => (c.onchange = () => { const s = DB.settings(); const d = c.checked ? s.disabled.filter((x) => x !== c.dataset.tg) : [...s.disabled, c.dataset.tg]; save(d); DB.log(this.user.username, 'TOOL_TOGGLE', `${c.dataset.tg} → ${c.checked ? 'on' : 'off'}`); this.beep(c.checked ? 900 : 400, .03); }));
    $('#ton').onclick = () => { save([]); DB.log(this.user.username, 'TOOL_TOGGLE', 'semua ON'); this.go('owner', true); this.toast('Semua tool aktif', 'ok'); };
    $('#toff').onclick = () => { save(TOOLS.map((t) => t.id)); DB.log(this.user.username, 'TOOL_TOGGLE', 'semua OFF'); this.go('owner', true); this.toast('Semua tool dimatikan', 'bad'); };
  },
  o_broadcast() {
    const a = DB.settings().announcement; const bs = DB.broadcasts();
    $('#ob').innerHTML = `<div class="grid g2"><div class="glass card"><h3><i data-lucide="megaphone"></i>Pengumuman banner</h3><div class="field"><label>Judul</label><input class="inp" id="bt" value="${esc(a?.title || '')}" maxlength="60"></div><div class="field"><label>Pesan</label><textarea class="inp" id="bm" maxlength="280">${esc(a?.text || '')}</textarea></div><div class="field"><label>Tipe</label><select class="inp" id="bty">${['info', 'success', 'warn', 'danger'].map((t) => `<option ${a?.type === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="bp"><i data-lucide="send"></i>Tayangkan</button><button class="btn ghost" id="bn"><i data-lucide="bell-ring"></i>Kirim sebagai notifikasi</button>${a ? '<button class="btn danger" id="bx"><i data-lucide="x"></i>Turunkan</button>' : ''}</div></div>
      <div class="glass card"><h3><i data-lucide="inbox"></i>Riwayat notifikasi</h3>${bs.length ? bs.slice(0, 20).map((b) => `<div class="notif"><b>${esc(b.title)}</b><div style="color:var(--muted)">${esc(b.text)}</div><small>${fmtT(b.t)} · ${esc(b.by)}</small></div>`).join('') : '<p style="color:var(--muted)">Belum ada.</p>'}</div></div>`;
    const val = () => ({ title: $('#bt').value.trim(), text: $('#bm').value.trim(), type: $('#bty').value });
    $('#bp').onclick = () => { const v = val(); if (!v.text) return this.toast('Pesan wajib diisi', 'bad'); const s = DB.settings(); s.announcement = v; DB.saveSettings(s); DB.log(this.user.username, 'ANNOUNCE', v.title || v.text.slice(0, 40)); this.renderAnn(); this.toast('Pengumuman tayang', 'ok'); this.go('owner', true); };
    $('#bn').onclick = () => { const v = val(); if (!v.text) return this.toast('Pesan wajib diisi', 'bad'); const b = DB.broadcasts(); b.unshift({ ...v, title: v.title || 'Pesan dari owner', t: Date.now(), by: this.user.username }); Store.set('broadcasts', b.slice(0, 50)); DB.log(this.user.username, 'BROADCAST', v.title); this.bellCount(); this.toast('Notifikasi terkirim ke semua user', 'ok'); this.go('owner', true); };
    $('#bx') && ($('#bx').onclick = () => { const s = DB.settings(); s.announcement = null; DB.saveSettings(s); this.renderAnn(); this.go('owner', true); });
  },
  o_system() {
    const st = DB.settings();
    $('#ob').innerHTML = `<div class="grid g2"><div class="glass card"><h3><i data-lucide="sliders-horizontal"></i>Konfigurasi</h3>
      <div style="display:flex;flex-direction:column;gap:16px;margin-bottom:18px"><label class="check"><input type="checkbox" id="sm" ${st.maintenance ? 'checked' : ''}><span class="bx"></span>Mode maintenance (kunci user biasa)</label><label class="check"><input type="checkbox" id="sr" ${st.registration ? 'checked' : ''}><span class="bx"></span>Buka pendaftaran user baru</label></div>
      <div class="field"><label>Nama situs</label><input class="inp" id="sn" value="${esc(st.siteName)}" maxlength="20"></div>
      <div class="field"><label>Limit eksekusi harian per user (0 = tanpa batas)</label><input class="inp" type="number" id="sl" min="0" value="${st.maxUses}"></div>
      <button class="btn" id="ss"><i data-lucide="save"></i>Simpan konfigurasi</button></div>
      <div class="glass card"><h3><i data-lucide="hard-drive"></i>Database</h3><p style="color:var(--muted);font-size:13.5px;margin-bottom:14px">Backup, restore, atau reset seluruh data sistem.</p>
      <div style="display:flex;flex-direction:column;gap:10px;align-items:flex-start"><button class="btn ghost" id="sb"><i data-lucide="download"></i>Backup semua data (.json)</button><label class="btn ghost" style="cursor:pointer"><i data-lucide="upload"></i>Restore dari backup<input type="file" id="sf" accept=".json" hidden></label><button class="btn danger" id="sx"><i data-lucide="bomb"></i>Factory reset</button></div>
      <div style="margin-top:18px">${kv({ 'Ukuran data': (JSON.stringify(Store.all()).length / 1024).toFixed(1) + ' KB', 'Mode': Store.persistent ? 'Server database (permanen)' : 'memori sesi', 'Versi': 'NEXCYBER 6.6' })}</div></div></div>`;
    $('#ss').onclick = () => { const s = DB.settings(); s.maintenance = $('#sm').checked; s.registration = $('#sr').checked; s.siteName = $('#sn').value.trim() || 'NEXCYBER'; s.maxUses = Math.max(0, +$('#sl').value || 0); DB.saveSettings(s); DB.log(this.user.username, 'SETTINGS', `maint=${s.maintenance} reg=${s.registration} limit=${s.maxUses}`); this.toast('Konfigurasi disimpan', 'ok'); this.renderShellKeep(); };
    $('#sb').onclick = () => this.download('nexcyber-backup-' + today() + '.json', JSON.stringify(Store.all(), null, 2));
    $('#sf').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { const d = JSON.parse(await f.text()); if (!Array.isArray(d.users) || !d.users.some((u) => u.role === 'owner')) throw 0; if (!(await this.confirm('Restore backup?', 'Data saat ini akan ditimpa.', true))) return; Store.clear(); Object.entries(d).forEach(([k, v]) => Store.set(k, v)); DB.log(this.user.username, 'RESTORE', f.name); this.toast('Backup dipulihkan', 'ok'); this.user = null; Store.del('session'); this.render(); } catch { this.toast('File backup tidak valid', 'bad'); } };
    $('#sx').onclick = async () => { if (!(await this.confirm('FACTORY RESET', 'Semua user, log, catatan, dan pengaturan dihapus. Akun owner default dibuat ulang.', true))) return; Store.clear(); this.user = null; this.toast('Sistem direset', 'info'); await this.init(); };
  },

  /* ===== NOTIFICATIONS ===== */
  bellCount() { const seen = Store.get('seen_' + this.user?.id, 0); const n = DB.broadcasts().filter((b) => b.t > seen).length; const el = $('#bellN'); if (el) el.innerHTML = n ? `<span class="dotn">${n}</span>` : ''; },
  notifs() {
    const box = $('#notifBox'); if (box.innerHTML) { box.innerHTML = ''; return; }
    const bs = DB.broadcasts(); const seen = Store.get('seen_' + this.user.id, 0);
    box.innerHTML = `<div class="notif-panel glass"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><b>Notifikasi</b><span class="kbd">${bs.length}</span></div>${bs.length ? bs.slice(0, 15).map((b) => `<div class="notif" style="${b.t > seen ? 'border-color:rgba(0,240,255,.35)' : ''}"><b>${esc(b.title)}</b><div style="color:var(--muted)">${esc(b.text)}</div><small>${fmtT(b.t)} · dari ${esc(b.by)}</small></div>`).join('') : '<p style="color:var(--muted);font-size:13px;padding:10px 0">Belum ada notifikasi.</p>'}</div>`;
    Store.set('seen_' + this.user.id, Date.now()); this.bellCount();
    const off = (e) => { if (!box.contains(e.target) && e.target.closest('#bell') == null) { box.innerHTML = ''; document.removeEventListener('click', off); } }; setTimeout(() => document.addEventListener('click', off), 0);
  },

  /* ===== COMMAND PALETTE ===== */
  palette() {
    if (!this.user || $('.palette')) return;
    const base = [['dashboard', 'layout-dashboard', 'Dashboard', 'menu'], ['tools', 'boxes', 'Semua Tools', 'menu'], ['favorites', 'star', 'Favorit', 'menu'], ['terminal', 'square-terminal', 'Terminal', 'menu'], ['chat', 'messages-square', 'Live Chat', 'menu'], ['games', 'gamepad-2', 'Mini Games', 'menu'], ['notes', 'notebook-pen', 'Notes & Tasks', 'menu'], ['profile', 'user-cog', 'Profil', 'menu']].concat(this.isStaff() ? [['owner', 'crown', 'Owner Panel', 'menu']] : []).map(([v, ic, l, k]) => ({ ic, l, k, fn: () => this.go(v) }))
      .concat([{ ic: 'skull', l: 'Jalankan simulasi hack', k: 'aksi', fn: () => FX.hack('mainframe.gov', this.low) }, { ic: 'battery-low', l: 'Toggle Low Mode', k: 'aksi', fn: () => this.setLow(!this.low) }, { ic: 'binary', l: 'Toggle matrix rain', k: 'aksi', fn: () => $('#tMatrix').click() }, { ic: 'volume-2', l: 'Toggle suara', k: 'aksi', fn: () => $('#tSound').click() }, { ic: 'log-out', l: 'Logout', k: 'aksi', fn: () => this.logout() }])
      .concat(TOOLS.map((t) => ({ ic: t.icon, l: t.name, k: CATS[t.cat].name, fn: () => this.openTool(t.id) })));
    const ov = document.createElement('div'); ov.className = 'overlay'; ov.innerHTML = `<div class="palette glass"><input placeholder="Ketik nama tool atau menu..." aria-label="Cari"><div class="pal-list"></div></div>`; document.body.appendChild(ov);
    const inp = $('input', ov), list = $('.pal-list', ov); let sel = 0, res = [];
    const draw = () => { const q = inp.value.toLowerCase(); res = base.filter((x) => (x.l + x.k).toLowerCase().includes(q)).slice(0, 40); sel = Math.min(sel, res.length - 1); list.innerHTML = res.map((x, i) => `<div class="pal-item ${i === sel ? 'on' : ''}" data-i="${i}"><i data-lucide="${x.ic}"></i>${esc(x.l)}<small>${esc(x.k)}</small></div>`).join('') || '<div class="empty">Tidak ditemukan</div>'; icons(); $$('.pal-item', list).forEach((el) => (el.onclick = () => exec(+el.dataset.i))); list.querySelector('.on')?.scrollIntoView({ block: 'nearest' }); };
    const close = () => ov.remove(); const exec = (i) => { const x = res[i]; close(); x && x.fn(); };
    inp.oninput = () => { sel = 0; draw(); };
    inp.onkeydown = (e) => { if (e.key === 'ArrowDown') { sel = Math.min(res.length - 1, sel + 1); draw(); e.preventDefault(); } else if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); draw(); e.preventDefault(); } else if (e.key === 'Enter') exec(sel); else if (e.key === 'Escape') close(); };
    ov.onclick = (e) => { if (e.target === ov) close(); };
    draw(); inp.focus();
  },

  /* ===== UI HELPERS ===== */
  modal(html, size = '') {
    const ov = document.createElement('div'); ov.className = 'overlay'; ov.innerHTML = `<div class="modal glass ${size}" role="dialog" aria-modal="true"><div class="sheen"></div>${html}</div>`;
    document.body.appendChild(ov); icons();
    ov.onclick = (e) => { if (e.target === ov || e.target.closest('[data-close]')) this.close(ov); };
    ov._esc = (e) => { if (e.key === 'Escape') this.close(ov); }; document.addEventListener('keydown', ov._esc);
    return ov;
  },
  close(ov) { document.removeEventListener('keydown', ov._esc); ov._onclose && ov._onclose(); ov._resolve && ov._resolve(ov._val ?? null); ov.remove(); },
  confirm(title, msg, danger) { return new Promise((res) => { const ov = this.modal(`<div class="modal-h"><i data-lucide="${danger ? 'triangle-alert' : 'help-circle'}" style="color:${danger ? 'var(--danger)' : 'var(--cyan)'};width:26px;height:26px"></i><h3>${esc(title)}</h3></div><p style="color:var(--muted);margin-bottom:20px">${esc(msg)}</p><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn ghost" data-close>Batal</button><button class="btn ${danger ? 'danger' : ''}" id="cy">Ya, lanjutkan</button></div>`, 'sm'); ov._resolve = res; ov._val = false; $('#cy', ov).onclick = () => { ov._val = true; this.close(ov); }; }); },
  prompt(title, label) { return new Promise((res) => { const ov = this.modal(`<div class="modal-h"><h3>${esc(title)}</h3></div><div class="field"><label>${esc(label)}</label><input class="inp" id="pv"></div><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn ghost" data-close>Batal</button><button class="btn" id="pok">OK</button></div>`, 'sm'); ov._resolve = res; ov._val = null; const i = $('#pv', ov); i.focus(); const ok = () => { ov._val = i.value; this.close(ov); }; $('#pok', ov).onclick = ok; i.onkeydown = (e) => e.key === 'Enter' && ok(); }); },
  toast(msg, type = 'info') {
    const ic = { ok: 'circle-check', bad: 'circle-x', info: 'info' }[type]; const t = document.createElement('div'); t.className = 'toast glass ' + type; t.innerHTML = `<i data-lucide="${ic}"></i><span>${esc(msg)}</span>`; $('#toasts').appendChild(t); icons();
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 2600);
  },
  copy(s) { if (!s) return this.toast('Output kosong', 'bad'); const done = () => this.toast('Disalin ke clipboard', 'ok'); if (navigator.clipboard) navigator.clipboard.writeText(s).then(done, () => fb()); else fb(); function fb() { const t = document.createElement('textarea'); t.value = s; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch { App.toast('Gagal menyalin', 'bad'); } t.remove(); } },
  download(name, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); this.toast('Mengunduh ' + name, 'ok'); },
  shake(el) { el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-10px)' }, { transform: 'translateX(10px)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(0)' }], { duration: 380 }); this.beep(180, .15); },
  countUp() { $$('[data-count]').forEach((el) => { const end = +el.dataset.count; const t0 = performance.now(); const step = (t) => { const p = Math.min(1, (t - t0) / 900); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))).toLocaleString('id-ID'); if (p < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }); },
  typer(el, arr) { let i = 0, j = 0, del = false; const tick = () => { if (!document.body.contains(el)) return; const s = arr[i]; el.textContent = s.slice(0, j); if (!del && j < s.length) j++; else if (!del) { del = true; return setTimeout(tick, 1800); } else if (j > 0) j--; else { del = false; i = (i + 1) % arr.length; } setTimeout(tick, del ? 22 : 45); }; tick(); },
  _ac: null,
  beep(f = 600, d = .03) { if (!this.sound) return; try { this._ac = this._ac || new (window.AudioContext || window.webkitAudioContext)(); const o = this._ac.createOscillator(), g = this._ac.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(.025, this._ac.currentTime); g.gain.exponentialRampToValueAtTime(.0001, this._ac.currentTime + d); o.connect(g); g.connect(this._ac.destination); o.start(); o.stop(this._ac.currentTime + d); } catch (e) {} },

  /* ===== GLOBAL FX ===== */
  fx() {
    // matrix rain
    const c = $('#matrix'), x = c.getContext('2d'); let W, Hh, cols, drops; const ch = 'アカサタナハマヤラワ01ABCDEF<>/{}#$%'.split('');
    const size = () => { W = c.width = innerWidth; Hh = c.height = innerHeight; cols = Math.floor(W / 16); drops = Array(cols).fill(0).map(() => Math.random() * -50); }; size(); addEventListener('resize', size);
    if (!this.matrix) c.style.display = 'none';
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let lt = 0; const draw = (t) => { requestAnimationFrame(draw); if (reduce || App.low || t - lt < 50 || c.style.display === 'none') return; lt = t; x.fillStyle = 'rgba(4,6,12,.12)'; x.fillRect(0, 0, W, Hh); x.font = '14px JetBrains Mono, monospace';
      for (let i = 0; i < cols; i++) { const y = drops[i] * 16; x.fillStyle = Math.random() > .97 ? '#ff2bd6' : '#00f0ff'; x.fillText(ch[(Math.random() * ch.length) | 0], i * 16, y); if (y > Hh && Math.random() > .975) drops[i] = 0; drops[i]++; } };
    requestAnimationFrame(draw);
    // cursor glow + glass highlight
    const glow = $('#glow');
    document.addEventListener('pointermove', (e) => { if (App.low) return; glow.style.left = e.clientX + 'px'; glow.style.top = e.clientY + 'px'; const g = e.target.closest && e.target.closest('.glass'); if (g) { const r = g.getBoundingClientRect(); g.style.setProperty('--mx', e.clientX - r.left + 'px'); g.style.setProperty('--my', e.clientY - r.top + 'px'); } }, { passive: true });
    // ripple
    document.addEventListener('pointerdown', (e) => { const b = e.target.closest('.btn'); if (!b) return; const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height); const sp = document.createElement('span'); sp.className = 'ripple'; sp.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`; b.appendChild(sp); setTimeout(() => sp.remove(), 600); });
    document.addEventListener('click', (e) => { if (App.low) return; if (e.target.closest('.btn,.chip,.tool,.nav a,.icon-btn')) FX.sparks(e.clientX, e.clientY); });
    document.addEventListener('pointermove', (e) => { if (App.low) return; const b = e.target.closest && e.target.closest('.btn'); $$('.btn[data-mag]').forEach((x) => { if (x !== b) { x.style.translate = ''; delete x.dataset.mag; } }); if (b) { const r = b.getBoundingClientRect(); b.dataset.mag = 1; b.style.translate = `${(e.clientX - r.left - r.width / 2) * .15}px ${(e.clientY - r.top - r.height / 2) * .25}px`; } }, { passive: true });
    // shortcuts
    document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); this.palette(); } });
    // clock
    setInterval(() => { const el = $('#clock'); if (el) el.textContent = new Date().toLocaleTimeString('id-ID', { hour12: false }) + ' WIB'; }, 1000);
  },
};
window.App = App;

