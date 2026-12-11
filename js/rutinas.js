/* /23 · Rutinas */
function renderRoutines(){
  if (!db.routines.length){
    $('#routines').innerHTML = `<div class="empty"><p><b>No tienes listas.</b></p><small>Crea una para lo que haces cada día al abrir o al cerrar.</small></div>`;
    return;
  }
  if (!db.routines.some(r => r.id === routineView)) routineView = db.routines[0].id;
  $('#rutTabs').innerHTML = ftabs('rut', db.routines.map(r => { const d = routineDone(r), n = r.items.length; return [r.id, r.name, n && d === n ? '✓' : `${d}/${n}`]; }), routineView,
    '<button class="ftab add" type="button" id="rutAdd" aria-label="Crear otra lista" title="Crear otra lista">+</button>');
  $('#routines').innerHTML = db.routines.filter(r => r.id === routineView).map(r => {
    const d = routineDone(r), n = r.items.length, complete = n && d === n;
    const editing = editingRoutine === r.id;
    const items = r.items.map(i => {
      const isDone = r.done[i.id] === today();
      return `<div class="row${isDone ? ' done' : ''}${popKey === i.id ? ' popped' : ''}${fr(i.id)}" data-routine="${r.id}" data-item="${i.id}">
        <button class="check" type="button" aria-label="${isDone ? 'Desmarcar' : 'Marcar'}: ${esc(i.text)}"><i>${CHECK}</i></button>
        <div class="body"><span class="t">${esc(i.text)}</span></div>
        ${editing ? `<button class="row-x" type="button" data-del-item aria-label="Quitar paso: ${esc(i.text)}">×</button>` : ''}
      </div>`;
    }).join('');
    return `<div class="panel routine${complete ? ' complete' : ''}" data-r="${r.id}">
      <div class="routine-head"><h2>${esc(r.name)}</h2><span class="progress num">${complete ? 'Terminada' : `${d} de ${n}`}</span></div>
      <div class="bar"><i style="width:${n ? Math.round(d / n * 100) : 0}%"></i></div>
      ${n ? `<div class="list">${items}</div>` : '<p class="help" style="padding:0 20px 12px">Esta lista está vacía. Toca «Editar lista» para añadir pasos.</p>'}
      ${editing ? `<div class="routine-edit">
          <form data-add-item><input type="text" placeholder="Añade un paso" aria-label="Nuevo paso" maxlength="120"><button class="btn sec" type="submit">Añadir</button></form>
          <form data-rename><input type="text" value="${esc(r.name)}" aria-label="Nombre de la lista" maxlength="40"><button class="btn sec" type="submit">Cambiar nombre</button></form>
          <div class="actions" style="margin-top:4px"><button class="link" type="button" data-del-routine>Borrar lista</button><button class="btn small" type="button" data-edit>Listo</button></div>
        </div>`
      : `<div class="routine-foot"><button class="link quiet" type="button" data-reset${d ? '' : ' hidden'}>Empezar de nuevo</button><button class="link quiet" type="button" data-edit>Editar lista</button></div>`}
    </div>`;
  }).join('');
}

/* ---------- Rutinas ---------- */
$('#routines').addEventListener('click', e => {
  const panel = e.target.closest('[data-r]'); if (!panel) return;
  const r = db.routines.find(x => x.id === panel.dataset.r); if (!r) return;
  const row = e.target.closest('[data-item]');
  if (row && e.target.closest('[data-del-item]')){
    const i = r.items.findIndex(x => x.id === row.dataset.item);
    const [item] = r.items.splice(i, 1); save();
    toast('warn', 'Paso quitado: ' + item.text, () => { r.items.splice(i, 0, item); save(); });
  } else if (row && e.target.closest('.check, .body')){
    const id = row.dataset.item;
    if (r.done[id] === today()) delete r.done[id]; else { r.done[id] = today(); buzz(); }
    popKey = id; setTimeout(() => { popKey = null; }, 0);
    save();
    if (r.done[id] === today() && routineDone(r) === r.items.length) toast('ok', `${r.name}: terminada.`);
  } else if (e.target.closest('[data-edit]')){
    editingRoutine = editingRoutine === r.id ? null : r.id; renderRoutines();
    if (editingRoutine) $(`[data-r="${r.id}"] [data-add-item] input`).focus();
  } else if (e.target.closest('[data-reset]')){
    const before = { ...r.done }; r.done = {}; save();
    toast('ok', `${r.name}: empieza de nuevo.`, () => { r.done = before; save(); });
  } else if (e.target.closest('[data-del-routine]')){
    const i = db.routines.indexOf(r); db.routines.splice(i, 1); editingRoutine = null; save();
    toast('warn', 'Lista borrada: ' + r.name, () => { db.routines.splice(i, 0, r); save(); });
  }
});
$('#routines').addEventListener('submit', e => {
  e.preventDefault();
  const r = db.routines.find(x => x.id === e.target.closest('[data-r]').dataset.r); if (!r) return;
  const v = e.target.querySelector('input').value.trim(); if (!v) return;
  if (e.target.matches('[data-add-item]')){ r.items.push({ id: uid(), text: v }); save(); $(`[data-r="${r.id}"] [data-add-item] input`).focus(); }
  else { r.name = v; save(); toast('ok', 'Nombre cambiado: ' + v); }
});
$('#newRoutine').onclick = () => {
  const r = { id: uid(), name: 'Nueva lista', items: [], done: {} };
  db.routines.push(r); editingRoutine = r.id; routineView = r.id; save();
  const input = $(`[data-r="${r.id}"] [data-rename] input`);
  input.scrollIntoView({ block:'center' }); input.select();
};
