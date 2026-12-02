/* NEXCYBER — tool registry (80 working tools) */
const CATS = {
  enc:  { name: 'Encode & Cipher', icon: 'binary' },
  hash: { name: 'Hash & Crypto',   icon: 'fingerprint' },
  gen:  { name: 'Generator',       icon: 'sparkles' },
  net:  { name: 'Network',         icon: 'network' },
  text: { name: 'Text Lab',        icon: 'type' },
  conv: { name: 'Converter',       icon: 'repeat' },
  file: { name: 'File & Media',    icon: 'file-image' },
  util: { name: 'Utility',         icon: 'cpu' },
};
const TOOLS = [];
const add = (o) => TOOLS.push(o);
const ta = (id, label, def = '') => ({ id, label, type: 'textarea', def });
const tx = (id, label, def = '') => ({ id, label, type: 'text', def });
const nm = (id, label, def = 0) => ({ id, label, type: 'number', def });
const sel = (id, label, opts, def) => ({ id, label, type: 'select', opts, def: def ?? opts[0] });
const ck = (id, label, def = false) => ({ id, label, type: 'check', def });
const H = (html) => ({ html });
const e_ = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const kv = (o) => '<dl class="kv">' + Object.entries(o).map(([k, v]) => `<dt>${e_(k)}</dt><dd>${e_(v)}</dd>`).join('') + '</dl>';
const hexOf = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const enc = (s) => new TextEncoder().encode(s);
const digest = async (alg, s) => hexOf(await crypto.subtle.digest(alg, enc(s)));
const b64e = (s) => btoa(String.fromCharCode(...enc(s)));
const b64d = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.trim().replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.trim().length / 4) * 4, '=')), (c) => c.charCodeAt(0)));
const rnd = (n) => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
const pick = (arr) => arr[rnd(arr.length)];
const lines = (s) => s.split(/\r?\n/);

/* ---------- ENCODE & CIPHER ---------- */
add({ id: 'b64', cat: 'enc', icon: 'file-code', name: 'Base64', desc: 'Encode / decode teks Base64 (UTF-8 aman).',
  inputs: [ta('i', 'Input', 'Halo dunia cyber'), sel('m', 'Mode', ['Encode', 'Decode'])],
  run: ({ i, m }) => (m === 'Encode' ? b64e(i) : b64d(i)) });
add({ id: 'b32', cat: 'enc', icon: 'file-digit', name: 'Base32', desc: 'Encode / decode RFC 4648 Base32.',
  inputs: [ta('i', 'Input', 'nexcyber'), sel('m', 'Mode', ['Encode', 'Decode'])],
  run: ({ i, m }) => {
    const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    if (m === 'Encode') { let bits = '', out = ''; for (const b of enc(i)) bits += b.toString(2).padStart(8, '0');
      for (let k = 0; k < bits.length; k += 5) out += A[parseInt(bits.slice(k, k + 5).padEnd(5, '0'), 2)];
      return out.padEnd(Math.ceil(out.length / 8) * 8, '='); }
    let bits = ''; for (const c of i.toUpperCase().replace(/=+$/, '').replace(/\s/g, '')) { const v = A.indexOf(c); if (v < 0) throw Error('Karakter tidak valid: ' + c); bits += v.toString(2).padStart(5, '0'); }
    const bytes = []; for (let k = 0; k + 8 <= bits.length; k += 8) bytes.push(parseInt(bits.slice(k, k + 8), 2));
    return new TextDecoder().decode(new Uint8Array(bytes)); } });
add({ id: 'url', cat: 'enc', icon: 'link', name: 'URL Encoder', desc: 'Percent-encode / decode komponen URL.',
  inputs: [ta('i', 'Input', 'https://site.io/?q=halo dunia&x=1'), sel('m', 'Mode', ['Encode', 'Decode'])],
  run: ({ i, m }) => (m === 'Encode' ? encodeURIComponent(i) : decodeURIComponent(i)) });
add({ id: 'hex', cat: 'enc', icon: 'hash', name: 'Hex Encoder', desc: 'Teks ke hexadecimal dan sebaliknya.',
  inputs: [ta('i', 'Input', 'cyber'), sel('m', 'Mode', ['Encode', 'Decode']), ck('sp', 'Pisahkan dengan spasi', true)],
  run: ({ i, m, sp }) => m === 'Encode' ? [...enc(i)].map((b) => b.toString(16).padStart(2, '0')).join(sp ? ' ' : '')
    : new TextDecoder().decode(new Uint8Array((i.replace(/[^0-9a-f]/gi, '').match(/.{2}/g) || []).map((h) => parseInt(h, 16)))) });
add({ id: 'bin', cat: 'enc', icon: 'binary', name: 'Binary Text', desc: 'Konversi teks ke biner 8-bit.',
  inputs: [ta('i', 'Input', 'Hi'), sel('m', 'Mode', ['Encode', 'Decode'])],
  run: ({ i, m }) => m === 'Encode' ? [...enc(i)].map((b) => b.toString(2).padStart(8, '0')).join(' ')
    : new TextDecoder().decode(new Uint8Array((i.match(/[01]{8}/g) || []).map((b) => parseInt(b, 2)))) });
add({ id: 'rot13', cat: 'enc', icon: 'rotate-cw', name: 'ROT13', desc: 'Cipher substitusi klasik ROT13.',
  inputs: [ta('i', 'Input', 'Hello Hacker')],
  run: ({ i }) => i.replace(/[a-z]/gi, (c) => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode(((c.charCodeAt(0) - b + 13) % 26) + b); }) });
add({ id: 'caesar', cat: 'enc', icon: 'shield', name: 'Caesar Cipher', desc: 'Geser huruf dengan shift tertentu.',
  inputs: [ta('i', 'Input', 'Serang saat fajar'), nm('s', 'Shift', 3), sel('m', 'Mode', ['Encrypt', 'Decrypt']), ck('bf', 'Brute force semua shift')],
  run: ({ i, s, m, bf }) => { const sh = (t, n) => t.replace(/[a-z]/gi, (c) => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode((((c.charCodeAt(0) - b + n) % 26) + 26) % 26 + b); });
    if (bf) return Array.from({ length: 25 }, (_, k) => `[${String(k + 1).padStart(2, '0')}] ${sh(i, -(k + 1))}`).join('\n');
    return sh(i, m === 'Encrypt' ? +s : -s); } });
add({ id: 'vig', cat: 'enc', icon: 'key-round', name: 'Vigenère Cipher', desc: 'Cipher polialfabetik dengan kunci.',
  inputs: [ta('i', 'Input', 'ATTACK AT DAWN'), tx('k', 'Kunci', 'LEMON'), sel('m', 'Mode', ['Encrypt', 'Decrypt'])],
  run: ({ i, k, m }) => { const key = k.toUpperCase().replace(/[^A-Z]/g, ''); if (!key) throw Error('Kunci wajib huruf'); let j = 0;
    return i.replace(/[a-z]/gi, (c) => { const b = c <= 'Z' ? 65 : 97; const sh = key.charCodeAt(j++ % key.length) - 65; const d = m === 'Encrypt' ? sh : -sh;
      return String.fromCharCode((((c.charCodeAt(0) - b + d) % 26) + 26) % 26 + b); }); } });
