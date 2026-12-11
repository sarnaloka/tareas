/* /23 · Ajustes, copia de seguridad y aviso de copia */
function renderSettings(){
  showSettingsTab();
  $('#tagList').innerHTML = db.tags.length ? db.tags.map(t => `<span class="tag">${esc(t)}<button type="button" data-deltag="${esc(t)}" aria-label="Quitar etiqueta ${esc(t)}">×</button></span>`).join('') : '<span class="help">No tienes etiquetas.</span>';
  const nd = db.tasks.filter(t => t.done).length;
  const closed = db.messages.filter(m => m.delivered).length + db.loans.filter(l => l.returned).length;
  $('#doneInfo').textContent = `Tienes ${plural(nd, 'tarea hecha', 'tareas hechas')} y ${plural(closed, 'recado o préstamo cerrado', 'recados y préstamos cerrados')}.`;
  $('#clearDone').disabled = !nd;
  $('#evTypeList').innerHTML = db.eventTypes.map(t => `<span class="tag">${esc(t.name)}<button type="button" data-delevt="${t.id}" aria-label="Quitar tipo ${esc(t.name)}">×</button></span>`).join('');
  $('#clearOld').disabled = !closed;
  $('#eTag').innerHTML = '<option value="">Sin etiqueta</option>' + db.tags.map(t => `<option>${esc(t)}</option>`).join('');
}

