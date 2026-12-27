/* Gestion Transport Pro — traduction de l'interface.
   Le texte du logiciel est écrit en français ; il est traduit à l'affichage avec les dictionnaires lang/<code>.json
   (clé = phrase française exacte), les mêmes que ceux de l'application Android (I18n.java) : les deux changent ensemble.
   Une nouvelle phrase française doit être ajoutée dans les 4 fichiers, sinon elle reste en français. */
(function () {
  'use strict';
  var CODES = ['fr', 'en', 'es', 'pt', 'ar'], NAMES = ['Français', 'English', 'Español', 'Português', 'العربية'];
  var SEP = / \u00b7 | \u2013 | \u2014 |\n| : |: | \| /g;
  var NUM = /[+-]?\d(?:[\d\u00a0\u202f ,.]*\d)?/g;
  var RUNS = /[+-]?\d(?:[\d\u00a0\u202f ,.:\/]*\d)?|[()\[\]\u00ab\u00bb"\u201c\u201d;,?!\u2026\/+=\u2022\u2192\u203a\u2039\u22ee\u2630\u2713%*]+/g;
  var TIDY = / ([:;?!])(?=\s|$)/g;
  var I = { CODES: CODES, NAMES: NAMES, lang: 'fr' };
  /* Petits changements de nom en français aussi : la fiche garde l'ancien mot (le même que l'application), l'écran et les PDF montrent le nouveau (v23) */
  var FR = { 'Police / route': 'Amendes et contrôles routiers' };
  function frFix(s) { s = String(s); for (var k in FR) if (s.indexOf(k) >= 0) s = s.split(k).join(FR[k]); return s; }
  var dict = null, memo = {}, produced = {}, others = {}, otherMemo = {}, nMemo = 0, VER = '';

  function known(l) { return CODES.indexOf(l) >= 0; }
  function has(d, k) { return Object.prototype.hasOwnProperty.call(d, k); }
  function isWs(c) { return /\s/.test(c); }
  function isLD(c) { return /[\p{L}\p{N}]/u.test(c); }
  function keep(c, start) { if (isLD(c) || c === '%') return true; if (start) return c === '{'; return c === '}' || c === '.' || c === '!' || c === '?'; }

  /* Recherche exacte, puis sans la ponctuation autour et avec les nombres remplacés par {n}. */
  function key(s, d) {
    if (has(d, s)) return d[s];
    var a = 0, z = s.length;
    while (a < z && !keep(s.charAt(a), true)) a++;
    while (z > a && !keep(s.charAt(z - 1), false)) z--;
    if (a >= z) return null;
    var core = s.substring(a, z), nums = [];
    var sb = core.replace(NUM, function (m) { nums.push(m); return '{n}'; });
    var r = has(d, sb) ? d[sb] : null;
    if (r == null && sb.length > 1 && sb.charAt(sb.length - 1) === '.') {
      var k2 = sb.substring(0, sb.length - 1);
      if (has(d, k2)) { r = d[k2]; if (!/[.\u3002]$/.test(r)) r += '.'; }
    }
    if (r == null) return null;
    var out = '', idx = 0, p = 0, q;
    for (;;) { q = r.indexOf('{n}', p); if (q < 0) { out += r.substring(p); break; } out += r.substring(p, q) + (idx < nums.length ? nums[idx++] : ''); p = q + 3; }
    return s.substring(0, a) + out + s.substring(z);
  }
  /* Traduit les plus longues suites de mots connues (ex. « Bonjour Moussa »). */
  function greedy(s, d) {
    var w = s.split(' '), b = '', i = 0, j, k, found, tr;
    while (i < w.length) {
      found = -1; tr = null;
      for (j = w.length; j > i; j--) { k = w.slice(i, j).join(' '); if (has(d, k) && (j - i > 1 || k.length >= 4)) { found = j; tr = d[k]; break; } }
      if (b.length > 0) b += ' ';
      if (found > 0) { b += tr; i = found; } else { b += w[i]; i++; }
    }
    return b;
  }
  function run(s, d) {
    if (!s.trim()) return s;
    var a = 0, z = s.length;
    while (a < z && isWs(s.charAt(a))) a++;
    while (z > a && isWs(s.charAt(z - 1))) z--;
    var core = s.substring(a, z), r = has(d, core) ? d[core] : greedy(core, d);
    return s.substring(0, a) + r + s.substring(z);
  }
  /* Morceaux entre nombres et ponctuation. */
  function piece(s, d) {
    if (!s) return s;
    var r = key(s, d); if (r != null) return r;
    var b = '', last = 0, m; RUNS.lastIndex = 0;
    while ((m = RUNS.exec(s))) { b += run(s.substring(last, m.index), d) + m[0]; last = m.index + m[0].length; if (!m[0].length) RUNS.lastIndex++; }
    return b + run(s.substring(last), d);
  }
  function whole(s, d) {
    var r = key(s, d); if (r != null) return r;
    SEP.lastIndex = 0;
    if (SEP.test(s)) {
      var b = '', last = 0, m; SEP.lastIndex = 0;
      while ((m = SEP.exec(s))) { b += piece(s.substring(last, m.index), d) + (m[0] === ' : ' ? ': ' : m[0]); last = m.index + m[0].length; }
      return b + piece(s.substring(last), d);
    }
    return piece(s, d);
  }
  function tidy(s, l) {
    if (l === 'en') s = s.split('\u00ab ').join('\u201c').split(' \u00bb').join('\u201d').split('\u00ab').join('\u201c').split('\u00bb').join('\u201d');
    return s.replace(TIDY, '$1');
  }
  /* Traduit un texte affiché (rend le texte tel quel s'il n'est pas connu). */
  I.t = function (s) {
    if (s == null || s === '' || !dict) return s;
    s = String(s);
    if (I.lang === 'fr') return frFix(s);
    if (produced[s]) return s;
    if (has(memo, s)) return memo[s];
    var r = tidy(whole(s, dict), I.lang);
    if (++nMemo > 6000) { memo = {}; nMemo = 0; }
    memo[s] = r; produced[r] = 1;
    return r;
  };
  /* Traduit vers une langue précise (factures et messages d'un client) ; le dictionnaire doit être chargé (I.need). */
  I.tr = function (s, l) {
    if (s == null || s === '' || !l) return s;
    if (l === 'fr') return frFix(s);
    if (!known(l)) return s;
    if (l === I.lang) return I.t(s);
    var d = others[l]; if (!d) return s;
    var mm = otherMemo[l] || (otherMemo[l] = {});
    if (has(mm, s)) return mm[s];
    return (mm[s] = tidy(whole(String(s), d), l));
  };
  I.docLang = function (l) { return known(l) ? l : 'fr'; };
  I.isRtl = function () { return I.lang === 'ar'; };
  I.name = function () { return NAMES[Math.max(0, CODES.indexOf(I.lang))]; };
  I.nameOf = function (l) { return NAMES[Math.max(0, CODES.indexOf(l))]; };
  I.locale = function (l) { l = l || I.lang; return l === 'ar' ? 'ar-u-nu-latn' : l === 'es' ? 'es-ES' : l === 'en' ? 'en-GB' : l === 'pt' ? 'pt-PT' : 'fr-FR'; };

  function fetchDict(l) {
    return fetch('lang/' + l + '.json' + (VER ? '?v=' + VER : '')).then(function (r) { if (!r.ok) throw new Error('langue'); return r.json(); });
  }
  /* Charge le dictionnaire d'une autre langue que celle de l'écran (pour une facture). */
  I.need = function (l) {
    if (!known(l) || l === 'fr' || l === I.lang || others[l]) return Promise.resolve();
    return fetchDict(l).then(function (d) { others[l] = d; }, function () { });
  };
  /* Vrai quand cette langue est déjà là : on peut traduire tout de suite, sans attendre (un message WhatsApp s'ouvre pendant le geste). */
  I.ready = function (l) { return !known(l) || l === 'fr' || l === I.lang || !!others[l]; };
  I.withLang = function (l, f) { if (I.ready(l)) f(); else I.need(l).then(f); };
  function applyDir() {
    var h = document.documentElement;
    h.lang = I.lang; h.dir = I.isRtl() ? 'rtl' : 'ltr';
  }
  /* Choisit la langue du logiciel ; gardée sur l'appareil. */
  I.set = function (l) {
    l = known(l) ? l : 'fr';
    try { localStorage.setItem('gtp_lang', l); } catch (e) { }
    return load(l);
  };
  function load(l) {
    memo = {}; produced = {}; nMemo = 0;
    if (l === 'fr') { I.lang = 'fr'; dict = FR; applyDir(); return Promise.resolve(); }
    return fetchDict(l).then(function (d) { I.lang = l; dict = d; applyDir(); }, function () { I.lang = 'fr'; dict = FR; applyDir(); });
  }
  I.init = function (ver) {
    VER = ver || '';
    var l = 'fr';
    try { l = localStorage.getItem('gtp_lang') || ''; } catch (e) { }
    if (!l) { var n = (navigator.language || 'fr').slice(0, 2).toLowerCase(); l = known(n) ? n : 'fr'; }
    return load(known(l) ? l : 'fr');
  };

  /* Traduit tous les textes visibles d'un morceau de page. Le texte d'origine est gardé (data) pour changer de langue sans recharger. */
  var ATTRS = ['placeholder', 'title', 'aria-label'];
  function node(n) {
    if (n.nodeType === 3) {
      var p = n.parentNode; if (!p || p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE' || p.nodeName === 'TEXTAREA') return;
      if (p.closest && p.closest('[data-notr]')) return;
      var s = n.nodeValue; if (!s || !s.trim()) return;
      var a = 0, z = s.length;
      while (a < z && isWs(s.charAt(a))) a++;
      while (z > a && isWs(s.charAt(z - 1))) z--;
      var core = s.substring(a, z), r = I.t(core);
      if (r !== core) n.nodeValue = s.substring(0, a) + r + s.substring(z);
      return;
    }
    if (n.nodeType !== 1) return;
    if (n.hasAttribute('data-notr')) return;
    for (var i = 0; i < ATTRS.length; i++) { var v = n.getAttribute(ATTRS[i]); if (v) { var t = I.t(v); if (t !== v) n.setAttribute(ATTRS[i], t); } }
    if (n.nodeName === 'INPUT' && (n.type === 'button' || n.type === 'submit') && n.value) { var tv = I.t(n.value); if (tv !== n.value) n.value = tv; }
    for (var c = n.firstChild; c; c = c.nextSibling) node(c);
  }
  I.tree = function (root) { if (dict && root) node(root); };
  /* Fait traduire tout seul ce qui s'ajoute à la page. */
  I.watch = function (root) {
    if (!window.MutationObserver || !root) return;
    var busy = false;
    new MutationObserver(function (list) {
      if (!dict || busy) return;
      busy = true;
      try {
        for (var i = 0; i < list.length; i++) {
          var m = list[i];
          if (m.type === 'characterData') node(m.target);
          else for (var j = 0; j < m.addedNodes.length; j++) node(m.addedNodes[j]);
        }
      } finally { busy = false; }
    }).observe(root, { childList: true, subtree: true, characterData: true });
  };
  window.GTP_I18N = I;
})();
