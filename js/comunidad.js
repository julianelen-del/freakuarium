window.Pecera = window.Pecera || {};

(function() {
  const SUPABASE_CFG = {
    url: 'https://rkmgnyspkgwfosqhusxp.supabase.co',
    anonKey: 'sb_publishable_WVBt3cyVcXxPs_vCBTHyyg_kDw0BBPC'
  };
  const BAD_WORDS = ['puto', 'puta', 'mierda', 'boludo', 'pelotudo', 'idiota', 'estupido', 'imbecil', 'matar', 'muerte', 'suicid', 'violar', 'nazi', 'fuck', 'shit', 'bitch', 'kill', 'idiot', 'asshole', 'moron'];
  const mutedUsers = new Set();
  const CHAT_KEY = 'pecera_chat_log_v1';
  const bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('pecera_mutante_chat') : null;

  let clientId = '';
  try {
    clientId = sessionStorage.getItem('pecera_client_id') || '';
    if (!clientId) {
      clientId = 'c_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
      sessionStorage.setItem('pecera_client_id', clientId);
    }
  } catch { clientId = 'c_' + Math.random().toString(36).slice(2, 10); }

  let chatLog = [];
  try { chatLog = JSON.parse(localStorage.getItem(CHAT_KEY) || '[]'); } catch {}
  if (!chatLog.length) chatLog = [{ room: 'global', user: 'Sistema', text: '¡Bienvenido al chat de Freakuarium! Respeto mutante.' }];

  const urlSala = new URLSearchParams(location.search).get('sala');
  let currentRoom = urlSala ? 'privada' : 'personal', modalRoom = urlSala ? 'privada' : 'global';
  let roomCode = urlSala || 'arrecife-1', roomRule = 'peaceful', lastChatMs = 0, pollTimer = null, roomSyncTimer = null;
  let lastPostalUrl = '', directorMode = false, recorder = null, recChunks = [], recCanvas = null, recCtx = null, onlineErr = '', salasErr = '';
  const remotePeers = new Map();

  function activeRoomId() {
    const r = currentRoom !== 'personal' ? currentRoom : modalRoom;
    if (r === 'privada') return 'priv_' + (roomCode || 'arrecife-1').toLowerCase().replace(/[^a-z0-9-_]/g, '');
    return 'global';
  }
  function normalizeText(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, ''); }
  function escHtml(s) { return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function filterMessage(raw) {
    const clean = (raw || '').trim().slice(0, 140);
    if (!clean) return { ok: false, reason: 'empty' };
    const norm = normalizeText(clean);
    for (const w of BAD_WORDS) if (norm.includes(w)) return { ok: false, reason: 'blocked' };
    return { ok: true, text: clean };
  }
  function saveChatLocal() { try { localStorage.setItem(CHAT_KEY, JSON.stringify(chatLog.slice(-60))); } catch {} }

  function pruneRemotePeers() {
    const now = Date.now();
    for (const [cid, peer] of remotePeers.entries()) {
      if (now - peer.ts > 26000 || peer.room !== activeRoomId()) remotePeers.delete(cid);
    }
  }

  function getRemoteFishesSnapshot() {
    if (currentRoom === 'personal') return [];
    pruneRemotePeers();
    const peers = Array.from(remotePeers.entries()).filter(([cid, p]) => cid !== clientId && Array.isArray(p.fishes) && p.fishes.length);
    if (!peers.length) return [];
    const maxTotal = 6;
    const perPeer = peers.length === 1 ? 4 : Math.max(2, Math.floor(maxTotal / peers.length));
    const out = [];
    for (const [cid, peer] of peers) {
      let count = 0;
      for (const f of peer.fishes) {
        if (!f || !f.genome) continue;
        out.push(Object.assign({}, f, {
          remoteKey: `${cid}__${f.id || f.name}`,
          owner: peer.owner || 'Amigo'
        }));
        count++;
        if (count >= perPeer || out.length >= maxTotal) break;
      }
      if (out.length >= maxTotal) break;
    }
    return out;
  }

  function getRoomBadgeInfo() {
    pruneRemotePeers();
    return {
      active: currentRoom !== 'personal',
      roomType: currentRoom,
      roomCode: (roomCode || 'arrecife-1').trim(),
      peerCount: 1 + remotePeers.size,
      err: salasErr
    };
  }

  function renderChat(customStatus) {
    const box = document.getElementById('soc-chat-log'), st = document.getElementById('soc-status');
    const code = (roomCode || 'arrecife-1').trim();
    pruneRemotePeers();
    const nPeers = 1 + remotePeers.size;
    if (st) st.textContent = customStatus || onlineErr || salasErr || (modalRoom === 'privada'
      ? `🟢 Sala Privada "${code}" en vivo · 👥 ${nPeers} pecera(s) nadando juntas · Tocá 🔗 Copiar Invitación o 🏠 Salir de Sala.`
      : `🟢 Sala Pública Global en vivo · 👥 ${nPeers} pecera(s) nadando juntas · Cerrá con ✕ para mirar la pecera o 🏠 Salir de Sala.`);
    if (!box) return;
    const rid = activeRoomId();
    const list = chatLog.filter(m => (!m.room || m.room === rid || m.room === 'all') && !mutedUsers.has(m.user));
    const emptyMsg = modalRoom === 'privada'
      ? `Sala privada "${escHtml(code)}" lista. Para invitar amigos: 1) Escribí arriba el nombre de sala que quieras · 2) Tocá "🔗 Copiar Invitación" y mandalo por WhatsApp/Discord · 3) ¡Escribí acá!`
      : `Sala vacía. ¡Escribí el primer mensaje!`;
    box.innerHTML = list.length ? list.map(m => {
      const arg = encodeURIComponent(m.user);
      return `<div class="chat-msg"><b>${escHtml(m.user)}:</b> ${escHtml(m.text)} ${m.user !== 'Sistema' ? `<button class="mini-btn" onclick="Pecera.Comunidad.muteUser(decodeURIComponent('${arg}'))" title="Silenciar">🔇</button><button class="mini-btn" onclick="Pecera.Comunidad.reportMsg(decodeURIComponent('${arg}'))" title="Reportar">🚩</button>` : ''}</div>`;
    }).join('') : `<div style="opacity:0.75;line-height:1.35">${emptyMsg}</div>`;
    box.scrollTop = box.scrollHeight;
  }

  if (bc) bc.onmessage = e => {
    const d = e.data;
    if (!d) return;
    if (d.type === 'room_sync' && d.clientId && d.clientId !== clientId && d.room === activeRoomId() && currentRoom !== 'personal') {
      remotePeers.set(d.clientId, { room: d.room, owner: d.owner, fishes: d.fishes || [], ts: Date.now() });
      return;
    }
    if (d.type === 'room_leave' && d.clientId) {
      remotePeers.delete(d.clientId);
      return;
    }
    if (d.user && d.text) {
      chatLog.push(d); if (chatLog.length > 60) chatLog.shift(); saveChatLocal(); renderChat();
    }
  };

  function sbHeaders(extra) {
    return Object.assign({ apikey: SUPABASE_CFG.anonKey, Authorization: 'Bearer ' + SUPABASE_CFG.anonKey }, extra || {});
  }

  async function syncRoomOnce() {
    if (currentRoom === 'personal') return;
    const room = activeRoomId();
    const owner = (document.getElementById('soc-nick')?.value || '').trim() || (Pecera.API?.getCreator?.() || 'Jugador');
    const localStates = Pecera.API?.getLocalFishStates ? Pecera.API.getLocalFishStates() : [];
    const rowId = `${room}__${clientId}`;

    if (bc) bc.postMessage({ type: 'room_sync', id: rowId, room, clientId, owner, fishes: localStates });

    if (!SUPABASE_CFG.url || !SUPABASE_CFG.anonKey) return;
    try {
      const upRes = await fetch(`${SUPABASE_CFG.url}/rest/v1/pecera_salas?on_conflict=id`, {
        method: 'POST',
        headers: sbHeaders({ 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }),
        body: JSON.stringify({ id: rowId, room, client_id: clientId, owner, fishes: localStates, updated_at: new Date().toISOString() })
      });
      if (!upRes.ok) {
        salasErr = upRes.status === 404
          ? '⚠️ Falta crear la tabla pecera_salas en Supabase (andando solo entre pestañas locales)'
          : `⚠️ Error pecera_salas (${upRes.status})`;
        return;
      }
      const cutoff = new Date(Date.now() - 25000).toISOString();
      const getRes = await fetch(`${SUPABASE_CFG.url}/rest/v1/pecera_salas?room=eq.${encodeURIComponent(room)}&updated_at=gt.${encodeURIComponent(cutoff)}&order=updated_at.desc&limit=12`, { headers: sbHeaders() });
      if (!getRes.ok) return;
      salasErr = '';
      const rows = await getRes.json();
      if (Array.isArray(rows)) {
        const seen = new Set();
        for (const r of rows) {
          if (!r || r.client_id === clientId) continue;
          seen.add(r.client_id);
          remotePeers.set(r.client_id, { room: r.room, owner: r.owner || 'Amigo', fishes: Array.isArray(r.fishes) ? r.fishes : [], ts: Date.now() });
        }
        for (const cid of Array.from(remotePeers.keys())) {
          if (!seen.has(cid)) {
            const existing = remotePeers.get(cid);
            if (existing && Date.now() - existing.ts > 6000) remotePeers.delete(cid);
          }
        }
      }
    } catch {}
  }

  function removeSelfFromRoom(keepalive = false) {
    const room = activeRoomId();
    const rowId = `${room}__${clientId}`;
    if (bc) bc.postMessage({ type: 'room_leave', id: rowId, room, clientId });
    if (SUPABASE_CFG.url && SUPABASE_CFG.anonKey) {
      fetch(`${SUPABASE_CFG.url}/rest/v1/pecera_salas?id=eq.${encodeURIComponent(rowId)}`, {
        method: 'DELETE',
        headers: sbHeaders({ Prefer: 'return=minimal' }),
        keepalive
      }).catch(() => {});
    }
  }

  function startRoomSync() {
    clearInterval(roomSyncTimer);
    if (currentRoom === 'personal') return;
    syncRoomOnce();
    roomSyncTimer = setInterval(syncRoomOnce, 1800);
  }

  function stopRoomSync() {
    clearInterval(roomSyncTimer);
    roomSyncTimer = null;
    removeSelfFromRoom(false);
    remotePeers.clear();
    salasErr = '';
  }

  window.addEventListener('pagehide', () => { if (currentRoom !== 'personal') removeSelfFromRoom(true); });
  if (currentRoom !== 'personal') startRoomSync();

  async function pollSupabase() {
    if (!SUPABASE_CFG.url || !SUPABASE_CFG.anonKey) return;
    try {
      const res = await fetch(`${SUPABASE_CFG.url}/rest/v1/pecera_chat?room=eq.${encodeURIComponent(activeRoomId())}&order=id.desc&limit=35`, { headers: sbHeaders() });
      if (!res.ok) {
        onlineErr = res.status === 404 ? '⚠️ Falta crear la tabla pecera_chat en SQL Editor de Supabase' : `⚠️ Error Supabase (${res.status})`;
        renderChat(); return;
      }
      onlineErr = '';
      const rows = await res.json();
      if (Array.isArray(rows)) { chatLog = rows.reverse().map(r => ({ room: r.room, user: r.author, text: r.text })); renderChat(); }
    } catch {
      onlineErr = '⚠️ Sin conexión con Supabase (modo local)'; renderChat();
    }
  }

  function isImgClean(img) {
    if (!img || !img.complete || img.naturalWidth === 0) return false;
    try { const t = document.createElement('canvas'); t.width = 1; t.height = 1; const x = t.getContext('2d'); x.drawImage(img, 0, 0, 1, 1); t.toDataURL(); return true; }
    catch { return false; }
  }

  function paintFrameTo(ctx, withBg, withStamp) {
    const { canvas, glassCanvas, bgImgEl } = Pecera.API.getRenderNodes();
    const g = ctx.createLinearGradient(0, 0, 0, 540); g.addColorStop(0, '#4d8277'); g.addColorStop(1, '#1e3833');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 960, 540);
    if (withBg && isImgClean(bgImgEl)) ctx.drawImage(bgImgEl, 0, 0, 960, 540);
    ctx.drawImage(canvas, 0, 0, 960, 540);
    if (glassCanvas.style.display !== 'none') ctx.drawImage(glassCanvas, 0, 0, 960, 540);
    if (withStamp) {
      ctx.strokeStyle = '#0b0d0a'; ctx.lineWidth = 10; ctx.strokeRect(5, 5, 950, 530);
      ctx.fillStyle = '#ffd34e'; ctx.strokeStyle = '#0b0d0a'; ctx.lineWidth = 5;
      ctx.font = 'bold 30px Bangers, sans-serif'; ctx.strokeText('FREAKUARIUM 3D', 20, 518); ctx.fillText('FREAKUARIUM 3D', 20, 518);
    }
  }

  function takePostal() {
    if (!Pecera.API) return;
    if (Pecera.API.renderFrame) Pecera.API.renderFrame();
    const { bgImgEl } = Pecera.API.getRenderNodes(), cleanBg = isImgClean(bgImgEl);
    const out = document.createElement('canvas'); out.width = 960; out.height = 540;
    paintFrameTo(out.getContext('2d'), cleanBg, true);
    lastPostalUrl = out.toDataURL('image/png');
    document.getElementById('postal-title').textContent = Pecera.t('postalTitle');
    document.getElementById('postal-dl').textContent = Pecera.t('postalDownload');
    document.getElementById('postal-img').src = lastPostalUrl;
    const note = document.getElementById('postal-note'); note.textContent = Pecera.t('postalLocalNote'); note.style.display = cleanBg ? 'none' : 'block';
    document.getElementById('postal-modal').classList.add('open');
  }

  function toggleDirector() {
    directorMode = !directorMode;
    document.body.classList.toggle('director', directorMode);
    const pill = document.getElementById('rec-pill');
    if (pill) pill.style.display = directorMode ? 'block' : 'none';
    if (directorMode) {
      recChunks = [];
      if (!recCanvas) { recCanvas = document.createElement('canvas'); recCanvas.width = 960; recCanvas.height = 540; recCtx = recCanvas.getContext('2d'); }
      updateDirectorFrame();
      try {
        const stream = recCanvas.captureStream(60);
        const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(m => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) || '';
        recorder = mime ? new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4000000 }) : new MediaRecorder(stream);
        recorder.ondataavailable = e => { if (e.data && e.data.size > 0) recChunks.push(e.data); };
        recorder.onstop = () => {
          if (!recChunks.length) return;
          const url = URL.createObjectURL(new Blob(recChunks, { type: mime || 'video/webm' }));
          const a = document.createElement('a'); a.href = url; a.download = 'trailer_freakuarium_60fps.webm'; a.click();
          setTimeout(() => URL.revokeObjectURL(url), 5000);
        };
        recorder.start(200);
      } catch { recorder = null; }
    } else if (recorder && recorder.state !== 'inactive') {
      try { if (recorder.state === 'recording') recorder.requestData(); } catch {}
      recorder.stop();
    }
  }

  function updateDirectorFrame() {
    if (!directorMode || !recCtx || !Pecera.API) return;
    if (Pecera.API.renderFrame) Pecera.API.renderFrame();
    paintFrameTo(recCtx, true, false);
  }

  function refreshMsgDropdown() { if (Pecera.API) document.getElementById('msg-fish-sel').innerHTML = Pecera.API.getFishes().map((f, i) => `<option value="${i}">${f.name}</option>`).join(''); }
  function maybeRemoveAfterExport(idx) { const chk = document.getElementById('msg-move-out'); if (chk?.checked && Pecera.API?.removeFish && Pecera.API.getFishes().length > 1) { Pecera.API.removeFish(idx); refreshMsgDropdown(); } }

  function buildWhatsAppFishMessage(f, note, code) {
    const cleanNote = (note || '').trim();
    const gameUrl = location.protocol.startsWith('http') ? `${location.origin}${location.pathname}` : '';
    if (Pecera.lang === 'en') {
      return [
        `🐠 *I transferred a fish to you from Freakuarium!*`,
        `🐟 Creature: *${f.name}*`,
        cleanNote ? `💌 Note: "${cleanNote}"` : '',
        ``,
        `📲 *How to receive it in your tank:*`,
        `1. Open Freakuarium${gameUrl ? ': ' + gameUrl : ''}`,
        `2. Click *"📥 Receive Fish"*`,
        `3. Paste *this entire message* and click *"📥 Add to My Tank"*`,
        ``,
        `🔑 Fish code:`,
        code
      ].filter(Boolean).join('\n');
    }
    return [
      `🐠 *¡Te transferí un pez desde Freakuarium!*`,
      `🐟 Criatura: *${f.name}*`,
      cleanNote ? `💌 Mensaje: "${cleanNote}"` : '',
      ``,
      `📲 *Cómo recibirlo en tu pecera:*`,
      `1. Entrá a Freakuarium${gameUrl ? ': ' + gameUrl : ''}`,
      `2. Tocá el botón *"📥 Recibir Pez"*`,
      `3. Pegá *todo este mensaje entero* y tocá *"📥 Meter en mi Pecera"*`,
      ``,
      `🔑 Código del pez:`,
      code
    ].filter(Boolean).join('\n');
  }

  function extractFishCodeFromInput(raw) {
    const txt = (raw || '').trim();
    if (!txt) return '';
    const m = txt.match(/PM3D:\S+/);
    return m ? m[0] : txt;
  }

  Pecera.Comunidad = {
    SUPABASE_CFG,
    isPeacefulRule: () => currentRoom !== 'personal' && roomRule === 'peaceful',
    isCollective: () => currentRoom !== 'personal',
    getRemoteFishesSnapshot,
    getRoomBadgeInfo,
    closeSplash: () => { Pecera.Audio?.unlock?.(); document.getElementById('splash-modal').classList.remove('open'); },
    openHelp: () => {
      document.getElementById('help-title').textContent = Pecera.t('helpTitle');
      document.getElementById('help-body').innerHTML = Pecera.t('helpHtml');
      Pecera.AyudaIA?.refreshLang?.();
      document.getElementById('help-modal').classList.add('open');
    },
    closeHelp: () => document.getElementById('help-modal').classList.remove('open'),
    openLoadModal: () => {
      document.getElementById('save-title').textContent = Pecera.t('loadTitle'); document.getElementById('save-local-btn').textContent = Pecera.t('loadLocalBtn');
      document.getElementById('save-dl-btn').textContent = Pecera.t('saveFileBtn'); document.getElementById('save-up-lbl').textContent = Pecera.t('loadFileBtn');
      document.getElementById('save-modal').classList.add('open');
    },
    closeLoadModal: () => document.getElementById('save-modal').classList.remove('open'),
    reloadLocalSave: () => location.reload(),
    downloadSaveFile: () => { if (Pecera.API) Pecera.Guardado.saveNow(Pecera.API); const raw = localStorage.getItem('pecera_mutante_save_v1'); if (!raw) return; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' })); a.download = 'freakuarium_partida.json'; a.click(); },
    importSaveFile: e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = ev => { try { const obj = JSON.parse(ev.target.result); if (obj && Array.isArray(obj.fishes)) { localStorage.setItem('pecera_mutante_save_v1', JSON.stringify(obj)); location.reload(); } } catch {} }; r.readAsText(f); },
    openMessenger: (tab = 'send') => {
      if (!Pecera.API) return;
      const isRecv = tab === 'receive';
      document.getElementById('msg-title').textContent = Pecera.t(isRecv ? 'msgRecvTitle' : 'msgTitle');
      const sendP = document.getElementById('msg-send-panel'); if (sendP) sendP.style.display = isRecv ? 'none' : 'flex';
      const recvP = document.getElementById('msg-recv-panel'); if (recvP) recvP.style.display = isRecv ? 'flex' : 'none';
      if (!isRecv) refreshMsgDropdown();
      document.getElementById('msg-move-lbl').textContent = Pecera.t('msgMoveOut');
      document.getElementById('msg-feedback').textContent = '';
      document.getElementById('msg-code-out').value = '';
      document.getElementById('msg-modal').classList.add('open');
      if (isRecv) setTimeout(() => document.getElementById('msg-code-in')?.focus(), 40);
    },
    closeMessenger: () => document.getElementById('msg-modal').classList.remove('open'),
    copyFishCode: () => {
      const idx = Number(document.getElementById('msg-fish-sel').value), f = Pecera.API.getFishes()[idx];
      if (!f) return;
      const note = document.getElementById('msg-note').value;
      const code = Pecera.Guardado.encodeFishCode(Pecera.Guardado.exportFishPayload(f, note, Pecera.API.getCreator()));
      const fullMsg = buildWhatsAppFishMessage(f, note, code);
      const out = document.getElementById('msg-code-out');
      out.value = fullMsg; out.select();
      navigator.clipboard?.writeText(fullMsg);
      document.getElementById('msg-feedback').textContent = Pecera.t('msgCopied');
      maybeRemoveAfterExport(idx);
    },
    sendFishWhatsApp: () => {
      const idx = Number(document.getElementById('msg-fish-sel').value), f = Pecera.API.getFishes()[idx];
      if (!f) return;
      const note = document.getElementById('msg-note').value;
      const code = Pecera.Guardado.encodeFishCode(Pecera.Guardado.exportFishPayload(f, note, Pecera.API.getCreator()));
      const fullMsg = buildWhatsAppFishMessage(f, note, code);
      const out = document.getElementById('msg-code-out');
      out.value = fullMsg;
      navigator.clipboard?.writeText(fullMsg);
      window.open(`https://wa.me/?text=${encodeURIComponent(fullMsg)}`, '_blank', 'noopener');
      document.getElementById('msg-feedback').textContent = Pecera.t('msgWaOpened');
      maybeRemoveAfterExport(idx);
    },
    downloadFishFile: () => {
      const idx = Number(document.getElementById('msg-fish-sel').value), f = Pecera.API.getFishes()[idx];
      if (!f) return;
      const p = Pecera.Guardado.exportFishPayload(f, document.getElementById('msg-note').value, Pecera.API.getCreator());
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' })); a.download = `${f.name}_transferencia.json`; a.click();
      maybeRemoveAfterExport(idx);
    },
    importFromText: () => {
      const fb = document.getElementById('msg-feedback');
      if (Pecera.API && Pecera.API.getFishes().length >= Pecera.Vida.MAX_POPULATION) {
        if (fb) fb.textContent = Pecera.t('msgFullTank');
        return;
      }
      const extracted = extractFishCodeFromInput(document.getElementById('msg-code-in').value);
      const pez = Pecera.Guardado.parseFishImport(extracted);
      if (pez && Pecera.API) {
        Pecera.API.importMessengerFish(pez);
        document.getElementById('msg-code-in').value = '';
        Pecera.Comunidad.closeMessenger();
      } else if (fb) {
        fb.textContent = Pecera.t('msgBadCode');
      }
    },
    importFromFile: e => {
      const f = e.target.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = ev => {
        const pez = Pecera.Guardado.parseFishImport(ev.target.result);
        if (pez && Pecera.API) { Pecera.API.importMessengerFish(pez); Pecera.Comunidad.closeMessenger(); }
        else { const fb = document.getElementById('msg-feedback'); if (fb) fb.textContent = Pecera.t('msgBadCode'); }
      };
      r.readAsText(f);
    },
    setNick: val => {
      const v = (val || '').trim().slice(0, 18);
      if (v) try { localStorage.setItem('pecera_creator', v); } catch {}
    },
    openSocial: () => {
      if (currentRoom === 'personal') { currentRoom = modalRoom; startRoomSync(); }
      const es = Pecera.lang !== 'en';
      const nickLbl = document.getElementById('soc-nick-lbl');
      if (nickLbl) nickLbl.textContent = es ? '👤 Tu nombre (podés cambiarlo):' : '👤 Your name (editable):';
      const nickEl = document.getElementById('soc-nick');
      if (nickEl) {
        nickEl.placeholder = Pecera.t('creatorDefault');
        nickEl.title = es ? 'Escribí tu nombre o apodo para el chat' : 'Type your chat name or nickname';
        if (!nickEl.value.trim()) nickEl.value = Pecera.API ? Pecera.API.getCreator() : Pecera.t('creatorDefault');
      }
      document.getElementById('soc-room-sel').value = modalRoom; document.getElementById('soc-room-code').value = roomCode;
      document.getElementById('soc-room-code').style.display = modalRoom === 'privada' ? 'inline-block' : 'none';
      document.getElementById('soc-invite-btn').style.display = modalRoom === 'privada' ? 'inline-flex' : 'none';
      document.getElementById('social-modal').classList.add('open');
      renderChat(); pollSupabase(); clearInterval(pollTimer); pollTimer = setInterval(pollSupabase, 3000);
    },
    closeSocial: () => { document.getElementById('social-modal').classList.remove('open'); clearInterval(pollTimer); },
    leaveRoom: () => { stopRoomSync(); currentRoom = 'personal'; Pecera.Comunidad.closeSocial(); },
    setRoom: r => {
      removeSelfFromRoom(false);
      remotePeers.clear();
      modalRoom = r; currentRoom = r;
      document.getElementById('soc-room-code').style.display = r === 'privada' ? 'inline-block' : 'none';
      document.getElementById('soc-invite-btn').style.display = r === 'privada' ? 'inline-flex' : 'none';
      startRoomSync();
      renderChat(); pollSupabase();
    },
    setRoomCode: c => {
      removeSelfFromRoom(false);
      remotePeers.clear();
      roomCode = c;
      startRoomSync();
      renderChat(); pollSupabase();
    },
    copyInvite: () => {
      const code = (roomCode || 'arrecife-1').trim();
      const inviteText = location.protocol.startsWith('http')
        ? `¡Vení a mi pecera en Freakuarium! Entrá acá: ${location.origin}${location.pathname}?sala=${encodeURIComponent(code)}`
        : `¡Vení a mi pecera en Freakuarium! Abrí "Salas / Chat" → "Sala Privada" y poné el código: ${code}`;
      navigator.clipboard?.writeText(inviteText);
      renderChat(`✅ ¡Invitación copiada! Pegala en WhatsApp o Discord para invitar amigos a "${code}".`);
    },
    setRule: r => { roomRule = r; },
    sendChat: async () => {
      const now = Date.now(), inp = document.getElementById('soc-chat-in'); if (now - lastChatMs < 2200) return;
      const res = filterMessage(inp.value);
      if (!res.ok) { if (res.reason === 'blocked') { chatLog.push({ room: 'all', user: 'Sistema', text: '⚠️ Mensaje bloqueado por moderación anti-violencia/acoso.' }); renderChat(); } return; }
      lastChatMs = now;
      const typedNick = (document.getElementById('soc-nick')?.value || '').trim();
      if (typedNick) try { localStorage.setItem('pecera_creator', typedNick); } catch {}
      const user = typedNick || (Pecera.API ? Pecera.API.getCreator() : 'Jugador');
      const msg = { room: activeRoomId(), user, text: res.text };
      chatLog.push(msg); if (chatLog.length > 60) chatLog.shift(); saveChatLocal();
      if (bc) bc.postMessage(msg);
      inp.value = ''; renderChat();
      if (SUPABASE_CFG.url && SUPABASE_CFG.anonKey) {
        try {
          const r = await fetch(`${SUPABASE_CFG.url}/rest/v1/pecera_chat`, { method: 'POST', headers: sbHeaders({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }), body: JSON.stringify({ room: msg.room, author: user, text: msg.text }) });
          if (r.ok) pollSupabase(); else { onlineErr = `⚠️ Error al enviar (${r.status})`; renderChat(); }
        } catch {}
      }
    },
    muteUser: u => { mutedUsers.add(u); renderChat(); },
    reportMsg: u => { mutedUsers.add(u); chatLog.push({ room: 'all', user: 'Sistema', text: `🚩 Usuario "${u}" reportado y silenciado.` }); renderChat(); },
    takePostal, downloadPostal: () => { if (!lastPostalUrl) return; const a = document.createElement('a'); a.href = lastPostalUrl; a.download = 'postal_freakuarium.png'; a.click(); },
    closePostal: () => document.getElementById('postal-modal').classList.remove('open'),
    toggleDirector, updateDirectorFrame
  };
})();