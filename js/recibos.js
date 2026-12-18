/* /23 · Recibos: el talonario de recibos en digital.
   El formulario imita la hoja del talonario (Nº, fecha, «Recibí de D.», «la cantidad de», «por», «SON … Euros», «Fdo.»).
   La numeración sigue sola desde el número que pongas; los recibos no se borran, se anulan, para que no salten números. */

/* ---------- Importe en letras (castellano) ---------- */
const RCB_U = ['cero','uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez','once','doce','trece','catorce','quince','dieciséis','diecisiete','dieciocho','diecinueve','veinte','veintiuno','veintidós','veintitrés','veinticuatro','veinticinco','veintiséis','veintisiete','veintiocho','veintinueve'];
const RCB_D = ['','','','treinta','cuarenta','cincuenta','sesenta','setenta','ochenta','noventa'];
const RCB_C = ['','ciento','doscientos','trescientos','cuatrocientos','quinientos','seiscientos','setecientos','ochocientos','novecientos'];
const rcbApoc = s => s.replace(/veintiuno$/, 'veintiún').replace(/uno$/, 'un');
function rcbW99(n){ if (n < 30) return RCB_U[n]; const t = Math.floor(n / 10), u = n % 10; return RCB_D[t] + (u ? ' y ' + RCB_U[u] : ''); }
function rcbW999(n){ if (n === 100) return 'cien'; const c = Math.floor(n / 100), r = n % 100; return [c ? RCB_C[c] : '', r ? rcbW99(r) : ''].filter(Boolean).join(' '); }
function rcbWords(n){
  if (n === 0) return 'cero';
  const m = Math.floor(n / 1000), r = n % 1000;
  const mil = m ? (m === 1 ? 'mil' : rcbApoc(rcbW999(m)) + ' mil') : '';
  return [mil, r ? rcbW999(r) : ''].filter(Boolean).join(' ');
}
function rcbLetras(cents){
  if (!(cents > 0)) return '';
  if (cents >= 100000000) return 'Importe demasiado alto';
  const e = Math.floor(cents / 100), c = cents % 100;
  const pe = e ? rcbApoc(rcbWords(e)) + (e === 1 ? ' euro' : ' euros') : '';
  const pc = c ? rcbApoc(rcbWords(c)) + (c === 1 ? ' céntimo' : ' céntimos') : '';
  const s = pe && pc ? `${pe} con ${pc}` : (pe || pc);
  return s.charAt(0).toUpperCase() + s.slice(1);
}
const rcbCents = v => { const s = String(v ?? '').trim().replace(/\s|€/g, ''); if (!s) return null;
  const n = Number(/,/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s); return isFinite(n) && n >= 0 ? Math.round(n * 100) : NaN; };
const rcbEur = c => (c / 100).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const RCB_MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const rcbFecha = k => { const d = parse(k); return `${d.getDate()} de ${RCB_MESES[d.getMonth()]} de ${d.getFullYear()}`; };
const rcbNextNum = () => Math.max(Number(db.reciboNext) || 1, ...db.recibos.map(r => r.num + 1));

/* ---------- Estado ---------- */
let rcbEdit = null;          // id del recibo que se está editando
let rcbOpen = null;          // fila desplegada en la lista
let rcbQ = '', rcbPer = 'todo', rcbCon = '';
let rcbBuilt = false;