const MORSE = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.', '.': '.-.-.-', ',': '--..--', '?': '..--..', '!': '-.-.--', '/': '-..-.', '@': '.--.-.' };
add({ id: 'morse', cat: 'enc', icon: 'radio', name: 'Morse Code', desc: 'Teks ↔ kode Morse, plus putar suara.',
  inputs: [ta('i', 'Input', 'SOS HELP'), sel('m', 'Mode', ['Encode', 'Decode']), ck('play', 'Putar audio beep')],
  run: ({ i, m, play }) => { let out;
    if (m === 'Encode') out = i.toUpperCase().split(' ').map((w) => [...w].map((c) => MORSE[c] || '').join(' ')).join(' / ');
    else { const R = Object.fromEntries(Object.entries(MORSE).map(([a, b]) => [b, a])); out = i.trim().split(/\s*\/\s*/).map((w) => w.split(/\s+/).map((c) => R[c] || '').join('')).join(' '); }
    if (play) { const code = m === 'Encode' ? out : i; const ac = new (window.AudioContext || window.webkitAudioContext)(); let t = ac.currentTime + .05; const u = .07;
      for (const c of code) { if (c === '.' || c === '-') { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 680; o.connect(g); g.connect(ac.destination); g.gain.value = .15; o.start(t); const d = c === '.' ? u : u * 3; o.stop(t + d); t += d + u; } else t += u * 2; } }
    return out; } });
add({ id: 'html', cat: 'enc', icon: 'code', name: 'HTML Entities', desc: 'Escape / unescape karakter HTML.',
  inputs: [ta('i', 'Input', '<script>alert("xss")</script>'), sel('m', 'Mode', ['Encode', 'Decode'])],
  run: ({ i, m }) => { if (m === 'Encode') return e_(i); const t = document.createElement('textarea'); t.innerHTML = i; return t.value; } });
add({ id: 'jwt', cat: 'enc', icon: 'ticket', name: 'JWT Decoder', desc: 'Bongkar header & payload JSON Web Token.',
  inputs: [ta('i', 'Token', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMzM3IiwibmFtZSI6Ik5lbyIsInJvbGUiOiJvd25lciIsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjoxOTAwMDAwMDAwfQ.sig')],
  run: ({ i }) => { const [h, p, s] = i.trim().split('.'); if (!p) throw Error('Format JWT tidak valid'); const hd = JSON.parse(b64d(h)), pl = JSON.parse(b64d(p));
    let extra = ''; if (pl.exp) extra += `\n\n// exp : ${new Date(pl.exp * 1000).toLocaleString()} ${pl.exp * 1000 < Date.now() ? '(EXPIRED)' : '(valid)'}`; if (pl.iat) extra += `\n// iat : ${new Date(pl.iat * 1000).toLocaleString()}`;
    return `// HEADER\n${JSON.stringify(hd, null, 2)}\n\n// PAYLOAD\n${JSON.stringify(pl, null, 2)}\n\n// SIGNATURE\n${s || '-'}${extra}`; } });
/* ---------- HASH & CRYPTO ---------- */
[['sha1', 'SHA-1'], ['sha256', 'SHA-256'], ['sha384', 'SHA-384'], ['sha512', 'SHA-512']].forEach(([id, alg]) =>
  add({ id, cat: 'hash', icon: 'fingerprint', name: alg + ' Hash', desc: `Hitung digest ${alg} dari teks.`,
    inputs: [ta('i', 'Input', 'password123'), ck('up', 'Huruf besar')],
    run: async ({ i, up }) => { const h = await digest(alg, i); return up ? h.toUpperCase() : h; } }));
add({ id: 'md5', cat: 'hash', icon: 'fingerprint', name: 'MD5 Hash', desc: 'Digest MD5 128-bit (legacy).',
  inputs: [ta('i', 'Input', 'hello')], run: ({ i }) => md5(i) });
add({ id: 'hmac', cat: 'hash', icon: 'lock-keyhole', name: 'HMAC Generator', desc: 'HMAC SHA-256/512 dengan secret key.',
  inputs: [ta('i', 'Pesan', 'payload data'), tx('k', 'Secret key', 'supersecret'), sel('a', 'Algoritma', ['SHA-256', 'SHA-512', 'SHA-1'])],
  run: async ({ i, k, a }) => { const key = await crypto.subtle.importKey('raw', enc(k), { name: 'HMAC', hash: a }, false, ['sign']); return hexOf(await crypto.subtle.sign('HMAC', key, enc(i))); } });
add({ id: 'crc32', cat: 'hash', icon: 'scan-line', name: 'CRC32 Checksum', desc: 'Checksum CRC32 cepat.',
  inputs: [ta('i', 'Input', 'The quick brown fox')],
  run: ({ i }) => { let c, crc = 0xffffffff; for (const b of enc(i)) { c = (crc ^ b) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; crc = (crc >>> 8) ^ c; } return ((crc ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0'); } });
add({ id: 'hashid', cat: 'hash', icon: 'search-code', name: 'Hash Identifier', desc: 'Tebak jenis hash dari panjang & pola.',
  inputs: [tx('i', 'Hash', '5f4dcc3b5aa765d61d8327deb882cf99')],
  run: ({ i }) => { const h = i.trim(); const out = [];
    if (/^\$2[aby]\$/.test(h)) out.push('bcrypt'); if (/^\$argon2/.test(h)) out.push('Argon2'); if (/^\$6\$/.test(h)) out.push('SHA-512 crypt'); if (/^\$1\$/.test(h)) out.push('MD5 crypt');
    if (/^[a-f0-9]+$/i.test(h)) { const L = { 8: ['CRC32', 'Adler32'], 32: ['MD5', 'NTLM', 'MD4'], 40: ['SHA-1', 'RIPEMD-160'], 56: ['SHA-224'], 64: ['SHA-256', 'SHA3-256', 'BLAKE2s'], 96: ['SHA-384'], 128: ['SHA-512', 'SHA3-512', 'Whirlpool'] }; out.push(...(L[h.length] || [])); }
    if (/^[A-Za-z0-9+/]+=*$/.test(h) && h.length % 4 === 0 && !/^[a-f0-9]+$/i.test(h)) out.push('Base64 (encoded digest?)');
    return `Panjang : ${h.length} karakter\nKandidat: ${out.length ? out.join(', ') : 'Tidak dikenali'}`; } });
const aesKey = async (pw, salt) => crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' }, await crypto.subtle.importKey('raw', enc(pw), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
add({ id: 'aes', cat: 'hash', icon: 'shield-check', name: 'AES-256 Encrypt', desc: 'Enkripsi AES-GCM + PBKDF2 berbasis password.',
  inputs: [ta('i', 'Input', 'Pesan rahasia untuk agen'), tx('p', 'Password', 'kunci-rahasia'), sel('m', 'Mode', ['Encrypt', 'Decrypt'])],
  run: async ({ i, p, m }) => { if (!p) throw Error('Password wajib');
    if (m === 'Encrypt') { const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)); const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(p, salt), enc(i)));
      const all = new Uint8Array([...salt, ...iv, ...ct]); return btoa(String.fromCharCode(...all)); }
    const raw = Uint8Array.from(atob(i.trim()), (c) => c.charCodeAt(0));
    try { const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(16, 28) }, await aesKey(p, raw.slice(0, 16)), raw.slice(28)); return new TextDecoder().decode(pt); }
    catch { throw Error('Password salah atau ciphertext rusak'); } } });
add({ id: 'pwcheck', cat: 'hash', icon: 'shield-alert', name: 'Password Strength', desc: 'Analisis entropi & estimasi waktu crack.',
  inputs: [tx('i', 'Password', 'P@ssw0rd2026')], live: true,
  run: ({ i }) => { let pool = 0; if (/[a-z]/.test(i)) pool += 26; if (/[A-Z]/.test(i)) pool += 26; if (/\d/.test(i)) pool += 10; if (/[^a-zA-Z0-9]/.test(i)) pool += 33;
    const ent = i.length * Math.log2(pool || 1); const secs = Math.pow(2, ent) / 1e10 / 2; const fmt = (s) => s < 1 ? 'instan' : s < 60 ? s.toFixed(0) + ' detik' : s < 3600 ? (s / 60).toFixed(0) + ' menit' : s < 86400 ? (s / 3600).toFixed(0) + ' jam' : s < 3.15e7 ? (s / 86400).toFixed(0) + ' hari' : s < 3.15e10 ? (s / 3.15e7).toFixed(0) + ' tahun' : 'jutaan tahun+';
    const common = /^(password|123456|qwerty|admin|letmein|welcome|iloveyou)/i.test(i); const sc = common ? 5 : Math.min(100, ent / 1.1); const col = sc < 35 ? 'var(--danger)' : sc < 65 ? 'var(--warn)' : 'var(--lime)'; const lbl = sc < 35 ? 'LEMAH' : sc < 65 ? 'SEDANG' : 'KUAT';
    const ck2 = (ok, t) => `<div style="color:${ok ? 'var(--lime)' : 'var(--faint)'}">${ok ? '✔' : '✖'} ${t}</div>`;
    return H(`<div style="font-family:var(--mono)"><b style="color:${col};font-size:18px">${lbl}</b> — ${ent.toFixed(1)} bit entropi<div class="meter"><i style="width:${sc}%;background:${col};box-shadow:0 0 10px ${col}"></i></div>Estimasi brute-force (10 miliar/dtk): <b style="color:var(--cyan)">${fmt(secs)}</b><br><br>${ck2(i.length >= 12, 'Minimal 12 karakter')}${ck2(/[A-Z]/.test(i) && /[a-z]/.test(i), 'Huruf besar & kecil')}${ck2(/\d/.test(i), 'Mengandung angka')}${ck2(/[^a-zA-Z0-9]/.test(i), 'Mengandung simbol')}${ck2(!common, 'Bukan password umum')}</div>`); } });

/* ---------- GENERATORS ---------- */
add({ id: 'pwgen', cat: 'gen', icon: 'key', name: 'Password Generator', desc: 'Password acak kriptografis yang kuat.',
  inputs: [nm('len', 'Panjang', 20), nm('cnt', 'Jumlah', 5), ck('up', 'Huruf besar', true), ck('lo', 'Huruf kecil', true), ck('dg', 'Angka', true), ck('sy', 'Simbol', true), ck('amb', 'Hindari karakter ambigu (0O1lI)')],
  run: ({ len, cnt, up, lo, dg, sy, amb }) => { let cs = (up ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' : '') + (lo ? 'abcdefghijklmnopqrstuvwxyz' : '') + (dg ? '0123456789' : '') + (sy ? '!@#$%^&*()-_=+[]{};:,.<>?' : '');
    if (amb) cs = cs.replace(/[0O1lI]/g, ''); if (!cs) throw Error('Pilih minimal satu set karakter');
    return Array.from({ length: Math.min(100, +cnt || 1) }, () => Array.from({ length: Math.min(256, +len || 16) }, () => cs[rnd(cs.length)]).join('')).join('\n'); } });
const WORDS = 'alpha bravo cyber delta echo falcon ghost hydra ion jade kilo laser matrix neon omega pixel quantum raven sigma titan ultra vector wraith xenon yotta zero byte cipher daemon flux glitch hex kernel lambda nexus orbit proxy root shell token void warp zenith storm nova pulse echo blade frost venom drift spark atlas'.split(' ');
add({ id: 'phrase', cat: 'gen', icon: 'whole-word', name: 'Passphrase Generator', desc: 'Frasa sandi mudah diingat & kuat.',
  inputs: [nm('n', 'Jumlah kata', 5), tx('sep', 'Pemisah', '-'), ck('cap', 'Kapitalisasi', true), ck('num', 'Tambah angka', true)],
  run: ({ n, sep, cap, num }) => Array.from({ length: 5 }, () => { let w = Array.from({ length: Math.min(12, +n || 4) }, () => { const x = pick(WORDS); return cap ? x[0].toUpperCase() + x.slice(1) : x; }).join(sep); return num ? w + sep + rnd(100) : w; }).join('\n') });
add({ id: 'uuid', cat: 'gen', icon: 'fingerprint', name: 'UUID v4', desc: 'Buat UUID acak (RFC 4122).',
  inputs: [nm('n', 'Jumlah', 5), ck('up', 'Huruf besar'), ck('nd', 'Tanpa tanda hubung')],
  run: ({ n, up, nd }) => Array.from({ length: Math.min(200, +n || 1) }, () => { let u = crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = rnd(16); return (c === 'x' ? r : (r & 3) | 8).toString(16); }); if (nd) u = u.replace(/-/g, ''); return up ? u.toUpperCase() : u; }).join('\n') });
