/* /23 · Listados: tabla de celdas, columnas, orden y Excel */
/* ---------- Listados ---------- */
const money = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
const toNum = v => { const s = String(v ?? '').trim(); if (!s) return null; let t = s.replace(/[^\d,.-]/g, ''); if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, ''); const n = parseFloat(t.replace(',', '.')); return isNaN(n) ? null : n; };
const nfmt = n => n.toLocaleString('es-ES', { maximumFractionDigits: 2 });
const FTYPES = { check: 'Casilla', text: 'Texto', num: 'Número', eur: 'Importe (€)', opt: 'Opciones', date: 'Fecha' };
const optsOf = s => [...new Set(String(s || '').split(/[,;\n]+/).map(x => x.trim()).filter(Boolean))].slice(0, 30);
const fmtD = v => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(v || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : (v || ''); };
let pasteOpen = false;
const isNumF = f => f.type === 'num' || f.type === 'eur';
function fmtCell(f, v){ const n = toNum(v); if (f.type === 'eur') return n === null ? (v || '') : money.format(n); if (f.type === 'num') return n === null ? (v || '') : nfmt(n); return v || ''; }
function sortedRows(l){
  const rows = l.rows.slice(), s = l.sort || 'az', byName = (a, b) => a.name.localeCompare(b.name, 'es');
  if (s === 'manual') return rows;
  if (s === 'az' || s === 'za'){ rows.sort(byName); return s === 'za' ? rows.reverse() : rows; }
  const [, id, dir] = s.split(':'), f = l.fields.find(x => x.id === id);
  if (!f){ rows.sort(byName); return rows; }
  const val = r => f.type === 'check' ? (r.v[id] ? 1 : 0) : isNumF(f) ? toNum(r.v[id]) : f.type === 'opt' ? (r.v[id] ? ((f.opts || []).indexOf(r.v[id]) + 1 || 999) : null) : f.type === 'date' ? (r.v[id] || '') : fold(r.v[id]);
  rows.sort((a, b) => {
    const x = val(a), y = val(b), ex = x === null || x === '', ey = y === null || y === '';
    if (ex !== ey) return ex ? 1 : -1;                 // vacíos siempre al final
    let c = ex ? 0 : typeof x === 'string' ? x.localeCompare(y, 'es') : x - y;
    if (dir === 'desc') c = -c;
    return c || byName(a, b);
  });
  return rows;
}
const sortOf = l => { const s = l.sort || 'az'; if (s === 'az' || s === 'za') return ['name', s === 'az' ? 'asc' : 'desc']; if (s === 'manual') return [null, null]; const p = s.split(':'); return [p[1], p[2]]; };
function listSummary(l){
  const n = l.rows.length, chk = l.fields.find(f => f.type === 'check');
  return l.fields.map(f => {
    if (f.type === 'check') return `<span><b class="num">${l.rows.filter(r => r.v[f.id]).length}</b> de ${n} · ${esc(f.name)}</span>`;
    if (f.type === 'opt'){ const c = (f.opts || []).map(o => [o, l.rows.filter(r => r.v[f.id] === o).length]).filter(x => x[1]); return c.length ? `<span>${esc(f.name)}: ${c.map(x => `<b class="num">${x[1]}</b> ${esc(x[0])}`).join(' · ')}</span>` : ''; }
    if (!isNumF(f) || !f.sum) return '';
    const tot = l.rows.reduce((a, r) => a + (toNum(r.v[f.id]) || 0), 0);
    if (f.type === 'eur' && chk){
      const got = l.rows.filter(r => r.v[chk.id]).reduce((a, r) => a + (toNum(r.v[f.id]) || 0), 0);
      return `<span><b class="num">${money.format(got)}</b> de ${money.format(tot)} · ${esc(f.name)} con «${esc(chk.name)}»</span>`;
    }
    return `<span><b class="num">${f.type === 'eur' ? money.format(tot) : nfmt(tot)}</b> · total de ${esc(f.name)}</span>`;
  }).join('');
}
function listFoot(l, manual){
  if (!l.rows.length || !l.fields.some(f => f.type === 'check' || (isNumF(f) && f.sum))) return '';
  return `<tr>${manual ? '<td></td>' : ''}<th scope="row" class="gname">Total</th>${l.fields.map(f => {
    if (f.type === 'check') return `<td class="gc num">${l.rows.filter(r => r.v[f.id]).length}/${l.rows.length}</td>`;
    if (isNumF(f) && f.sum){ const t = l.rows.reduce((a, r) => a + (toNum(r.v[f.id]) || 0), 0); return `<td class="gn num">${f.type === 'eur' ? money.format(t) : nfmt(t)}</td>`; }
    return '<td></td>';
  }).join('')}${l.rows.some(r => r.note) ? '<td></td>' : ''}</tr>`;
}
let tabInk = null, lastListShown = null;
function renderListTabs(){
  const box = $('#listTabs');
  box.innerHTML = `<div class="ltabs" role="tablist" aria-label="Listados">${db.lists.map(l => `<button class="ltab" role="tab" type="button" data-list="${l.id}" aria-selected="${l.id === curList}">${esc(l.name)}<span class="num">${l.rows.length}</span></button>`).join('')}<button class="ltab add" type="button" data-newlist aria-label="Nuevo listado" title="Nuevo listado">+</button><span class="ltab-ink" aria-hidden="true"></span></div>`;
  const strip = box.firstChild, act = strip.querySelector('[aria-selected="true"]'), ink = strip.querySelector('.ltab-ink');
  if (!act){ ink.hidden = true; tabInk = null; return; }
  const to = [act.offsetLeft, act.offsetWidth];
  if (tabInk){ ink.style.transition = 'none'; ink.style.transform = `translateX(${tabInk[0]}px)`; ink.style.width = tabInk[1] + 'px'; ink.offsetWidth; ink.style.transition = ''; }
  ink.style.transform = `translateX(${to[0]}px)`; ink.style.width = to[1] + 'px'; tabInk = to;
  if (act.offsetLeft < strip.scrollLeft || act.offsetLeft + act.offsetWidth > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = Math.max(0, act.offsetLeft - 24);
}
function renderLists(){
  if (!db.lists.some(l => l.id === curList)) curList = db.lists[0] ? db.lists[0].id : null;
  renderListTabs();
  const l = db.lists.find(x => x.id === curList);
  if (!l){
    $('#listView').innerHTML = `<div class="empty"><p><b>No tienes listados.</b></p><small>Crea uno para llevar quién ha pagado, quién se ha apuntado o quién ha entregado algo.</small><div style="margin-top:12px"><button class="btn" type="button" data-newlist>Crear listado</button></div></div>`;
    return;
  }
  migrateLists({ lists: [l] });
  const ow = $('#listView .lgrid-wrap'), keep = ow && lastListShown === l.id ? [ow.scrollTop, ow.scrollLeft] : null;
  lastListShown = l.id;
  const n = l.rows.length, manual = l.sort === 'manual', hasChk = l.fields.some(f => f.type === 'check');
  if (!hasChk && listFilter === 'missing') listFilter = 'all';
  const q = fold(listQuery);
  const rows = sortedRows(l).filter(r => (!q || fold([r.name, r.note, ...l.fields.filter(f => f.type !== 'check').map(f => f.type === 'date' ? fmtD(r.v[f.id]) : r.v[f.id])].join(' ')).includes(q))
    && (listFilter === 'all' || l.fields.some(f => f.type === 'check' && !r.v[f.id])));
  const hasNote = l.rows.some(r => r.note);
  const [sk, sd] = sortOf(l);
  const arrow = k => k === sk ? `<span class="sarr" aria-hidden="true">${sd === 'desc' ? '↓' : '↑'}</span>` : '';
  const ariaSort = k => k === sk ? ` aria-sort="${sd === 'desc' ? 'descending' : 'ascending'}"` : '';
  const head = `<tr>${manual ? '<th class="gh" aria-label="Mover"></th>' : ''}<th class="gname" scope="col"${ariaSort('name')}><button type="button" data-sortby="name">Nombre${arrow('name')}</button></th>${l.fields.map(f =>
    `<th scope="col" class="g-${f.type}"${ariaSort(f.id)}><button type="button" data-sortby="${f.id}">${esc(f.name)}${arrow(f.id)}</button></th>`).join('')}${hasNote ? '<th scope="col" class="g-note"><span>Nota</span></th>' : ''}</tr>`;
  const rowHTML = r => `<tr class="${fr(r.id).trim()}" data-lrow="${r.id}">${manual ? `<td class="gh"><button class="grip" type="button" aria-label="Mover a ${esc(r.name)}. Usa las flechas arriba y abajo.">⠿</button></td>` : ''}<th scope="row" class="gname"><button class="lname" type="button">${esc(r.name)}</button></th>${l.fields.map(f => f.type === 'check'
      ? `<td class="gc"><button class="cell-tick${popKey === r.id + '|' + f.id ? ' pop' : ''}" type="button" data-col="${f.id}" aria-pressed="${!!r.v[f.id]}" aria-label="${esc(f.name)}: ${esc(r.name)}">✓</button></td>`
      : f.type === 'opt' ? `<td class="gt"><select class="cell" data-pick data-cell="${f.id}" aria-label="${esc(f.name)}: ${esc(r.name)}"><option value=""></option>${[...(f.opts || []), ...(r.v[f.id] && !(f.opts || []).includes(r.v[f.id]) ? [r.v[f.id]] : [])].map(o => `<option${o === r.v[f.id] ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></td>`
      : f.type === 'date' ? `<td class="gt"><input class="cell cdate" type="date" data-cell="${f.id}" value="${esc(r.v[f.id] || '')}" aria-label="${esc(f.name)}: ${esc(r.name)}"></td>`
      : `<td class="${isNumF(f) ? 'gn' : 'gt'}"><input class="cell" data-cell="${f.id}" value="${esc(r.v[f.id] || '')}" ${isNumF(f) ? 'inputmode="decimal"' : ''} aria-label="${esc(f.name)}: ${esc(r.name)}" enterkeyhint="next" autocomplete="off"></td>`).join('')}${hasNote ? `<td class="gnote">${esc(r.note || '')}</td>` : ''}</tr>`;
  const fieldsEdit = l.fields.map((f, i) => `<li data-fid="${f.id}"><span class="fe-n"><b>${esc(f.name)}</b><small>${FTYPES[f.type]}</small>${f.type === 'opt' ? `<input type="text" class="fe-opts" data-fopts value="${esc((f.opts || []).join(', '))}" aria-label="Opciones de ${esc(f.name)}" placeholder="S, M, L">` : ''}</span>
      ${isNumF(f) ? `<label class="fe-sum"><input type="checkbox" data-fsum${f.sum ? ' checked' : ''}> Sumar</label>` : '<span class="fe-sum"></span>'}
      <span class="fe-b"><button type="button" class="ib" data-fmove="-1" aria-label="Mover ${esc(f.name)} a la izquierda"${i ? '' : ' disabled'}>←</button><button type="button" class="ib" data-fmove="1" aria-label="Mover ${esc(f.name)} a la derecha"${i < l.fields.length - 1 ? '' : ' disabled'}>→</button><button type="button" class="ib del" data-fdel aria-label="Quitar columna ${esc(f.name)}">×</button></span></li>`).join('');
  const li = db.lists.indexOf(l);
  const edit = editingList ? `<div class="panel ledit">
      <form data-lrename class="fe-row"><input type="text" value="${esc(l.name)}" aria-label="Nombre del listado" maxlength="40"><button class="btn sec" type="submit">Cambiar nombre</button></form>
      <label class="f">Columnas</label>
      ${l.fields.length ? `<ul class="fe-list">${fieldsEdit}</ul>` : '<p class="help">Sin columnas: solo los nombres.</p>'}
      <form data-addcol class="fe-row fe-add"><input type="text" placeholder="Nombre de la columna" aria-label="Nueva columna" maxlength="24"><select aria-label="Tipo de columna" data-ftype data-pick>${Object.entries(FTYPES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><input type="text" class="fe-newopts" data-newopts placeholder="Opciones separadas por comas: S, M, L" aria-label="Opciones" hidden><button class="btn sec" type="submit">Añadir</button></form>
      <p class="help">Casilla: se marca o no. Texto: lo que quieras, como un teléfono. Número e importe: se pueden sumar. Opciones: eliges entre unas pocas, como S, M, L. Fecha: un día del calendario.</p>
      ${db.lists.length > 1 ? `<label class="f">Posición del listado</label><div class="fe-row"><button class="btn sec small" type="button" data-lmove="-1"${li ? '' : ' disabled'}>← Antes</button><button class="btn sec small" type="button" data-lmove="1"${li < db.lists.length - 1 ? '' : ' disabled'}>Después →</button></div>` : ''}
      <label class="f">Duplicar el listado</label><div class="fe-row"><button class="btn sec small" type="button" data-dup="cols">Solo las columnas</button><button class="btn sec small" type="button" data-dup="rows">Con las mismas personas</button></div>
      <div class="actions"><button class="link" type="button" data-dellist>Borrar listado</button><button class="btn small" type="button" data-editlist>Listo</button></div>
    </div>` : '';
  $('#listView').innerHTML = `<div class="list-head"><h2>${esc(l.name)}</h2><div class="lh-b"><button class="btn sec small" type="button" data-copytxt${n ? '' : ' disabled'} title="Copiar como texto para WhatsApp">Copiar</button><button class="btn sec small" type="button" data-xlsx${n ? '' : ' disabled'}>Excel</button><button class="link quiet" type="button" data-editlist>${editingList ? 'Cerrar edición' : 'Editar listado'}</button></div></div>
    ${n ? `<div class="summary" id="lsum">${listSummary(l)}</div>` : ''}
    ${edit}
    <form class="add-row" data-addrow><input type="text" list="dlPeople" placeholder="Añade a una persona" aria-label="Añadir persona" maxlength="80"><button class="btn" type="submit">Añadir</button></form>
    ${pasteOpen ? `<form class="panel pastebox" data-paste><label class="f" for="pasteTxt">Pega los nombres</label><textarea id="pasteTxt" rows="6" placeholder="Uno por línea. Puedes copiarlos de una columna de Excel o de un mensaje."></textarea><div class="actions"><button class="link quiet" type="button" data-pasteopen>Cancelar</button><button class="btn" type="submit">Añadir todos</button></div></form>` : `<button class="link quiet paste-link" type="button" data-pasteopen>Pegar varios nombres de golpe</button>`}
    ${n ? `<div class="tools">${n > 8 || listQuery ? `<input type="search" id="listQ" placeholder="Busca en este listado" aria-label="Buscar en el listado" value="${esc(listQuery)}">` : ''}
      <div class="pills">${hasChk ? `<button class="pill" type="button" data-lf="all" aria-pressed="${listFilter === 'all'}">Todos</button><button class="pill" type="button" data-lf="missing" aria-pressed="${listFilter === 'missing'}">Les falta algo</button>` : ''}<button class="pill" type="button" data-manual aria-pressed="${manual}">${manual ? '⠿ Orden a mano' : 'Ordenar a mano'}</button></div></div>` : ''}
    ${rows.length ? `<div class="lgrid-wrap"><table class="lgrid"><thead>${head}</thead><tbody>${rows.map(rowHTML).join('')}</tbody><tfoot>${listFoot(l, manual)}</tfoot></table></div>
      ${manual ? '<p class="help">Arrastra ⠿ para cambiar el orden. Toca el nombre de una columna para volver a ordenar por ella.</p>' : '<p class="help">Toca el nombre de una columna para ordenar por ella, o el de una persona para añadir una nota.</p>'}`
      : `<div class="empty"><p><b>${n ? (listFilter === 'missing' && !q ? 'Todo el mundo lo tiene todo.' : 'No hay nadie con «' + esc(listQuery.trim()) + '».') : 'Este listado está vacío.'}</b></p><small>${n ? '' : 'Escribe un nombre arriba para añadir a la primera persona.'}</small></div>`}`;
  const nw = $('#listView .lgrid-wrap');
  if (keep && nw){ nw.scrollTop = keep[0]; nw.scrollLeft = keep[1]; }
  const lq = $('#listQ');
  if (lq) lq.oninput = e => { listQuery = e.target.value; const pos = e.target.selectionStart; renderLists(); const x = $('#listQ'); x.focus(); x.setSelectionRange(pos, pos); };
}
const curL = () => db.lists.find(x => x.id === curList);
function saveQuiet(){ try { localStorage.setItem(KEY, JSON.stringify(db)); } catch(e){ toast('err', 'No se ha podido guardar. Libera espacio en el dispositivo y vuelve a intentarlo.'); } }
function refreshTotals(l){ const s = $('#lsum'); if (s) s.innerHTML = listSummary(l); const f = $('.lgrid tfoot'); if (f) f.innerHTML = listFoot(l, l.sort === 'manual'); }
$('#v-listados').addEventListener('click', e => {
  const tabB = e.target.closest('[data-list]');
  if (tabB){ if (tabB.dataset.list === curList) return; curList = tabB.dataset.list; editingList = false; pasteOpen = false; listQuery = ''; listFilter = 'all'; renderLists(); return; }
  if (e.target.closest('[data-newlist]')){ newList(); return; }
  const l = curL(); if (!l) return;
  const lf = e.target.closest('[data-lf]'); if (lf){ listFilter = lf.dataset.lf; renderLists(); return; }
  if (e.target.closest('[data-manual]')){
    if (l.sort === 'manual') l.sort = 'az';
    else { l.rows = sortedRows(l); l.sort = 'manual'; listFilter = 'all'; listQuery = ''; }
    save(); return;
  }
  const sb = e.target.closest('[data-sortby]');
  if (sb){ const k = sb.dataset.sortby, [ck, cd] = sortOf(l), dir = k === ck && cd === 'asc' ? 'desc' : 'asc';
    l.sort = k === 'name' ? (dir === 'asc' ? 'az' : 'za') : `f:${k}:${dir}`; save(); return; }
  if (e.target.closest('[data-xlsx]')){ exportListXlsx(l); return; }
  if (e.target.closest('[data-copytxt]')){ copyText(listAsText(l)).then(ok => toast(ok ? 'ok' : 'err', ok ? 'Listado copiado. Pégalo en WhatsApp.' : 'No se ha podido copiar.')); return; }
  if (e.target.closest('[data-pasteopen]')){ pasteOpen = !pasteOpen; renderLists(); if (pasteOpen) $('#pasteTxt').focus(); return; }
  const dup = e.target.closest('[data-dup]');
  if (dup){
    const map = {}, fields = l.fields.map(f => { const n = Object.assign({}, f, { id: 'f' + uid() }); if (f.opts) n.opts = f.opts.slice(); map[f.id] = n.id; return n; });
    const c = { id: uid(), name: (l.name + ' (copia)').slice(0, 40), fields, sort: l.sort && l.sort.startsWith('f:') ? 'az' : (l.sort || 'az'),
      rows: dup.dataset.dup === 'rows' ? l.rows.map(r => ({ id: uid(), name: r.name, v: {}, note: '' })) : [] };
    db.lists.splice(db.lists.indexOf(l) + 1, 0, c); curList = c.id; editingList = true; save();
    toast('ok', `Listado duplicado: ${c.name}.`);
    const i = $('[data-lrename] input'); if (i){ i.focus(); i.select(); }
    return;
  }
  if (e.target.closest('[data-editlist]')){ editingList = !editingList; renderLists(); return; }
  const lm = e.target.closest('[data-lmove]');
  if (lm){ const i = db.lists.indexOf(l), j = i + Number(lm.dataset.lmove); if (j < 0 || j >= db.lists.length) return; db.lists.splice(i, 1); db.lists.splice(j, 0, l); save(); return; }
  const fe = e.target.closest('[data-fid]');
  if (fe){
    const fi = l.fields.findIndex(f => f.id === fe.dataset.fid), f = l.fields[fi];
    const mv = e.target.closest('[data-fmove]');
    if (mv){ const j = fi + Number(mv.dataset.fmove); if (j < 0 || j >= l.fields.length) return; l.fields.splice(fi, 1); l.fields.splice(j, 0, f); save(); return; }
    if (e.target.closest('[data-fdel]')){ l.fields.splice(fi, 1); if ((l.sort || '').includes(':' + f.id + ':')) l.sort = 'az'; save(); toast('warn', `Columna quitada: ${f.name}.`, () => { l.fields.splice(fi, 0, f); save(); }); }
    return;
  }
  if (e.target.closest('[data-dellist]')){
    const i = db.lists.indexOf(l); db.lists.splice(i, 1); editingList = false; save();
    toast('warn', `Listado borrado: ${l.name}.`, () => { db.lists.splice(i, 0, l); curList = l.id; save(); }); return;
  }
  const row = e.target.closest('[data-lrow]'); if (!row) return;
  const r = l.rows.find(x => x.id === row.dataset.lrow); if (!r) return;
  const tick = e.target.closest('[data-col]');
  if (tick){
    const c = tick.dataset.col; r.v[c] = !r.v[c]; if (!r.v[c]) delete r.v[c];
    tick.setAttribute('aria-pressed', !!r.v[c]);
    if (r.v[c]){ tick.classList.remove('pop'); void tick.offsetWidth; tick.classList.add('pop'); buzz(); }
    saveQuiet(); refreshTotals(l);
    return;
  }
  if (e.target.closest('.lname')) openRowForm(l, r);
});
$('#v-listados').addEventListener('change', e => {
  const l = curL(); if (!l) return;
  if (e.target.matches('[data-ftype]')){ const o = e.target.form.querySelector('[data-newopts]'); o.hidden = e.target.value !== 'opt'; if (!o.hidden) o.focus(); return; }
  if (e.target.matches('[data-fopts]')){ const f = l.fields.find(x => x.id === e.target.closest('[data-fid]').dataset.fid); if (f){ const o = optsOf(e.target.value); if (!o.length){ toast('err', 'Escribe al menos una opción.'); e.target.value = (f.opts || []).join(', '); return; } f.opts = o; save(); } return; }
  if (e.target.matches('[data-fsum]')){ const f = l.fields.find(x => x.id === e.target.closest('[data-fid]').dataset.fid); if (f){ f.sum = e.target.checked; save(); } return; }
  if (!e.target.matches('[data-cell]')) return;
  const r = l.rows.find(x => x.id === e.target.closest('[data-lrow]').dataset.lrow), f = l.fields.find(x => x.id === e.target.dataset.cell);
  if (!r || !f) return;
  const v = e.target.value.trim();
  if (v && isNumF(f) && toNum(v) === null){ toast('err', `«${f.name}» va con números, por ejemplo 25 o 12,50.`); e.target.value = r.v[f.id] || ''; return; }
  if (v) r.v[f.id] = v; else delete r.v[f.id];
  saveQuiet(); refreshTotals(l);
});
$('#v-listados').addEventListener('keydown', e => {
  if (e.target.matches('input[data-cell]:not([type=date])') && (e.key === 'Enter' || ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !e.altKey))){
    e.preventDefault();
    const td = e.target.closest('td'), tr = td.parentElement, col = [...tr.children].indexOf(td);
    const next = (e.key === 'ArrowUp' ? tr.previousElementSibling : tr.nextElementSibling);
    const inp = next && next.children[col] && next.children[col].querySelector('input');
    if (inp){ inp.focus(); inp.select(); } else e.target.blur();
    return;
  }
  if (e.target.matches('.grip') && (e.key === 'ArrowUp' || e.key === 'ArrowDown')){
    e.preventDefault();
    const l = curL(), id = e.target.closest('[data-lrow]').dataset.lrow, i = l.rows.findIndex(r => r.id === id), j = i + (e.key === 'ArrowUp' ? -1 : 1);
    if (j < 0 || j >= l.rows.length) return;
    const [r] = l.rows.splice(i, 1); l.rows.splice(j, 0, r); save();
    const g = $(`[data-lrow="${id}"] .grip`); if (g) g.focus();
  }
});
/* Arrastrar filas en el orden a mano (las demás se apartan con animación) */
Sort23.attach($('#v-listados'), {
  item: 'tbody tr[data-lrow]', handle: '.grip', scroller: tr => tr.closest('.lgrid-wrap'),
  onEnd: trs => {
    const l = curL(); if (!l) return;
    const map = new Map(l.rows.map(r => [r.id, r])), moved = trs.map(t => map.get(t.dataset.lrow)).filter(Boolean);
    if (moved.length === l.rows.length && moved.some((r, i) => r !== l.rows[i])){ l.rows = moved; saveQuiet(); }
  }
});
$('#v-listados').addEventListener('submit', e => {
  e.preventDefault();
  const l = curL(); if (!l) return;
  if (e.target.matches('[data-paste]')){
    const names = [...new Set($('#pasteTxt').value.split(/\n|;/).map(x => x.split('\t')[0].replace(/^\s*(\d+[.)\-]|[-•*])\s*/, '').trim()).filter(Boolean))];
    if (!names.length){ toast('err', 'Pega al menos un nombre.'); $('#pasteTxt').focus(); return; }
    let add = 0, had = 0;
    names.forEach(n => { const name = person(n); if (!name) return; if (l.rows.some(r => fold(r.name) === fold(name))){ had++; return; } l.rows.push({ id: uid(), name, v: {}, note: '' }); add++; });
    pasteOpen = false; save();
    toast('ok', `${add ? 'Añadidas ' + plural(add, 'persona', 'personas') : 'No se ha añadido a nadie'}${had ? `; ${had === 1 ? 'una ya estaba' : had + ' ya estaban'}` : ''}.`);
    return;
  }
  const input = e.target.querySelector('input'), v = input.value.trim();
  if (!v) return;
  if (e.target.matches('[data-addrow]')){
    const name = person(v);
    if (l.rows.some(r => fold(r.name) === fold(name))){ toast('warn', `${name} ya está en este listado.`); return; }
    const rid = uid(); markFresh(rid);
    l.rows.push({ id: rid, name, v: {}, note: '' }); save();
    toast('ok', `Añadido: ${name}.`);
    $('[data-addrow] input').focus();
  } else if (e.target.matches('[data-addcol]')){
    if (l.fields.some(f => fold(f.name) === fold(v))){ toast('warn', `Ya hay una columna «${v}».`); return; }
    const type = e.target.querySelector('select').value, nf = { id: 'f' + uid(), name: v, type, sum: type === 'eur' };
    if (type === 'opt'){ nf.opts = optsOf(e.target.querySelector('[data-newopts]').value); if (!nf.opts.length){ toast('err', 'Escribe las opciones separadas por comas, por ejemplo: S, M, L.'); e.target.querySelector('[data-newopts]').focus(); return; } }
    l.fields.push(nf); save();
    const s = $('[data-addcol] select'); if (s){ s.value = type; $('[data-newopts]').hidden = type !== 'opt'; }
    $('[data-addcol] input').focus();
  } else if (e.target.matches('[data-lrename]')){
    l.name = v; save(); toast('ok', `Nombre cambiado: ${v}.`);
  }
});
function openRowForm(l, r){
  editingRow = r.id;
  $('#rowTitle').textContent = r.name; $('#rwName').value = r.name; $('#rwNote').value = r.note || '';
  $('#rwFields').innerHTML = l.fields.map(f => f.type === 'check'
    ? `<label class="switch"><input type="checkbox" data-rf="${f.id}"${r.v[f.id] ? ' checked' : ''}> ${esc(f.name)}</label>`
    : f.type === 'opt' ? `<label class="f" for="rf_${f.id}">${esc(f.name)}</label><select id="rf_${f.id}" data-rf="${f.id}" data-pick><option value=""></option>${(f.opts || []).map(o => `<option${o === r.v[f.id] ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`
    : f.type === 'date' ? `<label class="f" for="rf_${f.id}">${esc(f.name)}</label><input type="date" id="rf_${f.id}" data-rf="${f.id}" value="${esc(r.v[f.id] || '')}">`
    : `<label class="f" for="rf_${f.id}">${esc(f.name)}</label><input type="text" id="rf_${f.id}" data-rf="${f.id}" value="${esc(r.v[f.id] || '')}"${isNumF(f) ? ` inputmode="decimal" placeholder="${f.type === 'eur' ? '0,00 €' : '0'}"` : ''}>`).join('');
  openPanel('rowForm');
}
$('#rowForm').onsubmit = e => {
  e.preventDefault();
  const l = curL(), r = l && l.rows.find(x => x.id === editingRow); if (!r) return;
  const name = person($('#rwName').value); if (!name){ $('#rwName').focus(); return; }
  for (const el of $('#rwFields').querySelectorAll('input[type=text]')){
    const f = l.fields.find(x => x.id === el.dataset.rf);
    if (f && isNumF(f) && el.value.trim() && toNum(el.value) === null){ toast('err', `«${f.name}» va con números, por ejemplo 25 o 12,50.`); el.focus(); return; }
  }
  $('#rwFields').querySelectorAll('[data-rf]').forEach(el => {
    const id = el.dataset.rf, v = el.type === 'checkbox' ? el.checked : el.value.trim();
    if (v) r.v[id] = v; else delete r.v[id];
  });
  Object.assign(r, { name, note: $('#rwNote').value.trim() });
  closePanel(); save(); toast('ok', `Guardado: ${name}.`);
};
$('#rwDel').onclick = () => {
  const l = curL(); if (!l) return;
  const i = l.rows.findIndex(x => x.id === editingRow); if (i < 0) return;
  const [r] = l.rows.splice(i, 1); closePanel(); save();
  toast('warn', `Quitado de la lista: ${r.name}.`, () => { l.rows.splice(i, 0, r); save(); });
};
/* Copiar como texto para WhatsApp: título en negrita, ✅/⬜ por persona y el recuento al final.
   Con una casilla, el ✅ es esa casilla; con varias, ✅ solo si están todas y se dice qué falta. */
function listAsText(l){
  const checks = l.fields.filter(f => f.type === 'check');
  const others = l.fields.filter(f => f.type !== 'check');
  const show = (f, r) => f.type === 'date' ? (r.v[f.id] ? fmtD(r.v[f.id]) : '') : fmtCell(f, r.v[f.id]);
  const lines = ['*' + l.name + '*', ''];
  sortedRows(l).forEach(r => {
    const missing = checks.filter(f => !r.v[f.id]);
    const mark = checks.length ? (missing.length ? '⬜' : '✅') : '•';
    const vals = others.map(f => String(show(f, r) || '').trim()).filter(Boolean);
    let t = `${mark} ${r.name}`;
    if (vals.length) t += ' · ' + vals.join(' · ');
    if (checks.length > 1 && missing.length && missing.length < checks.length) t += ` (falta: ${missing.map(f => f.name.toLowerCase()).join(', ')})`;
    if (r.note) t += ` — ${r.note}`;
    lines.push(t);
  });
  if (checks.length){
    lines.push('');
    checks.forEach(f => lines.push(`${l.rows.filter(r => r.v[f.id]).length} de ${l.rows.length} · ${f.name}`));
  }
  return lines.join('\n');
}

/* Exportar a Excel (SheetJS, la misma librería que usa Caja) */
let xlsxReady = null;
function loadXlsx(){
  if (window.XLSX) return Promise.resolve();
  return xlsxReady = xlsxReady || new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'vendor/xlsx.full.min.js'; s.onload = res; s.onerror = () => { xlsxReady = null; rej(); }; document.head.appendChild(s); });
}
async function exportListXlsx(l){
  try { await loadXlsx(); } catch(e){ toast('err', 'No se ha podido preparar el Excel. Abre la app con conexión una vez y vuelve a probar.'); return; }
  const rows = sortedRows(l), hasNote = l.rows.some(r => r.note), X = window.XLSX;
  const head = ['Nombre', ...l.fields.map(f => f.name + (f.type === 'eur' ? ' (€)' : '')), ...(hasNote ? ['Nota'] : [])];
  const aoa = [head, ...rows.map(r => [r.name, ...l.fields.map(f => f.type === 'check' ? (r.v[f.id] ? 'Sí' : '') : isNumF(f) ? (toNum(r.v[f.id]) ?? (r.v[f.id] || '')) : f.type === 'date' && /^\d{4}-\d\d-\d\d$/.test(r.v[f.id] || '') ? parse(r.v[f.id]) : (r.v[f.id] || '')), ...(hasNote ? [r.note || ''] : [])])];
  const ws = X.utils.aoa_to_sheet(aoa, { cellDates: true }), last = rows.length + 1, foot = rows.length + 2;
  const colL = i => X.utils.encode_col(i);
  let hasFoot = false;
  l.fields.forEach((f, i) => {
    const c = colL(i + 1);
    if (f.type === 'eur') for (let k = 2; k <= last; k++){ const cell = ws[c + k]; if (cell && cell.t === 'n') cell.z = '#,##0.00 "€"'; }
    if (f.type === 'date') for (let k = 2; k <= last; k++){ const cell = ws[c + k]; if (cell && cell.t === 'd') cell.z = 'dd/mm/yyyy'; }
    if (f.type === 'check'){ ws[c + foot] = { t: 'n', f: `COUNTIF(${c}2:${c}${last},"Sí")`, v: rows.filter(r => r.v[f.id]).length }; hasFoot = true; }
    else if (isNumF(f) && f.sum){ ws[c + foot] = { t: 'n', f: `SUM(${c}2:${c}${last})`, v: rows.reduce((a, r) => a + (toNum(r.v[f.id]) || 0), 0), z: f.type === 'eur' ? '#,##0.00 "€"' : undefined }; hasFoot = true; }
  });
  if (hasFoot){ ws['A' + foot] = { t: 's', v: 'Total' }; ws['!ref'] = X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: foot - 1, c: head.length - 1 } }); }
  ws['!cols'] = head.map((h, i) => ({ wch: Math.min(40, Math.max(h.length + 2, ...aoa.map(r => String(r[i] ?? '').length + 2))) }));
  const wb = X.utils.book_new();
  X.utils.book_append_sheet(wb, ws, (l.name.replace(/[\[\]:*?\/\\]/g, ' ').trim() || 'Listado').slice(0, 31));
  const file = `${fold(l.name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'listado'}-${today()}.xlsx`;
  X.writeFile(wb, file);
  toast('ok', `Excel descargado: ${file}.`);
}

function newList(){
  const l = { id: uid(), name: 'Nuevo listado', fields: [{ id: 'f' + uid(), name: 'Pagado', type: 'check' }], sort: 'az', rows: [] };
  db.lists.push(l); curList = l.id; editingList = true; listQuery = ''; listFilter = 'all'; save();
  const i = $('[data-lrename] input'); i.scrollIntoView({ block: 'center' }); i.focus(); i.select();
}
