/* Gestion Transport Pro — l'écran : connexion, menu, barre du haut, pages, fenêtres et petits messages.
   Le menu et les mots sont ceux de l'application Android (MainActivity.java : buildDrawer, headerTitle…), pour que le PDG
   et les gestionnaires retrouvent tout au même endroit. Une page = GTP.views.<nom> = function (ctx) { … return html; }.
   Règle du Retour : le Retour (flèche, « Fermer », touche du téléphone, Échap) ramène toujours là où l'on était, à la même hauteur ;
   une fenêtre est un pas d'historique, elle se ferme avant de changer de page. */
(function () {
  'use strict';
  var G = window.GTP, S = G.S, U = window.GTP_U, IC = window.GTP_IC, I = window.GTP_I18N, P = window.GTP_PAYS, C = G.calc;
  var esc = U.esc, str = U.str, num = U.num;
  var APP_V = G.APP_V = '70';
  var app = null, cur = { screen: 'home', arg: '' }, acts = {}, navN = 0, scrolls = {}, sheets = [], pendingRefresh = false, timer = 0, shellOn = false;
  var tabs = G.tabs = { trips: 0, clients: 0, compta: 0, period: 2 };
  /* Le menu, comme Gestion SU (v39) : une seule rubrique dépliée à la fois. Sans choix, c'est celle de la page ouverte ;
     menuPick = { p: page, g: rubrique dépliée à la main ('' = tout fermé) } tient tant qu'on reste sur la même page. */
  var menuPick = null, menuSubs = {}, menuAt = '';
  function menuPage() { return cur.screen + '/' + cur.arg; }
  var ui = G.ui = {};

  /* ---------- Petites briques ---------- */
  ui.badge = function (icon, fg, bg, size) {
    size = size || 34;
    return '<span class="badge" style="width:' + size + 'px;height:' + size + 'px;background:' + bg + ';color:' + fg + '">' + IC(icon, Math.round(size * 0.56)) + '</span>';
  };
  ui.tint = function (hex, a) { /* couleur très claire à partir d'une couleur (fond des pastilles) */
    var n = parseInt(hex.replace('#', ''), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    function m(c) { return Math.round(c + (255 - c) * a); }
    return 'rgb(' + m(r) + ',' + m(g) + ',' + m(b) + ')';
  };
  /* Ligne d'une liste : { icon, color, title, sub, val, valCls, go, act, arg } */
  ui.row = function (o) {
    var tag = o.go || o.act ? 'button' : 'div';
    var at = o.go ? ' data-go="' + esc(o.go) + '"' : o.act ? ' data-act="' + esc(o.act) + '"' + (o.arg != null ? ' data-arg="' + esc(o.arg) + '"' : '') : '';
    return '<' + tag + ' class="item"' + (tag === 'button' ? ' type="button"' : '') + at + '>' +
      (o.icon ? ui.badge(o.icon, o.color || '#1E3A8A', ui.tint(o.color || '#1E3A8A', 0.86), 36) : '') +
      '<span class="grow"><b>' + esc(o.title) + '</b>' + (o.sub ? '<span>' + esc(o.sub) + '</span>' : '') + '</span>' +
      (o.val != null ? '<span class="val ' + (o.valCls || '') + '">' + esc(o.val) + '</span>' : '') +
      (o.pill || '') + (tag === 'button' ? IC('chevron', 18, 'chev') : '') + '</' + tag + '>';
  };
  ui.list = function (rows) { return '<div class="list">' + rows.join('') + '</div>'; };
  ui.listHeader = function (title, linkLabel, go) {
    return '<div class="lh"><b>' + esc(title) + '</b>' + (linkLabel ? '<button type="button" data-go="' + esc(go) + '">' + esc(linkLabel) + '</button>' : '') + '</div>';
  };
  ui.pill = function (text, bg, fg) { return '<span class="pill" style="background:' + bg + ';color:' + fg + '">' + esc(text) + '</span>'; };
  ui.empty = function (icon, text) { return '<div class="empty">' + IC(icon, 44) + esc(text) + '</div>'; };

  var toastT = 0;
  ui.toast = function (msg) {
    var t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
    t.innerHTML = '<span>' + esc(msg) + '</span>';
    clearTimeout(toastT); toastT = setTimeout(function () { t.innerHTML = ''; }, 3200);
  };

  /* Fenêtre : un pas d'historique ; le Retour la ferme. { onClose } */
  ui.sheet = function (title, html, o) {
    o = o || {};
    var bg = document.createElement('div');
    bg.className = 'sheet-bg';
    bg.innerHTML = '<div class="sheet" role="dialog" aria-modal="true"><div class="sheet-head"><button type="button" class="sheet-back" data-close aria-label="Retour">' + IC('back', 20) + '</button><b>' + esc(title) + '</b><button type="button" class="sheet-x" data-close>Fermer</button></div><div class="sheet-body">' + html + '</div></div>';
    document.body.appendChild(bg);
    var sh = { el: bg, body: bg.querySelector('.sheet-body'), closed: false, onClose: o.onClose };
    sh.close = function () { if (sh.closed) return; if (sheets[sheets.length - 1] === sh) history.back(); else drop(sh); };
    sheets.push(sh);
    history.pushState({ n: navN, s: sheets.length }, '');
    bg.addEventListener('click', function (e) { if (e.target === bg || (e.target.closest && e.target.closest('[data-close]'))) sh.close(); });
    return sh;
  };
  function drop(sh) {
    if (sh.closed) return; sh.closed = true;
    var i = sheets.indexOf(sh); if (i >= 0) sheets.splice(i, 1);
    if (sh.el.parentNode) sh.el.parentNode.removeChild(sh.el);
    if (sh.onClose || sh.after) setTimeout(function () {
      try { if (sh.onClose) sh.onClose(); if (sh.after) sh.after(); } catch (e) { if (window.console) console.error(e); }
    }, 0);
    if (!sheets.length && pendingRefresh) { pendingRefresh = false; schedule(); }
  }
  ui.alert = function (title, text, onOk) {
    var sh = ui.sheet(title, '<p>' + esc(text) + '</p><div class="row2"><button type="button" class="btn full" data-ok>OK</button></div>', { onClose: onOk });
    sh.body.querySelector('[data-ok]').onclick = function () { sh.close(); };
    return sh;
  };
  ui.confirm = function (title, text, okLabel, onOk, red, cancelLabel) {
    var done = false;
    var sh = ui.sheet(title, '<p>' + esc(text) + '</p><div class="row2"><button type="button" class="btn ghost" data-close>' + esc(cancelLabel || 'Annuler') + '</button><button type="button" class="btn' + (red ? ' red' : '') + '" data-ok>' + esc(okLabel) + '</button></div>',
      { onClose: function () { if (done) onOk(); } });
    sh.body.querySelector('[data-ok]').onclick = function () { done = true; sh.close(); };
    return sh;
  };
  /* Choix dans une liste : options [{ label, sub, value, on }] */
  ui.choose = function (title, options, cb, search) {
    var picked = null;
    function rows(q) {
      q = U.norm(q || '');
      return options.map(function (o, i) {
        if (q && U.norm(o.label + ' ' + (o.sub || '') + ' ' + (o.find || '')).indexOf(q) < 0) return '';
        return '<button type="button" class="opt' + (o.on ? ' on' : '') + '"' + (o.notr ? ' data-notr' : '') + ' data-i="' + i + '"><span class="grow">' + esc(o.label) + (o.sub ? '<small>' + esc(o.sub) + '</small>' : '') + '</span>' + (o.on ? IC('check', 20) : '') + '</button>';
      }).join('') || '<p class="muted">Aucun résultat</p>';
    }
    var sh = ui.sheet(title, (search ? '<input class="input" type="search" placeholder="Rechercher…" data-q>' : '') + '<div data-l>' + rows('') + '</div>', { onClose: function () { if (picked) cb(picked.value, picked); } });
    var l = sh.body.querySelector('[data-l]'), q = sh.body.querySelector('[data-q]');
    if (q) q.oninput = function () { l.innerHTML = rows(q.value); };
    l.onclick = function (e) { var b = e.target.closest('[data-i]'); if (!b) return; picked = options[+b.getAttribute('data-i')]; sh.close(); };
    return sh;
  };

  /* Onglets d'une page : chaque onglet est une adresse (« trips/1 »), donc le Retour revient à l'onglet d'avant. */
  ui.tabs = function (labels, active, base, values) {
    return '<div class="tabs">' + labels.map(function (l, i) {
      return '<button type="button" class="tab' + (i === active ? ' on' : '') + '" data-go="' + esc(values ? base + values[i] : base + '/' + i) + '">' + esc(l) + '</button>';
    }).join('') + '</div>';
  };
  /* Carte avec un titre et son icône (section() de l'application) */
  ui.section = function (title, icon, color, inner, cls) {
    return '<section class="card sec' + (cls ? ' ' + cls : '') + '"><h3>' + ui.badge(icon, color, ui.tint(color, 0.86), 30) + '<span class="tt">' + esc(title) + '</span></h3>' + inner + '</section>';
  };
  /* Ligne « nom … valeur » (Ui.row) : { color, bold, go, act, arg } */
  ui.kv = function (label, value, o) {
    o = o || {};
    var tag = o.go || o.act ? 'button' : 'div';
    var at = o.go ? ' data-go="' + esc(o.go) + '"' : o.act ? ' data-act="' + esc(o.act) + '"' + (o.arg != null ? ' data-arg="' + esc(o.arg) + '"' : '') : '';
    return '<' + tag + ' class="kv"' + (tag === 'button' ? ' type="button"' : '') + at + '><span>' + esc(label) + '</span><b' + (o.color ? ' style="color:' + o.color + '"' : '') + (o.bold ? ' class="fort"' : '') + '>' + esc(value) + '</b></' + tag + '>';
  };
  /* raw : texte écrit par une personne (remarque, nom) : jamais traduit */
  ui.note = function (text, color, bold, raw) { return '<p class="note' + (bold ? ' fort' : '') + '"' + (color ? ' style="color:' + color + '"' : '') + (raw ? ' data-notr' : '') + '>' + esc(text) + '</p>'; };
  ui.link = function (text, act, arg) { return '<button type="button" class="link" data-act="' + esc(act) + '"' + (arg != null ? ' data-arg="' + esc(arg) + '"' : '') + '>' + esc(text) + '</button>'; };
  /* Cases d'une fiche */
  ui.field = function (label, name, value, hint, o) {
    o = o || {};
    /* une date : écrite jour/mois/année, calendrier du logiciel (js/choix.js) */
    if (o.type === 'date') { var dm = /^(\d{4})-(\d\d)-(\d\d)$/.exec(value || ''); return '<label class="field"><span>' + esc(label) + '</span><em class="dtw' + (dm ? '' : ' vide') + '" data-v="' + (dm ? dm[3] + '/' + dm[2] + '/' + dm[1] : esc(I.t('Choisir la date'))) + '"><input class="input" name="' + name + '" type="date"' + (o.vide ? ' data-vide' : '') + ' value="' + esc(value || '') + '"></em></label>'; }
    return '<label class="field"><span>' + esc(label) + '</span><input class="input" name="' + name + '" type="' + (o.type || 'text') + '"' + (o.mode ? ' inputmode="' + o.mode + '"' : '') +
      (o.money ? ' inputmode="numeric" data-money' : '') + (o.cap ? ' autocapitalize="' + o.cap + '"' : '') + ' autocomplete="off" placeholder="' + esc(hint || '') + '" value="' + esc(value == null || value === '0' ? '' : value) + '"></label>';
  };
  ui.moneyField = function (label, name, value, hint) { return ui.field(label, name, value > 0 ? U.money(value).replace(/\u00a0/g, ' ') : '', hint, { money: true }); };
  ui.select = function (label, name, options, value) {
    return '<label class="field"><span>' + esc(label) + '</span><select class="input" name="' + name + '">' + options.map(function (o) {
      return '<option' + (o[2] ? ' data-notr' : '') + ' value="' + esc(o[0]) + '"' + (o[0] === value ? ' selected' : '') + '>' + esc(o[1]) + '</option>';
    }).join('') + '</select></label>';
  };
  /* Fiche à remplir dans une fenêtre. onOk(fenêtre) rend false pour rester, ou une fonction à faire une fois la fenêtre fermée. */
  /* libre : la fiche s'ouvre même quand l'essai ou l'abonnement est fini (payer son abonnement) */
  ui.form = function (title, html, okLabel, onOk, libre) {
    if (!libre && G.is.locked()) { G.lockedAlert(); return null; }
    var sh = ui.sheet(title, '<form novalidate>' + html + '<div class="row2"><button type="button" class="btn ghost" data-close>Annuler</button><button type="submit" class="btn">' + esc(okLabel) + '</button></div></form>');
    sh.form = sh.body.querySelector('form');
    sh.val = function (n) { var e = sh.form.elements[n]; return e ? String(e.value).trim() : ''; };
    sh.form.onsubmit = function (e) {
      e.preventDefault();
      var r = onOk(sh);
      if (r === false) return;
      if (typeof r === 'function') sh.after = r;
      sh.close();
    };
    return sh;
  };
  /* Demande le motif (obligatoire) avant une annulation : askReason() de l'application. */
  ui.askReason = function (title, warning, done, okLabel) {
    var h = (warning ? '<p class="muted">' + esc(warning) + '</p>' : '') + '<div class="field"><span>Motif (obligatoire)</span>' +
      C.CANCEL_REASONS.map(function (r) { return '<label class="radio"><input type="radio" name="motif" value="' + esc(r) + '"><span>' + esc(r) + '</span></label>'; }).join('') + '</div>' +
      ui.field('Précisez (obligatoire pour « Autre »)', 'extra', '', 'Ex. reçu illisible, refait', { cap: 'sentences' }) +
      '<p class="small muted">La saisie reste visible, barrée, et sort des calculs. Elle peut être rétablie pendant ' + C.TRASH_DAYS + ' jours.</p>';
    return ui.form(title, h, okLabel || 'Annuler la saisie', function (sh) {
      var sel = sh.form.querySelector('input[name=motif]:checked');
      if (!sel) { ui.toast('Choisissez un motif.'); return false; }
      var r = sel.value, extra = sh.val('extra');
      if (r === 'Autre') { if (extra === '') { ui.toast('Précisez le motif.'); return false; } r = extra; }
      else if (extra !== '') r = r + ' : ' + extra;
      return function () { done(r); };
    });
  };
  /* Recherche qui filtre des lignes déjà affichées (listSearch) : les lignes portent data-k. Rien sous 3 lignes. */
  var queries = {};
  ui.search = function (hint, count) {
    if (count < 3) return '';
    var k = cur.screen + '/' + cur.arg;
    return '<div class="lsearch"><input class="input" type="search" data-filter placeholder="' + esc(hint) + '" value="' + esc(queries[k] || '') + '"><small data-count></small></div>';
  };
  function applyFilter(box) {
    if (!box) return;
    var q = U.norm(box.value), rows = document.querySelectorAll('#content [data-k]'), shown = 0, i;
    for (i = 0; i < rows.length; i++) { var ok = q === '' || U.norm(rows[i].getAttribute('data-k')).indexOf(q) >= 0; rows[i].hidden = !ok; if (ok) shown++; }
    var c = box.parentNode.querySelector('[data-count]');
    if (c) c.textContent = I.t('Affichage ' + shown + ' sur ' + rows.length);
  }
  document.addEventListener('input', function (e) {
    var t = e.target; if (!t || !t.getAttribute) return;
    if (t.hasAttribute('data-filter')) { queries[cur.screen + '/' + cur.arg] = t.value; applyFilter(t); }
    else if (t.hasAttribute('data-money')) t.value = U.moneyTyping(t.value);
  });
  /* Les sommes sont gardées sans les centimes : on montre tout de suite la somme arrondie */
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t || !t.hasAttribute || !t.hasAttribute('data-money') || !/[.,]/.test(t.value)) return;
    var cents = /[1-9]/.test(t.value.replace(/^.*[.,]/, '')), n = U.parseMoney(t.value); t.value = n ? U.money(n).replace(/\u00a0/g, ' ') : '';
    if (cents) ui.toast('Les centimes ne sont pas gardés : ' + t.value + ' ' + G.cur());
  });
  /* Recherche qui redessine seulement la zone en dessous (searchArea) : fill(texte) rend le html. La recherche est gardée par nom. */
  var areas = {};
  ui.searchArea = function (key, hint, fill) {
    areas[key] = fill;
    var q = queries['zone:' + key] || '';
    var r = fill(q), o = typeof r === 'string' ? { body: r } : r;   /* { top, body } : top = les cases de chiffres, au-dessus de la recherche */
    return (o.top != null ? '<div data-area-top="' + esc(key) + '">' + o.top + '</div>' : '') + '<div class="lsearch"><input class="input" type="search" data-area="' + esc(key) + '" placeholder="' + esc(hint) + '" value="' + esc(q) + '"></div><div data-area-body="' + esc(key) + '">' + o.body + '</div>';
  };
  ui.areaRefresh = function (key) {
    var body = document.querySelector('[data-area-body="' + key + '"]'); if (!body || !areas[key]) return;
    var r = areas[key](queries['zone:' + key] || ''), o = typeof r === 'string' ? { body: r } : r, top = document.querySelector('[data-area-top="' + key + '"]');
    if (top && o.top != null) top.innerHTML = o.top;
    body.innerHTML = o.body; loadPhotos(body);
  };
  document.addEventListener('input', function (e) {
    var t = e.target; if (!t || !t.getAttribute || !t.hasAttribute('data-area')) return;
    var key = t.getAttribute('data-area'); queries['zone:' + key] = t.value; ui.areaRefresh(key);
  });
  /* Petits filtres en rangée (filterChips) : data-act + data-arg = le rang */
  ui.chips = function (labels, active, act) {
    return '<div class="tabs petits">' + labels.map(function (l, i) { return '<button type="button" class="tab' + (i === active ? ' on' : '') + '" data-act="' + esc(act) + '" data-arg="' + i + '">' + esc(l) + '</button>'; }).join('') + '</div>';
  };
  /* Petite case de chiffre (driverStat) */
  ui.stat = function (label, value, color, arg) {
    if (arg) return '<button type="button" class="stat kpi" data-act="stat" data-arg="' + esc(arg) + '"><small>' + esc(label) + '</small><b' + (color ? ' style="color:' + color + '"' : '') + '>' + esc(value) + '</b><i>Voir le détail ›</i></button>';
    return '<div class="stat"><small>' + esc(label) + '</small><b' + (color ? ' style="color:' + color + '"' : '') + '>' + esc(value) + '</b></div>';
  };

  /* Case de chiffre qui se touche, comme dans Gestion SU : « Voir le détail › » ; la page répond avec ctx.on('stat', …) */
  ui.kpi = function (label, value, color, arg) {
    return '<button type="button" class="kpi" data-act="stat" data-arg="' + esc(arg) + '"><small>' + esc(label) + '</small><b' + (color ? ' style="color:' + color + '"' : '') + '>' + esc(value) + '</b><i>Voir le détail ›</i></button>';
  };
  /* L'ordre d'une page de liste, le même partout (v41, comme Gestion SU) : les onglets de la rubrique, ce qui attend (ui.notice), les cases de chiffres
     (ui.band), la recherche, les filtres dans un seul cadre avec leur nom (ui.filters), puis la liste dans son cadre avec le nom des colonnes (ui.th, ordinateur). */
  /* Les cases de chiffres : cases = [[nom, valeur, couleur, arg]] ; chacune se touche (ctx.on('stat', …)). avant = ce qui est écrit au-dessus (pastilles, phrase) */
  ui.band = function (cases, avant) {
    var c = cases.filter(Boolean);
    return '<div class="tete">' + (avant || '') + (c.length ? '<div class="stats n' + c.length + '">' + c.map(function (x) { return ui.kpi(x[0], x[1], x[2] || '', x[3]); }).join('') + '</div>' : '') + '</div>';
  };
  /* La fiche de ce qu'on regarde (compte, client, véhicule…), dans sa case (v69 ; le propriétaire, 28/12/2026 : « la touche de modification doit être
     dans la case qu'elle doit modifier, et on la voit une fois touchée ») : fermée, elle dit de quoi il s'agit ; touchée, elle montre ses infos et
     « Modifier … ». o : { icon, color, title, sub, rows, act, label } ; sans act, on lit seulement. Elle reste ouverte quand la page se redessine. */
  var ficheOn = '';
  ui.fiche = function (o) {
    return '<details class="card fiche"' + (ficheOn === cur.screen + '/' + cur.arg ? ' open' : '') + '><summary class="dt-sum">' + ui.badge(o.icon, o.color, ui.tint(o.color, 0.86), 38) + '<span class="grow"><b>' + esc(o.title) + '</b>' +
      (o.sub ? '<small data-notr>' + esc(o.sub) + '</small>' : '') + '<i>' + (o.act ? 'Voir ou modifier' : 'Voir') + '</i></span><span class="dt-ch" data-notr>›</span></summary><div class="f-in">' + o.rows +
      (o.act ? '<button type="button" class="btn amber full sous" data-act="' + esc(o.act) + '">' + IC('edit', 18) + '<span>' + esc(o.label) + '</span></button>' : '') + '</div></details>';
  };
  document.addEventListener('toggle', function (e) {
    var d = e.target, k = cur.screen + '/' + cur.arg;
    if (d && d.classList && d.classList.contains('fiche') && d.isConnected) { if (d.open) ficheOn = k; else if (ficheOn === k) ficheOn = ''; }
  }, true);
  /* Les filtres : rows = [[nom du filtre, ui.chips(…)]] */
  ui.filters = function (rows) {
    var r = rows.filter(Boolean);
    return r.length ? '<div class="filtres">' + r.map(function (x) { return '<div class="f-r"><span class="f-n">' + esc(x[0]) + '</span>' + x[1] + '</div>'; }).join('') + '</div>' : '';
  };
  /* Une ligne qui attend quelque chose, en haut d'une page : at = 'data-go="…"' ou 'data-act="…"' ; cls : 'rouge', 'bleu' */
  ui.notice = function (icon, text, link, at, cls) {
    var col = cls === 'rouge' ? '#B91C1C' : cls === 'bleu' ? '#1E3A8A' : '#92400E';
    return '<button type="button" class="a-verif' + (cls ? ' ' + cls : '') + '" ' + at + '>' + ui.badge(icon, col, ui.tint(col, 0.85), 32) + '<b class="grow">' + esc(text) + '</b><span class="av-v">' + esc(link) + '</span><span class="dt-ch">›</span></button>';
  };
  /* Le nom des colonnes d'une liste (ordinateur seulement) : o = { badge: largeur de l'icône, val: 'Montant', pill: 'État', droite: 'Bénéfice', chev: 0 si la ligne n'a pas de flèche } */
  ui.th = function (nom, detail, o) {
    o = o || {};
    return '<div class="item th">' + (o.badge ? '<span class="th-b" style="width:' + o.badge + 'px"></span>' : '') + '<span class="grow"><b>' + esc(nom) + '</b><span>' + esc(detail) + '</span></span>' +
      (o.val ? '<span class="val">' + esc(o.val) + '</span>' : '') + (o.droite ? '<span class="droite">' + esc(o.droite) + '</span>' : '') + (o.pill ? '<span class="pill">' + esc(o.pill) + '</span>' : '') + (o.chev === 0 ? '' : '<span class="chev"></span>') + '</div>';
  };
  /* Une liste dans son cadre */
  ui.box = function (rows, th) { return '<div class="card"><div class="list plat">' + (th || '') + (typeof rows === 'string' ? rows : rows.join('')) + '</div></div>'; };
  /* Les périodes des fenêtres de détail et de la page Dépenses : aujourd'hui, cette semaine (depuis lundi), ce mois, cette année, tout */
  ui.PERIODS = ["Aujourd'hui", 'Cette semaine', 'Ce mois', 'Cette année', 'Tout'];
  ui.since = function (p) {
    if (p === 0) return U.startOfDay(Date.now());
    var d = new Date(U.startOfDay(Date.now()));
    if (p === 1) { d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); }
    if (p === 2) { d.setDate(1); return d.getTime(); }
    if (p === 3) { d.setMonth(0, 1); return d.getTime(); }
    return 0;
  };
  /* Le détail d'une case : une fenêtre, à droite sur toute la hauteur sur ordinateur.
     lines = [[nom, valeur, couleur, page à ouvrir, groupe, montant, date]] ou du HTML.
     Toutes les fenêtres de détail se lisent de la même façon (v37) : des lignes courtes (un nom et son total) ; on touche une ligne, elle s'ouvre
     sur place et montre son détail ; rien n'est ouvert d'avance. Une ligne qui a un groupe (5e case) est rangée sous la ligne de ce groupe.
     o.per : les périodes en haut (o.per0 = celle du départ) : chaque ligne donne alors son montant (6e case) et sa date (7e) ; le chiffre du haut est recompté.
     o.groupTotal : { groupe: montant } quand le total d'un groupe n'est pas la somme de ses lignes ; o.money(n) : comment écrire un total ;
     o.count : le chiffre du haut est le nombre de lignes ; o.gtr : les noms des groupes se traduisent (catégories), sinon ce sont des noms propres. */
  ui.detail = function (title, value, color, lines, note, o) {
    o = o || {};
    var per = o.per0 == null ? 4 : o.per0, fmt = o.money || function (n) { return G.cash(n); };
    var sh = ui.sheet(title, ''); sh.el.classList.add('side');
    function row(l) {
      return l[3] ? '<button type="button" class="kv dt-l" data-dgo="' + esc(l[3]) + '"><span>' + esc(l[0]) + '</span><b' + (l[2] ? ' style="color:' + l[2] + '"' : '') + '>' + esc(l[1]) + '</b></button>' : ui.kv(l[0], l[1], { color: l[2] });
    }
    function paint() {
      var h = '', L = lines, val = value;
      if (typeof lines !== 'string' && o.per) {
        var since = ui.since(per), sum = 0;
        L = lines.filter(function (l) { return since === 0 || num(l[6]) >= since; });
        L.forEach(function (l) { sum += +l[5] || 0; });
        val = o.count ? String(L.length) : fmt(sum);
        h += '<div class="tabs petits dt-per">' + ui.PERIODS.map(function (x, i) { return '<button type="button" class="tab' + (i === per ? ' on' : '') + '" data-fp="' + i + '">' + esc(x) + '</button>'; }).join('') + '</div>';
      }
      h += '<div class="dt-top"><small>' + esc(title) + '</small><div class="dt-v"' + (color ? ' style="color:' + color + '"' : '') + '>' + esc(val) + '</div>' + (note ? '<p class="small muted">' + esc(note) + '</p>' : '') + '</div>';
      if (typeof lines === 'string') h += lines;
      else if (!L.length) h += '<p class="muted">Rien à montrer pour l\'instant.</p>';
      else if (L.some(function (l) { return l[4] != null && l[4] !== ''; })) {
        var gk = [], gs = {}, gl = {}, solo = [];
        L.forEach(function (l) {
          if (l[4] == null || l[4] === '') { solo.push(l); return; }
          var g = String(l[4]); if (!(g in gl)) { gk.push(g); gl[g] = []; gs[g] = 0; }
          gl[g].push(l); gs[g] += +l[5] || 0;
        });
        if (o.groupTotal) gk.forEach(function (g) { if (g in o.groupTotal) gs[g] = o.groupTotal[g]; });
        gk.sort(function (x, y) { return Math.abs(gs[y]) - Math.abs(gs[x]); });
        if (gk.length > 5) h += '<input type="search" class="dt-q" placeholder="Chercher dans cette liste" aria-label="Chercher dans cette liste">';
        h += gk.map(function (g) {
          var c = o.gcolor || gl[g][0][2] || '';
          return '<details class="dt-ca dt-g"><summary class="dt-sum"><span class="grow"><b' + (o.gtr ? '' : ' data-notr') + '>' + esc(g) + '</b></span><b class="dt-ft"' + (c ? ' style="color:' + c + '"' : '') + '>' + esc(fmt(gs[g])) +
            '</b><span class="dt-ch">›</span></summary><div class="dt-list">' + gl[g].map(row).join('') + '</div></details>';
        }).join('') + (solo.length ? '<div class="dt-list dt-solo">' + solo.map(row).join('') + '</div>' : '') +
          '<p class="small muted dt-n">' + esc(gk.length + (gk.length > 1 ? ' lignes' : ' ligne')) + '</p>';
      } else {
        if (L.length > 5) h += '<input type="search" class="dt-q" placeholder="Chercher dans cette liste" aria-label="Chercher dans cette liste">';
        h += '<div class="dt-list">' + L.map(row).join('') + '</div><p class="small muted dt-n">' + esc(L.length + (L.length > 1 ? ' lignes' : ' ligne')) + '</p>';
      }
      sh.body.innerHTML = h;
    }
    sh.body.addEventListener('input', function (e) {
      var q = e.target; if (!q.classList || !q.classList.contains('dt-q')) return;
      var v = q.value.toLowerCase();
      [].forEach.call(sh.body.querySelectorAll('details.dt-g, .dt-list:not(details .dt-list) > .kv'), function (r) { r.hidden = v !== '' && r.textContent.toLowerCase().indexOf(v) < 0; });
    });
    /* une ligne touchée : la fenêtre se ferme d'abord (Retour), puis sa page s'ouvre ; le Retour de cette page ramène à la page d'avant */
    sh.body.addEventListener('click', function (e) {
      var p = o.per && e.target.closest('[data-fp]');
      if (p) { per = +p.getAttribute('data-fp'); paint(); return; }
      var b = e.target.closest('[data-dgo]'); if (!b) return;
      var to = b.getAttribute('data-dgo'); sh.after = function () { G.go(to); }; sh.close();
    });
    paint();
    return sh;
  };

  /* Photo d'un reçu dans une fiche (addPhotoPicker) : réduite à 1280 px et à 380 Ko au plus, comme Photos.encode() de l'application. */
  ui.photoPicker = function (title, text) {
    return '<div class="field"><span>' + esc(title) + '</span><div class="row2 haut"><label class="btn">Prendre une photo<input type="file" accept="image/*" capture="environment" hidden data-photo-in></label>' +
      '<label class="btn ghost">Galerie<input type="file" accept="image/*" hidden data-photo-in></label></div><p class="small muted" data-photo-label>' + esc(text || "Aucune photo pour l'instant.") + '</p><img class="photo-prev" alt="" data-photo-prev hidden></div>';
  };
  /* Un logo propre (v53) : souvent l'entreprise donne une photo ou une capture d'écran. Le fond clair (blanc ou un peu gris) devient blanc, un petit morceau étranger resté
     au bord de l'image est enlevé, puis tout le vide autour du dessin est coupé. Rend un canvas, ou null (image illisible). Un logo qui a son propre fond de couleur reste comme il est. */
  function cleanLogo(im) {
    var W = im.naturalWidth, H = im.naturalHeight, z = Math.min(1, 500 / Math.max(W, H)), w = Math.max(1, Math.round(W * z)), h = Math.max(1, Math.round(H * z)), n = w * h;
    function cv(cw, ch) { var c = document.createElement('canvas'); c.width = cw; c.height = ch; var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cw, ch); return g; }
    var g = cv(w, h); g.drawImage(im, 0, 0, w, h);
    var d = g.getImageData(0, 0, w, h).data, i, k, x, y, ring = [];
    /* le fond : la couleur la plus courante du bord de l'image, si elle est claire */
    for (i = 0; i < n; i++) { x = i % w; y = (i - x) / w; if (x < 2 || y < 2 || x >= w - 2 || y >= h - 2) ring.push(i * 4); }
    var light = ring.filter(function (q) { return Math.min(d[q], d[q + 1], d[q + 2]) >= 200; }), bg = [255, 255, 255];
    var net = light.length > ring.length * 0.6;
    if (net) for (k = 0; k < 3; k++) { var v = light.map(function (q) { return d[q + k]; }).sort(function (a, b) { return a - b; }); bg[k] = Math.max(200, v[v.length >> 1]); }
    var gain = bg.map(function (b) { return 255 / b; });
    function ink(a, q) { return 255 - Math.min(a[q] * gain[0], a[q + 1] * gain[1], a[q + 2] * gain[2]); }
    /* les morceaux du dessin (pixels qui se touchent) */
    var own = new Int32Array(n), pile = [], P = [null];
    for (i = 0; i < n; i++) {
      if (own[i] || ink(d, i * 4) < 26) continue;
      var c = { n: 0, x0: w, y0: h, x1: -1, y1: -1 }, id = P.length; P.push(c); own[i] = id; pile.push(i);
      while (pile.length) {
        var p = pile.pop(), px = p % w, py = (p - px) / w; c.n++;
        if (px < c.x0) c.x0 = px; if (px > c.x1) c.x1 = px; if (py < c.y0) c.y0 = py; if (py > c.y1) c.y1 = py;
        for (y = Math.max(0, py - 1); y <= Math.min(h - 1, py + 1); y++) for (x = Math.max(0, px - 1); x <= Math.min(w - 1, px + 1); x++) { k = y * w + x; if (!own[k] && ink(d, k * 4) >= 26) { own[k] = id; pile.push(k); } }
      }
    }
    P.shift(); P = P.filter(function (c) { return c.n > 2; });
    if (!P.length) return null;
    function box(L) { return L.reduce(function (b, c) { return { x0: Math.min(b.x0, c.x0), y0: Math.min(b.y0, c.y0), x1: Math.max(b.x1, c.x1), y1: Math.max(b.y1, c.y1) }; }, { x0: w, y0: h, x1: -1, y1: -1 }); }
    function area(b) { return (b.x1 - b.x0 + 1) * (b.y1 - b.y0 + 1); }
    var all = P.reduce(function (t, c) { return t + c.n; }, 0), gone = [];
    /* étranger : collé au bord de l'image, minuscule, et le dessin prend moins de place sans lui */
    if (net) P.slice().forEach(function (c) {
      if (!(c.x0 <= 1 || c.y0 <= 1 || c.x1 >= w - 2 || c.y1 >= h - 2) || c.n > all * 0.03) return;
      var rest = P.filter(function (o) { return o !== c; });
      if (rest.length && area(box(rest)) <= area(box(P)) * 0.95) { P = rest; gone.push(c); }
    });
    var b = box(P), m = Math.round(Math.max(b.x1 - b.x0, b.y1 - b.y0) * 0.01) + 1;
    if (!net) { b = { x0: 0, y0: 0, x1: w - 1, y1: h - 1 }; m = 0; }
    var X = Math.floor(Math.max(0, b.x0 - m) / z), Y = Math.floor(Math.max(0, b.y0 - m) / z), CW = Math.min(W - X, Math.ceil((Math.min(w, b.x1 + 1 + m)) / z) - X), CH = Math.min(H - Y, Math.ceil((Math.min(h, b.y1 + 1 + m)) / z) - Y);
    g = cv(CW, CH); g.drawImage(im, X, Y, CW, CH, 0, 0, CW, CH);
    if (net) {
      g.fillStyle = 'rgb(' + bg.join(',') + ')';
      gone.forEach(function (c) { g.fillRect((c.x0 - 3) / z - X, (c.y0 - 3) / z - Y, (c.x1 - c.x0 + 7) / z, (c.y1 - c.y0 + 7) / z); });
      var D = g.getImageData(0, 0, CW, CH), a = D.data;
      for (i = 0; i < a.length; i += 4) { if (ink(a, i) < 12) { a[i] = a[i + 1] = a[i + 2] = 255; continue; } for (k = 0; k < 3; k++) a[i + k] = Math.min(255, a[i + k] * gain[k]); }
      g.putImageData(D, 0, 0);
    }
    return g.canvas;
  }
  /* logo : l'image est d'abord nettoyée et coupée au ras du dessin (cleanLogo) */
  function encodePhoto(file, maxPx, maxBytes, logo) {
    return new Promise(function (ok, ko) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        try {
          var src = (logo && cleanLogo(im)) || im, iw = src.naturalWidth || src.width, ih = src.naturalHeight || src.height;
          var sc = Math.min(1, maxPx / Math.max(iw, ih)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(iw * sc)); c.height = Math.max(1, Math.round(ih * sc));
          var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0, c.width, c.height);
          var q = logo ? 85 : 70, b64;
          for (;;) { b64 = c.toDataURL('image/jpeg', q / 100).replace(/^data:[^,]*,/, ''); if (b64.length * 3 / 4 <= maxBytes || q <= 30) break; q -= 10; }
          URL.revokeObjectURL(url); ok(b64);
        } catch (e) { URL.revokeObjectURL(url); ko(e); }
      };
      im.onerror = function () { URL.revokeObjectURL(url); ko(new Error('Image illisible')); };
      im.src = url;
    });
  }
  G.encodePhoto = encodePhoto;
  /* Branche les deux touches photo d'une fenêtre ; la photo choisie est dans sh.photo (JPEG en base64).
     Deux photos dans la même fenêtre (reçu et pompe) : root = la zone de la photo, name = où la garder (sh[name]). */
  ui.photoWire = function (sh, root, name) {
    root = root || sh.body; name = name || 'photo'; sh[name] = null;
    var lbl = root.querySelector('[data-photo-label]'), prev = root.querySelector('[data-photo-prev]');
    Array.prototype.forEach.call(root.querySelectorAll('[data-photo-in]'), function (inp) {
      inp.onchange = function () {
        var f = inp.files && inp.files[0]; if (!f) return;
        if (lbl) lbl.textContent = I.t('Préparation de la photo…');
        encodePhoto(f, 1280, 380000).then(function (b64) {
          sh[name] = b64;
          if (lbl) { lbl.textContent = I.t('Photo prête (' + Math.floor(b64.length * 3 / 4 / 1024) + " Ko). Elle sera envoyée à l'enregistrement."); lbl.style.color = '#047857'; }
          if (prev) { prev.src = 'data:image/jpeg;base64,' + b64; prev.hidden = false; }
        }, function () { if (lbl) lbl.textContent = I.t('Image illisible'); });
        inp.value = '';
      };
    });
  };

  /* ---------- WhatsApp (openWaText, shareText, sendFileWhatsApp) ---------- */
  G.shareText = function (text) {
    if (navigator.share) { navigator.share({ text: text }).catch(function () { }); return; }
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
  };
  G.waText = function (rawPhone, text) {
    var phone = rawPhone ? P.waNumber(rawPhone, G.country()) : '';
    if (!phone) { G.shareText(text); return; }
    window.open('https://wa.me/' + phone + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
  };
  /* Photo + message : par le partage de l'appareil quand il sait joindre un fichier ; sinon le message seul part sur WhatsApp. */
  G.sharePhoto = function (photoId, name, text, textAlone, rawPhone) {
    return G.photo(photoId).then(function (src) {
      if (!src) { ui.toast('Photo pas encore envoyée : réessayez avec du réseau.'); return false; }
      try {
        var bin = atob(src.replace(/^data:[^,]*,/, '')), arr = new Uint8Array(bin.length), i;
        for (i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        var file = new File([arr], name, { type: 'image/jpeg' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], text: text, to: rawPhone ? P.waNumber(rawPhone, G.country()) : '' }).catch(function () { }); return true; }
      } catch (e) { }
      ui.toast("Cet appareil ne sait pas joindre la photo : le message part seul.");
      G.waText(rawPhone, textAlone);
      return true;
    }, function (err) { ui.toast('Photo indisponible : ' + (err && err.message || '')); return false; });
  };

  /* Photo en grand */
  ui.photoView = function (id) {
    G.photo(id).then(function (src) {
      if (!src) { ui.toast('Photo en cours de chargement…'); return; }
      ui.sheet('Photo', '<img class="photo-big" alt="" src="' + src + '">');
    }, function () { ui.toast('Photo indisponible.'); });
  };
  function loadPhotos(root) {
    var l = root.querySelectorAll('img[data-photo]');
    Array.prototype.forEach.call(l, function (im) {
      if (im.getAttribute('src')) return;
      G.photo(im.getAttribute('data-photo')).then(function (src) { if (src) im.src = src; }, function () { });
    });
  }

  /* ---------- Connexion ---------- */
  function langChip() { return '<button type="button" class="auth-chip" data-act="lang">' + IC('language', 16) + '<span data-notr>' + esc(I.name()) + '</span></button>'; }
  function showBusy(text) {
    shellOn = false; closeSheets();
    app.innerHTML = '<div class="auth-busy"><div class="spin"></div><div>' + esc(text || 'Chargement…') + '</div></div>';
  }
  function showLogin() {
    shellOn = false; closeSheets(); document.body.classList.remove('menu-on', 'chauf');
    var proofs = [['map', 'Chaque camion suivi en direct'], ['fuel', 'Carburant payé par bon, zéro fraude'], ['receipt', 'Factures PDF en 1 minute']];
    var c = P.byFrenchName(G.loginCountry()) || P.get('SN');
    app.innerHTML = '<div class="auth"><div class="auth-in">' +
      '<div class="auth-top"><img src="img/icon-192.png" alt=""><b>Gestion Transport Pro</b>' +
      '<button type="button" class="auth-chip" data-act="country"><span data-notr>' + P.flag(c[0]) + '</span> <span>' + esc(P.name(c)) + '</span></button>' + langChip() + '</div>' +
      '<h1>Votre flotte, vos chauffeurs, votre argent. Sous contrôle.</h1>' +
      proofs.map(function (p) { return '<div class="auth-pr">' + ui.badge(p[0], '#111827', '#F59E0B', 34) + '<span>' + esc(p[1]) + '</span></div>'; }).join('') +
      '<form class="card" id="fLogin" autocomplete="on"><h2>J\'ai déjà un compte</h2>' +
      '<div class="small muted" style="padding:0 0 8px">PDG ou gestionnaire : votre e-mail. Chauffeur : votre numéro de téléphone.</div>' +
      '<label class="field"><input class="input" id="lId" name="username" type="text" inputmode="email" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="E-mail ou téléphone"></label>' +
      '<label class="field"><input class="input" id="lPw" name="password" type="password" autocomplete="current-password" placeholder="Mot de passe ou code"></label>' +
      '<label class="check"><input type="checkbox" id="lKeep"' + (G.prefs.get('remember', '1') !== '0' ? ' checked' : '') + '><span>Se souvenir de moi</span></label>' +
      '<button type="submit" class="btn full">Se connecter</button>' +
      '<button type="button" class="link" data-act="forgot">Mot de passe oublié ?</button></form>' +
      '<button type="button" class="btn amber full" data-act="signup">Essayer gratuitement ' + G.TRIAL_DAYS + ' jours</button>' +
      '<div class="small" style="color:#C7D2FE;text-align:center;padding:8px 0 0">Sans carte bancaire · ' + P.AF.length + ' pays · ' + I.CODES.length + ' langues</div>' +
      '<button type="button" class="link blanc" data-act="join">J\'ai un code d\'accès</button>' +
      (G.install && G.install.can() ? '<button type="button" class="link blanc" data-act="install">Installer le logiciel</button>' : '') +
      (G.install && G.install.ios ? '' : '<div class="small" style="color:#C7D2FE;text-align:center;padding:10px 0 0">Chauffeur avec un téléphone Android : prenez l\'application, elle suit le trajet même écran éteint.</div>' +
        '<a class="link blanc" target="_blank" rel="noopener" href="' + esc(G.appPage()) + '">Télécharger l\'application</a>') +
      '<div class="small" style="color:#C7D2FE;text-align:center;padding:6px 0 0">Version ' + esc(APP_V) + '</div>' +
      '</div></div>';
    acts = {
      lang: chooseLanguage,
      country: chooseLoginCountry,
      signup: showSignup,
      join: function () { showJoin(''); },
      forgot: function () {
        var raw = document.getElementById('lId').value.trim();
        if (!raw) { ui.toast("Écrivez d'abord votre e-mail."); return; }
        if (raw.indexOf('@') < 0) { driverForgot(raw); return; }
        G.resetPassword(raw).then(function () { ui.alert('E-mail envoyé', 'Un lien pour changer le mot de passe a été envoyé à ' + raw + '.'); },
          function (err) { ui.alert('Erreur', G.authError(err)); });
      }
    };
    document.getElementById('fLogin').onsubmit = function (e) {
      e.preventDefault();
      var raw = document.getElementById('lId').value.trim(), pw = document.getElementById('lPw').value, keep = document.getElementById('lKeep').checked;
      if (!G.toEmail(raw) || !pw) { ui.toast('Remplissez les deux champs.'); return; }
      G.prefs.set('remember', keep ? '1' : '0');
      showBusy('Connexion…');
      G.signIn(raw, pw, keep).then(null, function (err) { showLogin(); document.getElementById('lId').value = raw; ui.alert('Connexion impossible', G.authError(err)); });
    };
  }
  /* Chauffeur : « Code secret oublié ? » (driverForgot de l'application) : la demande arrive chez le PDG et les gestionnaires */
  function driverForgot(raw) {
    var k = G.phoneKey(raw);
    if (k.length < 9) { ui.toast("Écrivez d'abord votre numéro de téléphone."); return; }
    function back(f) { showLogin(); document.getElementById('lId').value = raw; f(); }
    showBusy('Vérification…');
    G.resetGet(k).then(function (d) {
      var st = str(d.status), DAY = 86400000;
      back(function () {
        if (st === 'retire') { ui.alert('Accès retiré', 'Votre accès a été retiré. Contactez votre PDG.'); return; }
        if (st === 'envoye' && Date.now() - num(d.decidedAt) < DAY) { ui.alert('Code envoyé', "Votre PDG vous a envoyé un code par WhatsApp. Touchez « J'ai un code d'accès » et écrivez-le, puis choisissez un nouveau code secret."); return; }
        if (st === 'demande' && Date.now() - num(d.createdAt) < DAY) { ui.alert('Demande déjà envoyée', 'Votre PDG ou votre gestionnaire va vous envoyer un nouveau code par WhatsApp.'); return; }
        ui.confirm('Code secret oublié ?', 'Une demande sera envoyée à votre PDG et à vos gestionnaires. Ils vous enverront un nouveau code par WhatsApp.', 'OK', function () {
          G.resetAsk(k).then(function () { ui.alert('Demande envoyée', "Votre PDG va vous envoyer un code. Si votre numéro n'est pas enregistré dans l'entreprise, contactez-le directement."); },
            function (err) { ui.alert('Demande impossible', err && err.message || ''); });
        });
      });
    }, function (err) { back(function () { ui.alert('Erreur', 'Vérifiez la connexion Internet.\n\n' + (err && err.message || '')); }); });
  }
  function authPage(inner) {
    shellOn = false; closeSheets(); document.body.classList.remove('menu-on');
    app.innerHTML = '<div class="auth"><div class="auth-in"><div class="auth-top"><img src="img/icon-192.png" alt=""><b>Gestion Transport Pro</b>' + langChip() + '</div>' + inner + '</div></div>';
    window.scrollTo(0, 0);
  }
  function inp(id, type, hint, o) {
    o = o || {};
    return '<label class="field"><input class="input" id="' + id + '" type="' + type + '"' + (o.auto ? ' autocomplete="' + o.auto + '"' : ' autocomplete="off"') + (o.cap ? ' autocapitalize="' + o.cap + '"' : ' autocapitalize="none"') +
      ' spellcheck="false" placeholder="' + esc(hint) + '" value="' + esc(o.value || '') + '"></label>';
  }
  function val(id) { var e = document.getElementById(id); return e ? e.value : ''; }
  /* Créer mon entreprise (showSignup) : le pays d'abord, il fixe la monnaie et les exemples */
  function showSignup(keep) {
    keep = keep || {};
    var c = P.byFrenchName(G.loginCountry()) || P.get('SN');
    authPage('<form class="card" id="fSign" autocomplete="on"><h2>Créer mon entreprise</h2>' +
      '<div class="small muted" style="padding:0 0 10px">Vous serez le PDG du compte : vous invitez votre équipe et gardez le contrôle. ' + G.TRIAL_DAYS + " jours d'essai gratuit.</div>" +
      '<div class="field"><span>Pays de l\'entreprise</span><button type="button" class="choisir" data-act="signCountry" data-notr>' + P.flag(c[0]) + '  ' + esc(P.name(c)) + '</button></div>' +
      inp('sCo', 'text', "Nom de l'entreprise", { cap: 'words', value: keep.company, auto: 'organization' }) + inp('sName', 'text', 'Votre nom complet', { cap: 'words', value: keep.name, auto: 'name' }) +
      inp('sTel', 'tel', 'Téléphone', { value: keep.phone, auto: 'tel' }) + inp('sMail', 'email', 'Adresse e-mail', { value: keep.email, auto: 'username' }) +
      inp('sPw', 'password', 'Mot de passe (8 caractères minimum)', { auto: 'new-password' }) +
      '<button type="submit" class="btn full">Créer le compte</button></form>' +
      '<button type="button" class="btn sombre full" data-act="login">J\'ai déjà un compte</button>');
    function read() { return { company: val('sCo').trim(), name: val('sName').trim(), phone: val('sTel').trim(), email: val('sMail').trim() }; }
    acts = { lang: chooseLanguage, login: showLogin,
      signCountry: function () {
        var k = read();
        G.pickAfricaCountry("Pays de l'entreprise", G.loginCountry(), function (v) { G.prefs.set('login_country', v); showSignup(k); });
      } };
    document.getElementById('fSign').onsubmit = function (e) {
      e.preventDefault();
      var o = read(), pw = val('sPw');
      if (o.company === '' || o.name === '' || o.email.indexOf('@') < 0) { ui.toast("Remplissez l'entreprise, le nom et l'e-mail."); return; }
      if (pw.length < 8) { ui.toast('Le mot de passe doit avoir au moins 8 caractères.'); return; }
      o.pw = pw; o.country = G.loginCountry();
      showBusy('Création du compte…');
      G.signUp(o).then(null, function (err) {
        if (err && err.company) { showLogin(); ui.alert('Erreur', "Le compte a été créé mais l'entreprise n'a pas pu être enregistrée.\n\n" + err.message); return; }
        showSignup(o); ui.alert('Inscription impossible', G.authError(err));
      });
    };
  }
  /* Entrer avec le code d'accès donné par le PDG (showJoin) */
  function showJoin(code0) {
    authPage('<form class="card" id="fJoin"><h2>Code d\'accès</h2><div class="small muted" style="padding:0 0 10px">Écrivez le code reçu de votre PDG (8 caractères).</div>' +
      inp('jCode', 'text', 'Ex. K7PM-3XQA', { cap: 'characters', value: code0 }) +
      '<button type="button" class="btn amber full" data-act="paste">Coller le code</button><button type="submit" class="btn full sous">Vérifier le code</button></form>' +
      (G.install && G.install.ios && G.install.can() ? '<div class="card"><b>Sur iPhone</b><p class="small muted">Mettez d\'abord le logiciel sur votre écran d\'accueil, puis entrez le code en ouvrant son icône : vous resterez connecté.</p><button type="button" class="btn ghost full" data-act="install">Installer le logiciel</button></div>' : '') +
      '<button type="button" class="btn sombre full" data-act="login">Retour</button>');
    var box = document.getElementById('jCode');
    /* On peut coller tout le message WhatsApp : seul le code est gardé. */
    box.oninput = function () { if (box.value.length <= 12) return; var k = G.extractInviteCode(box.value); if (k) box.value = G.fmtCode(k); };
    acts = { lang: chooseLanguage, login: showLogin,
      paste: function () {
        var none = function () { ui.alert('Aucun code trouvé', 'Dans WhatsApp, appuyez longuement sur le message du code, touchez Copier, puis revenez toucher « Coller le code ».'); };
        if (!navigator.clipboard || !navigator.clipboard.readText) { none(); return; }
        navigator.clipboard.readText().then(function (t) { var k = G.extractInviteCode(t); if (!k) { none(); return; } box.value = G.fmtCode(k); }, none);
      } };
    document.getElementById('fJoin').onsubmit = function (e) {
      e.preventDefault();
      var k0 = G.extractInviteCode(box.value), c = k0 || box.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (c.length !== 8) { ui.toast('Le code a 8 caractères.'); return; }
      showBusy('Vérification du code…');
      G.inviteGet(c).then(function (inv) {
        if (!inv) { showJoin(G.fmtCode(c)); ui.alert('Code invalide', "Ce code n'existe pas, a déjà servi ou a expiré. Demandez un nouveau code à votre PDG."); return; }
        showJoinAccount(c, inv, {});
      }, function (err) { showJoin(G.fmtCode(c)); ui.alert('Erreur', 'Vérifiez la connexion Internet.\n\n' + (err && err.message || '')); });
    };
  }
  function showJoinAccount(code, inv, keep) {
    var drv = str(inv.role) === 'chauffeur';
    if (drv) authPage('<form class="card" id="fAcc" autocomplete="on"><h2 data-notr>' + esc(str(inv.companyName)) + '</h2><div class="small fort" style="color:#047857;padding:0 0 10px">' + esc('Accès chauffeur pour ') + '<span data-notr>' + esc(str(inv.driverName)) + '</span></div>' +
      (/Android/.test(navigator.userAgent) ? '<p class="small muted">Votre téléphone est un Android : prenez plutôt l\'application, elle suit le trajet même écran éteint. Ce code y marche aussi. <a href="' + esc(G.appPage()) + '">Télécharger l\'application</a></p>' : '') +
      '<div class="field"><span>Nom</span></div>' + inp('aName', 'text', 'Votre nom complet', { cap: 'words', value: keep.name != null ? keep.name : str(inv.driverName), auto: 'name' }) +
      '<div class="field"><span>Téléphone (servira pour se connecter)</span></div>' + inp('aMail', 'tel', 'Votre numéro de téléphone', { value: keep.email != null ? keep.email : str(inv.driverPhone), auto: 'username' }) +
      '<div class="field"><span>Code secret</span></div>' + inp('aPw', 'password', 'Choisissez un code secret (6 chiffres)', { auto: 'new-password' }) +
      '<button type="submit" class="btn full">Créer mon accès</button><p class="small muted">Pour vous connecter plus tard : votre numéro de téléphone et ce code secret.</p></form><button type="button" class="btn sombre full" data-act="login">Retour</button>');
    else authPage('<form class="card" id="fAcc" autocomplete="on"><h2 data-notr>' + esc(str(inv.companyName)) + '</h2><div class="small fort" style="color:#047857;padding:0 0 10px">' + esc('Accès ' + G.roleLabel(str(inv.role))) + '</div>' +
      '<div class="field"><span>Nom</span></div>' + inp('aName', 'text', 'Votre nom complet', { cap: 'words', value: keep.name, auto: 'name' }) +
      '<div class="field"><span>E-mail</span></div>' + inp('aMail', 'email', 'Votre adresse e-mail', { value: keep.email, auto: 'username' }) +
      '<div class="field"><span>Mot de passe</span></div>' + inp('aPw', 'password', 'Mot de passe (8 caractères minimum)', { auto: 'new-password' }) +
      '<button type="submit" class="btn full">Créer mon accès</button></form><button type="button" class="btn sombre full" data-act="login">Retour</button>');
    acts = { lang: chooseLanguage, login: showLogin };
    if (drv) document.getElementById('aPw').setAttribute('inputmode', 'numeric');
    document.getElementById('fAcc').onsubmit = function (e) {
      e.preventDefault();
      var n = val('aName').trim(), email = val('aMail').trim(), pw = val('aPw');
      if (n === '' || (drv ? G.phoneKey(email).length < 9 : email.indexOf('@') < 0)) { ui.toast('Remplissez tous les champs.'); return; }
      if (pw.length < (drv ? 6 : 8)) { ui.toast(drv ? 'Le code secret doit avoir 6 chiffres.' : 'Le mot de passe doit avoir 8 caractères.'); return; }
      showBusy("Création de l'accès…");
      G.joinWithCode(code, inv, n, email, pw).then(null, function (err) {
        if (err && err.refused) { showLogin(); ui.alert('Accès refusé', "Le code n'est plus valable. Demandez un nouveau code.\n\n" + err.message); return; }
        showJoinAccount(code, inv, { name: n, email: email });
        if (err && err.exists) ui.alert('Compte déjà existant', "Cette adresse a déjà un compte. Écrivez l'ancien mot de passe.");
        else ui.alert('Impossible', G.authError(err));
      });
    };
  }
  function chooseLoginCountry() {
    var curC = G.loginCountry();
    var opts = P.AF.slice().sort(function (a, b) { return P.name(P.get(a[1]) || [0, 0, 0, a[0]]).localeCompare(P.name(P.get(b[1]) || [0, 0, 0, b[0]])); }).map(function (c) {
      var k = P.get(c[1]);
      return { label: P.flag(c[1]) + '  ' + (k ? P.name(k) : c[0]), value: c[0], on: c[0] === curC, find: P.searchText(c) };
    });
    ui.choose('Votre pays', opts, function (v) { G.prefs.set('login_country', v); showLogin(); }, true);
  }
  function chooseLanguage() {
    var hello = { fr: 'Bonjour', en: 'Hello', es: 'Hola', pt: 'Olá', ar: 'مرحبا' };
    var opts = I.CODES.map(function (c, i) { return { label: I.NAMES[i], sub: hello[c], value: c, on: c === I.lang }; });
    var sh = ui.choose('Langue', opts, function (v) { I.set(v).then(function () { if (shellOn) { buildShell(); render(); } else if (!S.uid) showLogin(); }); });
    sh.el.setAttribute('data-notr', '');
  }
  G.chooseLanguage = chooseLanguage;
  /* la page du site : l'application Android, le programme Windows et les étapes sur iPhone (v58) */
  G.appPage = function () { return 'https://saloumuniversservices-groupe.com/transport' + (I.lang && I.lang !== 'fr' ? '?l=' + I.lang : ''); };
  /* Le programme Windows (outils/windows), sur le site : toujours la même adresse, le fichier est remplacé à chaque version. */
  G.winFile = 'https://saloumuniversservices-groupe.com/app/gestion-transport-pro-windows.exe';
  /* ---------- Charpente ---------- */
  function buildShell() {
    shellOn = true; document.body.classList.toggle('chauf', G.is.driver());   /* le chauffeur (js/chauffeur.js) : ses pages, sans menu */
    app.innerHTML = '<div id="voile"></div><aside id="menu" aria-label="Menu"></aside><div id="main"><header id="top"></header><div id="sync" hidden></div><main id="content"></main></div>';
    document.getElementById('voile').onclick = closeMenu;
  }
  function openMenu() { document.body.classList.add('menu-on'); menuPlace(); }
  function closeMenu() { document.body.classList.remove('menu-on'); }
  function closeSheets() { while (sheets.length) drop(sheets[sheets.length - 1]); }

  function mItem(icon, label, badge, on, go, extra) {
    return '<button type="button" class="m-item' + (on ? ' on' : '') + '"' + (go ? ' data-go="' + esc(go) + '"' : '') + (extra || '') + '>' + IC(icon, 22) + '<span class="grow">' + esc(label) + '</span>' +
      (badge ? '<span class="m-badge">' + esc(badge) + '</span>' : '') + '</button>';
  }
  function mGroup(key, icon, label, on, subs, badge) {
    var open = menuPick && menuPick.p === menuPage() ? menuPick.g === key : on, pg = cur.screen + (cur.arg ? '/' + cur.arg : '');
    function here(to) { return on && (to === pg || to === pg + '/0' || pg.indexOf(to + '/') === 0); }   /* la sous-rubrique de la page ouverte */
    menuSubs[key] = subs.map(function (s) { return '<button type="button" class="m-item m-sub' + (!s[2] && here(s[1]) ? ' on' : '') + '"' + (s[2] ? ' data-act="' + s[2] + '"' : ' data-go="' + esc(s[1]) + '"') + '><span class="grow">' + esc(s[0]) + '</span>' + (s[3] ? '<span class="m-badge">' + esc(String(s[3])) + '</span>' : '') + '</button>'; }).join('');
    return '<div class="m-grp' + (open ? ' open' : '') + '"><button type="button" class="m-item' + (on ? ' on' : '') + '" data-grp="' + key + '" aria-expanded="' + (open ? 'true' : 'false') + '">' + IC(icon, 22) + '<span class="grow">' + esc(label) + '</span>' + (badge ? '<span class="m-badge">' + esc(String(badge)) + '</span>' : '') + IC('chevron', 18, 'm-chev') + '</button>' +
      (open ? '<div class="m-kids">' + menuSubs[key] + '</div>' : '') + '</div>';
  }
  /* La rubrique dépliée remonte en haut du menu, son nom d'abord et toutes ses lignes dessous, et elle y reste (v40).
     Déjà tout en haut (Voyages, juste sous Accueil) : elle ne bouge pas. ms = durée du glissement (rien = tout de suite). */
  function menuUp(l, g, ms) {
    var t0 = Date.now(), stop = false;
    function top() { return g.getBoundingClientRect().top - l.getBoundingClientRect().top; }
    var y0 = top(), y1 = y0 + l.scrollTop <= 75 ? y0 + l.scrollTop : 8;
    if (!ms) { l.scrollTop += y0 - y1; return; }
    function halt() { stop = true; }
    l.addEventListener('wheel', halt, { passive: true }); l.addEventListener('touchstart', halt, { passive: true });
    (function step() {
      if (stop || !document.body.contains(l)) return;
      var k = Math.min(1, (Date.now() - t0) / ms), e = 1 - (1 - k) * (1 - k);
      l.scrollTop += top() - (y0 + (y1 - y0) * e);
      if (k < 1) requestAnimationFrame(step);
      else { l.removeEventListener('wheel', halt); l.removeEventListener('touchstart', halt); }
    })();
  }
  /* Une autre page, ou le menu du téléphone qui s'ouvre : la rubrique dépliée est montrée tout de suite */
  function menuPlace() {
    var l = document.querySelector('#menu .m-list'); if (!l) return;
    var g = l.querySelector('.m-grp.open');
    if (g) { menuUp(l, g); return; }
    g = l.querySelector('.m-item.on'); if (!g) return;
    var a = g.getBoundingClientRect(), r = l.getBoundingClientRect();
    if (a.top < r.top || a.bottom > r.bottom) menuUp(l, g);
  }
  /* Une rubrique touchée : elle se déplie en glissant, celle qui était ouverte se referme ; touchée de nouveau, elle se referme */
  function menuTap(g) {
    var key = g.getAttribute('data-grp'), on = g.getAttribute('aria-expanded') !== 'true', l = g.closest('.m-list');
    /* menu plié (seulement les icônes) : il se déplie d'abord, avec cette rubrique ouverte */
    if (G.bar.folded()) { on = true; menuPick = { p: menuPage(), g: key }; G.bar.setFold(false); buildMenu(); menuPlace(); return; }
    menuPick = { p: menuPage(), g: on ? key : '' };
    if (!l) { buildMenu(); return; }
    [].forEach.call(l.querySelectorAll('.m-grp.open'), function (o) {
      var k = o.querySelector('.m-kids'); o.classList.remove('open'); o.firstChild.setAttribute('aria-expanded', 'false');
      if (!k) return;
      k.style.maxHeight = k.scrollHeight + 'px'; k.offsetHeight; k.style.maxHeight = '0';
      setTimeout(function () { if (k.parentNode) k.parentNode.removeChild(k); }, 230);
    });
    if (!on) return;
    var box = g.parentNode, n = document.createElement('div');
    n.className = 'm-kids'; n.innerHTML = menuSubs[key] || ''; I.tree(n); n.style.maxHeight = '0';
    g.setAttribute('aria-expanded', 'true'); box.classList.add('open'); box.appendChild(n);
    n.offsetHeight; n.style.maxHeight = n.scrollHeight + 'px';
    setTimeout(function () { n.style.maxHeight = ''; }, 250);
    menuUp(l, box, 300);
  }
  /* La hauteur du bloc bleu en haut du menu : le bandeau de l'accueil prend la même (ordinateur, v56) */
  function headSize() { var t = document.querySelector('#menu .m-top'); if (t) document.body.style.setProperty('--m-top', t.offsetHeight + 'px'); }
  window.addEventListener('resize', headSize);
  function buildMenu() {
    var m = document.getElementById('menu'); if (!m || G.is.driver()) return;
    var sc = cur.screen, has = G.has, is = G.is, h = '';
    h += '<div class="m-top">' + G.logoTag('m-logo') + '<b data-notr>' + esc(S.companyName || 'Mon entreprise') + '</b><span>Gestion Transport Pro</span>' +
      '</div><div class="m-list">';   /* la recherche est dans la barre du haut (v50) */
    h += mItem('home', 'Accueil', null, sc === 'home', 'home');
    /* Rangement du 26/12/2026 (le propriétaire : « séparer les factures, les bons de carburant et les dépenses des chauffeurs, revoir les rubriques et les ranger ») */
    var arg0 = String(cur.arg || '').split('/')[0], isInv = sc === 'invoices' || sc === 'invoice' || (sc === 'clients' && arg0 === '2') || (sc === 'compta' && arg0 === '1'), isConso = sc === 'conso' || (sc === 'compta' && arg0 === '6');
    /* Rangement du 27/12/2026 (le propriétaire : « organiser les rubriques pour ne pas mélanger les activités, comme Gestion SU », « Performance doit être sa propre rubrique, Argent doit regrouper comptes, dépenses, salaires ») : une rubrique = une activité, plus de grands titres */
    if (has('voyages') || is.seesAll()) {
      var s = [];
      if (has('voyages') && !is.viewer()) s.push(['+ Nouveau voyage', '', 'tripNew']);
      s.push(['En cours', 'trips/0'], ['Terminés', 'trips/1'], ['Annulés', 'trips/2'], ['Archivés', 'trips/3'], ['Suivi en direct', 'live']);   /* les mêmes onglets que la page (G.tripTabs) */
      h += mGroup('trips', 'route', 'Voyages', sc === 'trips' || sc === 'trip' || sc === 'live', s);
    }
    if (has('clients') || has('compta')) {
      h += mGroup('clients', 'box', 'Clients', (sc === 'clients' || sc === 'client') && !isInv, [['Liste des clients', 'clients/0'], ['Créances', 'clients/1']]);
      h += mItem('receipt', 'Factures', null, isInv, 'invoices');
    }
    var stOk = (has('compta') || is.seesAll()) && G.seesStations(), lowSt = 0;
    if (stOk) {
      var pb = G.canApproveBons() ? C.pendingBons().length : 0;
      S.stations.forEach(function (st) { if (C.stationLow(str(st.id))) lowSt++; });
      h += mGroup('fuel', 'fuel', 'Carburant', sc === 'bons' || isConso, [['Bons de carburant', 'bons']].concat(has('compta') ? [['Consommation', 'conso']] : []), pb);
    }
    var al = C.alerts().length;
    h += mGroup('fleet', 'truck', 'Véhicules', sc === 'trucks' || sc === 'truck' || sc === 'alerts', [['Liste des véhicules', 'trucks'], ['À surveiller', 'alerts']], al);
    h += mItem('person', 'Chauffeurs', null, sc === 'drivers' || sc === 'driverView', 'drivers');
    var isPay = sc === 'salary' || (sc === 'compta' && arg0 === '5');
    if (has('compta')) h += mGroup('compta', 'chart', 'Performance', (sc === 'compta' && !isInv && !isConso && !isPay) || sc === 'month' || sc === 'sum', [['Par mois', 'compta/0'], ['Par chauffeur', 'compta/2'], ['Par véhicule', 'compta/3']]);
    var tv = C.toVerifyCount(), ag = [];
    var rg = G.cpt && G.cpt.sees() ? G.cpt.todo() : 0;
    if (G.cpt && G.cpt.sees()) ag.push(["Comptes de l'entreprise", 'comptes', '', rg]);
    if (stOk) ag.push(['Comptes station', 'stations', '', lowSt]);
    /* une seule ligne « Dépenses » (v38) ; le petit nombre rouge dit combien attendent d'être vérifiées */
    ag.push(['Dépenses', 'activity', '', tv]);
    if (has('compta') && G.canPay()) ag.push(['Salaires', 'compta/5']);
    h += mGroup('money', 'money', 'Argent', sc === 'comptes' || sc === 'compte' || sc === 'stations' || sc === 'station' || sc === 'deposit' || sc === 'activity' || sc === 'expense' || isPay, ag, tv + lowSt + rg);
    if (is.owner() || is.viewer()) h += mGroup('team', 'shield', 'Équipe', sc === 'access' || sc === 'audit', [[is.owner() ? 'Équipe et accès' : 'Sécurité', 'access'], ['Historique des actions', 'audit']]);
    else h += mItem('shield', 'Sécurité', null, sc === 'access', 'access');
    var pr = [];
    if (is.owner()) pr.push(["Infos de l'entreprise", 'settings']);
    if (is.owner() && S.aboReady) pr.push(['Mon abonnement', 'abo']);
    if (has('compta') || is.seesAll()) pr.push(['Saisies annulées', 'trash']);
    pr.push(['Mon compte', '', 'account'], ['Langue', '', 'lang'], ["Guide d'utilisation", 'guide'], ['À propos', 'about']);
    if (S.editor) h += mGroup('abos', 'bank', 'Abonnements', sc === 'abos' || sc === 'aboCo' || (sc === 'aboPay' && S.editor), [['Entreprises', 'abos/0'], ['Paiements', 'abos/1']], S.aboWait.length);   /* l'éditeur seulement */
    h += mGroup('params', 'edit', 'Paramètres', sc === 'settings' || sc === 'abo' || (sc === 'aboPay' && !S.editor) || sc === 'trash' || sc === 'guide' || sc === 'about' || sc === 'privacy', pr);
    h += mItem('logout', 'Se déconnecter', null, false, null, ' data-act="logout"');
    h += '<div class="m-ver">Version ' + esc(APP_V) + '</div></div>';
    var l = m.querySelector('.m-list'), y = l ? l.scrollTop : 0;
    m.innerHTML = h;
    l = m.querySelector('.m-list'); if (l) l.scrollTop = y;
    G.bar.titles();
    headSize();
    var at = menuPage() + (S.editor ? '*' : '') + (logoRaw !== '' ? 'L' : '');   /* la rubrique « Abonnements » et le logo arrivent un peu après le reste du menu */
    if (menuAt !== at) { menuAt = at; menuPlace(); }
  }

  /* Fil d'Ariane affiché au-dessus du titre (comme crumbFor() de l'application) */
  function crumbFor(s) {
    switch (s) {
      case 'trips': case 'trip': return 'Voyages';
      case 'clients': case 'client': return 'Clients';
      case 'activity': return 'Argent › Dépenses';
      case 'expense': return 'Argent › Dépense';
      case 'trucks': case 'truck': return 'Véhicules';
      case 'invoice': case 'invoices': return 'Factures';
      case 'conso': return 'Carburant › Consommation';
      case 'salary': return 'Argent › Salaires';
      case 'month': case 'sum': return 'Performance';
      case 'drivers': case 'driverView': return 'Chauffeurs';
      case 'live': return 'Voyages › Suivi en direct';
      case 'alerts': return 'Véhicules › À surveiller';
      case 'stations': case 'station': case 'deposit': return 'Argent › Comptes station';
      case 'comptes': case 'compte': return "Argent › Comptes de l'entreprise";
      case 'bons': return 'Carburant › Bons de carburant';
      case 'compta': return String(cur.arg || '').split('/')[0] === '5' ? 'Argent › Salaires' : 'Performance';
      case 'trash': return 'Paramètres › Saisies annulées';
      case 'access': return 'Équipe › ' + (G.is.owner() ? 'Équipe et accès' : 'Sécurité');
      case 'audit': return 'Équipe › Historique des actions';
      case 'settings': return "Paramètres › Infos de l'entreprise";
      case 'abo': return 'Paramètres › Mon abonnement';
      case 'abos': case 'aboCo': return 'Abonnements';
      case 'aboPay': return S.editor ? 'Abonnements' : 'Paramètres › Mon abonnement';
      case 'about': case 'privacy': return 'Paramètres › À propos';
      case 'guide': return "Paramètres › Guide d'utilisation";
      default: return null;
    }
  }
  var menuBtn = '<button type="button" class="t-ico t-menu" data-act="menu" aria-label="Menu">' + IC('menu', 24) + '</button>';
  /* L'heure (Dakar ou l'heure de l'appareil), la recherche et le nom du compte, comme dans Gestion SU */
  function clockTxt() { var d = new Date(); function z(n) { return (n < 10 ? '0' : '') + n; } return z(d.getHours()) + '<i>:</i>' + z(d.getMinutes()); }
  function clockHTML() { return '<span class="t-clock" id="tClock" data-notr aria-hidden="true">' + clockTxt() + '</span>'; }
  function whoHTML() { return S.userName ? '<button type="button" class="t-who" data-act="account"><b data-notr>' + esc(S.userName) + '</b><small>' + esc(G.roleLabel(S.role)) + '</small></button>' : ''; }
  var findBtn = '<button type="button" class="t-ico t-find" data-go="search" aria-label="Rechercher">' + IC('search', 22) + '</button>';
  setInterval(function () { var c = document.getElementById('tClock'); if (c) c.innerHTML = clockTxt(); }, 20000);
  /* Barre du haut d'une page : { title, sub, action: { label, act }, back } */
  function setHead(o) {
    var t = document.getElementById('top'); if (!t) return;
    var crumb = crumbFor(cur.screen), key = cur.screen + '/' + cur.arg;
    if (G.is.driver()) {   /* sa mission en haut, le Retour ailleurs ; ni menu ni recherche */
      t.innerHTML = '<div class="t-row"><button type="button" class="t-ico t-back" data-act="back" aria-label="Retour">' + IC('back', 24) + '</button><div class="t-tt"><b>' + esc(o.title) + '</b>' + (o.sub ? '<span>' + esc(o.sub) + '</span>' : '') + '</div></div>';
      return;
    }
    if (G.bar.busy(key)) return;
    t.innerHTML = '<div class="t-row">' + G.bar.foldBtn() + /* toutes les pages ont la flèche Retour (le propriétaire, 27/12/2026) ; les pages du menu gardent aussi les trois traits */
      (o.back ? '' : menuBtn) + '<button type="button" class="t-ico t-back" data-act="back" aria-label="Retour">' + IC('back', 24) + '</button>' +
      '<div class="t-tt">' + (crumb && crumb !== o.title ? '<small>' + esc(crumb) + '</small>' : '') + '<b>' + esc(o.title) + '</b>' + (o.sub ? '<span>' + esc(o.sub) + '</span>' : '') + '</div>' + (cur.screen === 'search' ? '' : '<span class="gs-ici"></span>') +
      (o.action && !G.is.viewer() ? '<button type="button" class="btn amber small t-fait" data-act="' + esc(o.action.act) + '"><span>' + esc(o.action.label) + '</span></button>' : '') +   /* seulement pour ajouter ou verser ; « Modifier … » est dans la case de la fiche (ui.fiche, v69) */
      (cur.screen === 'search' ? '' : findBtn) + G.bar.fullBtn() + clockHTML() + whoHTML() + '</div>';
    G.bar.put(t, key);
  }
  function homeHead() {
    var t = document.getElementById('top'); if (!t) return;
    var unseen = C.toVerifyCount(), key = cur.screen + '/' + cur.arg;
    if (G.bar.busy(key)) return;
    t.innerHTML = '<div class="t-row">' + G.bar.foldBtn() + menuBtn + '<div class="t-co" data-notr>' + esc(S.companyName || 'Mon entreprise') + '</div><span class="gs-ici"></span>' + findBtn + G.bar.fullBtn() + clockHTML() +
      '<button type="button" class="t-ico" data-go="activity/0" aria-label="Reçus des chauffeurs">' + IC('bell', 24) + (unseen > 0 ? '<i>' + Math.min(unseen, 99) + '</i>' : '') + '</button>' +
      '<button type="button" class="t-ico t-acc" data-act="account" aria-label="Mon compte">' + IC('person', 24) + '</button>' + whoHTML() + '</div>';   /* sur téléphone, la recherche est la petite loupe de la barre (v52) */
    G.bar.put(t, key);
    /* un nom long : les lettres se serrent un peu jusqu'à tenir sur deux lignes */
    var co = t.querySelector('.t-co'), px = parseFloat(getComputedStyle(co).fontSize) || 16;
    while (px > 12.5 && co.scrollHeight > co.clientHeight + 2) { px -= 0.5; co.style.fontSize = px + 'px'; }
  }
  G.homeHead = homeHead;

  /* Lignes confortables (rowFix de Gestion SU) : sur téléphone, quand le texte d'une ligne est serré à côté du montant,
     toute la liste passe sur deux étages : le texte sur toute la largeur, le montant et l'état dessous, à droite. */
  var fixT = 0;
  function rowFix() {
    var narrow = window.innerWidth < 700, lists = document.querySelectorAll('.list');
    for (var i = 0; i < lists.length; i++) {
      var L = lists[i], w = L.clientWidth; if (!w) continue;
      var key = (narrow ? 'n' : 'w') + w + ':' + L.children.length;
      if (L.getAttribute('data-hz') === key) continue;
      L.setAttribute('data-hz', key); L.classList.remove('it-w');
      if (!narrow) continue;
      var its = L.querySelectorAll('.item:not(.th)'), tight = false;
      for (var j = 0; j < its.length && !tight; j++) {
        var g = its[j].querySelector('.grow'); if (!g || its[j].children.length < 3 || !its[j].offsetParent) continue;
        var b = g.querySelector('b'), lh = b ? parseFloat(getComputedStyle(b).lineHeight) || 20 : 20;
        if (g.clientWidth < 190 && ((b && b.offsetHeight > lh * 1.6) || g.offsetHeight > lh * 3.4)) tight = true;
      }
      if (tight) L.classList.add('it-w');
    }
  }
  /* Un grand montant tient sur une seule ligne dans sa case : l'écriture se serre un peu (avant : « +2 832 00 / 0 ») */
  function numFix() {
    Array.prototype.forEach.call(document.querySelectorAll('.tuile:not(.faire) .grow > b'), function (b) {
      var w = b.parentNode.clientWidth, k = w + ':' + b.textContent; if (!w || b.getAttribute('data-nf') === k) return;
      b.setAttribute('data-nf', k); b.style.fontSize = ''; b.style.whiteSpace = 'nowrap';
      var px = parseFloat(getComputedStyle(b).fontSize) || 17;
      while (px > 12.5 && b.scrollWidth > b.clientWidth) { px -= 0.5; b.style.fontSize = px + 'px'; }
      if (b.scrollWidth > b.clientWidth) { b.style.whiteSpace = ''; b.style.fontSize = ''; }
    });
  }
  function rowSoon() { clearTimeout(fixT); fixT = setTimeout(function () { rowFix(); numFix(); }, 60); }
  if (window.MutationObserver) new MutationObserver(rowSoon).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('resize', rowSoon);

  /* Bandeau sous la barre du haut : hors ligne, saisies en attente, puis « tout est envoyé » */
  function updateSyncBar() {
    var b = document.getElementById('sync'); if (!b) return;
    var n = S.pending;
    if (!S.online) { b.hidden = false; b.style.background = '#92400E'; b.textContent = 'Hors ligne' + (n > 0 ? ' · ' + n + ' saisie' + (n > 1 ? 's' : '') + " en attente d'envoi" : ' · vos saisies seront envoyées au retour du réseau'); }
    else if (n > 0) { b.hidden = false; b.style.background = '#B45309'; b.textContent = 'Envoi en cours · ' + n + ' saisie' + (n > 1 ? 's' : '') + ' en attente'; }
    else if (S.lastPendingShown > 0) { b.hidden = false; b.style.background = '#047857'; b.textContent = 'Tout est envoyé ✓'; setTimeout(function () { if (S.pending === 0 && S.online) b.hidden = true; }, 3000); }
    else b.hidden = true;
    S.lastPendingShown = n;
  }

  /* ---------- Pages ---------- */
  var CHAUF = { driver: 1, expense: 1, guide: 1, about: 1, privacy: 1 };   /* un chauffeur n'ouvre que ses propres pages (v62) */
  function parse() {
    var h = location.hash.replace(/^#\/?/, ''), i = h.indexOf('/');
    var sc = i < 0 ? h : h.substring(0, i), arg = i < 0 ? '' : decodeURIComponent(h.substring(i + 1));
    if (G.is.driver() && !CHAUF[sc]) return { screen: 'driver', arg: '' };
    return { screen: sc || 'home', arg: arg };
  }
  /* Ouvre une page. Les onglets passent par l'adresse (« trips/1 »). */
  G.go = function (to, replace) {
    var h = '#/' + to;
    closeMenu();
    if (location.hash === h) { window.scrollTo(0, 0); return; }
    scrolls[navN] = window.scrollY;
    if (replace) history.replaceState({ n: navN, s: 0 }, '', h);
    else { navN++; history.pushState({ n: navN, s: 0 }, '', h); }
    menuPick = null; cur = parse(); render(); window.scrollTo(0, 0);
  };
  G.canBack = function () { return navN > 0; };
  G.back = function () { if (navN > 0 || sheets.length) history.back(); else G.go('home', true); };
  window.addEventListener('popstate', function (e) {
    var st = e.state || {}, s = st.s || 0;
    if (sheets.length > s) { while (sheets.length > s) drop(sheets[sheets.length - 1]); if ((st.n || 0) === navN) return; }
    if (!shellOn) return;
    scrolls[navN] = window.scrollY;
    navN = st.n || 0;
    menuPick = null; cur = parse(); render();
    var y = scrolls[navN] || 0;
    window.scrollTo(0, y); setTimeout(function () { window.scrollTo(0, y); }, 60);
  });
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (sheets.length) sheets[sheets.length - 1].close(); else closeMenu(); } });

  function render() {
    if (!shellOn) return;
    var content = document.getElementById('content'); if (!content) return;
    acts = {}; areas = {};
    var view = G.views[cur.screen] || G.views._soon;
    var after = [];
    var ctx = { arg: cur.arg, screen: cur.screen, el: content, head: setHead, on: function (name, fn) { acts[name] = fn; }, after: function (f) { after.push(f); } };
    var html;
    G.emit('page', cur.screen, cur.arg);
    try { html = view(ctx); }
    catch (err) { if (window.console) console.error(err); html = '<div class="card"><h3>Cette page ne s\'est pas ouverte</h3><p class="muted">' + esc(err && err.message || '') + '</p><button type="button" class="btn" data-act="reload">Recharger</button></div>'; setHead({ title: 'Petit souci' }); }
    if (typeof html === 'string') content.innerHTML = html;
    after.forEach(function (f) { try { f(content); } catch (e) { if (window.console) console.error(e); } });
    loadPhotos(content); applyFilter(content.querySelector('[data-filter]'));
    buildMenu(); updateSyncBar();
  }
  /* Les données ont changé : on redessine à la même hauteur, sauf pendant qu'une fenêtre est ouverte ou qu'on écrit. */
  function schedule() {
    if (!shellOn) return;
    clearTimeout(timer);
    timer = setTimeout(function () {
      var a = document.activeElement;
      if (sheets.length || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.nodeName) && a.closest && a.closest('#content'))) { pendingRefresh = true; return; }
      var y = window.scrollY; render(); window.scrollTo(0, y);
    }, 80);
  }
  G.refresh = schedule;
  document.addEventListener('focusout', function () { if (pendingRefresh && !sheets.length) { pendingRefresh = false; schedule(); } });

  /* Touches communes à toutes les pages */
  var common = {
    menu: openMenu,
    back: function () { G.back(); },
    reload: function () { location.reload(); },
    lang: chooseLanguage,
    logout: function () { ui.confirm('Se déconnecter', 'Voulez-vous vous déconnecter de ce logiciel ?', 'Se déconnecter', function () { G.logout(); }); },
    account: function () {
      var sh = ui.sheet('Mon compte', '<div class="list" style="box-shadow:none">' +
        ui.row({ icon: 'person', title: S.userName || '—', sub: G.roleLabel(S.role) }) +
        ui.row({ icon: 'send', title: S.email.indexOf(G.PHONE_DOMAIN) > 0 ? '+' + S.email.replace(G.PHONE_DOMAIN, '') : S.email, sub: 'Identifiant de connexion' }) +
        ui.row({ icon: 'truck', title: S.companyName || '—', sub: G.country() + ' · ' + G.cur() }) + '</div>' +
        (S.role === 'gestionnaire' ? '<p class="small muted">Vos tâches : ' + esc(G.permSummary(S.myMember.perms)) + '</p>' : '') +
        '<p class="small muted">Version ' + esc(APP_V) + '</p>' +
        '<div class="row2"><button type="button" class="btn ghost" data-x="lang">Langue</button><button type="button" class="btn" data-x="out">Se déconnecter</button></div>' +
        '<div class="liens">' + (G.is.driver() ? '<button type="button" class="link" data-x="guide">Guide d\'utilisation</button>' : '') +
        (G.bar.can() ? '<button type="button" class="link" data-act="full">' + (G.bar.isFull() ? 'Quitter le plein écran' : 'Plein écran') + '</button>' : '') +
        (G.install.can() ? '<button type="button" class="link" data-x="inst">Installer sur cet appareil</button>' : '') +
        '<button type="button" class="link" data-x="reload">Tout recharger</button></div>' + (G.appli ? G.appli.account() : ''));
      if (G.appli) G.appli.wire(sh);
      if (sh.body.querySelector('[data-x=inst]')) sh.body.querySelector('[data-x=inst]').onclick = function () { sh.after = function () { G.install.open(); }; sh.close(); };
      if (sh.body.querySelector('[data-x=guide]')) sh.body.querySelector('[data-x=guide]').onclick = function () { sh.after = function () { G.go('guide'); }; sh.close(); };
      sh.body.querySelector('[data-x=reload]').onclick = function () { location.reload(); };
      sh.body.querySelector('[data-x=lang]').onclick = function () { sh.close(); setTimeout(chooseLanguage, 50); };
      sh.body.querySelector('[data-x=out]').onclick = function () { sh.close(); setTimeout(function () { G.logout(); }, 50); };
    }
  };
  common.photo = function (a) { ui.photoView(a.getAttribute('data-arg')); };
  G.common = common;
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    var g = e.target.closest('[data-grp]');
    if (g) { menuTap(g); return; }
    var a = e.target.closest('[data-act]');
    if (a && !a.disabled) {
      var name = a.getAttribute('data-act'), f = acts[name] || common[name];
      if (f) { if (a.closest('#menu')) closeMenu(); f(a, e); }
      return;
    }
    var go = e.target.closest('[data-go]');
    if (go && shellOn) { e.preventDefault(); G.go(go.getAttribute('data-go')); }
  });

  /* Page pas encore faite dans le logiciel (elle existe dans l'application Android) */
  G.views._soon = function (ctx) {
    var names = { expense: 'Dépense', truck: 'Véhicule', driverView: 'Chauffeur', invoice: 'Facture', trips: 'Voyages', trip: 'Voyage', 'trip-new': 'Nouveau voyage', clients: 'Clients', client: 'Client', activity: 'Reçus à vérifier', trucks: 'Véhicules', drivers: 'Chauffeurs', live: 'Suivi en direct',
      alerts: 'À surveiller', stations: 'Comptes station', bons: 'Bons de carburant', compta: 'Comptabilité', trash: 'Saisies annulées', access: 'Équipe et accès', audit: 'Historique des actions',
      settings: "Infos de l'entreprise", guide: "Guide d'utilisation", about: 'À propos', search: 'Recherche' };
    ctx.head({ title: names[ctx.screen] || 'Page' });
    return '<div class="card"><h3>Cette page arrive bientôt</h3><p class="muted">Elle est en cours de construction dans le logiciel. En attendant, elle est déjà dans l\'application Android Gestion Transport Pro.</p>' +
      '<button type="button" class="btn" data-go="home">Retour à l\'accueil</button></div>';
  };

  /* ---------- Démarrage ---------- */
  G.on('login', showLogin);
  G.on('busy', showBusy);
  G.on('session', function () {
    buildShell();
    navN = (history.state && history.state.n) || 0;
    if (!history.state) history.replaceState({ n: navN, s: 0 }, '', location.hash || '#/home');
    cur = parse(); render();
  });
  G.on('refresh', schedule);
  /* Le logo de l'entreprise (v52), pareil pour chaque entreprise : net, sans rien derrière les textes. Il est nettoyé et coupé au ras du dessin tout seul
     (cleanLogo), dans le menu, en haut de l'accueil et dans les PDF ; G.logoTag(style) = l'image, G.logoImg() = l'image prête pour un PDF. */
  var logoRaw = '', logoUrl = '', logoJob = Promise.resolve(null);
  function logoSync() {
    var src = S.company ? str(S.company.logo).replace(/[^A-Za-z0-9+/=]/g, '') : '';
    if (src === logoRaw) return;
    logoRaw = src; logoUrl = '';
    logoJob = src === '' ? Promise.resolve(null) : new Promise(function (ok) {
      var im = new Image(), raw = 'data:image/jpeg;base64,' + src;
      function done(o, url) {
        if (src === logoRaw) { logoUrl = url; [].forEach.call(document.querySelectorAll('[data-logo]'), function (x) { x.src = url; }); }
        ok(o);
      }
      im.onerror = function () { ok(null); };
      im.onload = function () {
        try {
          var c = cleanLogo(im); if (!c) { done(im, raw); return; }
          var o = new Image(), url = c.toDataURL('image/png'); o.onload = function () { done(o, url); }; o.onerror = function () { done(im, raw); }; o.src = url;
        } catch (e) { done(im, raw); }
      };
      im.src = raw;
    });
  }
  G.logoImg = function () { logoSync(); return logoJob; };
  G.logoTag = function (cls) { logoSync(); return logoRaw === '' ? '' : '<img class="' + cls + '" data-logo alt=""' + (logoUrl !== '' ? ' src="' + logoUrl + '"' : '') + '>'; };
  G.on('refresh', logoSync); G.on('session', logoSync);
  G.on('sync', updateSyncBar);
  G.on('toast', ui.toast);
  G.on('locked', function (t, m) { ui.confirm(t, m, "S'abonner", function () { G.go('abo'); }, false, 'Fermer'); });
  G.on('alert', function (t, m) { if (!S.uid) showLogin(); ui.alert(t, m); });
  G.on('failed', function (t, m, retry) {
    shellOn = false;
    app.innerHTML = '<div class="auth-busy"><b>' + esc(t) + '</b><div style="white-space:pre-line">' + esc(m) + '</div><button type="button" class="btn amber" data-act="retry">Réessayer</button></div>';
    acts = { retry: retry };
  });

  /* Nouvelle version : le logiciel se recharge tout seul, vite (v35).
     Il regarde version.json toutes les 30 secondes, et aussi au retour à l'écran, au retour du réseau et à chaque changement de page
     (au plus toutes les 15 secondes). Dès qu'un nouveau numéro est vu : les fichiers de la nouvelle version sont gardés dans l'appareil
     (rechargement instantané), puis la page se recharge au premier moment calme (aucune fenêtre ouverte, personne n'écrit), regardé chaque seconde. */
  var lastCheck = 0, newV = '', upReady = false, upTimer = 0;
  function upCalm() {
    var a = document.activeElement;
    return !sheets.length && !(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.nodeName) && a.type !== 'search' && a.type !== 'checkbox' && a.type !== 'radio');
  }
  function upTried(v) { try { var t = (sessionStorage.getItem('gtp_up') || '').split(':'); return t[0] === v && Date.now() - (+t[1] || 0) < 120000; } catch (e) { return false; } }
  /* Les fichiers de la nouvelle version, gardés d'avance. Rend false si le serveur n'a pas encore la nouvelle page. */
  function upPrefetch(v) {
    return fetch('index.html?v=' + v + '&t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
      if (t.indexOf('?v=' + v + '"') < 0) return false;
      if (!window.caches) return true;
      var urls = [], re = /(?:src|href)="([^"]+\?v=\d+)"/g, m;
      while ((m = re.exec(t))) urls.push(m[1]);
      return caches.open('gtp-v1').then(function (c) {
        return Promise.all(urls.map(function (u) {
          return c.match(u).then(function (hit) { return hit || fetch(u, { cache: 'no-store' }).then(function (res) { if (res.ok) return c.put(u, res); }); }).catch(function () { });
        }));
      }).then(function () { return true; }, function () { return true; });
    }, function () { return false; });
  }
  function upGo() {
    if (!newV || !upReady) return;
    if (!upCalm()) { if (!upTimer) upTimer = setInterval(upGo, 1000); return; }
    if (upTimer) { clearInterval(upTimer); upTimer = 0; }
    try { sessionStorage.setItem('gtp_up', newV + ':' + Date.now()); } catch (e) { }
    /* une adresse neuve, pour que le serveur ne rende pas une ancienne page gardée ; le numéro est retiré de l'adresse au démarrage */
    G.keepFull();
    location.replace(location.pathname + '?v=' + encodeURIComponent(newV) + location.hash);
  }
  function checkUpdate() {
    if (newV) { upGo(); return; }
    if (Date.now() - lastCheck < 15000) return; lastCheck = Date.now();
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || !j.v || String(j.v) === APP_V || newV) return;
      var v = String(j.v);
      if (upTried(v)) return;   /* déjà rechargé pour ce numéro il y a moins de 2 minutes : le serveur n'est pas encore à jour */
      upPrefetch(v).then(function (ok) { if (!ok) return; newV = v; upReady = true; upGo(); });
    }, function () { });
  }
  G.on('page', function () { checkUpdate(); });

  document.addEventListener('DOMContentLoaded', function () {
    app = document.getElementById('app');
    /* le numéro de version mis dans l'adresse par la mise à jour est retiré */
    try { if (/[?&]v=\d+/.test(location.search)) history.replaceState(history.state, '', location.pathname + location.hash); } catch (e) { }
    showBusy('Chargement…');
    I.watch(document.body);
    I.init(APP_V).then(function () { G.start(); });
    setInterval(checkUpdate, 30000);
    setTimeout(checkUpdate, 4000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) checkUpdate(); });
    window.addEventListener('online', checkUpdate);
    window.addEventListener('focus', checkUpdate);
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () { });
  });
})();