add({ id: 'rng', cat: 'gen', icon: 'dices', name: 'Random Number', desc: 'Angka acak kriptografis dalam rentang.',
  inputs: [nm('a', 'Min', 1), nm('b', 'Max', 100), nm('n', 'Jumlah', 10), ck('u', 'Unik (tanpa duplikat)')],
  run: ({ a, b, n, u }) => { a = +a; b = +b; n = +n; if (b < a) throw Error('Max harus ≥ Min'); if (u && n > b - a + 1) throw Error('Rentang terlalu kecil'); const s = new Set(), out = [];
    while (out.length < Math.min(n, 1000)) { const v = a + rnd(b - a + 1); if (u) { if (s.has(v)) continue; s.add(v); } out.push(v); } return out.join(', '); } });
add({ id: 'key', cat: 'gen', icon: 'key-square', name: 'Secret Key Generator', desc: 'Kunci acak untuk API / JWT secret.',
  inputs: [nm('n', 'Byte', 32), sel('f', 'Format', ['Hex', 'Base64', 'Base64URL'])],
  run: ({ n, f }) => { const b = crypto.getRandomValues(new Uint8Array(Math.min(512, +n || 32))); if (f === 'Hex') return hexOf(b); const s = btoa(String.fromCharCode(...b)); return f === 'Base64' ? s : s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); } });
