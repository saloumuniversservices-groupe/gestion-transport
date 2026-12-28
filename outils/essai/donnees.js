/* Fausse entreprise de transport pour les essais */
(function () {
  var now = Date.now(), D = 86400000, H = 3600000, cid = 'c1';
  var C = 'companies/' + cid + '/';
  var F = {};
  F['users'] = { u1: { companyId: cid, role: window.FAUX_ROLE || 'patron', name: 'Mamadou Sarr', driverId: '' }, u3: { companyId: cid, role: 'chauffeur', name: 'Ibou Fall', driverId: 'd1' } };
  F['companies'] = { c1: { name: 'Transports Sarr & Frères', country: window.FAUX_PAYS || 'Sénégal', plan: 'essai', createdAt: now - 20 * D, fuelPrice: 755, logo: '' } };
  F['config'] = { app: { whatsapp: '221777281699', email: 'sunsgroupesarl@gmail.com' } };
  F[C + 'members'] = { u1: { name: 'Mamadou Sarr', role: window.FAUX_ROLE || 'patron', perms: window.FAUX_PERMS || {}, revoked: false }, u2: { name: 'Awa Diop', role: 'gestionnaire', perms: { voyages: true, depenses: true }, revoked: false }, u3: { name: 'Ibou Fall', role: 'chauffeur', revoked: false } };
  F[C + 'trucks'] = { t1: { plate: 'DK-1234-AB', vtype: 'porteur', driverId: 'd1', km: 120000, oilEvery: 10000, tankL: 400, insuranceEnd: now + 5 * D, inspectionEnd: now + 60 * D, status: 'en_route' }, t2: { plate: 'DK-5678-CD', vtype: 'conteneur', km: 80000, oilEvery: 10000, tankL: 350, insuranceEnd: now + 200 * D, status: 'disponible' }, t3: { plate: 'DK-9012-EF', vtype: 'voyageurs', km: 50000, status: 'disponible' } };
  F[C + 'drivers'] = { d1: { name: 'Ibou Fall', phone: '771234567', licenseEnd: now + 10 * D, accessState: 'actif' }, d2: { name: 'Modou Ndiaye', phone: '781112233', licenseEnd: now + 400 * D } };
  F[C + 'stations'] = { s1: { name: 'Total Kaolack', city: 'Kaolack', phone: '776543210', lat: 14.15, lng: -16.07, deleted: false }, s2: { name: 'Shell Tamba', city: 'Tambacounda', phone: '', deleted: false }, s3: { name: 'Elton Mbour', city: 'Mbour', deleted: false } };
  F[C + 'clients'] = { k1: { name: 'Ciments du Sahel', phone: '338001122' }, k2: { name: 'SENICO' } };
  F[C + 'trips'] = {
    v1: { from: 'Dakar', to: 'Tambacounda', status: 'en_cours', departAt: now - 5 * H, price: 450000, truckId: 't1', truckPlate: 'DK-1234-AB', driverId: 'd1', driverName: 'Ibou Fall', clientId: 'k1', client: 'Ciments du Sahel', driverStartedAt: now - 4 * H, lastAt: now - 50 * 60000, lastLat: 14.14, lastLng: -16.07, lastSpeed: 62, tracking: true, advance: 50000, fuelAllowedL: 300, cargo: 'Ciment · 30 t', load: { what: 'Ciment', qty: '30' }, loadType: 'porteur',
      checklist: { at: now - 5 * H, problems: 1, items: { pneus: 'ok', freins: 'probleme', feux: 'ok', huile: 'ok', papiers: 'ok' }, note: 'Frein arrière à vérifier' }, updatedAt: now },
    v2: { from: 'Dakar', to: 'Kaolack', status: 'termine', departAt: now - 3 * D, price: 250000, truckId: 't2', truckPlate: 'DK-5678-CD', driverId: 'd2', driverName: 'Modou Ndiaye', clientId: 'k2', client: 'SENICO', updatedAt: now },
    v3: { from: 'Thiès', to: 'Saint-Louis', status: 'termine', departAt: now - 35 * D, price: 300000, truckId: 't2', truckPlate: 'DK-5678-CD', driverName: 'Modou Ndiaye', clientId: 'k1', updatedAt: now },
    v4: { from: 'Dakar', to: 'Ziguinchor', status: 'en_cours', departAt: now - 1 * D, price: 600000, truckId: 't2', truckPlate: 'DK-5678-CD', driverId: 'd2', driverName: 'Modou Ndiaye', client: 'Client de passage', updatedAt: now }
  };
  F[C + 'expenses'] = {
    e1: { category: 'Carburant', amount: 150000, date: now - 4 * H, truckId: 't1', tripId: 'v1', liters: 198.7, odometer: 121200, byRole: 'chauffeur', byName: 'Ibou Fall', byUid: 'u3', verified: false, createdAt: now - 4 * H, updatedAt: now },
    e2: { category: 'Péage', amount: 3000, date: now - 3 * H, truckId: 't1', tripId: 'v1', byRole: 'chauffeur', byName: 'Ibou Fall', verified: false, fromAdvance: true, note: 'Péage autoroute', createdAt: now - 3 * H, updatedAt: now },
    e3: { category: 'Carburant', amount: 120000, date: now - 20 * D, truckId: 't1', liters: 160, odometer: 120500, byRole: 'gestionnaire', verified: true, createdAt: now - 20 * D, updatedAt: now },
    e4: { category: 'Vidange', amount: 35000, date: now - 40 * D, truckId: 't1', odometer: 111500, byRole: 'patron', createdAt: now - 40 * D, updatedAt: now },
    e5: { category: 'Réparation', amount: 80000, date: now - 36 * D, truckId: 't2', byRole: 'patron', createdAt: now - 36 * D, updatedAt: now }
  };
  F[C + 'payments'] = { p6: { clientId: 'k1', tripId: 'v6', amount: 380000, method: 'Virement bancaire', date: now - 8 * D, updatedAt: now }, p7: { clientId: 'k2', tripId: 'v7', amount: 150000, method: 'Espèces', date: now - 49 * D, updatedAt: now }, p1: { clientId: 'k2', clientName: 'SENICO', tripId: 'v2', amount: 100000, method: 'Wave', note: '', date: now - 2 * D, updatedAt: now } };
  if (window.FAUX_LITRES != null) F[C + 'trips'].v1.fuelAllowedL = window.FAUX_LITRES;
  /* L'espace du chauffeur (v62) : FAUX_MISSION = 'prete' (pas encore partie), 'arrivee', 'rentree' ou 'aucune' */
  if (window.FAUX_MISSION) (function (m, v) {
    if (m === 'aucune') { v.status = 'termine'; return; }
    if (m === 'prete') { delete v.driverStartedAt; delete v.checklist; delete v.lastAt; v.tracking = false; return; }
    v.driverArrivedAt = now - H; if (m === 'rentree') { v.driverReturnedAt = now - H / 2; v.tracking = false; }
  })(window.FAUX_MISSION, F[C + 'trips'].v1);
  F[C + 'trips/v1/track'] = { a: { at: 1, lat: 14.69, lng: -17.44 }, b: { at: 2, lat: 14.79, lng: -16.93 }, c: { at: 3, lat: 14.14, lng: -16.07 } };
  F[C + 'trips'].v6 = { from: 'Kaolack', to: 'Tambacounda', status: 'termine', locked: true, lockedAt: now - 9 * D, lockedBy: 'Mamadou Sarr', arrivedAt: now - 9 * D, departAt: now - 10 * D, price: 380000, truckId: 't1', truckPlate: 'DK-1234-AB', driverId: 'd1', driverName: 'Ibou Fall', clientId: 'k1', client: 'Ciments du Sahel', invoiceNo: 'FAC-2026-0007', invoiceAt: now - 9 * D, updatedAt: now };
  F[C + 'trips'].v7 = { from: 'Dakar', to: 'Louga', status: 'termine', archived: true, departAt: now - 50 * D, price: 150000, truckPlate: 'DK-5678-CD', driverName: 'Modou Ndiaye', client: 'SENICO', clientId: 'k2', updatedAt: now };
  F[C + 'trips'].v5 = { from: 'Dakar', to: 'Mbour', status: 'annule', statusBefore: 'en_cours', cancelled: true, cancelledAt: now - 2 * D, cancelledBy: 'Mamadou Sarr (PDG)', cancelReason: 'Saisie de test', departAt: now - 2 * D, price: 90000, updatedAt: now };
  var IMG = window.FAUX_IMG || '';
  F[C + 'expenses'].e1.hasPhoto = true; F[C + 'expenses'].e1.truckPlate = 'DK-1234-AB';
  F[C + 'expenses'].e6 = { category: 'Carburant', amount: 180000, date: now - 2 * H, truckId: 't1', truckPlate: 'DK-1234-AB', tripId: 'v1', liters: 238.4, unitPrice: 755, odometer: 121650, byRole: 'chauffeur', byName: 'Ibou Fall', byUid: 'u3', driverId: 'd1', verified: false,
    stationId: 's1', stationName: 'Total Kaolack', paidWith: 'station', bonCode: '482103', bonAt: now - 3 * H, bonId: 'b3', distM: 1450, noReceipt: true, hasPump: true, hasPhoto: false, checkFlags: ['Plein fait à 1,5 km de la station', 'Reçu non donné par la station'], note: 'La pompe était en panne, servi à côté', createdAt: now - 2 * H, updatedAt: now };
  F[C + 'expenses'].e7 = { category: 'Carburant', amount: 95000, date: now - 12 * D, truckId: 't2', truckPlate: 'DK-5678-CD', liters: 125.8, byRole: 'chauffeur', byName: 'Modou Ndiaye', verified: true, verifiedBy: 'Awa Diop', verifiedAt: now - 11 * D, stationId: 's1', stationName: 'Total Kaolack', paidWith: 'station', bonCode: '330911', createdAt: now - 12 * D, updatedAt: now };
  F[C + 'expenses'].e8 = { category: 'Pneus', amount: 150000, date: now - 6 * D, truckId: 't2', truckPlate: 'DK-5678-CD', byRole: 'patron', byName: 'Mamadou Sarr', verified: true, cancelled: true, cancelledAt: now - 5 * D, cancelledBy: 'Mamadou Sarr (PDG)', cancelReason: 'Doublon (saisi deux fois)', createdAt: now - 6 * D, updatedAt: now };
  F[C + 'receipts'] = { e1: { img: IMG }, e6_p: { img: IMG }, dp1: { img: IMG } };
  F[C + 'deposits'] = {
    dp1: { stationId: 's1', stationName: 'Total Kaolack', amount: 500000, method: 'Wave', date: now - 15 * D, note: 'reçu n° 1452', byUid: 'u1', byName: 'Mamadou Sarr', createdAt: now - 15 * D, updatedAt: now, cancelled: false, hasPhoto: true },
    dp2: { stationId: 's1', stationName: 'Total Kaolack', amount: 100000, method: 'Espèces', date: now - 40 * D, note: '', byName: 'Awa Diop', createdAt: now - 40 * D, updatedAt: now, cancelled: false, hasPhoto: false },
    dp3: { stationId: 's1', stationName: 'Total Kaolack', amount: 200000, method: 'Virement', date: now - 9 * D, byName: 'Awa Diop', createdAt: now - 9 * D, updatedAt: now, cancelled: true, cancelledAt: now - 8 * D, cancelledBy: 'Mamadou Sarr (PDG)', cancelReason: 'Erreur de montant', hasPhoto: false },
    dp4: { stationId: 's2', stationName: 'Shell Tamba', amount: 50000, method: 'Espèces', date: now - 3 * D, byName: 'Mamadou Sarr', createdAt: now - 3 * D, updatedAt: now, cancelled: false, hasPhoto: false } };
  F[C + 'bons'] = {
    b1: { status: 'demande', byName: 'Ibou Fall', byUid: 'u3', stationId: 's1', stationName: 'Total Kaolack', truckPlate: 'DK-1234-AB', tripId: 'v1', route: 'Dakar – Tambacounda', km: 121700, maxL: 161.6, createdAt: now - 30 * 60000, updatedAt: now },
    b2: { status: 'urgence', byName: 'Modou Ndiaye', stationId: '', stationName: 'Station hors compte', truckPlate: 'DK-5678-CD', tripId: 'v4', route: 'Dakar – Ziguinchor', urgentAt: now - 10 * 60000, createdAt: now - 40 * 60000, updatedAt: now },
    b3: { status: 'utilise', byName: 'Ibou Fall', stationId: 's1', stationName: 'Total Kaolack', truckPlate: 'DK-1234-AB', code: '482103', amount: 180000, price: 755, payMode: 'station', decidedByName: 'Awa Diop', decidedAt: now - 3 * H, usedAt: now - 2 * H, expenseId: 'e6', createdAt: now - 3 * H, updatedAt: now - 2 * H },
    b4: { status: 'approuve', byName: 'Modou Ndiaye', stationId: 's1', stationName: 'Total Kaolack', truckPlate: 'DK-5678-CD', code: '771240', amount: 120000, price: 755, payMode: 'station', decidedByName: 'Mamadou Sarr', decidedAt: now - 20 * 60000, createdAt: now - 25 * 60000, updatedAt: now - 20 * 60000 },
    b5: { status: 'refuse', byName: 'Ibou Fall', stationId: 's1', stationName: 'Total Kaolack', reason: 'plein déjà fait ce matin', decidedByName: 'Awa Diop', decidedAt: now - 2 * D, createdAt: now - 2 * D, updatedAt: now - 2 * D },
    b6: { status: 'annule', byName: 'Ibou Fall', stationName: 'Shell Tamba', createdAt: now - 4 * D, updatedAt: now - 4 * D } };
  /* Partie 4 : coordonnées de l'entreprise, moyens de paiement, client de l'étranger, facture pas encore fermée, avoir, compteur */
  var co = F['companies'].c1;
  co.address = 'Km 4, route de Rufisque, Dakar'; co.phone = '33 800 11 22'; co.email = 'contact@sarr-transport.sn'; co.ninea = '004512345 2G3'; co.rccm = 'SN DKR 2019 B 1234'; co.logo = window.FAUX_LOGO || '';
  co.payMethods = [{ name: 'Wave', value: '77 123 45 67', on: true }, { name: 'Orange Money', value: '77 123 45 67', on: true }, { name: 'Virement bancaire', value: '', on: false }];
  if (window.FAUX_PAYS) delete co.payMethods;   /* pas encore réglés : ceux du pays */
  F[C + 'clients'].k1.address = 'Zone industrielle, Rufisque'; F[C + 'clients'].k1.ninea = '0012345 2B1';
  F[C + 'clients'].k3 = { name: 'Lagos Cement Ltd', phone: '+2348031234567', address: 'Apapa, Lagos', country: 'NG', lang: 'en', langManual: false, updatedAt: now };
  if (window.FAUX_LANGUE) { F[C + 'clients'].k3.lang = window.FAUX_LANGUE; F[C + 'clients'].k3.langManual = true; }
  F[C + 'trips'].v2.invoiceNo = 'FAC-2026-0008'; F[C + 'trips'].v2.invoiceAt = now - 2 * D;
  F[C + 'trips'].v3.avoirs = [{ invoiceNo: 'FAC-2026-0003', invoiceAt: now - 34 * D, avoirNo: 'AV-2026-0001', amount: 300000, reason: 'Erreur de montant', at: now - 30 * D, by: 'Mamadou Sarr' }];
  F[C + 'trips'].v8 = { from: 'Dakar', to: 'Lagos', status: 'en_cours', departAt: now - 6 * H, price: 1850000, truckId: 't2', truckPlate: 'DK-5678-CD', driverId: 'd2', driverName: 'Modou Ndiaye', clientId: 'k3', client: 'Lagos Cement Ltd', cargo: 'Ciment · 40 t', loadType: 'porteur', updatedAt: now };
  F[C + 'payments'].p8 = { clientId: 'k3', clientName: 'Lagos Cement Ltd', tripId: 'v8', amount: 500000, method: 'Virement bancaire', note: 'TRX 88213', date: now - 5 * H, createdAt: now - 5 * H, byName: 'Mamadou Sarr', updatedAt: now };
  F[C + 'counters'] = { 'FAC-2026': { n: 8, updatedAt: now }, 'AV-2026': { n: 1, updatedAt: now } };
  /* Partie 6 : salaires (mois en cours), saisies annulées, fiches supprimées, mois clôturé */
  var MK = new Date(now).getFullYear() + '-' + ('0' + (new Date(now).getMonth() + 1)).slice(-2), M0 = new Date(new Date(now).getFullYear(), new Date(now).getMonth(), 1).getTime(), PD = Math.max(M0 + 1000, now - 2 * D);
  F[C + 'staff'] = { d_d1: { name: 'Ibou Fall', kind: 'chauffeur', salary: 150000 }, m_u2: { name: 'Awa Diop', kind: 'gestionnaire', salary: 200000 },
    s1: { name: 'Pape Gueye', job: 'Mécanicien', phone: '776661122', kind: 'autre', active: true, salary: 100000 }, s2: { name: 'Ancien gardien', job: 'Gardien', kind: 'autre', active: false, salary: 60000 } };
  F[C + 'payroll'] = {
    y1: { staffId: 'd_d1', name: 'Ibou Fall', role: 'Chauffeur', month: MK, kind: 'avance', amount: 50000, method: 'Wave', note: 'Avance de route', date: PD, byUid: 'u1', byName: 'Mamadou Sarr', createdAt: PD, cancelled: false },
    y2: { staffId: 'd_d1', name: 'Ibou Fall', role: 'Chauffeur', month: MK, kind: 'prime', amount: 10000, method: '', note: 'Bon travail sur Dakar – Tambacounda', date: PD + 60000, byUid: 'u1', byName: 'Mamadou Sarr', createdAt: PD + 60000, cancelled: false },
    y3: { staffId: 's1', name: 'Pape Gueye', role: 'Mécanicien', month: MK, kind: 'salaire', amount: 100000, method: 'Espèces', note: '', date: PD + 120000, byUid: 'u1', byName: 'Mamadou Sarr', createdAt: PD + 120000, cancelled: false },
    y4: { staffId: 'd_d1', name: 'Ibou Fall', role: 'Chauffeur', month: MK, kind: 'retenue', amount: 5000, method: '', note: 'Absence', date: PD + 180000, byUid: 'u1', byName: 'Mamadou Sarr', createdAt: PD + 180000,
      cancelled: true, cancelledAt: now - 1 * H, cancelledBy: 'Mamadou Sarr (PDG)', cancelReason: 'Erreur de montant' } };
  F[C + 'payments'].p9 = { clientId: 'k1', clientName: 'Ciments du Sahel', tripId: 'v6', amount: 20000, method: 'Espèces', date: now - 4 * D, cancelled: true, cancelledAt: now - 3 * D, cancelledBy: 'Mamadou Sarr (PDG)', cancelReason: 'Doublon (saisi deux fois)', updatedAt: now };
  F[C + 'trucks'].t9 = { plate: 'DK-0000-ZZ', vtype: 'porteur', deleted: true, deletedAt: now - 3 * D, deletedBy: 'Mamadou Sarr' };
  F[C + 'clients'].k9 = { name: 'Ancien client SARL', deleted: true, deletedAt: now - 12 * D, deletedBy: 'Awa Diop' };
  if (window.FAUX_CLOS) F['companies'].c1.closedUntil = M0;
  /* Comptes de l'entreprise (v42) : l'argent de départ compté il y a 12 jours */
  /* « Qui a payé ? » de l'application 3.0 : un dépannage payé par l'entreprise pendant une mission, un repas payé par le chauffeur hors mission */
  if (window.FAUX_QUI) {
    F[C + 'expenses'].q1 = { category: 'Dépannage', amount: 25000, date: now - 1 * H, truckId: 't1', truckPlate: 'DK-1234-AB', tripId: 'v1', byRole: 'chauffeur', byName: 'Ibou Fall', byUid: 'u3', driverId: 'd1', verified: false, fromAdvance: false, paidBy: 'entreprise', createdAt: now - 1 * H, updatedAt: now };
    F[C + 'expenses'].q2 = { category: 'Repas / hébergement', amount: 4000, date: now - 2 * H, truckId: 't1', truckPlate: 'DK-1234-AB', tripId: '', byRole: 'chauffeur', byName: 'Ibou Fall', byUid: 'u3', driverId: 'd1', verified: false, fromAdvance: false, paidBy: 'chauffeur', createdAt: now - 2 * H, updatedAt: now };
  }
  if (window.FAUX_COMPTES) {
    var T0 = now - 12 * D, qui = { byUid: 'u1', byName: 'Mamadou Sarr' };
    var ac = function (name, kind, mode, hab, x) { return Object.assign({ name: name, kind: kind, mode: mode, hab: hab ? [{ f: 0, t: 0 }] : [], closed: false, createdAt: T0, updatedAt: T0 }, qui, x || {}); };
    var mv = function (kind, amount, account, at, note, x) { return Object.assign({ kind: kind, amount: amount, account: account, date: at, note: note, createdAt: at, updatedAt: at, cancelled: false }, qui, x || {}); };
    F[C + 'accounts'] = { a1: ac('Caisse Dakar', 'especes', '', true), a2: ac('Wave', 'mobile', 'Wave', true, { createdAt: T0 + 1 }), a3: ac('CBAO', 'banque', '', true, { createdAt: T0 + 2 }), a4: ac('Ecobank', 'banque', '', false, { createdAt: T0 + 3 }), a5: ac('Ancienne caisse', 'especes', '', false, { createdAt: T0 + 4, closed: true, closedAt: now - 2 * D }) };
    F[C + 'cashMoves'] = { d_a1: mv('depart', 300000, 'a1', T0, ''), d_a2: mv('depart', 200000, 'a2', T0, ''), d_a3: mv('depart', 1000000, 'a3', T0, ''), d_a4: mv('depart', 0, 'a4', T0, ''), d_a5: mv('depart', 0, 'a5', T0, ''),
      m1: mv('transfert', 100000, 'a1', now - 5 * D, 'Dépôt à la banque', { to: 'a3' }), m2: mv('apport', 50000, 'a1', now - 4 * D, 'Argent mis par le PDG'), m3: mv('retrait', 20000, 'a2', now - 3 * D, 'Pris par le PDG'),
      m4: mv('ecart', -2000, 'a1', now - 1 * D, 'Monnaie perdue'), m5: mv('apport', 70000, 'a4', now - 2 * D, 'Erreur', { cancelled: true, cancelledAt: now - 1 * D, cancelledBy: 'Mamadou Sarr (PDG)', cancelReason: 'Saisi deux fois' }),
      r_expenses_e1: mv('range', 0, 'a1', now - 1 * H, '', { ref: 'expenses_e1', was: '' }) };
    /* Paiements des clients qui attendent, et un versement Wave en partie avec ses frais (v44) */
    if (window.FAUX_VERSE) {
      var pay = function (cl, nom, amount, method, at) { return { clientId: cl, clientName: nom, tripId: '', amount: amount, method: method, note: '', date: at, createdAt: at, byName: 'Mamadou Sarr', updatedAt: now }; };
      F[C + 'payments'].q1 = pay('k1', 'Ciments du Sahel', 150000, 'Espèces', now - 3 * D); F[C + 'payments'].q2 = pay('k2', 'SENICO', 250000, 'Chèque', now - 1 * D); F[C + 'payments'].q3 = pay('k3', 'Lagos Cement Ltd', 70000, 'Orange Money', now - 1 * D - H);
      F[C + 'payments'].q4 = pay('k1', 'Ciments du Sahel', 90000, 'Wave', now - 2 * H);
      F[C + 'cashMoves'].w1 = mv('transfert', 60000, 'cli:Wave', now - 1 * D, 'Bordereau 77', { to: 'a3', parts: [{ p: 'p1', a: 60000 }], fee: 600, feeExp: 'xf1', hasPhoto: true });
      F[C + 'expenses'].xf1 = { category: 'Autre', amount: 600, note: 'Frais de versement : Wave → CBAO', date: now - 1 * D, tripId: '', truckId: '', account: 'a3', byUid: 'u1', byName: 'Mamadou Sarr', byRole: 'patron', verified: true, createdAt: now - 1 * D, updatedAt: now };
      F[C + 'receipts'] = F[C + 'receipts'] || {}; F[C + 'receipts'].w1 = { img: window.FAUX_IMG || '', byUid: 'u1', createdAt: now };
    }
  }
  /* Frais du chauffeur (v33) : repas et primes de deux chauffeurs, et un frais sans chauffeur */
  if (window.FAUX_FRAIS) {
    F[C + 'expenses'].f1 = { category: 'Repas / hébergement', amount: 20000, date: now - 2 * D, truckId: 't1', truckPlate: 'DK-1234-AB', tripId: 'v1', driverId: 'd1', byRole: 'patron', byName: 'Mamadou Sarr', verified: true, createdAt: now - 2 * D, updatedAt: now };
    F[C + 'expenses'].f2 = { category: 'Prime chauffeur', amount: 10000, date: now - 3 * D, driverId: 'd1', byRole: 'patron', byName: 'Mamadou Sarr', verified: true, createdAt: now - 3 * D, updatedAt: now };
    F[C + 'expenses'].f3 = { category: 'Repas / hébergement', amount: 5000, date: now - 4 * D, driverId: 'd2', byRole: 'patron', byName: 'Mamadou Sarr', verified: true, hasPhoto: true, createdAt: now - 4 * D, updatedAt: now };
    F[C + 'expenses'].f4 = { category: 'Prime chauffeur', amount: 7500, date: now - 5 * D, byRole: 'patron', byName: 'Mamadou Sarr', verified: true, createdAt: now - 5 * D, updatedAt: now };
  }
  /* Partie 5 : équipe, accès des chauffeurs, codes en attente, code oublié, historique */
  var M = F[C + 'members'];
  M.u1.contact = 'sarr@exemple.com'; M.u1.joinedAt = now - 300 * D;
  M.u2.contact = 'awa@exemple.com'; M.u2.joinedAt = now - 120 * D;
  M.u3.contact = '771234567'; M.u3.joinedAt = now - 90 * D; M.u3.driverId = 'd1';
  M.u4 = { name: 'Cheikh Ba', role: 'chauffeur', driverId: 'd3', contact: '765554433', joinedAt: now - 200 * D, revoked: true, revokedAt: now - 20 * D, revokedBy: 'Mamadou Sarr' };
  M.u5 = { name: 'Fatou Sow', role: 'lecteur', contact: 'fatou@exemple.com', joinedAt: now - 30 * D, revoked: false, perms: {} };
  F[C + 'drivers'].d2.accessState = 'code'; F[C + 'drivers'].d2.accessCode = 'K7PM3XQA';
  F[C + 'drivers'].d3 = { name: 'Cheikh Ba', phone: '765554433', licenseNo: 'B-778812', licenseEnd: now - 3 * D, accessState: 'retire' };
  F[C + 'drivers'].d4 = { name: 'Abdou Ndiaye', phone: '702223344', licenseEnd: 0 };
  F['invites'] = {
    K7PM3XQA: { companyId: cid, companyName: 'Transports Sarr & Frères', role: 'chauffeur', driverId: 'd2', driverName: 'Modou Ndiaye', driverPhone: '781112233', used: false, createdBy: 'u1', createdAt: now - 2 * D, expiresAt: now + 5 * D, perms: {} },
    GEST2345: { companyId: cid, companyName: 'Transports Sarr & Frères', role: 'gestionnaire', driverId: '', driverName: '', driverPhone: '', used: false, createdBy: 'u1', createdAt: now - 1 * D, expiresAt: now + 6 * D, perms: { voyages: true, clients: true } },
    VXUX9999: { companyId: cid, companyName: 'Transports Sarr & Frères', role: 'lecteur', driverId: '', used: true, createdBy: 'u1', createdAt: now - 40 * D, expiresAt: now - 33 * D, perms: {} } };
  F['logins'] = {};
  F['resets'] = { '221771234567': { phone: '221771234567', status: 'demande', createdAt: now - 2 * H } };
  F[C + 'audit'] = {
    a1: { at: now - 1 * H, byUid: 'u1', byName: 'Mamadou Sarr', role: 'patron', action: 'Paiement reçu', detail: '200 000 FCFA · Wave · Dakar – Tambacounda' },
    a2: { at: now - 3 * H, byUid: 'u2', byName: 'Awa Diop', role: 'gestionnaire', action: 'Voyage créé', detail: 'Dakar – Tambacounda' },
    a3: { at: now - 1 * D - 2 * H, byUid: 'u1', byName: 'Mamadou Sarr', role: 'patron', action: 'Dépense supprimée', detail: 'Péage · 3 000 FCFA · motif : Doublon (saisi deux fois)' },
    a4: { at: now - 1 * D - 5 * H, byUid: 'u1', byName: 'Mamadou Sarr', role: 'patron', action: 'Accès retiré', detail: 'Cheikh Ba (Chauffeur)' },
    a5: { at: now - 12 * D, byUid: 'u2', byName: 'Awa Diop', role: 'gestionnaire', action: 'Véhicule modifié', detail: 'DK-5678-CD' },
    a6: { at: now - 45 * D, byUid: 'u1', byName: 'Mamadou Sarr', role: 'patron', action: 'Facture validée', detail: 'FAC-2026-0007 · Kaolack – Tambacounda' } };
  /* L'abonnement : FAUX_FIN = l'essai finit dans N jours (négatif : fini) ; FAUX_ABO = les règles de l'abonnement sont publiées ; FAUX_EDITEUR = c'est l'éditeur */
  var c1 = F['companies'].c1; c1.ownerUid = 'u1'; c1.phone = c1.phone || '+221771112233';
  if (window.FAUX_FIN != null) { c1.createdAt = now - 90 * D; c1.trialEnds = now + window.FAUX_FIN * D + H; }
  if (window.FAUX_ABO) {
    F['aboReglages'] = { public: window.FAUX_ABO === 2 ? {} : { pay: [{ name: 'Wave', num: '77 000 00 00' }, { name: 'Orange Money', num: '78 000 00 00' }], nom: 'Saloum Univers Services Groupe' }, compteur: {} };
    F['aboReglages'].compteur['n' + new Date(now).getFullYear()] = 6;
    if (window.FAUX_WAVE_FRAIS != null) F['aboReglages'].public.wave = { on: true, fee: window.FAUX_WAVE_FRAIS };
    F['abos'] = {}; F['aboPhotos'] = {};
    var ab = function (id, o) { F['abos'][id] = Object.assign({ kind: 'paie', companyId: cid, companyName: c1.name, ownerUid: 'u1', byUid: 'u1', byName: 'Mamadou Sarr', phone: c1.phone, plan: 'depart', months: 1, vehicles: 3, amount: 15000, mode: 'Wave', ref: 'T_ESSAI123', hasPhoto: false,
      buyer: { name: c1.name, address: 'Zone industrielle, Dakar', phone: c1.phone, ninea: '001234567', rccm: '', country: 'Sénégal' }, status: 'attente', createdAt: now - 2 * H, updatedAt: now - 2 * H }, o); };
    if (window.FAUX_ABO === 3) ab('ab1', {});
    if (window.FAUX_ABO === 4) ab('ab1', { status: 'refus', reason: "Ce numéro de reçu n'est pas sur notre compte Wave.", okAt: now - H });
    if (window.FAUX_ABO === 5) { ab('ab1', { status: 'ok', no: 'ABO-2026-0006', from: now - 3 * D, until: now + 27 * D, okAt: now - 3 * D, createdAt: now - 3 * D, prev: { plan: 'essai', paidUntil: 0, trialEnds: 0 } }); c1.plan = 'depart'; c1.paidUntil = now + 27 * D; }
  }
  if (window.FAUX_EDITEUR) {
    var co = F['companies'], K = function (id, o) { co[id] = Object.assign({ country: 'Sénégal', plan: 'essai', ownerUid: 'p' + id, phone: '+221770000000', email: 'contact@exemple.com', createdAt: now - 40 * D }, o); };
    c1.plan = 'offert'; c1.paidUntil = 0;
    K('c2', { name: 'Teranga Transport', createdAt: now - 5 * D }); K('c3', { name: 'Baol Bus', plan: 'route', paidUntil: now + 4 * D }); K('c4', { name: 'Niokolo Logistique', plan: 'convoi', paidUntil: now + 200 * D });
    K('c5', { name: 'Walo Express', plan: 'depart', paidUntil: now - 3 * D }); K('c6', { name: 'Ndar Fret', createdAt: now - 80 * D });
    ab('w1', { companyId: 'c2', companyName: 'Teranga Transport', ownerUid: 'pc2', byUid: 'pc2', byName: 'Awa', vehicles: 4, hasPhoto: true });
    ab('w2', { companyId: 'c6', companyName: 'Ndar Fret', ownerUid: 'pc6', byUid: 'pc6', plan: 'convoi', months: 12, vehicles: 22, amount: 15000, ref: 'X1', createdAt: now - 5 * H });
    ab('o1', { companyId: 'c3', companyName: 'Baol Bus', ownerUid: 'pc3', plan: 'route', amount: 35000, status: 'ok', no: 'ABO-2026-0005', from: now - 26 * D, until: now + 4 * D, okAt: now - 2 * D, createdAt: now - 2 * D, mode: 'Orange Money', prev: { plan: 'essai', paidUntil: 0, trialEnds: 0 } });
    F['aboPhotos'].w1 = { img: 'AAAA', ownerUid: 'pc2' };
    /* Utilisation et compte de démo (v65) : c6 n'a encore rien envoyé, c5 n'ouvre plus, c2 a trop de véhicules pour rien, c3 aussi */
    var us = function (id, j, v, d, n, l) { F['usages'][id] = { lastAt: now - j * D, vehicles: v, drivers: d, trips30: n, lastTripAt: l < 0 ? 0 : now - l * D, updatedAt: now - j * D }; };
    F['usages'] = {}; us('c2', 0, 4, 3, 12, 1); us('c3', 1, 19, 16, 88, 1); us('c4', 5, 31, 28, 140, 5); us('c5', 23, 2, 2, 0, 40);
    if (window.FAUX_DEMO) F['aboReglages'].demo = { ids: ['c1'] };
  }
  window.FAUX = F;
})();
