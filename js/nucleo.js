/* /23 · Base: utilidades, datos, fechas, modelo de tareas, nombres y estado de la vista */
const KEY = 'tareas-v1';
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,6);
const CHECK = '<svg viewBox="0 0 14 14" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 7.5l3 3 6-7"/></svg>';
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/* Listados antiguos (casillas + importe) → columnas. Las copias viejas se convierten al cargarlas. */
function migrateLists(d){
  (d.lists || []).forEach(l => {
    if (!Array.isArray(l.fields)){
      l.fields = (l.cols || []).map(c => ({ id: 'f' + uid(), name: c, type: 'check' }));
      const a = l.amount ? { id: 'f' + uid(), name: 'Importe', type: 'eur', sum: true } : null;
      if (a) l.fields.push(a);
      (l.rows || []).forEach(r => {
        r.v = r.v || {};
        l.fields.forEach(f => { if (f.type === 'check' && r.checks && r.checks[f.name]) r.v[f.id] = true; });
        if (a && r.amount) r.v[a.id] = r.amount;
        delete r.checks; delete r.amount;
      });
      delete l.cols; delete l.amount;
      if (!l.sort) l.sort = 'az';
    }
    l.rows = l.rows || [];
    l.rows.forEach(r => { if (!r.v) r.v = {}; });
  });
  return d;
}
/* ---------- Datos ---------- */
function defaults(){
  return {
    tasks: [],
    tags: ['Recepción', 'Stock', 'Profes'],
    routines: [
      { id: uid(), name: 'Apertura', items: ['Encender ordenador y luces', 'Mirar correo y contestador', 'Revisar recados pendientes', 'Mirar tareas de hoy'].map(text => ({ id: uid(), text })), done: {} },
      { id: uid(), name: 'Cierre', items: ['Apuntar recados sin entregar', 'Comprobar préstamos sin devolver', 'Apagar equipos', 'Cerrar ventanas y luces'].map(text => ({ id: uid(), text })), done: {} }
    ],
    messages: [],
    loans: [],
    replies: [
      { id: uid(), title: 'Horario de recepción',
        es: 'Hola, la recepción está abierta de lunes a viernes de [hora] a [hora] y los sábados de [hora] a [hora]. ¡Gracias!',
        ca: 'Hola, la recepció està oberta de dilluns a divendres de [hora] a [hora] i els dissabtes de [hora] a [hora]. Gràcies!' },
      { id: uid(), title: 'Te devolvemos la llamada',
        es: 'Hola, hemos visto tu llamada. Te llamamos en cuanto podamos, o si lo prefieres escríbenos por aquí qué necesitas.',
        ca: 'Hola, hem vist la teva trucada. Et truquem tan aviat com puguem, o si ho prefereixes escriu-nos per aquí què necessites.' },
      { id: uid(), title: 'Cómo inscribirse',
        es: 'Hola, para inscribirte puedes pasar por recepción de [hora] a [hora] o escribirnos a [correo]. Necesitamos tu nombre, un teléfono y [datos].',
        ca: 'Hola, per inscriure\'t pots passar per recepció de [hora] a [hora] o escriure\'ns a [correu]. Necessitem el teu nom, un telèfon i [dades].' }
    ],
    lang: 'es',
    broadcasts: [],
    tickets: [],
    ticketSeq: 0,
    people: [],
    lists: [],
    recibos: [],
    reciboNext: 1,
    reciboFdo: '',
    events: [],
    eventTypes: [
      { id: 'baja', name: 'Baja', kind: 'baja' },
      { id: 'cambio', name: 'Cambio de ficha', kind: 'cambio' },
      { id: 'alta', name: 'Alta', kind: 'alta' },
      { id: 'otro', name: 'Otro', kind: 'otro' }
    ]
  };
}
function load(){
  const base = defaults();
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && Array.isArray(d.tasks)){
      for (const k of Object.keys(base)) if (d[k] === undefined) d[k] = base[k];
      return migrateLists(d);
    }
  } catch(e){}
  return base;
}
const FIRST_RUN = (() => { try { return !localStorage.getItem(KEY) && !Object.keys(localStorage).some(k => /^(profes|caja|fest)\./.test(k)); } catch(e){ return false; } })();
let db = load();
function save(){
  try { localStorage.setItem(KEY, JSON.stringify(db)); }
  catch(e){ toast('err', 'No se ha podido guardar: el espacio de la app está lleno. Descarga una copia y borra lo terminado en Ajustes → Copia y datos. Libera espacio en el dispositivo y vuelve a intentarlo.'); }
  render();
}

