/* Gestion Transport Pro — Comptabilité : performance mois par mois, fiche d'un mois (rapport, export, contrôle, clôture), détail des dépenses,
   par chauffeur, par véhicule, carburant, salaires.
   Repris de MainActivity.java (renderCompta, renderMonths, renderMonth, renderSum, addDriversCard, addFuelCard, renderFuel, renderSalaries,
   renderSalary, editSalary, editOtherEmployee, payEntry, payslipPdf, setClosedUntil, runReport), avec les mêmes mots et les mêmes cases.
   Un salaire versé ou une avance compte dans les dépenses ; rien ne s'efface : une ligne de salaire s'annule avec un motif. */
(function () {
  'use strict';
  var G = window.GTP, S = G.S, U = window.GTP_U, IC = window.GTP_IC, I = window.GTP_I18N, C = G.calc, ui = G.ui, D = G.docs;
  var esc = U.esc, str = U.str, num = U.num, dbl = U.dbl, find = U.find;
  var BLUE = '#1E3A8A', BLUE_BG = '#EFF6FF', GREEN = '#047857', GREEN_BG = '#ECFDF5', RED = '#B91C1C', RED_BG = '#FEE2E2', ORANGE = '#92400E', ORANGE_BG = '#FEF3C7',
    GREY = '#4B5563', DGREEN = '#065F46', DRED = '#991B1B', LINE = '#E5E7EB', VIOLET = '#7C3AED', FUELB = '#2563EB';
  var DAY = 86400000;
  var COMPTA_TABS = ['Par mois', 'Factures', 'Par chauffeur', 'Par véhicule', 'Performance', 'Salaires', 'Carburant'];
  var PERIODS = ["aujourd'hui", 'cette semaine', 'ce mois', 'cette année'];
  function cur() { return G.cur(); }
  function cash(v) { return U.money(v) + ' ' + cur(); }
  function plus(v) { return (v >= 0 ? '+' : '') + cash(v); }
  function inR(v, s, e) { return v >= s && v < e; }
  function periodLabel() { return PERIODS[G.tabs.period] || PERIODS[2]; }
  function periodChips() { return ui.filters([['Période', ui.chips(['Jour', 'Semaine', 'Mois', 'Année'], G.tabs.period, 'period')]]); }
  function onPeriod(ctx) { ctx.on('period', function (a) { G.tabs.period = +a.getAttribute('data-arg'); G.refresh(); }); }
  function companyRef() { return G.db.collection('companies').doc(S.companyId); }
  function comptaTabIds() { return [0, 2, 3]; }   /* les lignes de la rubrique Performance ; Salaires (5) est une page de la rubrique Argent (v41) */   /* Factures (1) et Carburant (6) ont leur propre rubrique depuis la v13 */
  function card(inner) { return '<div class="card">' + inner + '</div>'; }
  function list(rows) { return '<div class="list plat">' + rows.join('') + '</div>'; }

  /* Case de chiffre clé (keyStat) et ligne du résumé (sumRow) */
  /* Recettes, dépenses et bénéfice d'une liste (mois, chauffeurs, véhicules) : rows = [[nom, page, recettes, dépenses]] ; chaque case montre une ligne par nom (v41) */
  function perfBand(ctx, rows, note) {
    var r = 0, d = 0;
    rows.forEach(function (x) { r += x[2]; d += x[3]; });
    ctx.on('stat', function (a) {
      var k = a.getAttribute('data-arg'), L = [];
      rows.forEach(function (x) { var v = k === 'rec' ? x[2] : k === 'dep' ? x[3] : x[2] - x[3]; if (v !== 0) L.push([x[0], cash(v), k === 'dep' || v < 0 ? RED : GREEN, x[1]]); });
      if (k === 'rec') ui.detail('Recettes', cash(r), GREEN, L, note);
      else if (k === 'dep') ui.detail('Dépenses', cash(d), RED, L, note);
      else ui.detail('Bénéfice', cash(r - d), r - d >= 0 ? GREEN : RED, L, note);
    });
    return ui.band([['Recettes · ' + cur(), U.money(r), '#86EFAC', 'rec'], ['Dépenses · ' + cur(), U.money(d), '#FCA5A5', 'dep'], ['Bénéfice · ' + cur(), U.money(r - d), r - d >= 0 ? '' : '#FCA5A5', 'ben']]);
  }
  function keyStats(fg) {
    var ben = fg[0] - fg[2];
    return ui.band([['Recettes · ' + cur(), U.money(fg[0]), '#86EFAC', 'rec'], ['Dépenses · ' + cur(), U.money(fg[2]), '#FCA5A5', 'dep'], ['Bénéfice · ' + cur(), U.money(ben), ben >= 0 ? '#86EFAC' : '#FCA5A5', 'ben'], ['Encaissé · ' + cur(), U.money(fg[1]), '', 'enc']]);
  }
  function sumRow(icon, color, title, sub, value, valCls, to) {
    var o = { icon: icon, color: color, title: title, sub: sub, val: value === '' ? null : value, valCls: valCls || '' };
    if (to.charAt(0) === '!') o.act = to.substring(1); else o.go = to;
    return ui.row(o);
  }
  /* Les salaires se lisent seulement avec le droit de payer (règles de la base) : pour les autres, ils manquent dans les dépenses, et on le dit. */
  function noPayNote() { return G.canPay() ? '' : '<p class="small muted">Salaires et avances non compris : vous n\'y avez pas accès.</p>'; }
  function dueCount() { var n = 0; S.clients.forEach(function (cl) { if (C.clientBalance(str(cl.id))[2] > 0) n++; }); return n; }
  function dueSub(n) { return n === 0 ? 'personne ne doit' : n + ' client' + (n > 1 ? 's doivent' : ' doit'); }

  /* ---------- Comptabilité ---------- */
  var allMonths = false, payMonthOffset = 0, salaryFilter = 0;

  /* Consommation de carburant : dans la rubrique Carburant du menu (avant : un onglet de la Comptabilité) */
  G.views.conso = function (ctx) {
    ctx.head({ title: 'Consommation de carburant', sub: 'Par véhicule et par chauffeur' });
    if (!G.has('compta')) return card('<p class="muted">La comptabilité n\'est pas dans vos tâches. Demandez au PDG si vous en avez besoin.</p>');
    onPeriod(ctx);
    return fuel(ctx, U.periodStart(G.tabs.period));
  };
  G.views.compta = function (ctx) {
    var tab = parseInt(String(ctx.arg || '').split('/')[0], 10) || 0;
    var paie = tab === 5 && G.has('compta') && G.canPay();
    if (paie) ctx.head({ title: 'Salaires', sub: payMonthLabel(), action: !G.is.viewer() ? { label: '+ Employé', act: 'staffNew' } : null });
    else ctx.head({ title: 'Performance', sub: 'Recettes, dépenses et bénéfice', action: G.has('depenses') ? { label: '+ Dépense', act: 'expenseNew' } : null });
    if (!G.has('compta')) {
      return card('<p class="muted">La comptabilité n\'est pas dans vos tâches. Demandez au PDG si vous en avez besoin.</p>') +
        (G.has('clients') ? '<button type="button" class="btn full" data-go="clients/0">Clients et créances</button>' : '');
    }
    if (tab === 1) return G.views.invoices(ctx);
    if (tab === 6) return G.views.conso(ctx);
    if (paie) { G.tabs.compta = 5; return salaries(ctx); }
    var ids = comptaTabIds();
    if (tab === 4 || ids.indexOf(tab) < 0) tab = 0;
    G.tabs.compta = tab;
    onPeriod(ctx);
    var h = ui.tabs(ids.map(function (i) { return COMPTA_TABS[i]; }), ids.indexOf(tab), 'compta/', ids.map(String));
    var start = U.periodStart(G.tabs.period);
    if (tab === 2) return h + driversCard(ctx, start);
    if (tab === 3) return h + trucksCard(ctx, start);
    return h + months(ctx);
  };

  /* Par chauffeur (addDriversCard) */
  function driversCard(ctx, start) {
    var rows = [], P = [];
    S.drivers.slice().sort(function (a, b) { return str(a.name).localeCompare(str(b.name), undefined, { sensitivity: 'base' }); }).forEach(function (d) {
      var id = str(d.id), n = 0, rec = 0, dep = 0;
      S.trips.forEach(function (t) { if (str(t.driverId) === id && num(t.departAt) >= start) { n++; rec += num(t.price); } });
      S.expenses.forEach(function (e) { if (num(e.date) >= start && C.expenseOfDriver(e, id)) dep += num(e.amount); });
      if (n === 0 && dep === 0) return;
      var ben = rec - dep;
      P.push([str(d.name), 'driverView/' + id, rec, dep]);
      rows.push('<button type="button" class="item" data-go="driverView/' + esc(id) + '">' + ui.badge('person', BLUE, BLUE_BG, 36) + '<span class="grow"><b data-notr>' + esc(str(d.name)) + '</b><span>' +
        esc(n + ' mission' + (n > 1 ? 's' : '') + ' · recettes ' + U.money(rec) + ' · dépenses ' + U.money(dep)) + '</span></span><span class="val ' + (ben >= 0 ? 'pos' : 'neg') + '">' + esc(plus(ben)) + '</span>' + IC('chevron', 18, 'chev') + '</button>');
    });
    return perfBand(ctx, P, 'Chaque chauffeur, ' + periodLabel() + '.') + periodChips() + (rows.length ? ui.box(rows, ui.th('Chauffeur', 'Missions, recettes et dépenses', { badge: 36, val: 'Bénéfice' })) + '<p class="small muted">Touchez un nom pour ouvrir sa fiche.</p>'
      : card('<p class="muted">Aucune mission sur cette période.</p>'));
  }
  /* Par véhicule */
  function trucksCard(ctx, start) {
    if (!S.trucks.length) return card('<p class="muted">Ajoutez votre premier véhicule avec « + Véhicule ».</p>');
    var P = [], rows = S.trucks.slice().sort(function (a, b) { return str(a.plate).localeCompare(str(b.plate), undefined, { sensitivity: 'base' }); }).map(function (tr) {
      var id = str(tr.id), p = C.truckProfit(id, start), n = 0, rec = 0;
      S.trips.forEach(function (t) { if (str(t.truckId) === id && num(t.departAt) >= start) { n++; rec += num(t.price); } });
      P.push([str(tr.plate), 'truck/' + id, rec, rec - p]);
      return '<button type="button" class="item" data-go="truck/' + esc(id) + '">' + ui.badge(C.vtypeIcon(C.vtypeOf(tr)), BLUE, BLUE_BG, 36) + '<span class="grow"><b data-notr>' + esc(str(tr.plate)) + '</b><span>' + esc(C.vtypeLabel(tr)) + '</span><span>' +
        esc(n + ' voyage' + (n > 1 ? 's' : '') + ' · recettes ' + U.money(rec) + ' · dépenses ' + U.money(rec - p)) + '</span></span><span class="val ' + (p >= 0 ? 'pos' : 'neg') + '">' + esc(plus(p)) + '</span>' + IC('chevron', 18, 'chev') + '</button>';
    });
    return perfBand(ctx, P, 'Chaque véhicule, ' + periodLabel() + '.') + periodChips() + ui.box(rows, ui.th('Véhicule', 'Type, voyages, recettes et dépenses', { badge: 36, val: 'Bénéfice' })) + '<p class="small muted">Touchez un véhicule pour ouvrir sa fiche.</p>';
  }

  /* Carburant (addFuelCard, renderFuel) */
  function fuel(ctx, start) {
    ctx.on('fuelPrice', function () { G.editSettings(); });
    var liters = 0, amount = 0, count = 0, h = '';
    S.expenses.forEach(function (e) {
      if (str(e.category) !== C.FUEL || num(e.date) < start) return;
      liters += dbl(e.liters); amount += num(e.amount); count++;
    });
    if (count > 0 || S.trucks.length) {
      var c = count === 0 ? '<p class="muted">Aucun plein enregistré sur cette période.</p>' : '';
      /* Les cases en haut, comme les autres pages (v41) ; la moyenne de chaque véhicule est dans « Classement des véhicules » */
      ctx.on('stat', function (a) {
        var k = a.getAttribute('data-arg'), L = [];
        S.expenses.slice().sort(function (x, y) { return num(y.date) - num(x.date); }).forEach(function (e) {
          if (str(e.category) !== C.FUEL || num(e.date) < start) return;
          var tr = find(S.trucks, str(e.truckId)), li = dbl(e.liters), am = num(e.amount), pl = tr ? str(tr.plate) : str(e.truckPlate) !== '' ? str(e.truckPlate) : 'Véhicule pas noté', d = U.date(num(e.date)) + (str(e.byName) !== '' ? ' · ' + str(e.byName) : '');
          if (k === 'am') L.push([d, cash(am), RED, 'expense/' + str(e.id), pl, am]);
          else if (li > 0) L.push(k === 'li' ? [d, C.fmtLiters(li) + ' L', '', 'expense/' + str(e.id), pl, li] : [d + ' · ' + pl, U.money(Math.round(am / li)) + ' ' + cur(), '', 'expense/' + str(e.id)]);
        });
        if (k === 'am') ui.detail('Carburant', cash(amount), RED, L, 'Chaque plein de la période, par véhicule.');
        else if (k === 'li') ui.detail('Litres', C.fmtLiters(liters) + ' L', '', L, 'Chaque plein de la période, par véhicule.', { money: function (v) { return C.fmtLiters(v) + ' L'; } });
        else ui.detail('Prix moyen du litre', liters > 0 ? U.money(Math.round(amount / liters)) + ' ' + cur() : '-', '', L, 'Le prix du litre de chaque plein.');
      });
      h += ui.band([['Carburant · ' + cur(), U.money(amount), '#FCA5A5', 'am'], ['Litres', liters > 0 ? U.money(Math.round(liters)) : '0', '', 'li'], ['Prix moyen du litre · ' + cur(), liters > 0 ? U.money(Math.round(amount / liters)) : '-', '', 'px']]) + periodChips();
      /* Chaque véhicule sur la période choisie : pleins, litres, coût, kilomètres et coût au kilomètre (v19) */
      var per = '';
      S.trucks.forEach(function (t) {
        var tid = str(t.id), n = 0, li = 0, am = 0, mn = Infinity, mx = 0;
        S.expenses.forEach(function (e) {
          if (str(e.category) !== C.FUEL || num(e.date) < start || str(e.truckId) !== tid) return;
          n++; li += dbl(e.liters); am += num(e.amount); var o = num(e.odometer); if (o > 0) { mn = Math.min(mn, o); mx = Math.max(mx, o); }
        });
        if (!n) return;
        var km = mx > mn ? mx - mn : 0;
        per += '<button type="button" class="item" data-go="truck/' + esc(tid) + '">' + ui.badge('fuel', FUELB, ui.tint(FUELB, 0.85), 34) + '<span class="grow"><b data-notr>' + esc(str(t.plate)) + '</b><span>' +
          esc(n + ' plein(s) · ' + C.fmtLiters(li) + ' L' + (km > 0 ? ' · ' + U.money(km) + ' km' : '')) + '</span>' + (km > 0 ? '<span>' + esc(U.money(Math.round(am / km)) + ' ' + cur() + ' par km') + '</span>' : '') +
          '</span><span class="val neg">' + esc(U.money(am)) + '</span>' + IC('chevron', 18, 'chev') + '</button>';
      });
      h += per ? ui.box(per, ui.th('Véhicule', 'Pleins, litres, kilomètres et coût au kilomètre', { badge: 34, val: 'Carburant' })) : card(c);
    }
    var rank = [];
    S.trucks.forEach(function (t) {
      var cons = C.consumption(str(t.id));
      if (cons <= 0) return;
      var amt = 0, minO = Infinity, maxO = 0;
      C.fuelFills(str(t.id)).forEach(function (f) { amt += num(f.amount); var o = num(f.odometer); if (o > 0) { minO = Math.min(minO, o); maxO = Math.max(maxO, o); } });
      rank.push([t, cons, maxO > minO ? amt / (maxO - minO) : 0]);
    });
    if (rank.length) {
      rank.sort(function (a, b) { return a[1] - b[1]; });
      h += ui.section('Classement des véhicules', 'truck', BLUE, '<p class="small muted">Du plus économe au plus gourmand (moyenne depuis le début, sur tous les pleins).</p>' + rank.map(function (r, k) {
        return ui.kv((k + 1) + '. ' + str(r[0].plate) + ' · ' + C.f1(r[1]) + ' L/100', r[2] > 0 ? U.money(Math.round(r[2])) + ' ' + cur() + '/km' : '', { go: 'truck/' + str(r[0].id) });
      }).join(''));
    }
    var an = C.fuelChecks(start, Infinity), a = '';
    if (!an.length) a += '<p class="fort" style="color:' + GREEN + '">Aucune anomalie sur cette période.</p>';
    else a += list(an.map(function (x) {
      return '<button type="button" class="item" data-go="expense/' + esc(x[4]) + '"><span class="grow"><b style="color:' + (x[5] === 'r' ? RED : ORANGE) + '">' + esc(x[2] + ' · ' + x[1]) + '</b><span>' + esc(x[0] + ' · ' + x[3]) + '</span></span>' + IC('chevron', 18, 'chev') + '</button>';
    }));
    if (C.coFuelPrice() <= 0 && G.is.owner()) a += ui.link("Indiquer le prix officiel du litre (Infos de l'entreprise)", 'fuelPrice');
    h += ui.section('Anomalies · ' + periodLabel(), 'warning', an.length ? RED : GREEN, a);
    return h + '<p class="small muted">Pour des contrôles justes : saisir les litres et le compteur à chaque plein, et la capacité du réservoir sur la fiche de chaque véhicule.</p>';
  }

  /* ---------- Performance : une ligne par mois (renderMonths) ---------- */
  function statePill(st) { return st === 'clos' ? ui.pill('Clôturé', GREEN_BG, DGREEN) : st === 'cours' ? ui.pill('En cours', BLUE_BG, BLUE) : ui.pill('À clôturer', ORANGE_BG, ORANGE); }
  function months(ctx) {
    ctx.on('older', function () { allMonths = true; if (!S.fullHistory) G.loadFullHistory(); else G.refresh(); });
    var first = C.monthStart(), k = new Date(C.monthStart()), rows = [], more = false, P = [];
    S.trips.forEach(function (t) { var d = num(t.departAt); if (d > 0) first = Math.min(first, d); });
    S.expenses.forEach(function (x) { var d = num(x.date); if (d > 0) first = Math.min(first, d); });
    while (k.getTime() + 31 * DAY > first) {
      if (rows.length >= 12 && !allMonths) { more = true; break; }
      var ms = k.getTime(), me = C.nextMonth(ms), fg = C.periodFigures(ms, me), st = C.monthState(ms, me), ben = fg[0] - fg[2];
      var col = st === 'clos' ? GREEN : st === 'cours' ? BLUE : ORANGE;
      P.push([C.monthName(ms), 'month/' + ms, fg[0], fg[2]]);
      rows.push('<button type="button" class="item" data-go="month/' + ms + '">' + ui.badge(st === 'clos' ? 'lock' : 'history', col, ui.tint(col, 0.85), 36) + '<span class="grow"><b>' + esc(C.monthName(ms)) + '</b><span>' + esc('Recettes ' + cash(fg[0]) + ' · dépenses ' + cash(fg[2])) + '</span><span class="fort ' + (ben >= 0 ? 'pos' : 'neg') + '">' +
        esc('Bénéfice ' + cash(ben)) + '</span>' + (fg[0] > 0 || fg[2] > 0 ? '<span class="parts"><i style="width:' + (fg[0] * 100 / Math.max(1, fg[0] + fg[2])).toFixed(1) + '%;background:#047857"></i><i style="width:' + (fg[2] * 100 / Math.max(1, fg[0] + fg[2])).toFixed(1) + '%;background:#DC2626"></i></span>' : '') + '</span>' + statePill(st) + IC('chevron', 18, 'chev') + '</button>');
      k.setMonth(k.getMonth() - 1);
    }
    return perfBand(ctx, P, 'Chaque mois de la liste.') + ui.box(rows, ui.th('Mois', 'Recettes, dépenses et bénéfice', { badge: 36, pill: 'État' })) + noPayNote() +
      '<p class="small muted">Touchez un mois pour son rapport PDF, l\'export Excel et la clôture. Un mois clôturé ne peut plus être modifié.</p>' +
      (more || !S.fullHistory ? ui.link('Afficher les mois anciens', 'older') : '');
  }

  /* Clôture et réouverture (setClosedUntil) : le PDG seulement */
  function setClosedUntil(ms) {
    if (G.is.locked()) { G.lockedAlert(); return; }
    var before = C.closedUntil();
    companyRef().update({ closedUntil: ms, updatedAt: Date.now() }).catch(G.refused('Refusé'));
    G.audit(ms > before ? 'Comptes clôturés' : 'Mois rouvert', "jusqu'au " + U.date(ms - 1));
    ui.toast('Enregistré');
  }
  /* Rapport PDF et export Excel d'un mois (runReport) */
  function runReport(csv, ms, me, label) {
    ui.toast('Préparation…');
    if (csv) {
      var f = D.exportCsv(ms, me, label);
      G.pdfLast = f;
      G.sharePdf(f.blob, f.name, I.t('Export') + ' ' + label + ' – ' + S.companyName, 'Export Excel');
    } else {
      D.reportPdf(ms, me, label).then(function (r) {
        G.pdfLast = r;
        G.sharePdf(r.blob, r.name, I.t('Rapport') + ' ' + label + ' – ' + S.companyName, 'Rapport ' + label);
      }, function (e) { ui.alert('Rapport impossible', String(e && e.message || '')); });
    }
    G.audit(csv ? 'Export Excel' : 'Rapport PDF', label);
  }

  /* ---------- Fiche d'un mois (renderMonth) ---------- */
  G.views.month = function (ctx) {
    var ms = parseInt(ctx.arg, 10);
    if (!ms || !G.has('compta')) { ctx.head({ title: 'Mois', back: true }); return card('<p class="muted">Ce mois est introuvable.</p>'); }
    var me = C.nextMonth(ms), label = C.monthName(ms), st = C.monthState(ms, me), fg = C.periodFigures(ms, me);
    ctx.head({ title: label, sub: st === 'clos' ? 'Clôturé' : st === 'cours' ? 'En cours' : 'À clôturer', back: true });
    var nat = C.natureTotals(ms, me), nExp = 0, due = C.receivables(), nDue = dueCount(), mk = '/' + ms, sal = 0;
    S.expenses.forEach(function (e) { if (inR(num(e.date), ms, me)) nExp++; });
    var rows = [sumRow('map', BLUE, 'Dépenses des missions', 'carburant, péage, route…', U.money(nat[0]), '', 'sum/mis' + mk),
      sumRow('wrench', BLUE, 'Entretien des véhicules', 'vidange, pneus, réparation', U.money(nat[1]), '', 'sum/ent' + mk)];
    if (G.canPay()) {
      S.payroll.forEach(function (p) { var kd = str(p.kind); if ((kd === 'salaire' || kd === 'avance') && inR(num(p.date), ms, me)) sal += num(p.amount); });
      rows.push(sumRow('person', BLUE, 'Salaires et avances', null, U.money(sal), '', '!salaries'));
    }
    rows.push(sumRow('box', GREY, 'Frais généraux', 'assurance, garage, bureau…', U.money(nat[2]), '', 'sum/gen' + mk),
      sumRow('chart', VIOLET, 'Répartition par catégorie', null, '', '', 'sum/cat' + mk),
      sumRow('receipt', RED, 'Toutes les dépenses du mois', nExp + ' dépense' + (nExp > 1 ? 's' : ''), '', '', 'sum/all' + mk),
      sumRow('receipt', due > 0 ? RED : GREEN, 'Créances clients (à ce jour)', dueSub(nDue), U.money(due), due > 0 ? 'neg' : 'pos', 'sum/due'));
    ctx.on('salaries', function () {
      var a = new Date(), b = new Date(ms);
      payMonthOffset = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
      G.go('compta/5');
    });
    ctx.on('report', function () { runReport(false, ms, me, label); });
    ctx.on('stat', function (a) {
      var k = a.getAttribute('data-arg'), L = [], bc = {}, sal = 0;
      function inM(x) { return x >= ms && x < me; }
      if (k === 'rec') {
        C.sortedTrips().forEach(function (t) { if (inM(num(t.departAt)) && num(t.price) > 0) L.push([U.date(num(t.departAt)) + ' · ' + C.route(t), U.money(num(t.price)), GREEN, 'trip/' + str(t.id), str(t.client) !== '' ? str(t.client) : 'Sans client', num(t.price)]); });
        ui.detail('Recettes', U.money(fg[0]) + ' ' + cur(), GREEN, L, 'Le prix de chaque voyage du mois, le plus récent en haut.', { money: U.money });
      } else if (k === 'enc') {
        S.payments.filter(function (p) { return inM(num(p.date)) && p.cancelled !== true; }).sort(function (x, y) { return num(y.date) - num(x.date); }).forEach(function (p) {
          var t = find(S.trips, str(p.tripId)), kc = find(S.clients, str(p.clientId)); L.push([U.date(num(p.date)) + ' · ' + (str(p.method) || '—') + (t ? ' · ' + C.route(t) : ''), '+' + U.money(num(p.amount)), BLUE, t ? 'trip/' + str(t.id) : '', kc ? str(kc.name) : t && str(t.client) !== '' ? str(t.client) : 'Sans client', num(p.amount)]); });
        ui.detail('Encaissé', U.money(fg[1]) + ' ' + cur(), BLUE, L, 'Chaque paiement reçu pendant le mois, le plus récent en haut.', { money: U.money });
      } else {
        S.expenses.forEach(function (x) { if (inM(num(x.date)) && x.cancelled !== true) bc[str(x.category)] = (bc[str(x.category)] || 0) + num(x.amount); });
        S.payroll.forEach(function (p) { var kd = str(p.kind); if ((kd === 'salaire' || kd === 'avance') && inM(num(p.date)) && p.cancelled !== true) sal += num(p.amount); });
        Object.keys(bc).sort(function (x, y) { return bc[y] - bc[x]; }).forEach(function (c) { L.push([c, U.money(bc[c]), RED]); });
        if (sal > 0) L.push(['Salaires et avances', U.money(sal), RED]);
        if (k === 'dep') {
          /* une ligne par catégorie (v37) ; touchée, elle montre ses dépenses */
          var LD = [];
          S.expenses.slice().sort(function (x, y) { return num(y.date) - num(x.date); }).forEach(function (x) {
            if (!inM(num(x.date)) || x.cancelled === true) return;
            LD.push([U.date(num(x.date)) + (str(x.truckPlate) !== '' ? ' · ' + str(x.truckPlate) : '') + (str(x.byName) !== '' ? ' · ' + str(x.byName) : ''), U.money(num(x.amount)), RED, 'expense/' + str(x.id), str(x.category) !== '' ? str(x.category) : 'Autre', num(x.amount)]);
          });
          if (sal > 0) LD.push(['Salaires et avances', U.money(sal), RED]);
          ui.detail('Dépenses', U.money(fg[2]) + ' ' + cur(), RED, LD, 'Les dépenses du mois, par catégorie.', { money: U.money, gtr: 1 });
        }
        else ui.detail('Bénéfice', U.money(fg[0] - fg[2]) + ' ' + cur(), fg[0] - fg[2] >= 0 ? GREEN : RED, [['Recettes', U.money(fg[0]), GREEN]].concat(L.map(function (l) { return [l[0], '− ' + l[1], RED]; })), 'Les recettes, moins les dépenses du mois.');
      }
    });
    ctx.on('csv', function () { runReport(true, ms, me, label); });
    var h = keyStats(fg) + noPayNote() + '<p class="small muted">Touchez une ligne pour voir le détail du mois.</p>' + card(list(rows)) +
      card('<b>Rapport et export du mois</b><div class="row2 sous"><button type="button" class="btn" data-act="report">Rapport PDF</button><button type="button" class="btn ghost vertt" data-act="csv">Export Excel</button></div>');

    var nt = 0, nck = 0, nc = 0;
    S.trips.forEach(function (t) { if (inR(num(t.departAt), ms, me)) nt++; });
    S.expenses.forEach(function (x) { if (inR(num(x.date), ms, me) && C.toCheck(x)) nck++; });
    S.cExpenses.forEach(function (x) { if (inR(num(x.date), ms, me)) nc++; });
    S.cTrips.forEach(function (x) { if (inR(num(x.departAt), ms, me)) nc++; });
    S.cPayments.forEach(function (x) { if (inR(num(x.date), ms, me)) nc++; });
    h += ui.section('Contrôle du mois', 'check', BLUE, ui.kv('Voyages', String(nt)) + ui.kv('Reçus à vérifier', String(nck), { go: 'activity/0' }) + ui.kv('Saisies annulées (hors calculs)', String(nc), { go: 'trash' }));

    var cu = C.closedUntil(), cl = '';
    if (st === 'clos') {
      cl += '<p class="small fort" style="color:' + DGREEN + '">Mois clôturé : ses dépenses, paiements et prix de voyages ne peuvent plus être modifiés ni annulés.</p>';
      if (G.is.owner() && cu === me) cl += ui.link('Rouvrir ce mois', 'reopen');
    } else if (st === 'cours') cl += '<p class="small muted">Le mois n\'est pas terminé : il pourra être clôturé à partir du 1er du mois suivant.</p>';
    else if (!G.is.owner()) cl += '<p class="small muted">À clôturer par le PDG, une fois les comptes vérifiés.</p>';
    else {
      var un = 0;
      S.expenses.forEach(function (x) { if (num(x.date) < me && num(x.date) >= cu && C.toCheck(x)) un++; });
      cl += '<p class="small muted">' + (cu < ms ? 'Les mois précédents encore ouverts seront aussi clôturés.' : 'Une fois les comptes vérifiés, clôturez le mois pour qu\'ils ne bougent plus.') + '</p>' +
        '<button type="button" class="btn full violet sous" data-act="close">' + esc('Clôturer ' + label) + '</button>';
      ctx.on('close', function () {
        if (un > 0) { ui.alert('Reçus à vérifier', 'Il reste ' + un + ' saisie(s) de chauffeur non vérifiée(s) jusqu\'à fin ' + label + '. Vérifiez-les d\'abord.'); return; }
        ui.confirm('Clôturer ' + label + ' ?', 'Les dépenses, paiements et prix des voyages jusqu\'à fin ' + label + ' ne pourront plus être modifiés ni annulés.', 'OK', function () { setClosedUntil(me); });
      });
    }
    ctx.on('reopen', function () {
      ui.confirm('Rouvrir ' + label + ' ?', "Les saisies de ce mois pourront de nouveau être modifiées. L'action est notée dans l'historique.", 'OK', function () { setClosedUntil(ms); });
    });
    return h + ui.section('Clôture', 'lock', VIOLET, cl);
  };

  /* ---------- Détail d'une ligne du résumé (renderSum) : sum/<genre> ou sum/<genre>/<début du mois> ---------- */
  G.views.sum = function (ctx) {
    var a = String(ctx.arg || '').split('/'), k = a[0], start = U.periodStart(G.tabs.period), end = Infinity, byMonth = false;
    if (a[1] && parseInt(a[1], 10) > 0) { start = parseInt(a[1], 10); end = C.nextMonth(start); byMonth = true; }
    var title = k === 'mis' ? 'Dépenses des missions' : k === 'ent' ? 'Entretien des véhicules' : k === 'gen' ? 'Frais généraux' : k === 'due' ? 'Créances clients' : k === 'cat' ? 'Répartition par catégorie' : 'Toutes les dépenses';
    ctx.head({ title: title, sub: k === 'due' ? 'à ce jour' : byMonth ? C.monthName(start) : periodLabel(), back: true });
    if (!G.has('compta')) return card('<p class="muted">La comptabilité n\'est pas dans vos tâches. Demandez au PDG si vous en avez besoin.</p>');
    onPeriod(ctx);
    var h = k !== 'due' && !byMonth ? periodChips() : '', tot = 0;
    if (k === 'due') {
      var due = C.receivables(), c = ui.kv('Total à encaisser', cash(due), { color: due > 0 ? RED : GREEN, bold: true });
      S.clients.map(function (cl) { return [cl, C.clientBalance(str(cl.id))[2]]; }).sort(function (x, y) { return y[1] - x[1]; }).forEach(function (x) {
        if (x[1] > 0) c += ui.kv(str(x[0].name), U.money(x[1]), { go: 'client/' + str(x[0].id) });
      });
      var orphan = C.unlinkedDue();
      if (orphan > 0) c += ui.kv('Voyages sans client', U.money(orphan), { go: 'clients/1' });
      return card(c);
    }
    if (k === 'cat') {
      var byCat = {};
      S.expenses.forEach(function (e) { if (inR(num(e.date), start, end)) { byCat[str(e.category)] = (byCat[str(e.category)] || 0) + num(e.amount); tot += num(e.amount); } });
      return h + ui.section('Total · ' + cash(tot), 'chart', VIOLET, Object.keys(byCat).length ? G.categoryBars(byCat, tot) : '<p class="muted">Aucune dépense sur cette période.</p>');
    }
    var want = k === 'mis' ? 0 : k === 'ent' ? 1 : k === 'gen' ? 2 : -1, l = [];
    S.expenses.forEach(function (e) { if (inR(num(e.date), start, end) && (want < 0 || C.natureOf(e) === want)) { l.push(e); tot += num(e.amount); } });
    l.sort(function (x, y) { return num(y.date) - num(x.date); });
    var b = ui.kv(l.length + ' dépense' + (l.length > 1 ? 's' : ''), cash(tot), { color: RED, bold: true });
    if (want === 2) b += '<p class="small muted">Dépenses sans mission (assurance, garage, bureau…), rangées à part pour ne pas fausser le bénéfice des chauffeurs.</p>';
    if (l.length) b += '<p class="small muted">Touchez une dépense pour ouvrir sa fiche.</p>' + list(l.map(function (e) { return G.expenseRow(e, true); }));
    else b += '<p class="muted">Aucune dépense sur cette période.</p>';
    return h + card(b);
  };

  /* ---------- Salaires (renderSalaries, renderSalary) ---------- */
  function payMonthMs() { var d = new Date(C.monthStart()); d.setMonth(d.getMonth() + payMonthOffset); return d.getTime(); }
  function payMonthLabel() { return C.monthName(payMonthMs()); }
  function kindOf(id) { return id.indexOf('d_') === 0 ? 'chauffeur' : id.indexOf('m_') === 0 ? 'gestionnaire' : 'autre'; }

  function salaries(ctx) {
    ctx.on('payPrev', function () { payMonthOffset--; G.refresh(); });
    ctx.on('payNext', function () { if (payMonthOffset < 0) { payMonthOffset++; G.refresh(); } });
    ctx.on('salFilter', function (a) { salaryFilter = +a.getAttribute('data-arg'); G.refresh(); });
    ctx.on('staffNew', function () { editOtherEmployee(null); });
    var month = C.monthKey(payMonthMs()), ppl = C.people(), tDue = 0, tPaid = 0, tRest = 0, nPaid = 0, nDue = 0, rows = [];
    var h = '<div class="mois-nav"><button type="button" data-act="payPrev" aria-label="Mois précédent">‹</button><b>' + esc(payMonthLabel()) + '</b><button type="button" data-act="payNext" aria-label="Mois suivant"' +
      (payMonthOffset < 0 ? '' : ' disabled') + '>›</button></div>';
    ppl.forEach(function (p) {
      var st = C.payState(p[0], month), none = st[0] + st[1] - st[2] <= 0 && st[3] + st[4] === 0;
      tDue += st[0] + st[1] - st[2]; tPaid += st[3] + st[4]; tRest += Math.max(0, st[5]);
      if (!none) { if (st[5] <= 0) nPaid++; else nDue++; }
    });
    h += ui.band([['Masse salariale · ' + cur(), U.money(tDue), '', 'm'], ['Déjà versé · ' + cur(), U.money(tPaid), '#86EFAC', 'v'], ['Reste à payer · ' + cur(), U.money(tRest), tRest > 0 ? '#FCA5A5' : '#86EFAC', 'r']]);
    ctx.on('stat', function (a) {
      var k = a.getAttribute('data-arg'), L = [];
      ppl.forEach(function (p) {
        var st = C.payState(p[0], month), v = k === 'm' ? st[0] + st[1] - st[2] : k === 'v' ? st[3] + st[4] : Math.max(0, st[5]);
        if (v > 0) L.push([p[1] + ' · ' + p[2], cash(v), k === 'r' ? RED : k === 'v' ? GREEN : '', 'salary/' + p[0]]);
      });
      if (k === 'm') ui.detail('Masse salariale', cash(tDue), '', L, 'Le salaire de chaque personne, avec ses primes et ses retenues.');
      else if (k === 'v') ui.detail('Déjà versé', cash(tPaid), GREEN, L, 'Les salaires et les avances déjà versés ce mois-là.');
      else ui.detail('Reste à payer', cash(tRest), tRest > 0 ? RED : GREEN, L, 'Ce qui reste à payer à chaque personne.');
    });
    var filtre = ui.filters([['État', ui.chips(['Tous ' + ppl.length, 'À payer ' + nDue, 'Payés ' + nPaid], salaryFilter, 'salFilter')]]);
    ppl.forEach(function (p) {
      var st = C.payState(p[0], month), none = st[0] + st[1] - st[2] <= 0 && st[3] + st[4] === 0;
      if ((salaryFilter === 1 && (none || st[5] <= 0)) || (salaryFilter === 2 && (none || st[5] > 0))) return;
      var pill = none ? ui.pill('—', LINE, GREY) : st[5] <= 0 ? ui.pill('Payé', GREEN_BG, DGREEN) : st[3] + st[4] > 0 ? ui.pill('Partiel', ORANGE_BG, ORANGE) : ui.pill('À payer', RED_BG, DRED);
      rows.push('<button type="button" class="item" data-go="salary/' + esc(p[0]) + '" data-k="' + esc(U.norm(p[1] + ' ' + p[2] + ' ' + U.money(st[5]) + ' ' + st[5])) + '">' + ui.badge('person', BLUE, BLUE_BG, 36) +
        '<span class="grow"><b data-notr>' + esc(p[1]) + '</b><span>' + esc(p[2] + (st[0] <= 0 ? ' · salaire non fixé : touchez pour le fixer' : st[5] > 0 ? ' · reste ' + U.money(st[5]) : '')) + '</span></span>' + pill + IC('chevron', 18, 'chev') + '</button>');
    });
    if (!ppl.length) h += card('<p class="muted">Ajoutez vos chauffeurs, invitez vos gestionnaires, ou ajoutez un autre employé pour gérer les salaires.</p>');
    else h += ui.search('Chercher une personne (nom, poste)', rows.length) + filtre + (rows.length ? ui.box(rows, ui.th('Personne', 'Poste et reste à payer', { badge: 36, pill: 'État' })) : card('<p class="muted">Personne dans ce filtre.</p>'));
    return h + '<p class="small muted">Les salaires versés et les avances comptent dans les dépenses et le bénéfice. Une avance est déduite automatiquement du salaire du mois.</p>';
  }

  function editSalary(p) {
    var sh = ui.form('Salaire mensuel', '<p class="fort"><span data-notr>' + esc(p[1]) + '</span> · ' + esc(p[2]) + '</p>' + ui.moneyField('Salaire mensuel (' + cur() + ')', 'amount', C.salaryOf(p[0]), C.exMoney(150000)), 'Enregistrer', function (sh) {
      var a = U.parseMoney(sh.val('amount'));
      if (a <= 0) { ui.toast('Indiquez le salaire.'); return false; }
      var old = C.salaryOf(p[0]);
      G.col('staff').doc(p[0]).set({ name: p[1], kind: kindOf(p[0]), salary: a, updatedAt: Date.now() }, { merge: true }).catch(G.refused('Enregistrement refusé'));
      G.audit('Salaire fixé', p[1] + ' · ' + cash(a) + (old > 0 && old !== a ? ' (avant : ' + cash(old) + ')' : ''));
      ui.toast('Salaire enregistré');
    });
    return sh;
  }
  function editOtherEmployee(s) {
    var h = ui.field('Nom complet', 'name', s ? str(s.name) : '', C.ex(C.X.STAFF), { cap: 'words' }) + ui.field('Poste', 'job', s ? str(s.job) : '', 'Ex. Mécanicien, gardien, apprenti', { cap: 'sentences' }) +
      ui.field('Téléphone (facultatif)', 'phone', s ? str(s.phone) : '', C.ex(C.X.PHONE), { type: 'tel' }) + ui.moneyField('Salaire mensuel (' + cur() + ')', 'salary', s ? num(s.salary) : 0, C.exMoney(100000));
    return ui.form(s ? "Modifier l'employé" : 'Nouvel employé', h, 'Enregistrer', function (sh) {
      var n = sh.val('name'), job = sh.val('job');
      if (n === '') { ui.toast('Indiquez le nom.'); return false; }
      var ref = s ? G.col('staff').doc(str(s.id)) : G.col('staff').doc();
      ref.set({ name: n, job: job, phone: sh.val('phone'), kind: 'autre', active: true, salary: U.parseMoney(sh.val('salary')), updatedAt: Date.now() }, { merge: true }).catch(G.refused('Enregistrement refusé'));
      G.audit(s ? 'Employé modifié' : 'Employé ajouté', n + (job === '' ? '' : ' · ' + job));
    });
  }
  /* Paiement de salaire, avance, prime ou retenue (payEntry) */
  function payEntry(p, kind, suggested, month) {
    var title = kind === 'salaire' ? 'Payer le salaire' : kind === 'avance' ? 'Donner une avance' : kind === 'prime' ? 'Ajouter une prime' : 'Ajouter une retenue';
    var cashOut = kind === 'salaire' || kind === 'avance', methods = C.payMethods();
    var h = '<p class="fort"><span data-notr>' + esc(p[1]) + '</span> · ' + esc(payMonthLabel()) + '</p>' + ui.moneyField('Montant (' + cur() + ')', 'amount', suggested, C.exMoney(50000)) +
      (cashOut ? ui.select('Mode de paiement', 'method', methods.map(function (m) { return [m, m]; }), methods[0]) + G.cpt.field('account', 'method') : '') +
      ui.field('Motif (facultatif)', 'note', '', kind === 'prime' ? 'Ex. Bon travail sur ' + C.exVal(C.X.CITY) + ' – ' + C.exVal(C.X.MID) : kind === 'retenue' ? 'Ex. Absence du 12/11' : 'Ex. Salaire de novembre', { cap: 'sentences' });
    var psh = ui.form(title, h, 'Enregistrer', function (sh) {
      var a = U.parseMoney(sh.val('amount'));
      if (a <= 0) { ui.toast('Indiquez le montant.'); return false; }
      var now = Date.now(), method = cashOut ? sh.val('method') : '', acc = cashOut ? G.cpt.val(sh, 'account') : '', line = { staffId: p[0], name: p[1], role: p[2], month: month, kind: kind, amount: a, method: method, note: sh.val('note'),
        date: payMonthOffset === 0 ? now : Math.min(now, payMonthMs() + 27 * DAY), byUid: S.uid, byName: S.userName, createdAt: now, cancelled: false };
      if (acc) line.account = acc;
      G.col('payroll').add(line).catch(G.refused('Enregistrement refusé'));
      G.audit(kind === 'salaire' ? 'Salaire payé' : kind === 'avance' ? 'Avance donnée' : kind === 'prime' ? 'Prime ajoutée' : 'Retenue ajoutée',
        p[1] + ' · ' + cash(a) + (method === '' ? '' : ' (' + method + ')') + ' · ' + payMonthLabel());
      ui.toast('Enregistré');
    });
    G.cpt.wire(cashOut ? psh : null);
    return psh;
  }
  function payslip(p, month) {
    ui.toast('Préparation du reçu…');
    var ml = payMonthLabel();
    D.payslipPdf(p, month, ml).then(function (r) {
      G.pdfLast = r;
      G.sharePdf(r.blob, r.name, I.t('Reçu de salaire') + ' ' + ml + ' – ' + p[1], 'Reçu de salaire');
    }, function (e) { ui.alert('Reçu impossible', String(e && e.message || '')); });
  }

  /* Fiche salaire d'une personne pour le mois choisi (renderSalary) */
  G.views.salary = function (ctx) {
    var p = C.personOf(ctx.arg);
    if (!p || !G.canPay()) { ctx.head({ title: 'Salaire', back: true }); return card('<p class="muted">Cette fiche est introuvable.</p>'); }
    var mMs = payMonthMs(), month = C.monthKey(mMs), can = G.canPay() && !G.is.viewer() && !C.isClosed(mMs);
    var other = p[0].indexOf('d_') === 0 || p[0].indexOf('m_') === 0 ? null : find(S.staff, p[0]);
    ctx.head({ title: p[1], sub: p[2] + ' · ' + payMonthLabel(), back: true });
    ctx.on('salEdit', function () {
      if (!other) { editSalary(p); return; }
      ui.choose(p[1], [{ label: 'Modifier le salaire', value: 's' }, { label: "Modifier l'employé", value: 'e' }], function (v) { if (v === 's') editSalary(p); else editOtherEmployee(other); });
    });
    var st = C.payState(p[0], month);
    ctx.on('fix', function () { editSalary(p); });
    ctx.on('pay', function () { payEntry(p, 'salaire', Math.max(0, st[5]), month); });
    ctx.on('avance', function () { payEntry(p, 'avance', 0, month); });
    ctx.on('prime', function () { payEntry(p, 'prime', 0, month); });
    ctx.on('retenue', function () { payEntry(p, 'retenue', 0, month); });
    ctx.on('slip', function () { payslip(p, month); });
    ctx.on('doc', function (a) { G.docDo(a.getAttribute('data-arg'), function () { return D.payslipPdf(p, month, payMonthLabel()); }, function () { payslip(p, month); }); });
    var c = '<div class="ligne"><b class="grow">' + (st[5] >= 0 ? 'Reste à payer' : 'Trop versé') + '</b><b class="gros" style="color:' + (st[5] > 0 ? RED : GREEN) + '">' + esc(cash(Math.abs(st[5]))) + '</b></div>' +
      ui.kv('Salaire', st[0] > 0 ? cash(st[0]) : 'non fixé');
    if (st[1] > 0) c += ui.kv('Primes', '+' + cash(st[1]), { color: GREEN });
    if (st[2] > 0) c += ui.kv('Retenues', '-' + cash(st[2]), { color: RED });
    if (st[3] > 0) c += ui.kv('Avances', '-' + cash(st[3]), { color: ORANGE });
    if (st[4] > 0) c += ui.kv('Déjà versé', '-' + cash(st[4]), { color: GREEN });
    if (can) {
      c += '<div class="row2 sous">' + (st[0] <= 0 ? '<button type="button" class="btn" data-act="fix">Fixer le salaire</button>'
        : '<button type="button" class="btn" data-act="pay">' + esc(st[5] > 0 ? 'Payer ' + U.money(st[5]) : 'Payer') + '</button>') + '<button type="button" class="btn ghost" data-act="avance">Avance</button></div>' +
        '<div class="row2 sous serre"><button type="button" class="btn ghost vertt" data-act="prime">Prime</button><button type="button" class="btn ghost rouget" data-act="retenue">Retenue</button></div>';
    }
    c += '<p class="small muted sous">Reçu de salaire</p>' + ui.docBar({ share: 'slip' });
    var h = ui.fiche({ icon: 'person', color: BLUE, title: "Fiche de l'employé", sub: p[1] + ' · ' + I.t(p[2]), act: can ? 'salEdit' : '', label: other ? "Modifier le salaire ou l'employé" : 'Modifier le salaire',
      rows: ui.kv('Nom complet', p[1]) + ui.kv('Poste', p[2]) + ui.kv('Salaire mensuel', st[0] > 0 ? cash(st[0]) : 'non fixé') }) + card(c), all = S.payroll.concat(S.cPayroll).sort(function (x, y) { return num(y.createdAt) - num(x.createdAt); }), rows = [], canX = can && G.has('supprimer');
    all.forEach(function (e) {
      if (str(e.staffId) !== p[0] || str(e.month) !== month) return;
      var gone = G.isCancelled(e), tap = !gone && canX && !C.isClosed(num(e.date)), tag = tap ? 'button' : 'div';
      /* le motif, la note et le nom sont écrits par une personne : jamais traduits */
      var sub = gone ? I.t('Annulé') + ' : ' + str(e.cancelReason) : (str(e.note) === '' ? '' : str(e.note) + ' · ') + I.t('par') + ' ' + str(e.byName);
      rows.push('<' + tag + (tap ? ' type="button" data-act="lineCancel" data-arg="' + esc(str(e.id)) + '"' : '') + ' class="item' + (gone ? ' annule' : '') + '"><span class="grow"><b' + (gone ? ' class="barree"' : '') + '>' +
        esc(U.date(num(e.date)) + ' · ' + C.kindLabel(str(e.kind)) + (str(e.method) === '' ? '' : ' · ' + str(e.method))) + '</b><span' + (gone ? ' class="neg"' : '') + ' data-notr>' + esc(sub) +
        '</span></span><span class="val' + (gone ? ' muted' : '') + '">' + esc(U.money(num(e.amount))) + '</span></' + tag + '>');
    });
    ctx.on('lineCancel', function (a) {
      var e = find(S.payroll, a.getAttribute('data-arg'));
      if (!e) return;
      var lab = C.kindLabel(str(e.kind)) + ' · ' + cash(num(e.amount));
      ui.askReason('Annuler cette ligne ?', lab, function (reason) {
        G.col('payroll').doc(str(e.id)).update(G.cancelFields(reason, '')).catch(G.refused('Refusé'));
        G.audit('Ligne de salaire annulée', p[1] + ' · ' + C.kindLabel(str(e.kind)) + ' ' + cash(num(e.amount)) + ' · motif : ' + reason);
      });
    });
    h += ui.section('Historique du mois', 'history', GREY, rows.length ? (canX ? '<p class="small muted">Touchez une ligne pour l\'annuler (motif obligatoire).</p>' : '') + list(rows) : '<p class="small muted">Rien d\'enregistré pour ce mois.</p>');
    if (p[3] !== '') h += '<a class="link" href="tel:' + esc(p[3].replace(/[^0-9+]/g, '')) + '">' + esc(I.t('Appeler')) + ' <span data-notr>' + esc(p[1]) + '</span></a>';
    return h;
  };
  G.payMonthReset = function () { payMonthOffset = 0; };
})();