add({ id: 'palette', cat: 'gen', icon: 'palette', name: 'Neon Palette', desc: 'Palet warna acak harmonis. Klik untuk salin.',
  inputs: [sel('m', 'Harmoni', ['Analog', 'Komplemen', 'Triad', 'Acak']), nm('n', 'Jumlah warna', 5)],
  run: ({ m, n }) => { const h0 = rnd(360); n = Math.min(10, Math.max(2, +n)); const hs = Array.from({ length: n }, (_, k) => m === 'Analog' ? h0 + k * 25 : m === 'Komplemen' ? h0 + (k % 2) * 180 + k * 8 : m === 'Triad' ? h0 + (k % 3) * 120 + k * 6 : rnd(360));
    const toHex = (h, s, l) => { l /= 100; const a = s * Math.min(l, 1 - l) / 100; const f = (k) => { const x = (k + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(x - 3, 9 - x, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
    return H('<div class="swatches">' + hs.map((h) => { const c = toHex(h % 360, 85 + rnd(15), 50 + rnd(15)); return `<div class="sw" style="background:${c}" onclick="navigator.clipboard&&navigator.clipboard.writeText('${c}');App.toast('Disalin ${c}','ok')">${c}</div>`; }).join('') + '</div>'); } });
add({ id: 'mac', cat: 'gen', icon: 'router', name: 'MAC Address', desc: 'Generator alamat MAC acak.',
  inputs: [nm('n', 'Jumlah', 5), sel('f', 'Format', ['AA:BB:CC', 'AA-BB-CC', 'AABB.CCDD']), ck('loc', 'Locally administered', true)],
  run: ({ n, f, loc }) => Array.from({ length: Math.min(100, +n || 1) }, () => { const b = [...crypto.getRandomValues(new Uint8Array(6))]; if (loc) b[0] = (b[0] | 2) & 0xfe; const h = b.map((x) => x.toString(16).padStart(2, '0').toUpperCase());
    return f === 'AABB.CCDD' ? (h.slice(0, 2).join('') + '.' + h.slice(2, 4).join('') + '.' + h.slice(4).join('')).toLowerCase() : h.join(f === 'AA:BB:CC' ? ':' : '-'); }).join('\n') });

/* ---------- NETWORK ---------- */
const ip2n = (ip) => { const p = ip.trim().split('.').map(Number); if (p.length !== 4 || p.some((x) => isNaN(x) || x < 0 || x > 255)) throw Error('IPv4 tidak valid'); return ((p[0] << 24) >>> 0) + (p[1] << 16) + (p[2] << 8) + p[3]; };
const n2ip = (n) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
add({ id: 'subnet', cat: 'net', icon: 'network', name: 'Subnet Calculator', desc: 'Hitung network, broadcast, host range CIDR.',
  inputs: [tx('i', 'IP / CIDR', '192.168.10.77/26')],
  run: ({ i }) => { const [ip, c = '24'] = i.split('/'); const cidr = +c; if (cidr < 0 || cidr > 32) throw Error('CIDR 0-32'); const n = ip2n(ip); const mask = cidr ? (0xffffffff << (32 - cidr)) >>> 0 : 0; const net = (n & mask) >>> 0, bc = (net | (~mask >>> 0)) >>> 0;
    const hosts = cidr >= 31 ? 2 ** (32 - cidr) : 2 ** (32 - cidr) - 2; const cls = (n >>> 24) < 128 ? 'A' : (n >>> 24) < 192 ? 'B' : (n >>> 24) < 224 ? 'C' : (n >>> 24) < 240 ? 'D (multicast)' : 'E';
    const priv = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip) ? 'Private' : /^127\./.test(ip) ? 'Loopback' : 'Public';
    return H(kv({ 'Alamat': ip, 'CIDR': '/' + cidr, 'Netmask': n2ip(mask), 'Wildcard': n2ip(~mask >>> 0), 'Network': n2ip(net), 'Broadcast': n2ip(bc), 'Host pertama': n2ip(cidr >= 31 ? net : net + 1), 'Host terakhir': n2ip(cidr >= 31 ? bc : bc - 1), 'Jumlah host': hosts.toLocaleString(), 'Kelas': cls, 'Tipe': priv, 'Biner mask': mask.toString(2).padStart(32, '0').match(/.{8}/g).join('.') })); } });
add({ id: 'ipconv', cat: 'net', icon: 'repeat-2', name: 'IP Converter', desc: 'IPv4 ↔ desimal, hex, biner.',
  inputs: [tx('i', 'IPv4 atau angka desimal', '8.8.8.8')],
  run: ({ i }) => { const n = /^\d+$/.test(i.trim()) ? +i : ip2n(i); return H(kv({ 'Dotted': n2ip(n), 'Desimal': n, 'Hex': '0x' + n.toString(16).toUpperCase().padStart(8, '0'), 'Biner': n.toString(2).padStart(32, '0').match(/.{8}/g).join('.'), 'Oktal': '0' + n.toString(8), 'Reverse DNS': n2ip(n).split('.').reverse().join('.') + '.in-addr.arpa' })); } });
add({ id: 'myip', cat: 'net', icon: 'globe', name: 'My IP & Geo', desc: 'Lihat IP publik & lokasi perkiraan.', inputs: [], auto: true,
  run: async () => { try { const r = await fetch('https://ipapi.co/json/'); const d = await r.json(); if (d.error) throw 0; return H(kv({ 'IP': d.ip, 'Kota': d.city, 'Region': d.region, 'Negara': `${d.country_name} (${d.country})`, 'ISP / Org': d.org, 'ASN': d.asn, 'Timezone': d.timezone, 'Koordinat': `${d.latitude}, ${d.longitude}` })); }
    catch { const r = await fetch('https://api.ipify.org?format=json'); const d = await r.json(); return H(kv({ 'IP': d.ip, 'Catatan': 'Data geo tidak tersedia' })); } } });
add({ id: 'dns', cat: 'net', icon: 'server', name: 'DNS Lookup', desc: 'Query DNS via DNS-over-HTTPS Cloudflare.',
  inputs: [tx('d', 'Domain', 'perplexity.ai'), sel('t', 'Tipe record', ['A', 'AAAA', 'MX', 'TXT', 'NS', 'CNAME', 'SOA'])],
  run: async ({ d, t }) => { const r = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(d.trim())}&type=${t}`, { headers: { accept: 'application/dns-json' } }); const j = await r.json();
    if (!j.Answer) return `Tidak ada record ${t} untuk ${d} (status ${j.Status})`; return j.Answer.map((a) => `${a.name.padEnd(28)} TTL ${String(a.TTL).padEnd(6)} ${a.data}`).join('\n'); } });
add({ id: 'ua', cat: 'net', icon: 'monitor-smartphone', name: 'User-Agent Parser', desc: 'Bongkar string User-Agent.',
  inputs: [ta('i', 'User-Agent', navigator.userAgent)],
  run: ({ i }) => { const b = /Edg\/([\d.]+)/.exec(i) ? ['Edge', RegExp.$1] : /OPR\/([\d.]+)/.exec(i) ? ['Opera', RegExp.$1] : /Chrome\/([\d.]+)/.exec(i) ? ['Chrome', RegExp.$1] : /Firefox\/([\d.]+)/.exec(i) ? ['Firefox', RegExp.$1] : /Version\/([\d.]+).*Safari/.exec(i) ? ['Safari', RegExp.$1] : ['Unknown', '-'];
    const os = /Windows NT 10/.test(i) ? 'Windows 10/11' : /Windows/.test(i) ? 'Windows' : /Android ([\d.]+)/.exec(i) ? 'Android ' + RegExp.$1 : /iPhone OS ([\d_]+)/.exec(i) ? 'iOS ' + RegExp.$1.replace(/_/g, '.') : /Mac OS X ([\d_]+)/.exec(i) ? 'macOS ' + RegExp.$1.replace(/_/g, '.') : /Linux/.test(i) ? 'Linux' : 'Unknown';
    return H(kv({ 'Browser': b[0], 'Versi': b[1], 'OS': os, 'Engine': /Gecko\/\d/.test(i) ? 'Gecko' : /AppleWebKit/.test(i) ? (/Chrome/.test(i) ? 'Blink' : 'WebKit') : '-', 'Perangkat': /Mobi|Android|iPhone/.test(i) ? 'Mobile' : /iPad|Tablet/.test(i) ? 'Tablet' : 'Desktop', 'Bot?': /bot|crawl|spider/i.test(i) ? 'Ya' : 'Tidak' })); } });
add({ id: 'urlp', cat: 'net', icon: 'link-2', name: 'URL Parser', desc: 'Pecah URL jadi komponen & parameter.',
  inputs: [tx('i', 'URL', 'https://user:pw@api.site.io:8443/v1/users?id=42&sort=desc#top')],
  run: ({ i }) => { const u = new URL(i); const o = { 'Protokol': u.protocol, 'Username': u.username || '-', 'Password': u.password || '-', 'Host': u.hostname, 'Port': u.port || '(default)', 'Path': u.pathname, 'Hash': u.hash || '-', 'Origin': u.origin }; for (const [k, v] of u.searchParams) o['?' + k] = v; return H(kv(o)); } });
const PORTS = { 20: 'FTP data', 21: 'FTP control', 22: 'SSH / SFTP', 23: 'Telnet', 25: 'SMTP', 53: 'DNS', 67: 'DHCP server', 68: 'DHCP client', 69: 'TFTP', 80: 'HTTP', 110: 'POP3', 119: 'NNTP', 123: 'NTP', 135: 'MS RPC', 137: 'NetBIOS', 139: 'NetBIOS session', 143: 'IMAP', 161: 'SNMP', 389: 'LDAP', 443: 'HTTPS', 445: 'SMB', 465: 'SMTPS', 514: 'Syslog', 587: 'SMTP submission', 636: 'LDAPS', 993: 'IMAPS', 995: 'POP3S', 1080: 'SOCKS proxy', 1194: 'OpenVPN', 1433: 'MS SQL', 1521: 'Oracle DB', 1883: 'MQTT', 2049: 'NFS', 2375: 'Docker API', 3000: 'Dev server', 3306: 'MySQL', 3389: 'RDP', 5060: 'SIP', 5432: 'PostgreSQL', 5900: 'VNC', 6379: 'Redis', 6443: 'Kubernetes API', 8080: 'HTTP alt / proxy', 8443: 'HTTPS alt', 9000: 'PHP-FPM / SonarQube', 9200: 'Elasticsearch', 11211: 'Memcached', 25565: 'Minecraft', 27017: 'MongoDB', 51820: 'WireGuard' };
add({ id: 'ports', cat: 'net', icon: 'plug', name: 'Port Reference', desc: 'Cari port umum berdasarkan nomor / nama.',
  inputs: [tx('q', 'Cari (nomor atau nama)', 'sql')], live: true,
  run: ({ q }) => { const r = Object.entries(PORTS).filter(([p, n]) => !q || p === q.trim() || n.toLowerCase().includes(q.toLowerCase())); return r.length ? r.map(([p, n]) => `${p.padStart(5)}  →  ${n}`).join('\n') : 'Tidak ditemukan'; } });
const HTTP = { 100: 'Continue', 101: 'Switching Protocols', 200: 'OK', 201: 'Created', 202: 'Accepted', 204: 'No Content', 206: 'Partial Content', 301: 'Moved Permanently', 302: 'Found', 304: 'Not Modified', 307: 'Temporary Redirect', 308: 'Permanent Redirect', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 408: 'Request Timeout', 409: 'Conflict', 410: 'Gone', 413: 'Payload Too Large', 415: 'Unsupported Media Type', 418: "I'm a teapot", 422: 'Unprocessable Entity', 429: 'Too Many Requests', 500: 'Internal Server Error', 501: 'Not Implemented', 502: 'Bad Gateway', 503: 'Service Unavailable', 504: 'Gateway Timeout' };
add({ id: 'http', cat: 'net', icon: 'file-warning', name: 'HTTP Status Codes', desc: 'Referensi cepat kode status HTTP.',
  inputs: [tx('q', 'Cari', '4')], live: true,
  run: ({ q }) => Object.entries(HTTP).filter(([c, n]) => !q || c.startsWith(q.trim()) || n.toLowerCase().includes(q.toLowerCase())).map(([c, n]) => `${c}  ${n}`).join('\n') || 'Tidak ditemukan' });
add({ id: 'ping', cat: 'net', icon: 'activity', name: 'Latency Test', desc: 'Ukur latensi HTTP ke beberapa endpoint.',
  inputs: [ta('h', 'Host (satu per baris)', 'https://www.google.com\nhttps://cloudflare.com\nhttps://github.com'), nm('n', 'Percobaan', 3)],
  run: async ({ h, n }) => { const out = []; for (const host of lines(h).filter(Boolean)) { const t = []; for (let k = 0; k < Math.min(10, +n || 1); k++) { const s = performance.now(); try { await fetch(host.trim() + '/favicon.ico?_=' + Math.random(), { mode: 'no-cors', cache: 'no-store' }); t.push(performance.now() - s); } catch { t.push(NaN); } }
    const ok = t.filter((x) => !isNaN(x)); out.push(`${host.padEnd(28)} ${ok.length ? `avg ${(ok.reduce((a, b) => a + b, 0) / ok.length).toFixed(0)}ms  min ${Math.min(...ok).toFixed(0)}ms  max ${Math.max(...ok).toFixed(0)}ms` : 'TIMEOUT / BLOCKED'}`); } return out.join('\n'); } });
add({ id: 'extract', cat: 'net', icon: 'scan-search', name: 'OSINT Extractor', desc: 'Ekstrak email, URL, IP, telepon dari teks.',
  inputs: [ta('i', 'Teks sumber', 'Kontak admin@corp.id atau ops@mail.test, server 10.0.0.12 & 203.0.113.5, web https://corp.id/login telp +62 812-3456-7890')],
  run: ({ i }) => { const g = (re) => [...new Set(i.match(re) || [])]; const E = g(/[\w.+-]+@[\w-]+\.[\w.-]+/g), U = g(/https?:\/\/[^\s"'<>]+/g), I = g(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g), P = g(/\+?\d[\d\s-]{8,}\d/g), Hh = g(/#\w+/g);
    return `[EMAIL] (${E.length})\n${E.join('\n') || '-'}\n\n[URL] (${U.length})\n${U.join('\n') || '-'}\n\n[IPv4] (${I.length})\n${I.join('\n') || '-'}\n\n[TELEPON] (${P.length})\n${P.join('\n') || '-'}\n\n[HASHTAG] (${Hh.length})\n${Hh.join('\n') || '-'}`; } });

/* ---------- TEXT LAB ---------- */
add({ id: 'count', cat: 'text', icon: 'letter-text', name: 'Word Counter', desc: 'Hitung karakter, kata, baris & waktu baca.',
  inputs: [ta('i', 'Teks', 'Ketik atau tempel teks di sini untuk dianalisis secara real-time.')], live: true,
  run: ({ i }) => { const w = i.trim() ? i.trim().split(/\s+/).length : 0; return H(kv({ 'Karakter': i.length, 'Tanpa spasi': i.replace(/\s/g, '').length, 'Kata': w, 'Kalimat': (i.match(/[.!?]+(\s|$)/g) || []).length, 'Baris': i ? lines(i).length : 0, 'Paragraf': i.split(/\n\s*\n/).filter((x) => x.trim()).length, 'Byte (UTF-8)': enc(i).length, 'Waktu baca': Math.max(1, Math.ceil(w / 200)) + ' menit' })); } });
add({ id: 'case', cat: 'text', icon: 'case-sensitive', name: 'Case Converter', desc: 'UPPER, lower, Title, camel, snake, kebab.',
  inputs: [tx('i', 'Teks', 'nex cyber control panel')], live: true,
  run: ({ i }) => { const w = i.replace(/([a-z])([A-Z])/g, '$1 $2').split(/[\s_\-]+/).filter(Boolean).map((x) => x.toLowerCase()); const T = (x) => x[0].toUpperCase() + x.slice(1);
    return `UPPER     ${i.toUpperCase()}\nlower     ${i.toLowerCase()}\nTitle     ${w.map(T).join(' ')}\nSentence  ${i ? i[0].toUpperCase() + i.slice(1).toLowerCase() : ''}\ncamel     ${w.map((x, k) => (k ? T(x) : x)).join('')}\nPascal    ${w.map(T).join('')}\nsnake     ${w.join('_')}\nkebab     ${w.join('-')}\nCONSTANT  ${w.join('_').toUpperCase()}\ndot       ${w.join('.')}\naLtErNaTe ${[...i].map((c, k) => (k % 2 ? c.toUpperCase() : c.toLowerCase())).join('')}`; } });
add({ id: 'dedup', cat: 'text', icon: 'list-x', name: 'Remove Duplicates', desc: 'Hapus baris duplikat & baris kosong.',
  inputs: [ta('i', 'Teks', 'apple\nbanana\napple\n\ncherry\nbanana'), ck('ci', 'Abaikan huruf besar/kecil'), ck('em', 'Hapus baris kosong', true), ck('tr', 'Trim spasi', true)],
  run: ({ i, ci, em, tr }) => { const s = new Set(); const r = lines(i).map((l) => (tr ? l.trim() : l)).filter((l) => { if (em && !l) return false; const k = ci ? l.toLowerCase() : l; if (s.has(k)) return false; s.add(k); return true; }); return r.join('\n'); } });
add({ id: 'sort', cat: 'text', icon: 'arrow-down-a-z', name: 'Sort Lines', desc: 'Urutkan, acak, atau balik baris.',
  inputs: [ta('i', 'Teks', 'zeta\nalpha\n10\n2\ngamma'), sel('m', 'Mode', ['A → Z', 'Z → A', 'Numerik ↑', 'Numerik ↓', 'Panjang ↑', 'Acak'])],
  run: ({ i, m }) => { const L = lines(i); const c = new Intl.Collator(undefined, { numeric: true }); const f = { 'A → Z': (a, b) => c.compare(a, b), 'Z → A': (a, b) => c.compare(b, a), 'Numerik ↑': (a, b) => parseFloat(a) - parseFloat(b), 'Numerik ↓': (a, b) => parseFloat(b) - parseFloat(a), 'Panjang ↑': (a, b) => a.length - b.length };
    if (m === 'Acak') { for (let k = L.length - 1; k > 0; k--) { const j = rnd(k + 1); [L[k], L[j]] = [L[j], L[k]]; } return L.join('\n'); } return L.sort(f[m]).join('\n'); } });
add({ id: 'replace', cat: 'text', icon: 'replace', name: 'Find & Replace', desc: 'Cari dan ganti teks, mendukung regex.',
  inputs: [ta('i', 'Teks', 'server-01 online\nserver-02 offline\nserver-03 online'), tx('f', 'Cari', 'online'), tx('r', 'Ganti dengan', 'ACTIVE'), ck('re', 'Gunakan regex'), ck('ci', 'Case-insensitive')],
  run: ({ i, f, r, re, ci }) => { if (!f) return i; const p = re ? f : f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); return i.replace(new RegExp(p, 'g' + (ci ? 'i' : '')), r); } });
add({ id: 'regex', cat: 'text', icon: 'regex', name: 'Regex Tester', desc: 'Uji regex dengan highlight & grup.',
  inputs: [tx('p', 'Pola', '(\\d{1,3}\\.){3}\\d{1,3}'), tx('fl', 'Flags', 'g'), ta('t', 'Teks uji', 'Gateway 192.168.1.1, DNS 8.8.8.8, invalid 999.x')], live: true,
  run: ({ p, fl, t }) => { const re = new RegExp(p, fl.includes('g') ? fl : fl + 'g'); const m = [...t.matchAll(re)]; let last = 0, hl = '';
    for (const x of m) { hl += e_(t.slice(last, x.index)) + '<mark>' + e_(x[0]) + '</mark>'; last = x.index + x[0].length; if (!x[0].length) re.lastIndex++; } hl += e_(t.slice(last));
    return H(`<div style="font-family:var(--mono);font-size:13px"><div style="color:var(--cyan);margin-bottom:8px">${m.length} match ditemukan</div><div style="white-space:pre-wrap;line-height:1.8">${hl}</div>${m.length ? '<hr style="border-color:var(--line);margin:12px 0">' + m.slice(0, 50).map((x, k) => `<div>#${k + 1} <b>${e_(x[0])}</b> @${x.index}${x.length > 1 ? ' grup: ' + x.slice(1).map((g) => e_(g ?? '∅')).join(', ') : ''}</div>`).join('') : ''}</div>`); } });
add({ id: 'diff', cat: 'text', icon: 'git-compare', name: 'Text Diff', desc: 'Bandingkan dua teks per baris.',
  inputs: [ta('a', 'Teks A (lama)', 'host=localhost\nport=8080\ndebug=true'), ta('b', 'Teks B (baru)', 'host=0.0.0.0\nport=8080\ndebug=false\nssl=on')],
  run: ({ a, b }) => { const A = lines(a), B = lines(b); const dp = Array.from({ length: A.length + 1 }, () => new Array(B.length + 1).fill(0));
    for (let x = A.length - 1; x >= 0; x--) for (let y = B.length - 1; y >= 0; y--) dp[x][y] = A[x] === B[y] ? dp[x + 1][y + 1] + 1 : Math.max(dp[x + 1][y], dp[x][y + 1]);
    let x = 0, y = 0, out = [], add_ = 0, del = 0; while (x < A.length || y < B.length) { if (x < A.length && y < B.length && A[x] === B[y]) { out.push(`<div class="m">  ${e_(A[x])}</div>`); x++; y++; } else if (y < B.length && (x >= A.length || dp[x][y + 1] >= dp[x + 1][y])) { out.push(`<div class="diff-a">+ ${e_(B[y])}</div>`); y++; add_++; } else { out.push(`<div class="diff-d">- ${e_(A[x])}</div>`); x++; del++; } }
    return H(`<div style="font-family:var(--mono);font-size:13px"><div style="margin-bottom:8px"><span class="diff-a">+${add_} ditambah</span> · <span style="color:var(--danger)">-${del} dihapus</span></div>${out.join('')}</div>`); } });
add({ id: 'slug', cat: 'text', icon: 'link', name: 'Slugify', desc: 'Ubah judul jadi URL slug bersih.',
  inputs: [tx('i', 'Judul', 'Cara Mengamankan Server Linux di 2026!'), tx('s', 'Pemisah', '-')], live: true,
  run: ({ i, s }) => i.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, s || '-').replace(new RegExp(`^\\${s || '-'}+|\\${s || '-'}+$`, 'g'), '') });
add({ id: 'json', cat: 'text', icon: 'braces', name: 'JSON Formatter', desc: 'Format, minify & validasi JSON.',
  inputs: [ta('i', 'JSON', '{"user":"neo","roles":["owner","admin"],"active":true,"meta":{"level":99}}'), sel('m', 'Mode', ['Pretty (2 spasi)', 'Pretty (4 spasi)', 'Minify', 'Sort keys'])],
  run: ({ i, m }) => { let o; try { o = JSON.parse(i); } catch (err) { throw Error('JSON tidak valid: ' + err.message); } const sortK = (v) => Array.isArray(v) ? v.map(sortK) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortK(v[k])])) : v;
    return m === 'Minify' ? JSON.stringify(o) : m === 'Sort keys' ? JSON.stringify(sortK(o), null, 2) : JSON.stringify(o, null, m.includes('4') ? 4 : 2); } });
add({ id: 'json2csv', cat: 'text', icon: 'table', name: 'JSON ↔ CSV', desc: 'Konversi array JSON ke CSV & balik.',
  inputs: [ta('i', 'Input', '[{"name":"neo","role":"owner"},{"name":"trinity","role":"admin"}]'), sel('m', 'Mode', ['JSON → CSV', 'CSV → JSON'])],
  run: ({ i, m }) => { const q = (v) => { const s = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    if (m === 'JSON → CSV') { const a = JSON.parse(i); if (!Array.isArray(a)) throw Error('Butuh array of object'); const k = [...new Set(a.flatMap(Object.keys))]; return [k.join(','), ...a.map((r) => k.map((x) => q(r[x])).join(','))].join('\n'); }
    const rows = lines(i.trim()).map((l) => { const r = []; let c = '', inq = false; for (let k = 0; k < l.length; k++) { const ch = l[k]; if (inq) { if (ch === '"' && l[k + 1] === '"') { c += '"'; k++; } else if (ch === '"') inq = false; else c += ch; } else if (ch === '"') inq = true; else if (ch === ',') { r.push(c); c = ''; } else c += ch; } r.push(c); return r; });
    const [h, ...d] = rows; return JSON.stringify(d.map((r) => Object.fromEntries(h.map((k, x) => [k, r[x] ?? '']))), null, 2); } });
add({ id: 'minify', cat: 'text', icon: 'minimize-2', name: 'Code Minifier', desc: 'Minify CSS / JS / HTML sederhana.',
  inputs: [ta('i', 'Kode', '.panel {\n  color: #0ff;   /* neon */\n  padding: 12px ;\n}\n'), sel('t', 'Bahasa', ['CSS', 'JS', 'HTML'])],
  run: ({ i, t }) => { let s = i; if (t === 'HTML') s = s.replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ');
    else { s = s.replace(/\/\*[\s\S]*?\*\//g, ''); if (t === 'JS') s = s.replace(/(^|[^:"'])\/\/.*$/gm, '$1'); s = s.replace(/\s+/g, ' ').replace(/\s*([{}();,:=+\-*/<>])\s*/g, '$1').replace(/;}/g, '}'); }
    const out = s.trim(); return `${out}\n\n// ${i.length} → ${out.length} byte (hemat ${i.length ? Math.round((1 - out.length / i.length) * 100) : 0}%)`; } });
add({ id: 'unicode', cat: 'text', icon: 'languages', name: 'Unicode Inspector', desc: 'Lihat code point tiap karakter.',
  inputs: [tx('i', 'Teks', 'Hé⚡🔥')], live: true,
  run: ({ i }) => [...i].map((c) => `'${c}'  U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}  dec ${c.codePointAt(0)}  utf8 ${[...enc(c)].map((b) => b.toString(16).padStart(2, '0')).join(' ')}`).join('\n') });

/* ---------- CONVERTERS ---------- */
add({ id: 'base', cat: 'conv', icon: 'calculator', name: 'Number Base', desc: 'Konversi biner, oktal, desimal, hex.',
  inputs: [tx('v', 'Nilai', '255'), sel('f', 'Dari basis', ['10', '2', '8', '16', '36'])], live: true,
  run: ({ v, f }) => { const n = BigInt.asUintN(128, [...v.trim().toLowerCase()].reduce((a, c) => { const d = parseInt(c, +f); if (isNaN(d)) throw Error('Digit tidak valid untuk basis ' + f); return a * BigInt(f) + BigInt(d); }, 0n));
    return `BIN  ${n.toString(2)}\nOCT  ${n.toString(8)}\nDEC  ${n.toString(10)}\nHEX  ${n.toString(16).toUpperCase()}\nB36  ${n.toString(36)}`; } });
add({ id: 'ts', cat: 'conv', icon: 'clock', name: 'Unix Timestamp', desc: 'Epoch ↔ tanggal yang bisa dibaca.',
  inputs: [tx('v', 'Timestamp / tanggal (kosong = sekarang)', '')], live: true,
  run: ({ v }) => { let d; const s = v.trim(); if (!s) d = new Date(); else if (/^\d+$/.test(s)) d = new Date(s.length > 11 ? +s : +s * 1000); else d = new Date(s); if (isNaN(d)) throw Error('Format tidak dikenali');
    const diff = (Date.now() - d) / 1000; const rel = Math.abs(diff) < 60 ? 'baru saja' : Math.abs(diff) < 3600 ? Math.round(diff / 60) + ' menit' : Math.abs(diff) < 86400 ? Math.round(diff / 3600) + ' jam' : Math.round(diff / 86400) + ' hari';
    return H(kv({ 'Unix (detik)': Math.floor(d / 1000), 'Unix (ms)': +d, 'ISO 8601': d.toISOString(), 'Lokal': d.toLocaleString('id-ID'), 'UTC': d.toUTCString(), 'Relatif': diff >= 0 ? rel + ' lalu' : rel.replace('-', '') + ' lagi', 'Hari ke-': Math.ceil((d - new Date(d.getFullYear(), 0, 1)) / 864e5) })); } });
add({ id: 'color', cat: 'conv', icon: 'pipette', name: 'Color Converter', desc: 'HEX ↔ RGB ↔ HSL dengan preview.',
  inputs: [tx('v', 'Warna (hex / rgb)', '#00f0ff')], live: true,
  run: ({ v }) => { let r, g, b; const s = v.trim(); let m;
    if ((m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s))) { let h = m[1]; if (h.length === 3) h = [...h].map((c) => c + c).join(''); [r, g, b] = h.match(/../g).map((x) => parseInt(x, 16)); }
    else if ((m = /(\d+)\D+(\d+)\D+(\d+)/.exec(s))) [r, g, b] = m.slice(1, 4).map(Number); else throw Error('Format warna tidak dikenali');
    const R = r / 255, G = g / 255, B = b / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B), l = (mx + mn) / 2, d = mx - mn; let hh = 0, ss = 0;
    if (d) { ss = d / (1 - Math.abs(2 * l - 1)); hh = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4; hh = Math.round(hh * 60 + 360) % 360; }
    const hex = '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join(''); const lum = 0.2126 * R + 0.7152 * G + 0.0722 * B;
    return H(`<div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap"><div style="width:90px;height:90px;border-radius:16px;background:${hex};box-shadow:0 0 30px ${hex}"></div>${kv({ 'HEX': hex.toUpperCase(), 'RGB': `rgb(${r}, ${g}, ${b})`, 'HSL': `hsl(${hh}, ${Math.round(ss * 100)}%, ${Math.round(l * 100)}%)`, 'CMYK': mx ? `${[1 - R / mx, 1 - G / mx, 1 - B / mx, 1 - mx].map((x) => Math.round(x * 100) + '%').join(', ')}` : '0, 0, 0, 100%', 'Luminance': lum.toFixed(3), 'Teks ideal': lum > .5 ? 'Hitam' : 'Putih' })}</div>`); } });
add({ id: 'bytes', cat: 'conv', icon: 'hard-drive', name: 'Data Size', desc: 'Konversi B, KB, MB, GB, TB (SI & biner).',
  inputs: [nm('v', 'Nilai', 1), sel('u', 'Satuan', ['B', 'KB', 'MB', 'GB', 'TB', 'KiB', 'MiB', 'GiB', 'TiB', 'bit', 'Mbit'])], live: true,
  run: ({ v, u }) => { const F = { B: 1, KB: 1e3, MB: 1e6, GB: 1e9, TB: 1e12, KiB: 1024, MiB: 1024 ** 2, GiB: 1024 ** 3, TiB: 1024 ** 4, bit: 1 / 8, Mbit: 1e6 / 8 }; const b = +v * F[u]; return Object.entries(F).map(([k, f]) => `${k.padEnd(5)} ${(b / f).toLocaleString('en', { maximumFractionDigits: 6 })}`).join('\n'); } });
add({ id: 'currency', cat: 'conv', icon: 'banknote', name: 'Currency (live)', desc: 'Kurs mata uang terkini.',
  inputs: [nm('v', 'Jumlah', 100), sel('f', 'Dari', ['USD', 'IDR', 'EUR', 'JPY', 'SGD', 'MYR', 'GBP', 'CNY'])],
  run: async ({ v, f }) => { const r = await fetch('https://open.er-api.com/v6/latest/' + f); const d = await r.json(); if (d.result !== 'success') throw Error('Gagal memuat kurs'); return ['USD', 'IDR', 'EUR', 'JPY', 'SGD', 'MYR', 'GBP', 'CNY', 'AUD', 'KRW'].map((c) => `${c}  ${(+v * d.rates[c]).toLocaleString('id-ID', { maximumFractionDigits: 2 })}`).join('\n') + `\n\n// update: ${d.time_last_update_utc}`; } });

/* ---------- UTILITY ---------- */
add({ id: 'calc', cat: 'util', icon: 'calculator', name: 'Scientific Calc', desc: 'Kalkulator ekspresi: sin, cos, sqrt, ^, pi.',
  inputs: [tx('e', 'Ekspresi', 'sqrt(144) + 2^10 * sin(pi/2)')], live: true,
  run: ({ e }) => { const s = e.replace(/\^/g, '**').replace(/\bpi\b/gi, 'PI').replace(/\be\b/g, 'E'); if (/[^0-9+\-*/%().,\sA-Za-z]/.test(s)) throw Error('Karakter tidak diizinkan');
    const ok = ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sqrt', 'cbrt', 'log', 'log10', 'log2', 'abs', 'floor', 'ceil', 'round', 'exp', 'pow', 'min', 'max', 'PI', 'E'];
    for (const w of s.match(/[A-Za-z]+\d*/g) || []) if (!ok.includes(w)) throw Error('Fungsi tidak dikenal: ' + w);
    const r = Function('M', `with(M){return (${s})}`)(Math); return `= ${r}`; } });
add({ id: 'device', cat: 'util', icon: 'smartphone', name: 'Device Fingerprint', desc: 'Info browser, layar & hardware.', inputs: [], auto: true,
  run: async () => { const c = document.createElement('canvas'), gl = c.getContext('webgl'); let gpu = '-'; if (gl) { const x = gl.getExtension('WEBGL_debug_renderer_info'); gpu = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); }
    const fp = await digest('SHA-256', [navigator.userAgent, screen.width, screen.height, screen.colorDepth, navigator.language, Intl.DateTimeFormat().resolvedOptions().timeZone, navigator.hardwareConcurrency, gpu].join('|'));
    return H(kv({ 'Fingerprint': fp.slice(0, 32), 'Platform': navigator.platform || '-', 'Bahasa': navigator.languages?.join(', ') || navigator.language, 'Timezone': Intl.DateTimeFormat().resolvedOptions().timeZone, 'CPU core': navigator.hardwareConcurrency || '-', 'RAM (perkiraan)': navigator.deviceMemory ? navigator.deviceMemory + ' GB' : '-', 'GPU': gpu, 'Layar': `${screen.width}×${screen.height} @${devicePixelRatio}x`, 'Viewport': `${innerWidth}×${innerHeight}`, 'Color depth': screen.colorDepth + '-bit', 'Touch': 'ontouchstart' in window ? 'Ya' : 'Tidak', 'Cookies': navigator.cookieEnabled ? 'Aktif' : 'Mati', 'Online': navigator.onLine ? 'Ya' : 'Tidak', 'Koneksi': navigator.connection ? `${navigator.connection.effectiveType} ~${navigator.connection.downlink}Mbps` : '-' })); } });
add({ id: 'speed', cat: 'util', icon: 'gauge', name: 'Speed Test', desc: 'Uji kecepatan unduh perkiraan.', inputs: [],
  run: async () => { const url = 'https://speed.cloudflare.com/__down?bytes=5000000'; const s = performance.now(); const r = await fetch(url, { cache: 'no-store' }); const b = await r.arrayBuffer(); const t = (performance.now() - s) / 1000; const mbps = (b.byteLength * 8 / t / 1e6);
    return H(`<div style="text-align:center;padding:10px"><div style="font-size:52px;font-weight:700;font-family:var(--mono)" class="neon">${mbps.toFixed(1)}</div><div style="color:var(--muted)">Mbps download · ${(b.byteLength / 1e6).toFixed(1)} MB dalam ${t.toFixed(2)} dtk</div></div>`); } });
add({ id: 'qr', cat: 'util', icon: 'qr-code', name: 'QR Code Generator', desc: 'Buat QR code dari teks / URL.',
  inputs: [tx('i', 'Teks / URL', 'https://perplexity.ai'), nm('s', 'Ukuran px', 220)],
  run: ({ i, s }) => { const sz = Math.min(600, Math.max(100, +s)); const src = `https://api.qrserver.com/v1/create-qr-code/?size=${sz}x${sz}&color=00f0ff&bgcolor=05070d&data=${encodeURIComponent(i)}`; return H(`<div style="text-align:center"><img src="${src}" width="${sz}" height="${sz}" alt="QR code" style="border-radius:14px;box-shadow:0 0 30px rgba(0,240,255,.3);max-width:100%;height:auto"><div style="margin-top:10px"><a href="${src}" target="_blank" rel="noopener">Buka gambar QR</a></div></div>`); } });
/* ---------- MD5 (compact) ---------- */
function md5(str) {
  const k = [], s = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21]; for (let i = 0; i < 64; i++) k[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0;
  const b = Array.from(str instanceof Uint8Array ? str : enc(str)), L = b.length * 8; b.push(0x80); while (b.length % 64 !== 56) b.push(0); for (let i = 0; i < 8; i++) b.push(i < 4 ? (L >>> (8 * i)) & 255 : 0);
  let [a0, b0, c0, d0] = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476];
  for (let o = 0; o < b.length; o += 64) { const M = []; for (let i = 0; i < 16; i++) M[i] = b[o + i * 4] | (b[o + i * 4 + 1] << 8) | (b[o + i * 4 + 2] << 16) | (b[o + i * 4 + 3] << 24);
    let A = a0, B = b0, C = c0, D = d0; for (let i = 0; i < 64; i++) { let F, g; if (i < 16) { F = (B & C) | (~B & D); g = i; } else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; } else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; } else { F = C ^ (B | ~D); g = (7 * i) % 16; }
      F = (F + A + k[i] + M[g]) | 0; A = D; D = C; C = B; const sh = s[(i >> 4) * 4 + (i % 4)]; B = (B + ((F << sh) | (F >>> (32 - sh)))) | 0; }
    a0 = (a0 + A) | 0; b0 = (b0 + B) | 0; c0 = (c0 + C) | 0; d0 = (d0 + D) | 0; }
  return [a0, b0, c0, d0].map((x) => [0, 8, 16, 24].map((sh) => ((x >>> sh) & 255).toString(16).padStart(2, '0')).join('')).join('');
}
