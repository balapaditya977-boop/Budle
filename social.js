/* NEXCYBER — Live Chat global (backend /api/chat) */
Object.assign(App, {
  unread: 0, chatMsgs: [], chatLast: 0, chatV: null, online: [], muted: [], bans: {}, badwords: [], badges: {}, chatReply: null,

  social() {
    if (this._soc) return; this._soc = 1; this.chatMsgs = []; this.chatLast = 0; this.chatV = null; this.unread = 0;
    const loop = async () => {
      if (!this.user) { this._soc = 0; return; }
      try { await this.chatPull(); } catch (e) { this._chatErr = true; this.chatStatus(); }
      clearTimeout(this._socT); this._socT = setTimeout(loop, this.view === 'chat' && !document.hidden ? 1500 : 5000);
    };
    this._socKick = () => { clearTimeout(this._socT); loop(); };
    loop();
  },

  async chatPull() {
    const u = this.user, q = (k) => encodeURIComponent(k);
    const qs = (since) => `chat?since=${since}&u=${q(u.username)}&n=${q(u.name)}&r=${u.role}&c=${q(u.color)}&view=${this.view}`;
    let d = await Store.api(qs(this.chatLast));
    const first = this.chatV === null;
    if (!first && d.v !== this.chatV) { d = await Store.api(qs(0)); this.chatMsgs = []; this.chatV = d.v; this.chatMsgs = d.msgs; this.chatLast = d.last; this.online = d.online; this.muted = d.muted || []; this.bans = d.bans || {}; this.badwords = d.badwords || []; this.badges = d.badges || {}; this._chatErr = false; if (this.view === 'chat') this.chatRender(true); this.chatStatus(); return; }
    this.chatV = d.v; this.online = d.online; this.muted = d.muted || []; this.bans = d.bans || {}; this.badwords = d.badwords || []; this.badges = d.badges || {}; this._chatErr = false;
    const fresh = d.msgs.filter((m) => m.id > this.chatLast);
    this.chatLast = Math.max(this.chatLast, d.last);
    if (fresh.length) {
      this.chatMsgs.push(...fresh); if (this.chatMsgs.length > 300) this.chatMsgs = this.chatMsgs.slice(-300);
      const others = fresh.filter((m) => m.u !== u.username);
      if (this.view === 'chat') this.chatAppend(fresh);
      else if (!first && others.length) {
        this.unread += others.length; const m = others[others.length - 1];
        const mention = others.some((x) => new RegExp('@' + u.username + '\\b', 'i').test(x.text));
        this.toast(`${mention ? '[mention] ' : ''}${m.n}: ${m.text.slice(0, 60)}`, mention ? 'ok' : 'info'); this.beep(880, .05);
      }
    }
    this.chatStatus();
  },

  chatStatus() {
    const b = $('#chatN'); if (b) { b.hidden = !this.unread; b.textContent = this.unread > 99 ? '99+' : this.unread; }
    if (this.view !== 'chat') return;
    const on = $('#onN'); if (on) on.innerHTML = this._chatErr ? '<span style="color:var(--danger)">offline — mencoba ulang</span>' : `<i class="live"></i>${this.online.length} online`;
    const ol = $('#onl'), olk = JSON.stringify([this.online.map((o) => [o.u, o.n, o.v, o.r]), this.badges, this.muted, Object.keys(this.bans)]); if (ol && ol.dataset.k !== olk && (ol.dataset.k = olk)) ol.innerHTML = this.online.map((o) => `<div class="on-u"><div class="avatar sm" style="background:${esc(o.c)}">${esc((o.n || o.u)[0].toUpperCase())}</div><div class="meta"><b>${esc(o.n)}${this.vBadge(o.u, o.r)}</b><span class="m">@${esc(o.u)} · ${esc(o.v || '-')}</span></div><span class="role ${esc(o.r)}">${esc(o.r)}</span>${this.cTag(o.u)}${this.isOwner() ? `<button class="icon-btn sm" data-badge="${esc(o.u)}" data-r="${esc(o.r)}" title="Centang & tag"><i data-lucide="badge-check"></i></button>` : ''}${this.muted.includes(o.u) ? '<span class="tag r">mute</span>' : ''}${this.bans[o.u] ? '<span class="tag r">ban</span>' : ''}</div>`).join('') || '<p class="m">Tidak ada yang online.</p>';
    const mi = $('#ci'), bn = this.bans[this.user.username], bb = $('#banbar');
    if (mi) { const mt = this.muted.includes(this.user.username); mi.disabled = mt || !!bn; $('#cs') && ($('#cs').disabled = mi.disabled); mi.placeholder = bn ? 'Kamu sedang di-ban dari chat' : mt ? 'Kamu di-mute oleh staff' : 'Ketik pesan... (@username untuk mention)'; }
    if (bb) { bb.hidden = !bn; const k = bn ? bn.until + (bn.word || '') : ''; if (bn && bb.dataset.k !== k) { bb.dataset.k = k; bb.innerHTML = `<i data-lucide="shield-ban"></i><div><b>Kamu di-ban dari chat</b><span>${esc(bn.reason || '')}${bn.word ? ` · kata: "${esc(bn.word)}"` : ''} · dibuka lagi dalam <b class="ban-t" data-u="${bn.until}">${this.banLeft(bn.until)}</b></span></div>`; icons(); } if (!bn) bb.dataset.k = ''; }
    const mp = $('#modp'); if (mp) { const list = Object.entries(this.bans), k = list.map(([u, b]) => u + b.until).join('|') || '-'; if (mp.dataset.k !== k) { mp.dataset.k = k; mp.innerHTML = list.length ? list.map(([u, b]) => `<div class="ban-r"><div class="meta"><b>@${esc(u)}</b><span class="m">${esc(b.reason || '')}${b.word ? ` · "${esc(b.word)}"` : ''}</span><span><span class="ban-t" data-u="${b.until}">${this.banLeft(b.until)}</span> lagi</span></div><button class="btn sm ghost" data-unban="${esc(u)}">Unban</button></div>`).join('') : '<p class="m" style="font-size:13px">Tidak ada user yang di-ban.</p>'; } }
    $$('.ban-t[data-u]').forEach((el) => { el.textContent = this.banLeft(+el.dataset.u); });
  },

  isVerified(u, r) { return r === 'owner' || r === 'admin' || !!(this.badges[u] && this.badges[u].v); },
  vBadge(u, r) { if (!this.isVerified(u, r)) return ''; const t = r === 'owner' ? 'Owner terverifikasi' : r === 'admin' ? 'Admin terverifikasi' : 'Akun terverifikasi';
    return `<span class="vchk${r === 'owner' ? ' gold' : ''}" title="${t}" aria-label="${t}"><svg viewBox="0 0 24 24"><path class="vb" d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.66-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.33 2.19c-1.4-.46-2.91-.2-3.92.81s-1.26 2.52-.8 3.91C2.63 9.33 1.75 10.57 1.75 12s.88 2.67 2.19 3.34c-.46 1.39-.2 2.9.81 3.91s2.52 1.26 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.68-.88 3.34-2.19c1.39.46 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34z"/><path fill="#fff" d="M10.54 16.2l-3.75-3.74 1.41-1.42 2.34 2.35 5.3-5.3 1.41 1.41z"/></svg></span>`; },
  cTag(u) { const b = this.badges[u]; return b && b.tag ? `<span class="ctag g-${esc(b.g || 'neon')}">${esc(b.tag)}</span>` : ''; },
  badgeEdit(u, r) {
    if (!this.isOwner()) return; const cur = this.badges[u] || { v: false, tag: '', g: 'neon' }, auto = r === 'owner' || r === 'admin';
    const G = { neon: 'Neon', sunset: 'Sunset', toxic: 'Toxic', royal: 'Royal', gold: 'Gold', ice: 'Ice', blood: 'Blood' };
    const ov = this.modal(`<div class="modal-h"><i data-lucide="badge-check" style="color:#1d9bf0;width:26px;height:26px"></i><h3>Centang & tag · @${esc(u)}</h3></div>
      <div class="bdg-prev" id="bpv"></div>
      <label class="bdg-sw"><input type="checkbox" id="bv" ${cur.v || auto ? 'checked' : ''} ${auto ? 'disabled' : ''}><span class="bsw"></span><span>Centang biru${auto ? ' <span class="m">(otomatis untuk ' + esc(r) + ')</span>' : ''}</span></label>
      <div class="field"><label>Tag chat (maks 14 huruf, kosongkan untuk hapus)</label><input class="inp" id="bt" maxlength="14" value="${esc(cur.tag || '')}" placeholder="contoh: VIP, DEV, LEGEND"></div>
      <div class="field"><label>Warna gradient</label><div class="bdg-g" id="bg">${Object.entries(G).map(([k, n]) => `<button type="button" class="ctag g-${k}${(cur.g || 'neon') === k ? ' on' : ''}" data-g="${k}">${n}</button>`).join('')}</div></div>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:6px"><button class="btn ghost" data-close>Batal</button><button class="btn" id="bsv"><i data-lucide="save"></i>Simpan</button></div>`, 'sm');
    let g = cur.g || 'neon'; const prev = () => { const old = this.badges[u]; this.badges[u] = { v: $('#bv', ov).checked, tag: $('#bt', ov).value.trim(), g }; $('#bpv', ov).innerHTML = `<div class="mh"><b style="color:var(--cyan)">@${esc(u)}</b>${this.vBadge(u, r)}<span class="role ${esc(r || 'user')}">${esc(r || 'user')}</span>${this.cTag(u)}</div>`; if (old) this.badges[u] = old; else delete this.badges[u]; };
    $('#bg', ov).onclick = (e) => { const b = e.target.closest('[data-g]'); if (!b) return; g = b.dataset.g; $$('#bg .ctag', ov).forEach((x) => x.classList.toggle('on', x === b)); prev(); };
    $('#bv', ov).onchange = prev; $('#bt', ov).oninput = prev; prev();
    $('#bsv', ov).onclick = async () => { const body = { action: 'badge', target: u, v: auto ? false : $('#bv', ov).checked, tag: $('#bt', ov).value.trim(), g };
      try { await Store.api('chat', body); if (!body.v && !body.tag) delete this.badges[u]; else this.badges[u] = { v: body.v, tag: body.tag, g }; this.close(ov); this.toast(`Badge @${u} diperbarui`, 'ok'); this.beep(990, .06); if (this.view === 'chat') { this.chatRender(); $('#onl') && ($('#onl').dataset.k = ''); this.chatStatus(); } this._socKick && this._socKick(); } catch (er) { this.toast(er.message, 'bad'); } };
  },

  banLeft(until) { const s = Math.max(0, until - Date.now() / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h}j ${m}m` : m ? `${m}m ${Math.floor(s % 60)}d` : `${Math.floor(s)}d`; },

  chatHTML(m) {
    if (m.r === 'system') return `<div class="msg sys" data-id="${m.id}"><i data-lucide="shield-alert"></i><span><b>${esc(m.n)}</b> ${esc(m.text)}</span>${this.isStaff() ? '<div class="mact"><button data-del title="Hapus"><i data-lucide="trash-2"></i></button></div>' : ''}</div>`;
    const me = m.u === this.user.username, t = new Date(m.t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    let txt = esc(m.text).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>').replace(/@([a-z0-9_]{2,24})/gi, (s, n) => `<b class="ment ${n.toLowerCase() === this.user.username.toLowerCase() ? 'me' : ''}">@${n}</b>`);
    const rp = m.reply ? this.chatMsgs.find((x) => x.id === m.reply) : null;
    return `<div class="msg ${me ? 'me' : ''} ${new RegExp('@' + this.user.username + '\\b', 'i').test(m.text) && !me ? 'hl' : ''}" data-id="${m.id}">
      <div class="avatar sm" style="background:${esc(m.c)}">${esc((m.n || m.u)[0].toUpperCase())}</div>
      <div class="bub"><div class="mh"><b style="color:${esc(m.c)}">${esc(m.n)}</b>${this.vBadge(m.u, m.r)}<span class="role ${esc(m.r)}">${esc(m.r)}</span>${this.cTag(m.u)}<time>${t}</time></div>
      ${m.reply ? `<div class="rq">↳ ${rp ? `<b>${esc(rp.n)}</b> ${esc(rp.text.slice(0, 70))}` : 'pesan dihapus'}</div>` : ''}
      <div class="mt">${txt}</div>
      <div class="mact"><button data-rep title="Balas"><i data-lucide="reply"></i></button>${this.isStaff() ? `<button data-del title="Hapus"><i data-lucide="trash-2"></i></button>${!me ? `<button data-mute="${esc(m.u)}" title="Mute / unmute"><i data-lucide="mic-off"></i></button><button data-ban="${esc(m.u)}" title="Ban 24 jam"><i data-lucide="shield-ban"></i></button>` : ''}${this.isOwner() ? `<button data-badge="${esc(m.u)}" data-r="${esc(m.r)}" title="Centang biru & tag"><i data-lucide="badge-check"></i></button>` : ''}` : ''}</div></div></div>`;
  },

  chatRender(reset) {
    const cb = $('#cb'); if (!cb) return;
    cb.innerHTML = this.chatMsgs.length ? this.chatMsgs.map((m) => this.chatHTML(m)).join('') : '<div class="chat-empty"><i data-lucide="radio-tower"></i><p>Kanal masih sepi. Kirim pesan pertama.</p></div>';
    icons(); cb.scrollTop = cb.scrollHeight;
  },

  chatAppend(list) {
    const cb = $('#cb'); if (!cb) return; $('.chat-empty', cb)?.remove();
    const near = cb.scrollHeight - cb.scrollTop - cb.clientHeight < 120;
    list.forEach((m) => { if ($(`.msg[data-id="${m.id}"]`, cb)) return; cb.insertAdjacentHTML('beforeend', this.chatHTML(m)); const el = cb.lastElementChild; el.classList.add('pop'); if (m.u !== this.user.username) this.beep(720, .03); });
    icons();
    if (near || list.some((m) => m.u === this.user.username)) cb.scrollTo({ top: cb.scrollHeight, behavior: this.low ? 'auto' : 'smooth' });
    else $('#newp').hidden = false;
  },

  async chatSend(text, reply) {
    text = String(text || '').trim(); if (!text) throw new Error('pesan kosong');
    const u = this.user;
    if (text === '/clear' && this.isStaff()) { await Store.api('chat', { action: 'clear' }); this._socKick && this._socKick(); return; }
    try { await Store.api('chat', { u: u.username, n: u.name, r: u.role, c: u.color, text: text.slice(0, 400), reply: reply || null }); }
    catch (e) { if (/toxic|di-ban/i.test(e.message)) { this._socKick && this._socKick(); if (/toxic/i.test(e.message)) { this.beep(140, .4); document.body.classList.remove('ban-flash'); void document.body.offsetWidth; document.body.classList.add('ban-flash'); } } throw e; }
    this._socKick && this._socKick();
  },

  vChat() {
    this.unread = 0; this.chatStatus();
    $('#view').innerHTML = `<div class="page-h"><div><div class="eyebrow">// kanal global</div><h2>Live Chat</h2><p>Ngobrol real-time dengan semua user yang online. Mention dengan <b class="neon">@username</b>.</p></div></div>
      <div class="chat-wrap">
        <div class="glass chat"><div class="sheen"></div>
          <div class="chat-h"><span class="ch-t"><i data-lucide="hash"></i>global</span><span id="onN" class="m"></span><span style="flex:1"></span>${this.isStaff() ? '<button class="btn sm danger" id="cclr"><i data-lucide="eraser"></i>Bersihkan</button>' : ''}</div>
          <div class="chat-body" id="cb"></div>
          <button class="newp" id="newp" hidden>Pesan baru ↓</button>
          <div class="chat-reply" id="crep" hidden></div>
          <div class="banbar" id="banbar" hidden></div>
          <form class="chat-in" id="cf" autocomplete="off"><input class="inp" id="ci" maxlength="400" placeholder="Ketik pesan... (@username untuk mention)"><span class="cnt m" id="cc">0/400</span><button class="btn" id="cs" aria-label="Kirim"><i data-lucide="send"></i></button></form>
        </div>
        <div class="chat-col"><div class="glass card chat-side"><h3><i data-lucide="users"></i>Online</h3><div id="onl"></div></div>
        ${this.isStaff() ? `<div class="glass card mod-card"><h3><i data-lucide="shield-check"></i>AutoMod</h3><p class="m" style="font-size:12.5px;margin-bottom:10px">Pesan toxic otomatis ditolak dan pengirimnya di-ban 24 jam. Owner tidak terkena filter.</p><div id="modp"></div>${this.isOwner() ? `<label class="m" style="font-size:12px;display:block;margin:12px 0 6px">Kata terlarang tambahan (pisahkan koma)</label><textarea class="inp" id="bw" rows="2" placeholder="contoh: spam, kata1">${esc(this.badwords.join(', '))}</textarea><button class="btn sm" id="bws" style="margin-top:8px"><i data-lucide="save"></i>Simpan</button>` : ''}</div>` : ''}</div>
      </div>`;
    this.chatRender(true); this.chatStatus(); icons();
    const cb = $('#cb'), ci = $('#ci');
    cb.addEventListener('scroll', () => { if (cb.scrollHeight - cb.scrollTop - cb.clientHeight < 60) $('#newp').hidden = true; });
    $('#newp').onclick = () => { cb.scrollTo({ top: cb.scrollHeight, behavior: 'smooth' }); $('#newp').hidden = true; };
    ci.oninput = () => { $('#cc').textContent = `${ci.value.length}/400`; };
    const setReply = (m) => { this.chatReply = m ? m.id : null; const r = $('#crep'); r.hidden = !m; if (m) { r.innerHTML = `<span>↳ membalas <b>${esc(m.n)}</b>: ${esc(m.text.slice(0, 60))}</span><button type="button" class="icon-btn" id="crx"><i data-lucide="x"></i></button>`; icons(); $('#crx').onclick = () => setReply(null); } ci.focus(); };
    cb.onclick = async (e) => {
      const msg = e.target.closest('.msg'); if (!msg) return; const id = +msg.dataset.id, m = this.chatMsgs.find((x) => x.id === id);
      if (e.target.closest('[data-badge]')) { const b = e.target.closest('[data-badge]'); return this.badgeEdit(b.dataset.badge, b.dataset.r); }
      if (e.target.closest('[data-rep]')) setReply(m);
      else if (e.target.closest('[data-del]')) { try { await Store.api('chat', { action: 'delete', id }); msg.classList.add('out'); setTimeout(() => msg.remove(), 250); this._socKick(); } catch (er) { this.toast(er.message, 'bad'); } }
      else if (e.target.closest('[data-ban]')) { const t = e.target.closest('[data-ban]').dataset.ban; if (!(await this.confirm('Ban 24 jam', `@${t} tidak bisa chat dan menyimpan skor selama 24 jam.`, true))) return; try { await Store.api('chat', { action: 'ban', target: t, hours: 24, reason: 'manual oleh ' + this.user.username, by: this.user.username }); this.toast(`@${t} di-ban 24 jam`, 'ok'); this._socKick(); } catch (er) { this.toast(er.message, 'bad'); } }
      else if (e.target.closest('[data-mute]')) { const t = e.target.closest('[data-mute]').dataset.mute; try { const r = await Store.api('chat', { action: 'mute', target: t }); this.muted = r.muted || []; this.toast(`@${t} ${this.muted.includes(t) ? 'di-mute' : 'di-unmute'}`, 'ok'); this._socKick(); } catch (er) { this.toast(er.message, 'bad'); } }
    };
    $('#cf').onsubmit = async (e) => {
      e.preventDefault(); const v = ci.value; if (!v.trim()) return;
      const b = $('#cs'); b.disabled = true;
      try { await this.chatSend(v, this.chatReply); ci.value = ''; ci.oninput(); setReply(null); }
      catch (er) { if (/toxic/i.test(er.message)) { ci.value = ''; ci.oninput(); } this.toast(/429|cepat/i.test(er.message) ? 'Terlalu cepat, tunggu sebentar' : er.message, 'bad'); const f = $('#cf'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); }
      b.disabled = false; ci.focus();
    };
    const cl = $('#cclr'); if (cl) cl.onclick = async () => { if (!(await this.confirm('Bersihkan chat', 'Semua pesan di kanal global akan dihapus untuk semua user.', true))) return; await Store.api('chat', { action: 'clear' }); this._socKick(); this.toast('Chat dibersihkan', 'ok'); };
    $('#onl').onclick = (e) => { const b = e.target.closest('[data-badge]'); if (b) this.badgeEdit(b.dataset.badge, b.dataset.r); };
    const mp = $('#modp'); if (mp) mp.onclick = async (e) => { const b = e.target.closest('[data-unban]'); if (!b) return; try { await Store.api('chat', { action: 'unban', target: b.dataset.unban, by: this.user.username }); this.toast(`@${b.dataset.unban} di-unban`, 'ok'); delete this.bans[b.dataset.unban]; this.chatStatus(); this._socKick(); } catch (er) { this.toast(er.message, 'bad'); } };
    const bws = $('#bws'); if (bws) bws.onclick = async () => { const words = $('#bw').value.split(/[,\n]/).map((w) => w.trim()).filter(Boolean); try { await Store.api('chat', { action: 'badwords', words }); this.toast(`${words.length} kata disimpan`, 'ok'); this._socKick(); } catch (er) { this.toast(er.message, 'bad'); } };
    clearInterval(this._banIv); this._banIv = setInterval(() => { if (this.view !== 'chat') return clearInterval(this._banIv); $$('.ban-t[data-u]').forEach((el) => { el.textContent = this.banLeft(+el.dataset.u); if (+el.dataset.u < Date.now() / 1000) this._socKick(); }); }, 1000);
    this._socKick && this._socKick();
    setTimeout(() => ci.focus(), 50);
  },
});
