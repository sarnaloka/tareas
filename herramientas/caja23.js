/* /23 · Caja táctil.
   Capa por encima del cierre de caja: botones − / + para contar, pasos arriba y el resultado siempre a la vista.
   No cambia los cálculos: escribe en las mismas casillas y avisa igual que si se tecleara. */
(function(){
  "use strict";
  var $ = function(i){ return document.getElementById(i); };
  if (!$("bills") || !$("v-cie")) return;
  document.documentElement.classList.add("t-caja");
  var reduced = matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- Contar con − / + ---------- */
  function fire(inp){ inp.dispatchEvent(new Event("input", { bubbles: true })); }
  function mark(row){
    var inp = row.querySelector("input");
    row.classList.toggle("has", (parseInt(inp.value || "0", 10) || 0) > 0);
  }
  function step(inp, d){
    var v = Math.max(0, (parseInt(inp.value || "0", 10) || 0) + d);
    inp.value = v ? String(v) : "";
    fire(inp);
    var row = inp.closest(".d");
    mark(row);
    if (!reduced.matches){ row.classList.remove("bump"); void row.offsetWidth; row.classList.add("bump"); }
    try { if (navigator.vibrate) navigator.vibrate(6); } catch(e){}
  }
  function holdable(btn, inp, d){
    var t1 = null, t2 = null;
    function stop(){ clearTimeout(t1); clearInterval(t2); t1 = t2 = null; }
    btn.addEventListener("pointerdown", function(e){
      if (e.button > 0) return;
      e.preventDefault();
      step(inp, d);
      t1 = setTimeout(function(){ t2 = setInterval(function(){ step(inp, d); }, 90); }, 420);
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach(function(ev){ btn.addEventListener(ev, stop); });
    btn.addEventListener("click", function(e){ if (e.detail === 0) step(inp, d); }); // teclado
  }
  function enhance(){
    document.querySelectorAll("#bills .d, #coins .d, #kbills .d, #kcoins .d").forEach(function(r){
      if (r.dataset.st) { mark(r); return; }
      r.dataset.st = "1";
      var inp = r.querySelector("input"), lab = r.querySelector(".v").textContent;
      var m = document.createElement("button"), p = document.createElement("button");
      m.type = p.type = "button";
      m.className = "stp minus"; m.textContent = "−"; m.setAttribute("aria-label", "Uno menos de " + lab);
      p.className = "stp plus"; p.textContent = "+"; p.setAttribute("aria-label", "Uno más de " + lab);
      inp.before(m); inp.after(p);
      holdable(m, inp, -1); holdable(p, inp, 1);
      inp.addEventListener("focus", function(){ setTimeout(function(){ inp.select(); }, 0); });
      inp.addEventListener("input", function(){ mark(r); });
      mark(r);
    });
  }
  enhance();
  ["bills", "coins", "kbills", "kcoins"].forEach(function(id){
    new MutationObserver(enhance).observe($(id), { childList: true });
  });
  ["clearCount", "clearKeep"].forEach(function(id){
    var b = $(id); if (b) b.addEventListener("click", function(){ setTimeout(enhance, 0); });
  });

  /* ---------- Pasos del cierre ---------- */
  var secs = Array.prototype.slice.call(document.querySelectorAll("#v-cie > .panel > .sec"));
  var names = ["Archivo", "Apertura", "Egresos", "Contar", "Para mañana", "Cerrar"];
  var nav = document.createElement("nav");
  nav.className = "steps23"; nav.setAttribute("aria-label", "Pasos del cierre");
  nav.innerHTML = secs.map(function(s, i){
    return '<button type="button" data-step="' + i + '"><i>' + (i + 1) + "</i>" + (names[i] || "Paso " + (i + 1)) + "</button>";
  }).join("");
  $("v-cie").insertBefore(nav, $("v-cie").firstChild);
  nav.addEventListener("click", function(e){
    var b = e.target.closest("[data-step]"); if (!b) return;
    secs[+b.dataset.step].scrollIntoView({ behavior: reduced.matches ? "auto" : "smooth", block: "start" });
  });
  function money(id){ var t = ($(id) || {}).textContent || ""; return !/^\s*0,00\s*€?\s*$/.test(t) && /\d/.test(t); }
  function stepsDone(){
    var done = [
      !$("fileInfo").hidden,
      $("apertura").value.trim() !== "",
      $("egList").children.length > 0,
      money("countedTotal"),
      $("leave").value.trim() !== "" && money("keepTotal"),
      false
    ];
    nav.querySelectorAll("[data-step]").forEach(function(b, i){
      b.classList.toggle("done", !!done[i]);
      b.querySelector("i").textContent = done[i] ? "✓" : String(i + 1);
    });
  }
  if ("IntersectionObserver" in window){
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if (!en.isIntersecting) return;
        var i = secs.indexOf(en.target);
        nav.querySelectorAll("[data-step]").forEach(function(b, k){ b.classList.toggle("cur", k === i); });
        var cur = nav.querySelector(".cur"); if (cur) nav.scrollTo({ left: Math.max(0, cur.offsetLeft - 16), behavior: reduced.matches ? "auto" : "smooth" });
      });
    }, { rootMargin: "-30% 0px -60% 0px" });
    secs.forEach(function(s){ io.observe(s); });
  }

  /* ---------- Resultado siempre a la vista ---------- */
  var bar = document.createElement("button");
  bar.type = "button"; bar.id = "cbar23"; bar.className = "idle";
  bar.setAttribute("aria-label", "Ver el resultado del cuadre");
  document.body.appendChild(bar);
  function txt(id){ return (($(id) || {}).textContent || "").trim(); }
  function paint(){
    var d = $("hDif"), st = d.classList.contains("ok") ? "ok" : d.classList.contains("bad") ? "bad" : "idle";
    bar.className = st;
    bar.innerHTML = "<span><small>Debería haber</small><b>" + txt("hExp") + "</b></span>" +
      "<span><small>Contado</small><b>" + txt("hCnt") + "</b></span>" +
      '<span class="r"><small>Resultado</small><b>' + (st === "idle" ? "Falta contar" : txt("hDifV")) + "</b></span>";
    bar.hidden = $("v-cie").hidden;
    stepsDone();
  }
  ["hExp", "hCnt", "hDifV"].forEach(function(id){
    new MutationObserver(paint).observe($(id), { childList: true, characterData: true, subtree: true });
  });
  new MutationObserver(paint).observe($("hDif"), { attributes: true, attributeFilter: ["class"] });
  new MutationObserver(paint).observe($("v-cie"), { attributes: true, attributeFilter: ["hidden"] });
  new MutationObserver(stepsDone).observe($("fileInfo"), { attributes: true, attributeFilter: ["hidden"] });
  new MutationObserver(stepsDone).observe($("egList"), { childList: true });
  ["apertura", "leave"].forEach(function(id){ $(id).addEventListener("input", stepsDone); });
  bar.addEventListener("click", function(){ $("receipt").scrollIntoView({ behavior: reduced.matches ? "auto" : "smooth", block: "start" }); });
  paint();
})();
