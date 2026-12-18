/* /23 · Buscador general */
/* ---------- Buscador general ---------- */
const DAYN = { L: 'lunes', M: 'martes', X: 'miércoles', J: 'jueves', V: 'viernes', S: 'sábado', D: 'domingo' };
function gsSources(){
  const S = [];
  const add = (grp, items) => { if (items.length) S.push([grp, items]); };
  add('Tareas', db.tasks.map(t => ({ t: t.title, s: [t.done ? 'Hecha' : t.due ? 'Para ' + dayWord(t.due) : 'Sin fecha', t.tag, t.notes].filter(Boolean).join(' · '), h: [t.title, t.notes, t.tag], go: () => { go(t.done ? 'todas' : 'todas'); setTimeout(() => openEdit(t), 150); } })));
  add('Recados', db.messages.map(m => ({ t: `Para ${m.para}`, s: [m.de ? 'De ' + m.de : '', m.text, m.delivered ? 'Entregado' : 'Sin entregar'].filter(Boolean).join(' · '), h: [m.para, m.de, m.text, m.tel], go: () => gsFlash('recados', `[data-msg="${m.id}"]`) })));
  add('Préstamos', db.loans.map(l => ({ t: l.que, s: [l.quien, l.returned ? 'Devuelto' : 'Prestado'].join(' · '), h: [l.que, l.quien], go: () => gsFlash('prestamos', `[data-loan="${l.id}"]`) })));
  add('Casos', db.tickets.map(t => ({ t: `#${t.num} ${t.title}`, s: [t.who, t.resolved ? 'Resuelto' : t.status === 'esperando' ? 'Esperando' : 'Abierto'].filter(Boolean).join(' · '), h: [t.title, t.desc, t.who, '#' + t.num], go: () => { go('tickets'); setTimeout(() => openTicket(t), 150); } })));
  add('Recibos', db.recibos.map(r => ({ t: `Recibo Nº ${r.num} · ${r.de}`, s: [fmtShort(r.fecha), rcbEur(r.cents), r.por, r.anulado ? 'Anulado' : ''].filter(Boolean).join(' · '), h: [r.de, r.por, 'Nº ' + r.num, String(r.num)], go: () => { rcbOpen = r.id; go('recibos'); } })));
  add('Eventos', db.events.map(ev => ({ t: `${ev.typeName}: ${ev.person}`, s: [stamp(ev.at), ev.note].filter(Boolean).join(' · '), h: [ev.person, ev.typeName, ev.note, ...Object.values(ev.f || {})], go: () => gsFlash('eventos', `[data-ev="${ev.id}"]`) })));
  const lr = [];
  db.lists.forEach(l => {
    lr.push({ t: l.name, s: plural(l.rows.length, 'persona', 'personas'), h: [l.name], go: () => { curList = l.id; editingList = false; listQuery = ''; listFilter = 'all'; go('listados'); renderLists(); } });
    (l.rows || []).forEach(r => lr.push({ t: r.name, s: 'En ' + l.name + (r.note ? ' · ' + r.note : ''), h: [r.name, r.note, l.name, ...Object.values(r.v || {}).filter(v => typeof v === 'string')], go: () => { curList = l.id; editingList = false; listQuery = ''; listFilter = 'all'; gsFlash('listados', `[data-lrow="${r.id}"]`); } }));
  });
  add('Listados', lr);
  add('Comunicados', db.broadcasts.map(b => ({ t: b.title, s: [b.to, b.date ? dayWord(b.date) : ''].filter(Boolean).join(' · '), h: [b.title, b.text, b.to], go: () => gsFlash('difusion', `[data-dif="${b.id}"]`) })));
  add('Respuestas', db.replies.map(r => ({ t: r.title, s: (r.es || '').slice(0, 80), h: [r.title, r.es, r.ca], go: () => gsFlash('respuestas', `[data-reply="${r.id}"]`) })));
  try {
    const F = JSON.parse(localStorage.getItem('fest.data') || 'null');
    if (F){ const T = i => (F.cfg && F.cfg.t && F.cfg.t[i]) || 'Turno ' + (i + 1);
      add('Festival', [
        ...(F.list || []).map(r => ({ t: r.name, s: `${T(r.turno)} · entradas ${r.tix.join(', ')}`, h: [r.name, r.note, ...r.tix], go: () => gsFest('list', r.name) })),
        ...(F.acts || []).map(a => { const L = F.acts.filter(x => x.turno === a.turno); return { t: `${a.cls}${a.prof ? ' · ' + a.prof : ''}`, s: `Actuación ${L.indexOf(a) + 1} de ${T(a.turno)}${a.file ? '' : ' · falta el audio'}`, h: [a.cls, a.prof], go: () => gsFest('act') }; })
      ]); }
  } catch(e){}
  try {
    const vs = JSON.parse(localStorage.getItem('profes.vers') || 'null'), raw = Array.isArray(vs) && vs.length ? vs[vs.length - 1].raw : JSON.parse(localStorage.getItem('profes.sched') || '""');
    add('Horario', String(raw || '').split('\n').map(l => l.split(';')).filter(p => p.length >= 4 && p[2]).map(p => ({ t: `${p[2].trim()} · ${p[3].trim()}`, s: `${DAYN[p[0].trim().toUpperCase()] || p[0]} a las ${p[1].trim()}`, h: [p[2], p[3]], go: () => go('horas') })));
  } catch(e){}
  return S;
}
function gsFlash(page, sel){
  go(page);
  setTimeout(() => { const el = $(sel); if (!el) return; el.scrollIntoView({ block: 'center', behavior: reduced.matches ? 'auto' : 'smooth' }); el.classList.add('gs-hit'); setTimeout(() => el.classList.remove('gs-hit'), 1800); }, 200);
}
async function gsFest(view, q){
  go('festival');
  const fr = await loadTool('festival');
  setTimeout(() => { const d = fr.contentDocument; if (!d) return; const b = d.querySelector(`[data-v="${view}"]`); if (b) b.click(); if (q){ const i = d.getElementById('q'); if (i){ i.value = q; i.dispatchEvent(new Event('input')); } } }, 80);
}
const hl = (txt, qs) => { let h = esc(txt); const f = fold(txt); const q = qs[0]; if (!q) return h; const i = f.indexOf(q); if (i < 0) return h; return esc(txt.slice(0, i)) + '<mark>' + esc(txt.slice(i, i + q.length)) + '</mark>' + esc(txt.slice(i + q.length)); };
let gsItems = [], gsSel = 0;
function gsRun(){
  const raw = $('#gsQ').value, qs = fold(raw).split(' ').filter(Boolean);
  gsItems = []; gsSel = 0;
  if (!qs.length){ $('#gsRes').innerHTML = `<p class="gs-hint">Busca un nombre, una clase, un número de caso o cualquier palabra. Mira en tareas, recados, préstamos, casos, eventos, listados, comunicados, respuestas, el festival y el horario.</p>`; return; }
  let h = '';
  gsSources().forEach(([grp, items]) => {
    const hit = items.filter(it => { const f = fold(it.h.filter(Boolean).join(' ') + ' ' + it.t); return qs.every(q => f.includes(q)); });
    if (!hit.length) return;
    h += `<div class="gs-g"><h3>${grp} <span class="num">${hit.length}</span></h3>${hit.slice(0, 6).map(it => { gsItems.push(it); return `<button type="button" class="gs-r" data-gs="${gsItems.length - 1}"><b>${hl(it.t, qs)}</b>${it.s ? `<small>${hl(it.s, qs)}</small>` : ''}</button>`; }).join('')}${hit.length > 6 ? `<p class="gs-more">y ${hit.length - 6} más: escribe algo más concreto</p>` : ''}</div>`;
  });
  $('#gsRes').innerHTML = h || `<p class="gs-hint">No hay nada con «${esc(raw.trim())}». Prueba con otra palabra o solo con el nombre.</p>`;
  gsMark();
}
function gsMark(){ $('#gsRes').querySelectorAll('.gs-r').forEach((b, i) => b.classList.toggle('sel', i === gsSel)); }
function openSearch(){ $('#gsQ').value = ''; gsRun(); $('#gsDlg').showModal(); $('#gsQ').focus(); }
function gsPick(i){ const it = gsItems[i]; if (!it) return; $('#gsDlg').close(); it.go(); }
$('#gsBtn').onclick = openSearch;
$('#gsQ').oninput = gsRun;
$('#gsQ').onkeydown = e => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp'){ e.preventDefault(); if (!gsItems.length) return; gsSel = (gsSel + (e.key === 'ArrowDown' ? 1 : -1) + gsItems.length) % gsItems.length; gsMark(); const s = $('#gsRes .gs-r.sel'); if (s) s.scrollIntoView({ block: 'nearest' }); }
  else if (e.key === 'Enter'){ e.preventDefault(); gsPick(gsSel); }
  else if (e.key === 'Escape'){ e.preventDefault(); $('#gsDlg').close(); }
};
$('#gsRes').onclick = e => { const b = e.target.closest('[data-gs]'); if (b) gsPick(+b.dataset.gs); };
$('#gsDlg').addEventListener('click', e => { if (e.target === $('#gsDlg') || e.target.closest('[data-gs-close]')) $('#gsDlg').close(); });
document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')){ e.preventDefault(); if (!$('#gsDlg').open) openSearch(); } });
