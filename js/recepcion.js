/* /23 · Recepción: recados, préstamos, tickets y eventos */
function renderMessages(){
  const q = recQuery.trim().toLowerCase();
  const match = m => !q || [m.para, m.de, m.tel, m.text].join(' ').toLowerCase().includes(q);
  const open = db.messages.filter(m => !m.delivered && match(m)).sort((a,b) => b.created - a.created);
  const done = db.messages.filter(m => m.delivered && match(m)).sort((a,b) => b.delivered - a.delivered);
  const card = m => `<div class="card${m.delivered ? ' done' : ''}${fr(m.id)}" data-msg="${m.id}">
      <div class="card-head"><b>Para ${esc(m.para)}</b><span class="when-txt">${esc(stamp(m.created))}</span></div>
      ${m.de || m.tel ? `<div class="from">${m.de ? 'De parte de ' + esc(m.de) : 'Teléfono'}${m.tel ? ` · <a href="tel:${esc(m.tel.replace(/[^\d+]/g,''))}">${esc(m.tel)}</a>` : ''}</div>` : ''}
      ${m.text ? `<p class="text">${esc(m.text)}</p>` : ''}
      <div class="card-actions">
        <button class="link quiet" type="button" data-del>Borrar</button>
        <div class="r">${m.delivered
          ? `<span class="when-txt">Entregado ${esc(stamp(m.delivered))}</span> <button class="btn sec small" type="button" data-undeliver>Volver a pendiente</button>`
          : `<button class="btn small" type="button" data-deliver>Entregado</button>`}</div>
      </div></div>`;
  $('#recTabs').innerHTML = ftabs('recados', [['open', 'Por entregar', db.messages.filter(m => !m.delivered).length], ['done', 'Entregados', db.messages.filter(m => m.delivered).length]], VIEW.recados);
  if (VIEW.recados === 'done'){
    $('#recList').innerHTML = done.length ? done.slice(0, 80).map(card).join('') : `<div class="empty"><p><b>${q ? 'No hay recados entregados con «' + esc(recQuery.trim()) + '».' : 'Todavía no has entregado ningún recado.'}</b></p></div>`;
    return;
  }
  let html = open.length
    ? open.map(card).join('')
    : `<div class="empty"><p><b>${q ? 'No hay recados con «' + esc(recQuery.trim()) + '».' : 'No hay recados por entregar.'}</b></p><small>${q ? 'Prueba con otra palabra.' : 'Cuando alguien llame o pase, apúntalo en «Nuevo recado».'}</small></div>`;
  $('#recList').innerHTML = html;
}

function renderLoans(){
  $('#dlQue').innerHTML = [...new Set(db.loans.map(l => l.que))].map(n => `<option value="${esc(n)}">`).join('');
  const out = loansOut().sort((a,b) => (a.due || '9999').localeCompare(b.due || '9999') || a.out - b.out);
  const back = db.loans.filter(l => l.returned).sort((a,b) => b.returned - a.returned);
  const card = l => {
    const late = loanLate(l);
    let dueTxt = '';
    if (!l.returned && l.due){
      if (late){ const n = daysBetween(l.due, today()); dueTxt = `<div class="late-txt">Tenía que devolverlo ${n === 1 ? 'ayer' : `hace ${n} días`}</div>`; }
      else dueTxt = `<div class="from">Lo devuelve ${esc(dayWord(l.due))}</div>`;
    }
    return `<div class="card${late ? ' late' : ''}${l.returned ? ' done' : ''}${fr(l.id)}" data-loan="${l.id}">
      <div class="card-head"><b>${esc(l.que)}</b><span class="when-txt">Prestado ${esc(stamp(l.out))}</span></div>
      <div class="from">Se lo ha llevado ${esc(l.quien)}</div>
      ${dueTxt}
      <div class="card-actions">
        <button class="link quiet" type="button" data-del>Borrar</button>
        <div class="r">${l.returned
          ? `<span class="when-txt">Devuelto ${esc(stamp(l.returned))}</span>`
          : `<button class="btn small" type="button" data-return>Devuelto</button>`}</div>
      </div></div>`;
  };
  const late = out.filter(loanLate), ok = out.filter(l => !loanLate(l));
  $('#preTabs').innerHTML = ftabs('prestamos', [['out', 'Prestado ahora', out.length, late.length > 0], ['back', 'Devueltos', back.length]], VIEW.prestamos);
  let html = '';
  if (VIEW.prestamos === 'back'){
    html = back.length ? back.slice(0, 80).map(card).join('') : `<div class="empty"><p><b>Todavía no te han devuelto nada.</b></p><small>Lo que marques como devuelto aparecerá aquí.</small></div>`;
  } else {
    if (late.length) html += `<div class="group late"><h2>Sin devolver a tiempo <span class="n num">${late.length}</span></h2>${late.map(card).join('')}</div>`;
    if (ok.length) html += late.length ? `<div class="group"><h2>A tiempo <span class="n num">${ok.length}</span></h2>${ok.map(card).join('')}</div>` : ok.map(card).join('');
    if (!out.length) html = `<div class="empty"><p><b>No hay nada prestado.</b></p><small>Cuando alguien se lleve una llave o un material, apúntalo en «Nuevo préstamo».</small></div>`;
  }
  $('#preList').innerHTML = html;
}

