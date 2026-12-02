/* NEXCYBER — visual effects: hack sequence, scramble text, sparks, transitions */
const FX = {
  sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
  rand: (n) => Math.floor(Math.random() * n),
  hex: (n) => Array.from({ length: n }, () => '0123456789ABCDEF'[Math.floor(Math.random() * 16)]).join(''),

  /* text decode / scramble */
  scramble(el, dur = 700) {
    if (!el || el._scr) return; const final = el.textContent; if (!final.trim()) return; el._scr = 1;
    const cs = '!<>-_\\/[]{}=+*^?#01ABCDEF'; const t0 = performance.now();
    const step = (t) => { const p = Math.min(1, (t - t0) / dur); const n = Math.floor(final.length * p);
      el.textContent = final.slice(0, n) + [...final.slice(n)].map((c) => (c === ' ' ? ' ' : cs[FX.rand(cs.length)])).join('');
      if (p < 1) requestAnimationFrame(step); else { el.textContent = final; el._scr = 0; } };
    requestAnimationFrame(step);
  },

  /* click sparks */
  sparks(x, y, n = 10) {
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i'); s.className = 'spark'; const a = (Math.PI * 2 * i) / n + Math.random() * .5, d = 30 + Math.random() * 40;
      s.style.cssText = `left:${x}px;top:${y}px;background:${Math.random() > .5 ? 'var(--cyan)' : 'var(--mag)'}`; document.body.appendChild(s);
      s.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(0)`, opacity: 0 }], { duration: 500 + Math.random() * 300, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => s.remove();
    }
  },

  /* page transition sweep */
  sweep() {
    const s = document.createElement('div'); s.className = 'sweep'; document.body.appendChild(s);
    s.animate([{ transform: 'translateY(-10vh)', opacity: 1 }, { transform: 'translateY(110vh)', opacity: .8 }], { duration: 550, easing: 'cubic-bezier(.6,0,.3,1)' }).onfinish = () => s.remove();
  },

  /* login success overlay */
  async granted(low) {
    const o = document.createElement('div'); o.className = 'granted'; o.innerHTML = `<div class="g-ring"></div><div class="g-txt glitch" data-text="ACCESS GRANTED">ACCESS GRANTED</div><div class="g-sub mono">identity verified · session encrypted</div>`;
    document.body.appendChild(o); FX.scramble(o.querySelector('.g-txt'), low ? 250 : 500);
    await FX.sleep(low ? 450 : 1000); o.classList.add('out'); await FX.sleep(350); o.remove();
  },

  /* logout CRT power-off */
  async crtOff(low) {
    const r = document.getElementById('root'); if (low) { r.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200 }); await FX.sleep(200); return; }
    const a = r.animate([{ transform: 'scale(1,1)', filter: 'brightness(1)' }, { transform: 'scale(1,.004)', filter: 'brightness(4)', offset: .6 }, { transform: 'scale(0,.004)', filter: 'brightness(6)' }], { duration: 550, easing: 'cubic-bezier(.7,0,.3,1)' });
    await a.finished;
  },

  /* ===== FULL-SCREEN HACK SEQUENCE ===== */
  hack(target, low) {
    return new Promise((resolve) => {
      const stages = ['Port scanning', 'Bypass firewall', 'Brute-force SSH', 'Decrypt AES-256', 'Privilege escalation', 'Exfiltrate data'];
      const ip = `${10 + FX.rand(200)}.${FX.rand(255)}.${FX.rand(255)}.${FX.rand(255)}`;
      const o = document.createElement('div'); o.className = 'hack' + (low ? ' lite' : '');
      const top = document.createElement('div'); top.className = 'hack-top mono';
      top.innerHTML = '<span class="blinkdot"></span> NEXCYBER // OPERASI AKTIF &middot; target: <b></b> <span class="hk-ip"></span><span class="hk-skip">ESC untuk skip</span>';
      top.querySelector('b').textContent = target; top.querySelector('.hk-ip').textContent = '[' + ip + ']';
      o.innerHTML = (low ? '' : '<canvas class="hack-cv"></canvas>') +
        '<div class="hack-grid">' +
          '<div class="hack-panel glass"><div class="hp-h">LIVE LOG</div><div class="hk-log mono"></div></div>' +
          '<div class="hack-center"><div class="radar"><i class="sweep-arm"></i><span class="blip b1"></span><span class="blip b2"></span><span class="blip b3"></span></div>' +
            '<div class="hk-pct mono">0%</div><div class="hk-stage mono">INITIALIZING</div></div>' +
          '<div class="hack-panel glass"><div class="hp-h">STAGES</div><div class="hk-stages">' +
            stages.map((s, i) => `<div class="hk-st" data-i="${i}"><div class="hk-st-h"><span>${s}</span><em>WAIT</em></div><div class="meter"><i></i></div></div>`).join('') +
          '</div><div class="hp-h" style="margin-top:14px">HEX DUMP</div><div class="hk-hex mono"></div></div>' +
        '</div>' +
        '<div class="hk-final"><div class="hk-ft glitch" data-text="ACCESS GRANTED">ACCESS GRANTED</div><div class="hk-fs mono">root@' + ip + ' &middot; semua sistem dikuasai</div><div class="hk-note mono">// simulasi visual, tidak ada sistem nyata yang disentuh</div></div>';
      o.prepend(top); document.body.appendChild(o);
      const log = o.querySelector('.hk-log'), hex = o.querySelector('.hk-hex'), pct = o.querySelector('.hk-pct'), stg = o.querySelector('.hk-stage');
      const LOG = ['SYN → {ip}:{p} open', 'Injecting payload 0x{h}', 'Handshake {h}…', 'Cracking hash {h}', 'Tunnel via proxy {ip}', 'Dumping table users_{p}', 'Spoofing MAC {m}', 'Overflow @0x{h} → shell', 'Token captured: {h}{h}', 'Bypassing IDS rule #{p}'];
      const line = () => { const t = LOG[FX.rand(LOG.length)].replace(/\{ip\}/g, ip).replace(/\{p\}/g, FX.rand(65535)).replace(/\{h\}/g, () => FX.hex(8)).replace(/\{m\}/g, FX.hex(12).match(/../g).join(':'));
        const d = document.createElement('div'); d.innerHTML = `<span style="color:var(--faint)">${new Date().toLocaleTimeString('id-ID', { hour12: false })}</span> <span style="color:${Math.random() > .85 ? 'var(--mag)' : 'var(--lime)'}">${t}</span>`; log.appendChild(d); if (log.children.length > 40) log.firstChild.remove(); log.scrollTop = log.scrollHeight; };
      const hexLine = () => { hex.textContent = Array.from({ length: 6 }, (_, i) => `${(0x7f00 + FX.rand(4096)).toString(16)}  ${FX.hex(32).match(/../g).join(' ')}`).join('\n'); };
      // code rain canvas
      let raf, cv = o.querySelector('.hack-cv');
      if (cv) { const x = cv.getContext('2d'); cv.width = innerWidth; cv.height = innerHeight; const cols = Math.floor(cv.width / 14), dr = Array(cols).fill(0).map(() => Math.random() * -40);
        const draw = () => { x.fillStyle = 'rgba(0,8,4,.18)'; x.fillRect(0, 0, cv.width, cv.height); x.font = '13px JetBrains Mono, monospace';
          for (let i = 0; i < cols; i++) { x.fillStyle = Math.random() > .96 ? '#eaffff' : '#00ff88'; x.fillText('01ABCDEF<>#$'[FX.rand(12)], i * 14, dr[i] * 14); if (dr[i] * 14 > cv.height && Math.random() > .96) dr[i] = 0; dr[i] += 1.4; }
          raf = requestAnimationFrame(draw); }; draw(); }
      const logT = setInterval(line, low ? 220 : 70), hexT = setInterval(hexLine, low ? 400 : 120); hexLine();
      let done = false;
      const finish = async (skip) => {
        if (done) return; done = true; clearInterval(logT); clearInterval(hexT); document.removeEventListener('keydown', onKey);
        if (!skip) {
          o.classList.add('final'); const ft = o.querySelector('.hk-ft'); FX.scramble(ft, low ? 300 : 650);
          if (!low) { o.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-8px,4px)' }, { transform: 'translate(6px,-6px)' }, { transform: 'translate(-4px,2px)' }, { transform: 'translate(0,0)' }], { duration: 420 }); App.beep(1200, .12); setTimeout(() => App.beep(1600, .2), 140); }
          await FX.sleep(low ? 1100 : 2000);
        }
        o.classList.add('out'); await FX.sleep(400); cancelAnimationFrame(raf); o.remove(); resolve({ ip, skipped: !!skip });
      };
      const onKey = (e) => { if (e.key === 'Escape') finish(true); }; document.addEventListener('keydown', onKey);
      o.addEventListener('dblclick', () => finish(true));
      // run stages
      (async () => {
        const per = low ? 600 : 1050;
        for (let i = 0; i < stages.length && !done; i++) {
          const el = o.querySelector(`.hk-st[data-i="${i}"]`); el.classList.add('run'); el.querySelector('em').textContent = 'RUN'; stg.textContent = stages[i].toUpperCase() + '…';
          const t0 = performance.now();
          await new Promise((r) => { const tick = (t) => { if (done) return r(); const p = Math.min(1, (t - t0) / per); el.querySelector('.meter i').style.width = p * 100 + '%'; pct.textContent = Math.floor(((i + p) / stages.length) * 100) + '%'; if (p < 1) requestAnimationFrame(tick); else r(); }; requestAnimationFrame(tick); });
          if (done) return; el.classList.remove('run'); el.classList.add('ok'); el.querySelector('em').textContent = 'DONE'; App.beep(500 + i * 120, .05);
        }
        if (!done) { pct.textContent = '100%'; stg.textContent = 'COMPLETE'; finish(false); }
      })();
    });
  },

  /* ===== FULL-SCREEN TERMINAL COMMAND ANIMATION ===== */
  TERM: {
    help: ['grid', 'MANUAL', 'memuat buku panduan nxsh', '#00f0ff'],
    whoami: ['scan', 'BIOMETRIC SCAN', 'memverifikasi identitas operator', '#3dff8a'],
    tools: ['grid', 'TOOL INDEX', 'mengindeks arsenal', '#00f0ff'],
    open: ['boot', 'LOAD MODULE', 'menyuntikkan modul ke memori', '#00f0ff'],
    run: ['boot', 'EXECUTE', 'menjalankan payload', '#ff2bd6'],
    go: ['warp', 'NAVIGATE', 'melompat ke sektor', '#8b5cff'],
    date: ['scan', 'TIME SYNC', 'sinkronisasi jam atom', '#ffb800'],
    echo: ['glitch', 'ECHO', 'memantulkan sinyal', '#00f0ff'],
    calc: ['boot', 'COMPUTE', 'mengalokasikan core prosesor', '#3dff8a'],
    ip: ['scan', 'TRACE ROUTE', 'melacak jalur paket', '#00f0ff'],
    low: ['glitch', 'POWER MODE', 'mengatur ulang daya render', '#ffb800'],
    matrix: ['matrix', 'MATRIX', 'membuka kode sumber realitas', '#3dff8a'],
    neofetch: ['grid', 'SYSTEM INFO', 'mengumpulkan spesifikasi node', '#ff2bd6'],
    history: ['boot', 'ACCESS LOGS', 'membaca jejak perintah', '#8b5cff'],
    users: ['scan', 'DATABASE', 'query tabel operator', '#ffb800'],
    clear: ['warp', 'PURGE', 'menghapus buffer layar', '#ff2bd6'],
    logout: ['alert', 'TERMINATING', 'menutup sesi terenkripsi', '#ff3b5c'],
    chat: ['scan', 'UPLINK', 'menghubungkan kanal global', '#ff2bd6'],
    games: ['grid', 'ARCADE', 'menyalakan mesin game', '#8b5cff'],
    play: ['warp', 'GAME START', 'memuat level', '#3dff8a'],
    sudo: ['scan', 'ROOT AUTH', 'meminta hak akses root', '#ff2bd6'],
    hack: ['alert', 'BREACH', 'mempersiapkan serangan', '#ff3b5c'],
    weather: ['radar', 'SAT LINK', 'menyadap satelit cuaca', '#00f0ff'],
    dns: ['radar', 'DNS RESOLVE', 'menanyakan root nameserver', '#8b5cff'],
    ping: ['pulse', 'ICMP PULSE', 'mengirim gelombang paket', '#3dff8a'],
    uptime: ['pulse', 'VITALS', 'membaca detak sistem', '#ff2bd6'],
    timer: ['pulse', 'COUNTDOWN', 'mengunci jam hitung mundur', '#ffb800'],
    hash: ['vault', 'DIGEST', 'menggiling blok kriptografi', '#ff2bd6'],
    pass: ['vault', 'KEYGEN', 'menempa kunci acak', '#3dff8a'],
    b64: ['cube', 'TRANSCODE', 'mengubah format bit', '#00f0ff'],
    dice: ['cube', 'RNG ROLL', 'melempar dadu kuantum', '#ffb800'],
    coin: ['cube', 'COIN FLIP', 'memutar koin entropi', '#ffb800'],
    uuid: ['orbit', 'UUID FORGE', 'mencetak identitas unik', '#8b5cff'],
    color: ['prism', 'SPECTRUM', 'membiaskan cahaya', '#ff2bd6'],
    boot: ['boot', 'NXSH ONLINE', 'menyalakan shell terenkripsi', '#00f0ff'],
    '?': ['alert', 'UNKNOWN COMMAND', 'perintah tidak dikenali', '#ff3b5c'],
    deny: ['alert', 'ACCESS DENIED', 'izin ditolak', '#ff3b5c'],
  },
  term(cmd, line, low, isSkip) {
    const [v, title, sub, col] = FX.TERM[cmd] || FX.TERM['?'];
    const dur = low ? 380 : v === 'alert' ? 1000 : 1250;
    return new Promise((resolve) => {
      const ov = document.createElement('div');
      ov.className = `tfs v-${v}${low ? ' low' : ''}`; ov.style.setProperty('--c', col); ov.style.setProperty('--dur', dur + 'ms');
      const deco = low ? '' : {
        scan: '<div class="tfs-ring"><i></i><i></i><i></i><b></b></div>',
        grid: `<div class="tfs-hex">${Array.from({ length: 48 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div>`,
        boot: `<div class="tfs-code">${Array.from({ length: 26 }, () => `<div>${FX.hex(4)}:${FX.hex(8)}  ${['mov', 'jmp', 'xor', 'push', 'call', 'lea', 'cmp'][FX.rand(7)]} r${FX.rand(16)}, 0x${FX.hex(6)}</div>`).join('')}</div>`,
        warp: `<div class="tfs-warp">${Array.from({ length: 40 }, (_, i) => `<i style="--a:${i * 9}deg;--d:${(i % 7) * 60}ms"></i>`).join('')}</div>`,
        glitch: '<div class="tfs-bars"><i></i><i></i><i></i><i></i><i></i></div>',
        matrix: '<canvas class="tfs-mx"></canvas>',
        alert: '<div class="tfs-alert"><i></i><i></i></div>',
        radar: `<div class="tfs-radar"><b></b><i></i><i></i><i></i>${Array.from({ length: 7 }, (_, i) => `<u style="--x:${10 + FX.rand(80)}%;--y:${10 + FX.rand(80)}%;--d:${i * 140}ms"></u>`).join('')}</div>`,
        pulse: '<svg class="tfs-ecg" viewBox="0 0 600 120" preserveAspectRatio="none"><path d="M0 60 H140 L160 60 L175 20 L190 100 L205 40 L215 60 H330 L350 60 L365 10 L380 110 L395 35 L405 60 H600"/></svg><div class="tfs-wave"><i></i><i></i><i></i></div>',
        vault: `<div class="tfs-vault"><div class="vd">${Array.from({ length: 12 }, (_, i) => `<i style="--a:${i * 30}deg"></i>`).join('')}</div><div class="vd v2">${Array.from({ length: 8 }, (_, i) => `<i style="--a:${i * 45}deg"></i>`).join('')}</div><b></b></div>`,
        cube: '<div class="tfs-cube"><div class="cb"><i></i><i></i><i></i><i></i><i></i><i></i></div></div>',
        orbit: `<div class="tfs-orbit">${Array.from({ length: 4 }, (_, i) => `<div class="ob" style="--r:${90 + i * 55}px;--s:${1.6 + i * .7}s;--t:${i * 22}deg"><i></i></div>`).join('')}<b></b></div>`,
        prism: `<div class="tfs-prism">${Array.from({ length: 7 }, (_, i) => `<i style="--h:${i * 51};--i:${i}"></i>`).join('')}</div>`,
      }[v];
      ov.innerHTML = `${deco}<div class="tfs-c"><div class="tfs-cmd">&gt; ${String(line).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).slice(0, 60)}</div><h2 class="tfs-t" data-text="${title}">${title}</h2><div class="tfs-s">${sub}<span class="tfs-dots"></span></div><div class="tfs-bar"><i></i></div><div class="tfs-p">0%</div></div><div class="tfs-skip">ESC / klik untuk lewati</div>`;
      document.body.appendChild(ov);
      let raf, done = false; const t0 = performance.now(), pEl = ov.querySelector('.tfs-p'), tEl = ov.querySelector('.tfs-t');
      if (!low && v !== 'alert') FX.scramble(tEl, dur * 0.45);
      let cv, cx, cols, drops;
      if (!low && v === 'matrix') { cv = ov.querySelector('canvas'); cv.width = innerWidth; cv.height = innerHeight; cx = cv.getContext('2d'); cols = Math.ceil(innerWidth / 16); drops = Array.from({ length: cols }, () => Math.random() * -40); }
      const finish = () => { if (done) return; done = true; cancelAnimationFrame(raf); document.removeEventListener('keydown', key); ov.classList.add('out'); setTimeout(() => ov.remove(), low ? 120 : 280); resolve(); };
      const key = (e) => { if (e.key === 'Escape' || (e.ctrlKey && e.key === 'c')) finish(); };
      document.addEventListener('keydown', key); ov.addEventListener('click', finish);
      const tick = () => {
        if (isSkip && isSkip()) return finish();
        const p = Math.min(1, (performance.now() - t0) / dur);
        pEl.textContent = Math.round(p * 100) + '%';
        if (cx) { cx.fillStyle = 'rgba(2,6,17,.18)'; cx.fillRect(0, 0, cv.width, cv.height); cx.fillStyle = col; cx.font = '15px monospace'; for (let i = 0; i < cols; i++) { cx.fillText('アカサタナ01<>/$#'[FX.rand(17)], i * 16, drops[i] * 16); drops[i] = drops[i] * 16 > cv.height && Math.random() > .95 ? 0 : drops[i] + 1; } }
        if (p >= 1) return setTimeout(finish, low ? 40 : 160);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
  },
};
window.FX = FX;
