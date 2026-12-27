/* Gestion Transport Pro — tout s'ouvre dans le logiciel (v43)
   Le propriétaire, 27/12/2026 : « tout doit s'ouvrir dans l'application » (comme dans Gestion SU, v951).
   - Une case de choix touchée du doigt n'ouvre plus la fenêtre du téléphone : ses choix se montrent dans une fenêtre du logiciel (ui.choose), avec une recherche
     au-dessus de 7 choix. À la souris (ordinateur), la liste s'ouvre sous la case, comme avant.
   - Une date s'écrit jour/mois/année partout, et son calendrier est celui du logiciel (téléphone et ordinateur).
   Fait une seule fois pour toutes les pages : la case reste la même, sa valeur change et « input » puis « change » sont envoyés. data-natif = garder la fenêtre du téléphone. */
(function () {
  'use strict';
  var G = window.GTP, U = window.GTP_U, IC = window.GTP_IC, I = window.GTP_I18N, C = G.calc, ui = G.ui, esc = U.esc;
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function fromIso(v) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(v || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function nameOf(el) { var l = el.closest('label, .field'), s = l && l.querySelector('span'); return (s && s.textContent.trim()) || el.getAttribute('aria-label') || I.t('Choisir'); }
  function put(el, v) {
    if (el.value === v) return;
    el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function ours(t) { return t && t.closest ? t.closest('select, input[type=date]') : null; }
  function free(el) { return el && !el.disabled && !el.hasAttribute('data-natif') && !el.multiple && !(el.nodeName === 'SELECT' && el.size > 1); }

  /* ---------- Les listes de choix ---------- */
  function openSelect(el) {
    var none = I.t('À choisir'), l = [].slice.call(el.options).filter(function (o) { return !o.disabled && !(o.value === '' && o.textContent.trim() === none); });
    if (!l.length) return;
    ui.choose(nameOf(el), l.map(function (o) { return { label: o.textContent.trim(), value: o.value, on: o.value === el.value, notr: 1 }; }), function (v) { if (document.contains(el)) put(el, v); }, l.length > 7);
  }

  /* ---------- Le calendrier ---------- */
  function openDate(el) {
    var sel = fromIso(el.value), now = new Date(), at = sel || now, y = at.getFullYear(), m = at.getMonth(), picked = null;
    var days = [], i, d0 = new Date(2024, 0, 1);   /* un lundi */
    for (i = 0; i < 7; i++) days.push(new Date(2024, 0, 1 + i).toLocaleDateString(I.locale(), { weekday: 'short' }).replace('.', ''));
    var opt = el.hasAttribute('data-vide'), sh = ui.sheet(nameOf(el), '<div data-cal></div>', { onClose: function () { if (picked !== null && document.contains(el)) put(el, picked); } }), box = sh.body.querySelector('[data-cal]');
    function nav(k, ic, lb, cls) { return '<button type="button" class="cal-n' + (cls || '') + '" data-n="' + k + '" aria-label="' + esc(I.t(lb)) + '">' + IC(ic, 22) + '</button>'; }
    function draw() {
      var first = new Date(y, m, 1), shift = (first.getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate(), t = iso(now), s = sel ? iso(sel) : '', h = '', j, v;
      for (j = 0; j < shift; j++) h += '<i></i>';
      for (j = 1; j <= n; j++) { v = iso(new Date(y, m, j)); h += '<button type="button" data-d="' + v + '" class="' + (v === s ? 'on' : v === t ? 'auj' : '') + '">' + j + '</button>'; }
      box.innerHTML = '<div class="cal-h">' + nav('-1', 'chevron', 'Mois précédent', ' av') + '<b data-notr>' + esc(C.monthName(first.getTime())) + '</b>' + nav('1', 'chevron', 'Mois suivant') + '</div>' +
        '<div class="cal-g cal-j" data-notr>' + days.map(function (x) { return '<small>' + esc(x) + '</small>'; }).join('') + '</div><div class="cal-g" data-notr>' + h + '</div>' +
        '<div class="cal-b"><button type="button" class="btn ghost" data-n="-12">' + esc('Année d\'avant') + '</button><button type="button" class="btn ghost" data-n="12">' + esc('Année d\'après') + '</button></div>' +
        '<div class="cal-b"><button type="button" class="btn" data-d="' + t + '">Aujourd\'hui</button>' + (opt && s ? '<button type="button" class="btn ghost" data-d="">Effacer la date</button>' : '') + '</div>';
    }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-d],[data-n]'); if (!b) return;
      if (b.hasAttribute('data-n')) { var f = new Date(y, m + (+b.getAttribute('data-n')), 1); y = f.getFullYear(); m = f.getMonth(); draw(); return; }
      picked = b.getAttribute('data-d'); sh.close();
    });
    draw();
  }

  /* ---------- Attraper le geste ---------- */
  var down = null, lastTouch = 0;
  function open(el) {
    var a = document.activeElement; if (a && a !== el && a.blur) a.blur();   /* le clavier du téléphone se ferme */
    if (el.nodeName === 'SELECT') openSelect(el); else openDate(el);
  }
  document.addEventListener('touchstart', function (e) { var t = e.changedTouches[0], el = ours(e.target); lastTouch = Date.now(); down = free(el) && e.touches.length === 1 ? { el: el, x: t.clientX, y: t.clientY } : null; }, { capture: true, passive: true });
  document.addEventListener('touchend', function (e) {
    lastTouch = Date.now();
    if (!down) return;
    var d = down, t = e.changedTouches[0]; down = null;
    if (ours(e.target) !== d.el || Math.abs(t.clientX - d.x) > 10 || Math.abs(t.clientY - d.y) > 10) return;   /* le doigt faisait défiler la page */
    e.preventDefault(); open(d.el);
  }, { capture: true, passive: false });
  document.addEventListener('mousedown', function (e) { var el = ours(e.target); if (free(el) && (el.nodeName !== 'SELECT' || Date.now() - lastTouch < 800)) e.preventDefault(); }, true);
  document.addEventListener('click', function (e) { var el = ours(e.target); if (el && el.nodeName === 'INPUT' && free(el) && Date.now() - lastTouch > 800) { e.preventDefault(); el.focus(); openDate(el); } }, true);
  document.addEventListener('keydown', function (e) { var el = ours(e.target); if (el && el.nodeName === 'INPUT' && free(el) && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openDate(el); } }, true);

  /* La date se lit jour/mois/année, quelle que soit la langue du téléphone */
  function show(el) { var w = el.parentNode, d = fromIso(el.value); if (w && w.classList && w.classList.contains('dtw')) { w.setAttribute('data-v', d ? U.date(d.getTime()) : I.t('Choisir la date')); w.classList.toggle('vide', !d); } }
  ['input', 'change'].forEach(function (n) { document.addEventListener(n, function (e) { if (e.target && e.target.type === 'date') show(e.target); }, true); });
})();
