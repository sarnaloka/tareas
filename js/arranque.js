/* /23 · Instalación, teclado, actualización y arranque */
/* ---------- Instalación, teclado y actualización ---------- */
let installEvt;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; $('#installBtn').hidden = false; });
$('#installBtn').onclick = async () => { if (!installEvt) return; installEvt.prompt(); await installEvt.userChoice; installEvt = null; $('#installBtn').hidden = true; };
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(()=>{});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(()=>{});

document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.closest('input,textarea,select') || $('#panelDlg').open || $('#moreDlg').open || $('#newsDlg').open || $('#gsDlg').open) return;
  if (e.key === 'n' || e.key === 'N'){ e.preventDefault(); openComposer(); }
  else if (e.key === '/'){ const sInput = $('#v-' + tab + ' input[type=search]'); e.preventDefault(); if (sInput) sInput.focus(); else openSearch(); }
  else if (/^[1-6]$/.test(e.key)){ const a = AREAS[Number(e.key) - 1]; e.preventDefault(); go(lastPage[a.id] || a.pages[0]); }
  /* Listas de tareas con teclado: j/k bajan y suben, x marca hecha, e o Intro abre para editar */
  else if (e.key === 'j' || e.key === 'k'){
    const rows = kbRows(); if (!rows.length) return;
    e.preventDefault();
    const i = rows.findIndex(r => r.dataset.task === kbId);
    const n = i < 0 ? 0 : Math.max(0, Math.min(rows.length - 1, i + (e.key === 'j' ? 1 : -1)));
    kbId = rows[n].dataset.task; kbMark(true);
  }
  else if ((e.key === 'x' || e.key === 'e' || (e.key === 'Enter' && document.activeElement === document.body)) && kbId){
    const r = kbRows().find(x => x.dataset.task === kbId); if (!r) return;
    const target = r.querySelector(e.key === 'x' ? '.check' : '.body'); if (!target) return;
    e.preventDefault(); target.click();
  }
  else if (e.key === 'Escape' && kbId){ kbId = null; kbMark(); }
});
let kbId = null;
function kbRows(){ return [...document.querySelectorAll('#v-' + tab + ' .row[data-task]')].filter(r => r.offsetParent); }
function kbMark(scroll){
  document.querySelectorAll('.row.kb').forEach(r => r.classList.remove('kb'));
  const r = kbId && kbRows().find(x => x.dataset.task === kbId); if (!r) return;
  r.classList.add('kb');
  if (scroll) r.scrollIntoView({ block: 'nearest', behavior: reduced.matches ? 'auto' : 'smooth' });
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !editing && !$('#panelDlg').open){ db = load(); render(); }
});
setInterval(() => { if (!editing && !$('#panelDlg').open && !document.activeElement.closest('form,.lgrid')) render(); }, 60000);

if (!db.people.length){
  [...db.messages.flatMap(m => [m.para, m.de]), ...db.loans.map(l => l.quien)].forEach(n => n && person(n));
  if (db.people.length) localStorage.setItem(KEY, JSON.stringify(db));
}
/* Deslizar una tarea hacia la derecha para completarla */
let sw = null, swSuppress = false;
document.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse') return;
  const row = e.target.closest('.row[data-task]:not(.done)'); if (!row) return;
  sw = { row, x: e.clientX, y: e.clientY, id: e.pointerId, active: false, dx: 0 };
});
document.addEventListener('pointermove', e => {
  if (!sw || e.pointerId !== sw.id) return;
  const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
  if (!sw.active){
    if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)){ sw = null; return; }
    if (dx < 12) return;
    sw.active = true; sw.row.classList.add('swiping');
  }
  sw.dx = Math.max(0, dx);
  sw.row.style.setProperty('--dx', sw.dx + 'px');
  const armed = sw.dx > Math.min(140, sw.row.offsetWidth * .35);
  if (armed !== sw.row.classList.contains('armed')){ sw.row.classList.toggle('armed', armed); if (armed) buzz(8); }
}, { passive: true });
function endSwipe(){
  if (!sw) return;
  const { row, active } = sw; sw = null;
  if (!active) return;
  const armed = row.classList.contains('armed');
  row.classList.remove('swiping', 'armed');
  if (armed){ row.style.transform = `translateX(${Math.min(row.offsetWidth * .5, 160)}px)`; row.querySelector('.check').click(); }
  else { row.classList.add('snap'); row.style.setProperty('--dx', '0px'); setTimeout(() => row.classList.remove('snap'), 260); }
  swSuppress = true; setTimeout(() => { swSuppress = false; }, 350);
}
document.addEventListener('pointerup', endSwipe);
document.addEventListener('pointercancel', endSwipe);
document.addEventListener('click', e => { if (swSuppress && e.target.closest('.row[data-task]')){ e.stopImmediatePropagation(); e.preventDefault(); } }, true);

/* Filas que se desplazan de lado (pestañas y filtros): un degradado en el borde avisa de que hay más */
const FADE_SEL = '.subtabs, .pills, .ftabs';
function edgeFade(el){
  const max = el.scrollWidth - el.clientWidth;
  el.classList.toggle('fade-r', max > 2 && el.scrollLeft < max - 2);
  el.classList.toggle('fade-l', max > 2 && el.scrollLeft > 2);
}
const fadeAll = () => document.querySelectorAll(FADE_SEL).forEach(edgeFade);
document.addEventListener('scroll', e => { if (e.target.matches && e.target.matches(FADE_SEL)) edgeFade(e.target); }, true);
addEventListener('resize', fadeAll);
new MutationObserver(() => requestAnimationFrame(() => { fadeAll(); if (kbId) kbMark(); })).observe(document.querySelector('main') || document.body, { childList: true, subtree: true });
/* El + se aparta al desplazarte hacia abajo y vuelve al subir */
let fabY = scrollY;
addEventListener('scroll', () => {
  const y = scrollY, d = y - fabY; if (Math.abs(d) < 8) return;
  document.body.classList.toggle('fab-away', d > 0 && y > 120); fabY = y;
}, { passive: true });
render();
if (!reduced.matches){ document.body.classList.add('intro'); setTimeout(() => document.body.classList.remove('intro'), 900); }
go(location.hash.slice(1) || 'hoy', false);
maybeShowNews();
