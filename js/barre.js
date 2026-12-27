/* Gestion Transport Pro — la barre du haut comme dans Gestion SU : la recherche de tout le logiciel, le menu qui se plie et le plein écran.
   (le propriétaire, 27/12/2026, photo de l'ordinateur : « cette barre de recherche peut être retirée du menu et placée comme dans Gestion SU, et pouvoir agrandir pour prendre tout l'écran ») */
(function () {
  'use strict';
  var G = window.GTP, U = window.GTP_U, IC = window.GTP_IC, I = window.GTP_I18N, ui = G.ui, esc = U.esc;
  function svg(d) { return '<svg class="ic" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  var FULL = svg('<path d="M4 9V4h5"/><path d="M20 9V4h-5"/><path d="M4 15v5h5"/><path d="M20 15v5h-5"/>'), SMALL = svg('<path d="M9 4v5H4"/><path d="M15 4v5h5"/><path d="M9 20v-5H4"/><path d="M15 20v-5h5"/>');
  var FOLD = svg('<path d="M4 6h16"/><path d="M10 12h10"/><path d="M4 18h16"/><path d="M7 9.5L4.5 12 7 14.5"/>');

  /* ---------- Le menu plié : seulement les icônes, la page prend la place (ordinateur) ---------- */
  function folded() { return G.prefs.get('plie', '0') === '1'; }
  function wide() { return window.innerWidth >= 1000; }
  function setFold(on) { G.prefs.set('plie', on ? '1' : '0'); document.body.classList.toggle('menu-plie', on); titles(); window.dispatchEvent(new Event('resize')); G.refresh(); }
  /* menu plié : le nom de la rubrique se lit en passant la souris dessus */
  function titles() { [].forEach.call(document.querySelectorAll('#menu .m-item'), function (b) { var g = b.querySelector('.grow'); if (folded() && g) b.title = g.textContent; else b.removeAttribute('title'); }); }

  /* ---------- Plein écran ---------- */
  function can() { var e = document.documentElement; return !window.GTPApp && !!(e.requestFullscreen || e.webkitRequestFullscreen); }
  function isFull() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function goFull() { var e = document.documentElement, p = (e.requestFullscreen || e.webkitRequestFullscreen).call(e); return p && p.catch ? p : Promise.resolve(); }
  function full() {
    if (isFull()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
    goFull().catch(function () { ui.toast('Plein écran impossible sur cet appareil.'); });
  }
  function paint() { var b = document.querySelector('.t-full'), t = I.t(isFull() ? 'Quitter le plein écran' : 'Plein écran'); if (b) { b.innerHTML = isFull() ? SMALL : FULL; b.title = t; b.setAttribute('aria-label', t); } b = document.querySelector('.link[data-act=full]'); if (b) b.textContent = t; }
  document.addEventListener('fullscreenchange', paint); document.addEventListener('webkitfullscreenchange', paint);
  /* Une mise à jour recharge la page et le navigateur quitte alors le plein écran : il revient au premier geste */
  G.keepFull = function () { try { if (isFull()) sessionStorage.setItem('gtp_full', '1'); } catch (e) { } };
  try {
    if (sessionStorage.getItem('gtp_full') === '1') {
      sessionStorage.removeItem('gtp_full');
      document.addEventListener('pointerup', function () { if (can() && !isFull()) goFull().catch(function () { }); }, { once: true });
    }
  } catch (e) { }

  /* ---------- La recherche : on écrit, les résultats se montrent juste dessous ; « Tout ▾ » choisit où chercher ---------- */
  var box = null, inp, res, menu, flt, kind = '', tm = 0, drawnFor = null, madeIn = '';
  function kinds() { return G.searchKinds(); }
  function kindName(k) { var f = kinds().filter(function (x) { return x[0] === k; })[0]; return f ? f[1] : 'Tout'; }
  function shut() { res.hidden = true; menu.hidden = true; }
  function draw() {
    var q = inp.value.trim();
    flt.innerHTML = '<span>' + esc(kindName(kind)) + '</span>' + IC('chevron', 14, 'bas'); flt.classList.toggle('on', kind !== '');
    if (q.length < 2) { res.hidden = true; return; }
    res.innerHTML = G.searchHTML(q, kind); res.hidden = false;
  }
  function pick(k) { kind = k; menu.hidden = true; inp.focus(); draw(); }
  function make() {
    box = document.createElement('div'); box.className = 'gs'; madeIn = I.lang;
    box.innerHTML = '<div class="gs-in"><button type="button" class="gs-flt" aria-haspopup="true" aria-label="Choisir où chercher"></button>' + IC('search', 18) +
      '<input type="search" autocomplete="off" placeholder="Voyage, client, véhicule…" aria-label="Rechercher"></div><div class="gs-menu" hidden></div><div class="gs-res" hidden></div>';
    inp = box.querySelector('input'); res = box.querySelector('.gs-res'); menu = box.querySelector('.gs-menu'); flt = box.querySelector('.gs-flt');
    inp.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(draw, 120); });
    inp.addEventListener('focus', function () { menu.hidden = true; draw(); });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.stopPropagation(); if (res.hidden) inp.blur(); shut(); }
      if (e.key === 'ArrowDown') { var f = res.querySelector('[data-go]'); if (f && !res.hidden) { e.preventDefault(); f.focus(); } }
      if (e.key === 'Enter') { clearTimeout(tm); draw(); var l = res.querySelectorAll('[data-go]'); if (l.length === 1) l[0].click(); }
    });
    res.addEventListener('keydown', function (e) {
      var l = [].slice.call(res.querySelectorAll('[data-go]')), i = l.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' && l[i + 1]) { e.preventDefault(); l[i + 1].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); (l[i - 1] || inp).focus(); }
      if (e.key === 'Escape') { e.stopPropagation(); shut(); inp.focus(); res.hidden = true; }
    });
    flt.addEventListener('click', function () {
      if (!menu.hidden) { menu.hidden = true; return; }
      menu.innerHTML = kinds().map(function (k) { return '<button type="button" data-k0="' + k[0] + '"' + (k[0] === kind ? ' class="on"' : '') + '><span>' + esc(k[1]) + '</span>' + (k[0] === kind ? '✓' : '') + '</button>'; }).join('');
      res.hidden = true; menu.hidden = false;
    });
    menu.addEventListener('click', function (e) { var b = e.target.closest('[data-k0]'); if (b) pick(b.getAttribute('data-k0')); });
    /* « Voir tout › » d'un groupe : la même recherche, seulement dans ce groupe. Une ligne touchée : sa page s'ouvre, la recherche se vide. */
    res.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act=gsKind]');
      if (b) { e.stopPropagation(); pick(b.getAttribute('data-arg')); return; }
      if (e.target.closest('[data-go]')) clear();
    });
    draw();
  }
  document.addEventListener('pointerdown', function (e) { if (box && !box.contains(e.target)) shut(); }, true);
  function clear() { if (!box) return; clearTimeout(tm); inp.value = ''; kind = ''; draw(); shut(); if (box.contains(document.activeElement)) document.activeElement.blur(); }
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 'k' && box && box.offsetParent) { e.preventDefault(); inp.focus(); inp.select(); }
  });

  G.common.fold = function () { setFold(!folded()); };
  G.common.full = full;
  document.body.classList.toggle('menu-plie', folded());

  G.bar = {
    folded: function () { return folded() && wide(); }, setFold: setFold, titles: titles, can: can, isFull: isFull,
    foldBtn: function () { return '<button type="button" class="t-ico t-fold" data-act="fold" title="Plier ou déplier le menu" aria-label="Plier ou déplier le menu">' + FOLD + '</button>'; },
    fullBtn: function () { return can() ? '<button type="button" class="t-ico t-full" data-act="full"></button>' : ''; },
    /* La barre est refaite à chaque affichage : pas pendant qu'on écrit dans la recherche (le mot et les résultats restent) */
    busy: function (key) { return !!box && drawnFor === key && box.contains(document.activeElement) && !!box.offsetParent; },
    put: function (top, key) {
      if (!box || madeIn !== I.lang) { kind = ''; make(); }
      if (drawnFor !== null && drawnFor !== key) clear();
      drawnFor = key;
      var h = top.querySelector('.gs-ici'); if (h) h.parentNode.replaceChild(box, h);
      paint();
    }
  };
})();