function rcbFormHTML(){
  const y = new Date().getFullYear();
  return `<div class="rcb-wrap"><form class="rcb" id="rcbForm" autocomplete="off" novalidate>
    <div class="rcb-in">
      <div class="rcb-top"><span class="rcb-title" aria-hidden="true">RECIBO</span>
        <label class="rcb-no"><span>Nº</span><input class="rcb-f" id="rcbNum" type="number" inputmode="numeric" min="1" step="1" aria-label="Número de recibo"></label></div>
      <div class="rcb-date" role="group" aria-label="Fecha">
        <input class="rcb-f rcb-dd" id="rcbD" type="number" inputmode="numeric" min="1" max="31" aria-label="Día"><span>de</span>
        <select class="rcb-f rcb-mm" id="rcbM" aria-label="Mes">${RCB_MESES.map((m, i) => `<option value="${i}">${m}</option>`).join('')}</select><span>de</span>
        <input class="rcb-f rcb-yy" id="rcbY" type="number" inputmode="numeric" min="2000" max="${y + 1}" aria-label="Año">
      </div>
      <div class="rcb-line"><label for="rcbDe">Recibí de D.</label><input class="rcb-f" id="rcbDe" list="dlPeople" maxlength="120" placeholder="Nombre de quien paga"></div>
      <div class="rcb-line"><span class="rcb-lb" id="rcbCantL">la cantidad de</span><span class="rcb-words" id="rcbWords" aria-labelledby="rcbCantL" aria-live="polite"></span></div>
      <div class="rcb-line"><label for="rcbPor">por</label><input class="rcb-f" id="rcbPor" list="dlRcbPor" maxlength="160" placeholder="Concepto: cuota de enero, matrícula…"></div>
      <div class="rcb-bottom">
        <div class="rcb-son"><label for="rcbImp">SON</label><span class="rcb-box"><input class="rcb-f" id="rcbImp" inputmode="decimal" placeholder="0,00" aria-describedby="rcbWords"></span><span>Euros</span></div>
        <div class="rcb-fdo"><label for="rcbFdo">Fdo.:</label><input class="rcb-f" id="rcbFdo" maxlength="80" placeholder="Quien firma"></div>
      </div>
    </div>
  </form></div>
  <div class="rcb-actions"><button class="btn" type="submit" form="rcbForm" id="rcbSave">Guardar recibo</button><button class="link quiet" type="button" id="rcbClear">Limpiar</button></div>
  <p class="help rcb-msg" id="rcbMsg" role="status"></p>
  <datalist id="dlRcbPor"></datalist>`;
}

function rcbSetForm(r){
  const k = r ? r.fecha : today(), d = parse(k);
  $('#rcbNum').value = r ? r.num : rcbNextNum();
  $('#rcbD').value = d.getDate(); $('#rcbM').value = d.getMonth(); $('#rcbY').value = d.getFullYear();
  $('#rcbDe').value = r ? r.de : '';
  $('#rcbPor').value = r ? r.por : '';
  $('#rcbImp').value = r ? (r.cents / 100).toFixed(2).replace('.', ',') : '';
  $('#rcbFdo').value = r ? (r.fdo || '') : (db.reciboFdo || '');
  $('#rcbSave').textContent = r ? `Guardar cambios del Nº ${r.num}` : 'Guardar recibo';
  $('#rcbClear').textContent = r ? 'Cancelar edición' : 'Limpiar';
  $('#rcbForm').classList.toggle('editing', !!r);
  $('#rcbMsg').textContent = r ? `Estás editando el recibo Nº ${r.num}.` : '';
  rcbWordsUpd();
}
function rcbWordsUpd(){
  const c = rcbCents($('#rcbImp').value);
  $('#rcbWords').textContent = c == null ? '' : isNaN(c) ? 'Escribe el importe en números, por ejemplo 45,50' : rcbLetras(c);
  $('#rcbWords').classList.toggle('bad', c != null && isNaN(c));
}
function rcbDateKey(){
  const d = Number($('#rcbD').value), m = Number($('#rcbM').value), y = Number($('#rcbY').value);
  const dt = new Date(y, m, d);
  return d && y > 1999 && dt.getMonth() === m && dt.getDate() === d ? iso(dt) : null;
}