/* ---------- Recados ---------- */
$('#recForm').onsubmit = e => {
  e.preventDefault();
  const para = person($('#recPara').value);
  if (!para){ toast('err', 'Escribe para quién es el recado.'); $('#recPara').focus(); return; }
  if (!$('#recTxt').value.trim() && !$('#recTel').value.trim() && !$('#recDe').value.trim()){ toast('err', 'Escribe el mensaje o al menos quién ha llamado.'); $('#recTxt').focus(); return; }
  const mid = uid(); markFresh(mid);
  db.messages.push({ id: mid, para, de: person($('#recDe').value), tel: $('#recTel').value.trim(), text: $('#recTxt').value.trim(), created: Date.now(), delivered: null });
  e.target.reset(); save(); toast('ok', 'Recado guardado para ' + para + '.'); doneCompose();
};
$('#recQ').oninput = e => { recQuery = e.target.value; renderMessages(); };
$('#recList').addEventListener('click', e => {
  const c = e.target.closest('[data-msg]'); if (!c) return;
  const m = db.messages.find(x => x.id === c.dataset.msg); if (!m) return;
  if (e.target.closest('[data-deliver]')){ buzz(); animateOut(c, () => { m.delivered = Date.now(); save(); toast('ok', 'Entregado a ' + m.para + '.', () => { m.delivered = null; markFresh(m.id); save(); }); }); }
  else if (e.target.closest('[data-undeliver]')){ m.delivered = null; save(); toast('ok', 'Recado pendiente otra vez.'); }
  else if (e.target.closest('[data-del]')){
    const i = db.messages.indexOf(m); db.messages.splice(i, 1); save();
    toast('warn', 'Recado borrado.', () => { db.messages.splice(i, 0, m); save(); });
  }
});

