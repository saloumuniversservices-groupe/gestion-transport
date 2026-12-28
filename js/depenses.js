/* Gestion Transport Pro — Dépenses : « Reçus et saisies » des chauffeurs, la page d'une dépense (photo du reçu, valider,
   modifier, annuler avec un motif) et la fiche « Nouvelle dépense ».
   Repris de MainActivity.java (renderActivity, addMissionGroups, renderExpense, addStationDetails, pickCategory, editExpense,
   verify, cancelExpense…), avec les mêmes mots et les mêmes cases. La photo d'un reçu est gardée dans receipts/{id de la dépense}. */
(function () {
  'use strict';
  var G = window.GTP, S = G.S, U = window.GTP_U, IC = window.GTP_IC, I = window.GTP_I18N, C = G.calc, ui = G.ui;
  var esc = U.esc, str = U.str, num = U.num, dbl = U.dbl, find = U.find, dash = U.dash;
  var BLUE = '#1E3A8A', BLUE_BG = '#EFF6FF', GREEN = '#047857', GREEN_BG = '#ECFDF5', RED = '#B91C1C', ORANGE = '#92400E', ORANGE_BG = '#FEF3C7',
    GREY = '#4B5563', INK = '#111827', AMBER = '#F59E0B', NAVY2 = '#1B2D52', DGREEN = '#065F46';
  function cur() { return G.cur(); }

  /* Texte cherché dans une dépense (expenseKey) */
  function expenseKey(e) {
    var a = num(e.amount), t = find(S.trips, str(e.tripId));
    return str(e.category) + ' ' + U.money(a) + ' ' + a + ' ' + str(e.note) + ' ' + str(e.truckPlate) + ' ' + str(e.byName) + ' ' + str(e.stationName) + ' ' + U.dateTime(num(e.date)) + ' ' +
      (t ? C.route(t) : '') + ' ' + str(e.bonCode) + (e.fromAdvance === true ? ' frais de voyage' : '') + (str(e.stationId) !== '' ? ' compte station' : '');
  }
  G.expenseKey = expenseKey;
  /* Prix au litre : celui fixé dans le bon, sinon montant ÷ litres (priceText) */
  function priceText(e) {
    if (num(e.unitPrice) > 0) return U.money(num(e.unitPrice));
    var l = dbl(e.liters); if (l <= 0) return '-';
    return C.fmtPrice(num(e.amount) / l);
  }
  G.priceText = priceText;
  function spaced(code) { code = str(code); return code.length === 6 ? code.substring(0, 3) + ' ' + code.substring(3) : code; }
  G.spaced = spaced;
  function flagsOf(e) { return Array.isArray(e.checkFlags) ? e.checkFlags.filter(function (x) { return x != null; }).map(String) : []; }
  function companyHeader() { return S.companyName === '' ? '' : '*' + S.companyName.toUpperCase() + '*\n'; }
  G.companyHeader = companyHeader;
  function tr(s) { return I.tr(s, I.lang); }

  /* ---------- Dépenses des chauffeurs ---------- */
  var actPeriod = 4, actGroup = 3, actCat = '';   /* période : aujourd'hui, cette semaine, ce mois, cette année, tout ; rangé par : mission, chauffeur, véhicule, type (au départ : par type, chaque catégorie à part) ; actCat : la catégorie choisie */
  function cash(v) { return U.money(v) + ' ' + cur(); }
  var PERIODS = ui.PERIODS;
  function sinceOf(p) { return ui.since(p); }
  function whenOf(e) { return num(e.date) > 0 ? num(e.date) : num(e.createdAt); }
  /* La part de chaque type de dépense : une barre de couleurs et sa légende */
  function shareBar(items, total) {
    if (total <= 0) return '';
    var by = {}, keys = [];
    items.forEach(function (e) { var c = str(e.category); if (!by[c]) { by[c] = 0; keys.push(c); } by[c] += num(e.amount); });
    if (keys.length < 2) return '';
    keys.sort(function (a, b) { return by[b] - by[a]; });
    return '<div class="parts">' + keys.map(function (c) { return '<i style="width:' + (by[c] * 100 / total).toFixed(1) + '%;background:' + C.catColor(c) + '"></i>'; }).join('') + '</div>' +
      '<p class="small muted parts-l">' + keys.map(function (c) { return '<span><i style="background:' + C.catColor(c) + '"></i>' + esc(c) + ' ' + Math.round(by[c] * 100 / total) + ' %</span>'; }).join('') + '</p>';
  }
  /* Frais de voyage remis au chauffeur, dépensé, ce qu'il doit rendre (ou ce qu'on lui doit) : le même calcul que la fiche du voyage */
  function advanceLines(t) {
    if (!t) return '';
    var adv = num(t.advance), spent = 0;
    S.expenses.forEach(function (e) { if (str(e.tripId) === str(t.id) && e.fromAdvance === true && e.cancelled !== true) spent += num(e.amount); });
    if (adv <= 0 && spent <= 0) return '';
    var rest = adv - spent, done = t.settle && typeof t.settle === 'object';
    return '<div class="avance">' + ui.kv('Frais de voyage remis au chauffeur', cash(adv)) + ui.kv('Dépensé sur les frais', cash(spent)) +
      (done ? ui.kv('Frais de voyage', 'Réglé', { color: GREEN, bold: true }) : rest > 0 ? ui.kv('Il doit rendre', cash(rest), { color: GREEN, bold: true }) : rest < 0 ? ui.kv('On lui doit', cash(-rest), { color: RED, bold: true }) : ui.kv('Frais de voyage', 'Tout est dépensé', { bold: true })) + '</div>';
  }
  /* Une carte par mission : trajet, chauffeur, véhicule, total, part de chaque type, saisies avec leurs reçus (addMissionGroups) */
  function missionGroups(list, showWho, full) {
    var order = [], groups = {};
    list.forEach(function (e) { var k = str(e.tripId); if (!groups[k]) { groups[k] = []; order.push(k); } groups[k].push(e); });
    return order.map(function (k) {
      var t = find(S.trips, k), items = groups[k], total = 0, todo = 0;
      items.forEach(function (e) { total += num(e.amount); if (C.toCheck(e)) todo++; });
      var op = !!t && str(t.status) === 'en_cours';
      var sub = t ? dash(str(t.driverName)) + (full && str(t.truckPlate) !== '' ? ' · ' + str(t.truckPlate) : '') + ' · ' + U.date(num(t.departAt)) + ' · ' + (op ? 'en route' : 'terminé') : 'Dépenses sans voyage';
      var h = '<' + (t ? 'button type="button" data-go="trip/' + esc(k) + '"' : 'div') + ' class="item tete-g">' + ui.badge(t ? 'route' : 'receipt', op ? BLUE : GREY, op ? BLUE_BG : '#F3F4F6', 40) +
        '<span class="grow"><b>' + esc(t ? C.route(t) : 'Hors mission') + '</b><span>' + esc(sub) + '</span></span><span class="droite"><span class="val neg">' + esc(U.money(total)) + '</span><span class="small muted">' +
        esc(items.length + ' saisie' + (items.length > 1 ? 's' : '')) + '</span></span></' + (t ? 'button' : 'div') + '>';
      if (full) h += shareBar(items, total);
      h += '<div class="list plat">' + items.map(function (e) { return G.expenseRow(e, showWho, full); }).join('') + '</div>';
      if (full) h += advanceLines(t);
      if (G.has('depenses') && !G.is.viewer() && todo > 0) h += '<button type="button" class="btn full vert sous" data-act="verifyGroup" data-arg="' + esc(k) + '">' + esc('Tout valider (' + todo + ')') + '</button>';
      return '<div class="card">' + h + '</div>';
    }).join('');
  }
  G.missionGroups = missionGroups;
  /* Rangé par chauffeur, par véhicule ou par type : une carte par groupe, le plus gros total en haut */
  function otherGroups(list, by) {
    var order = [], groups = {};
    list.forEach(function (e) {
      var k = by === 1 ? str(e.byName) : by === 2 ? str(e.truckPlate) : str(e.category);
      if (!groups[k]) { groups[k] = []; order.push(k); } groups[k].push(e);
    });
    var sums = {}; order.forEach(function (k) { var s = 0; groups[k].forEach(function (e) { s += num(e.amount); }); sums[k] = s; });
    order.sort(function (a, b) { return sums[b] - sums[a]; });
    return order.map(function (k) {
      var items = groups[k], name = k !== '' ? k : by === 1 ? 'Chauffeur pas noté' : by === 2 ? 'Véhicule pas noté' : 'Autre', col = by === 3 ? C.catColor(k) : BLUE;
      var h = '<div class="item tete-g">' + ui.badge(by === 1 ? 'user' : by === 2 ? 'truck' : C.catIcon(k), col, ui.tint(col, 0.85), 40) + '<span class="grow"><b' + (k !== '' && by !== 3 ? ' data-notr' : '') + '>' + esc(name) + '</b><span>' +
        esc(by === 1 ? 'Chauffeur' : by === 2 ? 'Véhicule' : 'Type de dépense') + '</span></span><span class="droite"><span class="val neg">' + esc(U.money(sums[k])) + '</span><span class="small muted">' +
        esc(items.length + ' saisie' + (items.length > 1 ? 's' : '')) + '</span></span></div>';
      if (by !== 3) h += shareBar(items, sums[k]);
      return '<div class="card">' + h + '<div class="list plat">' + items.map(function (e) { return G.expenseRow(e, by !== 1, true); }).join('') + '</div></div>';
    }).join('');
  }

  G.views.activity = function (ctx) {
    /* Toutes les dépenses de l'entreprise, pas seulement celles des chauffeurs (v29) */
    var all = C.allEntries(), n = 0;
    all.forEach(function (e) { if (C.toCheck(e)) n++; });
    /* Une seule page « Dépenses » (v38) : toutes les dépenses, sans onglets ; s'il y en a à vérifier, une ligne en haut les montre (« activity/0 ») */
    var only = ctx.arg === '0' && n > 0;
    ctx.head({ title: 'Dépenses', sub: all.length + ' dépense' + (all.length > 1 ? 's' : '') + (n ? ' · ' + n + ' à vérifier' : ''), action: G.has('depenses') && !G.is.viewer() ? { label: '+ Dépense', act: 'expenseNew' } : null });
    var h = n ? ui.notice('receipt', n + (n > 1 ? ' dépenses à vérifier' : ' dépense à vérifier'), only ? 'Toutes les dépenses' : 'Voir', 'data-go="' + (only ? 'activity' : 'activity/0') + '"') : '';
    var since = sinceOf(actPeriod);
    var l0 = all.filter(function (e) { return (!only || C.toCheck(e)) && (since === 0 || whenOf(e) >= since); });
    /* Les familles de dépenses (v32) : les catégories qui vont ensemble ont une seule case (Entretien et réparation = vidange, pneus,
       réparation, dépannage…) ; la case touchée montre chaque catégorie de la famille et ses dépenses */
    var cSum = {}, cN = {}, fSum = {}, fN = {}, tot0 = 0, canAdd = G.has('depenses') && !G.is.viewer();
    C.FAMS.forEach(function (f) { fSum[f.k] = 0; fN[f.k] = 0; });
    l0.forEach(function (e) {
      var c = str(e.category), a = num(e.amount), f = C.famOf(c);
      if (!(c in cSum)) { cSum[c] = 0; cN[c] = 0; }
      cSum[c] += a; cN[c]++; fSum[f.k] += a; fN[f.k]++; tot0 += a;
    });
    actCat = '';
    var l = l0;
    function famRow(e) {
      return '<button type="button" class="kv dt-l" data-dgo="expense/' + esc(str(e.id)) + '"><span>' + esc(U.date(whenOf(e)) + (str(e.byName) !== '' ? ' · ' + str(e.byName) : '') + (str(e.truckPlate) !== '' ? ' · ' + str(e.truckPlate) : '') + (e.hasPhoto === true ? ' · Reçu joint' : ' · Pas de reçu')) +
        '</span><b style="color:' + RED + '">' + esc(cash(num(e.amount))) + '</b></button>';
    }
    /* La fenêtre d'une famille (v34) : en haut la période (aujourd'hui, cette semaine, ce mois, cette année, tout), le total, puis des lignes courtes.
       Frais du chauffeur : une ligne par chauffeur ; touchée, elle montre une ligne par catégorie ; la catégorie touchée montre ses dépenses.
       Les autres familles : une ligne par catégorie. Tout s'ouvre sur place : pas de 2e fenêtre (règle du Retour).
       Rien n'est ouvert d'avance (v36) : on voit d'abord seulement les lignes, on touche pour voir le détail. */
    function openFam(f) {
      var per = actPeriod, sh = ui.detail(f.n, '', RED, '', '');
      function catLines(list, all, open1) {
        var cats = f.cats.slice(), rows = [];
        list.forEach(function (e) { var c = str(e.category); if (cats.indexOf(c) < 0) cats.push(c); });
        cats.forEach(function (c) {
          var m = list.filter(function (e) { return str(e.category) === c; }).sort(function (x, y) { return whenOf(y) - whenOf(x); }), sum = 0;
          m.forEach(function (e) { sum += num(e.amount); });
          if (m.length || all) rows.push([c, m, sum]);
        });
        return rows.map(function (r) {
          var c = r[0], m = r[1], n = m.length, col = C.catColor(c);
          var head = ui.badge(C.catIcon(c), col, ui.tint(col, 0.85), 32) + '<span class="grow"><b>' + esc(c !== '' ? c : 'Autre') + '</b><small>' + esc(n ? n + ' saisie' + (n > 1 ? 's' : '') : 'Aucune dépense') + '</small></span><b class="dt-ft"' +
            (n ? ' style="color:' + RED + '"' : '') + '>' + esc(cash(r[2])) + '</b>';
          if (!n) return '<div class="dt-ca vide"><div class="dt-sum">' + head + '</div></div>';
          return '<details class="dt-ca"><summary class="dt-sum">' + head + '<span class="dt-ch">›</span></summary><div class="dt-list">' + m.map(famRow).join('') + '</div></details>';
        }).join('');
      }
      function paint() {
        var since = sinceOf(per), tot = 0, sum = 0;
        var lp = all.filter(function (e) { return (!only || C.toCheck(e)) && (since === 0 || whenOf(e) >= since); });
        var mine = lp.filter(function (e) { return C.famOf(str(e.category)) === f; }), n = mine.length, body;
        lp.forEach(function (e) { tot += num(e.amount); });
        mine.forEach(function (e) { sum += num(e.amount); });
        if (!n) body = '<div class="card"><p class="muted">Aucune dépense sur cette période.</p></div>';
        else if (f.by === 'driver') {
          var dk = [], dn = {}, ds = {}, dl = {};
          mine.forEach(function (e) {
            var d = C.expDriver(e), k = d[0];
            if (!(k in ds)) { dk.push(k); dn[k] = d[1]; ds[k] = 0; dl[k] = []; }
            ds[k] += num(e.amount); dl[k].push(e);
          });
          dk.sort(function (x, y) { return (x === '') - (y === '') || ds[y] - ds[x]; });
          body = '<p class="small muted dt-aide">Touchez un chauffeur pour voir ses frais.</p>' + dk.map(function (k) {
            return '<details class="dt-dr"><summary class="dt-sum">' + ui.badge('person', BLUE, BLUE_BG, 36) + '<span class="grow"><b' + (k !== '' ? ' data-notr' : '') + '>' + esc(k !== '' ? dn[k] : 'Chauffeur pas noté') +
              '</b></span><b class="dt-ft" style="color:' + RED + '">' + esc(cash(ds[k])) + '</b><span class="dt-ch">›</span></summary><div class="dt-in">' + catLines(dl[k], false, true) + '</div></details>';
          }).join('');
        } else body = catLines(mine, true, true);
        sh.body.innerHTML = '<div class="tabs petits dt-per">' + PERIODS.map(function (l, i) { return '<button type="button" class="tab' + (i === per ? ' on' : '') + '" data-fp="' + i + '">' + esc(l) + '</button>'; }).join('') + '</div>' +
          '<div class="dt-top"><small>' + esc(f.n) + '</small><div class="dt-v" style="color:' + RED + '">' + esc(cash(sum)) + '</div><p class="small muted">' +
          esc(n + ' saisie' + (n > 1 ? 's' : '') + ' · ' + (tot > 0 ? Math.round(sum * 100 / tot) : 0) + ' % des dépenses de la période.') + '</p></div>' + body;
      }
      sh.body.addEventListener('click', function (ev) {
        var b = ev.target.closest && ev.target.closest('[data-fp]');
        if (b) { per = +b.getAttribute('data-fp'); paint(); }
      });
      paint();
    }
    ctx.on('actFam', function (a) {
      var k = str(a.getAttribute('data-arg')), f = null;
      C.FAMS.forEach(function (x) { if (x.k === k) f = x; });
      if (!f) return;
      /* Une case à zéro : on note tout de suite une dépense de cette famille */
      if (!fN[k] && canAdd) {
        if (f.cats.length === 1) editExpense(null, null, f.cats[0]);
        else pickCategory(function (c) { editExpense(null, null, c); }, f.cats);
        return;
      }
      openFam(f);
    });
    ctx.on('verifyGroup', function (a) {
      var k = str(a.getAttribute('data-arg')), todo = l.filter(function (e) { return str(e.tripId) === k && C.toCheck(e); });
      if (!todo.length) return;
      ui.confirm('Valider ' + todo.length + ' saisie(s) ?', 'Vous confirmez avoir vérifié les montants et les reçus.', 'OK', function () { G.verifyAll(todo); });
    });
    ctx.on('actPeriod', function (a) { actPeriod = +a.getAttribute('data-arg'); G.refresh(); });
    ctx.on('actGroup', function (a) { actGroup = +a.getAttribute('data-arg'); G.refresh(); });
    ctx.on('actCatAll', function () { actCat = ''; G.refresh(); });
    ctx.on('grp', function (a) { groupDetail(l, actGroup, str(a.getAttribute('data-arg'))); });
    if (!all.length) return h + '<div class="card"><p class="muted">' + esc("Aucune dépense pour l'instant. Touchez « + Dépense » pour en noter une ; celles de vos chauffeurs arrivent ici toutes seules.") + '</p></div>';
    /* Les 4 cases du haut (v30) : total, pour les voyages, hors voyage, sans reçu ; plus de case Carburant (elle est déjà dans « Par catégorie ») */
    var tot = 0, chk = 0, chkN = 0, voy = 0, voyN = 0, hors = 0, horsN = 0, noR = 0, noN = 0;
    l.forEach(function (e) {
      var a = num(e.amount); tot += a;
      if (C.toCheck(e)) { chk += a; chkN++; }
      if (str(e.tripId) !== '') { voy += a; voyN++; } else { hors += a; horsN++; }
      if (e.hasPhoto !== true) { noR += a; noN++; }
    });
    h += ui.band([['Total dépensé · ' + cur(), U.money(tot), '', 't'], ['Pour les voyages · ' + cur(), U.money(voy), '', 'm'],
      ['Hors voyage · ' + cur(), U.money(hors), '', 'h'], ['Sans reçu', noN + ' saisie' + (noN > 1 ? 's' : ''), noN ? '#FCA5A5' : '#86EFAC', 'r']]);
    ctx.on('stat', function (a) {
      /* Comme toutes les fenêtres de détail (v37) : les périodes en haut, une ligne par famille de dépenses ; touchée, elle montre ses dépenses */
      var k = a.getAttribute('data-arg'), m = all.filter(function (e) { return (!only || C.toCheck(e)) && (k === 't' || (k === 'v' && C.toCheck(e)) || (k === 'm' && str(e.tripId) !== '') || (k === 'h' && str(e.tripId) === '') || (k === 'r' && e.hasPhoto !== true)); });
      var L = m.map(function (e) {
        return [U.date(whenOf(e)) + ' · ' + str(e.category) + (str(e.byName) !== '' ? ' · ' + str(e.byName) : '') + '', cash(num(e.amount)), RED, 'expense/' + str(e.id), C.famOf(str(e.category)).n, num(e.amount), whenOf(e)];
      }), O = { per: 1, per0: actPeriod, gtr: 1 };
      if (k === 't') ui.detail('Total dépensé', cash(tot), RED, L, 'Chaque dépense de la période choisie.', O);
      else if (k === 'v') ui.detail('À vérifier', cash(chk), chkN ? ORANGE : GREEN, L, 'Les dépenses que personne n\'a encore validées.', O);
      else if (k === 'm') ui.detail('Pour les voyages', cash(voy), RED, L, 'Les dépenses faites pendant un voyage : carburant, péage, repas…', O);
      else if (k === 'h') ui.detail('Hors voyage', cash(hors), RED, L, 'Les dépenses sans voyage : entretien, dépannage, frais généraux…', O);
      else ui.detail('Sans reçu', cash(noR), noN ? RED : GREEN, L, 'Les dépenses sans photo de reçu.', O);
    });
    h += ui.filters([['Période', ui.chips(PERIODS, actPeriod, 'actPeriod')]]);
    h += '<div class="lh cat-t"><b>Par catégorie</b></div><div class="tuiles cats">' + C.FAMS.map(function (f) {
      var n = fN[f.k];
      return '<button type="button" class="tuile' + (n ? '' : ' vide') + '" data-act="actFam" data-arg="' + f.k + '">' + ui.badge(f.icon, f.col, ui.tint(f.col, 0.85), 38) + '<span class="grow"><small>' + esc(f.n) + '</small><b>' + esc(U.money(fSum[f.k])) + '</b>' +
        (f.cats.length > 1 ? '<em class="fam-c">' + f.cats.map(function (c) { return '<span>' + esc(c) + '</span>'; }).join(' · ') + '</em>' : '') +
        (n ? '<i>' + esc(n + ' saisie' + (n > 1 ? 's' : '') + ' · ' + (tot0 > 0 ? Math.round(fSum[f.k] * 100 / tot0) : 0) + ' %') + '</i><i>Voir le détail ›</i>' : '<i>Aucune dépense</i>' + (canAdd ? '<i>+ Ajouter ›</i>' : '')) + '</span></button>';
    }).join('') + '</div>';
    h += '<div class="lh cat-t"><b>Toutes les saisies</b></div>' + ui.filters([['Ranger par', ui.chips(['Mission', 'Chauffeur', 'Véhicule', 'Type'], actGroup, 'actGroup')]]);
    if (!l.length) return h + '<div class="card"><p class="muted">' + esc('Aucune saisie sur cette période.') + '</p></div>';
    return h + ui.searchArea('act', 'Chercher : chauffeur, type, montant, date, véhicule', function (q) {
      var m = l.filter(function (e) { return U.found(q, expenseKey(e)); });
      if (!m.length) return '<div class="card"><p class="muted">Aucune saisie ne correspond à la recherche.</p></div>';
      return groupRows(m, actGroup);
    });
  };
  /* Ligne par ligne (v28) : une ligne courte par mission, chauffeur, véhicule ou type ; on la touche pour voir son détail dans une fenêtre */
  function grpKey(e, by) { return by === 0 ? str(e.tripId) : by === 1 ? str(e.byName) : by === 2 ? str(e.truckPlate) : str(e.category); }
  function grpName(k, by) {
    if (by === 0) { var t = find(S.trips, k); return t ? C.route(t) : 'Hors mission'; }
    return k !== '' ? k : by === 1 ? 'Chauffeur pas noté' : by === 2 ? 'Véhicule pas noté' : 'Autre';
  }
  function groupRows(list, by) {
    var order = [], groups = {};
    list.forEach(function (e) { var k = grpKey(e, by); if (!groups[k]) { groups[k] = []; order.push(k); } groups[k].push(e); });
    var sums = {}; order.forEach(function (k) { var x = 0; groups[k].forEach(function (e) { x += num(e.amount); }); sums[k] = x; });
    if (by !== 0) order.sort(function (a, b) { return sums[b] - sums[a]; });
    return ui.box(order.map(function (k) {
      var items = groups[k], todo = 0, t = by === 0 ? find(S.trips, k) : null, op = !!t && str(t.status) === 'en_cours';
      items.forEach(function (e) { if (C.toCheck(e)) todo++; });
      var col = by === 3 ? C.catColor(k) : by === 0 ? (op ? BLUE : GREY) : BLUE, ic = by === 0 ? (t ? 'route' : 'receipt') : by === 1 ? 'person' : by === 2 ? 'truck' : C.catIcon(k);
      var sub = by === 0 ? (t ? dash(str(t.driverName)) + (str(t.truckPlate) !== '' ? ' · ' + str(t.truckPlate) : '') + ' · ' + U.date(num(t.departAt)) + ' · ' + (op ? 'en route' : 'terminé') : 'Dépenses sans voyage') : '';   /* le nom de la colonne le dit déjà (v41) */
      return '<button type="button" class="item" data-act="grp" data-arg="' + esc(k) + '">' + ui.badge(ic, col, ui.tint(col, 0.85), 40) + '<span class="grow"><b' + (k !== '' && (by === 1 || by === 2) ? ' data-notr' : '') + '>' + esc(grpName(k, by)) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') +
        '<small class="un">' + esc(items.length + ' saisie' + (items.length > 1 ? 's' : '')) + (todo ? ' · <span class="neg fort">' + esc(todo + ' à vérifier') + '</span>' : '') + '</small></span><span class="val neg">' + esc(U.money(sums[k])) + '</span>' + IC('chevron', 18, 'chev') + '</button>';
    }), ui.th(['Mission', 'Chauffeur', 'Véhicule', 'Type de dépense'][by], by === 0 ? 'Chauffeur, véhicule et saisies' : 'Nombre de saisies', { badge: 40, val: 'Total' }));
  }
  /* Le détail d'une ligne : la même carte qu'avant (part de chaque type, saisies avec leurs reçus, frais de voyage, « Tout valider »), dans la fenêtre de droite */
  function groupDetail(list, by, k) {
    var items = list.filter(function (e) { return grpKey(e, by) === k; }), tot = 0, todo = [];
    if (!items.length) return;
    items.forEach(function (e) { tot += num(e.amount); if (C.toCheck(e)) todo.push(e); });
    var h = (by === 0 ? missionGroups(items, true, true) : otherGroups(items, by)).replace(/data-go="/g, 'data-dgo="').replace(/data-act="verifyGroup"/g, 'data-vg="1"');
    var sh = ui.detail(grpName(k, by), cash(tot), RED, h, items.length + ' saisie' + (items.length > 1 ? 's' : '') + (todo.length ? ' · ' + todo.length + ' à vérifier' : ' · tout est vérifié'));
    sh.body.addEventListener('click', function (e) {
      if (!e.target.closest('[data-vg]')) return;
      sh.after = function () { ui.confirm('Valider ' + todo.length + ' saisie(s) ?', 'Vous confirmez avoir vérifié les montants et les reçus.', 'OK', function () { G.verifyAll(todo); }); };
      sh.close();
    });
  }

  /* ---------- Valider, annuler ---------- */
  function verify(e, v) {
    G.update('expenses', str(e.id), { verified: v, verifiedBy: v ? S.userName : '', verifiedAt: v ? Date.now() : 0 });
    G.audit(v ? 'Dépense validée' : 'Validation retirée', str(e.category) + ' · ' + U.money(num(e.amount)) + ' ' + cur());
    ui.toast(v ? 'Dépense validée' : 'Validation retirée');
    /* v46 : payée par l'entreprise, ou de la poche du chauffeur hors mission : le compte se choisit tout de suite, sans passer par « À ranger » */
    if (v && G.cpt.askAcc) G.cpt.askAcc('expenses_' + str(e.id), str(e.paidBy) === 'chauffeur' ? 'Quel compte le rembourse ?' : 'Quel compte a payé ?');
  }
  /* Qui peut annuler cette dépense ? Validée : le PDG seulement (canCancelExpense). */
  function canCancelExpense(e) {
    if (G.is.viewer() || C.isClosed(num(e.date))) return false;
    if (e.verified === true) return G.is.owner();
    return (G.has('depenses') && G.has('supprimer')) || (G.is.driver() && str(e.byUid) === S.uid);
  }
  function cancelExpense(e) {
    ui.askReason('Annuler cette dépense ?', str(e.category) + ' · ' + U.money(num(e.amount)) + ' ' + cur(), function (reason) {
      G.update('expenses', str(e.id), G.cancelFields(reason, ''), 'Annulation refusée');
      G.audit('Dépense annulée', str(e.category) + ' · ' + U.money(num(e.amount)) + ' ' + cur() + ' · motif : ' + reason);
      ui.toast('Dépense annulée');
    });
  }

  /* ---------- La page d'une dépense ---------- */
  function photoBox(id, has, none) {
    if (!has) return '<div class="card"><div class="ligne">' + ui.badge('image', GREY, '#F3F4F6', 40) + '<span class="grow muted">' + esc(none) + '</span></div></div>';
    return '<div class="card"><button type="button" class="recu" data-act="photo" data-arg="' + esc(id) + '"><img alt="" data-photo="' + esc(id) + '"><span>Touchez pour agrandir</span></button></div>';
  }
  G.photoBox = photoBox;
  /* Message envoyé à la station pour vérifier un plein (fillText) */
  function fillText(e, attached) {
    var sb = companyHeader();
    sb += '*' + str(e.stationName) + ' · ' + tr("Vérification d'un plein") + '*\n\n';
    if (str(e.bonCode) !== '') {
      sb += tr('N° de bon') + ' : *' + spaced(e.bonCode) + '*';
      if (num(e.bonAt) > 0) sb += ' (' + tr('Bon demandé').toLowerCase() + ' ' + U.dateTime(num(e.bonAt)) + ')';
      sb += '\n';
    }
    if (str(e.truckPlate) !== '') sb += tr('Véhicule') + ' : ' + str(e.truckPlate) + '\n';
    if (str(e.byName) !== '') sb += tr('Chauffeur') + ' : ' + str(e.byName) + '\n';
    sb += tr('Date') + ' : ' + U.dateTime(num(e.date) > 0 ? num(e.date) : num(e.createdAt)) + '\n';
    if (dbl(e.liters) > 0) sb += tr('Litres') + ' : ' + C.fmtLiters(dbl(e.liters)) + ' L\n' + tr('Prix au litre') + ' : ' + priceText(e) + ' ' + cur() + '\n';
    sb += tr('Montant') + ' : *' + U.money(num(e.amount)) + ' ' + cur() + '*\n';
    if (num(e.odometer) > 0) sb += tr('Compteur') + ' : ' + U.money(num(e.odometer)) + ' km\n';
    sb += '\n' + tr(attached ? 'La photo est jointe à ce message. Merci de confirmer ce plein.' : 'Merci de confirmer ce plein.') + '\n\n';
    return (sb + tr('Cordialement,') + '\n' + S.companyName).replace(/\u00a0/g, ' ');
  }
  function canSendFill() { return !G.is.viewer() && (G.is.owner() || G.has('compta') || G.has('depenses')); }
  /* Photo de la pompe (sinon du reçu) + message, sur le WhatsApp de la station (sendFillPhoto) */
  function sendFill(e) {
    var id = str(e.id), st = find(S.stations, str(e.stationId)), phone = st ? str(st.phone) : '';
    var pid = e.hasPump === true ? id + '_p' : e.hasPhoto === true ? id : '';
    function mark() {
      G.col('expenses').doc(id).update({ stationSentAt: Date.now(), updatedAt: Date.now() }).catch(function () { });
      G.audit('Plein envoyé à la station', str(e.stationName) + ' · bon ' + str(e.bonCode) + ' · ' + U.money(num(e.amount)) + ' ' + cur());
    }
    if (pid === '') { G.waText(phone, fillText(e, false)); mark(); return; }
    G.sharePhoto(pid, 'Plein-' + str(e.bonCode).replace(/[^0-9A-Za-z]/g, '') + '-' + id.substring(0, 5) + '.jpg', fillText(e, true), fillText(e, false), phone).then(function (ok) { if (ok) mark(); });
  }
  /* Le même contrôle en PDF, avec la photo du reçu et celle de la pompe côte à côte (sendFillPdf) */
  function sendFillPdf(e) {
    var st = find(S.stations, str(e.stationId));
    ui.toast('Préparation du PDF…');
    G.docs.fillPdf(e).then(function (r) {
      G.pdfLast = r;
      G.sharePdf(r.blob, r.name, fillText(e, true), "Vérification d'un plein", st ? str(st.phone) : '', function () {
        G.col('expenses').doc(str(e.id)).update({ stationSentAt: Date.now(), updatedAt: Date.now() }).catch(function () { });
        G.audit('Plein envoyé à la station', str(e.stationName) + ' · bon ' + str(e.bonCode) + ' · ' + U.money(num(e.amount)) + ' ' + cur());
      });
    }, function (err) { ui.alert('PDF impossible', String(err && err.message || err)); });
  }
  /* Points à vérifier, photo de la pompe, compte station (addStationDetails) */
  function stationDetails(e) {
    var sid = str(e.stationId), flags = flagsOf(e), h = '';
    if (flags.length && e.verified !== true) {
      h += '<div class="card orange"><b style="color:' + ORANGE + '">Points à vérifier</b>' + flags.map(function (x) { return '<p class="note" style="color:' + INK + '">' + esc('• ' + x) + '</p>'; }).join('') +
        (str(e.note) !== '' ? '<p class="note fort" style="color:' + INK + '">' + esc('Explication du chauffeur : ' + str(e.note)) + '</p>' : '') +
        '<p class="small muted">' + (G.is.driver() ? "Simple contrôle : ce n'est pas une accusation. Votre explication aide le bureau à valider." : "Simple contrôle : ce n'est pas une accusation. Regardez les photos, puis validez si tout est en ordre.") + '</p></div>';
    }
    if (e.hasPump === true) h += ui.section('Photo de la pompe', 'image', '#2563EB', '<button type="button" class="recu clair" data-act="photo" data-arg="' + esc(str(e.id) + '_p') + '"><img alt="" data-photo="' + esc(str(e.id) + '_p') + '"></button>');
    if (sid !== '') {
      var d = ui.kv('Station', dash(str(e.stationName)), { bold: true });
      if (str(e.bonCode) !== '') d += ui.kv('N° de bon', spaced(e.bonCode), { bold: true });
      if (num(e.bonAt) > 0) d += ui.kv('Bon demandé', U.dateTime(num(e.bonAt)));
      if (e.distM != null) d += ui.kv('Distance à la station', num(e.distM) < 1000 ? num(e.distM) + ' m' : C.f1(num(e.distM) / 1000) + ' km', { color: num(e.distM) > 1000 ? ORANGE : INK });
      if (e.noReceipt === true) d += ui.kv('Reçu', 'non donné par la station', { color: ORANGE });
      if (G.seesStations() && find(S.stations, sid)) d += ui.kv('Solde de la station', 'Voir', { color: BLUE, bold: true, go: 'station/' + sid });
      if (num(e.stationSentAt) > 0) d += ui.kv('Envoyé à la station', U.dateTime(num(e.stationSentAt)), { color: GREEN });
      if (canSendFill() && !G.isCancelled(e)) d += '<button type="button" class="btn full vert sous" data-act="sendFill">Envoyer à la station</button>';
      h += ui.section('Compte station', 'fuel', '#2563EB', d);
    }
    return h;
  }

  G.views.expense = function (ctx) {
    var e = find(S.expenses, ctx.arg) || find(S.cExpenses, ctx.arg);
    if (!e) { ctx.head({ title: 'Dépense', back: true }); return '<div class="card"><p class="muted">Cette dépense est introuvable.</p></div>'; }
    var id = str(e.id), cat = str(e.category), when = num(e.createdAt) > 0 ? num(e.createdAt) : num(e.date);
    var gone = G.isCancelled(e), closed = C.isClosed(num(e.date)), verified = e.verified === true;
    ctx.head({ title: cat, sub: (str(e.byName) === '' ? '' : str(e.byName) + ' · ') + U.dateTime(when), back: true });
    var h = '<div class="tete"><b class="gros2">' + esc(U.money(num(e.amount)) + ' ' + cur()) + '</b><div class="pills">' +
      (S.pendingIds[id] ? ui.pill("En attente d'envoi", ORANGE_BG, ORANGE) : C.toCheck(e) ? ui.pill('À vérifier', AMBER, INK) : verified ? ui.pill('Vérifié par ' + dash(str(e.verifiedBy)), GREEN_BG, DGREEN) : '') +
      (str(e.truckPlate) !== '' ? ui.pill(str(e.truckPlate), NAVY2, '#fff') : '') + '</div></div>';
    if (gone) h += '<div class="card rouge">' + G.cancelledRow('expenses', e, true).replace(' data-go="expense/' + esc(id) + '"', '') + '</div>';
    else if (closed) h += '<div class="card">' + ui.note('Mois clôturé : cette dépense ne peut plus être modifiée ni annulée.', '#7C3AED', true) + '</div>';
    h += photoBox(id, e.hasPhoto === true, 'Pas de photo de reçu pour cette dépense.');

    var tr0 = find(S.trips, str(e.tripId)), d = '';
    var drv = G.is.driver(), mine = drv && str(e.byUid) === S.uid;
    if (tr0) d += ui.kv('Mission', C.route(tr0), drv ? { bold: true } : { color: BLUE, bold: true, go: 'trip/' + str(tr0.id) });
    if (str(e.byName) !== '') d += ui.kv('Saisi par', str(e.byName));
    d += ui.kv('Date', U.dateTime(when));
    if (dbl(e.liters) > 0) d += ui.kv('Litres', C.fmtLiters(dbl(e.liters)) + ' L') + ui.kv('Prix au litre', priceText(e) + ' ' + cur());
    if (num(e.odometer) > 0) d += ui.kv('Compteur', U.money(num(e.odometer)) + ' km');
    d += ui.kv('Payé avec', str(e.stationId) !== '' ? 'le compte station' : e.fromAdvance === true ? 'les frais de voyage' : str(e.paidBy) === 'chauffeur' ? 'la poche du chauffeur : à rembourser' : G.cpt.on() ? G.cpt.name(str(e.account)) || 'compte à ranger' : str(e.paidBy) === 'entreprise' ? "l'argent de l'entreprise" : 'la caisse');
    if (str(e.note) !== '') d += '<div class="kv"><span>Note</span><b data-notr>' + esc(str(e.note)) + '</b></div>';
    h += ui.section('Détails', C.catIcon(cat), C.catColor(cat), d);
    h += stationDetails(e);

    if ((G.has('depenses') || G.has('compta')) && !G.is.viewer() && C.toCheck(e) && !gone && !closed) h += '<button type="button" class="btn full vert sous" data-act="verify">Valider cette dépense</button>';
    var live = !gone && !closed && !G.is.viewer() && !C.isLocked(find(S.trips, str(e.tripId)));
    var canMod = live && ((G.has('depenses') && (!verified || G.is.owner())) || (mine && !verified)), canDel = live && canCancelExpense(e);
    var noteOnly = drv && str(e.stationId) !== '';   /* un plein fait avec un bon : le chauffeur complète seulement son explication */
    if (canMod || canDel) h += '<div class="row2 sous">' + (canMod ? '<button type="button" class="btn ghost" data-act="edit">' + (noteOnly ? 'Compléter l\'explication' : 'Modifier') + '</button>' : '') + (canDel ? '<button type="button" class="btn rougep" data-act="cancel">Annuler</button>' : '') + '</div>';
    if (mine && verified && !gone) h += ui.note('Dépense vérifiée par le gestionnaire : elle ne peut plus être modifiée.');
    if (G.is.owner() && verified && !gone && !closed && str(e.byRole) === 'chauffeur') h += ui.link('Retirer la validation', 'unverify');
    if (G.has('depenses') && !G.is.owner() && verified && !gone) h += ui.note("Dépense validée : seul le PDG peut la modifier ou l'annuler.");

    ctx.on('verify', function () { verify(e, true); });
    ctx.on('unverify', function () { verify(e, false); });
    ctx.on('edit', function () { if (noteOnly) editFillNote(e); else editExpense(e, str(e.tripId), cat); });
    ctx.on('cancel', function () { cancelExpense(e); });
    ctx.on('sendFill', function () {
      ui.choose('Envoyer à la station', [{ label: 'Photo + message (WhatsApp)', value: 0 }, { label: 'PDF avec les photos', value: 1 }], function (w) { if (w === 0) sendFill(e); else sendFillPdf(e); });
    });
    return h;
  };

  /* Un plein fait avec un bon : le chauffeur ne change que son explication (editFillNote) */
  function editFillNote(e) {
    ui.form("Compléter l'explication", ui.note("Les litres, le montant et les photos ne se modifient plus après l'enregistrement. Si une erreur a été faite, prévenez le gestionnaire.") +
      ui.field('Explication', 'note', str(e.note), 'Ex. la pompe a affiché un autre montant', { cap: 'sentences' }), 'Enregistrer', function (sh) {
      G.update('expenses', str(e.id), { note: sh.val('note') });
      ui.toast('Enregistré');
    });
  }

  /* ---------- Nouvelle dépense ---------- */
  /* Grille de grosses tuiles colorées, une par catégorie (pickCategory, categoryGrid) */
  function pickCategory(cb, only) {
    if (G.is.locked()) { G.lockedAlert(); return; }
    var picked = null, LIST = only && only.length ? C.CATS.filter(function (c) { return only.indexOf(c) >= 0; }) : C.CATS;
    var sh = ui.sheet('Type de dépense', '<div class="cats">' + LIST.map(function (c, i) {
      var col = C.catColor(c);
      return '<button type="button" data-i="' + i + '" style="background:' + ui.tint(col, 0.88) + ';border-color:' + ui.tint(col, 0.6) + '">' + ui.badge(C.catIcon(c), '#fff', col, 44) + '<b>' + esc(c) + '</b></button>';
    }).join('') + '</div>', { onClose: function () { if (picked) cb(picked); } });
    sh.body.querySelector('.cats').onclick = function (ev) { var b = ev.target.closest('[data-i]'); if (!b) return; picked = LIST[+b.getAttribute('data-i')]; sh.close(); };
  }
  G.pickCategory = pickCategory;

  var AMOUNT_HINT = { 'Carburant': 45000, 'Péage': 3000, 'Vidange': 35000, 'Pneus': 150000, 'Réparation': 25000, 'Police / route': 2000, 'Repas / hébergement': 5000, 'Prime chauffeur': 10000, 'Chargement': 15000, 'Dépannage': 30000 };
  var NOTE_LABEL = { 'Carburant': 'Station (facultatif)', 'Péage': 'Lieu du péage (facultatif)', 'Vidange': 'Garage (facultatif)', 'Pneus': 'Détail (facultatif)', 'Réparation': 'Panne réparée (facultatif)',
    'Police / route': 'Lieu du contrôle (facultatif)', 'Repas / hébergement': 'Où (facultatif)', 'Prime chauffeur': 'Motif (facultatif)', 'Chargement': 'Détail (facultatif)', 'Dépannage': 'Lieu de la panne, dépanneur (facultatif)' };
  function lastName(n) { var p = str(n).trim().split(/\s+/); return p[p.length - 1]; }
  /* Exemple de note selon la catégorie et le pays (exNote) */
  function exNote(cat) {
    var X = C.X, mid = C.exVal(X.MID), last = lastName(C.exVal(X.DRIVER));
    switch (cat) {
      case 'Carburant': return 'Ex. Station ' + C.exVal(X.STATION);
      case 'Péage': return 'Ex. ' + C.exVal(X.TOLL);
      case 'Vidange': return 'Ex. Garage ' + last + ', ' + mid;
      case 'Pneus': return 'Ex. 2 pneus arrière, garage ' + last;
      case 'Réparation': return 'Ex. Plaquettes de frein changées';
      case 'Police / route': return 'Ex. Contrôle de gendarmerie, ' + mid;
      case 'Repas / hébergement': return 'Ex. Déjeuner à ' + mid;
      case 'Prime chauffeur': return 'Ex. Prime voyage ' + C.exVal(X.CITY) + ' – ' + mid;
      case 'Chargement': return str(S.company.activity) === 'voyageurs' ? 'Ex. Chargement des bagages' : 'Ex. Manœuvres, 30 sacs de ciment';
      default: return 'Ex. Lavage du véhicule';
    }
  }
  function dayValue(ms) { var d = new Date(ms); function p(n) { return n < 10 ? '0' + n : '' + n; } return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  G.dayValue = dayValue;
  /* Jour choisi dans une case de date, en gardant l'heure de départ (pickDate) */
  G.dayPicked = function (value, base) {
    var d = new Date(base), v = str(value).split('-');
    if (v.length === 3 && +v[0] > 1990) d.setFullYear(+v[0], +v[1] - 1, +v[2]);
    return d.getTime();
  };

  /* presetTruck : véhicule déjà choisi (« + Vidange » sur la fiche d'un véhicule) */
  function editExpense(e, forTrip, presetCat, presetTruck) {
    var isNew = !e, cat = presetCat != null ? presetCat : e ? str(e.category) : C.CATS[0];
    var trip = find(S.trips, forTrip), col = C.catColor(cat), fuel = cat === C.FUEL, date0 = e ? num(e.date) : Date.now();
    var truckSel = e ? str(e.truckId) : '';
    if (truckSel === '' && trip) truckSel = str(trip.truckId);
    if (truckSel === '' && presetTruck) truckSel = presetTruck;
    /* Le chauffeur (v62) : pas de véhicule, de compte ni de date à choisir ; il répond à « Qui a payé ? » (payerChoice) */
    var drv = G.is.driver(), payer = !e ? (trip ? 'chauffeur' : '') : str(e.paidBy) !== '' ? str(e.paidBy) : e.fromAdvance === true ? 'chauffeur' : '';
    if (truckSel === '' && drv) { var mt = S.trucks.filter(function (x) { return S.myDriverId !== '' && str(x.driverId) === S.myDriverId; })[0]; if (mt) truckSel = str(mt.id); }
    var stSel = e ? str(e.stationId) : '';
    function byName(list, f) { return list.slice().sort(function (x, y) { return str(x[f]).localeCompare(str(y[f]), undefined, { sensitivity: 'base' }); }); }
    var h = '<div class="ligne">' + ui.badge(C.catIcon(cat), '#fff', col, 40) + '<span class="grow"><b class="gros3">' + esc(cat) + '</b><br><span class="small muted">' + esc(trip ? 'Voyage ' + C.route(trip) : 'Dépense générale') + '</span></span></div>';
    h += ui.moneyField('Montant (' + cur() + ')', 'amount', e ? num(e.amount) : 0, C.exMoney(AMOUNT_HINT[cat] || 5000));
    if (fuel) h += ui.field('Litres', 'liters', e && dbl(e.liters) > 0 ? C.fmtLiters(dbl(e.liters)) : '', 'Ex. 60', { mode: 'decimal' });
    if (C.needsKm(cat)) h += ui.moneyField('Compteur du véhicule (km)', 'km', e ? num(e.odometer) : 0, 'Ex. 125 400');
    h += ui.field(NOTE_LABEL[cat] || 'Précisez (facultatif)', 'note', e ? str(e.note) : '', exNote(cat), { cap: 'sentences' });
    var drSel = e ? str(e.driverId) : '', askDr = !drv && !trip && C.famOf(cat).by === 'driver';
    if (askDr) h += ui.select('Chauffeur concerné', 'driver', [['', 'Aucun']].concat(byName(S.drivers.filter(function (d) { return d.deleted !== true || str(d.id) === drSel; }), 'name').map(function (d) { return [str(d.id), str(d.name)]; })), drSel);
    if (!trip && !drv) h += ui.select('Véhicule concerné', 'truck', [['', 'Aucun']].concat(byName(S.trucks, 'plate').map(function (t) { return [str(t.id), str(t.plate)]; })), truckSel);
    if (fuel && !drv && (S.stations.length || stSel !== '')) {
      var opts = [['', 'Non (caisse ou frais de voyage)']].concat(byName(S.stations, 'name').map(function (s) { return [str(s.id), str(s.name)]; }));
      if (stSel !== '' && !find(S.stations, stSel)) opts.push([stSel, dash(str(e.stationName))]);
      h += ui.select('Payé avec le compte station', 'station', opts, stSel);
    }
    if (drv) h += '<div class="field"><span>Qui a payé ?</span>' + [['chauffeur', 'Moi', trip ? 'Frais de voyage ou ma poche : compté dans mes frais' : 'De ma poche : à rembourser'], ['entreprise', "L'entreprise", 'Le bureau choisira le compte']].map(function (o) {
      return '<label class="payeur"><input type="radio" name="payer" value="' + o[0] + '"' + (payer === o[0] ? ' checked' : '') + '><span><b>' + esc(o[1]) + '</b><small>' + esc(o[2]) + '</small></span></label>'; }).join('') + '</div>';
    if (trip && !drv) h += '<label class="check"><input type="checkbox" name="fromAdv"' + ((e ? e.fromAdvance === true : true) ? ' checked' : '') + '><span>Payé avec les frais de voyage du chauffeur</span></label>';
    if (G.cpt.on()) h += '<div data-box="acc">' + G.cpt.spend('account', e ? str(e.account) : '') + '</div>';
    if (!drv) h += ui.field('Date', 'date', dayValue(date0), '', { type: 'date' });
    h += ui.photoPicker('Photo du reçu ou de la facture', e && e.hasPhoto === true ? 'Une photo est déjà jointe. Une nouvelle photo la remplacera.' : "Aucune photo pour l'instant.");

    var sh = ui.form(isNew ? 'Nouvelle dépense' : 'Modifier la dépense', h, 'Enregistrer', function (sh) {
      var amt = U.parseMoney(sh.val('amount')), E = sh.form.elements;
      if (amt <= 0) { ui.toast('Indiquez le montant.'); return false; }
      var date = drv ? date0 : G.dayPicked(sh.val('date'), date0), paid = drv ? (sh.form.querySelector('input[name=payer]:checked') || {}).value || '' : '';
      if (drv && paid === '') { ui.toast("Qui a payé ? Touchez « Moi » ou « L'entreprise »."); return false; }
      if (C.isClosed(date)) { ui.toast('Ce mois est clôturé : choisissez une autre date.'); return false; }
      var m = {}, k;
      if (e) for (k in e) if (Object.prototype.hasOwnProperty.call(e, k) && k !== 'id') m[k] = e[k];
      var st = E.station ? E.station.value : stSel;
      m.category = cat; m.amount = amt; m.note = sh.val('note'); m.date = date;
      m.tripId = trip ? str(trip.id) : '';
      var tr0 = find(S.trucks, E.truck ? E.truck.value : truckSel);
      m.truckId = tr0 ? str(tr0.id) : ''; m.truckPlate = tr0 ? str(tr0.plate) : '';
      m.fromAdvance = !!trip && (drv ? paid === 'chauffeur' : !!E.fromAdv && E.fromAdv.checked) && st === '';
      if (drv) m.paidBy = paid;
      else if (trip && str(m.paidBy) !== '') m.paidBy = m.fromAdvance ? 'chauffeur' : 'entreprise';   /* la réponse du chauffeur à « Qui a payé ? » suit la correction */
      if (fuel && !drv) {
        var stn = find(S.stations, st);
        if (st === '') { delete m.stationId; delete m.stationName; delete m.paidWith; }
        else if (stn) { m.stationId = st; m.stationName = str(stn.name); m.paidWith = 'station'; }
      }
      /* le compte d'où l'argent est sorti (v42) : seulement quand c'est l'entreprise qui paie */
      if (G.cpt.on()) {
        var ac = m.fromAdvance || str(m.stationId) !== '' ? '' : sh.val('account');
        if (ac === '' && !m.fromAdvance && str(m.stationId) === '' && isNew) { ui.toast('Choisissez le compte qui a payé.'); return false; }
        if (ac) m.account = ac; else delete m.account;
      }
      if (E.driver) m.driverId = E.driver.value;
      if (E.liters) m.liters = U.parseDouble(E.liters.value);
      if (E.km) m.odometer = U.parseMoney(E.km.value);
      if (isNew) {
        m.createdAt = Date.now(); m.byUid = S.uid; m.byName = S.userName; m.byRole = S.role;
        if (!E.driver) m.driverId = drv ? S.myDriverId : trip ? str(trip.driverId) : '';
        m.hasPhoto = false;
        var staff = G.has('depenses');
        m.verified = staff; m.verifiedBy = staff ? S.userName : ''; m.verifiedAt = staff ? Date.now() : 0;
      }
      var ref = isNew ? G.newRef('expenses') : G.col('expenses').doc(str(e.id)), b = G.batch();
      if (sh.photo) { m.hasPhoto = true; b.set(G.col('receipts').doc(ref.id), { img: sh.photo, byUid: S.uid, createdAt: Date.now() }); }
      /* Nouvelle dépense : la fiche entière. Modification : seulement les cases changées. */
      if (isNew) { m.updatedAt = Date.now(); b.set(ref, m); }
      else {
        var up = G.changes(e, m);
        if (!up && !sh.photo) { ui.toast('Enregistré'); return; }
        up = up || {}; up.updatedAt = Date.now(); b.update(ref, up);
      }
      b.commit().catch(G.refused());
      G.audit(isNew ? 'Dépense ajoutée' : 'Dépense modifiée', cat + ' · ' + U.money(amt) + ' ' + cur() + (trip ? ' · ' + C.route(trip) : '') + (!isNew && num(e.amount) !== amt ? ' (avant : ' + U.money(num(e.amount)) + ' ' + cur() + ')' : ''));
      if (sh.photo && G.photoForget) G.photoForget(ref.id);
      ui.toast(drv ? "Enregistré. Envoi automatique dès qu'il y a du réseau." : 'Enregistré');
    });
    if (sh && G.cpt.on()) {
      var F0 = sh.form.elements, bx = sh.form.querySelector('[data-box=acc]'), seeAcc = function () { bx.hidden = !!(F0.fromAdv && F0.fromAdv.checked && !(F0.station && F0.station.value)) || !!(F0.station && F0.station.value); };
      sh.form.addEventListener('change', seeAcc); seeAcc();
    }
    if (sh) ui.photoWire(sh);
  }
  G.editExpense = editExpense;
  G.common.expenseNew = function () { if (G.has('depenses') && !G.is.viewer()) pickCategory(function (c) { editExpense(null, null, c); }); };
})();