/* ---------- Ajustes ---------- */
$('#tagForm').onsubmit = e => {
  e.preventDefault();
  const v = $('#tagInput').value.trim(); if (!v) return;
  if (db.tags.some(t => t.toLowerCase() === v.toLowerCase())){ toast('warn', 'Ya tienes la etiqueta «' + v + '».'); return; }
  db.tags.push(v); $('#tagInput').value = ''; save(); toast('ok', 'Etiqueta añadida: ' + v);
};
$('#tagList').onclick = e => {
  const b = e.target.closest('[data-deltag]'); if (!b) return;
  const name = b.dataset.deltag;
  db.tags = db.tags.filter(t => t !== name); save();
  toast('ok', 'Etiqueta quitada: ' + name + '. Las tareas la conservan.');
};
$('#clearDone').onclick = () => {
  const before = db.tasks, n = before.filter(t => t.done).length;
  db.tasks = before.filter(t => !t.done); save();
  toast('warn', `Borradas ${plural(n, 'tarea hecha', 'tareas hechas')}.`, () => { db.tasks = before; save(); });
};
$('#clearOld').onclick = () => {
  const m = db.messages, l = db.loans;
  const n = m.filter(x => x.delivered).length + l.filter(x => x.returned).length;
  db.messages = m.filter(x => !x.delivered); db.loans = l.filter(x => !x.returned); save();
  toast('warn', `Borrados ${n} recados y préstamos cerrados.`, () => { db.messages = m; db.loans = l; save(); });
};
function toolSnapshot(){
  const out = {};
  for (let i = 0; i < localStorage.length; i++){
    const k = localStorage.key(i);
    if (TOOL_PREFIXES.some(p => k.startsWith(p))) out[k] = localStorage.getItem(k);
  }
  return out;
}
$('#exportBtn').onclick = () => {
  const tools = toolSnapshot();
  const blob = new Blob([JSON.stringify({ app:'tareas', version:7, exported:new Date().toISOString(), ...db, tools }, null, 2)], { type:'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `23-copia-${today()}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  const n = Object.keys(tools).length;
  $('#backupMsg').innerHTML = `<div class="msg ok inline-msg">Copia descargada${n ? ', con Caja, Horas y Festival incluidos' : ''}. La tienes en la carpeta Descargas.${festAudios() ? ' Los audios del festival van aparte: descarga el ZIP en Festival → Actuaciones.' : ''}</div>`;
  try { localStorage.setItem(COPY_KEY, String(Date.now())); localStorage.removeItem(COPY_LATER); } catch(e){}
  $('#lastCopy').textContent = lastCopyText();
};
$('#importBtn').onclick = () => $('#importFile').click();

/* Una copia antigua de Caja, Horas o Festival la carga la propia herramienta, con su mismo código de siempre */
async function restoreInTool(id, file){
  const fr = await loadTool(id);
  const doc = fr.contentDocument, input = doc && doc.getElementById('rsf');
  if (!input) return 'err';
  const box = doc.getElementById(TOOLS[id].msg); if (box) box.innerHTML = '';
  const dt = new DataTransfer(); dt.items.add(file);
  input.files = dt.files;
  input.dispatchEvent(new Event('change', { bubbles: true }));
  for (let i = 0; i < 40; i++){
    await new Promise(r => setTimeout(r, 150));
    const t = box ? box.textContent : '';
    if (/restaurada/i.test(t)) return 'ok';
    if (/no es una copia/i.test(t)) return 'err';
  }
  return 'cancel';
}
function reloadTools(){ Object.keys(TOOLS).forEach(id => { const fr = toolFrame(id); if (fr.src){ fr._ready = new Promise(res => fr.addEventListener('load', () => res(fr), { once: true })); fr.contentWindow.location.reload(); } }); }

async function importOne(file){
  let d;
  try { d = JSON.parse(await file.text()); } catch(e){ return `«${file.name}» no es una copia.`; }
  const tool = Object.keys(TOOLS).find(id => d && d.app === TOOLS[id].app);
  if (tool){
    const r = await restoreInTool(tool, file);
    return r === 'ok' ? `${TOOLS[tool].name}: copia cargada.` : r === 'cancel' ? `${TOOLS[tool].name}: no se ha cargado.` : `«${file.name}» no es una copia válida de ${TOOLS[tool].name}.`;
  }
  if (!d || !Array.isArray(d.tasks)) return `«${file.name}» no es una copia de /23 ni de Caja, Horas o Festival.`;
  const hasTools = d.tools && typeof d.tools === 'object' && Object.keys(d.tools).length;
  if (!confirm(`La copia tiene ${plural(d.tasks.length, 'tarea', 'tareas')}${hasTools ? ' y los datos de Caja, Horas y Festival' : ''}. Sustituirá lo que tienes ahora. ¿Seguir?`)) return 'Copia de /23: no se ha cargado.';
  const base = defaults();
  db = {};
  for (const k of Object.keys(base)) db[k] = d[k] !== undefined ? d[k] : base[k];
  migrateLists(db);
  save();
  if (hasTools){
    Object.keys(toolSnapshot()).forEach(k => localStorage.removeItem(k));
    Object.entries(d.tools).forEach(([k, v]) => { if (TOOL_PREFIXES.some(p => k.startsWith(p)) && typeof v === 'string') localStorage.setItem(k, v); });
    reloadTools();
  }
  return `Copia de /23 cargada: ${plural(d.tasks.length, 'tarea', 'tareas')}${hasTools ? ', con Caja, Horas y Festival' : ''}.`;
}
$('#importFile').onchange = async e => {
  const files = [...e.target.files]; e.target.value = '';
  if (!files.length) return;
  // primero la copia general de /23 y después las de cada herramienta, para que no se pisen
  const rank = async f => { try { const d = JSON.parse(await f.text()); return d && d.app === 'tareas' || (d && Array.isArray(d.tasks)) ? 0 : 1; } catch(_){ return 2; } };
  const ranked = await Promise.all(files.map(async f => [await rank(f), f]));
  ranked.sort((a, b) => a[0] - b[0]);
  const out = [];
  for (const [, f] of ranked) out.push(await importOne(f));
  const bad = out.some(x => /no es|no se ha/.test(x));
  $('#backupMsg').innerHTML = `<div class="msg ${bad ? 'warn' : 'ok'} inline-msg">${out.map(esc).join('<br>')}</div>`;
};

/* ---------- Aviso de copia de seguridad ---------- */
const COPY_KEY = '23.copia', COPY_LATER = '23.copiaLuego', WEEK = 7 * 864e5;
function hasStuff(){ return ['tasks', 'messages', 'tickets', 'loans', 'lists', 'events', 'broadcasts'].some(k => db[k] && db[k].length) || Object.keys(toolSnapshot()).length > 0; }
function festAudios(){ try { const d = JSON.parse(localStorage.getItem('fest.data') || 'null'); return d && Array.isArray(d.acts) ? d.acts.filter(a => a.file).length : 0; } catch(e){ return 0; } }
function lastCopyText(){ const t = +localStorage.getItem(COPY_KEY) || 0; if (!t) return 'Todavía no has descargado ninguna copia desde este dispositivo.'; const d = Math.floor((Date.now() - t) / 864e5); return `Última copia: ${d === 0 ? 'hoy' : d === 1 ? 'ayer' : 'hace ' + d + ' días'}.`; }
function renderBackupNag(){
  const box = $('#hoyBackup'); if (!box) return;
  const last = +localStorage.getItem(COPY_KEY) || 0, later = +localStorage.getItem(COPY_LATER) || 0;
  const due = hasStuff() && Date.now() > later && (!last || Date.now() - last > WEEK);
  if (!due){ box.innerHTML = ''; return; }
  const d = last ? Math.floor((Date.now() - last) / 864e5) : 0, au = festAudios();
  box.innerHTML = `<div class="nag" role="status"><div><b>${last ? `Hace ${d} días de tu última copia` : 'Haz una copia de seguridad'}</b><span>Todo vive solo en este dispositivo. Si se pierde o se borra, la copia es lo único que lo recupera.${au ? ' Los audios del festival van aparte: descarga el ZIP en Festival → Actuaciones.' : ''}</span></div><div class="nag-b"><button class="btn small" type="button" data-copy-now>Descargar copia</button><button class="link quiet" type="button" data-copy-later>Mañana</button></div></div>`;
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-copy-now]')){ $('#exportBtn').click(); renderBackupNag(); toast('ok', 'Copia descargada. La tienes en la carpeta Descargas.'); }
  else if (e.target.closest('[data-copy-later]')){ localStorage.setItem(COPY_LATER, String(Date.now() + 864e5)); renderBackupNag(); }
});

