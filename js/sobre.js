/* /23 · Sobre /23 y pantalla de novedades */
/* ---------- Sobre este software ---------- */
const APP_VERSION = '2.11.1', APP_DATE = '2026-12-23';
/* Cada versión: nuevo (lo que no había), mejor (lo que ya había y ahora va mejor), arreglado (fallos corregidos) */
const CHANGELOG = [
  { v: '2.11.1', d: 'diciembre de 2026',
    nuevo: ['Horas: el turno de recepción se pone con un horario por días, sin escribir códigos. Está en Ajustes → Personal de recepción y también en el Perfil de cada persona.',
      '«Proponer con los fichajes» rellena el turno con lo que esa persona suele fichar en Bixpe, sin contar sus clases. Tú lo revisas y lo guardas.',
      'Si alguien está en Bixpe pero no en la app, lo añades desde ahí y queda emparejado.'],
    mejor: ['Puedes preparar un cambio de horario para una fecha, o dejarlo sin horas cuando alguien deja recepción, sin tocar los meses anteriores.',
      'En el móvil, la barra de abajo ya no tapa las ventanas de Horas.'],
    arreglado: ['El Perfil de quien había fichado en domingo no se abría.'] },
  { v: '2.11.0', d: 'diciembre de 2026',
    nuevo: ['Horas: entradas y salidas de cada persona. En su Perfil tienes un diagrama del mes con una fila por día: detrás, lo que le tocaba (clases y recepción, en dos colores); encima, lo que fichó. Toca un día para ver el detalle y abrirlo.',
      'Fichajes acepta también el «Informe de jornadas» de Bixpe, que trae la hora de cada entrada, pausa y salida. El «Resumen laboral» sigue valiendo, pero solo con totales.',
      'Arriba del diagrama, el resumen del mes: fichado, lo que tocaba, diferencia, días que llegó tarde y días sin fichar. Tú decides a partir de cuántos minutos es llegar tarde (en Fichajes; de entrada, 5).'],
    mejor: ['El personal de recepción también tiene Perfil, y en Fichajes puedes tocar un nombre para abrirlo.'],
    arreglado: ['Recepción: a quien también da clase ya no se le cuentan sus clases como horas de recepción de más.'] },
  { v: '2.10.0', d: 'diciembre de 2026',
    nuevo: ['Recibos, en Gestión: el talonario en digital. Rellenas la hoja igual que la de papel (Nº, fecha, «Recibí de D.», «por», «SON … Euros» y «Fdo.») y la cantidad se escribe sola en letras. Lo que escribes sale con letra a mano, la de las Notas de antes del iPhone.',
      'Los recibos se numeran solos: pon el número del primero que pases del talonario y los siguientes siguen. Si falta alguno entre medias, te avisa.',
      'Busca por nombre, concepto o número, filtra por mes o por concepto y descarga el Excel con el total.',
      'Cada recibo se puede sacar en PDF con la misma pinta del talonario, para mandarlo por WhatsApp o imprimirlo.',
      'Los recibos no se borran: se anulan, se quedan tachados y su número no se vuelve a usar.'] },
  { v: '2.9.0', d: 'diciembre de 2026',
    nuevo: ['Horas: personal de recepción. En Ajustes → Personal de recepción apuntas a quien ficha pero no da clase, con su turno de cada día (y desde cuándo cambia). Sus horas salen en el resumen del mes, en el Excel de la gestoría (hojas «Recepción») y se comparan con el fichaje de Bixpe.',
      'Listados: botón «Copiar» para pegar el listado en WhatsApp, con ✅ para quien lo tiene todo, ⬜ para quien no y el recuento al final.'],
    mejor: ['Listados tiene su propio botón en la barra de abajo y en el menú del ordenador; ya no está dentro de Comunicación.',
      'Horas: en los avisos de fichaje, la columna de lo esperado se llama «Previsto», porque ya no son solo clases.'] },
  { v: '2.8.1', d: 'diciembre de 2026',
    mejor: ['La app pesa menos: ya no guarda la letra antigua, que no se usaba desde el diseño nuevo.',
      'Caja, Horas y Festival en modo oscuro usan los mismos colores que el resto de /23 en todos sus rincones.'] },
  { v: '2.8.0', d: 'diciembre de 2026',
    nuevo: ['Diseño nuevo, más amable: papel cálido, tarjetas que parecen de cartulina y se hunden un poco al tocarlas, esquinas redondeadas y una letra nueva, Figtree. El modo oscuro tiene su versión, y Caja, Horas y Festival van a juego.',
      'Si cierras una ficha con cambios sin guardar, /23 te pregunta: Guardar, Descartar o Seguir editando.',
      'Deshacer dura más: el aviso se queda 15 segundos y, en el Mac, ⌘Z deshace lo último durante 10 minutos.',
      'En el Mac, las listas de tareas se usan con teclado: j y k para bajar y subir, x para marcarla hecha, e o Intro para editarla.'],
    mejor: ['Tickets ahora se llama Casos, y Difusión, Comunicados. Tus datos y copias siguen igual.',
      'Casos: las pestañas Abiertos, Esperando y Resueltos ya no se pisan; cada caso está en una sola.',
      'En el móvil, el botón «Más» lleva el nombre de la sección en la que estás, y lo que abres desde ahí ya no repite pestañas encima.',
      'Hoy ya no repite cuántas atrasadas y para hoy tienes; los boletos de arriba te llevan a su grupo.',
      'La ficha de editar tarea es más corta: notas y pasos vacíos se quedan en un botón hasta que los necesitas.',
      'Más fácil de tocar con el dedo: filtros, chips, casillas y enlaces responden en una zona más grande. El + se aparta mientras bajas por una lista.',
      'Al abrir una tarea en el iPhone ya no salta el teclado hasta que tocas un campo.',
      'Se lee mejor: el naranja de Horas y Festival, los números de las pestañas, las casillas vacías y la sección activa en modo oscuro.',
      'Animaciones más cortas, con un rebote más suave.',
      'Caja, Horas y Festival se parecen más al resto de /23, y la vista de un día de Horas se llama «Día».',
      'La letra va guardada dentro de la app: se ve igual sin conexión.',
      'Las tareas con notas llevan un icono pequeño en vez de «☰ Notas».'],
    arreglado: ['La barra de resultado de Caja ya no tapa «Añadir egreso» en el móvil.'] },
  { v: '2.7.1', d: 'diciembre de 2026',
    nuevo: ['Espacio, en Ajustes → Copia y datos, al estilo del iPhone: una barra con lo que ocupa cada parte, lo que queda libre y recomendaciones para liberar espacio con un toque. Las recomendaciones se pliegan y se despliegan tocando su título.',
      '«Hoy» te avisa si el espacio pasa del 70 %, para que descargues una copia y borres lo terminado antes de que se llene.'],
    arreglado: ['Si alguna vez no se puede guardar por falta de espacio, el aviso te dice dónde liberarlo.',
      'Cambiar de pantalla muy deprisa ya no deja ningún error escondido.'] },
  { v: '2.7.0', d: 'diciembre de 2026',
    nuevo: ['Modo oscuro: en Ajustes → Apariencia eliges Automático (sigue al iPhone o al Mac), Claro u Oscuro. Caja, Horas y Festival cambian a la vez.',
      'Color de acento: ocho colores para elegir, o el que tú quieras.',
      'Hay un tema escondido. Pista: está en «Sobre /23» y hay que insistir.'],
    mejor: ['Guardar va unas cuatro veces más rápido: solo se repinta la sección que tienes delante, y las demás cuando entras en ellas.'] },
  { v: '2.6.2', d: 'diciembre de 2026',
    mejor: ['Por dentro, la app está ordenada en archivos más pequeños, uno por sección. No cambia nada de lo que ves ni de tus datos, pero las próximas versiones serán más seguras de hacer.'] },
  { v: '2.6.1', d: 'diciembre de 2026',
    arreglado: ['Listados: al marcar una casilla, elegir una opción u ordenar, la tabla ya no vuelve arriba del todo; se queda donde estabas.'],
    nuevo: ['Menús de opciones propios, con animación, en vez de los del sistema: en las celdas de opciones, en «Editar listado» y en Festival.',
      'Sugerencias de nombres propias mientras escribes, con lo que coincide resaltado, en toda la app y en Festival y Horas.'],
    mejor: ['Más pestañas: Tareas (pendientes y hechas), Recados, Préstamos, Tickets, Rutinas, Respuestas, Ajustes y Sobre cambian de vista con pestañas, y una raya se desliza hasta la que eliges. Las pastillas quedan para filtrar.',
      'Caja, Horas y Festival: sus apartados también son pestañas, debajo de las pastillas de Gestión.',
      'Listados y Actuaciones: al arrastrar una fila, las demás se apartan con animación y la fila va pegada al dedo o al ratón. Si llegas al borde de la tabla, se desplaza sola.',
      'Listados: marcar y desmarcar casillas es más rápido.'] },
  { v: '2.6.0', d: 'diciembre de 2026',
    nuevo: ['Listados en forma de tabla: cada persona es una fila y cada dato una columna, y escribes directamente en la celda.',
      'Columnas de cuatro tipos: casilla, texto, número e importe. Los números y los importes se pueden sumar, y el total sale abajo.',
      'Botón Excel para descargar el listado, con los totales ya calculados.',
      'Cambia el orden: toca el nombre de una columna para ordenar por ella, o usa «Ordenar a mano» y arrastra las filas.',
      'Listados: columnas de opciones (por ejemplo S, M, L), con el recuento de cada una arriba, y columnas de fecha.',
      'Listados: «Pegar varios nombres de golpe», copiados de Excel o de un mensaje, y duplicar un listado con sus columnas, con o sin las mismas personas.',
      'Buscador general: la lupa de arriba busca en toda la app a la vez, también en el festival y en el horario. En el ordenador, ⌘K o /.',
      'Aviso en «Hoy» cuando hace más de una semana que no descargas una copia de seguridad, y en Ajustes la fecha de la última.',
      'Festival → Actuaciones: el orden de salida de cada turno, con la clase, la profe y su audio. Cambias el orden arrastrando.',
      'Festival → Actuaciones: «Descargar ZIP» baja todos los audios renombrados y en orden, con una carpeta por turno: «01. Hip Hop - Nora.mp3».'],
    mejor: ['Los listados se cambian con pestañas arriba, con el número de personas de cada uno.',
      'En «Editar listado» puedes mover las columnas y cambiar la posición del listado entre los demás.',
      'Tus listados de antes se pasan solos al formato nuevo, sin perder nada; el importe por persona es ahora una columna de importe.'] },
  { v: '2.5', d: 'diciembre de 2026',
    nuevo: ['Festival: precio de las entradas de cada turno y cambio inicial de la caja, en Festival → Ajustes → Precios y caja.',
      'Festival: antes de guardar un registro sale una pantalla para comprobarlo, con lo que hay que cobrar, la forma de pago y el cambio que tienes que devolver.',
      'Festival: pestaña Caja con el dinero que tiene que haber en la caja, lo cobrado por forma de pago y por turno, y cada cobro con su importe.'],
    mejor: ['Festival: el listado y el CSV llevan el importe y la forma de pago de cada registro.',
      'Festival: si cambias las entradas de un registro, te dice cuánto cobrar de más o devolver.'] },
  { v: '2.4', d: 'diciembre de 2026',
    nuevo: ['Al abrir una versión nueva sale esta pantalla con lo que ha cambiado.'],
    mejor: ['En «Sobre /23», las novedades de cada versión van separadas en nuevo, mejor y arreglado.'] },
  { v: '2.3', d: 'diciembre de 2026',
    nuevo: ['Las clases con el mismo nombre y profes distintas pueden ir cada una a su sala. Se elige en Horas → Ajustes → Salas.'],
    mejor: ['En «Hoy» y en Horas → Ahora, cada sala dice qué clase hay y quién la da, y cuál viene después.'],
    arreglado: ['Dos clases con el mismo nombre ya no acaban siempre en la misma sala.'] },
  { v: '2.2', d: 'diciembre de 2026',
    nuevo: ['Mapa de fichajes en Horas: cada profe y cada día de un vistazo, con el detalle al tocar.'] },
  { v: '2.1', d: 'diciembre de 2026',
    mejor: ['Caja pensada para el dedo: botones − / + para contar billetes y monedas.', 'Los pasos del cierre arriba y el resultado siempre a la vista.'],
    arreglado: ['En el móvil, Caja ya no se desplaza hacia los lados.'] },
  { v: '2.0', d: 'diciembre de 2026',
    nuevo: ['Caja, Horas y Festival dentro de la app.', '«Hoy» con las clases del día.', 'Una sola copia de seguridad para todo, que también abre las copias antiguas.', 'El apartado «Sobre /23».'],
    mejor: ['Todo ordenado en seis áreas, con un mismo estilo.'] },
  { v: '1.5', d: 'diciembre de 2026',
    nuevo: ['Tickets y Difusión.', 'El logo /23.'],
    mejor: ['Efecto cristal y movimiento.', 'Desliza una tarea a la derecha para completarla.'] },
  { v: '1.0', d: 'diciembre de 2026',
    nuevo: ['Tareas con fechas, rutinas, recados, préstamos, listados, eventos y respuestas rápidas.'] }
];
const CHG_KINDS = [['nuevo', 'Nuevo'], ['mejor', 'Mejor'], ['arreglado', 'Arreglado']];
const verNum = v => String(v || '0').split('.').reduce((n, x, i) => n + Number(x || 0) / Math.pow(1000, i), 0);
function chgBody(c){
  return CHG_KINDS.filter(([k]) => c[k] && c[k].length).map(([k, label]) =>
    `<div class="chg-k k-${k}"><span class="chg-tag">${label}</span><ul>${c[k].map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>`).join('');
}
/* Pantalla de novedades: sale sola la primera vez que se abre cada versión */
const SEEN_KEY = '23.visto';
function showNews(all){
  const seen = localStorage.getItem(SEEN_KEY);
  const list = all ? CHANGELOG.slice(0, 1) : CHANGELOG.filter(c => verNum(c.v) > verNum(seen)).slice(0, 4);
  if (!list.length) return;
  const [cur, ...older] = list;
  $('#newsBody').innerHTML = `
    <div class="news-hero"><img src="logo.svg" alt=""><div><span>Novedades</span><b>Versión ${cur.v}</b></div></div>
    ${chgBody(cur)}
    ${older.length ? `<p class="news-also">También desde la última vez que entraste:</p>` + older.map(c => `<details class="news-old"><summary>Versión ${c.v}</summary>${chgBody(c)}</details>`).join('') : ''}`;
  $('#newsDlg').showModal();
  $('#newsOk').focus();
}
$('#newsOk').onclick = () => $('#newsDlg').close();
$('#newsAll').onclick = () => { $('#newsDlg').close(); go('sobre'); };
$('#newsDlg').addEventListener('close', () => { try { localStorage.setItem(SEEN_KEY, APP_VERSION); } catch(e){} });
$('#newsDlg').addEventListener('click', e => { if (e.target === $('#newsDlg')) $('#newsDlg').close(); });
function maybeShowNews(){
  let seen = null; try { seen = localStorage.getItem(SEEN_KEY); } catch(e){ return; }
  if (seen === APP_VERSION) return;
  if (!seen && FIRST_RUN){ try { localStorage.setItem(SEEN_KEY, APP_VERSION); } catch(e){} return; }
  setTimeout(() => { if (!$('#panelDlg').open && !$('#moreDlg').open) showNews(!seen); }, 600);
}
function storageKB(){
  let n = 0;
  for (let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); n += (k.length + (localStorage.getItem(k) || '').length) * 2; }
  return n / 1024;
}
function renderSobre(){
  const kb = storageKB();
  const counts = [
    [db.tasks.length, 'tarea', 'tareas'], [db.messages.length, 'recado', 'recados'], [db.tickets.length, 'caso', 'casos'],
    [db.loans.length, 'préstamo', 'préstamos'], [db.lists.length, 'listado', 'listados'], [db.events.length, 'evento', 'eventos'],
    [db.broadcasts.length, 'comunicado', 'comunicados'], [db.replies.length, 'respuesta', 'respuestas']
  ].filter(c => c[0]).map(c => plural(c[0], c[1], c[2]));
  const tools = Object.keys(TOOLS).filter(id => Object.keys(toolSnapshot()).some(k => k.startsWith(TOOLS[id].key))).map(id => TOOLS[id].name);
  const nv = CHANGELOG.length;
  $('#sobre').innerHTML = ftabs('sobre', [['info', 'Información'], ['nov', 'Novedades', nv], ['hecho', 'Hecho con']], VIEW.sobre) + `
    <div class="panel" data-ab="info">
      <div class="about-hero"><img src="logo.svg" alt="/23"><div><b>/23 · Recepción</b><span>Versión ${APP_VERSION} · ${fmtDay.format(parse(APP_DATE))}</span></div></div>
      <dl class="kv" style="margin-top:12px">
        <dt>Creadora</dt><dd>sarnaloka</dd>
        <dt>Código</dt><dd><a href="https://github.com/sarnaloka/tareas" target="_blank" rel="noopener">github.com/sarnaloka/tareas</a></dd>
        <dt>Funciona en</dt><dd>iPhone, Mac y cualquier navegador actual, también sin conexión</dd>
      </dl>
      <div class="row-btns" style="margin-top:14px"><button class="btn" type="button" id="updBtn">Buscar actualización</button></div>
      <div id="updMsg"></div>
    </div>
    <div class="panel" data-ab="info">
      <h2>Tus datos</h2>
      <p>Todo se guarda solo en este dispositivo. No hay cuentas, ni servidores, ni nada que salga de aquí: lo que hay en internet es el programa, no tus datos.</p>
      <dl class="kv">
        <dt>Ocupan</dt><dd>${kb < 1024 ? Math.max(1, Math.round(kb)) + ' KB' : (kb / 1024).toFixed(1).replace('.', ',') + ' MB'}</dd>
        <dt>Guardado</dt><dd>${counts.length ? esc(counts.join(' · ')) : 'Todavía nada'}${tools.length ? ' · datos de ' + esc(tools.join(', ')) : ''}</dd>
      </dl>
      <div class="row-btns" style="margin-top:12px"><button class="btn sec" type="button" data-go="ajustes">Copia de seguridad</button></div>
    </div>
    <div class="panel" data-ab="nov">
      <h2>Novedades</h2>
      <ul class="chg">${CHANGELOG.map(c => `<li><b>Versión ${c.v} · ${c.d}</b>${chgBody(c)}</li>`).join('')}</ul>
      <div class="row-btns" style="margin-top:10px"><button class="btn sec" type="button" id="newsAgain">Ver la pantalla de novedades</button></div>
    </div>
    <div class="panel" data-ab="hecho">
      <h2>Hecho con</h2>
      <ul class="lic">
        <li><b>jsPDF</b> y <b>jsPDF-AutoTable</b>, para los PDF de Caja y Horas · licencia MIT</li>
        <li><b>SheetJS</b> (edición Community), para leer el Excel de Caja · licencia Apache 2.0</li>
        <li><b>Figtree</b>, la letra · licencia SIL Open Font</li><li><b>Geist Mono</b>, las cifras en columna · licencia SIL Open Font</li>
        <li><b>Peace Sans</b>, la letra del logo · licencia SIL Open Font</li>
      </ul>
    </div>`;
  $$('#sobre [data-ab]').forEach(p => p.hidden = p.dataset.ab !== VIEW.sobre);
  $('#updBtn').onclick = checkUpdate;
  $('#newsAgain').onclick = () => showNews(true);
}
async function checkUpdate(){
  const msg = t => { $('#updMsg').innerHTML = `<div class="msg ok inline-msg">${esc(t)}</div>`; };
  if (!('serviceWorker' in navigator)){ msg('Este navegador se actualiza solo al recargar la página.'); return; }
  const reg = await navigator.serviceWorker.getRegistration();
  if (!reg){ msg('Recarga la página para tener la última versión.'); return; }
  msg('Buscando…');
  try { await reg.update(); } catch(e){ msg('No hay conexión. Prueba más tarde.'); return; }
  if (reg.installing || reg.waiting){
    msg('Hay una versión nueva. Se abre en un momento.');
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    setTimeout(() => location.reload(), 2500);
  } else msg(`Ya tienes la última versión (${APP_VERSION}).`);
}
