/* Gestion Transport Pro — les calculs (recettes, dépenses, soldes des clients, alertes, carburant).
   Repris un par un de MainActivity.java de l'application Android, avec les mêmes noms : un même chiffre se calcule
   d'une seule façon dans l'application et dans le logiciel. Toute règle changée là-bas se change ici aussi. */
(function () {
  'use strict';
  var G = window.GTP, S = G.S, U = window.GTP_U;
  var str = U.str, num = U.num, dbl = U.dbl, find = U.find;
  var C = {};
  var FUEL = 'Carburant', OIL = 'Vidange';
  C.FUEL = FUEL; C.OIL = OIL;
  /* Catégories de dépenses : nom, icône et couleur (Cats.java) */
  C.CATS = [FUEL, 'Péage', OIL, 'Pneus', 'Réparation', 'Police / route', 'Repas / hébergement', 'Prime chauffeur', 'Chargement', 'Autre'];
  C.ENTRETIEN = [OIL, 'Pneus', 'Réparation'];
  C.catIcon = function (cat) {
    switch (cat || '') {
      case FUEL: return 'fuel'; case 'Péage': return 'toll'; case OIL: return 'oil'; case 'Pneus': return 'tire';
      case 'Réparation': case 'Entretien': return 'wrench'; case 'Police / route': return 'shield'; case 'Repas / hébergement': return 'food';
      case 'Prime chauffeur': return 'money'; case 'Chargement': return 'box'; default: return 'receipt';
    }
  };
  C.catColor = function (cat) {
    switch (cat || '') {
      case FUEL: return '#2563EB'; case 'Péage': return '#0891B2'; case OIL: return '#7C3AED'; case 'Pneus': return '#0F766E';
      case 'Réparation': case 'Entretien': return '#DC2626'; case 'Police / route': return '#475569'; case 'Repas / hébergement': return '#EA580C';
      case 'Prime chauffeur': return '#16A34A'; case 'Chargement': return '#A16207'; default: return '#6B7280';
    }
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
    out.push([label, d < 0 ? 'expiré ' + U.date(end) : U.date(end), d <= 7 ? 'r' : 'o']);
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
  G.calc = C;
})();