/* ---------- Préstamos ---------- */
function setPreWhen(d, date){
  preWhen = { d, date };
  $$('#preWhen [data-d]').forEach(b => b.setAttribute('aria-pressed', b.dataset.d === String(d)));
  $('#preWhen [data-d="fecha"]').textContent = d === 'fecha' ? fmtDay.format(parse(date)) : 'Elegir fecha';
}
$('#preWhen').onclick = e => {
  const b = e.target.closest('[data-d]'); if (!b) return;
  if (b.dataset.d === 'fecha') pickDate($('#preDate'));
  else setPreWhen(b.dataset.d === 'none' ? 'none' : Number(b.dataset.d));
};
$('#preDate').onchange = e => { if (e.target.value) setPreWhen('fecha', e.target.value); e.target.value = ''; };
$('#preForm').onsubmit = e => {
  e.preventDefault();
  const que = $('#preQue').value.trim(), quien = person($('#preQuien').value);
  if (!que){ toast('err', 'Escribe qué se lleva.'); $('#preQue').focus(); return; }
  if (!quien){ toast('err', 'Escribe quién se lo lleva.'); $('#preQuien').focus(); return; }
  const due = preWhen.d === 'none' ? null : preWhen.d === 'fecha' ? preWhen.date : iso(addDays(new Date(), preWhen.d));
  const lid = uid(); markFresh(lid);
  db.loans.push({ id: lid, que, quien, out: Date.now(), due, returned: null });
  e.target.reset(); setPreWhen(0); save();
  toast('ok', `Préstamo apuntado: ${que} (${quien}).`); doneCompose();
};
$('#preList').addEventListener('click', e => {
  const c = e.target.closest('[data-loan]'); if (!c) return;
  const l = db.loans.find(x => x.id === c.dataset.loan); if (!l) return;
  if (e.target.closest('[data-return]')){ buzz(); animateOut(c, () => { l.returned = Date.now(); save(); toast('ok', 'Devuelto: ' + l.que + '.', () => { l.returned = null; markFresh(l.id); save(); }); }); }
  else if (e.target.closest('[data-del]')){
    const i = db.loans.indexOf(l); db.loans.splice(i, 1); save();
    toast('warn', 'Préstamo borrado.', () => { db.loans.splice(i, 0, l); save(); });
  }
});

