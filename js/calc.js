/* Gestion Transport Pro — les calculs (recettes, dépenses, soldes des clients, alertes, carburant).
   Repris un par un de MainActivity.java de l'application Android, avec les mêmes noms : un même chiffre se calcule
   d'une seule façon dans l'application et dans le logiciel. Toute règle changée là-bas se change ici aussi. */
(function () {
  'use strict';
  var G = window.GTP, S = G.S, U = window.GTP_U, P = window.GTP_PAYS;
  var str = U.str, num = U.num, dbl = U.dbl, find = U.find;
  var C = {};
  var FUEL = 'Carburant', OIL = 'Vidange';
  C.FUEL = FUEL; C.OIL = OIL;
  /* Catégories de dépenses : nom, icône et couleur (Cats.java) */
  C.CATS = [FUEL, 'Péage', OIL, 'Pneus', 'Réparation', 'Police / route', 'Repas / hébergement', 'Prime chauffeur', 'Chargement', 'Dépannage', 'Autre'];
  C.ENTRETIEN = [OIL, 'Pneus', 'Réparation', 'Dépannage'];
  C.catIcon = function (cat) {
    switch (cat || '') {
      case FUEL: return 'fuel'; case 'Péage': return 'toll'; case OIL: return 'oil'; case 'Pneus': return 'tire';
      case 'Réparation': case 'Entretien': return 'wrench'; case 'Police / route': return 'shield'; case 'Repas / hébergement': return 'food';
      case 'Prime chauffeur': return 'money'; case 'Chargement': return 'box'; case 'Dépannage': return 'truck'; default: return 'receipt';
    }
  };
  C.catColor = function (cat) {
    switch (cat || '') {
      case FUEL: return '#2563EB'; case 'Péage': return '#0891B2'; case OIL: return '#7C3AED'; case 'Pneus': return '#0F766E';
      case 'Réparation': case 'Entretien': return '#DC2626'; case 'Police / route': return '#475569'; case 'Repas / hébergement': return '#EA580C';
      case 'Prime chauffeur': return '#16A34A'; case 'Chargement': return '#A16207'; case 'Dépannage': return '#BE123C'; default: return '#6B7280';
    }
  };
  /* Les familles de dépenses (v32) : les catégories qui vont ensemble ont une seule case sur la page Dépenses.
     La fiche d'une dépense garde sa catégorie (la même que l'application) : seule la page les regroupe. */
  C.FAMS = [
    { k: 'carb', n: 'Carburant', cats: [FUEL], icon: 'fuel', col: '#2563EB' },
    { k: 'ent', n: 'Entretien et réparation', cats: [OIL, 'Pneus', 'Réparation', 'Dépannage'], icon: 'wrench', col: '#DC2626' },
    { k: 'route', n: 'Frais de route', cats: ['Péage', 'Police / route'], icon: 'toll', col: '#0891B2' },
    { k: 'chauf', n: 'Frais du chauffeur', cats: ['Repas / hébergement', 'Prime chauffeur'], icon: 'food', col: '#EA580C', by: 'driver' },
    { k: 'charg', n: 'Chargement', cats: ['Chargement'], icon: 'box', col: '#A16207' },
    { k: 'autre', n: 'Autre', cats: ['Autre'], icon: 'receipt', col: '#6B7280' }
  ];
  C.famOf = function (cat) {
    cat = cat === 'Entretien' ? 'Réparation' : (cat || '');
    for (var i = 0; i < C.FAMS.length; i++) if (C.FAMS[i].cats.indexOf(cat) >= 0) return C.FAMS[i];
    return C.FAMS[C.FAMS.length - 1];
  };
  C.needsKm = function (cat) { return cat === FUEL || cat === OIL; };

  function inR(v, s, e) { return v >= s && v < e; }
  /* « 755 » ou « 15,01 » */
  C.fmtPrice = function (p) {
    if (Math.abs(p - Math.round(p)) < 0.005) return U.money(Math.round(p));
    var cents = Math.round(p * 100), c = Math.abs(cents % 100);
    return U.money(Math.trunc(cents / 100)) + ',' + (c < 10 ? '0' : '') + c;
  };
  /* Litres avec deux décimales au plus (15,15 L) */
  C.fmtLiters = function (l) {
    var r = Math.round(l * 100) / 100;
    if (r === Math.floor(r)) return String(r);
    var t = r.toFixed(2).replace('.', ',');
    return t.charAt(t.length - 1) === '0' ? t.substring(0, t.length - 1) : t;
  };
  C.f1 = function (v) { return v.toFixed(1).replace('.', ','); };

  /* ---------- Recettes et dépenses ---------- */
  C.payrollCashSince = function (start) {
    var s = 0;
    S.payroll.forEach(function (p) { var k = str(p.kind); if ((k === 'salaire' || k === 'avance') && num(p.date) >= start) s += num(p.amount); });
    return s;
  };
  C.revenueSince = function (start) { var s = 0; S.trips.forEach(function (t) { if (num(t.departAt) >= start) s += num(t.price); }); return s; };
  C.expensesSince = function (start) { var s = C.payrollCashSince(start); S.expenses.forEach(function (e) { if (num(e.date) >= start) s += num(e.amount); }); return s; };
  /* Bénéfice entre deux dates [a, b) */
  C.profitBetween = function (a, b) { return (C.revenueSince(a) - C.revenueSince(b)) - (C.expensesSince(a) - C.expensesSince(b)); };
  C.tripExpenses = function (id) { var s = 0; S.expenses.forEach(function (e) { if (str(e.tripId) === id) s += num(e.amount); }); return s; };
  C.truckProfit = function (truckId, start) {
    var p = 0;
    S.trips.forEach(function (t) { if (str(t.truckId) === truckId && num(t.departAt) >= start) p += num(t.price); });
    S.expenses.forEach(function (e) { if (str(e.truckId) === truckId && num(e.date) >= start) p -= num(e.amount); });
    return p;
  };
  C.route = function (t) { return str(t.from) + ' – ' + str(t.to); };
  C.sortedTrips = function () { return S.trips.slice().sort(function (a, b) { return num(b.departAt) - num(a.departAt); }); };

  /* ---------- Véhicules : kilométrage, vidange, consommation ---------- */
  /* Kilométrage le plus élevé relevé pour ce véhicule (carburant, vidange, pneus…) */
  C.truckKm = function (t) { var km = num(t.km), id = str(t.id); S.expenses.forEach(function (e) { if (str(e.truckId) === id) km = Math.max(km, num(e.odometer)); }); return km; };
  C.lastOilKm = function (truckId) { var km = 0; S.expenses.forEach(function (e) { if (str(e.truckId) === truckId && str(e.category) === OIL) km = Math.max(km, num(e.odometer)); }); return km; };
  C.lastOilDate = function (truckId) { var km = -1, at = 0; S.expenses.forEach(function (e) { if (str(e.truckId) === truckId && str(e.category) === OIL && num(e.odometer) >= km) { km = num(e.odometer); at = num(e.date); } }); return at; };
  /* Kilométrage entre deux vidanges, fixé par le gestionnaire (0 = pas encore réglé) */
  C.oilEvery = function (t) { return Math.max(0, num(t.oilEvery)); };
  /* Consommation moyenne en L/100 km à partir des pleins avec litres et compteur, ou -1 */
  C.consumption = function (truckId) {
    var l = S.expenses.filter(function (e) { return str(e.truckId) === truckId && str(e.category) === FUEL && num(e.odometer) > 0 && dbl(e.liters) > 0; });
    if (l.length < 2) return -1;
    l.sort(function (a, b) { return num(a.odometer) - num(b.odometer); });
    var liters = 0; for (var i = 1; i < l.length; i++) liters += dbl(l[i].liters);
    var dist = num(l[l.length - 1].odometer) - num(l[0].odometer);
    return dist <= 0 ? -1 : liters * 100 / dist;
  };
  C.coFuelPrice = function () { return dbl(S.company.fuelPrice); };
  C.fuelFills = function (truckId) {
    return S.expenses.filter(function (e) { return str(e.truckId) === truckId && str(e.category) === FUEL; }).sort(function (a, b) { return num(a.date) - num(b.date); });
  };
  /* Pleins anormaux : consommation d'un plein > 25 % au-dessus de la moyenne du véhicule. [date, véhicule, conso, moyenne, saisi par, id] */
  C.fuelAnomalies = function (s, e) {
    var out = [];
    S.trucks.forEach(function (tr) {
      var tid = str(tr.id), avg = C.consumption(tid);
      if (avg <= 0) return;
      var l = S.expenses.filter(function (x) { return str(x.truckId) === tid && str(x.category) === FUEL && num(x.odometer) > 0 && dbl(x.liters) > 0; });
      l.sort(function (a, b) { return num(a.odometer) - num(b.odometer); });
      for (var i = 1; i < l.length; i++) {
        var cu = l[i];
        if (!inR(num(cu.date), s, e)) continue;
        var dist = num(cu.odometer) - num(l[i - 1].odometer);
        if (dist <= 0) continue;
        var c = dbl(cu.liters) * 100 / dist;
        if (c > avg * 1.25) out.push([U.date(num(cu.date)), str(tr.plate), C.f1(c), C.f1(avg), str(cu.byName), str(cu.id)]);
      }
    });
    return out;
  };
  /* Anomalies carburant : [date, plaque, type, détail, id dépense, "r"/"o", date en chiffres] */
  C.fuelChecks = function (s, e) {
    var out = [], price = C.coFuelPrice();
    S.trucks.forEach(function (tr) {
      var tid = str(tr.id), plate = str(tr.plate), tank = num(tr.tankL), prev = null;
      C.fuelFills(tid).forEach(function (f) {
        var d = num(f.date), lit = dbl(f.liters), odo = num(f.odometer), amt = num(f.amount);
        if (inR(d, s, e)) {
          var id = str(f.id), dt = U.date(d), po = prev ? num(prev.odometer) : 0;
          if (tank > 0 && lit > tank * 1.05) out.push([dt, plate, 'Plein trop grand', C.fmtLiters(lit) + ' L pour un réservoir de ' + tank + ' L', id, 'r', d]);
          if (prev && odo > 0 && po > 0 && odo < po) out.push([dt, plate, 'Compteur qui recule', U.money(odo) + ' km après ' + U.money(po) + ' km', id, 'r', d]);
          else if (prev && odo > 0 && po > 0 && odo - po < 100 && lit > 20) out.push([dt, plate, 'Pleins rapprochés', (odo - po) + ' km depuis le plein précédent', id, 'o', d]);
          else if (prev && odo <= 0 && d - num(prev.date) < 6 * 3600000 && lit > 20) out.push([dt, plate, 'Pleins rapprochés', 'moins de 6 h après le plein précédent', id, 'o', d]);
          if (price > 0 && lit > 0 && amt > 0) {
            var ppl = amt / lit;
            if (ppl > price * 1.10 || ppl < price * 0.80) out.push([dt, plate, 'Prix au litre anormal', C.fmtPrice(ppl) + ' ' + G.cur() + '/L (prix officiel ' + C.fmtPrice(price) + ')', id, ppl > price ? 'r' : 'o', d]);
          }
        }
        prev = f;
      });
    });
    C.fuelAnomalies(s, e).forEach(function (a) {
      var x = find(S.expenses, a[5]);
      out.push([a[0], a[1], 'Consommation élevée', a[2] + ' L/100 km (moyenne ' + a[3] + ')' + (a[4] === '' ? '' : ' · ' + a[4]), a[5], 'r', x ? num(x.date) : 0]);
    });
    /* La plus récente en haut (l'application trie le texte de la date ; ici, la vraie date) */
    out.sort(function (a, b) { return b[6] - a[6]; });
    return out;
  };

  /* ---------- À surveiller : [libellé, détail, "r" rouge / "o" orange] ---------- */
  function addDocAlert(out, label, end) {
    if (end <= 0) return;
    var d = U.daysUntil(end);
    if (d > 15) return;
    out.push([label, (d < 0 ? 'expiré ' + U.date(end) : U.date(end)) + ' · ' + (d < 0 ? 'en retard de ' + (-d) + ' jour(s)' : d === 0 ? "aujourd'hui" : 'dans ' + d + ' jour(s)'), d <= 7 ? 'r' : 'o']);
  }
  C.alerts = function () {
    var out = [], nowMs = Date.now();
    S.trucks.forEach(function (t) {
      addDocAlert(out, 'Assurance ' + str(t.plate), num(t.insuranceEnd));
      addDocAlert(out, 'Visite technique ' + str(t.plate), num(t.inspectionEnd));
      var km = C.truckKm(t), last = C.lastOilKm(str(t.id));
      if (last > 0 && km > 0 && C.oilEvery(t) > 0) {
        var left = last + C.oilEvery(t) - km;
        if (left <= 1000) out.push(['Vidange ' + str(t.plate), left <= 0 ? 'dépassée de ' + U.money(-left) + ' km' : 'dans ' + U.money(left) + ' km', left <= 0 ? 'r' : 'o']);
      }
    });
    S.drivers.forEach(function (d) { addDocAlert(out, 'Permis · ' + str(d.name), num(d.licenseEnd)); });
    S.trips.forEach(function (t) {
      var ck = U.mapOf(t.checklist);
      if (ck && num(ck.problems) > 0 && str(t.status) === 'en_cours') out.push(['Problème au départ · ' + str(t.truckPlate), num(ck.problems) + ' point(s)', 'r']);
    });
    /* Voyage en route sans signal GPS depuis plus de 30 minutes */
    S.trips.forEach(function (t) {
      if (str(t.status) !== 'en_cours' || num(t.driverStartedAt) <= 0 || num(t.driverReturnedAt) > 0) return;
      var last = Math.max(num(t.lastAt), num(t.driverStartedAt));
      var mn = Math.floor((nowMs - last) / 60000), h = Math.floor(mn / 60);
      if (mn >= 30) out.push(['Pas de signal GPS · ' + str(t.truckPlate),
        'depuis ' + (h >= 48 ? Math.floor(h / 24) + ' jours' : h >= 1 ? h + ' h' + (mn % 60 > 0 ? ' ' + (mn % 60) + ' min' : '') : mn + ' min') + ' · ' + C.route(t), h >= 3 ? 'r' : 'o']);
    });
    if (G.is.seesAll()) C.fuelChecks(Date.now() - 30 * U.DAY, Infinity).forEach(function (a) { out.push([a[2] + ' ' + a[1], a[3], a[5]]); });
    return out;
  };

  /* ---------- Reçus des chauffeurs ---------- */
  /* Toutes les dépenses de l'entreprise, la plus récente en haut (page « Dépenses », v29) */
  C.allEntries = function () {
    return S.expenses.slice().sort(function (a, b) { return (num(b.date) || num(b.createdAt)) - (num(a.date) || num(a.createdAt)); });
  };
  C.driverEntries = function () {
    return S.expenses.filter(function (e) { return str(e.byRole) === 'chauffeur'; }).sort(function (a, b) { return num(b.createdAt) - num(a.createdAt); });
  };
  C.toCheck = function (e) { return str(e.byRole) === 'chauffeur' && e.verified !== true; };
  C.toVerifyCount = function () { var n = 0; S.expenses.forEach(function (e) { if (C.toCheck(e)) n++; }); return n; };

  /* ---------- Clients : facturé, payé, reste ---------- */
  C.paidForTrip = function (tid) { var s = 0; S.payments.forEach(function (p) { if (str(p.tripId) === tid) s += num(p.amount); }); return s; };
  C.clientBalance = function (cid) {
    var billed = 0, paid = 0;
    S.trips.forEach(function (t) { if (str(t.clientId) === cid) billed += num(t.price); });
    S.payments.forEach(function (p) { if (str(p.clientId) === cid) paid += num(p.amount); });
    return [billed, paid, billed - paid];
  };
  /* Voyages avec un reste à payer mais rattachés à aucun client */
  C.unlinkedTrips = function () {
    return C.sortedTrips().filter(function (t) { return !find(S.clients, str(t.clientId)) && num(t.price) - C.paidForTrip(str(t.id)) > 0; });
  };
  C.unlinkedDue = function () { var s = 0; C.unlinkedTrips().forEach(function (t) { s += num(t.price) - C.paidForTrip(str(t.id)); }); return s; };
  C.clientsToChase = function () {
    var n = 0;
    S.clients.forEach(function (cl) { if (C.clientBalance(str(cl.id))[2] > 0) n++; });
    if (C.unlinkedTrips().length) n++;
    return n;
  };
  /* Total restant à encaisser sur tous les voyages */
  C.receivables = function () { var s = C.unlinkedDue(); S.clients.forEach(function (cl) { s += Math.max(0, C.clientBalance(str(cl.id))[2]); }); return s; };
  C.paymentsSince = function (start, end) { var s = 0; S.payments.forEach(function (p) { var d = num(p.date); if (d >= start && d < end) s += num(p.amount); }); return s; };

  /* ---------- Bons de carburant ---------- */
  C.pendingBons = function () {
    return S.bons.filter(function (b) { var st = str(b.status); return st === 'demande' || st === 'urgence'; }).sort(function (a, b) {
      var ua = str(a.status) === 'urgence' ? 0 : 1, ub = str(b.status) === 'urgence' ? 0 : 1;
      return ua !== ub ? ua - ub : num(a.createdAt) - num(b.createdAt);
    });
  };
  /* ---------- Comptes station (stationFills, stationDeposits, stationBalance, avgFill, stationLow) ---------- */
  C.BON_MS = 2 * 3600000; C.EMERG_MS = 30 * 60000;
  /* Comment on paie un dépôt à une station : « Virement » comme l'application, puis les moyens du pays (v45 ; avant : Wave et Orange Money pour tout le monde) */
  C.depMethods = function () { return ['Espèces', 'Virement'].concat(C.payMethods().filter(function (m) { return !/^(espèces|virement.*|chèque|carte bancaire|pi-spi)$/i.test(m); }), ['Chèque', 'Autre']); };
  function byDateDesc(a, b) { return num(b.date) - num(a.date); }
  C.stationFills = function (sid) { return S.expenses.filter(function (e) { return str(e.stationId) === sid; }).sort(byDateDesc); };
  C.stationDeposits = function (sid) { return S.deposits.filter(function (d) { return str(d.stationId) === sid; }).sort(byDateDesc); };
  /* [déposé, servi, solde] */
  C.stationBalance = function (sid) {
    var i = 0, o = 0;
    C.stationDeposits(sid).forEach(function (d) { i += num(d.amount); });
    C.stationFills(sid).forEach(function (e) { o += num(e.amount); });
    return [i, o, i - o];
  };
  /* Montant moyen d'un plein à cette station (pour « ≈ pleins restants ») */
  C.avgFill = function (sid) {
    var l = C.stationFills(sid), s = 0, n = 0, i;
    for (i = 0; i < Math.min(10, l.length); i++) { s += num(l[i].amount); n++; }
    if (n > 0) return Math.floor(s / n);
    var price = C.coFuelPrice(), tank = 0;
    S.trucks.forEach(function (t) { tank = Math.max(tank, num(t.tankL)); });
    return price > 0 && tank > 0 ? Math.round(price * tank) : 0;
  };
  /* Station trop basse : solde négatif ou moins d'un plein */
  C.stationLow = function (sid) { var bl = C.stationBalance(sid), av = C.avgFill(sid); return bl[2] < 0 || (av > 0 && bl[2] < av); };
  /* Bons : onglet (0 à approuver, 1 en cours, 2 utilisé, 3 refusé, annulé, abandonné), urgence, « compte station » ou « frais de voyage » */
  C.bonTab = function (b) { var st = str(b.status); return st === 'demande' || st === 'urgence' ? 0 : st === 'approuve' ? 1 : st === 'utilise' ? 2 : 3; };
  C.isUrgentBon = function (b) { return str(b.status) === 'urgence' || b.emergency === true; };
  C.payLabel = function (b) { return str(b.payMode) === 'frais' || b.emergency === true ? 'frais de voyage' : 'compte station'; };
  /* Prix à enregistrer : entier si le prix est rond (comme avant), sinon avec décimales (priceValue) */
  C.priceValue = function (p) { return Math.abs(p - Math.round(p)) < 0.005 ? Math.round(p) : p; };

  /* ---------- Voyages : états et droits (isArchived, isLocked, canEditTrip… de l'application) ---------- */
  C.TRASH_DAYS = 30;
  C.CANCEL_REASONS = ['Doublon (saisi deux fois)', 'Erreur de montant', 'Mauvaise mission ou mauvais chauffeur', 'Saisie de test', 'Autre'];
  C.CHECK_ITEMS = [['pneus', 'Pneus'], ['freins', 'Freins'], ['feux', 'Feux et clignotants'], ['huile', 'Huile et eau'], ['papiers', 'Papiers du véhicule']];
  C.isArchived = function (t) { return !!t && t.archived === true; };
  C.isLocked = function (t) { return !!t && t.locked === true; };
  C.closedUntil = function () { return num(S.company.closedUntil); };
  C.isClosed = function (date) { return date > 0 && date < C.closedUntil(); };
  C.tripSpent = C.tripExpenses;
  C.fullyPaid = function (t) { var price = num(t.price); return price <= 0 || C.paidForTrip(str(t.id)) >= price; };
  /* « En route depuis 08:30 · vu il y a 5 min » */
  C.tripStatus = function (t) {
    var pos = num(t.lastAt) > 0 ? ' · vu ' + U.ago(num(t.lastAt)) : '';
    if (num(t.driverArrivedAt) > 0) return 'Arrivé ' + U.when(num(t.driverArrivedAt)) + pos;
    if (num(t.driverStartedAt) > 0) return 'En route depuis ' + U.time(num(t.driverStartedAt)) + pos;
    return '';
  };
  C.canEditTrip = function (t) {
    if (G.is.viewer() || !G.has('voyages') || C.isClosed(num(t.departAt)) || C.isLocked(t)) return false;
    return str(t.status) === 'en_cours' || G.is.owner();
  };
  C.canCancelTrip = function (t) {
    if (G.is.viewer() || C.isClosed(num(t.departAt)) || C.isLocked(t) || !(G.has('voyages') && G.has('depenses') && G.has('supprimer'))) return false;
    if (G.is.owner()) return true;
    var id = str(t.id);
    return !S.expenses.some(function (e) { return str(e.tripId) === id && e.verified === true; });
  };
  /* Rouvrir un voyage terminé : le PDG et les gestionnaires qui ont la tâche Voyages. */
  C.canReopen = function () { return !G.is.viewer() && (G.is.owner() || (S.role === 'gestionnaire' && G.has('voyages'))); };
  C.restorable = function (m) { return Date.now() - num(m.cancelledAt) < C.TRASH_DAYS * U.DAY; };
  C.trashLabel = function (coll, m) {
    if (coll === 'trips') return 'Voyage ' + C.route(m) + ' · ' + U.money(num(m.price)) + ' ' + G.cur();
    if (coll === 'payments') return 'Paiement ' + U.money(num(m.amount)) + ' ' + G.cur() + ' · ' + str(m.method);
    return str(m.category) + ' · ' + U.money(num(m.amount)) + ' ' + G.cur() + (str(m.byName) === '' ? '' : ' · ' + str(m.byName));
  };
  C.oldDriverFuel = function (e) { return str(e.category) === FUEL && str(e.byRole) === 'chauffeur' && str(e.bonId) === '' && str(e.bonCode) === '' && e.emergency !== true; };
  C.tripLiters = function (tid) {
    var l = 0; if (!tid) return 0;
    S.expenses.forEach(function (e) { if (str(e.tripId) === tid && str(e.category) === FUEL) l += dbl(e.liters); });
    return l;
  };
  C.haversine = function (a1, o1, a2, o2) {
    var r = 6371, rad = Math.PI / 180, dA = (a2 - a1) * rad, dO = (o2 - o1) * rad;
    var h = Math.sin(dA / 2) * Math.sin(dA / 2) + Math.cos(a1 * rad) * Math.cos(a2 * rad) * Math.sin(dO / 2) * Math.sin(dO / 2);
    return 2 * r * Math.asin(Math.sqrt(h));
  };
  /* La ligne « À surveiller » mène à la fiche du chauffeur (permis) ou du véhicule (plaque à la fin). */
  C.alertTarget = function (label) {
    var i, pre = 'Permis · ';
    if (label.indexOf(pre) === 0) {
      var n = label.substring(pre.length);
      for (i = 0; i < S.drivers.length; i++) if (str(S.drivers[i].name) === n) return 'driverView/' + str(S.drivers[i].id);
      return null;
    }
    var best = null;
    S.trucks.forEach(function (t) {
      var pl = str(t.plate);
      if (pl !== '' && label.length >= pl.length && label.lastIndexOf(pl) === label.length - pl.length && (!best || pl.length > str(best.plate).length)) best = t;
    });
    return best ? 'truck/' + str(best.id) : null;
  };

  /* ---------- Véhicules : 4 types (les anciens deviennent « Camion remorque ») ---------- */
  C.VTYPES = [['porteur', 'Camion remorque', 'M'], ['conteneur', 'Porte-conteneur', 'M'], ['voyageurs', 'Bus', 'V'], ['minibus', 'Minibus', 'V']];
  C.vtypeOf = function (t) { var v = str(t.vtype); return v === 'conteneur' || v === 'voyageurs' || v === 'minibus' ? v : 'porteur'; };
  C.vtypeName = function (key) { for (var i = 0; i < C.VTYPES.length; i++) if (C.VTYPES[i][0] === key) return C.VTYPES[i][1]; return C.VTYPES[0][1]; };
  C.vtypeLabel = function (t) { return C.vtypeName(C.vtypeOf(t)); };
  /* Le chargement d'un minibus se saisit comme celui d'un bus (passagers). */
  /* Activité de l'entreprise : elle fixe les types de véhicule proposés (ACTIVITIES, allowedVTypes) */
  C.ACTIVITIES = [['les2', 'Marchandises et voyageurs'], ['marchandises', 'Marchandises'], ['voyageurs', 'Voyageurs']];
  C.activity = function () { var a = str(S.company.activity); return a === '' ? 'les2' : a; };
  C.passengersOnly = function () { return C.activity() === 'voyageurs'; };
  C.allowedVTypes = function () {
    var a = C.activity();
    return C.VTYPES.filter(function (v) { return a === 'les2' || v[2] === 'B' || (a === 'marchandises' && v[2] === 'M') || (a === 'voyageurs' && v[2] === 'V'); });
  };
  C.plateKey = function (p) { return String(p == null ? '' : p).toUpperCase().replace(/[^A-Z0-9]/g, ''); };
  /* Premier problème à signaler pour un véhicule, sinon null (truckProblem) */
  C.truckProblem = function (t) {
    var ie = num(t.insuranceEnd), ve = num(t.inspectionEnd);
    if (ie > 0 && U.daysUntil(ie) < 0) return 'Assurance expirée';
    if (ve > 0 && U.daysUntil(ve) < 0) return 'Visite technique expirée';
    var km = C.truckKm(t), last = C.lastOilKm(str(t.id)), ev = C.oilEvery(t);
    if (ev > 0 && last > 0 && km > 0 && last + ev - km <= 0) return 'Vidange dépassée';
    if (ie > 0 && U.daysUntil(ie) <= 7) return 'Assurance à renouveler';
    if (ve > 0 && U.daysUntil(ve) <= 7) return 'Visite technique à refaire';
    if (ev > 0 && last > 0 && km > 0 && last + ev - km <= 1000) return 'Vidange bientôt';
    return null;
  };
  /* Mission en cours d'un chauffeur (currentTripOf) */
  C.currentTripOf = function (driverId) {
    var cur = null;
    S.trips.forEach(function (t) {
      if (str(t.driverId) === driverId && str(t.status) === 'en_cours' && !G.isCancelled(t) && (!cur || num(t.departAt) > num(cur.departAt))) cur = t;
    });
    return cur;
  };
  C.expenseOfDriver = function (e, driverId) {
    if (str(e.driverId) === driverId) return true;
    var t = U.find(S.trips, str(e.tripId));
    return !!t && str(t.driverId) === driverId;
  };
  /* Le chauffeur d'une dépense (v33) : celui noté sur la dépense, sinon celui du voyage, sinon le chauffeur qui l'a saisie. Rend [clé, nom]. */
  C.expDriver = function (e) {
    var d = U.find(S.drivers, str(e.driverId)), t;
    if (d) return ['d:' + str(d.id), str(d.name)];
    t = U.find(S.trips, str(e.tripId));
    if (t) { d = U.find(S.drivers, str(t.driverId)); if (d) return ['d:' + str(d.id), str(d.name)]; if (str(t.driverName) !== '') return ['n:' + str(t.driverName), str(t.driverName)]; }
    if (str(e.byRole) === 'chauffeur' && str(e.byName) !== '') return ['n:' + str(e.byName), str(e.byName)];
    return ['', ''];
  };
  C.loadKind = function (vt) { return vt === 'minibus' ? 'voyageurs' : vt; };
  C.vtypeIcon = function (key) { return key === 'voyageurs' || key === 'minibus' ? 'bus' : key === 'livraison' ? 'van' : 'truck'; };
  /* Résumé lisible du chargement (affiché partout : voyage, facture, bon de livraison). */
  C.cargoText = function (vt, l) {
    var what = str(l.what), qty = str(l.qty), b = '';
    switch (vt) {
      case 'voyageurs':
        var n = U.parseMoney(str(l.pax)), pr = U.parseMoney(str(l.seat));
        if (n > 0) b += n + (n > 1 ? ' passagers' : ' passager');
        if (pr > 0) b += ' × ' + U.money(pr) + ' ' + G.cur();
        break;
      case 'conteneur':
        b += 'Conteneur';
        if (str(l.ref) !== '') b += ' ' + str(l.ref);
        if (str(l.size) !== '') b += ' (' + str(l.size) + ')';
        if (what !== '') b += ' · ' + what;
        break;
      case 'citerne':
        b += what;
        if (qty !== '') b += (b.length > 0 ? ' · ' : '') + U.money(U.parseMoney(qty)) + ' L';
        break;
      case 'livraison':
        if (str(l.parcels) !== '') b += str(l.parcels) + ' colis';
        if (what !== '') b += (b.length > 0 ? ' · ' : '') + what;
        if (str(l.address) !== '') b += (b.length > 0 ? ' · ' : '') + 'à ' + str(l.address);
        break;
      default:
        b += what;
        if (qty !== '') b += (b.length > 0 ? ' · ' : '') + qty + ' t';
        if (str(l.rot) !== '') b += ' · ' + str(l.rot) + ' rotations';
        if (str(l.temp) !== '') b += ' · ' + str(l.temp) + ' °C';
    }
    return b.trim();
  };

  /* ---------- Moyens de paiement par pays (payCatalog, payMethods) ---------- */
  var UEMOA = ['Sénégal', 'Mali', "Côte d'Ivoire", 'Burkina Faso', 'Niger', 'Togo', 'Bénin', 'Guinée-Bissau'];
  C.payCatalog = function (country) {
    var l;
    switch (country) {
      case 'Sénégal': l = ['Wave', 'Orange Money', 'Mixx by Yas']; break;
      case "Côte d'Ivoire": l = ['Wave', 'Orange Money', 'MTN MoMo', 'Moov Money']; break;
      case 'Mali': case 'Burkina Faso': l = ['Orange Money', 'Moov Money', 'Wave']; break;
      case 'Niger': l = ['Airtel Money', 'Moov Money']; break;
      case 'Togo': l = ['Mixx by Yas', 'Moov Money']; break;
      case 'Bénin': l = ['MTN MoMo', 'Moov Money', 'Celtiis Cash']; break;
      case 'Guinée-Bissau': case 'Guinée': l = ['Orange Money', 'MTN MoMo']; break;
      case 'Gambie': l = ['Wave', 'QMoney', 'Afrimoney']; break;
      case 'Mauritanie': l = ['Bankily', 'Masrvi', 'Sedad']; break;
      default: l = P.momo(country).slice();
    }
    if (UEMOA.indexOf(country) >= 0) l.unshift('PI-SPI');
    l.push('Virement bancaire', 'Chèque', 'Carte bancaire');
    return l;
  };
  /* Moyens cochés par l'entreprise : [nom, numéro / alias / lien]. */
  C.enabledPayMethods = function () {
    var out = [], l = S.company.payMethods;
    if (Array.isArray(l)) l.forEach(function (m) { if (m && typeof m === 'object' && m.on === true) out.push([str(m.name), str(m.value)]); });
    return out;
  };
  /* Modes proposés à l'encaissement : espèces + moyens de l'entreprise (ou la liste du pays). */
  C.payMethods = function () {
    var l = ['Espèces'], en = C.enabledPayMethods();
    if (!en.length) l = l.concat(C.payCatalog(G.country()));
    else en.forEach(function (h) { if (l.indexOf(h[0]) < 0) l.push(h[0]); });
    if (l.indexOf('Virement bancaire') < 0) l.push('Virement bancaire');
    if (l.indexOf('Chèque') < 0) l.push('Chèque');   /* v44 : un client peut payer par chèque */
    return l;
  };

  /* Exemples des cases selon le pays (tableau EX de MainActivity.java) */
  var EX = [
    ["Sénégal", "Dakar", "Tambacounda", "Kaolack", "Total Diamniadio", "Diamniadio", "77 123 45 67", "DK-1234-AB", "Moussa Diop", "Ousmane Diallo", "Abdou Ndiaye", "Zone industrielle, Dakar", "Route de Rufisque, Dakar", "Marché Sandaga, Dakar", "Wizall, Kpay…", "Wave 8F3K… ou PI-SPI 2611…", "SN-DKR-2024-B-1234", "Paiement à 30 jours. Wave : 77 000 00 00", "755", "Péage autoroute Diamniadio"],
    ["Mali", "Bamako", "Kayes", "Ségou", "Total Kati", "Kati", "76 12 34 56", "AB 1234 MD", "Bakary Traoré", "Seydou Coulibaly", "Fatoumata Keïta", "Zone industrielle, Bamako", "Route de Koulikoro, Bamako", "Grand marché, Bamako", "Moov Money, Sama Money…", "Orange Money MP2611…", "MA-BKO-2024-B-1234", "Paiement à 30 jours. Orange Money : 76 00 00 00", "940", "Poste de péage de Kasséla"],
    ["Côte d'Ivoire", "Abidjan", "Bouaké", "Yamoussoukro", "Total Yopougon", "Yopougon", "07 12 34 56 78", "AB-123-CD 01", "Koffi Kouassi", "Yao N'Guessan", "Adjoua Konan", "Zone industrielle de Vridi, Abidjan", "Boulevard de Marseille, Abidjan", "Marché d'Adjamé, Abidjan", "MTN MoMo, Moov Money…", "Wave 8F3K… ou Orange Money…", "CI-ABJ-2024-B-12345", "Paiement à 30 jours. Wave : 07 00 00 00 00", "700", "Péage d'Attinguié"],
    ["Burkina Faso", "Ouagadougou", "Bobo-Dioulasso", "Boromo", "Total Kossodo", "Kossodo", "70 12 34 56", "11 AB 1234", "Issouf Ouédraogo", "Adama Sawadogo", "Salif Compaoré", "Zone industrielle de Kossodo, Ouagadougou", "Avenue Kwame Nkrumah, Ouagadougou", "Marché Rood Woko, Ouagadougou", "Moov Money, Coris Money…", "Orange Money MP2611…", "BF-OUA-2024-B-1234", "Paiement à 30 jours. Orange Money : 70 00 00 00", "750", "Péage de Boromo"],
    ["Niger", "Niamey", "Zinder", "Dosso", "Total Gamkalley", "Gamkalley", "96 12 34 56", "8A 1234 RN", "Moussa Issoufou", "Abdou Hamani", "Mariama Souley", "Zone industrielle, Niamey", "Route de Tillabéri, Niamey", "Grand marché, Niamey", "Airtel Money, Amana…", "Airtel Money…", "NE-NIA-2024-B-1234", "Paiement à 30 jours. Airtel Money : 96 00 00 00", "618", "Poste de péage de Dosso"],
    ["Togo", "Lomé", "Kara", "Atakpamé", "Total Bè", "Bè", "90 12 34 56", "TG-1234-AB", "Komlan Agbéko", "Kossi Mensah", "Afi Amouzou", "Zone portuaire, Lomé", "Boulevard du 13 janvier, Lomé", "Grand marché, Lomé", "Flooz, T-Money…", "T-Money…", "TG-LOM-2024-B-1234", "Paiement à 30 jours. T-Money : 90 00 00 00", "750", "Péage de Davié"],
    ["Bénin", "Cotonou", "Parakou", "Bohicon", "Total Akpakpa", "Akpakpa", "01 97 12 34 56", "AB 1234 RB", "Rodrigue Houénou", "Gérard Dossou", "Afiavi Ahouandjinou", "Zone industrielle, Cotonou", "Route de Porto-Novo, Cotonou", "Marché Dantokpa, Cotonou", "Moov Money, Celtiis Cash…", "MTN MoMo…", "RB-COT-2024-B-1234", "Paiement à 30 jours. MTN MoMo : 01 97 00 00 00", "750", "Péage d'Ekpè"],
    ["Guinée-Bissau", "Bissau", "Gabú", "Bafatá", "Total Bissau", "Bissau", "955 123 456", "AB-12-34", "Mamadu Baldé", "Braima Djaló", "Fatumata Embaló", "Zona industrial, Bissau", "Avenida dos Combatentes, Bissau", "Mercado de Bandim, Bissau", "Orange Money, MTN MoMo…", "Orange Money…", "GW-BIS-2024-B-1234", "Paiement à 30 jours. Orange Money : 955 000 000", "898", "Poste de contrôle de Safim"],
    ["Guinée", "Conakry", "Kankan", "Kindia", "Total Matoto", "Matoto", "622 12 34 56", "AB 1234 02", "Mamadou Camara", "Alpha Bah", "Fanta Condé", "Zone industrielle, Conakry", "Route du Niger, Conakry", "Marché Madina, Conakry", "MTN MoMo, Paycard…", "Orange Money MP2611…", "GN.TCC.2024.B.12345", "Paiement à 30 jours. Orange Money : 622 00 00 00", "12000", "Péage de Kindia"],
    ["Gambie", "Banjul", "Basse", "Soma", "Total Kanifing", "Kanifing", "712 3456", "BJL 1234 A", "Lamin Jallow", "Ebrima Ceesay", "Fatou Touray", "Kanifing Industrial Estate", "Kairaba Avenue, Serrekunda", "Serrekunda Market", "QMoney, Afrimoney…", "Wave 8F3K…", "BJL-2024-1234", "Paiement à 30 jours. Wave : 712 0000", "120", "Péage du pont de Farafenni"],
    ["Mauritanie", "Nouakchott", "Rosso", "Boutilimit", "Total Ksar", "Ksar", "22 12 34 56", "0377 AB 00", "Mohamed Ould Ahmed", "Sidi Ould Cheikh", "Mariem Mint Ahmed", "Zone industrielle, Nouakchott", "Route de Rosso, Nouakchott", "Marché Capitale, Nouakchott", "Bankily, Masrvi, Sedad…", "Bankily…", "NKC-2024-B-1234", "Paiement à 30 jours. Bankily : 22 00 00 00", "56", "Poste de péage de Rosso"]];
  C.X = { CITY: 1, DEST: 2, MID: 3, STATION: 4, STCITY: 5, PHONE: 6, PLATE: 7, DRIVER: 8, STAFF: 9, RECEIVER: 10, ZONE: 11, ADDR: 12, MARKET: 13, MOMO: 14, REF: 15, RCCM: 16, INVNOTE: 17, FUEL: 18, TOLL: 19 };
  C.exRow = function () {
    var c = G.country();
    for (var i = 0; i < EX.length; i++) if (EX[i][0] === c) return EX[i];
    return P.exRow(c) || EX[0];
  };
  /* « Ex. Bamako » au Mali, « Ex. Dakar » au Sénégal… */
  C.ex = function (col) { return 'Ex. ' + C.exRow()[col]; };
  C.exVal = function (col) { return C.exRow()[col]; };
  /* Montant d'exemple donné en FCFA, converti dans la monnaie du pays et arrondi joliment. */
  C.exAmt = function (fcfa) {
    if (G.cur() === 'FCFA') return fcfa;
    var v = fcfa * P.perEur(G.country()) / 655.957;
    if (v < 10) return Math.max(1, Math.round(v));
    var p = Math.pow(10, Math.floor(Math.log(v) / Math.LN10) - 1);
    return Math.round(Math.round(v / p) * p);
  };
  C.exMoney = function (fcfa) { return 'Ex. ' + U.money(C.exAmt(fcfa)); };

  /* ---------- Comptabilité : nature des dépenses, mois, salaires (natureOf, periodFigures, monthState, people, payState) ---------- */
  /* 0 = missions, 1 = entretien, 2 = frais généraux */
  C.natureOf = function (e) {
    if (C.ENTRETIEN.indexOf(str(e.category)) >= 0) return 1;
    if (find(S.trips, str(e.tripId)) || str(e.driverId) !== '') return 0;
    return 2;
  };
  C.natureTotals = function (s, e0) {
    var t = [0, 0, 0];
    if (e0 == null) e0 = Infinity;
    S.expenses.forEach(function (e) { if (inR(num(e.date), s, e0)) t[C.natureOf(e)] += num(e.amount); });
    return t;
  };
  C.monthStart = function () { return U.periodStart(2); };
  C.nextMonth = function (ms) { var d = new Date(ms); d.setMonth(d.getMonth() + 1); return d.getTime(); };
  /* « Décembre 2026 », dans la langue de l'écran */
  C.monthName = function (ms) {
    var I = window.GTP_I18N, l = new Date(ms).toLocaleDateString(I ? I.locale() : 'fr-FR', { month: 'long', year: 'numeric' });
    return l.charAt(0).toUpperCase() + l.substring(1);
  };
  C.monthKey = function (ms) { var d = new Date(ms); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); };
  /* [chiffre d'affaires, encaissé, dépenses] d'une période (les salaires versés et les avances comptent dans les dépenses) */
  C.periodFigures = function (s, e) {
    var billed = 0, spent = 0;
    S.trips.forEach(function (t) { if (inR(num(t.departAt), s, e)) billed += num(t.price); });
    S.expenses.forEach(function (x) { if (inR(num(x.date), s, e)) spent += num(x.amount); });
    S.payroll.forEach(function (p) { var k = str(p.kind); if ((k === 'salaire' || k === 'avance') && inR(num(p.date), s, e)) spent += num(p.amount); });
    return [billed, C.paymentsSince(s, e), spent];
  };
  C.monthState = function (s, e) {
    if (e > Date.now()) return 'cours';
    return C.closedUntil() >= e ? 'clos' : 'aclore';
  };
  /* Personnes payées : chauffeurs, gestionnaires, autres employés. [id, nom, rôle, téléphone] */
  C.people = function () {
    var l = [];
    S.drivers.forEach(function (d) { l.push(['d_' + str(d.id), str(d.name), 'Chauffeur', str(d.phone)]); });
    S.members.forEach(function (m) { if (str(m.role) === 'gestionnaire' && m.revoked !== true) l.push(['m_' + str(m.id), str(m.name), 'Gestionnaire', str(m.phone)]); });
    S.staff.forEach(function (s) { if (str(s.kind) === 'autre' && s.active !== false) l.push([str(s.id), str(s.name), str(s.job) === '' ? 'Employé' : str(s.job), str(s.phone)]); });
    l.sort(function (a, b) { return a[1].toLowerCase() < b[1].toLowerCase() ? -1 : a[1].toLowerCase() > b[1].toLowerCase() ? 1 : 0; });
    return l;
  };
  C.personOf = function (staffId) { var l = C.people(), i; for (i = 0; i < l.length; i++) if (l[i][0] === staffId) return l[i]; return null; };
  C.salaryOf = function (staffId) { var s = find(S.staff, staffId); return s ? num(s.salary) : 0; };
  /* Pour un mois (« 2026-12 ») : [salaire, primes, retenues, avances, salaires payés, reste] */
  C.payState = function (staffId, month) {
    var sal = C.salaryOf(staffId), pr = 0, re = 0, av = 0, paid = 0;
    S.payroll.forEach(function (p) {
      if (str(p.staffId) !== staffId || str(p.month) !== month) return;
      var a = num(p.amount), k = str(p.kind);
      if (k === 'prime') pr += a; else if (k === 'retenue') re += a; else if (k === 'avance') av += a; else if (k === 'salaire') paid += a;
    });
    return [sal, pr, re, av, paid, sal + pr - re - av - paid];
  };
  C.kindLabel = function (k) { return k === 'salaire' ? 'Salaire versé' : k === 'avance' ? 'Avance' : k === 'prime' ? 'Prime' : k === 'retenue' ? 'Retenue' : k; };

  G.calc = C;
})();
