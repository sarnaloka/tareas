/* /23 · menús de opciones, sugerencias y arrastrar con animación.
   Se usa en la app y en las herramientas (Caja, Horas, Festival).
   - <select data-pick>: se cambia por un botón con un menú propio. El <select> sigue debajo,
     así que el código que lo lee (value, evento change) funciona igual.
   - <input list="…">: las sugerencias del navegador se cambian por un menú propio.
   - Sort23.attach(): arrastrar filas con las demás apartándose con animación. */
(function () {
  'use strict';
  if (window.Pick) return;

  /* ---------- Tema: automático / claro / oscuro / clásico + color de acento ----------
     Se guarda en este dispositivo (localStorage '23.tema') y lo leen la app y las herramientas. */
  const TKEY = '23.tema';
  const darkMQ = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : { matches: false, addEventListener(){} };
  const temaGet = () => { try { return Object.assign({ modo: 'auto', acento: null, clasico: false }, JSON.parse(localStorage.getItem(TKEY) || '{}')); } catch (_) { return { modo: 'auto', acento: null, clasico: false }; } };
  function temaApply() {
    const t = temaGet(), root = document.documentElement;
    const theme = t.modo === 'clasico' && t.clasico ? 'classic' : t.modo === 'oscuro' || (t.modo === 'auto' && darkMQ.matches) ? 'dark' : 'light';
    root.dataset.theme = theme;
    root.style.colorScheme = theme === 'dark' ? 'dark' : 'light';
    if (t.acento && /^#[0-9a-f]{6}$/i.test(t.acento) && theme !== 'classic') {
      root.style.setProperty('--blue', t.acento);
      root.style.setProperty('--blue-soft', `color-mix(in srgb, ${t.acento} ${theme === 'dark' ? 26 : 14}%, ${theme === 'dark' ? '#1a2129' : '#fff'})`);
      root.style.setProperty('--accent-rgb', [1, 3, 5].map(i => parseInt(t.acento.slice(i, i + 2), 16)).join(','));
    } else { ['--blue', '--blue-soft', '--accent-rgb'].forEach(v => root.style.removeProperty(v)); }
    const m = document.querySelector('meta[name="theme-color"]');
    if (m) m.content = theme === 'dark' ? '#11161c' : theme === 'classic' ? '#0a3ea8' : '#eef1f4';
  }
  function temaSet(patch) { const t = Object.assign(temaGet(), patch); try { localStorage.setItem(TKEY, JSON.stringify(t)); } catch (_) {} temaApply(); return t; }
  temaApply();
  darkMQ.addEventListener && darkMQ.addEventListener('change', temaApply);
  window.addEventListener('storage', e => { if (e.key === TKEY) temaApply(); });   // cambia a la vez en la app y en las herramientas
  window.Tema = { get: temaGet, set: temaSet, apply: temaApply };

  const CSS = `
.pk-pop{position:fixed;inset:auto;z-index:2147483000;box-sizing:border-box;min-width:170px;max-height:min(320px,48vh);overflow:auto;overscroll-behavior:contain;
  padding:6px;margin:0;list-style:none;background:rgba(255,255,255,.97);-webkit-backdrop-filter:blur(18px) saturate(1.6);backdrop-filter:blur(18px) saturate(1.6);
  border:1px solid rgba(197,206,216,.9);border-radius:14px;color:#1b2733;font:inherit;
  box-shadow:0 22px 48px -14px rgba(27,39,51,.38),0 3px 8px rgba(27,39,51,.08);
  transform-origin:var(--pk-o,50% 0);animation:pkIn .26s cubic-bezier(.2,.9,.25,1.12) both}
.pk-pop.up{--pk-o:50% 100%}
.pk-pop.out{animation:pkOut .13s ease-in both;pointer-events:none}
@keyframes pkIn{from{opacity:0;transform:translateY(-6px) scale(.95)}}
.pk-pop.up{animation-name:pkInUp}
@keyframes pkInUp{from{opacity:0;transform:translateY(6px) scale(.95)}}
@keyframes pkOut{to{opacity:0;transform:scale(.97)}}
.pk-o{display:flex;align-items:center;gap:10px;box-sizing:border-box;width:100%;min-height:42px;padding:9px 12px;border:0;border-radius:9px;
  background:none;color:inherit;font:inherit;font-size:15.5px;line-height:1.25;text-align:left;cursor:pointer;
  animation:pkItem .28s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i,0) * 14ms)}
@keyframes pkItem{from{opacity:0;transform:translateY(-3px)}}
.pk-o .ck{flex:none;width:16px;height:16px;color:#3d4fc4;opacity:0;transform:scale(.6);transition:opacity .15s,transform .2s}
.pk-o[aria-selected="true"]{font-weight:700}
.pk-o[aria-selected="true"] .ck{opacity:1;transform:none}
.pk-o.act{background:#e6e9fb}
@media (hover:hover){.pk-o:hover{background:#eef1f8}.pk-o.act:hover{background:#e6e9fb}}
.pk-o.muted{color:#5d6b79}
.pk-o .tx{flex:1;min-width:0;overflow-wrap:anywhere}
.pk-o mark{background:#ffe9a0;color:inherit;border-radius:3px;padding:0 1px}
.pk-o small{display:block;color:#5d6b79;font-size:13px;font-weight:400}
.pk-sep{height:1px;background:#e6ebf0;margin:4px 8px}
.pk-btn{display:flex;align-items:center;justify-content:space-between;gap:8px;text-align:left;cursor:pointer;font:inherit;color:inherit;-webkit-tap-highlight-color:transparent}
.pk-btn .pk-v{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pk-btn .pk-v.pk-none{color:#8a96a3}
.pk-btn .pk-ch{flex:none;width:12px;height:12px;color:#5d6b79;transition:transform .25s cubic-bezier(.2,.8,.2,1)}
.pk-btn[aria-expanded="true"] .pk-ch{transform:rotate(180deg)}
.pk-btn.pk-field{box-sizing:border-box;width:100%;min-height:44px;padding:10px 12px;border:1px solid #b9c4cf;border-radius:8px;background:#fff;font-size:16px}
.pk-btn.pk-field:focus-visible{outline:2px solid #3d4fc4;outline-offset:1px}
.pk-btn[aria-expanded="true"].pk-field{border-color:#3d4fc4;box-shadow:0 0 0 3px rgba(61,79,196,.15)}
.s23-drag{position:relative;z-index:6;transition:none!important;will-change:transform}
.s23-drag > *{background-color:#eef0fd!important}
.s23-drag{box-shadow:0 14px 30px -10px rgba(27,39,51,.35)}
tr.s23-drag{box-shadow:none}
tr.s23-drag > *{box-shadow:none!important;border-top:1px solid #c9cff5!important;border-bottom:1px solid #c9cff5!important}
.s23-drag .grip{cursor:grabbing}
.s23-settle{transition:transform .24s cubic-bezier(.2,.8,.2,1)!important}
.ftabs{position:relative;display:flex;gap:2px;overflow-x:auto;scrollbar-width:none;border-bottom:1px solid #d6dde4;margin:0 0 14px;padding:0 2px}
.ftabs::-webkit-scrollbar{display:none}
.ftab{flex:none;display:inline-flex;align-items:center;gap:7px;border:0;background:none;padding:10px 12px 12px;font:inherit;font-size:15.5px;color:#5d6b79;white-space:nowrap;cursor:pointer;border-radius:10px 10px 0 0;transition:color .2s,background .2s;-webkit-tap-highlight-color:transparent}
.ftab .num{font-size:12.5px;min-width:22px;text-align:center;padding:1px 7px;border-radius:99px;background:rgba(27,39,51,.07);color:#5d6b79;font-weight:400;transition:background .3s,color .3s}
.ftab[aria-selected="true"]{color:#1b2733;font-weight:700}
.ftab[aria-selected="true"] .num{background:#1b2733;color:#fff}
.ftab .num.warn{background:#fbe4de;color:#a3321e}
.ftab[aria-selected="true"] .num.warn{background:#a3321e;color:#fff}
.ftab.add{font-size:21px;line-height:1;padding:8px 14px 11px;color:#3d4fc4}
.ftab:focus-visible{outline:2px solid #3d4fc4;outline-offset:-2px}
@media (hover:hover){.ftab:hover{color:#1b2733;background:rgba(27,39,51,.045)}}
[data-ftabs]{position:relative}
.ftab-ink{position:absolute;left:0;bottom:0;height:3px;width:0;border-radius:3px 3px 0 0;background:#1b2733;pointer-events:none;opacity:0;
  transition:transform .55s cubic-bezier(.3,1.3,.4,1),width .55s cubic-bezier(.3,1.3,.4,1),opacity .2s}
@media (prefers-reduced-motion:reduce){.ftab-ink{transition:none}}
html[data-theme="dark"] .pk-pop{background:rgba(30,37,46,.97);border-color:#3b4755;color:#e7ecf1;box-shadow:0 22px 48px -14px rgba(0,0,0,.7)}
html[data-theme="dark"] .pk-o.act{background:#262c55}
@media (hover:hover){html[data-theme="dark"] .pk-o:hover{background:#232b40}}
html[data-theme="dark"] .pk-o.muted,html[data-theme="dark"] .pk-o small{color:#9aa7b4}
html[data-theme="dark"] .pk-o mark{background:#5a4a12;color:#fff}
html[data-theme="dark"] .pk-sep{background:#2c3642}
html[data-theme="dark"] .pk-btn.pk-field{background:#1a2129;border-color:#3b4755;color:#e7ecf1}
html[data-theme="dark"] .pk-btn .pk-ch{color:#9aa7b4}
html[data-theme="dark"] .ftabs{border-bottom-color:#2c3642}
html[data-theme="dark"] .ftab{color:#9aa7b4}
html[data-theme="dark"] .ftab[aria-selected="true"]{color:#e7ecf1}
html[data-theme="dark"] .ftab .num{background:rgba(231,236,241,.1);color:#9aa7b4}
html[data-theme="dark"] .ftab[aria-selected="true"] .num{background:#e7ecf1;color:#11161c}
html[data-theme="dark"] .ftab-ink{background:#e7ecf1}
html[data-theme="dark"] .s23-drag > *{background-color:#262c55!important}
html[data-theme="classic"] .pk-pop{border-radius:0;border:1px solid #7f9db9;background:#fff;box-shadow:2px 2px 4px rgba(0,0,0,.35);padding:2px;animation:none;backdrop-filter:none;-webkit-backdrop-filter:none;font-family:Tahoma,Verdana,"Segoe UI",sans-serif}
html[data-theme="classic"] .pk-o{border-radius:0;min-height:30px;padding:5px 10px;font-size:14px;animation:none}
html[data-theme="classic"] .pk-o.act,html[data-theme="classic"] .pk-o:hover{background:#316ac5;color:#fff}
html[data-theme="classic"] .pk-btn.pk-field{border-radius:2px;border-color:#7f9db9;min-height:30px;padding:4px 8px;font-size:14px}
html[data-theme="classic"] .ftabs{border-bottom:1px solid #919b9c;gap:0;padding-left:4px}
html[data-theme="classic"] .ftab{margin-top:3px;margin-bottom:-1px;border:1px solid #919b9c;border-bottom-color:#919b9c;border-radius:3px 3px 0 0;background:linear-gradient(#fff,#ecebe5);color:#000;padding:5px 12px;font-size:13.5px}
html[data-theme="classic"] .ftab[aria-selected="true"]{margin-top:0;padding:7px 12px 7px;background:#fcfcfe;border-bottom-color:#fcfcfe;border-top:2px solid #e68b2c;font-weight:700;color:#000}
html[data-theme="classic"] .ftab .num{background:none;color:#444;padding:0}
html[data-theme="classic"] .ftab[aria-selected="true"] .num{background:none;color:#000}
html[data-theme="classic"] .ftab-ink{display:none}
@media (prefers-reduced-motion:reduce){.pk-pop,.pk-o{animation:none}.pk-btn .pk-ch,.s23-settle{transition:none!important}}
`;
  const style = document.createElement('style');
  style.textContent = CSS;
  (document.head || document.documentElement).appendChild(style);

  const fold = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CK = '<svg class="ck" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>';
  const CH = '<svg class="pk-ch" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5"/></svg>';
  const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let uidN = 0;

  /* ---------- menú flotante ---------- */
  let cur = null; // { pop, anchor, items, act, onPick, onClose, kind }
  function close(instant) {
    if (!cur) return;
    const c = cur; cur = null;
    if (c.onClose) c.onClose();
    if (instant || reduced()) { c.pop.remove(); return; }
    c.pop.classList.add('out');
    setTimeout(() => c.pop.remove(), 140);
  }
  function place(pop, anchor) {
    const r = anchor.getBoundingClientRect(), vw = innerWidth, vh = innerHeight;
    const w = Math.max(r.width, 170);
    pop.style.width = Math.min(w, vw - 16) + 'px';
    const left = Math.min(Math.max(8, r.left), vw - Math.min(w, vw - 16) - 8);
    pop.style.left = left + 'px';
    const below = vh - r.bottom - 8, above = r.top - 8;
    const h = Math.min(pop.scrollHeight, 320, vh * 0.48);
    if (below < h + 6 && above > below) {
      pop.classList.add('up');
      pop.style.top = ''; pop.style.bottom = (vh - r.top + 6) + 'px';
      pop.style.maxHeight = Math.min(320, above - 6) + 'px';
    } else {
      pop.classList.remove('up');
      pop.style.bottom = ''; pop.style.top = (r.bottom + 6) + 'px';
      pop.style.maxHeight = Math.min(320, Math.max(120, below - 6)) + 'px';
    }
    const ox = Math.max(0, Math.min(r.left + r.width / 2 - left, w));
    pop.style.setProperty('--pk-o', ox + 'px ' + (pop.classList.contains('up') ? '100%' : '0'));
  }
  function open(anchor, items, o) {
    close(true);
    const pop = document.createElement('div');
    pop.className = 'pk-pop';
    pop.id = 'pk' + (++uidN);
    pop.setAttribute('role', 'listbox');
    if (o.label) pop.setAttribute('aria-label', o.label);
    pop.innerHTML = items.map((it, i) => it.sep ? '<div class="pk-sep" role="separator"></div>'
      : `<div class="pk-o${it.muted ? ' muted' : ''}" role="option" id="${pop.id}-${i}" data-i="${i}" aria-selected="${!!it.sel}" style="--i:${Math.min(i, 12)}">${o.check ? CK : ''}<span class="tx">${it.html || esc(it.label)}</span></div>`).join('');
    pop.setAttribute('popover', 'manual');           // capa superior: por encima de las ventanas abiertas
    (anchor.closest('dialog[open]') || document.body).appendChild(pop);   // dentro de la ventana abierta, si la hay
    try { pop.showPopover(); } catch (_) {}
    place(pop, anchor);
    pop.addEventListener('pointerdown', e => e.preventDefault()); // no quitar el foco del campo
    pop.addEventListener('click', e => {
      const el = e.target.closest('[data-i]'); if (!el) return;
      const it = items[+el.dataset.i]; if (it && !it.sep) { const f = o.onPick; close(); f(it); }
    });
    pop.addEventListener('pointermove', e => { const el = e.target.closest('[data-i]'); if (el && cur && cur.pop === pop) setAct(+el.dataset.i, false); });
    cur = { pop, anchor, items, act: -1, onPick: o.onPick, onClose: o.onClose, kind: o.kind };
    const s = items.findIndex(it => it.sel);
    if (o.activeSel && s >= 0) setAct(s, true);
    return cur;
  }
  function setAct(i, scroll) {
    if (!cur) return;
    cur.act = i;
    cur.pop.querySelectorAll('.pk-o').forEach(el => el.classList.toggle('act', +el.dataset.i === i));
    const el = cur.pop.querySelector(`[data-i="${i}"]`);
    if (el) { if (scroll) el.scrollIntoView({ block: 'nearest' }); if (cur.anchor) cur.anchor.setAttribute('aria-activedescendant', el.id); }
  }
  function step(d) {
    if (!cur) return;
    const idx = cur.items.map((it, i) => it.sep ? -1 : i).filter(i => i >= 0);
    if (!idx.length) return;
    let p = idx.indexOf(cur.act);
    p = p < 0 ? (d > 0 ? 0 : idx.length - 1) : (p + d + idx.length) % idx.length;
    setAct(idx[p], true);
  }
  function pickAct() { if (!cur || cur.act < 0) return false; const it = cur.items[cur.act], f = cur.onPick; close(); f(it); return true; }

  document.addEventListener('pointerdown', e => { if (cur && !cur.pop.contains(e.target) && e.target !== cur.anchor && !cur.anchor.contains(e.target)) close(); }, true);
  document.addEventListener('scroll', e => {
    if (!cur || (e.target instanceof Node && cur.pop.contains(e.target))) return;
    const r = cur.anchor.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) close(true);
    else place(cur.pop, cur.anchor);          // el menú acompaña a su campo
  }, true);
  window.addEventListener('resize', () => { if (cur) place(cur.pop, cur.anchor); });
  window.addEventListener('blur', () => close(true));

  /* ---------- <select data-pick> → botón + menú ---------- */
  function paint(sel) {
    const b = sel._pk; if (!b) return;
    const o = sel.options[sel.selectedIndex];
    const txt = o && o.value !== '' ? o.text : (sel.getAttribute('data-placeholder') || (sel.classList.contains('cell') ? '' : 'Elige…'));
    const v = b.querySelector('.pk-v');
    v.textContent = txt; v.classList.toggle('pk-none', !(o && o.value !== ''));
    b.setAttribute('aria-label', (sel.getAttribute('aria-label') || '') + (o && o.value !== '' ? ': ' + o.text : ''));
    b.disabled = sel.disabled;
  }
  function enhance(sel) {
    if (sel._pk || sel.multiple) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pk-btn ' + (sel.classList.contains('cell') ? sel.className : 'pk-field ' + sel.className.replace(/\bcell\b/, ''));
    b.setAttribute('aria-haspopup', 'listbox');
    b.setAttribute('aria-expanded', 'false');
    b.innerHTML = '<span class="pk-v"></span>' + CH;
    if (sel.id) { b.id = sel.id + '__pk'; document.querySelectorAll(`label[for="${sel.id}"]`).forEach(l => l.htmlFor = b.id); }
    sel._pk = b; sel.dataset.picked = '1';
    sel.hidden = true; sel.tabIndex = -1;
    sel.after(b);
    const d = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
    Object.defineProperty(sel, 'value', { configurable: true, get() { return d.get.call(this); }, set(v) { d.set.call(this, v); paint(this); } });
    paint(sel);
    const show = () => {
      if (cur && cur.anchor === b) { close(); return; }
      const items = [...sel.options].map(op => ({ value: op.value, label: op.value === '' ? 'Sin elegir' : op.text, muted: op.value === '', sel: op.selected && op.value !== '' }));
      open(b, items, {
        check: true, activeSel: true, kind: 'select', label: sel.getAttribute('aria-label') || '',
        onPick: it => {
          if (sel.value !== it.value) { d.set.call(sel, it.value); paint(sel); sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); }
          b.focus();
        },
        onClose: () => { b.setAttribute('aria-expanded', 'false'); b.removeAttribute('aria-activedescendant'); }
      });
      b.setAttribute('aria-expanded', 'true');
      b.setAttribute('aria-controls', cur.pop.id);
    };
    b.addEventListener('click', show);
    let typed = '', typedT = 0;
    b.addEventListener('keydown', e => {
      const openNow = cur && cur.anchor === b;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!openNow) show(); else step(e.key === 'ArrowDown' ? 1 : -1); }
      else if ((e.key === 'Enter' || e.key === ' ') && openNow) { e.preventDefault(); pickAct() || close(); }
      else if (e.key === 'Escape' && openNow) { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === 'Tab' && openNow) close();
      else if (e.key.length === 1 && openNow) {
        clearTimeout(typedT); typed += fold(e.key); typedT = setTimeout(() => typed = '', 700);
        const i = cur.items.findIndex(it => !it.sep && fold(it.label).startsWith(typed)); if (i >= 0) setAct(i, true);
      }
    });
  }

  /* ---------- <input list> → sugerencias propias ---------- */
  function convertInput(inp) {
    const id = inp.getAttribute('list'); if (!id) return;
    inp.dataset.suggest = id; inp.removeAttribute('list');
    inp.setAttribute('autocomplete', 'off');
    inp.setAttribute('aria-autocomplete', 'list');
  }
  function suggest(inp, all) {
    const dl = document.getElementById(inp.dataset.suggest); if (!dl) return close();
    const q = fold(inp.value.trim());
    if (!q && !all) return close();
    const seen = new Set(), list = [];
    for (const o of dl.options) { const v = o.value; if (!v || seen.has(v)) continue; seen.add(v); list.push(v); }
    const scored = list.map(v => {
      const f = fold(v); if (q && f === q) return null;
      if (!q) return [2, v];
      if (f.startsWith(q)) return [0, v];
      if (f.split(/[\s\-\/(.]+/).some(w => w.startsWith(q))) return [1, v];
      if (f.includes(q)) return [2, v];
      return null;
    }).filter(Boolean).sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1], 'es')).slice(0, 8);
    if (!scored.length) return close();
    const hl = v => { if (!q) return esc(v); const i = fold(v).indexOf(q); return i < 0 ? esc(v) : esc(v.slice(0, i)) + '<mark>' + esc(v.slice(i, i + q.length)) + '</mark>' + esc(v.slice(i + q.length)); };
    const items = scored.map(([, v]) => ({ value: v, label: v, html: hl(v) }));
    open(inp, items, {
      kind: 'suggest', label: 'Sugerencias',
      onPick: it => { inp.value = it.value; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); inp._pkSkip = true; },
      onClose: () => { inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); }
    });
    inp.setAttribute('aria-expanded', 'true'); inp.setAttribute('aria-controls', cur.pop.id);
  }
  document.addEventListener('input', e => {
    const t = e.target;
    if (!(t instanceof HTMLInputElement) || !t.dataset.suggest) return;
    if (t._pkSkip) { t._pkSkip = false; return; }
    suggest(t, false);
  }, true);
  document.addEventListener('keydown', e => {
    const t = e.target;
    if (!(t instanceof HTMLInputElement) || !t.dataset.suggest) return;
    const openNow = cur && cur.anchor === t;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!openNow){ if (e.key === 'ArrowDown'){ e.preventDefault(); suggest(t, true); } return; } e.preventDefault(); e.stopPropagation(); step(e.key === 'ArrowDown' ? 1 : -1); }
    else if (e.key === 'Enter' && openNow && cur.act >= 0) { e.preventDefault(); e.stopPropagation(); pickAct(); }
    else if (e.key === 'Tab' && openNow && cur.act >= 0) { pickAct(); }
    else if (e.key === 'Escape' && openNow) { e.preventDefault(); e.stopPropagation(); close(); }
  }, true);
  document.addEventListener('focusout', e => { if (cur && cur.anchor === e.target && cur.kind === 'suggest') close(); }, true);
  document.addEventListener('focusin', e => { const t = e.target; if (t instanceof HTMLInputElement && t.hasAttribute('list')) convertInput(t); }, true);

  function scan(root) {
    if (!root || !root.querySelectorAll) return;
    if (root.matches && root.matches('input[list]')) convertInput(root);
    if (root.matches && root.matches('select[data-pick]')) enhance(root);
    root.querySelectorAll('input[list]').forEach(convertInput);
    root.querySelectorAll('select[data-pick]:not([data-picked])').forEach(enhance);
  }
  function start() {
    scan(document.body);
    new MutationObserver(ms => {
      for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) scan(n);
      if (cur && !document.body.contains(cur.anchor)) close(true);
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  /* ---------- Arrastrar para ordenar, con animación ---------- */
  function ty(el) { const t = getComputedStyle(el).transform; if (!t || t === 'none') return 0; const m = t.match(/matrix(3d)?\(([^)]+)\)/); if (!m) return 0; const p = m[2].split(',').map(Number); return m[1] ? p[13] : p[5]; }
  function attach(root, o) {
    let d = null;
    const sibsOf = it => [...it.parentElement.children].filter(x => x !== it && x.matches(o.item));
    // Posición estable dentro de la lista (no depende del offsetParent ni del desplazamiento)
    const sTop = () => (d && d.sc ? d.sc.scrollTop : 0) + scrollY;
    const top = el => el.getBoundingClientRect().top - ty(el) + sTop();
    root.addEventListener('pointerdown', e => {
      const h = e.target.closest(o.handle); if (!h || !root.contains(h)) return;
      const it = h.closest(o.item); if (!it) return;
      e.preventDefault();
      try { h.setPointerCapture(e.pointerId); } catch (_) {}
      const sc = o.scroller ? o.scroller(it) : null;
      d = { it, h, id: e.pointerId, sc, moved: false };
      d.top0 = top(it); d.p0 = e.clientY + sTop();
      it.classList.add('s23-drag');
      it.style.transform = 'translateY(0)';
      if (navigator.vibrate) try { navigator.vibrate(8); } catch (_) {}
    });
    const moveTo = clientY => {
      const it = d.it;
      const pos = d.top0 + (clientY + sTop() - d.p0);   // dónde va el elemento arrastrado
      const center = pos + it.offsetHeight / 2;
      const sibs = sibsOf(it);
      let idx = 0; for (const s of sibs) if (top(s) + s.offsetHeight / 2 < center) idx++;
      const curIdx = [...it.parentElement.children].filter(x => x.matches(o.item)).indexOf(it);
      if (idx !== curIdx) {
        const before = new Map(sibs.map(s => [s, top(s) + ty(s)]));
        if (idx >= sibs.length) sibs[sibs.length - 1].after(it); else sibs[idx].before(it);
        d.moved = true;
        if (!reduced()) sibs.forEach(s => {
          const dy = before.get(s) - top(s); if (Math.abs(dy) < 1) return;
          s.classList.remove('s23-settle'); s.style.transform = `translateY(${dy}px)`;
          s.offsetWidth; // aplicar antes de animar
          s.classList.add('s23-settle'); s.style.transform = '';
        });
        if (navigator.vibrate) try { navigator.vibrate(4); } catch (_) {}
      }
      it.style.transform = `translateY(${pos - top(it)}px)`;
    };
    root.addEventListener('pointermove', e => {
      if (!d || e.pointerId !== d.id) return;
      d.last = e.clientY;
      if (d.sc) { const r = d.sc.getBoundingClientRect(); if (e.clientY < r.top + 36) d.sc.scrollTop -= 12; else if (e.clientY > r.bottom - 36) d.sc.scrollTop += 12; }
      moveTo(e.clientY);
    });
    const end = e => {
      if (!d || (e && e.pointerId !== d.id)) return;
      const { it, moved } = d; d = null;
      it.classList.remove('s23-drag');
      it.classList.add('s23-settle'); it.style.transform = '';
      const finish = () => {
        it.classList.remove('s23-settle');
        it.parentElement && [...it.parentElement.children].forEach(x => { x.classList.remove('s23-settle'); x.style.transform = ''; });
        if (moved && o.onEnd) o.onEnd([...it.parentElement.children].filter(x => x.matches(o.item)), it);
      };
      if (reduced()) finish(); else setTimeout(finish, 250);
    };
    root.addEventListener('pointerup', end);
    root.addEventListener('pointercancel', end);
  }

  /* ---------- Pestañas con raya que se desliza ([data-ftabs]) ---------- */
  const inkMem = new Map();
  function inkOne(strip) {
    let ink = [...strip.children].find(c => c.classList.contains('ftab-ink'));
    if (!ink) { ink = document.createElement('span'); ink.className = 'ftab-ink'; ink.setAttribute('aria-hidden', 'true'); strip.appendChild(ink); }
    const act = strip.querySelector('[aria-selected="true"]');
    if (!act || !strip.offsetWidth || !act.offsetWidth) { ink.style.opacity = '0'; return; }
    const sr = strip.getBoundingClientRect(), ar = act.getBoundingClientRect();
    const x = ar.left - sr.left + strip.scrollLeft - strip.clientLeft, w = ar.width;
    const key = strip.dataset.ftabs || strip.id || '', prev = inkMem.get(key);
    if (ink._x === x && ink._w === w && ink.style.opacity === '1') return;
    if (ink._x === undefined && prev && !reduced()) {       // pestañas recién pintadas: la raya sale de donde estaba antes
      ink.style.transition = 'none'; ink.style.transform = `translateX(${prev[0]}px)`; ink.style.width = prev[1] + 'px'; ink.style.opacity = '1'; ink.offsetWidth; ink.style.transition = '';
    }
    ink.style.transform = `translateX(${x}px)`; ink.style.width = w + 'px'; ink.style.opacity = '1';
    ink._x = x; ink._w = w; inkMem.set(key, [x, w]);
    if (ar.left < sr.left || ar.right > sr.right) strip.scrollLeft = Math.max(0, x - 24);
  }
  let inkRaf = 0;
  function inkAll() { cancelAnimationFrame(inkRaf); inkRaf = requestAnimationFrame(() => document.querySelectorAll('[data-ftabs]').forEach(inkOne)); }
  function startTabs() {
    inkAll();
    new MutationObserver(inkAll).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-selected', 'hidden', 'class'] });
    window.addEventListener('resize', inkAll);
    document.addEventListener('keydown', e => {
      const t = e.target.closest && e.target.closest('[data-ftabs] [role="tab"]'); if (!t || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
      const all = [...t.closest('[data-ftabs]').querySelectorAll('[role="tab"]')], i = all.indexOf(t), n = all[(i + (e.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length];
      if (n) { e.preventDefault(); n.focus(); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startTabs); else startTabs();

  window.Pick = { open, close, enhance, scan };
  window.Tabs23 = { refresh: inkAll };
  window.Sort23 = { attach };
})();
