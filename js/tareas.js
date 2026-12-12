/* /23 · Tareas: lista, añadir, marcar, editar y subtareas */
function renderAll(pend){
  const tags = db.tags.filter(tag => db.tasks.some(t => t.tag === tag));
  const f = [['pend','Todas'],['star','Importantes'],['rep','Se repiten'],...tags.map(t => ['tag:'+t, t])];
  if (!f.some(x => x[0] === filter)) filter = 'pend';
  $('#filters').innerHTML = f.map(([k,l]) => `<button class="pill" type="button" data-f="${esc(k)}" aria-pressed="${k === filter}">${esc(l)}</button>`).join('');
  const q = query.trim().toLowerCase();
  const match = t => !q || (t.title + ' ' + (t.notes || '') + ' ' + (t.tag || '')).toLowerCase().includes(q);
  const pass = t => filter === 'pend' ? true : filter === 'star' ? t.star : filter === 'rep' ? !!t.repeat : t.tag === filter.slice(4);
  const sg = grouped(pend.filter(t => match(t) && pass(t)));
  let all = Object.keys(GROUPS).map(k => groupHTML(k, sg[k])).join('');
  const done = db.tasks.filter(t => t.done && match(t) && pass(t)).sort((a,b) => b.doneAt - a.doneAt);
  $('#taskTabs').innerHTML = ftabs('tareas', [['pend', 'Pendientes', pend.length], ['done', 'Hechas', db.tasks.filter(t => t.done).length]], VIEW.tareas);
  if (VIEW.tareas === 'done'){
    all = done.length ? `<div class="group"><div class="list">${done.slice(0,150).map(rowHTML).join('')}</div></div>`
      : `<div class="empty"><p><b>${q ? 'No hay tareas hechas con «' + esc(query.trim()) + '».' : 'Todavía no has terminado ninguna tarea.'}</b></p><small>${q ? 'Prueba con otra palabra.' : 'Las que marques como hechas aparecerán aquí.'}</small></div>`;
  } else if (!all) all = `<div class="empty"><p><b>${q ? 'No hay tareas con «' + esc(query.trim()) + '».' : 'No hay tareas pendientes.'}</b></p><small>${q ? 'Prueba con otra palabra.' : 'Escribe una tarea para empezar.'}</small></div>`;
  $('#allList').innerHTML = all;
}

/* ---------- Añadir tarea ---------- */
function setWhen(w){
  addWhen = w && !(addWhen && addWhen.key === w.key) ? w : null;
  $$('#addForm [data-when]').forEach(b => b.setAttribute('aria-pressed', !!addWhen && b.dataset.when === addWhen.key));
  $('#addForm [data-when="fecha"]').textContent = addWhen && addWhen.key === 'fecha' ? fmtDay.format(parse(addWhen.date)) : 'Elegir fecha';
}
$('#addForm [data-when="hoy"]').onclick = () => setWhen({ key:'hoy', date: today() });
$('#addForm [data-when="manana"]').onclick = () => setWhen({ key:'manana', date: iso(addDays(new Date(),1)) });
$('#addForm [data-when="fecha"]').onclick = () => pickDate($('#addDate'));
$('#addDate').onchange = e => { if (e.target.value){ addWhen = null; setWhen({ key:'fecha', date: e.target.value }); } e.target.value = ''; };
$('#addStar').onclick = () => { addStar = !addStar; $('#addStar').setAttribute('aria-pressed', addStar); };
$('#addForm').onsubmit = e => {
  e.preventDefault();
  const title = $('#addInput').value.trim();
  if (!title){ toast('err', 'Escribe la tarea antes de añadirla.'); $('#addInput').focus(); return; }
  const t = { id: uid(), title, notes:'', due: addWhen ? addWhen.date : null, time:null, star: addStar, tag:'', repeat:'', done:false, doneAt:null, created: Date.now() };
  db.tasks.push(t); markFresh(t.id);
  $('#addInput').value = '';
  setWhen(null);
  addStar = false; $('#addStar').setAttribute('aria-pressed', false);
  save();
  toast('ok', 'Añadida: ' + title + (t.due ? ' (' + dayWord(t.due) + ')' : ''));
  doneCompose();
};

