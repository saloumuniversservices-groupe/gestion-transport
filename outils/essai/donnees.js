/* Fausse entreprise de transport pour les essais */
(function () {
  var now = Date.now(), D = 86400000, H = 3600000, cid = 'c1';
  var C = 'companies/' + cid + '/';
  var F = {};
  F['users'] = { u1: { companyId: cid, role: window.FAUX_ROLE || 'patron', name: 'Mamadou Sarr', driverId: '' } };
  F['companies'] = { c1: { name: 'Transports Sarr & Frères', country: 'Sénégal', plan: 'essai', createdAt: now - 20 * D, fuelPrice: 755, logo: '' } };
  F['config'] = { app: { whatsapp: '221777281699', email: 'sunsgroupesarl@gmail.com' } };
  F[C + 'members'] = { u1: { name: 'Mamadou Sarr', role: window.FAUX_ROLE || 'patron', perms: window.FAUX_PERMS || {}, revoked: false }, u2: { name: 'Awa Diop', role: 'gestionnaire', perms: { voyages: true, depenses: true }, revoked: false }, u3: { name: 'Ibou Fall', role: 'chauffeur', revoked: false } };
  F[C + 'trucks'] = { t1: { plate: 'DK-1234-AB', type: 'porteur', km: 120000, oilEvery: 10000, tankL: 400, insuranceEnd: now + 5 * D, inspectionEnd: now + 60 * D, status: 'en_route' }, t2: { plate: 'DK-5678-CD', type: 'conteneur', km: 80000, oilEvery: 10000, tankL: 350, insuranceEnd: now + 200 * D, status: 'disponible' } };
  F[C + 'drivers'] = { d1: { name: 'Ibou Fall', phone: '771234567', licenseEnd: now + 10 * D, accessState: 'actif' }, d2: { name: 'Modou Ndiaye', phone: '781112233', licenseEnd: now + 400 * D } };
  F[C + 'stations'] = { s1: { name: 'Total Kaolack' } };
  F[C + 'clients'] = { k1: { name: 'Ciments du Sahel', phone: '338001122' }, k2: { name: 'SENICO' } };
  F[C + 'trips'] = {
    v1: { from: 'Dakar', to: 'Tambacounda', status: 'en_cours', departAt: now - 5 * H, price: 450000, truckId: 't1', truckPlate: 'DK-1234-AB', driverId: 'd1', driverName: 'Ibou Fall', clientId: 'k1', client: 'Ciments du Sahel', driverStartedAt: now - 4 * H, lastAt: now - 50 * 60000, tracking: true, updatedAt: now },
    v2: { from: 'Dakar', to: 'Kaolack', status: 'termine', departAt: now - 3 * D, price: 250000, truckId: 't2', truckPlate: 'DK-5678-CD', driverId: 'd2', driverName: 'Modou Ndiaye', clientId: 'k2', client: 'SENICO', updatedAt: now },
    v3: { from: 'Thiès', to: 'Saint-Louis', status: 'termine', departAt: now - 35 * D, price: 300000, truckId: 't2', truckPlate: 'DK-5678-CD', driverName: 'Modou Ndiaye', clientId: 'k1', updatedAt: now },
    v4: { from: 'Dakar', to: 'Ziguinchor', status: 'en_cours', departAt: now - 1 * D, price: 600000, truckId: 't2', truckPlate: 'DK-5678-CD', driverId: 'd2', driverName: 'Modou Ndiaye', client: 'Client de passage', updatedAt: now }
  };
  F[C + 'expenses'] = {
    e1: { category: 'Carburant', amount: 150000, date: now - 4 * H, truckId: 't1', tripId: 'v1', liters: 198.7, odometer: 121200, byRole: 'chauffeur', byName: 'Ibou Fall', byUid: 'u3', verified: false, createdAt: now - 4 * H, updatedAt: now },
    e2: { category: 'Péage', amount: 3000, date: now - 3 * H, truckId: 't1', tripId: 'v1', byRole: 'chauffeur', byName: 'Ibou Fall', verified: false, createdAt: now - 3 * H, updatedAt: now },
    e3: { category: 'Carburant', amount: 120000, date: now - 20 * D, truckId: 't1', liters: 160, odometer: 120500, byRole: 'gestionnaire', verified: true, createdAt: now - 20 * D, updatedAt: now },
    e4: { category: 'Vidange', amount: 35000, date: now - 40 * D, truckId: 't1', odometer: 111500, byRole: 'patron', createdAt: now - 40 * D, updatedAt: now },
    e5: { category: 'Réparation', amount: 80000, date: now - 36 * D, truckId: 't2', byRole: 'patron', createdAt: now - 36 * D, updatedAt: now }
  };
  F[C + 'payments'] = { p1: { clientId: 'k2', tripId: 'v2', amount: 100000, date: now - 2 * D, updatedAt: now } };
  F[C + 'bons'] = { b1: { status: 'demande', byName: 'Ibou Fall', stationName: 'Total Kaolack', truckPlate: 'DK-1234-AB', createdAt: now - 30 * 60000, updatedAt: now } };
  F[C + 'staff'] = {}; F[C + 'payroll'] = { y1: { kind: 'salaire', amount: 90000, date: now - 2 * D } }; F[C + 'deposits'] = {};
  F['invites'] = {}; F['logins'] = {}; F['resets'] = {};
  window.FAUX = F;
})();