/* ---------- Tickets ---------- */
let tkFilter = 'open', tkQuery = '', tkRev = { d: 3 }, editingTk = null, tkStatusDraft = 'abierto';
const TK_ST = { abierto:'Abierto', esperando:'Esperando', resuelto:'Resuelto' };
const tkToReview = () => db.tickets.filter(t => t.status !== 'resuelto' && t.review && t.review <= today());
function tkLog(t, text, sys = false){ t.log.unshift({ at: Date.now(), text, sys }); t.updated = Date.now(); }
function ago(ts){
  const days = daysBetween(iso(new Date(ts)), today());
  return days <= 0 ? 'hoy' : days === 1 ? 'ayer' : `hace ${days} días`;
}
function renderTickets(){
  /* Pestañas que no se pisan: cada ticket está en una sola (Abiertos, Esperando o Resueltos) */
  const isOpen = t => t.status !== 'resuelto' && t.status !== 'esperando';
  const counts = { open: db.tickets.filter(isOpen).length, esperando: db.tickets.filter(t => t.status === 'esperando').length, resuelto: db.tickets.filter(t => t.status === 'resuelto').length };
  $('#tkTabs').innerHTML = ftabs('tk', [['open', 'Abiertos', counts.open], ['esperando', 'Esperando', counts.esperando], ['resuelto', 'Resueltos', counts.resuelto]], tkFilter);
  const q = fold(tkQuery);
  const pass = t => tkFilter === 'open' ? isOpen(t) : t.status === tkFilter;
  const list = db.tickets.filter(t => pass(t) && (!q || fold([t.title, t.desc, t.who, ...t.log.map(l => l.text)].join(' ')).includes(q)))
    .sort((a, b) => {
      if (tkFilter === 'resuelto') return (b.resolved || 0) - (a.resolved || 0);
      const da = !!a.review && a.review <= today(), dbb = !!b.review && b.review <= today();
      if (da !== dbb) return da ? -1 : 1;
      if (!!a.star !== !!b.star) return a.star ? -1 : 1;
      return (a.review || '9999').localeCompare(b.review || '9999') || a.created - b.created;
    });
  if (!list.length){
    $('#tkList').innerHTML = `<div class="empty"><p><b>${q ? 'No hay casos con «' + esc(tkQuery.trim()) + '».' : tkFilter === 'resuelto' ? 'Todavía no has resuelto ningún caso.' : tkFilter === 'esperando' ? 'No estás esperando a nadie.' : 'No hay casos abiertos.'}</b></p><small>${q ? 'Prueba con otra palabra.' : 'Cuando algo se complique o dependa de otra persona, ábrelo con el botón +.'}</small></div>`;
    return;
  }
  $('#tkList').innerHTML = list.map(t => {
    const due = t.status !== 'resuelto' && t.review;
    const late = due && t.review <= today();
    const meta = [
      `<span class="st st-${t.status}">${TK_ST[t.status]}</span>`,
      t.who && t.status !== 'resuelto' ? `<span>Depende de ${esc(t.who)}</span>` : '',
      t.status === 'resuelto' ? `<span>Resuelto ${esc(ago(t.resolved))}</span>` : `<span>Abierto ${esc(ago(t.created))}</span>`,
      due ? `<span class="${late ? 'late' : ''}">${late ? (t.review < today() ? 'Tocaba revisar ' + esc(dayWord(t.review)) : 'Revisar hoy') : 'Revisar ' + esc(dayWord(t.review))}</span>` : ''
    ].join('');
    const last = t.log.find(l => !l.sys);
    return `<div class="card tk${late ? ' late' : ''}${t.status === 'resuelto' ? ' done' : ''}${fr(t.id)}" data-tk="${t.id}" role="button" tabindex="0">
      <div class="card-head"><b><span class="num-id num">#${t.num}</span>${esc(t.title)}</b>${t.star ? '<span class="star" style="padding:0" aria-label="Importante">★</span>' : ''}</div>
      <div class="tk-meta">${meta}</div>
      ${last ? `<div class="tk-last">${esc(ago(last.at))}: ${esc(last.text)}</div>` : ''}
    </div>`;
  }).join('');
}
$('#tkQ').oninput = e => { tkQuery = e.target.value; renderTickets(); };
function setTkRev(d, date){
  tkRev = { d, date };
  $$('#tkRevChips [data-rev]').forEach(b => b.setAttribute('aria-pressed', b.dataset.rev === String(d)));
  $('#tkRevChips [data-rev="fecha"]').textContent = d === 'fecha' ? fmtDay.format(parse(date)) : 'Elegir fecha';
}
$('#tkRevChips').onclick = e => {
  const b = e.target.closest('[data-rev]'); if (!b) return;
  if (b.dataset.rev === 'fecha') pickDate($('#tkRevDate'));
  else setTkRev(b.dataset.rev === 'none' ? 'none' : Number(b.dataset.rev));
};
$('#tkRevDate').onchange = e => { if (e.target.value) setTkRev('fecha', e.target.value); e.target.value = ''; };
$('#tkNewForm').onsubmit = e => {
  e.preventDefault();
  const title = $('#tkTitle').value.trim();
  if (!title){ toast('err', 'Escribe qué pasa.'); $('#tkTitle').focus(); return; }
  const who = person($('#tkWho').value);
  const review = tkRev.d === 'none' ? null : tkRev.d === 'fecha' ? tkRev.date : iso(addDays(new Date(), tkRev.d));
  db.ticketSeq = (db.ticketSeq || 0) + 1;
  const t = { id: uid(), num: db.ticketSeq, title, desc: $('#tkDesc').value.trim(), status: who ? 'esperando' : 'abierto', who, review, star: $('#tkStar').checked, created: Date.now(), updated: Date.now(), resolved: null, log: [] };
  tkLog(t, who ? `Abierto. Esperando a ${who}.` : 'Abierto.', true);
  db.tickets.push(t); markFresh(t.id);
  e.target.reset(); setTkRev(3); save();
  toast('ok', `Caso #${t.num} abierto.`); doneCompose();
};
function renderTkLog(t){
  $('#tLog').innerHTML = t.log.map(l => `<li class="${l.sys ? 'sys' : ''}"><small>${esc(stamp(l.at))}</small>${esc(l.text)}</li>`).join('');
}
function setTkStatus(st){ tkStatusDraft = st; $$('#tStatus [data-st]').forEach(b => b.setAttribute('aria-pressed', b.dataset.st === st)); }
function openTicket(t){
  editingTk = t.id;
  $('#tkHead').textContent = `Caso #${t.num}`;
  $('#tTitle').value = t.title; $('#tDesc').value = t.desc || ''; $('#tWho').value = t.who || '';
  $('#tRev').value = t.review || ''; $('#tStar').checked = !!t.star; $('#tLogIn').value = '';
  setTkStatus(t.status); renderTkLog(t);
  openPanel('tkForm');
  $$('.tk.sel').forEach(x => x.classList.remove('sel'));
}
$('#tkList').addEventListener('click', e => { const c = e.target.closest('[data-tk]'); if (!c) return; const t = db.tickets.find(x => x.id === c.dataset.tk); if (t) openTicket(t); });
$('#tkList').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ const c = e.target.closest('[data-tk]'); if (c){ e.preventDefault(); c.click(); } } });
$('#tStatus').onclick = e => { const b = e.target.closest('[data-st]'); if (b) setTkStatus(b.dataset.st); };
function addTkNote(){
  const t = db.tickets.find(x => x.id === editingTk); const v = $('#tLogIn').value.trim();
  if (!t || !v) return;
  tkLog(t, v); $('#tLogIn').value = ''; save(); renderTkLog(t); $('#tLogIn').focus();
}
$('#tLogAdd').onclick = addTkNote;
$('#tLogIn').addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); addTkNote(); } });
$('#tkForm').onsubmit = e => {
  e.preventDefault();
  const t = db.tickets.find(x => x.id === editingTk); if (!t) return;
  const title = $('#tTitle').value.trim(); if (!title){ $('#tTitle').focus(); return; }
  const who = person($('#tWho').value), st = tkStatusDraft;
  if ($('#tLogIn').value.trim()) tkLog(t, $('#tLogIn').value.trim());
  if (who !== (t.who || '') && who) tkLog(t, `Ahora depende de ${who}.`, true);
  if (st !== t.status){
    tkLog(t, st === 'resuelto' ? 'Resuelto.' : st === 'esperando' ? `Esperando${who ? ' a ' + who : ''}.` : (t.status === 'resuelto' ? 'Reabierto.' : 'Abierto.'), true);
    t.resolved = st === 'resuelto' ? Date.now() : null;
  }
  Object.assign(t, { title, desc: $('#tDesc').value.trim(), who, review: $('#tRev').value || null, star: $('#tStar').checked, status: st, updated: Date.now() });
  closePanel(); save();
  toast('ok', st === 'resuelto' ? `Caso #${t.num} resuelto.` : `Guardado: caso #${t.num}.`);
};
$('#tDel').onclick = () => {
  const i = db.tickets.findIndex(x => x.id === editingTk); if (i < 0) return;
  const [t] = db.tickets.splice(i, 1); closePanel(); save();
  toast('warn', `Caso #${t.num} borrado.`, () => { db.tickets.splice(i, 0, t); save(); });
};

