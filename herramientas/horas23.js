/* /23 · Mapa de fichajes.
   Una fila por profe y una columna por día: el color dice si lo fichado en Bixpe cuadra con sus clases.
   Solo lee los datos de Horas; no cambia nada. */
(function(){
  "use strict";
  var $ = function(i){ return document.getElementById(i); };
  var api = window.__23, sec = $("v-fic");
  if (!api || !api.fichajes || !sec) return;

  var DOW = ["D", "L", "M", "X", "J", "V", "S"];
  var MES = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
  var now = new Date(), cur = { y: now.getFullYear(), m: now.getMonth() }, picked = null;
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]; }); }
  function pdt(k){ var p = k.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function hm(min){
    min = Math.round(Math.abs(min)); var h = Math.floor(min / 60), m = min % 60;
    return h ? h + " h" + (m ? " " + m + " min" : "") : m + " min";
  }
  function signed(min){ return min === 0 ? "0 min" : (min > 0 ? "+" : "−") + hm(min); }

  /* Estado de cada casilla: qué color y qué símbolo. El color nunca va solo: hay símbolo, leyenda y detalle. */
  function cellOf(c, tol){
    if (!c || (c.e == null && !c.pau)) return { cls: "none", g: "", t: "Sin clase ni fichaje" };
    var d = (c.f || 0) - (c.e || 0), big = Math.max(60, tol * 3);
    if (c.ig) return { cls: "ok", g: "", t: "Revisado" };
    if (c.kd === "nof") return { cls: "nof", g: "×", t: c.hv ? "Fichaje a 0 min" : "Sin fichar", d: d };
    if (c.kd === "extra") return { cls: d > big ? "more2" : "more1", g: "+", t: "Fichó sin clase", d: d };
    if (c.kd === "mas") return { cls: d > big ? "more2" : "more1", g: "", t: hm(d) + " de más", d: d };
    if (c.kd === "menos") return { cls: -d > big ? "less2" : "less1", g: "", t: hm(d) + " de menos", d: d };
    return { cls: "ok", g: "", t: "Cuadra", d: d };
  }

  var box = document.createElement("div");
  box.className = "panel fm23";
  var first = sec.querySelector(".panel");
  if (first && first.nextSibling) sec.insertBefore(box, first.nextSibling); else sec.appendChild(box);

  function render(){
    var D = api.fichajes(cur.y, cur.m), tol = D.tol;
    var key = cur.y + "-" + String(cur.m + 1).padStart(2, "0");
    var mi = D.months.indexOf(key);
    var prev = mi > 0 ? D.months[mi - 1] : (mi < 0 && D.months.length && D.months[D.months.length - 1] < key ? D.months[D.months.length - 1] : null);
    var next = mi > -1 && mi < D.months.length - 1 ? D.months[mi + 1] : null;
    var head = '<div class="head"><h2>Mapa de fichajes</h2><span class="fm-nav">' +
      '<button class="sm" type="button" data-mv="' + (prev || "") + '"' + (prev ? "" : " disabled") + ' aria-label="Mes anterior">‹</button>' +
      "<b>" + MES[cur.m] + " " + cur.y + "</b>" +
      '<button class="sm" type="button" data-mv="' + (next || "") + '"' + (next ? "" : " disabled") + ' aria-label="Mes siguiente">›</button></span></div>';
    if (!D.days.length || !D.people.length){
      box.innerHTML = head + '<div class="help">' + (D.months.length ? "No hay fichajes importados de este mes." : "Cuando importes el Excel de Bixpe, aquí verás cada día de cada profe de un vistazo.") + "</div>";
      return;
    }
    var legend = '<div class="fm-leg" aria-hidden="true">' +
      '<span><i class="less2"></i><i class="less1"></i>De menos</span>' +
      '<span><i class="ok"></i>Cuadra</span>' +
      '<span><i class="more1"></i><i class="more2"></i>De más</span>' +
      '<span><i class="nof">×</i>Sin fichar</span>' +
      '<span><i class="more1">+</i>Sin clase</span>' +
      '<span><i class="none"></i>Sin clase ni fichaje</span></div>';
    var maxAbs = 1;
    var rows = D.people.map(function(p){
      var ok = 0, n = 0, net = 0, issues = 0;
      D.days.forEach(function(k){ var c = p.cells[k]; if (!c || c.e == null) return; n++; var s = cellOf(c, tol); if (s.cls === "ok") ok++; else issues++; net += (c.f || 0) - (c.e || 0); });
      maxAbs = Math.max(maxAbs, Math.abs(net));
      return { p: p, ok: ok, n: n, net: net, issues: issues };
    });
    var th = '<div class="fm-name fm-corner">Profe</div>' + D.days.map(function(k){
      var d = pdt(k); return '<div class="fm-day"><small>' + DOW[d.getDay()] + "</small>" + d.getDate() + "</div>";
    }).join("") + '<div class="fm-sum fm-corner">Mes</div>';
    var body = rows.map(function(r){
      var cells = D.days.map(function(k){
        var c = r.p.cells[k], s = cellOf(c, tol), d = pdt(k);
        var lab = r.p.n + ", " + ["domingo","lunes","martes","miércoles","jueves","viernes","sábado"][d.getDay()] + " " + d.getDate() + ": " + s.t;
        var sel = picked && picked.n === r.p.n && picked.k === k;
        return '<button type="button" class="fm-c ' + s.cls + (c && c.pau ? " pau" : "") + (sel ? " sel" : "") + '" data-n="' + esc(r.p.n) + '" data-k="' + k + '" aria-label="' + esc(lab) + '">' + s.g + "</button>";
      }).join("");
      var w = Math.round(Math.abs(r.net) / maxAbs * 100);
      var bar = '<span class="fm-bar"><i class="' + (r.net < 0 ? "neg" : "pos") + '" style="width:' + (w / 2) + '%"></i></span>';
      return '<div class="fm-name" title="' + esc(r.p.n) + '">' + esc(r.p.n) + "</div>" + cells +
        '<div class="fm-sum"><span><b>' + r.ok + "/" + r.n + "</b> cuadran</span>" + '<span class="fm-net">' + bar + '<small class="' + (r.net < -tol ? "neg" : r.net > tol ? "pos" : "") + '">' + signed(r.net) + "</small></span></div>";
    }).join("");
    var detail = '<div class="fm-det" id="fmDet" role="status">Toca una casilla para ver el detalle del día.</div>';
    box.innerHTML = head + legend +
      '<div class="fm-scroll"><div class="fm-grid" style="grid-template-columns:var(--fm-name) repeat(' + D.days.length + ',var(--fm-cell)) var(--fm-sum)">' + th + body + "</div></div>" + detail;
    if (picked) showDetail(picked.n, picked.k, D);
  }

  function showDetail(n, k, D){
    D = D || api.fichajes(cur.y, cur.m);
    var p = D.people.filter(function(x){ return x.n === n; })[0], c = p && p.cells[k], d = pdt(k), s = cellOf(c, D.tol);
    var day = ["Domingo","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"][d.getDay()] + " " + d.getDate() + " de " + MES[d.getMonth()];
    var h = "<b>" + esc(n) + " · " + day + "</b><br>";
    if (!c || c.e == null) h += "No tenía clase ni fichó.";
    else {
      h += "Clases: " + (c.e ? hm(c.e) : "ninguna") + " · Fichado: " + (c.f ? hm(c.f) : "nada") + "<br>";
      h += '<span class="fm-st ' + s.cls + '">' + esc(c.tx || s.t) + "</span>";
      if (c.ig) h += " (marcado como revisado)";
    }
    if (c && c.pau) h += "<br>Pausa de " + hm(c.pau) + ".";
    var el = $("fmDet"); if (el) el.innerHTML = h;
  }

  box.addEventListener("click", function(e){
    var mv = e.target.closest("[data-mv]");
    if (mv && mv.dataset.mv){ var p = mv.dataset.mv.split("-"); cur = { y: +p[0], m: +p[1] - 1 }; picked = null; render(); return; }
    var c = e.target.closest(".fm-c");
    if (c){
      picked = { n: c.dataset.n, k: c.dataset.k };
      box.querySelectorAll(".fm-c.sel").forEach(function(x){ x.classList.remove("sel"); });
      c.classList.add("sel");
      showDetail(picked.n, picked.k);
    }
  });
  box.addEventListener("mouseover", function(e){ var c = e.target.closest(".fm-c"); if (c) showDetail(c.dataset.n, c.dataset.k); });
  box.addEventListener("mouseleave", function(){ if (picked) showDetail(picked.n, picked.k); });

  // Si no hay datos este mes, empieza por el último mes con fichajes
  var D0 = api.fichajes(cur.y, cur.m);
  if (!D0.days.length && D0.months.length){ var last = D0.months[D0.months.length - 1].split("-"); cur = { y: +last[0], m: +last[1] - 1 }; }
  render();
  // Se repinta cuando Horas actualiza los avisos (al importar, emparejar nombres o marcar revisado)
  var bxBox = $("bxBox"); if (bxBox) new MutationObserver(function(){ clearTimeout(render._t); render._t = setTimeout(render, 80); }).observe(bxBox, { childList: true, subtree: true });
})();
