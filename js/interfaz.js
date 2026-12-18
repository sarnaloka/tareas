/* /23 · Pintar, pestañas, mensajes, navegación, paneles y herramientas */
/* ---------- Pintar ---------- */
function render(){
  const now = new Date();
  if (typeof renderBackupNag === 'function'){ try { renderBackupNag(); renderSpaceNag(); $('#lastCopy').textContent = lastCopyText(); } catch(e){} }
  const pend = db.tasks.filter(t => !t.done);
  const g = grouped(pend);
  $('#nLate').textContent = g.late.length;
  $('#nToday').textContent = g.today.length;
  $('#tkLate').classList.toggle('on', g.late.length > 0);
  $('#tkToday').classList.toggle('on', g.today.length > 0);
  if ('setAppBadge' in navigator){
    const n = g.late.length + g.today.length;
    (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(()=>{});
  }

  /* Solo se pinta la sección que tienes delante; las demás quedan pendientes y se pintan al entrar */
  Object.keys(PAGE_RENDER).forEach(k => dirty.add(k));
  renderPage(tab, g, pend);
  renderNav();
  renderPeople();
}
const PAGE_RENDER = {
  hoy: (g) => renderHoy(g || grouped(db.tasks.filter(t => !t.done))),
  todas: (g, pend) => renderAll(pend || db.tasks.filter(t => !t.done)),
  rutinas: () => renderRoutines(),
  recados: () => renderMessages(),
  prestamos: () => renderLoans(),
  respuestas: () => renderReplies(),
  listados: () => renderLists(),
  eventos: () => renderEvents(),
  difusion: () => renderDif(),
  tickets: () => renderTickets(),
  recibos: () => renderRecibos(),
  ajustes: () => renderSettings()
};
const dirty = new Set(Object.keys(PAGE_RENDER));
function renderPage(t, g, pend){ const f = PAGE_RENDER[t]; if (!f) return; f(g, pend); dirty.delete(t); }
function renderHoy(g){
  const open = msgsOpen().length, out = loansOut(), lateLoans = out.filter(loanLate).length;
  const notes = [];
  if (open) notes.push(`<button class="spill warn" type="button" data-go="recados">${ic('msg')}<span>${plural(open, 'recado', 'recados')} por entregar</span></button>`);
  if (lateLoans) notes.push(`<button class="spill err" type="button" data-go="prestamos">${ic('key')}<span>${plural(lateLoans, 'préstamo atrasado', 'préstamos atrasados')}</span></button>`);
  const rTot = db.routines.reduce((a, r) => a + r.items.length, 0), rDone = db.routines.reduce((a, r) => a + routineDone(r), 0);
  const tkr = tkToReview().length;
  if (tkr) notes.push(`<button class="spill err" type="button" data-go="tickets">${ic('ticket')}<span>${plural(tkr, 'caso para revisar', 'casos para revisar')}</span></button>`);
  if (rTot && rDone < rTot) notes.push(`<button class="spill warn" type="button" data-go="rutinas">${ic('rutina')}<span>Rutinas <span class="num">${rDone}/${rTot}</span></span></button>`);
  $('#hoyNotes').innerHTML = notes.join('');
  let hoy = groupHTML('late', g.late) + groupHTML('today', g.today) + groupHTML('tomorrow', g.tomorrow) + groupHTML('sin', g.sin.filter(t => t.star), 'Importantes sin fecha');
  if (!hoy){
    const rest = g.week.length + g.later.length + g.sin.length;
    hoy = `<div class="empty"><p><b>Nada para hoy ni para mañana.</b></p><small>${rest ? `Tienes ${plural(rest, 'tarea', 'tareas')} para más adelante en <a href="#" data-go="todas">Todas</a>.` : 'Escribe una tarea para empezar.'}</small></div>`;
  }
  $('#hoyList').innerHTML = hoy;
  if (typeof renderHoyClases === 'function') renderHoyClases();
}

/* Pestañas de vista (raya que se desliza: pick23.js). Las pastillas quedan para filtrar. */
let routineView = null;
const VIEW = { tareas: 'pend', recados: 'open', prestamos: 'out', ajustes: 'datos', sobre: 'info' };
const ftabs = (name, items, cur, extra = '') => `<div class="ftabs" role="tablist" data-ftabs="${name}">${items.map(([k, l, n, warn]) =>
  `<button class="ftab" role="tab" type="button" data-view="${name}:${esc(k)}" aria-selected="${k === cur}">${esc(l)}${n != null ? `<span class="num${warn ? ' warn' : ''}">${n}</span>` : ''}</button>`).join('')}${extra}</div>`;
document.addEventListener('click', e => {
  if (e.target.closest('#rutAdd')){ $('#newRoutine').click(); return; }
  const b = e.target.closest('[data-view]'); if (!b) return;
  const [name, k] = b.dataset.view.split(':');
  if (b.id === 'rutAdd') return;
  if (name === 'tk'){ tkFilter = k; renderTickets(); return; }
  if (name === 'rut'){ routineView = k; editingRoutine = null; renderRoutines(); return; }
  if (name === 'lang'){ db.lang = k; save(); return; }
  if (VIEW[name] === k) return;
  VIEW[name] = k;
  if (name === 'ajustes') showSettingsTab(); else if (name === 'sobre') renderSobre(); else render();
});
function showSettingsTab(){
  $('#ajTabs').innerHTML = ftabs('ajustes', [['datos', 'Copia y datos'], ['apariencia', 'Apariencia'], ['etiquetas', 'Etiquetas'], ['nombres', 'Nombres'], ['eventos', 'Eventos'], ['herramientas', 'Herramientas']], VIEW.ajustes);
  if (VIEW.ajustes === 'apariencia') renderTheme();
  if (VIEW.ajustes === 'datos') renderSpace();
  $$('#v-ajustes [data-sec]').forEach(p => p.hidden = p.dataset.sec !== VIEW.ajustes);
}

/* ---------- Mensajes ---------- */
let toastTimer;
function toast(kind, text, undo){
  clearTimeout(toastTimer);
  $('#toast').innerHTML = `<div class="msg ${kind}" role="status"><span>${esc(text)}</span>${undo ? '<button type="button" id="undoBtn">Deshacer</button>' : ''}</div>`;
  if (undo){ lastUndo = { fn: undo, at: Date.now() }; $('#undoBtn').onclick = runUndo; }
  toastTimer = setTimeout(() => $('#toast').innerHTML = '', undo ? 15000 : 3500);
}
/* Deshacer: el botón dura 15 s, y lo último se puede deshacer con ⌘Z / Ctrl+Z durante 10 minutos */
let lastUndo = null;
function runUndo(){ const u = lastUndo; if (!u) return; lastUndo = null; $('#toast').innerHTML = ''; u.fn(); }
document.addEventListener('keydown', e => {
  if (!(e.metaKey || e.ctrlKey) || e.shiftKey || (e.key !== 'z' && e.key !== 'Z')) return;
  if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
  if (!lastUndo || Date.now() - lastUndo.at > 6e5) return;
  e.preventDefault(); runUndo();
});

/* ---------- Navegación y paneles ---------- */
const ICONS = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>',
  shield: '<path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16.2 9.6"/>',
  rutina: '<path d="M10 6h10M10 12h10M10 18h10"/><path d="M3.5 6.2l1.4 1.4 2.4-2.6M3.5 12.2l1.4 1.4 2.4-2.6"/><circle cx="5.2" cy="18" r="1.4"/>',
  msg: '<path d="M4 5h16v11H9.5L4 20z"/><path d="M8 9.5h8M8 12.5h5"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8.5-8.5M16 7l2.5 2.5M13.8 9.2l2 2"/>',
  table: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M3.5 14.5h17M9.5 9.5v10"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/>',
  mega: '<path d="M3.5 10v4h3l7 4.5v-13L6.5 10z"/><path d="M17 9a4.5 4.5 0 0 1 0 6M19.3 6.6a8 8 0 0 1 0 10.8"/>',
  text: '<rect x="4.5" y="3.5" width="15" height="17" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  cash: '<rect x="3" y="6.5" width="18" height="12" rx="2"/><circle cx="12" cy="12.5" r="2.4"/><path d="M6.5 9.5v6M17.5 9.5v6"/>',
  hourglass: '<path d="M7 3.5h10M7 20.5h10M8 3.5c0 4.5 8 5 8 8.5s-8 4-8 8.5M16 3.5c0 4.5-8 5-8 8.5s8 4 8 8.5"/>',
  star: '<path d="M12 3.5l2.5 5.3 5.8.7-4.3 4 1.1 5.7L12 16.4l-5.1 2.8 1.1-5.7-4.3-4 5.8-.7z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.1"/>',
  briefcase: '<rect x="3.5" y="7" width="17" height="12.5" rx="2.2"/><path d="M9 7V5.3h6V7M3.5 12.5h17"/>',
  gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
  ticket: '<path d="M3.5 7h17v3a2 2 0 0 0 0 4v3h-17v-3a2 2 0 0 0 0-4z"/><path d="M9 10.5h6M9 13.5h4"/>',
  receipt: '<path d="M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21z"/><path d="M9 8h6M9 11.5h6M9 15h3.5"/>',
  dots: '<circle cx="5.5" cy="12" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="18.5" cy="12" r="1.5" fill="currentColor"/>'
};
const ic = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>`;
const NAV = [
  { id:'hoy', label:'Hoy', icon:'sun', group:'Mi día' },
  { id:'todas', label:'Tareas', icon:'check', group:'Mi día' },
  { id:'rutinas', label:'Rutinas', icon:'rutina', group:'Mi día' },
  { id:'recados', label:'Recados', icon:'msg', group:'Recepción' },
  { id:'tickets', label:'Casos', icon:'ticket', group:'Recepción' },
  { id:'prestamos', label:'Préstamos', icon:'key', group:'Recepción' },
  { id:'eventos', label:'Eventos', icon:'clock', group:'Recepción' },
  { id:'difusion', label:'Comunicados', icon:'mega', group:'Comunicación' },
  { id:'respuestas', label:'Respuestas', icon:'text', group:'Comunicación' },
  { id:'listados', label:'Listados', icon:'table', group:'Listados' },
  { id:'caja', label:'Caja', icon:'cash', group:'Gestión' },
  { id:'horas', label:'Horas', icon:'hourglass', group:'Gestión' },
  { id:'festival', label:'Festival', icon:'star', group:'Gestión' },
  { id:'recibos', label:'Recibos', icon:'receipt', group:'Gestión' },
  { id:'ajustes', label:'General', icon:'gear', group:'' },
  { id:'sobre', label:'Sobre /23', icon:'info', group:'' }
];
const TABS = NAV.map(n => n.id);
const AREAS = [
  { id:'hoy', label:'Hoy', icon:'sun', pages:['hoy'] },
  { id:'tareas', label:'Tareas', icon:'check', pages:['todas', 'rutinas'] },
  { id:'recepcion', label:'Recepción', icon:'msg', pages:['recados', 'tickets', 'prestamos', 'eventos'] },
  { id:'gestion', label:'Gestión', icon:'briefcase', pages:['caja', 'horas', 'festival', 'recibos'] },
  { id:'listados', label:'Listados', icon:'table', pages:['listados'] },
  { id:'comunicacion', label:'Comunicación', icon:'mega', pages:['difusion', 'respuestas'] },
  { id:'ajustes', label:'Ajustes', icon:'gear', pages:['ajustes', 'sobre'] }
];
const MAIN_AREAS = ['hoy', 'tareas', 'recepcion', 'gestion', 'listados'];
const areaOf = t => AREAS.find(a => a.pages.includes(t)) || AREAS[0];
const pageOf = id => NAV.find(i => i.id === id);
const lastPage = {};
const COMPOSER = { hoy:'addForm', todas:'addForm', recados:'recForm', tickets:'tkNewForm', prestamos:'preForm', eventos:'evForm', difusion:'difForm', respuestas:'resForm' };
const FAB_LABEL = { hoy:'Nueva tarea', todas:'Nueva tarea', rutinas:'Nueva rutina', recados:'Nuevo recado', tickets:'Nuevo caso', prestamos:'Nuevo préstamo', listados:'Nuevo listado', eventos:'Nuevo evento', difusion:'Nuevo comunicado', respuestas:'Nueva respuesta' };
const HINT = {
  listados: ['Listados', 'Escribe directamente en las celdas. Toca el nombre de una persona para añadir una nota, o el de una columna para ordenar por ella. Con «Editar listado» añades y mueves columnas.'],
  rutinas: ['Rutinas', 'Marca los pasos a medida que los haces. Mañana empiezan de cero.'],
  ajustes: ['Ajustes', 'Etiquetas, nombres guardados, tipos de evento, ajustes de cada herramienta y copia de seguridad.'],
  sobre: ['Sobre /23', 'Versión, novedades, privacidad y licencias.'],
  caja: ['Caja', ''], horas: ['Horas', ''], festival: ['Festival', '']
};
const wideMQ = matchMedia('(min-width:1200px)');
let editing = false, panelForm = null;

function fechaHoy(){ return fmtLong.format(new Date()).replace(/^./, c => c.toUpperCase()); }
function badgeFor(id){
  if (id === 'hoy'){ const n = db.tasks.filter(t => !t.done && bucket(t) === 'late').length; return { n, late: true }; }
  if (id === 'recados') return { n: msgsOpen().length, late: false };
  if (id === 'tickets') return { n: tkToReview().length, late: true };
  if (id === 'prestamos'){ const out = loansOut(); return { n: out.length, late: out.some(loanLate) }; }
  return { n: 0, late: false };
}
function navBtn(item, cls = ''){
  const b = badgeFor(item.id);
  return `<button class="nv ${cls}" type="button" data-nav="${item.id}"${tab === item.id ? ' aria-current="page"' : ''} title="${item.label}"><span class="ic">${ic(item.icon)}</span><span class="lb">${item.label}</span>${b.n ? `<span class="badge num${b.late ? ' late' : ''}">${b.n}</span>` : ''}</button>`;
}
function subFor(t){
  const pend = db.tasks.filter(x => !x.done).length;
  switch (t){
    case 'hoy': return new Intl.DateTimeFormat('es-ES', { weekday:'long', day:'numeric', month:'short' }).format(new Date()).replace(/^./, c => c.toUpperCase());
    case 'todas': return plural(pend, 'pendiente', 'pendientes');
    case 'rutinas': return 'Se vacían solas cada día';
    case 'recados': return plural(msgsOpen().length, 'por entregar', 'por entregar');
    case 'tickets': { const o = db.tickets.filter(t => t.status === 'abierto').length, w = db.tickets.filter(t => t.status === 'esperando').length; return `${plural(o, 'abierto', 'abiertos')} · ${w} esperando`; }
    case 'prestamos': return plural(loansOut().length, 'cosa prestada', 'cosas prestadas');
    case 'listados': return plural(db.lists.length, 'listado', 'listados');
    case 'eventos': return plural(db.events.length, 'evento', 'eventos');
    case 'difusion': return plural(db.broadcasts.length, 'mensaje enviado', 'mensajes enviados');
    case 'respuestas': return plural(db.replies.length, 'respuesta guardada', 'respuestas guardadas');
    case 'caja': return 'Cierre de caja';
    case 'horas': return 'Horas de profes';
    case 'festival': return 'Registro de entradas';
    default: return '';
  }
}
function badgeArea(a){
  const bs = a.pages.map(badgeFor);
  return { n: bs.reduce((x, b) => x + b.n, 0), late: bs.some(b => b.n && b.late) };
}
function areaBtn(a){
  const b = badgeArea(a), cur = areaOf(tab).id === a.id;
  return `<button class="nv" type="button" data-area="${a.id}"${cur ? ' aria-current="page"' : ''} title="${a.label}"><span class="ic">${ic(a.icon)}</span><span class="lb">${a.label}</span>${b.n ? `<span class="badge num${b.late ? ' late' : ''}">${b.n}</span>` : ''}</button>`;
}
function renderSubtabs(){
  const a = areaOf(tab);
  $('#subtabs').innerHTML = a.pages.length > 1 ? a.pages.map(id => {
    const p = pageOf(id), b = badgeFor(id);
    return `<button class="stb" type="button" data-nav="${id}"${id === tab ? ' aria-current="page"' : ''}>${p.label}${b.n ? `<span class="badge num${b.late ? ' late' : ''}">${b.n}</span>` : ''}</button>`;
  }).join('') : '';
  const cur = $('#subtabs [aria-current]'); if (cur){ const st = $('#subtabs'); st.scrollLeft = Math.max(0, cur.offsetLeft - 14); }
}
let navSig = '';
/* Botón «Más» del móvil: si estás en una sección de dentro, lleva su nombre y su icono */
function moreInner(inMain, n, late){
  const p = pageOf(tab), lb = inMain ? 'Más' : (tab === 'ajustes' ? 'Ajustes' : p.label);
  return `<span class="ic">${ic(inMain ? 'dots' : p.icon)}</span><span class="lb">${lb}</span>${n ? `<span class="badge num${late ? ' late' : ''}">${n}</span>` : ''}`;
}
function renderNav(){
  const a = areaOf(tab);
  const inMainA = MAIN_AREAS.includes(a.id);
  /* En el móvil, lo que se abre desde «Más» ya es la sección: título con su nombre y sin pestañas de área encima (dos niveles como mucho) */
  document.body.classList.toggle('in-more', !inMainA);
  $('#secTitle').textContent = !inMainA && !sideMQ.matches ? (tab === 'ajustes' ? 'Ajustes' : pageOf(tab).label) : a.label;
  $('#secSub').textContent = subFor(tab);
  renderSubtabs();
  const sig = AREAS.map(x => { const b = badgeArea(x); return x.id + b.n + b.late; }).join() + fechaHoy();
  const inMain = MAIN_AREAS.includes(a.id);
  if (sig === navSig && $('#side').children.length){
    $$('[data-area]').forEach(b => b.dataset.area === a.id ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    $$('[data-more]').forEach(b => { inMain ? b.removeAttribute('aria-current') : b.setAttribute('aria-current', 'page'); const bd = b.querySelector('.badge'); b.innerHTML = moreInner(inMain, bd ? +bd.textContent : 0, !!(bd && bd.classList.contains('late'))); });
    $$('#moreGrid [data-nav]').forEach(b => b.dataset.nav === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    return;
  }
  navSig = sig;
  const extras = AREAS.filter(x => !MAIN_AREAS.includes(x.id));
  const eb = extras.map(badgeArea);
  const moreN = eb.reduce((x, b) => x + b.n, 0), moreLate = eb.some(b => b.n && b.late);
  const more = `<button class="nv more" type="button" data-more${inMain ? '' : ' aria-current="page"'}>${moreInner(inMain, moreN, moreLate)}</button>`;
  $('#bottomnav').innerHTML = AREAS.filter(x => MAIN_AREAS.includes(x.id)).map(areaBtn).join('') + more;
  $('#side').innerHTML = `<div class="brand"><img class="logo" src="logo.svg" alt="/23"><div class="brand-txt"><b>Recepción</b><span>${esc(subFor('hoy'))}</span></div></div>`
    + AREAS.map(areaBtn).join('')
    + '<div class="shortcuts"><b>N</b> crear · <b>/</b> buscar · <b>1</b>–<b>7</b> áreas</div>';
  $('#moreGrid').innerHTML = extras.map(x => `<div class="more-grp"><h3>${x.label}</h3><div class="more-grid">${x.pages.map(id => navBtn(pageOf(id))).join('')}</div></div>`).join('');
  ['#bottomnav', '#side'].forEach(sel => { const n = $(sel); n.insertAdjacentHTML('afterbegin', '<span class="blob" aria-hidden="true"></span>'); n.classList.add('has-blob'); });
  requestAnimationFrame(() => moveBlobs(false));
}
document.addEventListener('click', e => {
  const ar = e.target.closest('[data-area]');
  if (ar){ const a = AREAS.find(x => x.id === ar.dataset.area); go(lastPage[a.id] || a.pages[0]); return; }
  const n = e.target.closest('[data-nav]');
  if (n){ if ($('#moreDlg').open) $('#moreDlg').close(); go(n.dataset.nav); return; }
  if (e.target.closest('[data-more]')) $('#moreDlg').showModal();
  const g = e.target.closest('[data-go]'); if (g){ e.preventDefault(); if (g.dataset.go === 'ajustes') VIEW.ajustes = 'datos'; go(g.dataset.go); }
  const tc = e.target.closest('[data-toolcfg]'); if (tc) openToolSettings(tc.dataset.toolcfg);
});
$('#moreDlg').addEventListener('click', e => { if (e.target === $('#moreDlg')) $('#moreDlg').close(); });

function home(el){ $('#store').appendChild(el); }
function showComposer(){
  if (!wideMQ.matches) return;
  [...$('#detail').children].forEach(home);
  const id = COMPOSER[tab];
  if (id){ $('#detail').appendChild($('#' + id)); panelForm = id; }
  else {
    const h = HINT[tab] || ['', ''];
    $('#hintTitle').textContent = h[0]; $('#hintText').textContent = h[1];
    $('#detail').appendChild($('#hintBox')); panelForm = null;
  }
  editing = false;
}
const coarseMQ = matchMedia('(pointer: coarse)');
const sideMQ = matchMedia('(min-width:700px)');   // desde aquí hay barra lateral con todas las áreas
function openPanel(id, isEdit = true){
  const f = $('#' + id);
  if (wideMQ.matches){
    [...$('#detail').children].forEach(home);
    $('#detail').appendChild(f); $('#detail').scrollTop = 0;
  } else {
    [...$('#sheetHost').children].forEach(home);
    $('#sheetHost').appendChild(f);
    if (!$('#panelDlg').open) $('#panelDlg').showModal();
    /* Al editar con el dedo no se abre el teclado solo: el foco va a la ficha, no al primer campo */
    if (isEdit && coarseMQ.matches){ const sh = $('#sheetHost'); sh.tabIndex = -1; sh.focus({ preventScroll: true }); }
  }
  panelForm = id; editing = isEdit;
  panelSnap = null;
  if (isEdit) requestAnimationFrame(() => requestAnimationFrame(() => { if (panelForm === id) panelSnap = formState(f); }));
}
/* Cambios sin guardar: al cerrar una ficha de edición con cambios, se pregunta */
let panelSnap = null;
function formState(f){
  if (!f) return '';
  const vals = [...f.querySelectorAll('input,select,textarea')].map(e => (e.type === 'checkbox' || e.type === 'radio') ? e.checked : e.value);
  const on = [...f.querySelectorAll('[aria-pressed="true"],[aria-checked="true"],[aria-selected="true"]')].map(b => JSON.stringify(b.dataset));
  const items = [...f.querySelectorAll('li')].map(li => li.textContent.trim());
  return JSON.stringify([vals, on, items]);
}
const panelDirty = () => editing && panelForm && panelSnap !== null && formState($('#' + panelForm)) !== panelSnap;
function tryClosePanel(){
  if (!panelDirty()){ closePanel(); return; }
  $('#dirtyDlg').showModal(); $('#dirtySave').focus();
}
$('#dirtySave').onclick = () => { $('#dirtyDlg').close(); const f = $('#' + panelForm); if (f) f.requestSubmit(); };
$('#dirtyDiscard').onclick = () => { $('#dirtyDlg').close(); panelSnap = null; closePanel(); };
$('#dirtyKeep').onclick = () => $('#dirtyDlg').close();
$('#dirtyDlg').addEventListener('cancel', e => { e.preventDefault(); $('#dirtyDlg').close(); });
function closePanel(){
  editing = false;
  $$('.row.sel').forEach(r => r.classList.remove('sel'));
  if (wideMQ.matches) showComposer();
  else if ($('#panelDlg').open) $('#panelDlg').close();
}
const doneCompose = () => { if (!wideMQ.matches) closePanel(); };
$('#panelDlg').addEventListener('close', () => { editing = false; panelForm = null; setTimeout(() => { if (!$('#panelDlg').open) [...$('#sheetHost').children].forEach(home); }, 300); });
$('#panelDlg').addEventListener('click', e => { if (e.target === $('#panelDlg')) tryClosePanel(); });
$('#panelDlg').addEventListener('cancel', e => { if (panelDirty()){ e.preventDefault(); tryClosePanel(); } });   // Esc en el móvil
document.addEventListener('click', e => { if (e.target.closest('[data-close]')) tryClosePanel(); });
document.addEventListener('keydown', e => {   // Esc en el ordenador: cierra la ficha de edición del panel lateral
  if (e.key !== 'Escape' || !wideMQ.matches || !editing || $('#dirtyDlg').open || document.querySelector('dialog[open]')) return;
  if (!$('#detail').contains(document.activeElement) && document.activeElement !== document.body) return;
  e.preventDefault(); tryClosePanel();
});
wideMQ.addEventListener('change', () => {
  const id = panelForm, ed = editing;
  if (wideMQ.matches){
    if ($('#panelDlg').open) $('#panelDlg').close();
    if (ed && id) openPanel(id, true); else showComposer();
  } else {
    [...$('#detail').children].forEach(home);
    if (ed && id) openPanel(id, true);
  }
});
function focusFirst(id){
  setTimeout(() => { const el = $('#' + id).querySelector('input:not(.sr-date):not([type=hidden]),textarea'); if (el) el.focus(); }, 80);
}
function openComposer(){
  if (tab === 'rutinas'){ $('#newRoutine').click(); return; }
  if (tab === 'listados'){ newList(); return; }
  const id = COMPOSER[tab]; if (!id) return;
  if (wideMQ.matches) showComposer(); else openPanel(id, false);
  focusFirst(id);
}
$('#fab').onclick = openComposer;

function go(t, push = true){
  if (!TABS.includes(t)) t = 'hoy';
  if (t !== tab && document.startViewTransition && !reduced.matches && $('#side').children.length){
    const vt = document.startViewTransition(() => goNow(t, push));
    // si se cambia de página muy seguido, el navegador salta la animación anterior: no es un error
    vt.ready.catch(() => {}); vt.finished.catch(() => {}); if (vt.updateCallbackDone) vt.updateCallbackDone.catch(() => {});
  } else goNow(t, push);
}
function blobTarget(nav){
  const cur = [...nav.querySelectorAll('.nv[aria-current="page"]')].find(x => x.offsetParent);
  if (!cur) return null;
  const desktopRow = nav.id === 'side' && wideMQ.matches;
  const el = desktopRow ? cur : cur.querySelector('.ic');
  const nr = nav.getBoundingClientRect(), r = el.getBoundingClientRect();
  return { l: r.left - nr.left + nav.scrollLeft, t: r.top - nr.top + nav.scrollTop, w: r.width, h: r.height, rad: desktopRow ? 9 : r.height / 2 };
}
function placeBlob(b, p){ b.style.transform = `translate(${p.l}px, ${p.t}px)`; b.style.width = p.w + 'px'; b.style.height = p.h + 'px'; b.style.borderRadius = p.rad + 'px'; }
function moveBlobs(animate = true){
  ['#bottomnav', '#side'].forEach(sel => {
    const nav = $(sel), b = nav && nav.querySelector('.blob'); if (!b) return;
    const to = blobTarget(nav);
    if (!to){ b.style.opacity = 0; return; }
    b.style.opacity = 1;
    const from = b._pos;
    b._pos = to;
    clearTimeout(b._t);
    if (!animate || !from || reduced.matches){ b.style.transition = 'none'; placeBlob(b, to); return; }
    // fase 1: se estira hasta abarcar origen y destino; fase 2: se recoge con rebote
    const u = { l: Math.min(from.l, to.l), t: Math.min(from.t, to.t), rad: Math.min(from.rad, to.rad) };
    u.w = Math.max(from.l + from.w, to.l + to.w) - u.l; u.h = Math.max(from.t + from.h, to.t + to.h) - u.t;
    b.style.transition = 'transform .17s cubic-bezier(.5,0,.75,0), width .17s cubic-bezier(.5,0,.75,0), height .17s cubic-bezier(.5,0,.75,0)';
    placeBlob(b, u);
    b._t = setTimeout(() => { b.style.transition = 'transform .55s var(--spring), width .55s var(--spring), height .55s var(--spring), border-radius .3s'; placeBlob(b, to); }, 170);
  });
}
addEventListener('resize', () => moveBlobs(false));
wideMQ.addEventListener('change', () => setTimeout(() => moveBlobs(false), 50));
document.addEventListener('pointerdown', e => {
  if (reduced.matches) return;
  const el = e.target.closest('.btn,.fab,.nv,.tick,.chips button,.pill,.spill,.seg button'); if (!el) return;
  const r = el.getBoundingClientRect();
  el.style.setProperty('--rx', (e.clientX - r.left) + 'px'); el.style.setProperty('--ry', (e.clientY - r.top) + 'px');
  el.classList.remove('rippling'); void el.offsetWidth; el.classList.add('rippling');
  clearTimeout(el._rt); el._rt = setTimeout(() => el.classList.remove('rippling'), 700);
});

/* ---------- Ajustes de cada herramienta ---------- */
const TOOL_CFG_TAB = { caja: '[data-v="aju"]', horas: '[data-t="aju"]', festival: '[data-v="cfg"]' };
async function openToolSettings(id){
  go(id);
  const fr = await loadTool(id);
  setTimeout(() => { const b = fr.contentDocument && fr.contentDocument.querySelector(TOOL_CFG_TAB[id]); if (b) b.click(); }, 60);
}

/* ---------- Herramientas: Caja, Horas y Festival ---------- */
const TOOLS = { caja: { key: 'caja.', app: 'cierre-caja', msg: 'bkMsg', name: 'Caja' }, horas: { key: 'profes.', app: 'horas-profes', msg: 'bmsg', name: 'Horas' }, festival: { key: 'fest.', app: 'registro-festival', msg: 'bmsg', name: 'Festival' } };
const TOOL_PREFIXES = ['caja.', 'profes.', 'fest.'];
function toolFrame(id){ return $('#v-' + id + ' iframe'); }
function loadTool(id){
  const fr = toolFrame(id);
  if (fr.src) return fr._ready || Promise.resolve(fr);
  fr._ready = new Promise(res => fr.addEventListener('load', () => res(fr), { once: true }));
  fr.src = fr.dataset.src;
  return fr._ready;
}
function sizeTools(){
  const top = $('.topbar').getBoundingClientRect().height;
  document.documentElement.style.setProperty('--tool-h', Math.max(320, innerHeight - top) + 'px');
}
function setToolMode(t){
  const isTool = !!TOOLS[t];
  document.body.classList.toggle('tool-mode', isTool);
  if (isTool){ loadTool(t); requestAnimationFrame(sizeTools); }
  if (t === 'hoy') renderHoyClases();
}
addEventListener('resize', () => { if (TOOLS[tab]) sizeTools(); });

function goNow(t, push){
  tab = t;
  if (dirty.has(t)) renderPage(t);
  TABS.forEach(k => $('#v-' + k).hidden = k !== t);
  const item = pageOf(t), area = areaOf(t);
  lastPage[area.id] = t;
  document.title = (area.pages.length > 1 ? item.label + ' · ' : '') + area.label + ' · /23';
  if (t === 'sobre') renderSobre();
  $('#tickets').hidden = t !== 'hoy';
  setToolMode(t);
  $('#fab').hidden = !FAB_LABEL[t];
  $('#fab').setAttribute('aria-label', FAB_LABEL[t] || '');
  $('#fab').title = FAB_LABEL[t] || '';
  if ($('#panelDlg').open) $('#panelDlg').close();
  $('#toast').innerHTML = '';
  showComposer();
  renderNav();
  moveBlobs(true);
  if (push && location.hash !== '#' + t) history.pushState(null, '', '#' + t);
  window.scrollTo(0, 0);
}
window.addEventListener('popstate', () => go(location.hash.slice(1) || 'hoy', false));
$('#tkLate').onclick = $('#tkToday').onclick = e => {
  const key = e.currentTarget.id === 'tkLate' ? 'late' : 'today';
  const jump = () => { const g = $('#hoyList .group.' + key); if (g){ const tb = $('.topbar'); scrollTo({ top: g.getBoundingClientRect().top + scrollY - (tb && getComputedStyle(tb).position === 'sticky' ? tb.offsetHeight : 0) - 8, behavior: reduced.matches ? 'auto' : 'smooth' }); } };
  if (tab === 'hoy') jump(); else { go('hoy'); setTimeout(jump, 350); }
};
