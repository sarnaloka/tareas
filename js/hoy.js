/* /23 · «Hoy»: clases del día (vienen de Horas) */
/* ---------- Mi día: clases de hoy (vienen de Horas) ---------- */
const horasUsed = () => ['profes.sched', 'profes.vers', 'profes.rec', 'profes.conf'].some(k => localStorage.getItem(k));
let hcBusy = false, hcOpenAv = false;
function hm(m){ return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
function inMin(m){ m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h ? `${h} h${r ? ' ' + r + ' min' : ''}` : `${r} min`; }
async function renderHoyClases(){
  const box = $('#hoyClases');
  if (!horasUsed()){ box.innerHTML = ''; return; }
  if (hcBusy) return; hcBusy = true;
  try {
    const fr = await loadTool('horas');
    const api = fr.contentWindow && fr.contentWindow.__23;
    if (!api){ box.innerHTML = ''; return; }
    const d = api.today();
    if (!d.total && !d.avisos.length){ box.innerHTML = ''; return; }
    const card = (c, isNow) => {
      const flagWarn = /elegir|sustituye/.test(c.flag) && c.st !== 'aus';
      const who = c.who.map(esc).join(' / ') + (c.sub ? ` <small>(sustituye a ${esc(c.sub)})</small>` : '');
      const arrs = c.arrived.map(([n, t]) => `<span class="done">✓ ${esc(n)} llegó ${esc(t)}<a href="#" data-hunarr="${esc(d.k + '|' + n)}" title="Deshacer" aria-label="Deshacer llegada de ${esc(n)}">✕</a></span>`)
        .concat(c.pend.length && d.nowM >= c.start - 15 ? c.pend.map(n => `<button class="btn small" type="button" data-harr="${esc(d.k + '|' + n)}">Ha llegado ${esc(n)}</button>`) : []);
      return `<div class="hcc${isNow ? ' now' : ''}${c.late ? ' late' : ''}${c.off ? ' off' : ''}" data-hopen="${esc(c.key)}" role="button" tabindex="0">
        <span class="hcc-t">${esc(c.s)}</span>
        <span class="hcc-m"><b>${esc(c.n)}</b>${c.sala ? ` <small>· ${esc(c.sala)}</small>` : ''}<span class="hcc-who"><br>${who}</span>
          ${c.flag ? `<span class="hcc-flag${flagWarn ? ' warn' : ''}">${esc(c.flag)}</span>` : ''}
          ${arrs.length ? `<span class="hc-arr">${arrs.join('')}</span>` : ''}</span>
        <span class="hcc-w">${isNow ? 'hasta las ' + hm(c.end) : 'en ' + inMin(c.start - d.nowM)}</span>
      </div>`;
    };
    const shown = d.cur.concat(d.nxt).filter(c => c.flag).map(c => c.s + ' ' + c.n + ':');
    const av = d.avisos.filter(([k, t]) => !shown.some(p => t.startsWith(p))), showAv = hcOpenAv ? av : av.slice(0, 3);
    let h = `<div class="hc">
      <div class="hc-head"><div><b>Clases de hoy</b><span class="sub">${d.count ? `${plural(d.count, 'clase', 'clases')} · ${esc(d.hours)} h · ` : 'Sin clases · '}${d.confirmed ? '<span class="ok">día confirmado ✓</span>' : 'sin confirmar'}</span></div>
        ${d.count ? `<button class="btn ${d.confirmed ? 'sec ' : ''}small" type="button" data-hconf="${d.confirmed ? 0 : 1}">${d.confirmed ? 'Quitar confirmación' : 'Confirmar día'}</button>` : ''}</div>`;
    if (d.cur.length) h += `<div class="hc-sec">Ahora en clase</div>` + d.cur.map(c => card(c, true)).join('');
    if (d.nxt.length) h += `<div class="hc-sec">Próximas 2 horas</div>` + d.nxt.map(c => card(c, false)).join('');
    if (!d.cur.length && !d.nxt.length && d.count) h += `<div class="hc-sec">${d.later ? `Ahora no hay clase · ${plural(d.later, 'clase', 'clases')} más tarde` : 'Se acabaron las clases de hoy'}</div>`;
    if (d.salas && d.salas.length && d.count) h += `<div class="hc-sec">Salas</div><div class="hc-salas">${d.salas.map(x => {
      const what = x.busy ? `<span class="hs-c"><b>${esc(x.cls)}</b> · ${esc(x.who)}</span><span class="hs-t">hasta las ${esc(x.until)}</span>`
        : x.next ? `<span class="hs-c">Libre · luego <b>${esc(x.next.n)}</b> · ${esc(x.next.who)}</span><span class="hs-t">a las ${esc(x.next.at)}</span>`
        : `<span class="hs-c">Libre el resto del día</span><span class="hs-t"></span>`;
      return `<div class="hsala ${x.busy ? 'busy' : 'free'}"><span class="hs-n">${esc(x.n)}</span>${what}</div>`;
    }).join('')}</div>`;
    if (av.length) h += showAv.map(([k, t]) => `<div class="hav ${esc(k)}">${esc(t)}</div>`).join('');
    h += `<div class="hc-foot"><span>${av.length > 3 ? `<button type="button" data-hmore>${hcOpenAv ? 'Ver menos avisos' : `Ver ${av.length - 3} avisos más`}</button>` : ''}</span><button type="button" data-go="horas">Abrir Horas</button></div></div>`;
    box.innerHTML = h;
  } catch(e){ box.innerHTML = ''; }
  finally { hcBusy = false; }
}
$('#hoyClases').addEventListener('click', async e => {
  const fr = toolFrame('horas'), api = fr && fr.contentWindow && fr.contentWindow.__23;
  if (!api) return;
  const conf = e.target.closest('[data-hconf]');
  if (conf){ api.confirm(conf.dataset.hconf === '1'); buzz(); toast('ok', conf.dataset.hconf === '1' ? 'Día confirmado.' : 'Confirmación quitada.'); renderHoyClases(); return; }
  const ar = e.target.closest('[data-harr]');
  if (ar){ api.arrive(ar.dataset.harr); buzz(); renderHoyClases(); return; }
  const un = e.target.closest('[data-hunarr]');
  if (un){ e.preventDefault(); api.unarrive(un.dataset.hunarr); renderHoyClases(); return; }
  if (e.target.closest('[data-hmore]')){ hcOpenAv = !hcOpenAv; renderHoyClases(); return; }
  const op = e.target.closest('[data-hopen]');
  if (op){ const key = op.dataset.hopen; go('horas'); setTimeout(() => api.open(key), 120); }
});
$('#hoyClases').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-hopen]')){ e.preventDefault(); e.target.click(); } });
setInterval(() => { if (tab === 'hoy' && !document.hidden) renderHoyClases(); }, 30000);