/* ---------- Eventos ---------- */
const evTypeOf = id => db.eventTypes.find(t => t.id === id);
function renderEvTypes(){
  if (!evTypeOf(evType)) evType = db.eventTypes[0] ? db.eventTypes[0].id : null;
  $('#evTypes').innerHTML = db.eventTypes.map(t => `<button type="button" data-evt="${t.id}" aria-pressed="${t.id === evType}">${esc(t.name)}</button>`).join('');
}
function renderEvFields(){
  const t = evTypeOf(evType); const k = t ? t.kind : 'otro';
  const f = (id, label, input) => `<label class="f" for="${id}">${label}</label>${input}`;
  const txt = (id, ph, extra = '') => `<input type="text" id="${id}" placeholder="${ph}" maxlength="200" ${extra}>`;
  let h = '';
  if (k === 'baja') h = `<div class="two"><div>${f('evDesde', 'Desde', `<input type="date" id="evDesde" value="${today()}">`)}</div><div></div></div>` + f('evMotivo', 'Motivo', txt('evMotivo', 'Por qué se da de baja'));
  else if (k === 'alta') h = `<div class="two"><div>${f('evDesde', 'Desde', `<input type="date" id="evDesde" value="${today()}">`)}</div><div></div></div>` + f('evGrupo', 'Grupo o curso', txt('evGrupo', 'Opcional'));
  else if (k === 'cambio') h = f('evDato', 'Qué dato cambia', txt('evDato', 'Teléfono, correo, horario…', 'list="dlDatos"'))
    + `<div class="two"><div>${f('evAntes', 'Antes', txt('evAntes', 'Lo que había'))}</div><div>${f('evDespues', 'Ahora', txt('evDespues', 'Lo nuevo'))}</div></div>`
    + f('evMotivo', 'Motivo', txt('evMotivo', 'Opcional'));
  else h = f('evQue', 'Qué ha pasado', '<textarea id="evQue" maxlength="600" style="min-height:70px" placeholder="Por ejemplo: le he quitado el acceso a la sala"></textarea>') + f('evMotivo', 'Motivo', txt('evMotivo', 'Opcional'));
  $('#evFields').innerHTML = h;
}
$('#evTypes').onclick = e => { const b = e.target.closest('[data-evt]'); if (!b) return; evType = b.dataset.evt; renderEvTypes(); renderEvFields(); };
const val = id => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
$('#evForm').onsubmit = e => {
  e.preventDefault();
  const t = evTypeOf(evType); if (!t) return;
  if (!val('evPerson')){ toast('err', 'Escribe a quién se refiere el evento.'); $('#evPerson').focus(); return; }
  const f = {};
  ['evDesde','evMotivo','evGrupo','evDato','evAntes','evDespues','evQue'].forEach(id => { const v = val(id); if (v) f[id.slice(2).toLowerCase()] = v; });
  if (t.kind === 'cambio' && !f.dato){ toast('err', 'Escribe qué dato cambia.'); $('#evDato').focus(); return; }
  if (t.kind === 'cambio' && !f.despues){ toast('err', 'Escribe el dato nuevo en «Ahora».'); $('#evDespues').focus(); return; }
  if (t.kind === 'otro' && !f.que){ toast('err', 'Escribe qué ha pasado.'); $('#evQue').focus(); return; }
  const p = person(val('evPerson'));
  const evid = uid(); markFresh(evid);
  db.events.push({ id: evid, typeId: t.id, typeName: t.name, kind: t.kind, person: p, at: Date.now(), f, note: val('evNote') });
  $('#evPerson').value = ''; $('#evNote').value = ''; renderEvFields(); save();
  toast('ok', `Guardado: ${t.name} de ${p}.`); doneCompose();
};
function evDetails(ev){
  const f = ev.f || {}, line = (l, v) => v ? `<div class="ev-line"><span>${l}:</span> ${esc(v)}</div>` : '';
  let h = '';
  if (ev.kind === 'cambio') h += `<div class="ev-change">${esc(f.dato || 'Dato')}: ${f.antes ? `<s>${esc(f.antes)}</s> → ` : ''}<b>${esc(f.despues || '')}</b></div>`;
  if (f.desde) h += line('Desde', fmtDay.format(parse(f.desde)));
  h += line('Grupo', f.grupo);
  if (f.que) h += `<p class="text">${esc(f.que)}</p>`;
  h += line('Motivo', f.motivo) + line('Nota', ev.note);
  return h;
}
function renderEvents(){
  renderEvTypes();
  if (!$('#evFields').innerHTML) renderEvFields();
  const used = db.eventTypes.filter(t => db.events.some(e => e.typeId === t.id));
  if (evFilter !== 'all' && !used.some(t => t.id === evFilter)) evFilter = 'all';
  $('#evFilters').innerHTML = db.events.length ? [['all', 'Todos'], ...used.map(t => [t.id, t.name])].map(([k, l]) => `<button class="pill" type="button" data-evf="${esc(k)}" aria-pressed="${k === evFilter}">${esc(l)}</button>`).join('') : '';
  const q = fold(evQuery);
  const list = db.events.filter(ev => (evFilter === 'all' || ev.typeId === evFilter)
      && (!evPersonF || fold(ev.person) === fold(evPersonF))
      && (!q || fold([ev.person, ev.typeName, ev.note, ...Object.values(ev.f || {})].join(' ')).includes(q)))
    .sort((a, b) => b.at - a.at);
  $('#evPersonHead').innerHTML = evPersonF ? `<div class="person-head"><span>Historial de <b>${esc(evPersonF)}</b> · ${plural(list.length, 'evento', 'eventos')}</span><button class="link quiet" type="button" data-evall>Ver todos</button></div>` : '';
  if (!list.length){
    $('#evList').innerHTML = `<div class="empty"><p><b>${db.events.length ? 'No hay eventos con ese filtro.' : 'Todavía no hay eventos.'}</b></p><small>${db.events.length ? 'Prueba con otra palabra o toca «Todos».' : 'Cuando alguien se dé de baja o cambie un dato de su ficha, apúntalo en «Nuevo evento».'}</small></div>`;
    return;
  }
  let html = '', lastDay = '';
  list.forEach(ev => {
    const d = new Date(ev.at), day = iso(d);
    if (day !== lastDay){
      const w = dayWord(day); html += `${lastDay ? '' : ''}<h2 class="sec-title" style="margin-top:${lastDay ? 18 : 0}px">${w.charAt(0).toUpperCase() + w.slice(1)}</h2>`; lastDay = day;
    }
    html += `<div class="card${fr(ev.id)}" data-ev="${ev.id}">
      <div class="card-head"><span><span class="evtag k-${ev.kind}">${esc(ev.typeName)}</span><button class="plink" type="button" data-person="${esc(ev.person)}">${esc(ev.person)}</button></span><span class="when-txt num">${pad(d.getHours())}:${pad(d.getMinutes())}</span></div>
      ${evDetails(ev)}
      <div class="card-actions"><button class="link quiet" type="button" data-del>Borrar</button></div>
    </div>`;
  });
  $('#evList').innerHTML = html;
}
$('#evQ').oninput = e => { evQuery = e.target.value; renderEvents(); };
$('#v-eventos').addEventListener('click', e => {
  const fb = e.target.closest('[data-evf]'); if (fb){ evFilter = fb.dataset.evf; renderEvents(); return; }
  if (e.target.closest('[data-evall]')){ evPersonF = ''; renderEvents(); return; }
  const pb = e.target.closest('[data-person]'); if (pb){ evPersonF = pb.dataset.person; renderEvents(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  const c = e.target.closest('[data-ev]');
  if (c && e.target.closest('[data-del]')){
    const i = db.events.findIndex(x => x.id === c.dataset.ev); const [ev] = db.events.splice(i, 1); save();
    toast('warn', 'Evento borrado.', () => { db.events.splice(i, 0, ev); save(); });
  }
});
$('#evTypeForm').onsubmit = e => {
  e.preventDefault();
  const v = $('#evTypeInput').value.trim(); if (!v) return;
  if (db.eventTypes.some(t => fold(t.name) === fold(v))){ toast('warn', `Ya existe el tipo «${v}».`); return; }
  db.eventTypes.push({ id: uid(), name: v, kind: 'otro' }); $('#evTypeInput').value = ''; save(); toast('ok', `Tipo añadido: ${v}.`);
};
$('#evTypeList').onclick = e => {
  const b = e.target.closest('[data-delevt]'); if (!b) return;
  if (db.eventTypes.length === 1){ toast('err', 'Tiene que quedar al menos un tipo.'); return; }
  const i = db.eventTypes.findIndex(t => t.id === b.dataset.delevt); const [t] = db.eventTypes.splice(i, 1); save();
  toast('ok', `Tipo quitado: ${t.name}. Los eventos ya guardados no cambian.`, () => { db.eventTypes.splice(i, 0, t); save(); });
};
