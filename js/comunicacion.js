/* /23 · Comunicación: respuestas y difusión */
function renderReplies(){
  $$('[data-lang]').forEach(b => b.setAttribute('aria-selected', b.dataset.lang === db.lang));
  const q = resQuery.trim().toLowerCase();
  const list = db.replies.filter(r => !q || [r.title, r.es, r.ca].join(' ').toLowerCase().includes(q));
  $('#resList').innerHTML = list.length ? list.map(r => {
    const txt = r[db.lang] || '';
    return `<div class="card" data-reply="${r.id}">
      <div class="card-head"><b>${esc(r.title)}</b></div>
      ${txt ? `<p class="reply-text">${esc(txt)}</p>` : `<p class="help">No tiene texto en ${db.lang === 'ca' ? 'catalán' : 'castellano'}. Toca «Editar» para escribirlo.</p>`}
      <div class="card-actions">
        <button class="link quiet" type="button" data-edit-reply>Editar</button>
        <div class="r"><button class="btn small" type="button" data-copy${txt ? '' : ' disabled'}>Copiar</button></div>
      </div></div>`;
  }).join('') : `<div class="empty"><p><b>${q ? 'No hay respuestas con «' + esc(resQuery.trim()) + '».' : 'No tienes respuestas guardadas.'}</b></p><small>${q ? 'Prueba con otra palabra.' : 'Escribe la primera en «Nueva respuesta».'}</small></div>`;
}

/* ---------- Respuestas ---------- */
$('#resQ').oninput = e => { resQuery = e.target.value; renderReplies(); };
$('#resForm').onsubmit = e => {
  e.preventDefault();
  const title = $('#resTitle').value.trim(), es = $('#resEs').value.trim(), ca = $('#resCa').value.trim();
  if (!title){ toast('err', 'Ponle un nombre a la respuesta.'); $('#resTitle').focus(); return; }
  if (!es && !ca){ toast('err', 'Escribe el texto en castellano, en catalán o en los dos.'); $('#resEs').focus(); return; }
  db.replies.push({ id: uid(), title, es, ca });
  e.target.reset(); save(); toast('ok', 'Respuesta guardada: ' + title); doneCompose();
};
async function copyText(txt){
  try { await navigator.clipboard.writeText(txt); return true; }
  catch(e){
    const ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch(_){}
    ta.remove(); return ok;
  }
}
$('#resList').addEventListener('click', async e => {
  const c = e.target.closest('[data-reply]'); if (!c) return;
  const r = db.replies.find(x => x.id === c.dataset.reply); if (!r) return;
  if (e.target.closest('[data-copy]')){
    const txt = r[db.lang] || '';
    if (await copyText(txt)) toast('ok', 'Copiado: ' + r.title + (/\[[^\]]+\]/.test(txt) ? '. Cambia lo que va entre corchetes.' : ''));
    else toast('err', 'No se ha podido copiar. Mantén pulsado el texto para copiarlo a mano.');
  } else if (e.target.closest('[data-edit-reply]')){
    editingReply = r.id;
    $('#rTitle').value = r.title; $('#rEs').value = r.es || ''; $('#rCa').value = r.ca || '';
    openPanel('resEditForm');
  }
});
$('#resEditForm').onsubmit = e => {
  e.preventDefault();
  const r = db.replies.find(x => x.id === editingReply); if (!r) return;
  const title = $('#rTitle').value.trim(); if (!title){ $('#rTitle').focus(); return; }
  Object.assign(r, { title, es: $('#rEs').value.trim(), ca: $('#rCa').value.trim() });
  closePanel(); save(); toast('ok', 'Respuesta guardada: ' + title);
};
$('#rDel').onclick = () => {
  const i = db.replies.findIndex(x => x.id === editingReply); if (i < 0) return;
  const [r] = db.replies.splice(i, 1); closePanel(); save();
  toast('warn', 'Respuesta borrada: ' + r.title, () => { db.replies.splice(i, 0, r); save(); });
};