function rcbBuild(){
  $('#rcbFormHost').innerHTML = rcbFormHTML();
  rcbSetForm(null);
  $('#rcbImp').addEventListener('input', rcbWordsUpd);
  $('#rcbImp').addEventListener('blur', () => { const c = rcbCents($('#rcbImp').value); if (c != null && !isNaN(c)) $('#rcbImp').value = (c / 100).toFixed(2).replace('.', ','); });
  $('#rcbClear').onclick = () => { rcbEdit = null; rcbSetForm(null); $('#rcbDe').focus(); };
  $('#rcbForm').onsubmit = e => { e.preventDefault(); rcbSave(); };
  rcbBuilt = true;
}

function rcbSave(){
  const msg = t => { $('#rcbMsg').textContent = t; $('#rcbMsg').classList.add('err'); };
  $('#rcbMsg').classList.remove('err');
  const num = Number($('#rcbNum').value), fecha = rcbDateKey(), de = $('#rcbDe').value.trim(), por = $('#rcbPor').value.trim();
  const cents = rcbCents($('#rcbImp').value), fdo = $('#rcbFdo').value.trim();
  if (!(num >= 1 && Number.isInteger(num))) { msg('Pon el número del recibo (1 o más).'); $('#rcbNum').focus(); return; }
  if (db.recibos.some(r => r.num === num && r.id !== rcbEdit)) { msg(`Ya hay un recibo Nº ${num}. Cambia el número o edita el que ya está.`); $('#rcbNum').focus(); return; }
  if (!fecha) { msg('La fecha no existe. Revisa el día, el mes y el año.'); $('#rcbD').focus(); return; }
  if (!de) { msg('Escribe de quién recibes el dinero.'); $('#rcbDe').focus(); return; }
  if (!(cents > 0)) { msg('Escribe el importe en números, por ejemplo 45,50.'); $('#rcbImp').focus(); return; }
  if (fdo) db.reciboFdo = fdo;
  person(de);
  if (rcbEdit){
    const r = db.recibos.find(x => x.id === rcbEdit);
    Object.assign(r, { num, fecha, de, por, cents, fdo });
    rcbEdit = null; rcbOpen = r.id; save(); rcbSetForm(null);
    toast('ok', `Guardados los cambios del recibo Nº ${num}.`);
    return;
  }
  const prevNext = db.reciboNext;
  const r = { id: uid(), num, fecha, de, por, cents, fdo, anulado: false, ts: Date.now() };
  db.recibos.push(r);
  db.reciboNext = Math.max(rcbNextNum(), num + 1);
  rcbOpen = r.id; save(); rcbSetForm(null);
  toast('ok', `Recibo Nº ${num} guardado: ${rcbEur(cents)} de ${de}.`, () => { db.recibos = db.recibos.filter(x => x.id !== r.id); db.reciboNext = prevNext; save(); rcbSetForm(null); });
  $('#rcbDe').focus();
}

