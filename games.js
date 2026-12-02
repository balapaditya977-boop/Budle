/* NEXCYBER — Mini Games + leaderboard global (backend /api/scores) */
const GAMES = {
  snake: { name: 'Neon Snake', icon: 'worm', desc: 'Makan data node, jangan tabrak diri sendiri.', unit: 'poin' },
  memory: { name: 'Memory Hack', icon: 'brain-circuit', desc: 'Cocokkan 8 pasang simbol dengan langkah paling sedikit.', unit: 'langkah', low: true },
  typing: { name: 'Typing Hacker', icon: 'keyboard', desc: 'Ketik perintah secepat mungkin dalam 30 detik.', unit: 'WPM' },
  aim: { name: 'Aim Trainer', icon: 'crosshair', desc: 'Tembak target sebanyak mungkin dalam 20 detik.', unit: 'hit' },
  breaker: { name: 'Code Breaker', icon: 'lock-keyhole', desc: 'Tebak PIN 4 digit unik dalam 8 percobaan.', unit: 'percobaan', low: true },
  ttt: { name: 'Tic-Tac-Toe AI', icon: 'grid-3x3', desc: 'Lawan AI minimax, 5 ronde. Menang 3 poin, seri 1.', unit: 'poin' },
};

const GX = {
  snake(st, g) {
    const N = 18, W = Math.min(st.clientWidth - 4, 420), cs = Math.floor(W / N), S = cs * N;
    st.innerHTML = `<canvas width="${S}" height="${S}" class="g-cv"></canvas><div class="dpad"><button data-d="0,-1"><i data-lucide="chevron-up"></i></button><button data-d="-1,0"><i data-lucide="chevron-left"></i></button><button data-d="0,1"><i data-lucide="chevron-down"></i></button><button data-d="1,0"><i data-lucide="chevron-right"></i></button></div>`; icons();
    const cv = $('canvas', st), x = cv.getContext('2d');
    let sn = [[8, 9], [7, 9], [6, 9]], dir = [1, 0], nd = [1, 0], food, score = 0, alive = true, tm, sp = 140, parts = [];
    const place = () => { do food = [Math.floor(Math.random() * N), Math.floor(Math.random() * N)]; while (sn.some((p) => p[0] === food[0] && p[1] === food[1])); };
    place();
    const turn = (d) => { if (d[0] === -dir[0] && d[1] === -dir[1]) return; nd = d; };
    const key = (e) => { const m = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] }[e.key]; if (m) { e.preventDefault(); turn(m); } };
    document.addEventListener('keydown', key);
    $$('.dpad button', st).forEach((b) => b.onclick = () => turn(b.dataset.d.split(',').map(Number)));
    let sx, sy; cv.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    cv.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return; turn(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]); });
    const draw = () => {
      x.fillStyle = '#020611'; x.fillRect(0, 0, S, S);
      x.strokeStyle = 'rgba(0,240,255,.06)'; for (let i = 0; i <= N; i++) { x.beginPath(); x.moveTo(i * cs, 0); x.lineTo(i * cs, S); x.moveTo(0, i * cs); x.lineTo(S, i * cs); x.stroke(); }
      x.shadowBlur = g.low ? 0 : 16; x.shadowColor = '#ff2bd6'; x.fillStyle = '#ff2bd6';
      const pu = g.low ? 0 : Math.sin(Date.now() / 150) * 1.5; x.fillRect(food[0] * cs + 3 - pu, food[1] * cs + 3 - pu, cs - 6 + pu * 2, cs - 6 + pu * 2);
      x.shadowColor = '#00f0ff';
      sn.forEach((p, i) => { x.fillStyle = i ? `rgba(0,240,255,${Math.max(.35, 1 - i / sn.length)})` : '#bffcff'; x.fillRect(p[0] * cs + 1, p[1] * cs + 1, cs - 2, cs - 2); });
      x.shadowBlur = 0;
      parts = parts.filter((p) => (p.l -= 1) > 0); parts.forEach((p) => { p.x += p.vx; p.y += p.vy; x.fillStyle = `rgba(255,43,214,${p.l / 20})`; x.fillRect(p.x, p.y, 3, 3); });
    };
    const step = () => {
      if (!alive) return; dir = nd; const h = [sn[0][0] + dir[0], sn[0][1] + dir[1]];
      if (h[0] < 0 || h[1] < 0 || h[0] >= N || h[1] >= N || sn.some((p) => p[0] === h[0] && p[1] === h[1])) { alive = false; draw(); App.beep(160, .25); return g.done(score); }
      sn.unshift(h);
      if (h[0] === food[0] && h[1] === food[1]) { score++; g.hud(score); App.beep(900, .04); if (!g.low) for (let i = 0; i < 12; i++) parts.push({ x: food[0] * cs + cs / 2, y: food[1] * cs + cs / 2, vx: (Math.random() - .5) * 5, vy: (Math.random() - .5) * 5, l: 20 }); place(); sp = Math.max(65, sp - 4); }
      else sn.pop();
      draw(); tm = setTimeout(step, sp);
    };
    g.hud(0); draw(); tm = setTimeout(step, 400);
    return () => { alive = false; clearTimeout(tm); document.removeEventListener('keydown', key); };
  },

  memory(st, g) {
    const ic = ['cpu', 'shield', 'wifi', 'key-round', 'bug', 'database', 'radar', 'zap'];
    const deck = [...ic, ...ic].map((v, i) => ({ v, i })).sort(() => Math.random() - .5);
    st.innerHTML = `<div class="mem">${deck.map((c, k) => `<button class="mc" data-k="${k}"><span class="f b"><i data-lucide="hexagon"></i></span><span class="f fr"><i data-lucide="${c.v}"></i></span></button>`).join('')}</div>`; icons();
    let open = [], moves = 0, got = 0, lock = false; g.hud(0);
    $('.mem', st).onclick = (e) => {
      const b = e.target.closest('.mc'); if (!b || lock || b.classList.contains('on') || b.classList.contains('ok')) return;
      b.classList.add('on'); App.beep(620, .02); open.push(b);
      if (open.length === 2) {
        moves++; g.hud(moves); const [a, c] = open, same = deck[a.dataset.k].v === deck[c.dataset.k].v;
        if (same) { a.classList.add('ok'); c.classList.add('ok'); open = []; got++; App.beep(980, .05); if (got === 8) setTimeout(() => g.done(moves), 450); }
        else { lock = true; setTimeout(() => { a.classList.remove('on'); c.classList.remove('on'); a.classList.add('no'); c.classList.add('no'); setTimeout(() => { a.classList.remove('no'); c.classList.remove('no'); }, 300); open = []; lock = false; }, g.low ? 500 : 750); }
      }
    };
    return () => {};
  },

  typing(st, g) {
    const W = 'ssh nmap sudo grep chmod root kernel proxy firewall exploit payload decrypt hash token socket packet daemon cipher binary vector shell bypass inject cache server cluster node router subnet botnet vpn crypt git deploy ping trace scan patch'.split(' ');
    const words = Array.from({ length: 250 }, () => W[Math.floor(Math.random() * W.length)]);
    st.innerHTML = `<div class="typ"><div class="typ-w" id="tw"></div><input class="inp" id="ti" placeholder="Mulai mengetik untuk start..." autocomplete="off" autocapitalize="off" spellcheck="false"><div class="typ-s m" id="ts">30 detik · tekan spasi setelah tiap kata</div></div>`;
    let idx = 0, ok = 0, bad = 0, chars = 0, t0 = 0, iv, over = false; const tw = $('#tw', st), ti = $('#ti', st);
    const render = () => { tw.innerHTML = words.slice(idx, idx + 14).map((w, i) => `<span class="${i ? '' : 'cur'}">${w}</span>`).join(' '); };
    render(); g.hud('30s'); setTimeout(() => ti.focus(), 60);
    const end = () => { over = true; clearInterval(iv); ti.disabled = true; const wpm = Math.round(chars / 5 / .5); $('#ts', st).textContent = `${ok} kata benar · ${bad} salah · akurasi ${ok + bad ? Math.round(ok / (ok + bad) * 100) : 0}%`; g.done(wpm); };
    ti.oninput = () => {
      if (over) return;
      if (!t0) { t0 = Date.now(); iv = setInterval(() => { const l = 30 - Math.floor((Date.now() - t0) / 1000); g.hud(l + 's'); if (l <= 0) end(); }, 200); }
      const v = ti.value, cur = words[idx];
      $('.cur', tw)?.classList.toggle('err', !cur.startsWith(v.trim()));
      if (v.endsWith(' ')) { const w = v.trim(); if (w === cur) { ok++; chars += cur.length + 1; App.beep(800, .015); } else { bad++; App.beep(200, .04); } idx++; ti.value = ''; render(); }
    };
    return () => clearInterval(iv);
  },

  aim(st, g) {
    st.innerHTML = `<div class="aim" id="ar"><div class="aim-hint m">Klik target secepat mungkin · 20 detik</div></div>`;
    const ar = $('#ar', st); let hits = 0, miss = 0, t0 = Date.now(), iv, run = true;
    const spawn = () => { if (!run) return; const t = document.createElement('button'); t.className = 'tgt'; const s = 34 + Math.random() * 18; t.style.cssText = `width:${s}px;height:${s}px;left:${Math.random() * (ar.clientWidth - s)}px;top:${Math.random() * (ar.clientHeight - s)}px`; ar.appendChild(t);
      t.onclick = (e) => { e.stopPropagation(); hits++; g.hud(hits); App.beep(1000, .02); if (!g.low) { const b = document.createElement('i'); b.className = 'boom'; b.style.cssText = `left:${t.offsetLeft + s / 2}px;top:${t.offsetTop + s / 2}px`; ar.appendChild(b); setTimeout(() => b.remove(), 400); } t.remove(); spawn(); };
      setTimeout(() => { if (t.isConnected) { t.remove(); spawn(); } }, 1400); };
    ar.onclick = () => { if (run) { miss++; ar.classList.remove('miss'); void ar.offsetWidth; ar.classList.add('miss'); } };
    g.hud(0); spawn();
    iv = setInterval(() => { const l = 20 - Math.floor((Date.now() - t0) / 1000); $('.aim-hint', ar).textContent = `${l}s · miss ${miss}`; if (l <= 0) { run = false; clearInterval(iv); $$('.tgt', ar).forEach((t) => t.remove()); g.done(hits); } }, 200);
    return () => { run = false; clearInterval(iv); };
  },

  breaker(st, g) {
    const d = [...'0123456789'].sort(() => Math.random() - .5).slice(0, 4).join(''); let tries = 0, over = false;
    st.innerHTML = `<div class="brk"><div class="brk-log" id="bl"></div><form id="bf" class="brk-in"><input class="inp" id="bi" maxlength="4" inputmode="numeric" placeholder="4 digit unik, mis. 0827"><button class="btn">Coba</button></form><p class="m" style="font-size:12.5px"><b class="g">HIT</b> = digit & posisi benar · <b class="c">BLOW</b> = digit ada tapi posisi salah</p></div>`;
    g.hud('0/8'); setTimeout(() => $('#bi', st).focus(), 60);
    $('#bf', st).onsubmit = (e) => {
      e.preventDefault(); if (over) return; const v = $('#bi', st).value.trim();
      if (!/^\d{4}$/.test(v) || new Set(v).size !== 4) { App.toast('Masukkan 4 digit yang berbeda', 'bad'); return; }
      tries++; let hit = 0, blow = 0; [...v].forEach((c, i) => { if (d[i] === c) hit++; else if (d.includes(c)) blow++; });
      $('#bl', st).insertAdjacentHTML('beforeend', `<div class="brk-r in"><span class="m">#${tries}</span><b>${[...v].map((c, i) => `<i class="${d[i] === c ? 'h' : d.includes(c) ? 'b' : ''}">${c}</i>`).join('')}</b><span><b class="g">${hit}H</b> <b class="c">${blow}B</b></span></div>`);
      $('#bi', st).value = ''; g.hud(`${tries}/8`); App.beep(hit === 4 ? 1000 : 500, .04);
      if (hit === 4) { over = true; g.done(tries); }
      else if (tries >= 8) { over = true; g.done(null, `PIN-nya ${d}. Coba lagi.`); }
    };
    return () => {};
  },

  ttt(st, g) {
    let b, round = 0, pts = 0, busy = false; const L = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
    const win = (s) => { for (const l of L) if (s[l[0]] && s[l[0]] === s[l[1]] && s[l[1]] === s[l[2]]) return { w: s[l[0]], l }; return s.every(Boolean) ? { w: 'd' } : null; };
    const mm = (s, p) => { const r = win(s); if (r) return r.w === 'O' ? 10 : r.w === 'X' ? -10 : 0; const sc = []; s.forEach((v, i) => { if (!v) { s[i] = p; sc.push(mm(s, p === 'O' ? 'X' : 'O')); s[i] = null; } }); return p === 'O' ? Math.max(...sc) : Math.min(...sc); };
    const ai = () => { const e = b.map((v, i) => v ? null : i).filter((v) => v !== null); if (Math.random() < .18) return e[Math.floor(Math.random() * e.length)]; let best = -99, mv = e[0]; e.forEach((i) => { b[i] = 'O'; const s = mm(b, 'X'); b[i] = null; if (s > best) { best = s; mv = i; } }); return mv; };
    st.innerHTML = `<div class="ttt"><div class="ttt-s m" id="tts"></div><div class="ttt-b" id="tb"></div></div>`;
    const draw = (r) => { $('#tb', st).innerHTML = b.map((v, i) => `<button data-i="${i}" class="${v ? 'v ' + v : ''} ${r && r.l && r.l.includes(i) ? 'wl' : ''}">${v === 'X' ? '<i data-lucide="x"></i>' : v === 'O' ? '<i data-lucide="circle"></i>' : ''}</button>`).join(''); icons(); };
    const start = () => { b = Array(9).fill(null); round++; $('#tts', st).innerHTML = `Ronde ${round}/5 · kamu <b class="c">X</b> · AI <b style="color:var(--mag)">O</b>${round % 2 === 0 ? ' · AI jalan dulu' : ''}`; if (round % 2 === 0) b[ai()] = 'O'; draw(); };
    const fin = (r) => { draw(r); busy = true; const t = r.w === 'X' ? 'Menang +3' : r.w === 'O' ? 'Kalah' : 'Seri +1'; pts += r.w === 'X' ? 3 : r.w === 'd' ? 1 : 0; g.hud(pts); $('#tts', st).innerHTML = `<b class="${r.w === 'X' ? 'g' : r.w === 'O' ? 'r' : 'c'}">${t}</b>`; App.beep(r.w === 'X' ? 1000 : 300, .08); setTimeout(() => { busy = false; if (round >= 5) g.done(pts); else start(); }, 1100); };
    $('#tb', st).onclick = (e) => { const c = e.target.closest('button'); if (!c || busy) return; const i = +c.dataset.i; if (b[i]) return; b[i] = 'X'; App.beep(700, .02); let r = win(b); if (r) return fin(r); busy = true; draw(); setTimeout(() => { b[ai()] = 'O'; busy = false; r = win(b); if (r) fin(r); else draw(); }, g.low ? 150 : 350); };
    g.hud(0); start();
    return () => { busy = true; };
  },
};