/* ---------- Marcar y editar tareas ---------- */
document.addEventListener('click', e => {
  const row = e.target.closest('[data-task]'); if (!row) return;
  const t = db.tasks.find(x => x.id === row.dataset.task); if (!t) return;
  if (e.target.closest('.check')){
    if (t.done){ t.done = false; t.doneAt = null; save(); toast('ok', 'Pendiente otra vez: ' + t.title); return; }
    const left = (t.subs || []).filter(x => !x.done).length;
    if (left && !confirm(`Quedan ${plural(left, 'paso', 'pasos')} sin hacer. ¿La marcas como hecha igualmente?`)) return;
    row.classList.add('done', 'popped'); buzz(15);
    setTimeout(() => animateOut(row, () => {
      t.done = true; t.doneAt = Date.now();
      let next = null;
      if (t.repeat){
        next = { ...t, id: uid(), due: nextDue(t), done:false, doneAt:null, created: Date.now(), subs: (t.subs || []).map(x => ({ id: uid(), text: x.text, done: false })) };
        db.tasks.push(next);
      }
      save();
      toast('ok', 'Hecha: ' + t.title + (next ? `. La siguiente es ${dayWord(next.due)}.` : ''), () => {
        t.done = false; t.doneAt = null;
        if (next) db.tasks = db.tasks.filter(x => x.id !== next.id);
        markFresh(t.id); save();
      });
    }), 260);
  } else if (e.target.closest('.body')) openEdit(t);
});
function openEdit(t){
  editingId = t.id;
  $('#eTitle').value = t.title; $('#eDate').value = t.due || ''; $('#eTime').value = t.time || '';
  $('#eNotes').value = t.notes || ''; $('#eStar').checked = !!t.star; $('#eRepeat').value = t.repeat || '';
  if (t.tag && !db.tags.includes(t.tag)) $('#eTag').insertAdjacentHTML('beforeend', `<option>${esc(t.tag)}</option>`);
  $('#eTag').value = t.tag || '';
  subDraft = (t.subs || []).map(x => ({ ...x }));
  renderSubs(); $('#eSubIn').value = '';
  /* Ficha corta: notas y pasos vacíos quedan plegados en un botón; la ayuda de repetir, solo si se repite */
  eShow('eNotesBox', !!t.notes); eShow('eStepsBox', subDraft.length > 0);
  $('#eRepeatHelp').hidden = !t.repeat;
  openPanel('editForm'); if (!coarseMQ.matches) focusFirst('editForm');   // en el móvil no sale el teclado al abrir para editar
  $$('.row.sel').forEach(r => r.classList.remove('sel'));
  $$(`[data-task="${t.id}"]`).forEach(r => r.classList.add('sel'));
}
$('#editForm').onsubmit = e => {
  e.preventDefault();
  const t = db.tasks.find(x => x.id === editingId); if (!t) return;
  const title = $('#eTitle').value.trim();
  if (!title){ $('#eTitle').focus(); return; }
  const repeat = $('#eRepeat').value;
  let due = $('#eDate').value || null;
  if (repeat && !due) due = today();
  Object.assign(t, { title, due, time: due ? ($('#eTime').value || null) : null, notes: $('#eNotes').value.trim(), star: $('#eStar').checked, tag: $('#eTag').value, repeat, subs: subDraft, repDay: due ? parse(due).getDate() : null });
  closePanel(); save();
  toast('ok', 'Guardada: ' + title + (repeat ? ` (se repite ${REPEAT[repeat]})` : ''));
};
$('#delBtn').onclick = () => {
  const i = db.tasks.findIndex(x => x.id === editingId); if (i < 0) return;
  const [t] = db.tasks.splice(i, 1);
  closePanel(); save();
  toast('warn', 'Borrada: ' + t.title, () => { db.tasks.splice(i, 0, t); save(); });
};
$('#q').oninput = e => { query = e.target.value; renderAll(db.tasks.filter(t => !t.done)); };
$('#filters').onclick = e => { const b = e.target.closest('[data-f]'); if (b){ filter = b.dataset.f; render(); } };

/* ---------- Subtareas ---------- */
function renderSubs(){
  $('#eSubs').innerHTML = subDraft.map((x, i) => `<div class="sub${x.done ? ' done' : ''}">
    <label><input type="checkbox" data-sub="${i}"${x.done ? ' checked' : ''}><span>${esc(x.text)}</span></label>
    <button class="row-x" type="button" data-subx="${i}" aria-label="Quitar paso: ${esc(x.text)}" style="height:44px">×</button></div>`).join('');
}
function addSub(){
  const v = $('#eSubIn').value.trim(); if (!v) return;
  subDraft.push({ id: uid(), text: v, done: false }); $('#eSubIn').value = ''; renderSubs(); $('#eSubIn').focus();
}
$('#eSubAdd').onclick = addSub;
function eShow(id, on){
  $('#' + id).hidden = !on;
  const b = $(`#eMore [data-reveal="${id}"]`); b.hidden = on;
  $('#eMore').hidden = ![...$$('#eMore [data-reveal]')].some(x => !x.hidden);
}
$('#eMore').addEventListener('click', e => {
  const b = e.target.closest('[data-reveal]'); if (!b) return;
  eShow(b.dataset.reveal, true);
  $('#' + b.dataset.reveal).querySelector('textarea,input').focus();
});
$('#eRepeat').addEventListener('change', () => { $('#eRepeatHelp').hidden = !$('#eRepeat').value; });
$('#eSubIn').addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); addSub(); } });
$('#eSubs').addEventListener('change', e => { const i = e.target.dataset.sub; if (i !== undefined){ subDraft[i].done = e.target.checked; renderSubs(); } });
$('#eSubs').addEventListener('click', e => { const b = e.target.closest('[data-subx]'); if (b){ subDraft.splice(Number(b.dataset.subx), 1); renderSubs(); } });