/* ---------- Apariencia: tema y color de acento ---------- */
const ACCENTS = [['Azul', null], ['Violeta', '#7b4fd6'], ['Verde', '#1f8a5b'], ['Turquesa', '#0f8597'], ['Naranja', '#c8641a'], ['Rosa', '#c73a7c'], ['Rojo', '#c23b2e'], ['Grafito', '#4a5562']];
function renderTheme(){
  const t = Tema.get();
  const modes = [['auto', 'Automático'], ['claro', 'Claro'], ['oscuro', 'Oscuro'], ...(t.clasico ? [['clasico', 'Clásico']] : [])];
  $('#themeModes').innerHTML = modes.map(([k, l]) => `<button class="pill" type="button" role="radio" data-mode="${k}" aria-pressed="${t.modo === k}" aria-checked="${t.modo === k}">${l}</button>`).join('');
  const cur = t.acento || null;
  $('#themeAccents').innerHTML = ACCENTS.map(([l, c]) => `<button class="sw" type="button" role="radio" data-acc="${c || ''}" aria-checked="${cur === c}" aria-label="${l}" title="${l}" style="--sw:${c || '#3d4fc4'}"></button>`).join('')
    + `<label class="sw sw-custom${cur && !ACCENTS.some(a => a[1] === cur) ? ' on' : ''}" title="Otro color"><input type="color" id="accCustom" value="${cur || '#3d4fc4'}" aria-label="Otro color"><span>Otro</span></label>`;
  $('#themeHelp').textContent = t.modo === 'auto' ? 'Automático sigue al iPhone o al Mac: claro de día, oscuro si lo tienes puesto en oscuro.'
    : t.modo === 'clasico' ? 'El tema Clásico usa sus propios colores, así que el color de acento no se aplica.' : '';
}
$('#themeModes').onclick = e => { const b = e.target.closest('[data-mode]'); if (!b) return; Tema.set({ modo: b.dataset.mode }); renderTheme(); };
$('#themeAccents').onclick = e => { const b = e.target.closest('[data-acc]'); if (!b) return; Tema.set({ acento: b.dataset.acc || null }); renderTheme(); };
$('#themeAccents').addEventListener('input', e => { if (e.target.id === 'accCustom'){ Tema.set({ acento: e.target.value }); } });
$('#themeAccents').addEventListener('change', e => { if (e.target.id === 'accCustom') renderTheme(); });
/* Ajuste oculto: toca 7 veces el logo de «Sobre /23» */
let eggN = 0, eggT = 0;
document.addEventListener('click', e => {
  if (!e.target.closest('#sobre .about-hero img')) return;
  clearTimeout(eggT); eggT = setTimeout(() => eggN = 0, 1500);
  if (++eggN < 7) return;
  eggN = 0;
  const t = Tema.get();
  if (t.clasico && t.modo === 'clasico'){ Tema.set({ modo: 'auto' }); toast('ok', 'Vuelves al tema de siempre.'); return; }
  Tema.set({ clasico: true, modo: 'clasico' });
  buzz(40);
  toast('ok', 'Has encontrado el tema Clásico. Lo tienes en Ajustes → Apariencia; toca el logo otra vez para volver.');
});