/* ---------- Lista ---------- */
function rcbFiltered(){
  const now = new Date(), ym = d => d.getFullYear() * 12 + d.getMonth();
  const q = fold(rcbQ.trim());
  return db.recibos.filter(r => {
    const d = parse(r.fecha);
    if (rcbPer === 'mes' && ym(d) !== ym(now)) return false;
    if (rcbPer === 'mesant' && ym(d) !== ym(now) - 1) return false;
    if (rcbPer === 'anio' && d.getFullYear() !== now.getFullYear()) return false;
    if (rcbCon && fold(r.por) !== rcbCon) return false;
    if (q && !fold([r.num, 'n' + r.num, r.de, r.por, r.fdo, rcbEur(r.cents)].join(' ')).includes(q)) return false;
    return true;
  }).sort((a, b) => b.num - a.num);
}
function rcbGaps(){
  const ns = db.recibos.map(r => r.num).sort((a, b) => a - b);
  if (ns.length < 2) return [];
  const have = new Set(ns), out = [];
  for (let n = ns[0]; n <= ns[ns.length - 1] && out.length < 9; n++) if (!have.has(n)) out.push(n);
  return out;
}
function renderRecibos(){
  if (!rcbBuilt) rcbBuild();
  /* Si el número del formulario ya está usado (p. ej. tras guardar en otro sitio), pasa al siguiente libre */
  if (!rcbEdit && document.activeElement !== $('#rcbNum') && db.recibos.some(r => r.num === Number($('#rcbNum').value))) $('#rcbNum').value = rcbNextNum();
  const cons = {}; db.recibos.forEach(r => { const k = fold(r.por); if (r.por && !cons[k]) cons[k] = r.por; });
  $('#dlRcbPor').innerHTML = Object.values(cons).sort((a, b) => a.localeCompare(b, 'es')).map(c => `<option value="${esc(c)}">`).join('');
  const L = rcbFiltered(), ok = L.filter(r => !r.anulado), tot = ok.reduce((s, r) => s + r.cents, 0), gaps = rcbGaps();
  const per = [['todo', 'Todos'], ['mes', 'Este mes'], ['mesant', 'Mes pasado'], ['anio', 'Este año']];
  const conOpts = Object.entries(cons).sort((a, b) => a[1].localeCompare(b[1], 'es'));
  $('#rcbList').innerHTML = !db.recibos.length
    ? `<div class="empty"><p>Todavía no hay recibos. Rellena el de arriba como si fuera el talonario: el número sigue solo.</p></div>`
    : `<div class="rcb-tools">
        <input type="search" id="rcbQ" placeholder="Buscar por nombre, concepto o Nº" value="${esc(rcbQ)}" aria-label="Buscar recibos">
        <div class="pills" role="group" aria-label="Periodo">${per.map(([k, t]) => `<button type="button" class="pill" data-rper="${k}" aria-pressed="${rcbPer === k}">${t}</button>`).join('')}</div>
        ${conOpts.length > 1 ? `<select id="rcbCon" aria-label="Concepto"><option value="">Todos los conceptos</option>${conOpts.map(([k, t]) => `<option value="${esc(k)}"${rcbCon === k ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>` : ''}
      </div>
      <div class="rcb-sum"><span><b>${ok.length}</b> ${ok.length === 1 ? 'recibo' : 'recibos'}${L.length > ok.length ? ` (y ${L.length - ok.length} anulado${L.length - ok.length > 1 ? 's' : ''})` : ''}</span><span class="rcb-tot">${rcbEur(tot)}</span>
        <button class="btn sec small" type="button" id="rcbXlsx"${L.length ? '' : ' disabled'}>Excel</button></div>
      ${gaps.length ? `<p class="help rcb-gaps">${gaps.length === 1 ? 'Falta el' : 'Faltan los'} Nº ${gaps.join(', ')}${gaps.length === 9 ? '…' : ''}. Si son recibos de papel que aún no has pasado, este aviso se va cuando estén todos.</p>` : ''}
      ${L.length ? `<div class="list rcb-list">${L.map(r => {
        const open = rcbOpen === r.id;
        return `<div class="rcb-row${r.anulado ? ' void' : ''}${open ? ' open' : ''}" data-rcb="${r.id}">
          <button type="button" class="rcb-main" aria-expanded="${open}">
            <span class="rcb-n">Nº ${r.num}<small>${esc(fmtShort(r.fecha))}</small></span>
            <span class="rcb-who"><b>${esc(r.de)}</b><small>${esc(r.por || 'Sin concepto')}${r.anulado ? ' · Anulado' : ''}</small></span>
            <span class="rcb-amt">${rcbEur(r.cents)}</span>
          </button>
          ${open ? `<div class="rcb-acts">
            <button class="btn sec small" type="button" data-rpdf="${r.id}">PDF</button>
            ${r.anulado ? '' : `<button class="btn sec small" type="button" data-redit="${r.id}">Editar</button>`}
            <button class="link quiet" type="button" data-rvoid="${r.id}">${r.anulado ? 'Quitar la anulación' : 'Anular'}</button>
            ${r.fdo ? `<span class="help">Firmado: ${esc(r.fdo)}</span>` : ''}
          </div>` : ''}
        </div>`; }).join('')}</div>` : `<div class="empty"><p>No hay recibos con estos filtros.</p></div>`}`;
}
const fmtShort = k => { const d = parse(k); return `${d.getDate()} ${RCB_MESES[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`; };

$('#rcbList').addEventListener('click', e => {
  const per = e.target.closest('[data-rper]'); if (per){ rcbPer = per.dataset.rper; renderRecibos(); return; }
  if (e.target.closest('#rcbXlsx')){ rcbXlsx(); return; }
  const pdf = e.target.closest('[data-rpdf]'); if (pdf){ rcbPdf(db.recibos.find(r => r.id === pdf.dataset.rpdf)); return; }
  const ed = e.target.closest('[data-redit]'); if (ed){
    const r = db.recibos.find(x => x.id === ed.dataset.redit); rcbEdit = r.id; rcbSetForm(r);
    $('#rcbFormHost').scrollIntoView({ block: 'start', behavior: reduced.matches ? 'auto' : 'smooth' }); $('#rcbDe').focus({ preventScroll: true }); return; }
  const vd = e.target.closest('[data-rvoid]'); if (vd){
    const r = db.recibos.find(x => x.id === vd.dataset.rvoid);
    if (!r.anulado && !confirm(`¿Anular el recibo Nº ${r.num}? Se queda en la lista tachado y su número no se vuelve a usar.`)) return;
    r.anulado = !r.anulado; save(); toast('ok', r.anulado ? `Recibo Nº ${r.num} anulado.` : `El recibo Nº ${r.num} vuelve a contar.`); return; }
  const row = e.target.closest('.rcb-main'); if (row){ const id = row.parentElement.dataset.rcb; rcbOpen = rcbOpen === id ? null : id; renderRecibos(); }
});
$('#rcbList').addEventListener('input', e => { if (e.target.id === 'rcbQ'){ rcbQ = e.target.value; const pos = e.target.selectionStart; renderRecibos(); const i = $('#rcbQ'); i.focus(); i.setSelectionRange(pos, pos); } });
$('#rcbList').addEventListener('change', e => { if (e.target.id === 'rcbCon'){ rcbCon = e.target.value; renderRecibos(); } });

/* ---------- Excel ---------- */
async function rcbXlsx(){
  try { await loadXlsx(); } catch(e){ toast('err', 'No se ha podido preparar el Excel. Abre la app con conexión una vez y vuelve a probar.'); return; }
  const L = rcbFiltered().slice().sort((a, b) => a.num - b.num), X = window.XLSX;
  const aoa = [['Nº', 'Fecha', 'Recibí de', 'Importe (€)', 'Concepto', 'Firmado', 'Anulado'],
    ...L.map(r => [r.num, parse(r.fecha), r.de, r.cents / 100, r.por, r.fdo || '', r.anulado ? 'Sí' : ''])];
  const ws = X.utils.aoa_to_sheet(aoa, { cellDates: true }), last = L.length + 1;
  for (let k = 2; k <= last; k++){ ws['B' + k].z = 'dd/mm/yyyy'; ws['D' + k].z = '#,##0.00 "€"'; }
  ws['C' + (last + 1)] = { t: 's', v: 'Total (sin anulados)' };
  ws['D' + (last + 1)] = { t: 'n', f: `SUMIF(G2:G${last},"<>Sí",D2:D${last})`, v: L.filter(r => !r.anulado).reduce((s, r) => s + r.cents, 0) / 100, z: '#,##0.00 "€"' };
  ws['!ref'] = X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: last, c: 6 } });
  ws['!cols'] = [6, 11, 26, 12, 30, 18, 9].map(w => ({ wch: w }));
  const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, 'Recibos');
  const file = `recibos-${today()}.xlsx`; X.writeFile(wb, file);
  toast('ok', `Excel descargado: ${file}.`);
}

/* ---------- PDF con la pinta del talonario ---------- */
let pdfReady = null;
function loadPdf(){
  if (window.jspdf) return Promise.resolve();
  return pdfReady = pdfReady || new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'vendor/jspdf.umd.min.js'; s.onload = res; s.onerror = () => { pdfReady = null; rej(); }; document.head.appendChild(s); });
}
async function rcbPdf(r){
  try { await loadPdf(); } catch(e){ toast('err', 'No se ha podido preparar el PDF. Abre la app con conexión una vez y vuelve a probar.'); return; }
  const doc = new window.jspdf.jsPDF({ unit: 'mm', format: [210, 99], orientation: 'landscape' });
  const BLUE = [43, 61, 147], ORANGE = [232, 119, 46], INK = [29, 22, 20], W = 210;
  doc.setDrawColor(...BLUE); doc.setLineWidth(0.6); doc.rect(8, 8, W - 16, 83);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.setTextColor(...ORANGE);
  doc.text('RECIBO', 112, 21, { charSpace: 3 });
  doc.setLineWidth(0.5); doc.rect(160, 13, 38, 10);
  doc.setFontSize(11); doc.setTextColor(...BLUE); doc.text('Nº', 162.5, 20);
  doc.setTextColor(...INK); doc.setFontSize(13); doc.text(String(r.num), 196, 20.2, { align: 'right' });
  const line = (x1, x2, y) => { doc.setDrawColor(...BLUE); doc.setLineWidth(0.25); doc.line(x1, y, x2, y); };
  doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(...INK);
  doc.text(rcbFecha(r.fecha), 196, 31, { align: 'right' }); line(120, 198, 32.5);
  const field = (label, value, y, x0) => {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(...BLUE); doc.text(label, 14, y);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(11.5); doc.setTextColor(...INK);
    const txt = doc.splitTextToSize(value || '', 196 - x0); doc.text(txt[0] || '', x0, y - 0.3); line(x0 - 1, 198, y + 1.5);
  };
  field('Recibí de D.', r.de, 44, 44);
  field('la cantidad de', rcbLetras(r.cents), 55, 46);
  field('por', r.por, 66, 24);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(...BLUE); doc.text('SON', 14, 82);
  doc.setFillColor(238, 240, 248); doc.rect(27, 74.5, 46, 10, 'F');
  doc.setDrawColor(200, 205, 228); doc.setLineWidth(0.15); for (let x = 28; x < 73; x += 1.6) doc.line(x, 74.5, x, 84.5);
  doc.setFillColor(255, 255, 255); doc.rect(33, 76.3, 34, 6.4, 'F');
  doc.setTextColor(...INK); doc.setFontSize(13); doc.text((r.cents / 100).toLocaleString('es-ES', { minimumFractionDigits: 2 }), 50, 81.2, { align: 'center' });
  doc.setTextColor(...BLUE); doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.text('Euros', 76, 82);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.text('Fdo.:', 120, 84);
  doc.setTextColor(...INK); doc.text(r.fdo || '', 132, 83.6); line(131, 198, 85);
  if (r.anulado){ doc.setTextColor(200, 40, 40); doc.setFont('helvetica', 'bold'); doc.setFontSize(40); doc.text('ANULADO', 105, 62, { align: 'center', angle: 12 }); }
  const name = `recibo-${r.num}.pdf`, blob = doc.output('blob');
  try {
    const f = new File([blob], name, { type: 'application/pdf' });
    if (coarseMQ.matches && navigator.canShare && navigator.canShare({ files: [f] })){ await navigator.share({ files: [f], title: `Recibo Nº ${r.num}` }); return; }
  } catch(e){ if (e && e.name === 'AbortError') return; }
  doc.save(name);
  toast('ok', `PDF descargado: ${name}.`);
}