Object.assign(App, {
  scores: {},
  async loadScores() { try { this.scores = await Store.api('scores'); } catch (e) { this.scores = this.scores || {}; } return this.scores; },
  myBest(id) { const r = (this.scores[id] || []).find((x) => x.u === this.user.username); return r ? r.s : null; },

  async vGames() {
    const tab = this._gtab || 'snake';
    $('#view').innerHTML = `<div class="page-h"><div><div class="eyebrow">// arcade</div><h2>Mini Games</h2><p>${Object.keys(GAMES).length} game dengan leaderboard global. Skor terbaikmu otomatis tersimpan.</p></div></div>
      <div class="games-wrap"><div class="games-grid" id="gg"></div>
      <div class="glass card lb"><h3><i data-lucide="trophy"></i>Leaderboard</h3><div class="lb-tabs" id="lbt">${Object.entries(GAMES).map(([k, gm]) => `<button data-g="${k}" class="${k === tab ? 'on' : ''}" title="${esc(gm.name)}"><i data-lucide="${gm.icon}"></i></button>`).join('')}</div><div id="lbb"><div class="skel"></div></div></div></div>`;
    const cards = () => { $('#gg').innerHTML = Object.entries(GAMES).map(([k, gm], i) => { const b = this.myBest(k); return `<div class="glass game-card" style="--d:${i * 60}ms"><div class="sheen"></div><div class="gc-i"><i data-lucide="${gm.icon}"></i></div><h3>${esc(gm.name)}</h3><p>${esc(gm.desc)}</p><div class="gc-f"><span class="m">Best: <b class="neon">${b == null ? '—' : b + ' ' + gm.unit}</b></span><button class="btn sm" data-play="${k}"><i data-lucide="play"></i>Main</button></div></div>`; }).join(''); icons(); };
    cards(); icons();
    $('#gg').onclick = (e) => { const p = e.target.closest('[data-play]'); if (p) this.playGame(p.dataset.play); };
    $('#lbt').onclick = (e) => { const b = e.target.closest('[data-g]'); if (!b) return; this._gtab = b.dataset.g; $$('#lbt button').forEach((x) => x.classList.toggle('on', x === b)); this.renderLB(); };
    await this.loadScores(); if (this.view !== 'games') return; cards(); this.renderLB();
  },

  renderLB() {
    const el = $('#lbb'); if (!el) return; const id = this._gtab || 'snake', gm = GAMES[id], rows = (this.scores[id] || []).slice(0, 10);
    el.innerHTML = `<div class="lb-n">${esc(gm.name)} <span class="m">· ${gm.low ? 'makin kecil makin baik' : 'makin besar makin baik'}</span></div>` + (rows.length ? rows.map((r, i) => `<div class="lb-r ${r.u === this.user.username ? 'me' : ''}" style="--d:${i * 40}ms"><span class="rk r${i + 1}">${i + 1}</span><div class="avatar sm" style="background:${esc(r.c)}">${esc((r.n || r.u)[0].toUpperCase())}</div><b>${esc(r.n)}</b><span class="sc">${r.s} <span class="m">${gm.unit}</span></span></div>`).join('') : '<p class="m" style="padding:14px 0">Belum ada skor. Jadilah yang pertama.</p>');
  },

  playGame(id) {
    const gm = GAMES[id]; if (!gm) return; let clean = () => {};
    const ov = this.modal(`<div class="modal-h"><i data-lucide="${gm.icon}" style="color:var(--cyan)"></i><h3>${esc(gm.name)}</h3><span style="flex:1"></span><span class="g-hud"><span class="m">${gm.unit}</span> <b id="gh">0</b></span><button class="icon-btn" data-close aria-label="Tutup"><i data-lucide="x"></i></button></div>
      <div class="g-stage" id="gs"></div><div class="g-foot"><span class="m" id="gb">Best: ${this.myBest(id) ?? '—'}</span><button class="btn ghost sm" id="gr"><i data-lucide="rotate-ccw"></i>Ulang</button></div>`, 'lg game-m');
    const st = $('#gs', ov);
    const start = () => {
      clean(); st.innerHTML = ''; st.classList.remove('done');
      const api = {
        low: this.low, hud: (v) => { const h = $('#gh', ov); if (h) { h.textContent = v; if (!this.low) { h.classList.remove('bump'); void h.offsetWidth; h.classList.add('bump'); } } },
        done: async (score, msg) => {
          clean(); clean = () => {};
          const res = document.createElement('div'); res.className = 'g-res'; st.appendChild(res); st.classList.add('done');
          if (score == null) { res.innerHTML = `<h4 class="r">GAME OVER</h4><p>${esc(msg || '')}</p><button class="btn" id="ga"><i data-lucide="rotate-ccw"></i>Main lagi</button>`; icons(); $('#ga', res).onclick = start; return; }
          res.innerHTML = `<h4>${score} <span class="m">${gm.unit}</span></h4><p class="m" id="gm">mengirim skor ke leaderboard...</p><button class="btn" id="ga"><i data-lucide="rotate-ccw"></i>Main lagi</button>`; icons(); $('#ga', res).onclick = start;
          if (!gm.low && score <= 0) { $('#gm', res).textContent = 'Skor 0 tidak masuk leaderboard. Coba lagi.'; return; }
          try {
            const u = this.user, r = await Store.api('scores', { game: id, u: u.username, n: u.name, c: u.color, score, low: !!gm.low });
            this.scores[id] = r.board; const gmEl = $('#gm', res);
            if (gmEl) gmEl.innerHTML = r.best ? `<b class="g">REKOR BARU</b> · peringkat #${r.rank}` : `Peringkat kamu #${r.rank ?? '-'} · best ${this.myBest(id)}`;
            if (r.best && !this.low && window.FX && FX.sparks) FX.sparks(innerWidth / 2, innerHeight / 2, 40);
            $('#gb', ov) && ($('#gb', ov).textContent = `Best: ${this.myBest(id)}`);
            if (this.view === 'games') { this.renderLB(); }
          } catch (e) { const gmEl = $('#gm', res); if (gmEl) gmEl.textContent = 'Skor tidak terkirim: ' + e.message; }
        },
      };
      clean = GX[id](st, api) || (() => {});
    };
    $('#gr', ov).onclick = start;
    ov._onclose = () => { clean(); if (this.view === 'games') this.vGames(); };
    requestAnimationFrame(start);
  },
});