/* ---------- Espacio: cuánto ocupan los datos y aviso antes de que se llene ---------- */
const SP_LIMIT = 5e6;   // caracteres; Safari y Chrome dan unos 5 MB al almacenamiento local
function spUse(){
  let n = 0; for (let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); n += k.length + (localStorage.getItem(k) || '').length; }
  return { chars: n, pct: n / SP_LIMIT };
}
const mb = c => c < 1e5 ? Math.max(1, Math.round(c / 1e3)) + ' KB' : (c / 1e6).toFixed(c < 1e6 ? 2 : 1).replace('.', ',') + ' MB';
/* Colores en orden fijo (paleta validada: se distinguen también con daltonismo); el nombre y el tamaño siempre van escritos */
const SP_CATS = [
  ['tareas', 'Tareas', 'var(--sp1)', ['tasks', 'routines'], []],
  ['recepcion', 'Recepción', 'var(--sp2)', ['messages', 'loans', 'tickets', 'events'], []],
  ['listados', 'Listados', 'var(--sp3)', ['lists'], []],
  ['comunicacion', 'Comunicación', 'var(--sp4)', ['broadcasts', 'replies'], []],
  ['horas', 'Horas', 'var(--sp5)', [], ['profes.']],
  ['cajafest', 'Caja y Festival', 'var(--sp6)', [], ['caja.', 'fest.']]
];
function lsOf(pre){ let n = 0; for (let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); if (k.startsWith(pre)) n += k.length + (localStorage.getItem(k) || '').length; } return n; }
function spParts(){
  const u = spUse(); let known = 0;
  const parts = SP_CATS.map(([id, label, color, keys, pres]) => {
    const n = keys.reduce((a, k) => a + (db[k] ? JSON.stringify(db[k]).length : 0), 0) + pres.reduce((a, p) => a + lsOf(p), 0);
    known += n; return { id, label, color, n };
  });
  parts.push({ id: 'otros', label: 'Ajustes y otros', color: 'var(--sp0)', n: Math.max(0, u.chars - known) });
  return parts;
}
function spRecs(){
  const recs = [], sz = a => JSON.stringify(a).length;
  const done = db.tasks.filter(t => t.done);
  if (done.length) recs.push({ ic: 'check', t: 'Borrar las tareas hechas', d: `${plural(done.length, 'tarea hecha', 'tareas hechas')}. Puedes deshacerlo justo después.`, n: sz(done), act: 'clearDone', btn: 'Borrar' });
  const closed = [...db.messages.filter(x => x.delivered), ...db.loans.filter(x => x.returned)];
  if (closed.length) recs.push({ ic: 'msg', t: 'Borrar recados entregados y préstamos devueltos', d: `${plural(closed.length, 'elemento cerrado', 'elementos cerrados')} que ya no hacen falta.`, n: sz(closed), act: 'clearOld', btn: 'Borrar' });
  const yearAgo = Date.now() - 365 * 864e5, oldEv = db.events.filter(e => e.at < yearAgo);
  if (oldEv.length) recs.push({ ic: 'cal', t: 'Borrar los eventos de hace más de un año', d: `${plural(oldEv.length, 'evento', 'eventos')}. Descarga antes una copia si quieres guardarlos.`, n: sz(oldEv), act: 'oldEvents', btn: 'Borrar' });
  const solved = db.tickets.filter(t => t.status === 'resuelto' && t.resolved && t.resolved < Date.now() - 90 * 864e5);
  if (solved.length) recs.push({ ic: 'ticket', t: 'Borrar los tickets resueltos hace más de 3 meses', d: plural(solved.length, 'ticket', 'tickets') + '.', n: sz(solved), act: 'oldTickets', btn: 'Borrar' });
  const last = +localStorage.getItem(COPY_KEY) || 0;
  if (!last || Date.now() - last > WEEK) recs.unshift({ ic: 'shield', t: 'Descargar una copia de seguridad', d: last ? `La última es de hace ${Math.floor((Date.now() - last) / 864e5)} días.` : 'Todavía no hay ninguna desde este dispositivo.', act: 'copy', btn: 'Descargar' });
  return recs;
}
function renderSpace(){
  if (!$('#spMeter')) return;
  const u = spUse(), pct = Math.min(100, Math.round(u.pct * 100)), parts = spParts().filter(p => p.n > 0);
  $('#spTxt').innerHTML = `<span class="num">${mb(u.chars)}</span> de unos 5 MB`;
  const free = Math.max(0, SP_LIMIT - u.chars);
  $('#spMeter').className = 'sp-bar' + (u.pct >= .9 ? ' err' : u.pct >= .7 ? ' warn' : '');
  $('#spMeter').setAttribute('aria-label', `Usado ${pct} %: ` + parts.map(p => `${p.label} ${mb(p.n)}`).join(', ') + `. Libre ${mb(free)}.`);
  $('#spMeter').innerHTML = parts.map(p => `<i style="--c:${p.color};flex:${p.n} 0 4px" title="${p.label}: ${mb(p.n)}"></i>`).join('')
    + `<span class="sp-free" style="flex:${free} 0 auto"><span class="num">${mb(free)}</span> libres</span>`;
  $('#spLegend').innerHTML = parts.map(p => `<li><i style="--c:${p.color}"></i>${p.label}</li>`).join('');
  const recs = spRecs();
  $('#spRecN').textContent = recs.length || '';
  const shut = localStorage.getItem('23.recsPlegadas') === '1';
  $('#spFold').setAttribute('aria-expanded', String(!shut)); $('#spRecsWrap').classList.toggle('shut', shut);
  $('#spRecs').innerHTML = recs.length ? recs.map(r => `<div class="sp-rec"><span class="sp-ic">${ic(r.ic)}</span><div class="sp-rt"><b>${r.t}</b><span>${r.n ? `Libera ${mb(r.n)}. ` : ''}${r.d}</span></div><button class="link" type="button" data-sprec="${r.act}">${r.btn}</button></div>`).join('')
    : `<div class="sp-rec"><span class="sp-ic ok">${ic('check')}</span><div class="sp-rt"><b>Todo en orden</b><span>No hace falta liberar nada por ahora.</span></div></div>`;
  $('#spList').innerHTML = parts.sort((a, b) => b.n - a.n).map(p => `<li><i style="--c:${p.color}"></i><span>${p.label}</span><span class="num">${mb(p.n)}</span></li>`).join('');
  $('#spMore').textContent = '';
  if (navigator.storage && navigator.storage.estimate){
    navigator.storage.estimate().then(e => { const au = festAudios(); if (e && e.usage) $('#spMore').textContent = `Aparte, ${au ? 'los audios del festival y ' : ''}la copia de la app para usarla sin conexión ocupan ${mb(Math.max(0, e.usage - u.chars * 2))}. Eso va en otro espacio con mucho más margen.`; }).catch(() => {});
  }
}
$('#spRecs').onclick = e => {
  const b = e.target.closest('[data-sprec]'); if (!b) return;
  const a = b.dataset.sprec;
  if (a === 'clearDone') $('#clearDone').click();
  else if (a === 'clearOld') $('#clearOld').click();
  else if (a === 'copy'){ $('#exportBtn').click(); }
  else if (a === 'oldEvents'){ const before = db.events, y = Date.now() - 365 * 864e5, n = before.filter(e => e.at < y).length; db.events = before.filter(e => e.at >= y); save(); toast('warn', `Borrados ${plural(n, 'evento antiguo', 'eventos antiguos')}.`, () => { db.events = before; save(); }); }
  else if (a === 'oldTickets'){ const before = db.tickets, y = Date.now() - 90 * 864e5, n = before.filter(t => t.status === 'resuelto' && t.resolved && t.resolved < y).length; db.tickets = before.filter(t => !(t.status === 'resuelto' && t.resolved && t.resolved < y)); save(); toast('warn', `Borrados ${plural(n, 'ticket resuelto', 'tickets resueltos')}.`, () => { db.tickets = before; save(); }); }
  renderSpace();
};
function renderSpaceNag(){
  const box = $('#hoySpace'); if (!box) return;
  const u = spUse(), later = +localStorage.getItem('23.espacioLuego') || 0;
  if (u.pct < .7 || (u.pct < .9 && Date.now() < later)){ box.innerHTML = ''; return; }
  const full = u.pct >= .9;
  box.innerHTML = `<div class="nag${full ? ' full' : ''}" role="status"><div><b>${full ? 'El espacio está casi lleno' : 'El espacio se está llenando'}</b><span>Usas ${Math.round(u.pct * 100)} % del espacio de la app. Descarga una copia y borra lo que ya no necesites, como tareas hechas o recados entregados.</span></div><div class="nag-b"><button class="btn small" type="button" data-space-see>Ver qué ocupa</button>${full ? '' : '<button class="link quiet" type="button" data-space-later>Luego</button>'}</div></div>`;
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-space-see]')){ VIEW.ajustes = 'datos'; go('ajustes'); setTimeout(() => { const p = $('#spMeter'); if (p) p.closest('.panel').scrollIntoView({ block: 'center' }); }, 250); }
  else if (e.target.closest('[data-space-later]')){ localStorage.setItem('23.espacioLuego', String(Date.now() + 3 * 864e5)); renderSpaceNag(); }
});

/* Plegar y desplegar las recomendaciones (se recuerda en este dispositivo) */
$('#spFold').onclick = () => {
  const open = $('#spFold').getAttribute('aria-expanded') !== 'true';
  $('#spFold').setAttribute('aria-expanded', String(open));
  $('#spRecsWrap').classList.toggle('shut', !open);
  try { localStorage.setItem('23.recsPlegadas', open ? '0' : '1'); } catch(e){}
};