/* ---------- Difusión ---------- */
const splitTo = s => String(s || '').split(/[,;\n]+/).map(x => x.trim()).filter(Boolean);
function renderDif(){
  const sel = $('#difFromList');
  sel.innerHTML = '<option value="">Añadir los nombres de un listado…</option>' + db.lists.map(l => `<option value="${l.id}">${esc(l.name)} (${l.rows.length})</option>`).join('');
  sel.hidden = !db.lists.length;
  if (!$('#difDate').value) $('#difDate').value = today();
  const q = fold(difQuery);
  const list = db.broadcasts.filter(b => !q || fold([b.title, b.to, b.text].join(' ')).includes(q))
    .sort((a, b) => b.date.localeCompare(a.date) || b.created - a.created);
  if (!list.length){
    $('#difList').innerHTML = `<div class="empty"><p><b>${db.broadcasts.length ? 'No hay mensajes con «' + esc(difQuery.trim()) + '».' : 'Todavía no has apuntado ningún comunicado.'}</b></p><small>${db.broadcasts.length ? 'Prueba con otra palabra.' : 'Cuando mandes un mensaje a mucha gente, apúntalo aquí con el botón +.'}</small></div>`;
    return;
  }
  $('#difList').innerHTML = list.map(b => {
    const names = splitTo(b.to), many = names.length > 1;
    const w = dayWord(b.date);
    return `<div class="card${fr(b.id)}" data-dif="${b.id}">
      <div class="card-head"><b>${esc(b.title || 'Sin título')}</b><span class="when-txt">Enviado ${esc(w)}</span></div>
      <div class="from">${many ? `A ${names.length} destinatarios` : 'A ' + esc(b.to)}</div>
      ${many ? `<details class="to-box"><summary>Ver destinatarios</summary><p class="text">${esc(names.join(', '))}</p></details>` : ''}
      ${b.text ? `<p class="reply-text clamp" title="Toca para ver todo">${esc(b.text)}</p>` : ''}
      <div class="card-actions">
        <button class="link quiet" type="button" data-del>Borrar</button>
        <div class="r"><button class="btn sec small" type="button" data-reuse>Reutilizar</button><button class="btn small" type="button" data-copy${b.text ? '' : ' disabled'}>Copiar texto</button></div>
      </div></div>`;
  }).join('');
}
$('#difQ').oninput = e => { difQuery = e.target.value; renderDif(); };
$('#difFromList').onchange = e => {
  const l = db.lists.find(x => x.id === e.target.value); e.target.value = '';
  if (!l) return;
  const now = splitTo($('#difTo').value);
  const add = l.rows.map(r => r.name).filter(n => !now.some(x => fold(x) === fold(n)));
  $('#difTo').value = [...now, ...add].join(', ');
  toast('ok', `Añadidos ${plural(add.length, 'nombre', 'nombres')} de «${l.name}».`);
};
$('#difForm').onsubmit = e => {
  e.preventDefault();
  const title = $('#difTitle').value.trim(), to = $('#difTo').value.trim(), text = $('#difTxt').value.trim(), date = $('#difDate').value || today();
  if (!title){ toast('err', 'Ponle un título al mensaje.'); $('#difTitle').focus(); return; }
  if (!to){ toast('err', 'Escribe a quién se envió.'); $('#difTo').focus(); return; }
  if (!text){ toast('err', 'Pega o escribe el texto que enviaste.'); $('#difTxt').focus(); return; }
  splitTo(to).length > 1 && splitTo(to).forEach(n => { if (n.length < 40) person(n); });
  const bid = uid(); markFresh(bid);
  db.broadcasts.push({ id: bid, title, to, text, date, created: Date.now() });
  e.target.reset(); $('#difDate').value = today(); save();
  toast('ok', `Guardado: ${title}.`); doneCompose();
};
$('#difList').addEventListener('click', async e => {
  const c = e.target.closest('[data-dif]'); if (!c) return;
  const b = db.broadcasts.find(x => x.id === c.dataset.dif); if (!b) return;
  if (e.target.closest('.clamp')){ e.target.closest('.clamp').classList.toggle('clamp'); return; }
  if (e.target.closest('[data-copy]')){
    if (await copyText(b.text)) toast('ok', 'Copiado: ' + b.title + '.'); else toast('err', 'No se ha podido copiar. Mantén pulsado el texto para copiarlo a mano.');
  } else if (e.target.closest('[data-reuse]')){
    openComposer();
    $('#difTitle').value = b.title; $('#difTo').value = b.to; $('#difTxt').value = b.text; $('#difDate').value = today();
    toast('ok', 'Copiado en «Nuevo comunicado». Cambia lo que haga falta y guárdalo.');
  } else if (e.target.closest('[data-del]')){
    const i = db.broadcasts.indexOf(b); db.broadcasts.splice(i, 1); save();
    toast('warn', 'Comunicado borrado.', () => { db.broadcasts.splice(i, 0, b); save(); });
  }
});