/* ---------- Fechas ---------- */
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; };
const parse = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const today = () => iso(new Date());
const fmtDay = new Intl.DateTimeFormat('es-ES', { weekday:'short', day:'numeric', month:'short' });
const fmtLong = new Intl.DateTimeFormat('es-ES', { weekday:'long', day:'numeric', month:'long' });
const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
function dayWord(s){
  const t = today();
  if (s === t) return 'hoy';
  if (s === iso(addDays(new Date(), 1))) return 'mañana';
  if (s === iso(addDays(new Date(), -1))) return 'ayer';
  return fmtDay.format(parse(s));
}
function stamp(ts){
  const d = new Date(ts);
  return `${dayWord(iso(d))} a las ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function pickDate(input){
  try { input.showPicker(); } catch(e){ input.style.pointerEvents = 'auto'; input.focus(); input.click(); }
}

/* ---------- Tareas ---------- */
function bucket(t){
  if (!t.due) return 'sin';
  const now = new Date(), td = today(), tomorrow = iso(addDays(now,1)), week = iso(addDays(now,7));
  if (t.due < td) return 'late';
  if (t.due === td){
    if (t.time && t.time <= `${pad(now.getHours())}:${pad(now.getMinutes())}`) return 'late';
    return 'today';
  }
  if (t.due === tomorrow) return 'tomorrow';
  if (t.due <= week) return 'week';
  return 'later';
}
const GROUPS = { late:'Atrasadas', today:'Hoy', tomorrow:'Mañana', week:'Esta semana', later:'Más adelante', sin:'Sin fecha' };
const REPEAT = { dia:'cada día', laborable:'de lunes a viernes', semana:'cada semana', mes:'cada mes' };

function nextDue(t){
  const step = d => {
    if (t.repeat === 'dia') return addDays(d, 1);
    if (t.repeat === 'semana') return addDays(d, 7);
    if (t.repeat === 'laborable'){ let x = addDays(d, 1); while (x.getDay() === 0 || x.getDay() === 6) x = addDays(x, 1); return x; }
    if (t.repeat === 'mes'){
      const day = t.repDay || d.getDate();
      const y = d.getFullYear(), m = d.getMonth() + 1;
      const last = new Date(y, m + 1, 0).getDate();
      return new Date(y, m, Math.min(day, last));
    }
  };
  let n = step(parse(t.due || today()));
  while (iso(n) < today()) n = step(n);
  return iso(n);
}

function dueLabel(t){
  if (!t.due) return '';
  const b = bucket(t);
  let txt = dayWord(t.due);
  txt = txt.charAt(0).toUpperCase() + txt.slice(1);
  if (t.time) txt += ' a las ' + t.time;
  if (b === 'late' && t.due < today()){
    const days = daysBetween(t.due, today());
    txt += days === 1 ? ' · hace 1 día' : ` · hace ${days} días`;
  }
  return `<span class="${b === 'late' ? 'late' : ''}">${esc(txt)}</span>`;
}
function sortTasks(a, b){
  const ka = (a.due || '9999') + (a.time || '99'), kb = (b.due || '9999') + (b.time || '99');
  if (ka !== kb) return ka < kb ? -1 : 1;
  if (!!a.star !== !!b.star) return a.star ? -1 : 1;
  return a.created - b.created;
}
function rowHTML(t){
  const subs = t.subs || [], sd = subs.filter(x => x.done).length;
  const meta = [dueLabel(t), subs.length ? `<span>☑ ${sd} de ${subs.length}</span>` : '', t.repeat ? `<span>↻ ${REPEAT[t.repeat]}</span>` : '', t.tag ? `<span class="tag">${esc(t.tag)}</span>` : '', t.notes ? `<span class="notes" title="Tiene notas">${ic('text')}<span class="sr-only">Tiene notas</span></span>` : ''].join('');
  return `<div class="row${t.done ? ' done' : ''}${editing && editingId === t.id ? ' sel' : ''}${fr(t.id)}${popKey === t.id ? ' popped' : ''}" data-task="${t.id}">
    <button class="check" type="button" aria-label="${t.done ? 'Marcar como pendiente' : 'Marcar como hecha'}: ${esc(t.title)}"><i>${CHECK}</i></button>
    <button class="body" type="button"><span class="t">${esc(t.title)}</span><span class="meta">${meta}</span></button>
    ${t.star ? '<span class="star" aria-label="Importante">★</span>' : ''}
  </div>`;
}
function groupHTML(key, list, label){
  if (!list.length) return '';
  return `<div class="group ${key}"><h2>${label || GROUPS[key]} <span class="n num">${list.length}</span></h2><div class="list">${list.map(rowHTML).join('')}</div></div>`;
}
function grouped(list){
  const g = { late:[], today:[], tomorrow:[], week:[], later:[], sin:[] };
  list.slice().sort(sortTasks).forEach(t => g[bucket(t)].push(t));
  return g;
}

/* ---------- Estado de la vista ---------- */
let difQuery = '';
let fresh = null, freshT, popKey = null;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const fr = id => id && id === fresh ? ' fresh' : '';
function markFresh(id){ fresh = id; clearTimeout(freshT); freshT = setTimeout(() => { fresh = null; }, 1600); }
function buzz(ms = 12){ try { navigator.vibrate && navigator.vibrate(ms); } catch(e){} }
function animateOut(el, then){ if (!el || reduced.matches){ then(); return; } el.classList.add('leaving'); setTimeout(then, 300); }
let tab = 'hoy', filter = 'pend', query = '', recQuery = '', resQuery = '', editingId = null, editingReply = null, editingRoutine = null;
let addWhen = null, addStar = false, preWhen = { d: 0 }, subDraft = [];
let curList = null, editingList = false, listFilter = 'all', listQuery = '', editingRow = null;
let evType = 'baja', evFilter = 'all', evQuery = '', evPersonF = '';

const loansOut = () => db.loans.filter(l => !l.returned);
const loanLate = l => !l.returned && l.due && l.due < today();
const msgsOpen = () => db.messages.filter(m => !m.delivered);
const routineDone = r => r.items.filter(i => r.done[i.id] === today()).length;

/* ---------- Nombres ---------- */
const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim().replace(/\s+/g, ' ');
function person(name){
  name = String(name || '').trim().replace(/\s+/g, ' ');
  if (!name) return '';
  const hit = db.people.find(p => fold(p) === fold(name));
  if (hit) return hit;
  db.people.push(name);
  return name;
}
function renderPeople(){
  const sorted = db.people.slice().sort((a, b) => a.localeCompare(b, 'es'));
  $('#dlPeople').innerHTML = sorted.map(n => `<option value="${esc(n)}">`).join('');
  $('#peopleList').innerHTML = sorted.length ? sorted.map(n => `<span class="tag">${esc(n)}<button type="button" data-delperson="${esc(n)}" aria-label="Quitar ${esc(n)} de las sugerencias">×</button></span>`).join('') : '<span class="help">Todavía no hay nombres. Se guardan solos al escribirlos.</span>';
}
$('#peopleList').onclick = e => {
  const b = e.target.closest('[data-delperson]'); if (!b) return;
  const n = b.dataset.delperson, i = db.people.indexOf(n);
  db.people.splice(i, 1); save();
  toast('ok', `Quitado de las sugerencias: ${n}.`, () => { db.people.splice(i, 0, n); save(); });
};
