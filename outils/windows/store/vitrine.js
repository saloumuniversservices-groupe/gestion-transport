/* Une entreprise inventée, bien remplie, pour les images de la page du Microsoft Store (aucun vrai nom de client, de station ni de banque).
   Servie par la fausse base des essais (outils/essai/faux-firebase.js) : rien de vrai n'est touché. */
(function () {
  var now = Date.now(), D = 86400000, H = 3600000, C = 'companies/c1/', F = {}, g = 7;
  function r(n) { g = (g * 16807) % 2147483647; return g % n; }
  var qui = { byUid: 'u1', byName: 'Aminata Sall' };
  F.users = { u1: { companyId: 'c1', role: 'patron', name: 'Aminata Sall', driverId: '' } };
  F.companies = { c1: { name: 'Transports Démo', country: 'Sénégal', plan: 'offert', createdAt: now - 400 * D, fuelPrice: 755, logo: '', address: 'Route de Rufisque, Dakar', phone: '33 800 00 00', email: 'contact@exemple.com', ninea: '000000000', rccm: 'SN DKR 0000 B 0000', activity: 'marchandises',
    payMethods: [{ name: 'Virement bancaire', value: '', on: true }] } };
  F.config = { app: { whatsapp: '', email: '' } };
  F[C + 'members'] = { u1: { name: 'Aminata Sall', role: 'patron', perms: {}, revoked: false, joinedAt: now - 400 * D }, u2: { name: 'Pape Diouf', role: 'gestionnaire', perms: { voyages: true, depenses: true, clients: true }, revoked: false, joinedAt: now - 200 * D } };
  var NOMS = ['Ibrahima Fall', 'Modou Ndiaye', 'Cheikh Ba', 'Abdou Sarr', 'Lamine Diatta', 'Ousmane Kane', 'Samba Ly', 'Babacar Faye'];
  var TYPES = ['porteur', 'conteneur', 'porteur', 'benne', 'porteur', 'citerne', 'conteneur', 'porteur'];
  var tr = F[C + 'trucks'] = {}, dr = F[C + 'drivers'] = {};
  NOMS.forEach(function (n, i) {
    dr['d' + i] = { name: n, phone: '77000000' + i, licenseEnd: now + (i === 2 ? 12 : 200 + 40 * i) * D, accessState: 'actif' };
    tr['t' + i] = { plate: 'DK-' + (1204 + i * 731) + '-' + 'ABCDEFGH'[i] + 'KLMNPRST'[i], vtype: TYPES[i], driverId: 'd' + i, km: 84000 + i * 13250, oilEvery: 10000, tankL: 400, insuranceEnd: now + (i === 1 ? 6 : 90 + 25 * i) * D, inspectionEnd: now + (i === 4 ? 14 : 120 + 20 * i) * D, status: i < 4 ? 'en_route' : i === 7 ? 'garage' : 'disponible' };
  });
  var ST = [['s1', 'Station du Carrefour', 'Kaolack', 14.15, -16.07], ['s2', 'Station de la Gare', 'Tambacounda', 13.77, -13.67], ['s3', 'Station du Pont', 'Saint-Louis', 16.02, -16.49]], st = F[C + 'stations'] = {};
  ST.forEach(function (s) { st[s[0]] = { name: s[1], city: s[2], phone: '', lat: s[3], lng: s[4], deleted: false }; });
  var CL = ['Matériaux Baobab', 'Moulin du Fleuve', 'Épicerie Centrale', 'Coopérative du Saloum', 'Quincaillerie Moderne', 'Boissons Teranga'], cl = F[C + 'clients'] = {};
  CL.forEach(function (n, i) { cl['k' + i] = { name: n, phone: '78000000' + i, address: ['Dakar', 'Saint-Louis', 'Thiès', 'Kaolack', 'Mbour', 'Rufisque'][i] }; });
  var RT = [['Dakar', 'Tambacounda', 520000, 'Ciment', 32], ['Dakar', 'Kaolack', 260000, 'Riz', 28], ['Kaolack', 'Dakar', 240000, 'Arachide', 30], ['Dakar', 'Ziguinchor', 610000, 'Matériaux', 27], ['Saint-Louis', 'Dakar', 310000, 'Riz', 30], ['Thiès', 'Matam', 480000, 'Farine', 25], ['Dakar', 'Mbour', 140000, 'Boissons', 18]];
  var t = F[C + 'trips'] = {}, p = F[C + 'payments'] = {}, e = F[C + 'expenses'] = {}, fac = 0, n = 0, np = 0, ne = 0, MODE = ['Virement bancaire', 'Wave', 'Espèces', 'Chèque', 'Orange Money'];
  function dep(cat, m, at, tk, trip, x) { e['e' + (++ne)] = Object.assign({ category: cat, amount: m, date: at, truckId: 't' + tk, truckPlate: tr['t' + tk].plate, tripId: trip || '', driverId: trip ? 'd' + tk : '', byRole: trip ? 'chauffeur' : 'patron', byName: trip ? NOMS[tk] : 'Aminata Sall', byUid: trip ? 'x' + tk : 'u1', verified: true, verifiedBy: 'Pape Diouf', verifiedAt: at + 6 * H, hasPhoto: true, account: cat === 'Carburant' ? '' : 'a1', paidWith: cat === 'Carburant' ? 'station' : '', createdAt: at, updatedAt: at }, x || {}); }
  for (var j = 178; j >= 3; j -= 2) {
    var a = r(7), i = r(7), k = r(6), R = RT[a], at = now - j * D - r(9) * H, id = 'v' + (++n), px = R[2] + r(5) * 10000;
    t[id] = { from: R[0], to: R[1], status: 'termine', locked: j > 6, departAt: at, arrivedAt: at + 14 * H, driverStartedAt: at, driverArrivedAt: at + 12 * H, driverReturnedAt: at + 30 * H, price: px, truckId: 't' + i, truckPlate: tr['t' + i].plate, driverId: 'd' + i, driverName: NOMS[i], clientId: 'k' + k, client: CL[k], cargo: R[3] + ' · ' + R[4] + ' t', load: { what: R[3], qty: String(R[4]) }, loadType: 'porteur', advance: 40000, advParts: [{ a: 40000, at: at, acc: 'a1' }], settle: { at: at + 40 * H, amount: 0, account: 'a1' }, updatedAt: at };
    if (j > 4) { t[id].invoiceNo = 'FAC-2026-' + ('000' + (++fac)).slice(-4); t[id].invoiceAt = at + 2 * D; }
    var paye = j > 24 ? px : r(3) === 0 ? 0 : r(2) ? px : Math.round(px / 20000) * 10000;
    if (paye) p['p' + (++np)] = { clientId: 'k' + k, clientName: CL[k], tripId: id, amount: paye, method: MODE[[0, 1, 1, 2, 0, 3, 4][r(7)]], note: '', date: Math.min(at + (3 + r(6)) * D, now - 2 * H), createdAt: at, byName: 'Aminata Sall', updatedAt: at };
    var L = Math.round(px / 755 * .3); dep('Carburant', L * 755, at + 3 * H, i, id, { liters: L, unitPrice: 755, odometer: 84000 + i * 13250 - j * 60, stationId: ST[r(3)][0] });
    dep('Péage', 3000 + r(4) * 1000, at + 2 * H, i, id); dep('Repas / hébergement', 6000 + r(5) * 1000, at + 9 * H, i, id);
    if (j % 14 === 0) dep(r(2) ? 'Réparation' : 'Pneus', 60000 + r(6) * 15000, at, i); if (j % 26 === 0) dep('Vidange', 45000, at, i);
  }
  /* En route aujourd'hui */
  [[0, 0, 0, 13.98, -14.98, 5, 68], [1, 3, 3, 13.45, -16.12, 9, 54], [2, 1, 1, 14.42, -16.55, 3, 71], [3, 4, 4, 15.55, -16.31, 4, 66]].forEach(function (x, q) {
    var R = RT[[0, 3, 1, 4][q]], id = 'c' + q, at = now - x[5] * H;
    t[id] = { from: R[0], to: R[1], status: 'en_cours', departAt: at, price: R[2], truckId: 't' + x[0], truckPlate: tr['t' + x[0]].plate, driverId: 'd' + x[0], driverName: NOMS[x[0]], clientId: 'k' + x[2], client: CL[x[2]], driverStartedAt: at + 6e5, lastAt: now - (2 + q) * 60000, lastLat: x[3], lastLng: x[4], lastSpeed: x[6], tracking: true, advance: 50000, advParts: [{ a: 50000, at: at, acc: 'a1' }], fuelAllowedL: 250, cargo: R[3] + ' · ' + R[4] + ' t', load: { what: R[3], qty: String(R[4]) }, loadType: 'porteur',
      checklist: { at: at, problems: 0, items: { pneus: 'ok', freins: 'ok', feux: 'ok', huile: 'ok', papiers: 'ok' }, note: '' }, updatedAt: now };
    dep('Carburant', 181200 - q * 15100, at + H, x[0], id, { liters: 240 - q * 20, unitPrice: 755, stationId: 's1', verified: q > 1, verifiedBy: q > 1 ? 'Pape Diouf' : '', odometer: 84500 + x[0] * 13250 }); dep('Péage', 3000, at + 5e6, x[0], id, { fromAdvance: true });
  });
  F[C + 'trips/c0/track'] = [[14.72, -17.33], [14.78, -17.05], [14.76, -16.93], [14.62, -16.72], [14.41, -16.55], [14.16, -16.08], [14.13, -15.72], [14.11, -15.55], [14.05, -15.25], [13.98, -14.98]].reduce(function (o, x, q) { o['a' + q] = { at: now - (270 - q * 28) * 60000, lat: x[0], lng: x[1] }; return o; }, {});
  F[C + 'deposits'] = {}; ST.forEach(function (s, q) { [3, 33, 64, 95, 125, 155].forEach(function (d) { F[C + 'deposits']['dp' + q + d] = { stationId: s[0], stationName: s[1], amount: 800000 - q * 50000, method: 'Virement', account: 'a3', date: now - d * D, note: '', byUid: 'u1', byName: 'Aminata Sall', createdAt: now - d * D, updatedAt: now, cancelled: false, hasPhoto: true }; }); });
  F[C + 'bons'] = { b1: { status: 'demande', byName: NOMS[2], byUid: 'x2', stationId: 's1', stationName: ST[0][1], truckPlate: tr.t2.plate, tripId: 'c2', route: 'Dakar – Kaolack', km: 110900, maxL: 160, createdAt: now - 9 * 60000, updatedAt: now },
    b2: { status: 'approuve', byName: NOMS[1], stationId: 's1', stationName: ST[0][1], truckPlate: tr.t1.plate, code: '304118', amount: 120000, price: 755, payMode: 'station', decidedByName: 'Pape Diouf', decidedAt: now - 40 * 60000, createdAt: now - 55 * 60000, updatedAt: now },
    b3: { status: 'utilise', byName: NOMS[0], stationId: 's1', stationName: ST[0][1], truckPlate: tr.t0.plate, code: '482103', amount: 181000, price: 755, payMode: 'station', decidedByName: 'Pape Diouf', decidedAt: now - 5 * H, usedAt: now - 4 * H, createdAt: now - 5 * H, updatedAt: now } };
  F[C + 'counters'] = {}; F[C + 'staff'] = {}; F[C + 'payroll'] = {}; F[C + 'receipts'] = {}; F[C + 'audit'] = {}; F.invites = {}; F.logins = {}; F.resets = {};
  NOMS.forEach(function (nn, q) { F[C + 'staff']['d_d' + q] = { name: nn, kind: 'chauffeur', salary: 150000 + (q % 3) * 10000 }; });
  var ac = function (name, kind, mode, q) { return Object.assign({ name: name, kind: kind, mode: mode, hab: [{ f: 0, t: 0 }], closed: false, createdAt: now - 60 * D + q, updatedAt: now }, qui); }, dp = function (a, m) { return Object.assign({ kind: 'depart', amount: m, account: a, date: now - 60 * D, note: '', createdAt: now - 60 * D, updatedAt: now, cancelled: false }, qui); };
  F[C + 'accounts'] = { a1: ac('Caisse du bureau', 'especes', '', 0), a2: ac('Wave', 'mobile', 'Wave', 1), a3: ac('Compte en banque', 'banque', '', 2) };
  F[C + 'cashMoves'] = { d_a1: dp('a1', 4900000), d_a2: dp('a2', 1450000), d_a3: dp('a3', 9800000) };
  try { localStorage.setItem('gtp_intro_u1', '1'); } catch (x) { }
  window.FAUX = F;
})();
