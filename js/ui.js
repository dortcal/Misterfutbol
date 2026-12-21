/* MÍSTER FÚTBOL 26·27 — interfaz: pantallas, menú principal, amistoso, opciones,
   editor de alineaciones y ficha de jugador. */
(function (G) {
  'use strict';
  const MF = G.MF; const U = MF.U; const DB = MF.DB; const GFX = MF.GFX; const A = MF.Audio;
  const UI = { act: {}, keys: null };
  const esc = U.esc;

  UI.settings = Object.assign({ duration: 4, difficulty: 1, zoom: 1, camera: 'total', weather: 'dia', autoSubs: true, assistant: false, teleSpeed: 2 }, U.store.get('mf27_settings', {}));
  UI.saveSettings = () => U.store.set('mf27_settings', UI.settings);

  // ---------- infraestructura de pantallas
  UI.app = () => document.getElementById('app');
  UI.show = function (html, acts, keys, keepScroll) {
    UI.closeModal();
    UI.act = acts || {}; UI.keys = keys || null;
    UI.app().innerHTML = '<div class="screen">' + html + '</div>';
    if (!keepScroll) G.scrollTo(0, 0);
    const first = UI.app().querySelector('[autofocus]'); if (first) first.focus({ preventScroll: true });
  };
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
    const name = el.getAttribute('data-act');
    const fn = (UI.modalActs && UI.modalActs[name]) || UI.act[name] || UI.global[name];
    if (fn) { e.preventDefault(); A.init(); A.sfxPlay(el.classList.contains('back') ? 'back' : 'click'); fn(el, e); }
  });
  document.addEventListener('change', (e) => {
    const el = e.target.closest('[data-chg]'); if (!el) return;
    const fn = (UI.modalActs && UI.modalActs[el.getAttribute('data-chg')]) || UI.act[el.getAttribute('data-chg')]; if (fn) fn(el, e);
  });
  document.addEventListener('input', (e) => {
    const el = e.target.closest('[data-inp]'); if (!el) return;
    const fn = (UI.modalActs && UI.modalActs[el.getAttribute('data-inp')]) || UI.act[el.getAttribute('data-inp')]; if (fn) fn(el, e);
  });
  document.addEventListener('keydown', (e) => {
    if (UI.inMatch) return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
    const bars = Array.from(document.querySelectorAll(UI.modalOpen() ? '.modal .bar, .modal .btn' : '.screen .menu .bar:not([disabled])'));
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!bars.length) return;
      const i = bars.indexOf(document.activeElement);
      const n = e.key === 'ArrowDown' ? (i + 1) % bars.length : (i <= 0 ? bars.length - 1 : i - 1);
      bars[n].focus(); e.preventDefault(); return;
    }
    if (e.key === 'Escape') {
      if (UI.modalOpen()) { UI.closeModal(); return; }
      const esc1 = document.querySelector('.screen [data-esc]'); if (esc1) { esc1.click(); return; }
      const back = document.querySelector('.screen [data-act].back'); if (back) back.click(); return;
    }
    const hot = document.querySelector('.screen [data-key="' + e.key + '"]:not([disabled])');
    if (hot && !UI.modalOpen()) { hot.click(); e.preventDefault(); }
  });

  UI.global = {
    menu: () => UI.mainMenu(),
    closeModal: () => UI.closeModal(),
    sound: (el) => { A.init(); A.setOn(!A.on); if (A.on && UI.wantMusic) A.startMusic(); el.textContent = A.on ? '♪ SONIDO: SÍ' : '♪ SONIDO: NO'; },
  };

  UI.toast = function (msg, ms) {
    const old = document.querySelector('.toast'); if (old) old.remove();
    const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = msg;
    document.body.appendChild(d); setTimeout(() => d.remove(), ms || 3200);
  };

  // aviso de logro desbloqueado (se apilan si llegan varios a la vez)
  UI.achQueue = [];
  UI.achToast = function (d) {
    UI.achQueue.push(d); if (UI.achQueue.length > 1) return;
    const next = () => {
      const x = UI.achQueue[0]; if (!x) return;
      const el = document.createElement('div'); el.className = 'ach-toast'; el.setAttribute('role', 'status');
      el.innerHTML = '<span class="ach-ico" aria-hidden="true">' + x.icon + '</span><span><small>LOGRO DESBLOQUEADO</small><b>' + U.esc(x.title) + '</b><span>' + U.esc(x.desc) + '</span></span>';
      document.body.appendChild(el); A.sfxPlay('logro');
      setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); UI.achQueue.shift(); next(); }, 350); }, 3600);
    };
    next();
  };
  if (MF.ACH) MF.ACH.onUnlock = (d) => UI.achToast(d);

  // ---------- LOGROS
  UI.achievements = function (back) {
    const ACH = MF.ACH; const got = ACH.all(); const n = ACH.count(), tot = ACH.DEFS.length;
    const fmt = (ts) => { try { return new Date(ts).toLocaleDateString('es-ES'); } catch (e) { return ''; } };
    UI.show(UI.head('Logros', n + ' de ' + tot + ' desbloqueados', 'back') + '<div class="wrap">' +
      '<div class="panel"><div class="row" style="gap:10px"><span class="meter" style="flex:1;max-width:none"><i style="width:' + Math.round(n / tot * 100) + '%"></i></span><b>' + Math.round(n / tot * 100) + '%</b></div><p class="muted" style="margin:6px 0 0">Los logros se guardan en este navegador y valen para todas tus partidas.</p></div>' +
      Object.entries(ACH.CATS).map(([c, l]) => '<div class="panel"><h3>' + l + '</h3><div class="ach-grid">' + ACH.DEFS.filter((d) => d.cat === c).map((d) => '<div class="ach ' + (got[d.id] ? 'on' : 'off') + '"><span class="ach-ico" aria-hidden="true">' + (got[d.id] ? d.icon : '🔒') + '</span><span><b>' + U.esc(d.title) + '</b><span>' + U.esc(d.desc) + '</span>' + (got[d.id] ? '<small>Conseguido el ' + fmt(got[d.id]) + '</small>' : '<small>Bloqueado</small>') + '</span></div>').join('') + '</div></div>').join('') + '</div>',
      { back: () => (back ? back() : UI.mainMenu()) });
  };

  UI.modalOpen = () => !!document.querySelector('.modal-bg');
  UI.modal = function (title, body, acts) {
    UI.closeModal();
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><div class="head"><div class="ttl">' + esc(title) + '</div><button class="btn alt back" data-act="closeModal" aria-label="Cerrar">✕</button></div><div class="body">' + body + '</div></div>';
    bg.addEventListener('click', (e) => { if (e.target === bg) UI.closeModal(); });
    document.body.appendChild(bg);
    UI.modalActs = acts || {};
    const f = bg.querySelector('.body .btn, .body input, .body .bar'); if (f) f.focus({ preventScroll: true });
    return bg;
  };
  // descarga un archivo generado por el juego. Dentro de claude.ai usa el permiso de descargas del visor; fuera, un enlace normal.
  UI.saveFile = async function (filename, data, mime) {
    const blob = data instanceof Blob ? data : new Blob([data], { type: mime || 'application/octet-stream' });
    try {
      const C = G.claude; const d = C && C.use ? await C.use('downloads') : null;
      if (d) {
        try { await d.save({ filename, data: blob }); return 'saved'; } catch (e) {
          const code = e && e.code;
          if (code === 'declined') return 'declined';
          if (code === 'rate_limited') return 'busy';
          if (['unavailable', 'not_granted', 'capability_disabled', 'capability_removed'].indexOf(code) < 0) return 'error';
        }
      }
    } catch (e) { /* sin visor: enlace normal */ }
    try {
      const url = URL.createObjectURL(blob); const a = document.createElement('a');
      a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      return 'saved';
    } catch (e) { return 'error'; }
  };
  UI.closeModal = function () { document.querySelectorAll('.modal-bg').forEach((m) => m.remove()); UI.modalActs = null; };
  UI.confirm = function (text, yes, cb, danger) {
    UI.modal('Confirmar', '<p style="margin:0;font-size:17px">' + esc(text) + '</p><div class="row"><button class="btn ' + (danger ? 'warn' : '') + '" data-act="yes">' + esc(yes) + '</button><button class="btn alt back" data-act="closeModal">Cancelar</button></div>',
      { yes: () => { UI.closeModal(); cb(); } });
  };

  // ---------- piezas reutilizables
  UI.ballSVG = '<svg class="title-ball" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" fill="#fff" stroke="#111" stroke-width="3"/><polygon points="50,33 66,45 60,64 40,64 34,45" fill="#111"/><polygon points="50,4 62,12 50,22 38,12" fill="#111"/><polygon points="92,38 95,55 82,52 80,38" fill="#111"/><polygon points="8,38 20,38 18,52 5,55" fill="#111"/><polygon points="24,86 30,74 42,80 38,94" fill="#111"/><polygon points="76,86 62,94 58,80 70,74" fill="#111"/><path d="M50 33 L50 22 M66 45 L80 38 M60 64 L70 74 M40 64 L30 74 M34 45 L20 38" stroke="#111" stroke-width="3"/></svg>';
  UI.title = function (sub) {
    return '<div class="title-row">' + UI.ballSVG + '<h1 class="title">Míster Fútbol<small>' + esc(sub || 'Temporada 2026·27') + '</small></h1>' + UI.ballSVG + '</div>';
  };
  UI.head = function (title, sub, backAct, extra) {
    return '<div class="head">' + (backAct ? '<button class="btn alt back" data-act="' + backAct + '" aria-label="Volver">◀ Volver</button>' : '') +
      '<div class="ttl">' + esc(title) + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>' + (extra || '') + '</div>';
  };
  UI.ovr = function (v) { const c = v >= 85 ? 'o5' : v >= 78 ? 'o4' : v >= 70 ? 'o3' : v >= 62 ? 'o2' : 'o1'; return '<span class="ovr ' + c + '">' + Math.round(v) + '</span>'; };
  UI.pos = (p) => '<span class="pos-tag l-' + p.line + '" title="' + esc(DB.ROLE_NAME[p.role]) + '">' + p.role + '</span>' + (p.alt && p.alt.length ? '<span class="alt-pos" title="También juega de ' + esc(p.alt.map((r) => DB.ROLE_NAME[r]).join(' y ')) + ' sin perder nivel">' + p.alt.join(' ') + '</span>' : '');
  UI.fit = function (f) { f = Math.round(f); return '<span class="fit ' + (f < 60 ? 'low' : f < 80 ? 'mid' : '') + '" title="Forma física ' + f + '%"><b style="width:' + f + '%"></b></span>'; };
  UI.fitColor = (f) => (f < 60 ? '#d33' : f < 80 ? '#e0a800' : '#2f9e44');
  UI.starsN = (n) => '<span class="stars" aria-label="' + n + ' de 5">' + '★'.repeat(n) + '☆'.repeat(5 - n) + '</span>';
  UI.stars = function (str) { const n = U.clamp(Math.round((str - 58) / 6), 1, 5); return '<span class="stars" aria-label="' + n + ' de 5">' + '★'.repeat(n) + '☆'.repeat(5 - n) + '</span>'; };
  UI.status = function (p) {
    let s = '';
    if (p.inj > 0) s += '<span class="tag t-inj" title="Lesionado">+' + p.inj + '</span>';
    // sanción y amarillas en la competición del próximo partido
    const k = DB.ctx, sv = DB.susFor(p, k), y = DB.yelFor(p, k), lim = DB.YEL_LIMIT(k);
    if (sv > 0) s += '<span class="tag t-sus" title="Sancionado: no puede jugar el próximo partido de ' + esc(DB.compName(k)) + '">S' + sv + '</span>';
    else if (y > 0) s += '<span class="tag t-yel' + (y >= lim - 1 ? ' risk' : '') + '" title="' + y + ' amarilla' + (y > 1 ? 's' : '') + ' en ' + esc(DB.compName(k)) + (y >= lim - 1 ? ': con otra se pierde el siguiente partido' : ' (sanción con ' + lim + ')') + '">' + y + '/' + lim + '</span>';
    if (p.loan) s += '<span class="tag t-gen" title="Cedido hasta final de temporada">CED</span>';
    if (p.realYouth && p.age <= 21) s += '<span class="tag t-xi" title="Internacional con la selección española ' + esc(p.realYouth) + '">🇪🇸 ' + esc(p.realYouth) + '</span>';
    return s;
  };
  UI.formHTML = (f) => '<span class="form">' + f.map((x) => '<i class="' + x + '">' + x + '</i>').join('') + '</span>';

  // ---------- MENÚ PRINCIPAL
  UI.mainMenu = function () {
    UI.inMatch = false; UI.wantMusic = true;
    if (A.ctx && A.on) A.startMusic();
    const w = UI.baseWorld();
    const badges = (G.MF_TEAMS || []).filter((t) => t.div === 1).map((t) => GFX.badgeImg(w.teams[t.id], 30)).join('');
    const slot = MF.LG.slotInfo(1) || MF.LG.slotInfo(2) || MF.LG.slotInfo(3);
    UI.show(
      UI.title() +
      '<div class="badge-row" aria-label="Equipos de Primera">' + badges + '</div>' +
      '<nav class="menu" aria-label="Menú principal">' +
      '<button class="bar" data-act="friendly" data-key="1" autofocus><span class="n">1</span><span class="t">Partido amistoso</span></button>' +
      '<button class="bar" data-act="manager" data-key="2"><span class="n">2</span><span class="t">Liga manager</span></button>' +
      '<div class="strip">Plantillas actualizadas · Primera y Segunda <span class="led">26/27</span>' + (slot ? '<span class="spacer"></span>Partida: ' + esc(slot.team) + ' · J' + (slot.day + 1) : '') + '</div>' +
      '<button class="bar small" data-act="logros" data-key="3"><span class="n">3</span><span class="t">Logros</span><span class="meta">' + MF.ACH.count() + '/' + MF.ACH.DEFS.length + '</span></button>' +
      '<button class="bar small grey" data-act="options" data-key="4"><span class="n">4</span><span class="t">Opciones</span></button>' +
      '<button class="bar small grey" data-act="help" data-key="5"><span class="n">5</span><span class="t">Cómo se juega</span></button>' +
      '</nav>' +
      '<div class="foot"><button class="btn alt" data-act="sound">' + (A.on ? '♪ SONIDO: SÍ' : '♪ SONIDO: NO') + '</button>' + (UI.canInstall ? '<button class="btn alt" data-act="install">Instalar app</button>' : '') + '</div>' +
      '<div class="credit">Diseñado por <b>David OZC</b></div>' +
      UI.licenseHTML() +
      '<p class="muted center" style="max-width:640px;margin:0">Juego independiente hecho por aficionados, sin relación con LaLiga, la RFEF, los clubes ni los jugadores, y sin su patrocinio ni aprobación. Escudos y equipaciones generados por el juego; los nombres de clubes y jugadores se usan solo para identificarlos. Las medias, atributos, estadísticas y sucesos son estimaciones y simulaciones ficticias que no reflejan el rendimiento ni la conducta de los jugadores reales. Plantillas a octubre de 2026.</p>',
      {
        friendly: () => UI.friendly(),
        manager: () => MF.MGR.start(),
        options: () => UI.options(),
        logros: () => UI.achievements(),
        help: () => UI.help(),
        install: () => { if (UI.installEvt) { UI.installEvt.prompt(); UI.installEvt = null; UI.canInstall = false; } },
      });
  };

  // bloque de licencia (Creative Commons BY-NC-ND) con el botón oficial y el enlace al texto legal
  UI.licenseHTML = function () {
    const cc = MF.CC; if (!cc) return '';
    return '<div class="cc-box"><a href="' + cc.url + '" target="_blank" rel="license noopener" class="cc-badge" title="' + esc(cc.name) + '"><img src="' + cc.img + '" width="120" height="42" alt="Licencia ' + esc(cc.name) + '"></a>' +
      '<p><b>Míster Fútbol 26·27</b> · © David 2026<br>Uso gratuito para fines lúdicos.<br><a href="' + cc.url + '" target="_blank" rel="license noopener">Obra bajo licencia CC BY-NC-ND 4.0</a>: reconocimiento, sin uso comercial y sin obra derivada.</p></div>';
  };

  UI.baseWorld = function () { if (!UI._world) UI._world = DB.makeWorld(); return UI._world; };

  // ---------- OPCIONES
  UI.options = function () {
    const s = UI.settings;
    const seg = (name, val, opts) => '<div class="seg" role="group">' + opts.map(([v, l]) => '<button class="btn ' + (String(val) === String(v) ? 'on' : '') + '" data-act="set" data-k="' + name + '" data-v="' + v + '">' + l + '</button>').join('') + '</div>';
    UI.show(UI.head('Opciones', null, 'menu') + '<div class="wrap"><div class="panel grid2">' +
      '<div><h3>Sonido</h3><div class="row"><button class="btn ' + (A.on ? '' : 'alt') + '" data-act="toggleSound">' + (A.on ? 'Activado' : 'Desactivado') + '</button></div>' +
      (A.MUSIC_ENABLED ? '<label class="f" style="margin-top:10px">Música <input type="range" min="0" max="1" step="0.05" value="' + A.musicVol + '" data-inp="vol" data-k="m" id="vol-m"></label>' +
        '<h3 style="margin-top:10px">Música de los menús</h3><div class="seg" role="group" style="flex-wrap:wrap">' + [['lista', 'Todas (lista)']].concat(A.TRACKS.map((x) => [x.id, x.name]), [['off', 'Sin música']]).map(([v, l]) => '<button class="btn ' + (A.musicMode === v ? 'on' : '') + '" data-act="set" data-k="track" data-v="' + v + '">' + esc(l) + '</button>').join('') + '</div>' +
        '<div class="row" style="margin-top:6px"><button class="btn alt" data-act="nexttrack">⏭ Siguiente tema</button><span class="muted" id="nowplaying">' + (A.playing ? '♪ ' + esc(A.currentTrack().name) + ' · ' + esc(A.currentTrack().style) : '') + '</span></div>' +
        '<p class="muted" style="margin:4px 0 0">Temas originales del juego inspirados en estilos deportivos: himno coral, synth de acción, fanfarria televisiva, rock de entrenamiento y eurodance.</p>' : '') +
      '<label class="f">Efectos y público <input type="range" min="0" max="1" step="0.05" value="' + A.sfxVol + '" data-inp="vol" data-k="s" id="vol-s"></label>' +
      '<div style="margin-top:8px"><h3>Narración por voz</h3>' + seg('voice', A.voiceOn ? 1 : 0, [[1, 'Sí'], [0, 'No']]) + '<p class="muted">Usa la voz en español de tu dispositivo para cantar los goles.</p></div></div>' +
      '<div><h3>Duración del partido</h3>' + seg('duration', s.duration, [[2, '2 min'], [4, '4 min'], [6, '6 min'], [10, '10 min']]) +
      '<h3 style="margin-top:12px">Dificultad (modo Jugar)</h3>' + seg('difficulty', s.difficulty, [[0.9, 'Fácil'], [1, 'Normal'], [1.08, 'Difícil']]) +
      '<h3 style="margin-top:12px">Cámara</h3>' + seg('cam', (s.camera || 'total') === 'total' ? 'total' : s.zoom, [['total', 'Total (campo entero)'], [1.3, 'Seguimiento cerca'], [1, 'Seguimiento']]) +
      '<h3 style="margin-top:12px">Dirige el segundo entrenador</h3><p class="muted" style="margin:0 0 4px">Hace los cambios y ajustes de tu equipo en Visionado y Resultado. Si no, el partido se para en el descanso para que decidas tú.</p>' + seg('assistant', s.assistant ? 1 : 0, [[1, 'Sí'], [0, 'No']]) + '</div>' +
      '</div><div class="panel"><h3>Datos guardados</h3><p class="muted" style="margin-top:0">Las partidas se guardan en este navegador. Para seguir en otro dispositivo, expórtalas a un archivo desde Liga Manager (o desde «Copia de seguridad» dentro de la partida) e impórtalas allí.</p><button class="btn warn" data-act="wipe">Borrar todas las partidas y ajustes</button></div></div>',
      {
        set: (el) => {
          const k = el.dataset.k, v = el.dataset.v;
          if (k === 'voice') { A.voiceOn = v === '1'; U.store.set('mf27_voice', A.voiceOn); }
          else if (k === 'assistant') s.assistant = v === '1';
          else if (k === 'track') { A.init(); A.setTrack(v); }
          else if (k === 'cam') { if (v === 'total') s.camera = 'total'; else { s.camera = 'follow'; s.zoom = parseFloat(v); } }
          else s[k] = parseFloat(v);
          UI.saveSettings(); UI.options();
        },
        toggleSound: () => { A.init(); A.setOn(!A.on); UI.options(); },
        nexttrack: () => { A.init(); if (A.musicMode !== 'lista') A.setTrack('lista'); A.nextTrack(); setTimeout(() => UI.options(), 50); },
        vol: (el) => { const m = el.dataset.k === 'm' ? +el.value : A.musicVol, x = el.dataset.k === 's' ? +el.value : A.sfxVol; A.init(); A.setVolumes(m, x); },
        wipe: () => UI.confirm('¿Borrar todas las partidas guardadas y los ajustes? No se puede deshacer.', 'Borrar', () => {
          [1, 2, 3].forEach((k) => U.store.del(MF.LG.SAVE_KEY + k)); U.store.del('mf27_settings'); U.store.del('mf27_audio');
          UI.toast('Datos borrados.'); UI.mainMenu();
        }, true),
      });
  };

  // ---------- AYUDA
  UI.help = function () {
    UI.show(UI.head('Cómo se juega', null, 'menu') + '<div class="wrap">' +
      '<div class="grid2"><div class="panel"><h2>Partido amistoso</h2><p>Elige local y visitante entre los 42 equipos de Primera y Segunda 2026/27 y decide cómo vivir el partido:</p>' +
      '<p>' + (UI.PLAY_ENABLED ? '<b>JUGAR</b>: controlas al jugador marcado con el aro amarillo. ' : '') + '<b>VISIONADO</b>: ves el partido con cámara cenital y puedes acelerar, pausar o hacer cambios. <b>RESULTADO</b>: el marcador final al instante con el teletipo del partido.</p></div>' +
      (UI.PLAY_ENABLED ?       '<div class="panel"><h2>Controles</h2><p style="margin-top:0">Un solo botón, como en los clásicos: <b>Espacio</b> (también X, Z, J o K) o el botón naranja en pantalla táctil.</p><div class="kv"><b>Mover</b><span>Flechas o WASD · joystick. El jugador sigue corriendo en la última dirección.</span><b>Pase</b><span>Toque corto. El compañero recibe mejor cuanto mejor pasas tú y mejor controla él.</span><b>Tiro</b><span>Mantén pulsado: cuanto más tiempo, más potencia. Apunta con la dirección.</span><b>Efecto</b><span>Justo después de tirar, pulsa hacia un lado para curvar el balón.</span><b>Sin balón</b><span>Toque = entrada (o cambio de jugador si estás lejos) · mantener = segada más larga y fuerte (roba mucho, pero si es dura o por detrás puede ser falta y tarjeta)</span><b>Tocar jugadores</b><span>Toca o haz clic en un compañero para pasarle el balón (también en saques de centro, córner, falta, penalti y banda). Toca a un rival y tu defensa más cercano irá a por él con una segada.</span><b>Mantener en un punto</b><span>Mantén pulsado en cualquier zona del campo y el balón irá allí. Sobre la portería rival es un tiro colocado muy preciso.</span><b>Saques</b><span>En tus saques el balón espera a que actúes (si no haces nada en 12 segundos, saca la máquina). Antes del saque de centro cada equipo se queda en su campo.</span><b>Pausa</b><span>P o Esc</span></div></div>' : '') +
      '<div class="panel"><h2>Liga Manager</h2><p>Dirige a un club de Primera o Segunda: alineación y táctica, fichajes, entrenamiento, finanzas y cantera. Al elegir club verás el objetivo de la directiva; si durante la temporada te alejas mucho de él, recibirás avisos, un ultimátum y puedes ser destituido.</p><p>El <b>mercado está abierto hasta la jornada 29</b> (se cierra de la jornada 30 al final de la temporada): puedes fichar en Primera, Segunda, Primera RFEF y estrellas de otras ligas (Premier, Serie A, Bundesliga, Ligue 1…), aunque las grandes figuras solo aceptan proyectos ambiciosos.</p><p><b>Táctica</b>: el sistema, el estilo, la presión y el tipo de pase cambian las probabilidades de ganar según las características de tus jugadores y las del rival. No hay una opción ideal: tu segundo entrenador te da un informe antes de cada partido.</p><p><b>Personal del club</b>: segundo entrenador, recuperador de lesiones, preparador físico, psicólogo, director deportivo, director de marketing y entrenador de cantera, de 1 a 5 estrellas. Puedes despedirlos y contratar a otros en el mercado libre.</p><p><b>Competiciones internacionales</b>: Champions, Europa League y Conference League con el formato actual (fase de liga de 36), Supercopa de Europa, Copa Intercontinental y Mundial de Clubes (2029 y cada cuatro años).</p><p><b>Supercopa de España</b>: campeón y subcampeón de Liga y finalistas de Copa, en febrero. <b>Eliminatorias</b>: si acaban igualadas se juega la prórroga (con un cambio más) y los penaltis dentro del propio partido. Todas las competiciones dan premios por ronda superada y por título.</p><p><b>Posiciones</b>: algunos jugadores dominan dos o tres posiciones sin perder nivel (aparecen en gris junto a su demarcación). Fuera de ellas rinden algo menos si es la misma línea (mismo color) y bastante menos si cambian de línea.</p><p><b>Dos jugadores</b>: al crear la partida elige «2 jugadores (por turnos)». Cada persona dirige su club y juega su turno en el mismo dispositivo; cuando vuestros equipos se enfrentan, el partido lo dirigen los segundos entrenadores. En el amistoso también puedes elegir 2 jugadores. Podéis compraros y venderos jugadores entre vosotros por un precio de entre el 50% y el 150% de su valor real. Si destituyen a uno, recibirá ofertas de clubes de la liga del otro jugador (nunca de los 6 primeros). Los equipos de la IA cambian como mucho 3 jugadores por temporada y en la primera temporada no se fichan entre ellos.</p><p><b>Resultado</b>: el teletipo se puede pausar para cambiar la táctica y hacer sustituciones, o dejar que dirija el segundo entrenador.</p><p><b>Copa del Rey</b>: la juegan Primera, Segunda (sin filiales) y Primera RFEF. Eliminatorias a partido único entre semana en el campo del equipo con peor media; si hay empate, prórroga y penaltis. La final se juega en campo neutral, en el estadio de uno de los grandes de Primera.</p>' +
      '<p>Al final de la temporada descienden los 3 últimos de Primera. En Segunda suben los 2 primeros y el ganador del playoff a doble partido entre el 3º y el 6º (en caso de empate global pasa el mejor clasificado). Los 4 últimos de Segunda bajan a Primera RFEF.</p></div>' +
      '<div class="panel"><h2>Medias y datos</h2><p>Las medias de los jugadores son una estimación basada en su nivel y rendimiento reciente. Los equipos más potentes tienen mejores jugadores. Las plantillas proceden de las listas públicas de los clubes en octubre de 2026.</p><p class="muted">VEL velocidad · RES resistencia · AGR agresividad · CAL calidad · PAS pase · TIR tiro · REG regate · DEF defensa · POR portería.</p></div></div></div>',
      {});
  };

  // ---------- AMISTOSO
  // El modo JUGAR está desactivado temporalmente (el código se conserva: basta con poner true)
  UI.PLAY_ENABLED = false;
  UI.fr = Object.assign({ home: 'rma', away: 'fcb', divH: 1, divA: 1, mode: 'visionado', side: 0, players: 1, n1: 'Jugador 1', n2: 'Jugador 2', weather: 'dia', lh: null, la: null, th: null, ta: null }, U.store.get('mf27_friendly', {}));
  UI.friendly = function () {
    const w = UI.baseWorld(); const F = UI.fr;
    if ((!UI.PLAY_ENABLED || F.players === 2) && F.mode === 'jugar') F.mode = 'visionado';
    if (!w.teams[F.home]) F.home = 'rma'; if (!w.teams[F.away]) F.away = 'fcb';
    const list = (side) => {
      const dv = side === 0 ? F.divH : F.divA; const sel = side === 0 ? F.home : F.away;
      const ids = Object.values(w.teams).filter((t) => t.div === dv).sort((a, b) => a.short.localeCompare(b.short, 'es'));
      return '<div class="tabs" role="tablist">' + [[1, 'Primera'], [2, 'Segunda'], [3, '1ª RFEF']].map(([d, l]) => '<button class="tab ' + (dv === d ? 'on' : '') + '" data-act="div" data-s="' + side + '" data-d="' + d + '" role="tab" aria-selected="' + (dv === d) + '">' + l + '</button>').join('') + '</div>' +
        '<div class="teamlist" style="margin-top:8px">' + ids.map((t) => '<button class="tpick ' + (t.id === sel ? 'on' : '') + '" data-act="pick" data-s="' + side + '" data-id="' + t.id + '">' + GFX.badgeImg(t, 26) + '<span>' + esc(t.short) + '</span></button>').join('') + '</div>';
    };
    const th = w.teams[F.home], ta = w.teams[F.away];
    const kits = GFX.pickKits(th, ta);
    const seg = (k, v, opts) => '<div class="seg" role="group">' + opts.map(([x, l]) => '<button class="btn ' + (String(v) === String(x) ? 'on' : '') + '" data-act="opt" data-k="' + k + '" data-v="' + x + '">' + l + '</button>').join('') + '</div>';
    UI.show(UI.head('Partido amistoso', 'Elige equipos, modo y clima', 'menu') + '<div class="wrap">' +
      '<div class="panel vs-card"><div>' + GFX.badgeImg(th, 64) + '<div class="tn">' + esc(th.name) + '</div><div class="kits"><img src="' + GFX.shirt(kits[0], 64) + '" width="34" height="34" alt="Equipación local"></div>' + UI.stars(DB.teamStrength(w, th.id)) + '</div>' +
      '<div class="vs">VS</div><div>' + GFX.badgeImg(ta, 64) + '<div class="tn">' + esc(ta.name) + '</div><div class="kits"><img src="' + GFX.shirt(kits[1], 64) + '" width="34" height="34" alt="Equipación visitante"></div>' + UI.stars(DB.teamStrength(w, ta.id)) + '</div></div>' +
      '<div class="panel" style="display:flex;flex-direction:column;gap:10px">' +
      '<div class="row"><b style="min-width:110px">JUGADORES</b>' + seg('players', F.players, [[1, '👤 1 jugador'], [2, '👥 2 jugadores']]) + '</div>' +
      '<div class="row"><b style="min-width:110px">MODO</b>' + seg('mode', F.mode, (UI.PLAY_ENABLED && F.players !== 2 ? [['jugar', 'Jugar']] : []).concat([['visionado', 'Visionado'], ['resultado', 'Resultado']])) + '</div>' +
      (F.players === 2 ?
        '<div class="fr-2p"><label class="f">' + GFX.badgeImg(th, 22) + ' Jugador local<input type="text" maxlength="18" data-inp="nm" data-k="n1" value="' + esc(F.n1) + '"></label><label class="f">' + GFX.badgeImg(ta, 22) + ' Jugador visitante<input type="text" maxlength="18" data-inp="nm" data-k="n2" value="' + esc(F.n2) + '"></label>' +
        '<p class="muted" style="margin:0;flex-basis:100%">Cada uno prepara la alineación y la táctica de su equipo. Durante el partido mandan los segundos entrenadores: ¡a sufrir desde la grada!</p></div>' :
        '<div class="row"><b style="min-width:110px">' + (F.mode === 'jugar' ? 'CONTROLAS' : 'TU EQUIPO') + '</b>' + seg('side', F.side, [[0, esc(th.short)], [1, esc(ta.short)]]) + '</div>') +
      (F.mode !== 'resultado' ? '<div class="row"><b style="min-width:110px">CLIMA</b>' + seg('weather', F.weather, [['dia', 'Día'], ['noche', 'Noche'], ['lluvia', 'Lluvia']]) + '</div>' +
        '<div class="row"><b style="min-width:110px">DURACIÓN</b>' + seg('duration', UI.settings.duration, [[2, '2 min'], [4, '4 min'], [6, '6 min'], [10, '10 min']]) + '</div>' : '') +
      '<div class="row"><button class="btn alt" data-act="lineup" data-s="0">Alineación ' + esc(th.short) + '</button><button class="btn alt" data-act="lineup" data-s="1">Alineación ' + esc(ta.short) + '</button><button class="btn alt" data-act="swap">⇄ Intercambiar</button><button class="btn alt" data-act="random">Al azar</button></div>' +
      '<button class="bar gold" data-act="play" data-key="Enter"><span class="n">▶</span><span class="t">¡A jugar!</span><span class="meta">' + esc(th.stadium) + '</span></button></div>' +
      '<div class="grid2"><div class="panel"><h3>Local</h3>' + list(0) + '</div><div class="panel"><h3>Visitante</h3>' + list(1) + '</div></div></div>',
      {
        div: (el) => { if (el.dataset.s === '0') F.divH = +el.dataset.d; else F.divA = +el.dataset.d; UI.friendly(); },
        pick: (el) => { if (el.dataset.s === '0') { F.home = el.dataset.id; F.lh = null; F.th = null; } else { F.away = el.dataset.id; F.la = null; F.ta = null; } UI.saveFr(); UI.friendly(); },
        opt: (el) => { const k = el.dataset.k, v = el.dataset.v; if (k === 'duration') { UI.settings.duration = +v; UI.saveSettings(); } else F[k] = k === 'side' || k === 'players' ? +v : v; UI.saveFr(); UI.friendly(); },
        nm: (el) => { F[el.dataset.k] = el.value.slice(0, 18); UI.saveFr(); },
        swap: () => { [F.home, F.away] = [F.away, F.home]; [F.divH, F.divA] = [F.divA, F.divH]; [F.lh, F.la] = [F.la, F.lh]; [F.th, F.ta] = [F.ta, F.th]; UI.saveFr(); UI.friendly(); },
        random: () => { const ids = Object.keys(w.teams).filter((id) => w.teams[id].div <= 2); F.home = U.R.pick(ids); do { F.away = U.R.pick(ids); } while (F.away === F.home); F.divH = w.teams[F.home].div; F.divA = w.teams[F.away].div; F.lh = F.la = F.th = F.ta = null; UI.saveFr(); UI.friendly(); },
        lineup: (el) => {
          const s = +el.dataset.s; const tid = s === 0 ? F.home : F.away;
          const lu = (s === 0 ? F.lh : F.la) || DB.autoLineup(w, tid, w.teams[tid].formation);
          const tac = (s === 0 ? F.th : F.ta) || { style: 'equilibrada', press: 'media', passing: 'mixto' };
          UI.lineupEditor({ world: w, tid, lineup: lu, tactics: tac, title: 'Alineación · ' + w.teams[tid].short, onDone: (l, t) => { if (s === 0) { F.lh = l; F.th = t; } else { F.la = l; F.ta = t; } UI.friendly(); } });
        },
        play: () => {
          if (F.home === F.away) { UI.toast('Elige dos equipos distintos.'); return; }
          const lh = DB.validLineup(w, F.home, F.lh || DB.autoLineup(w, F.home, w.teams[F.home].formation));
          const la = DB.validLineup(w, F.away, F.la || DB.autoLineup(w, F.away, w.teams[F.away].formation));
          const two = F.players === 2;
          if (two) { F.n1 = (F.n1 || '').trim() || 'Jugador 1'; F.n2 = (F.n2 || '').trim() || 'Jugador 2'; }
          // con dos jugadores el partido lo dirigen los segundos entrenadores de ambos equipos
          const cfg = { world: w, home: F.home, away: F.away, lhome: lh, laway: la, thome: F.th || w.teams[F.home], taway: F.ta || w.teams[F.away], mode: F.mode, human: !two && F.mode === 'jugar' ? F.side : -1, userSide: two ? -1 : F.side, weather: F.weather, friendly: true,
            players: two ? [F.n1, F.n2] : null, label: two ? 'Amistoso · ' + F.n1 + ' vs ' + F.n2 : null,
            onExit: () => UI.friendly() };
          MF.MUI.start(cfg);
        },
      });
  };
  UI.saveFr = () => { const F = UI.fr; U.store.set('mf27_friendly', { home: F.home, away: F.away, divH: F.divH, divA: F.divA, mode: F.mode, side: F.side, players: F.players, n1: F.n1, n2: F.n2, weather: F.weather }); };

  // ---------- EDITOR DE ALINEACIÓN Y TÁCTICA
  UI.lineupEditor = function (o) {
    const w = o.world; const tid = o.tid; const team = w.teams[tid];
    let L = JSON.parse(JSON.stringify(o.lineup)); const T = Object.assign({}, o.tactics);
    if (!Array.isArray(L.bench)) L.bench = [];
    const BENCH_MAX = 9; // suplentes convocados (los únicos que pueden entrar durante el partido)
    // 0 titular, 1 suplente, 2 no convocado
    const grpOf = (id) => (L.xi.indexOf(id) >= 0 ? 0 : L.bench.indexOf(id) >= 0 ? 1 : 2);
    let sel = null; // {type:'slot', i} | {type:'pl', id}
    const kit = team.kit.home;
    let first = true;
    // re-dibuja sin volver arriba; en el móvil (campo y lista uno debajo del otro) acerca la parte que toca usar ahora
    const render = (go) => {
      const y0 = G.scrollY; const lw = document.querySelector('.lineup .tbl-wrap'); const ly0 = lw ? lw.scrollTop : 0;
      draw();
      if (first) { first = false; return; }
      G.scrollTo(0, y0); const lw2 = document.querySelector('.lineup .tbl-wrap'); if (lw2) lw2.scrollTop = ly0;
      const stacked = G.innerWidth <= 760;
      if (!stacked || !go) return;
      const target = document.querySelector(go === 'list' ? '.lineup .sqpanel' : '.lineup .pitchbox'); if (!target) return;
      const r = target.getBoundingClientRect();
      if (go === 'list' && lw2) { const row = lw2.querySelector('tr.bench1'); if (row) lw2.scrollTop = Math.max(0, row.offsetTop - 40); }
      if (r.top < 0 || r.top > G.innerHeight * 0.45) G.scrollTo({ top: G.scrollY + r.top - 8, behavior: 'smooth' });
    };
    const draw = () => {
      const slots = DB.FORMATIONS[L.formation];
      const squad = DB.teamPlayers(w, tid).sort((a, b) => { const ga = grpOf(a.id), gb = grpOf(b.id); if (ga !== gb) return ga - gb; if (ga === 0) return L.xi.indexOf(a.id) - L.xi.indexOf(b.id); return ['POR', 'DEF', 'MED', 'DEL'].indexOf(a.line) - ['POR', 'DEF', 'MED', 'DEL'].indexOf(b.line) || b.ovr - a.ovr; });
      const pitch = slots.map((s, i) => {
        const p = w.players[L.xi[i]];
        const pen = p ? DB.posPenalty(p, s[0]) : 0; const bad = pen > 3; const warn = pen > 0 && pen <= 3;
        const col = s[0] === 'POR' ? team.kit.gk.p : kit.p;
        const st = 'left:' + (s[2] * 100) + '%;top:' + ((1 - s[1] / 0.75) * 92 + 4) + '%';
        return '<button class="slot ' + (bad ? 'bad ' : warn ? 'warn ' : '') + (sel && sel.type === 'slot' && sel.i === i ? 'sel ' : '') + (p ? '' : 'empty') + '" style="' + st + '" data-act="slot" data-i="' + i + '" aria-label="' + s[0] + ': ' + (p ? esc(p.name) : 'vacío') + '">' +
          '<span class="sh" style="background:' + col + ';color:' + (MF.DB.colorDist(col, '#ffffff') < 120 ? '#111' : '#fff') + '">' + (p ? p.num : '?') + '</span><span class="nm">' + (p ? esc(p.short) + (DB.yelFor(p) >= DB.YEL_LIMIT(DB.ctx) - 1 ? ' 🟨' : '') : '—') + '</span><span class="rl">' + s[0] + (p ? ' · ' + Math.round(DB.effOvr(p, s[0])) : '') + '</span>' + (p ? '<span class="fitbar" title="Estado físico ' + Math.round(p.fit) + '%"><i style="width:' + Math.round(p.fit) + '%;background:' + UI.fitColor(p.fit) + '"></i></span>' : '') + '</button>';
      }).join('');
      const rating = DB.lineupRating(w, L);
      const seg = (k, v, opts) => '<div class="seg">' + opts.map(([x, l]) => '<button class="btn ' + (v === x ? 'on' : '') + '" data-act="tac" data-k="' + k + '" data-v="' + x + '">' + l + '</button>').join('') + '</div>';
      UI.show(UI.head(o.title || 'Alineación', 'Toca un jugador del campo para ver sus posibles cambios · Media del once: ' + rating.toFixed(1), 'done') + '<div class="wrap">' +
        '<div class="panel" style="display:flex;flex-direction:column;gap:8px"><div class="row"><b style="min-width:92px">SISTEMA</b><div class="seg">' + Object.keys(DB.FORMATIONS).map((f) => '<button class="btn ' + (f === L.formation ? 'on' : '') + '" data-act="form" data-f="' + f + '">' + f + '</button>').join('') + '</div></div>' +
        '<div class="row"><b style="min-width:92px">ESTILO</b>' + seg('style', T.style, [['defensiva', 'Defensivo'], ['equilibrada', 'Equilibrado'], ['ofensiva', 'Ofensivo']]) + '</div>' +
        '<div class="row"><b style="min-width:92px">PRESIÓN</b>' + seg('press', T.press, [['baja', 'Baja'], ['media', 'Media'], ['alta', 'Alta']]) + '</div>' +
        '<div class="row"><b style="min-width:92px">PASES</b>' + seg('passing', T.passing, [['corto', 'Cortos'], ['mixto', 'Mixtos'], ['largo', 'Largos']]) + '<span class="spacer"></span><button class="btn alt" data-act="auto">Once automático</button><button class="btn goldb" data-act="done">Confirmar</button></div></div>' +
        (o.compNote ? '<div class="panel" style="padding:8px 12px">' + o.compNote + '</div>' : '') + (o.report ? '<div class="panel report">' + o.report(L, T) + '</div>' : '') +
        '<div class="lineup"><div><div class="pitchwrap"><div class="pitchbox"><div class="cc"></div>' + pitch + '</div>' + subMenu(slots) + '</div><p class="muted">Borde amarillo: juega en otra posición de su misma línea (rinde un poco menos). Borde rojo: juega en otra línea y rinde bastante menos. Los jugadores polivalentes (posiciones extra en gris) no pierden nivel en ellas.</p></div>' +
        '<div class="panel sqpanel" style="padding:6px"><div class="tbl-wrap" style="max-height:70vh;overflow-y:auto"><table class="tbl sq"><thead><tr><th>#</th><th>Pos</th><th>Jugador</th><th class="num">Med</th><th>Físico</th><th class="num hide-sm">Moral</th><th></th></tr></thead><tbody>' +
        squad.map((p, n) => { const i = L.xi.indexOf(p.id); const g = grpOf(p.id); const selSlot = sel && sel.type === 'slot' ? slots[sel.i][0] : null;
          const fits = selSlot && i < 0 && DB.available(p) && DB.posPenalty(p, selSlot) === 0;
          const cnt = [L.xi.filter((x) => x !== null).length, L.bench.length, squad.filter((q) => grpOf(q.id) === 2).length];
          const head = n === 0 || grpOf(squad[n - 1].id) !== g ? '<tr class="sq-grp g' + g + (g === 1 ? ' bench1' : '') + '"><td colspan="7"><b>' + ['Titulares', 'Suplentes', 'No convocados'][g] + '</b> <span>' + (g === 0 ? cnt[0] + '/11' : g === 1 ? cnt[1] + '/' + BENCH_MAX + ' · pueden entrar en el partido' : cnt[2] + ' · no viajan con el equipo') + '</span></td></tr>' : '';
          const bbtn = g === 1 ? '<button class="btn alt sq-bb" data-act="benchDel" data-id="' + p.id + '" title="Quitar de la convocatoria" aria-label="Quitar a ' + esc(p.name) + ' de la convocatoria">−</button>'
            : g === 2 ? '<button class="btn alt sq-bb" data-act="benchAdd" data-id="' + p.id + '" title="Convocar al banquillo" aria-label="Convocar a ' + esc(p.name) + ' al banquillo"' + (DB.available(p) && L.bench.length < BENCH_MAX ? '' : ' disabled') + '>+</button>' : '';
          return head + '<tr class="click r' + g + ' ' + (sel && sel.type === 'pl' && sel.id === p.id ? 'sel ' : '') + (fits ? 'fitpos ' : '') + '" data-act="pl" data-id="' + p.id + '"><td>' + p.num + '</td><td>' + UI.pos(p) + '</td><td>' + esc(p.name) + UI.status(p) + (i >= 0 ? '<span class="tag t-xi">' + DB.FORMATIONS[L.formation][i][0] + '</span>' : g === 1 ? '<span class="tag t-sup">SUP</span>' : '') + '</td><td class="num">' + UI.ovr(p.ovr) + '</td><td style="white-space:nowrap">' + UI.fit(p.fit) + ' <small>' + Math.round(p.fit) + '%</small></td><td class="num hide-sm">' + Math.round(p.mor) + '</td><td style="white-space:nowrap">' + bbtn + '<button class="btn alt" style="min-height:26px;padding:0 6px;font-size:11px" data-act="info" data-id="' + p.id + '" aria-label="Ficha de ' + esc(p.name) + '">i</button></td></tr>'; }).join('') +
        '</tbody></table></div></div></div></div>' + hint(slots),
        {
          done: () => { const v = DB.validLineup(w, tid, L); o.onDone(v, T); },
          cancelSel: () => { sel = null; render(); },
          form: (el) => { L = DB.autoLineup(w, tid, el.dataset.f); sel = null; render(); },
          tac: (el) => { T[el.dataset.k] = el.dataset.v; render(); },
          auto: () => { if (o.autoFn) { const r = o.autoFn(L.formation); L = r.lineup; if (r.tactics) Object.assign(T, r.tactics); if (r.msg) UI.toast(r.msg); } else L = DB.autoLineup(w, tid, L.formation); sel = null; render(); },
          info: (el, e) => { e.stopPropagation(); UI.playerModal(w, +el.dataset.id, {}); },
          benchAdd: (el, e) => { e.stopPropagation(); const p = w.players[+el.dataset.id];
            if (!DB.available(p)) { UI.toast(p.name + (p.inj > 0 ? ' está lesionado.' : ' está sancionado.')); return; }
            if (L.bench.length >= BENCH_MAX) { UI.toast('El banquillo ya tiene ' + BENCH_MAX + ' suplentes: quita antes a uno.'); return; }
            L.bench.push(p.id); if (sel && sel.type === 'pl' && sel.id === p.id) sel = null; render(); },
          benchDel: (el, e) => { e.stopPropagation(); const id = +el.dataset.id; L.bench = L.bench.filter((x) => x !== id); render(); },
          slot: (el) => {
            const i = +el.dataset.i;
            let go = null;
            if (sel && sel.type === 'pl') { assign(i, sel.id); sel = null; }
            else if (sel && sel.type === 'slot' && sel.i !== i) { const t = L.xi[i]; L.xi[i] = L.xi[sel.i]; L.xi[sel.i] = t; sel = null; }
            else if (sel && sel.type === 'slot' && sel.i === i) sel = null;
            else sel = { type: 'slot', i };   // titular elegido: se abre el menú de cambios junto a él
            render(go);
            if (sel && sel.type === 'slot') { const m = document.querySelector('.lu-menu'); if (m) { const b = m.querySelector('button[data-act="sub"]:not([disabled])'); if (b) b.focus({ preventScroll: true }); if (G.innerWidth > 760) { const r = m.getBoundingClientRect(); if (r.bottom > G.innerHeight) G.scrollTo({ top: G.scrollY + r.bottom - G.innerHeight + 12, behavior: 'smooth' }); } } }
          },
          sub: (el) => { const i = sel && sel.type === 'slot' ? sel.i : -1; if (i < 0) return; assign(i, +el.dataset.id); sel = null; render(); },
          subInfo: (el, e) => { e.stopPropagation(); UI.playerModal(w, +el.dataset.id, {}); },
          pl: (el) => {
            const id = +el.dataset.id; let go = null;
            if (sel && sel.type === 'slot') { assign(sel.i, id); sel = null; go = 'pitch'; }   // cambio hecho: vuelve al campo para verlo
            else if (sel && sel.type === 'pl' && sel.id === id) sel = null;
            else { sel = { type: 'pl', id }; go = 'pitch'; }
            render(go);
          },
        }, null, !first);
    };
    // menú de cambios de un titular: suplentes ordenados por lo bien que encajan en ese puesto.
    // Al portero solo lo sustituye otro portero; a los de campo, solo jugadores de campo.
    const subOptions = (slotRole) => {
      const gk = slotRole === 'POR';
      return DB.teamPlayers(w, tid).filter((p) => L.xi.indexOf(p.id) < 0 && (p.role === 'POR') === gk)
        .map((p) => ({ p, pen: DB.posPenalty(p, slotRole), eff: DB.effOvr(p, slotRole), ok: DB.available(p), sup: L.bench.indexOf(p.id) >= 0 }))
        .sort((a, b) => (b.ok - a.ok) || (a.pen - b.pen) || (b.eff - a.eff));
    };
    const subMenu = (slots) => {
      if (!sel || sel.type !== 'slot') return '';
      const i = sel.i; const s = slots[i]; const cur = w.players[L.xi[i]];
      const opts = subOptions(s[0]);
      const grp = (o) => (!o.ok ? 'No disponibles' : o.pen === 0 ? 'Su posición' : o.pen <= 3 ? 'Misma línea' : 'Otra línea');
      let last = null;
      const items = opts.map((o) => {
        const g = grp(o); const h = g !== last ? '<li class="lu-grp">' + g + '</li>' : ''; last = g;
        const p = o.p; const cls = !o.ok ? 'na' : o.pen === 0 ? 'ok' : o.pen <= 3 ? 'warn' : 'bad';
        const diff = cur ? Math.round(o.eff) - Math.round(DB.effOvr(cur, s[0])) : null;
        return h + '<li class="lu-opt ' + cls + '"><button data-act="sub" data-id="' + p.id + '"' + (o.ok ? '' : ' disabled') + ' aria-label="Entra ' + esc(p.name) + ', ' + Math.round(o.eff) + ' de media en ' + s[0] + '">' +
          '<span class="lu-num">' + p.num + '</span>' + UI.pos(p) + '<span class="lu-nm">' + esc(p.short) + UI.status(p) + '</span>' + (o.sup ? '<span class="lu-tag sup" title="Suplente convocado">SUP</span>' : '<span class="lu-tag nc" title="No convocado: si entra, el titular ocupa su lugar">NC</span>') +
          '<span class="lu-fit" title="Estado físico ' + Math.round(p.fit) + '%"><i style="width:' + Math.round(p.fit) + '%;background:' + UI.fitColor(p.fit) + '"></i></span>' +
          '<span class="lu-eff">' + Math.round(o.eff) + '</span>' + (diff !== null && o.ok ? '<span class="lu-diff ' + (diff > 0 ? 'up' : diff < 0 ? 'dn' : '') + '">' + (diff > 0 ? '+' : '') + diff + '</span>' : '<span class="lu-diff"></span>') +
          '</button><button class="lu-i" data-act="subInfo" data-id="' + p.id + '" aria-label="Ficha de ' + esc(p.name) + '">i</button></li>';
      }).join('');
      const top = (1 - s[1] / 0.75) * 92 + 4; const left = s[2] * 100;
      const pos = 'left:' + left + '%;top:' + top + '%;' + '--ax:' + (left < 30 ? '-15%' : left > 70 ? '-85%' : '-50%');
      return '<div class="lu-menu ' + (top < 55 ? 'down' : 'up') + '" style="' + pos + '" role="dialog" aria-label="Cambios para ' + esc(DB.ROLE_NAME[s[0]]) + '">' +
        '<div class="lu-mh"><span><b>' + s[0] + '</b> · ' + (cur ? 'Sale ' + esc(cur.short) + ' (' + Math.round(DB.effOvr(cur, s[0])) + ')' : 'Puesto vacío') + '</span><button class="lu-x" data-act="cancelSel" data-esc="1" aria-label="Cerrar">✕</button></div>' +
        (opts.length ? '<ul>' + items + '</ul>' : '<p class="lu-empty">' + (s[0] === 'POR' ? 'No tienes otro portero en la plantilla.' : 'No hay suplentes de campo.') + '</p>') +
        '<div class="lu-mf">' + (s[0] === 'POR' ? 'Al portero solo lo sustituye otro portero. ' : '') + 'Número grande: media en este puesto. SUP: suplente convocado (el titular pasa al banquillo). NC: no convocado. También puedes tocar otro titular del campo para intercambiarlos.</div></div>';
    };
    // aviso fijo abajo mientras hay un cambio a medias
    const hint = (slots) => {
      if (!sel || sel.type === 'slot') return '';
      let txt; let extra = '';
      if (sel.type === 'slot') { const p = w.players[L.xi[sel.i]]; txt = '<b>' + slots[sel.i][0] + (p ? ' · ' + esc(p.short) : '') + '</b>: toca el jugador que entra. En verde, los de su posición.'; }
      else { const p = w.players[sel.id]; txt = '<b>' + (p ? esc(p.short) : '') + '</b>: toca el puesto del campo donde va a jugar' + (p && grpOf(p.id) === 2 ? ' o convócalo como suplente.' : '.');
        // un no convocado también se puede llevar al banquillo sin meterlo en el once
        if (p && grpOf(p.id) === 2 && DB.available(p)) extra = L.bench.length < BENCH_MAX ? '<button class="btn goldb" data-act="benchAdd" data-id="' + p.id + '">Convocar como suplente</button>' : '<button class="btn alt" disabled title="Quita antes a un suplente">Banquillo lleno (' + BENCH_MAX + '/' + BENCH_MAX + ')</button>'; }
      return '<div style="height:72px" aria-hidden="true"></div><div class="lu-hint" role="status"><span>' + txt + '</span>' + extra + '<button class="btn alt" data-act="cancelSel">Cancelar</button></div>';
    };
    const assign = (i, id) => {
      const p = w.players[id];
      if (!DB.available(p)) { UI.toast(p.name + (p.inj > 0 ? ' está lesionado.' : ' está sancionado.')); return; }
      const cur = L.xi.indexOf(id); const out = L.xi[i];
      if (cur >= 0) { L.xi[cur] = out; L.xi[i] = id; return; }   // dos titulares: se intercambian
      const bi = L.bench.indexOf(id);
      L.xi[i] = id;
      // el que sale ocupa el sitio del que entra: si entra un suplente, el titular pasa al banquillo;
      // si entra un no convocado, el titular va al banquillo si hay hueco y, si no, se queda fuera
      if (bi >= 0) { if (out !== null) L.bench[bi] = out; else L.bench.splice(bi, 1); }
      else if (out !== null) { if (L.bench.length < BENCH_MAX) L.bench.push(out); else UI.toast(w.players[out].short + ' queda no convocado: el banquillo está completo.'); }
      L.bench = L.bench.filter((x) => L.xi.indexOf(x) < 0);
    };
    render();
  };

  // ---------- FICHA DE JUGADOR
  // amarillas acumuladas y sanciones en cada competición
  UI.cardSummary = function (p) {
    const ks = ['liga'].concat(Object.keys(Object.assign({}, p.yelC || {}, p.susC || {})));
    const parts = ks.filter((k, i) => ks.indexOf(k) === i).map((k) => {
      const y = DB.yelFor(p, k), sv = DB.susFor(p, k); if (!y && !sv && k !== 'liga') return '';
      return esc(DB.compName(k)) + ': 🟨 ' + y + '/' + DB.YEL_LIMIT(k) + (sv > 0 ? ' · <b style="color:#c92a2a">sancionado ' + sv + '</b>' : '');
    }).filter(Boolean);
    return parts.join('<br>');
  };
  UI.playerModal = function (w, pid, ctx) {
    const p = w.players[pid]; if (!p) return;
    const t = w.teams[p.team];
    const attrs = [['VEL', 'vel'], ['RES', 'res'], ['AGR', 'agr'], ['CAL', 'cal'], ['PAS', 'pas'], ['TIR', 'tir'], ['REG', 'reg'], ['DEF', 'dfn']];
    if (p.line === 'POR') attrs.unshift(['POR', 'por']);
    const avg = p.st.ps ? (p.st.rat / p.st.ps).toFixed(2) : '—';
    let actions = '';
    if (ctx.actions) actions = ctx.actions;
    UI.modal(p.name, '<div class="pcard"><img class="face" src="' + GFX.face(p, t.kit.home.p, 76) + '" width="76" height="76" alt=""><div style="flex:1;min-width:0"><div class="big">' + esc(p.name) + '</div><div>' + GFX.badgeImg(t, 22) + ' ' + esc(t.name) + ' · Dorsal ' + p.num + '</div><div class="muted">' + DB.ROLE_NAME[p.role] + (p.alt && p.alt.length ? ' (también ' + p.alt.map((r) => DB.ROLE_NAME[r].toLowerCase()).join(' y ') + ')' : '') + ' · ' + p.age + ' años · ' + esc(p.nat) + (p.retiring ? ' · <span class="tag t-inj">SE RETIRA</span>' : '') + (p.gen ? ' · <span class="tag t-gen">generado</span>' : '') + '</div></div><div class="center"><div class="bigovr">' + p.ovr + '</div><div class="muted">MEDIA</div></div></div>' +
      '<div class="grid2" style="gap:6px 16px">' + attrs.map(([l, k]) => '<div class="attr"><span>' + l + '</span><span class="b"><i style="width:' + p.at[k] + '%"></i></span><span>' + p.at[k] + '</span></div>').join('') + '</div>' +
      '<div class="kv"><b>Valor de mercado</b><span>' + U.money(p.value) + '</span><b>Salario</b><span>' + U.money(p.wage) + ' / temporada</span><b>Forma física</b><span>' + UI.fit(p.fit) + ' ' + Math.round(p.fit) + '%</span><b>Moral</b><span>' + Math.round(p.mor) + '/99</span>' +
      '<b>Estado</b><span>' + (p.inj > 0 ? 'Lesionado (' + p.inj + ' jornadas)' : DB.susFor(p) > 0 ? 'Sancionado para el próximo partido (' + esc(DB.compName(DB.ctx)) + ')' : 'Disponible') + '</span>' +
      '<b>Tarjetas</b><span>' + UI.cardSummary(p) + '</span>' +
      '<b>Temporada</b><span>' + p.st.pj + ' PJ · ' + p.st.g + ' goles · ' + p.st.a + ' asist. · ' + p.st.ta + ' TA · ' + p.st.tr + ' TR · nota ' + avg + '</span></div>' + actions, ctx.acts || {});
  };

  MF.UI = UI;
})(typeof window !== 'undefined' ? window : globalThis);
