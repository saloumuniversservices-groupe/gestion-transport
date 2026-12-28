/* Gestion Transport Pro — Flotte : véhicules, chauffeurs et codes d'accès.
   Repris de MainActivity.java (renderTrucks, renderTruck, editTruck, renderDrivers, renderDriverView, editDriver, accessState, createInvite,
   showCodeDialog, revokeDriver, cancelCode, openResets, resetDriverAccess), avec les mêmes mots et les mêmes cases.
   Un chauffeur n'a qu'un code d'accès à la fois ; le code s'utilise dans l'application Android, ou dans le logiciel sur iPhone (v62). */
(function () {
  'use strict';
  var G = window.GTP, S = G.S, U = window.GTP_U, IC = window.GTP_IC, I = window.GTP_I18N, C = G.calc, ui = G.ui, PAYS = window.GTP_PAYS;
  var esc = U.esc, str = U.str, num = U.num, find = U.find, dash = U.dash;
  var BLUE = '#1E3A8A', BLUE_BG = '#EFF6FF', GREEN = '#047857', GREEN_BG = '#ECFDF5', RED = '#B91C1C', RED_BG = '#FEE2E2', ORANGE = '#92400E', ORANGE_BG = '#FEF3C7',
    GREY = '#4B5563', INK = '#111827', DGREEN = '#065F46', DRED = '#991B1B', LINE = '#E5E7EB';
  var DAY = 86400000, WEEK = 7 * DAY, CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  function cur() { return G.cur(); }
  function cash(v) { return U.money(v) + ' ' + cur(); }
  function copyOf(m) { var o = {}, k; for (k in m) if (Object.prototype.hasOwnProperty.call(m, k) && k !== 'id') o[k] = m[k]; return o; }
  function byName(key) { return function (x, y) { return str(x[key]).localeCompare(str(y[key]), undefined, { sensitivity: 'base' }); }; }
  function needOnline(what) {
    if (navigator.onLine !== false) return true;
    ui.alert('Pas de réseau', what + " a besoin d'Internet. Réessayez quand le réseau revient.");
    return false;
  }
  function dateIn(ms) { return ms > 0 ? G.dayValue(ms) : ''; }
  function dateOut(v, old) { return str(v) === '' ? 0 : G.dayPicked(v, old > 0 ? old : U.startOfDay(Date.now())); }
  /* Mise de côté : rien n'est effacé, la fiche peut être rétablie (softDelete) */
  function softDelete(coll, id) { G.update(coll, id, { deleted: true, deletedAt: Date.now(), deletedBy: S.userName }, 'Suppression refusée'); }
  G.softDelete = softDelete;
  /* Pastille d'un papier : assurance, visite technique, permis (docPill) */
  function docPill(name, end) {
    if (end <= 0) return ui.pill(name + ' ?', LINE, GREY);
    var d = U.daysUntil(end);
    if (d < 0) return ui.pill(name === 'Permis' ? 'Permis expiré' : name + ' expirée', RED_BG, DRED);   /* l'application écrit « Permis expirée » : à corriger là-bas aussi */
    if (d <= 7) return ui.pill(name + ' ' + U.date(end), RED_BG, DRED);
    if (d <= 30) return ui.pill(name + ' ' + U.date(end), ORANGE_BG, ORANGE);
    return ui.pill(name + ' OK', GREEN_BG, DGREEN);
  }

  /* ---------- Véhicules ---------- */
  var truckFilter = 0, driverFilter = 0;
  G.views.trucks = function (ctx) {
    var n = S.trucks.length;
    ctx.head({ title: 'Véhicules', sub: n + ' véhicule' + (n > 1 ? 's' : ''), action: G.has('flotte') ? { label: '+ Véhicule', act: 'truckNew' } : null });
    ctx.on('truckNew', function () { editTruck(null); });
    ctx.on('truckFilter', function (a) { truckFilter = +a.getAttribute('data-arg'); G.refresh(); });
    var h = G.fleetTabs(0);
    if (!n) return h + '<div class="card"><p class="muted">Ajoutez votre premier véhicule avec « + Véhicule ».</p></div>';
    var nd = 0, nr = 0, ng = 0;
    S.trucks.forEach(function (t) { var st = str(t.status); if (st === 'en_route') nr++; else if (st === 'garage') ng++; else nd++; });
    var filtre = ui.filters([['État', ui.chips(['Tous ' + n, 'Disponibles ' + nd, 'En route ' + nr, 'Au garage ' + ng], truckFilter, 'truckFilter')]]);
    var rows = [];
    S.trucks.slice().sort(byName('plate')).forEach(function (t) {
      var st = str(t.status), f = st === 'en_route' ? 'r' : st === 'garage' ? 'g' : 'd';
      if ((truckFilter === 1 && f !== 'd') || (truckFilter === 2 && f !== 'r') || (truckFilter === 3 && f !== 'g')) return;
      var sc = f === 'r' ? BLUE : f === 'g' ? ORANGE : GREEN, problem = C.truckProblem(t), d = find(S.drivers, str(t.driverId));
      var sub = C.vtypeLabel(t) + (str(t.type) === '' ? '' : ' · ' + str(t.type)) + (d ? ' · ' + str(d.name) : '');
      /* le kilométrage, la prochaine vidange et les papiers sur la ligne (v19) */
      var km = C.truckKm(t), lastO = C.lastOilKm(str(t.id)), ev = C.oilEvery(t), ie = num(t.insuranceEnd), ve = num(t.inspectionEnd), more = [];
      if (km > 0) more.push(U.money(km) + ' km');
      if (ev > 0 && lastO > 0 && km > 0) more.push(lastO + ev - km > 0 ? 'vidange dans ' + U.money(lastO + ev - km) + ' km' : 'vidange dépassée');
      if (ie > 0) more.push('assurance : ' + U.date(ie));
      if (ve > 0) more.push('visite : ' + U.date(ve));
      rows.push('<button type="button" class="item" data-go="truck/' + esc(str(t.id)) + '" data-k="' + esc(U.norm(str(t.plate) + ' ' + str(t.type) + ' ' + C.vtypeLabel(t) + (d ? ' ' + str(d.name) : ''))) + '">' +
        ui.badge(C.vtypeIcon(C.vtypeOf(t)), sc, ui.tint(sc, 0.85), 36) + '<span class="grow"><b>' + esc(str(t.plate)) + '</b>' +
        '<span>' + esc(sub) + '</span>' + (more.length ? '<span>' + esc(more.join(' · ')) + '</span>' : '') + (problem ? '<span class="neg fort">● ' + esc(problem) + '</span>' : '') + '</span>' +
        (f === 'r' ? ui.pill('En route', BLUE_BG, BLUE) : f === 'g' ? ui.pill('Au garage', ORANGE_BG, ORANGE) : ui.pill('Disponible', GREEN_BG, DGREEN)) + IC('chevron', 18, 'chev') + '</button>');
    });
    return h + ui.search('Chercher une plaque, un type ou un chauffeur', rows.length) + filtre +
      (rows.length ? ui.box(rows, ui.th('Véhicule', 'Type, chauffeur, kilométrage et papiers', { badge: 36, pill: 'État' })) : '<div class="card"><p class="muted">Aucun véhicule dans cet état.</p></div>');
  };

  /* Fiche d'un véhicule : état, entretien, bilan du mois, historique (renderTruck) */
  G.views.truck = function (ctx) {
    var t = find(S.trucks, ctx.arg);
    if (!t) { ctx.head({ title: 'Véhicule', back: true }); return '<div class="card"><p class="muted">Ce véhicule est introuvable.</p></div>'; }
    var id = str(t.id), st = str(t.status), month = U.periodStart(2), curT = null;
    ctx.head({ title: str(t.plate), sub: C.vtypeLabel(t) + (str(t.type) === '' ? '' : ' · ' + str(t.type)), back: true });
    ctx.on('edit', function () { editTruck(t); });
    ctx.on('oil', function () { G.editExpense(null, null, 'Vidange', id); });
    ctx.on('repair', function () { ui.choose('Entretien', [{ label: 'Pneus', value: 'Pneus' }, { label: 'Réparation', value: 'Réparation' }], function (v) { G.editExpense(null, null, v, id); }); });
    S.trips.forEach(function (x) { if (str(x.truckId) === id && str(x.status) === 'en_cours') curT = x; });
    /* Le même bandeau que la fiche d'un chauffeur (v41) : l'état et les papiers, puis recettes, dépenses et bénéfice du mois, qui se touchent */
    var n = 0, rec = 0, mt = [];
    C.sortedTrips().forEach(function (x) { if (str(x.truckId) === id && num(x.departAt) >= month) { n++; rec += num(x.price); mt.push(x); } });
    var p = C.truckProfit(id, month);
    ctx.on('stat', function (a) {
      var k = a.getAttribute('data-arg'), L = [];
      if (k === 'rec') { mt.forEach(function (x) { L.push([U.date(num(x.departAt)) + ' · ' + C.route(x), cash(num(x.price)), GREEN, 'trip/' + str(x.id)]); }); ui.detail('Recettes', cash(rec), GREEN, L, 'Le prix de chaque voyage de ce véhicule, ce mois.'); }
      else if (k === 'dep') {
        S.expenses.slice().sort(function (x, y) { return num(y.date) - num(x.date); }).forEach(function (e) {
          if (num(e.date) < month || str(e.truckId) !== id) return;
          L.push([U.date(num(e.date)) + (str(e.byName) !== '' ? ' · ' + str(e.byName) : ''), cash(num(e.amount)), RED, 'expense/' + str(e.id), str(e.category) !== '' ? str(e.category) : 'Autre', num(e.amount)]);
        });
        ui.detail('Dépenses', cash(rec - p), RED, L, 'Les dépenses de ce véhicule, ce mois.', { gtr: 1 });
      } else ui.detail('Bénéfice', cash(p), p >= 0 ? GREEN : RED, [['Recettes', cash(rec), GREEN], ['Dépenses', '− ' + cash(rec - p), RED]], 'Les recettes, moins les dépenses du mois.');
    });
    var h = ui.band(G.has('compta') ? [['Recettes · ' + cur(), U.money(rec), '#86EFAC', 'rec'], ['Dépenses · ' + cur(), U.money(rec - p), '#FCA5A5', 'dep'], ['Bénéfice · ' + cur(), U.money(p), p >= 0 ? '' : '#FCA5A5', 'ben']] : [], '<div class="pills">' +
      (st === 'en_route' ? ui.pill('En route', BLUE_BG, BLUE) : st === 'garage' ? ui.pill('Au garage', ORANGE_BG, ORANGE) : ui.pill('Disponible', GREEN_BG, DGREEN)) +
      docPill('Assurance', num(t.insuranceEnd)) + docPill('Visite', num(t.inspectionEnd)) + '</div><div class="small pale">' + esc('Ce mois · ' + n + ' voyage' + (n > 1 ? 's' : '')) + '</div>') +
      (curT ? ui.notice('route', 'En route : ' + C.route(curT), 'Voir', 'data-go="trip/' + esc(str(curT.id)) + '"', 'bleu') : '');

    var dr = find(S.drivers, str(t.driverId)), km = C.truckKm(t), last = C.lastOilKm(id), ev = C.oilEvery(t), od = C.lastOilDate(id);
    h += ui.fiche({ icon: C.vtypeIcon(C.vtypeOf(t)), color: BLUE, title: 'Fiche du véhicule', sub: str(t.plate) + ' · ' + I.t(C.vtypeLabel(t)), act: G.has('flotte') && !G.is.viewer() ? 'edit' : '', label: 'Modifier le véhicule',
      rows: ui.kv('Immatriculation', str(t.plate)) + ui.kv('Type de véhicule', C.vtypeLabel(t)) + ui.kv('Marque / modèle', dash(str(t.type))) + ui.kv('Chauffeur habituel', dr ? str(dr.name) : 'aucun') + ui.kv('Compteur', km > 0 ? U.money(km) + ' km' : '—') +
        ui.kv('Vidange tous les', ev > 0 ? U.money(ev) + ' km' : '—') + ui.kv('Réservoir', num(t.tankL) > 0 ? U.money(num(t.tankL)) + ' L' : '—') +
        ui.kv("Fin de l'assurance", num(t.insuranceEnd) > 0 ? U.date(num(t.insuranceEnd)) : '—') + ui.kv('Fin de la visite technique', num(t.inspectionEnd) > 0 ? U.date(num(t.inspectionEnd)) : '—') });
    var c = ui.kv('Chauffeur habituel', dr ? str(dr.name) : 'aucun', dr ? { go: 'driverView/' + str(dr.id), color: BLUE } : null);
    if (km > 0) c += ui.kv('Compteur', U.money(km) + ' km');
    if (ev <= 0) {
      c += ui.kv('Vidange', 'à régler par le gestionnaire', { color: GREY });
      if (last > 0) c += ui.kv('Dernière vidange', U.money(last) + ' km' + (od > 0 ? ' le ' + U.date(od) : ''));
    } else if (last > 0) {
      var left = last + ev - km;
      c += ui.kv('Dernière vidange', U.money(last) + ' km' + (od > 0 ? ' le ' + U.date(od) : ''));
      c += ui.kv('Prochaine vidange', 'à ' + U.money(last + ev) + ' km · ' + (left <= 0 ? 'dépassée de ' + U.money(-left) + ' km' : 'dans ' + U.money(left) + ' km'),
        { color: left <= 0 ? RED : left <= 1000 ? ORANGE : GREEN, bold: true });
    } else c += ui.kv('Vidange', 'aucune enregistrée', { color: GREY });
    if (G.has('depenses') && !G.is.viewer()) c += '<div class="row2 sous"><button type="button" class="btn" data-act="oil">+ Vidange</button><button type="button" class="btn ghost" data-act="repair">+ Pneus / réparation</button></div>';
    var cons = C.consumption(id);
    if (cons > 0) c += ui.kv('Consommation', C.f1(cons) + ' L / 100 km');
    h += ui.section('État', C.vtypeIcon(C.vtypeOf(t)), BLUE, c);

    var ev2 = [];
    S.trips.forEach(function (x) { if (str(x.truckId) === id) ev2.push([num(x.departAt), x, 'trip']); });
    S.expenses.forEach(function (e) { if (str(e.truckId) === id && C.ENTRETIEN.indexOf(str(e.category)) >= 0) ev2.push([num(e.date), e, 'exp']); });
    ev2.sort(function (x, y) { return y[0] - x[0]; });
    var hi = ev2.slice(0, 10).map(function (x) {
      var o = x[1];
      return x[2] === 'trip' ? ui.kv(U.date(x[0]) + ' · ' + C.route(o), str(o.status) === 'en_cours' ? 'En cours' : 'Terminé', { go: 'trip/' + str(o.id) })
        : ui.kv(U.date(x[0]) + ' · ' + str(o.category), cash(num(o.amount)), { go: 'expense/' + str(o.id) });
    }).join('');
    return h + ui.section('Derniers voyages et entretiens', 'history', GREY, hi || '<p class="small muted">Aucun voyage ni entretien pour l\'instant.</p>');
  };

  function editTruck(t) {
    var isNew = !t, types = C.allowedVTypes().map(function (v) { return [v[0], v[1]]; }), vt0 = t ? C.vtypeOf(t) : types[0][0];
    if (!types.some(function (v) { return v[0] === vt0; })) types.push([vt0, C.vtypeName(vt0)]);
    var onRoad = !!t && str(t.status) === 'en_route';
    var h = ui.field('Immatriculation', 'plate', t ? str(t.plate) : '', C.ex(C.X.PLATE), { cap: 'characters' }) + ui.select('Type de véhicule', 'vtype', types, vt0) +
      ui.field('Marque / modèle (facultatif)', 'type', t ? str(t.type) : '', C.passengersOnly() ? 'Ex. Iveco Crossway, Toyota Coaster' : 'Ex. Mercedes Actros', { cap: 'sentences' }) +
      ui.moneyField('Compteur actuel (km)', 'km', t ? C.truckKm(t) : 0, 'Ex. 125 000') +
      ui.moneyField('Vidange tous les (km) · fixé par le gestionnaire', 'oil', t ? C.oilEvery(t) : 0, 'Ex. 10 000') +
      ui.moneyField('Capacité du réservoir (litres)', 'tank', t ? num(t.tankL) : 0, 'Ex. 400') +
      ui.field("Fin de l'assurance", 'ins', t ? dateIn(num(t.insuranceEnd)) : '', '', { type: 'date', vide: 1 }) +
      ui.field('Fin de la visite technique', 'insp', t ? dateIn(num(t.inspectionEnd)) : '', '', { type: 'date', vide: 1 }) +
      ui.select('Chauffeur habituel', 'driver', [['', 'Aucun']].concat(S.drivers.slice().sort(byName('name')).map(function (d) { return [str(d.id), str(d.name)]; })), t ? str(t.driverId) : '') +
      (onRoad ? '' : '<label class="check"><input type="checkbox" name="garage"' + (t && str(t.status) === 'garage' ? ' checked' : '') + '><span>Au garage (indisponible)</span></label>') +
      (isNew ? '' : '<button type="button" class="btn rougep full sous" data-extra>Supprimer</button>');
    var sh = ui.form(isNew ? 'Nouveau véhicule' : 'Modifier le véhicule', h, 'Enregistrer', function (sh) {
      var p = sh.val('plate').toUpperCase();
      if (p === '') { ui.toast("Indiquez l'immatriculation."); return false; }
      var pk = C.plateKey(p), dup = null;
      S.trucks.forEach(function (o) { if (!(t && str(o.id) === str(t.id)) && C.plateKey(str(o.plate)) === pk) dup = o; });
      if (dup) { ui.alert('Ce véhicule existe déjà', 'La plaque ' + str(dup.plate) + ' est déjà enregistrée.'); return false; }
      var m = t ? copyOf(t) : {}, vt = sh.val('vtype'), d = find(S.drivers, sh.val('driver'));
      m.plate = p; m.type = sh.val('type'); m.vtype = vt; m.vtypeName = '';
      m.km = U.parseMoney(sh.val('km')); m.oilEvery = Math.max(0, U.parseMoney(sh.val('oil'))); m.tankL = Math.max(0, U.parseMoney(sh.val('tank')));
      m.insuranceEnd = dateOut(sh.val('ins'), t ? num(t.insuranceEnd) : 0); m.inspectionEnd = dateOut(sh.val('insp'), t ? num(t.inspectionEnd) : 0);
      m.driverId = d ? str(d.id) : '';
      if (str(m.status) !== 'en_route') m.status = sh.form.elements.garage && sh.form.elements.garage.checked ? 'garage' : 'disponible';
      if (isNew) { m.createdAt = Date.now(); if (!G.save('trucks', null, m)) return; }
      else { var up = G.changes(t, m); if (up) G.update('trucks', str(t.id), up, 'Enregistrement refusé'); }
      G.audit(isNew ? 'Véhicule ajouté' : 'Véhicule modifié', p);
      ui.toast('Enregistré');
    });
    if (!sh) return;
    var x = sh.body.querySelector('[data-extra]');
    if (x) x.onclick = function () {
      sh.after = function () {
        ui.confirm('Supprimer ' + str(t.plate) + ' ?', "Les voyages et dépenses déjà enregistrés restent dans l'historique.", 'OK', function () {
          softDelete('trucks', str(t.id)); G.audit('Véhicule supprimé', str(t.plate)); G.back();
        }, true);
      };
      sh.close();
    };
  }
  G.editTruck = editTruck;

  /* ---------- Accès des chauffeurs : un seul code à la fois ---------- */
  function fmtCode(c) { c = str(c); return c.length === 8 ? c.substring(0, 4) + '-' + c.substring(4) : c; }
  G.fmtCode = fmtCode;
  /* Trouve un code d'accès (XXXX-XXXX ou 8 caractères) dans un texte collé, par exemple tout le message WhatsApp (extractInviteCode) */
  G.extractInviteCode = function (txt) {
    if (txt == null) return null;
    var u = String(txt).toUpperCase().replace(/[*_]/g, ' '), m = /(^|[^A-Z0-9])([A-Z0-9]{4})-([A-Z0-9]{4})(?![A-Z0-9])/.exec(u);
    if (m) return m[2] + m[3];
    var c = u.replace(/[^A-Z0-9]/g, '');
    return c.length === 8 ? c : null;
  };
  function inviteFor(driverId) {
    var best = null;
    S.invites.forEach(function (i) { if (str(i.driverId) === driverId && (!best || num(i.createdAt) > num(best.createdAt))) best = i; });
    return best;
  }
  function memberOfDriver(driverId) {
    var best = null;
    if (driverId === '') return null;
    S.members.forEach(function (m) {
      if (str(m.driverId) !== driverId) return;
      var act = m.revoked !== true, bAct = !!best && best.revoked !== true;
      if (!best || (act && !bAct) || (act === bAct && num(m.joinedAt) > num(best.joinedAt))) best = m;
    });
    return best;
  }
  /* « actif », « code » (code envoyé, pas encore utilisé), « retire » ou « » (aucun accès) : accessState */
  function accessState(d) {
    var id = str(d.id), mem = memberOfDriver(id), inv = inviteFor(id);
    if (mem && mem.revoked !== true) return 'actif';
    if (inv && inv.used !== true && num(inv.expiresAt) > Date.now()) return 'code';
    if (mem) return 'retire';
    if (inv && inv.used === true) return 'actif';
    var st = str(d.accessState);
    return st === 'actif' || st === 'retire' ? st : '';
  }
  G.accessState = accessState;

  function newCode() {
    var out = '', a = new Uint8Array(8), i;
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(a); else for (i = 0; i < 8; i++) a[i] = Math.floor(Math.random() * 256);
    for (i = 0; i < 8; i++) out += CODE_CHARS.charAt(a[i] & 31);
    return out;
  }
  /* Crée un code d'accès (chauffeur, gestionnaire ou observateur) puis le montre : createInvite */
  function createInvite(role, driver, perms, validMs) {
    validMs = validMs || WEEK;
    if (G.is.locked()) { G.lockedAlert(); return; }
    if (!needOnline("Créer un code d'accès")) return;
    if (driver && validMs >= WEEK) {
      var st = accessState(driver);
      if (st === 'actif') { ui.alert('Accès déjà actif', str(driver.name) + " a déjà un accès qui fonctionne. Pour lui donner un nouveau code, retirez d'abord son accès."); return; }
      if (st === 'code') { var inv = inviteFor(str(driver.id)); if (inv) { showCodeDialog(str(inv.id), role, driver); return; } }
    }
    var code = newCode(), now = Date.now(), b = G.batch();
    b.set(G.db.collection('invites').doc(code), { companyId: S.companyId, companyName: S.companyName, role: role, driverId: driver ? str(driver.id) : '', driverName: driver ? str(driver.name) : '',
      driverPhone: driver ? str(driver.phone) : '', used: false, createdBy: S.uid, createdAt: now, expiresAt: now + validMs, perms: perms || {} });
    if (driver) b.update(G.col('drivers').doc(str(driver.id)), { accessState: 'code', accessCode: code, accessAt: now });
    b.commit().catch(function (err) { ui.alert('Code refusé', "Ce chauffeur a peut-être déjà un accès ou un code en attente.\n\n" + (err && err.message || '')); });
    G.audit("Code d'accès créé", G.roleLabel(role) + (driver ? ' · ' + str(driver.name) : '') + (perms ? ' · ' + G.permSummary(perms) : ''));
    showCodeDialog(code, role, driver, validMs);
  }
  G.createInvite = createInvite;
  function showCodeDialog(code, role, driver, validMs) {
    var valid = (validMs || WEEK) < WEEK ? '24 heures' : '7 jours', who = driver ? str(driver.name) : G.roleLabel(role);
    var msg = (driver ? 'Bonjour ' + str(driver.name) + ',' : 'Bonjour,') + '\n\n' +
      'Voici votre accès *' + G.roleLabel(role).toLowerCase() + '* ' + "à l'application *Gestion Transport Pro* de *" + S.companyName + '*.\n\n' +
      (driver ? '1. Installez-la sur votre téléphone, Android ou iPhone :\n' : "1. Installez l'application.\n") +
      "2. Appuyez sur « J'ai un code d'accès ».\n" +
      '3. Écrivez ce code : *' + fmtCode(code) + '*\n\n' +
      "Astuce : copiez tout ce message, puis touchez « Coller le code » dans l'application.\n\n" +
      (driver ? 'Ensuite, vous vous connecterez avec votre numéro de téléphone et le code secret que vous aurez choisi.\n\n'
        : 'Ensuite, vous vous connecterez avec votre e-mail et le mot de passe que vous aurez choisi.\n\n') +
      'Ce code est valable ' + valid + " et ne sert qu'une fois.";
    /* le message se traduit ligne par ligne ; le nom de l'application et celui de l'entreprise ne se traduisent jamais (v58) */
    function ligne() {
      if (I.lang === 'fr') return msg;
      return msg.split('\n').map(function (l) {
        if (l.indexOf('Voici votre accès') === 0) return I.tr("Voici votre accès *{role}* à l'application *Gestion Transport Pro* de *{entreprise}*.", I.lang)
          .split('{role}').join(I.tr(G.roleLabel(role).toLowerCase(), I.lang)).split('{entreprise}').join(S.companyName);
        return l ? I.tr(l, I.lang) : l;
      }).join('\n');
    }
    /* l'adresse de la page de téléchargement, juste sous « 1. Installez l'application » (v58), dans la langue du message */
    function lien(t) { var L = t.split('\n'), i; for (i = 0; i < L.length; i++) if (/^1\./.test(L[i])) { L.splice(i + 1, 0, '    ' + G.appPage()); break; } return L.join('\n'); }
    /* Un gestionnaire ou un observateur peut aussi entrer par le logiciel, sans installer l'application. */
    var web = driver ? '' : '\n\n' + I.tr('Sur ordinateur ou iPhone, ouvrez le logiciel et touchez « J\'ai un code d\'accès » :', I.lang) + ' ' + location.origin;
    var sh = ui.sheet("Code d'accès", '<p class="muted">' + esc('Code pour ' + who) + '</p><div class="gros-code" data-notr>' + esc(fmtCode(code)) + '</div>' +
      '<p class="small muted">' + esc('Valable ' + valid + ', une seule fois. Envoyez-le par WhatsApp.') + '</p>' +
      '<div class="row2"><button type="button" class="btn ghost" data-close>Fermer</button><button type="button" class="btn vert" data-wa>Envoyer par WhatsApp</button></div>');
    sh.body.querySelector('[data-wa]').onclick = function () {
      var text = (lien(ligne()) + web).replace(/\u00a0/g, ' '), ph = driver ? str(driver.phone) : '';
      sh.after = function () { if (ph === '') G.shareText(text); else G.waText(ph, text); };
      sh.close();
    };
  }
  G.showCodeDialog = showCodeDialog;
  function revokeDriver(d) {
    var mem = memberOfDriver(str(d.id));
    if (!mem) { ui.alert('Pas encore possible', "Ce chauffeur n'a pas encore ouvert la dernière version de l'application. Demandez-lui de l'ouvrir une fois, puis réessayez."); return; }
    ui.confirm("Retirer l'accès de " + str(d.name) + ' ?',
      'Il sera déconnecté tout de suite et ne pourra plus rien voir ni saisir. Ses saisies passées restent enregistrées. Vous pourrez ensuite lui donner un nouveau code.', 'OK', function () {
        if (G.is.locked()) { G.lockedAlert(); return; }
        var now = Date.now(), b = G.batch();
        b.update(G.col('members').doc(str(mem.id)), { revoked: true, revokedAt: now, revokedBy: S.userName });
        b.update(G.col('drivers').doc(str(d.id)), { accessState: 'retire', accessAt: now });
        b.commit().catch(G.refused('Refusé'));
        G.audit('Accès retiré', str(d.name) + ' (Chauffeur)');
        ui.toast('Accès retiré');
      }, true);
  }
  function cancelCode(inv) {
    ui.confirm('Annuler ce code ?', 'Il ne pourra plus être utilisé.', 'OK', function () {
      var b = G.batch(), did = str(inv.driverId);
      b.delete(G.db.collection('invites').doc(str(inv.id)));
      if (did !== '' && find(S.drivers, did)) b.update(G.col('drivers').doc(did), { accessState: '', accessCode: '', accessAt: Date.now() });
      b.commit().catch(G.refused('Refusé'));
      G.audit('Code annulé', fmtCode(str(inv.id)) + (str(inv.driverName) === '' ? '' : ' · ' + str(inv.driverName)));
    }, true);
  }
  G.cancelCode = cancelCode;
  /* Touche d'accès selon l'état du chauffeur (accessButton) */
  function accessButton(d) {
    if (!G.has('inviter') || G.is.viewer()) return '';
    switch (accessState(d)) {
      case 'actif': return '<button type="button" class="btn rougep" data-act="accRevoke">Retirer l\'accès</button>';
      case 'code': return '<button type="button" class="btn" data-act="accShow">Revoir le code</button>';
      case 'retire': return '<button type="button" class="btn" data-act="accNew">Nouveau code</button>';
      default: return '<button type="button" class="btn" data-act="accNew">Donner un code</button>';
    }
  }
  /* « + Chauffeur » d'Équipe et accès : choisir le chauffeur à inviter (inviteDriverFromMenu) */
  G.inviteDriverFromMenu = function () {
    if (!S.drivers.length) { ui.alert('Aucun chauffeur', "Ajoutez d'abord le chauffeur (menu › Chauffeurs › « + Chauffeur »), puis revenez ici."); return; }
    ui.choose('Inviter quel chauffeur ?', S.drivers.slice().sort(byName('name')).map(function (d) { return { label: str(d.name), sub: str(d.phone), value: str(d.id) }; }), function (id) {
      var d = find(S.drivers, id); if (d) createInvite('chauffeur', d);
    }, S.drivers.length > 8);
  };

  /* Code secret oublié : fermer l'ancien accès et donner un nouveau code de 24 heures (openResets, resetDriverAccess) */
  function resetDriverAccess(d, phoneK) {
    if (!needOnline('Envoyer un nouveau code')) return;
    var mem = memberOfDriver(str(d.id)), now = Date.now(), b = G.batch();
    if (mem && mem.revoked !== true) b.update(G.col('members').doc(str(mem.id)), { revoked: true, revokedAt: now, revokedBy: S.userName });
    b.update(G.col('drivers').doc(str(d.id)), { accessState: 'retire', accessAt: now });
    b.update(G.db.collection('resets').doc(phoneK), { status: 'envoye', decidedAt: now });
    b.commit().then(function () {
      for (var i = S.resets.length - 1; i >= 0; i--) if (str(S.resets[i].phone) === phoneK) S.resets.splice(i, 1);
      if (mem) mem.revoked = true;
      d.accessState = 'retire';
      G.audit('Code oublié : nouveau code', str(d.name));
      createInvite('chauffeur', d, null, DAY);
    }, G.refused('Refusé'));
  }
  G.openResets = function () {
    if (!S.resets.length) return;
    var r = S.resets[0], d = find(S.drivers, str(r.driverId));
    if (!d) return;
    var sh = ui.sheet(str(d.name) + ' a oublié son code secret', '<p>' + esc('Demande du ' + U.dateTime(num(r.createdAt))) + '</p>' +
      '<p class="muted">Son ancien accès sera fermé et un nouveau code (valable 24 h, une seule fois) sera créé pour lui. Il retrouvera sa mission et son historique.</p>' +
      '<button type="button" class="btn full" data-x="ok">Envoyer un nouveau code</button>' +
      '<div class="row2 sous"><button type="button" class="btn ghost" data-close>Plus tard</button><button type="button" class="btn rougep" data-x="no">Refuser</button></div>');
    sh.body.querySelector('[data-x=ok]').onclick = function () { sh.after = function () { resetDriverAccess(d, str(r.phone)); }; sh.close(); };
    sh.body.querySelector('[data-x=no]').onclick = function () {
      G.db.collection('resets').doc(str(r.phone)).update({ status: 'refuse', decidedAt: Date.now() }).catch(function () { });
      var i = S.resets.indexOf(r); if (i >= 0) S.resets.splice(i, 1);
      G.audit('Code oublié refusé', str(d.name));
      sh.after = function () { G.refresh(); }; sh.close();
    };
  };
  G.common.resets = function () { G.openResets(); };

  /* ---------- Chauffeurs ---------- */
  var ACCL = { actif: 'Accès actif', code: 'Code envoyé', retire: 'Accès retiré' };
  /* Ce mois : les voyages et les dépenses d'un chauffeur (v19) */
  function monthOf(did) {
    var ms = C.monthStart(), nt = 0, dep = 0;
    S.trips.forEach(function (t) { if (str(t.driverId) === did && num(t.departAt) >= ms) nt++; });
    S.expenses.forEach(function (e) { if (num(e.date) < ms) return; var t = find(S.trips, str(e.tripId)); if ((t && str(t.driverId) === did) || str(e.driverId) === did) dep += num(e.amount); });
    return 'Ce mois : ' + nt + ' voyage(s) · ' + U.money(dep) + ' ' + G.cur() + ' de dépenses';
  }
  G.views.drivers = function (ctx) {
    var n = S.drivers.length;
    ctx.head({ title: 'Chauffeurs', sub: n + ' chauffeur' + (n > 1 ? 's' : ''), action: G.has('flotte') ? { label: '+ Chauffeur', act: 'driverNew' } : null });
    ctx.on('driverNew', function () { editDriver(null); });
    ctx.on('driverFilter', function (a) { driverFilter = +a.getAttribute('data-arg'); G.refresh(); });
    var h = '';
    if (!n) return h + '<div class="card"><p class="muted">Ajoutez vos chauffeurs, puis donnez à chacun un code d\'accès pour qu\'il saisisse ses dépenses depuis son téléphone.</p></div>';
    if (G.has('inviter') && !G.is.viewer() && S.resets.length) h += ui.notice('key', S.resets.length + (S.resets.length > 1 ? ' codes oubliés' : ' code oublié') + ' · ' + str(S.resets[0].driverName) + ' demande un nouveau code', 'Ouvrir', 'data-act="resets"', 'rouge');
    var nm = 0, rows = [];
    S.drivers.forEach(function (d) { if (C.currentTripOf(str(d.id))) nm++; });
    var filtre = ui.filters([['État', ui.chips(['Tous ' + n, 'En mission ' + nm, 'Libres ' + (n - nm)], driverFilter, 'driverFilter')]]);
    S.drivers.slice().sort(byName('name')).forEach(function (d) {
      var id = str(d.id), curT = C.currentTripOf(id);
      if ((driverFilter === 1 && !curT) || (driverFilter === 2 && curT)) return;
      var le = num(d.licenseEnd), problem = le > 0 && U.daysUntil(le) < 0 ? 'Permis expiré' : le > 0 && U.daysUntil(le) <= 7 ? 'Permis à renouveler' : null;
      rows.push('<button type="button" class="item" data-go="driverView/' + esc(id) + '" data-k="' + esc(U.norm(str(d.name) + ' ' + str(d.phone))) + '">' +
        ui.badge('person', curT ? BLUE : GREEN, curT ? BLUE_BG : GREEN_BG, 36) + '<span class="grow"><b>' + esc(str(d.name)) + '</b>' +
        (problem ? '<span class="neg fort">● ' + esc(problem) + '</span>' : '') + '<span>' + esc(curT ? dash(str(curT.truckPlate)) + ' · ' + C.route(curT) : dash(str(d.phone))) + '</span>' +
        '<span>' + esc(ACCL[accessState(d)] || 'Sans accès') + '</span><span>' + esc(monthOf(id)) + '</span></span>' +
        (curT ? ui.pill('En mission', BLUE_BG, BLUE) : ui.pill('Libre', GREEN_BG, DGREEN)) + IC('chevron', 18, 'chev') + '</button>');
    });
    return h + ui.search('Chercher un chauffeur (nom, téléphone)', rows.length) + filtre +
      (rows.length ? ui.box(rows, ui.th('Chauffeur', 'Mission ou téléphone, accès et chiffres du mois', { badge: 36, pill: 'État' })) : '<div class="card"><p class="muted">Aucun chauffeur dans cet état.</p></div>');
  };

  /* Pastille « Frais réglés / Frais à régler » d'une mission (settlePill) */
  function settlePill(t) {
    var adv = num(t.advance), fa = 0, tid = str(t.id);
    S.expenses.forEach(function (e) { if (str(e.tripId) === tid && e.fromAdvance === true) fa += num(e.amount); });
    if (adv <= 0 && fa <= 0) return '';
    return U.mapOf(t.settle) ? ui.pill('Frais réglés', GREEN_BG, DGREEN) : ui.pill('Frais à régler', ORANGE_BG, ORANGE);
  }
  /* Ligne d'une mission : trajet, dépenses, bénéfice, frais (missionRow) */
  function missionRow(t) {
    var tid = str(t.id), spent = C.tripSpent(tid), profit = num(t.price) - spent, open = str(t.status) === 'en_cours';
    return '<button type="button" class="item" data-go="trip/' + esc(tid) + '"><span class="grow"><b>' + esc(C.route(t)) + '</b><span>' +
      esc(U.date(num(t.departAt)) + (open ? ' · en route' : '') + ' · dépenses ' + U.money(spent)) + '</span></span><span class="droite">' +
      (G.has('compta') ? '<span class="val ' + (profit >= 0 ? 'pos' : 'neg') + '">' + esc((profit >= 0 ? '+' : '') + cash(profit)) + '</span>' : '') + settlePill(t) + '</span></button>';
  }
  G.missionRow = missionRow;
  var PERIODS = ["aujourd'hui", 'cette semaine', 'ce mois', 'cette année'];

  /* Fiche d'un chauffeur : ses chiffres de la période, son état, son accès, ses missions (renderDriverView) */
  G.views.driverView = function (ctx) {
    var d = find(S.drivers, ctx.arg);
    if (!d) { ctx.head({ title: 'Chauffeur', back: true }); return '<div class="card"><p class="muted">Ce chauffeur est introuvable.</p></div>'; }
    var id = str(d.id), acc = accessState(d), canRevoke = G.has('inviter') && !G.is.viewer() && acc === 'actif';
    ctx.head({ title: str(d.name), sub: dash(str(d.phone)), back: true });
    ctx.on('edit', function () {
      if (!canRevoke) { editDriver(d); return; }
      var it = [];
      if (G.has('flotte')) it.push({ label: 'Modifier les infos', value: 'e' });
      it.push({ label: "Retirer l'accès à l'application", value: 'r' });
      ui.choose(str(d.name), it, function (v) { if (v === 'e') editDriver(d); else revokeDriver(d); });
    });
    ctx.on('period', function (a) { G.tabs.period = +a.getAttribute('data-arg'); G.refresh(); });
    ctx.on('accRevoke', function () { revokeDriver(d); });
    ctx.on('accShow', function () { var inv = inviteFor(id); if (inv) showCodeDialog(str(inv.id), 'chauffeur', d); });
    ctx.on('accNew', function () { createInvite('chauffeur', d); });
    ctx.on('accCancel', function () { var inv = inviteFor(id); if (inv) cancelCode(inv); });
    ctx.on('verifyGroup', function (a) {
      var k = str(a.getAttribute('data-arg')), todo = loose.filter(function (e) { return str(e.tripId) === k && C.toCheck(e); });
      if (!todo.length) return;
      ui.confirm('Valider ' + todo.length + ' saisie(s) ?', 'Vous confirmez avoir vérifié les montants et les reçus.', 'OK', function () { G.verifyAll(todo); });
    });

    var period = G.tabs.period, start = U.periodStart(period), money = G.has('compta'), todoN = 0, current = null, missions = [], rec = 0, spent = 0, byCat = {}, loose = [];
    C.sortedTrips().forEach(function (t) {
      if (str(t.driverId) !== id) return;
      if (str(t.status) === 'en_cours' && (!current || num(t.departAt) > num(current.departAt))) current = t;
      if (num(t.departAt) >= start) { missions.push(t); rec += num(t.price); }
    });
    S.expenses.forEach(function (e) {
      if (!C.expenseOfDriver(e, id)) return;
      if (C.toCheck(e)) todoN++;
      if (num(e.date) < start) return;
      spent += num(e.amount);
      byCat[str(e.category)] = (byCat[str(e.category)] || 0) + num(e.amount);
      if (!find(S.trips, str(e.tripId))) loose.push(e);
    });
    var lab = PERIODS[period] || PERIODS[2];
    var h = '<div class="tete">' + ui.chips(['Jour', 'Semaine', 'Mois', 'Année'], period, 'period') +
      '<div class="small pale">' + esc(lab.charAt(0).toUpperCase() + lab.substring(1) + ' · ' + missions.length + ' mission' + (missions.length > 1 ? 's' : '')) + '</div><div class="stats' + (money ? '' : ' deux') + '">' +
      (money ? ui.kpi('Recettes apportées · ' + cur(), U.money(rec), '#86EFAC', 'rec') + ui.kpi('Dépenses · ' + cur(), U.money(spent), '#FCA5A5', 'dep') +
        ui.kpi('Bénéfice · ' + cur(), U.money(rec - spent), rec - spent >= 0 ? '' : '#FCA5A5', 'ben')
        : ui.kpi('Dépenses · ' + cur(), U.money(spent), '#FCA5A5', 'dep') + '<div><small>À vérifier</small><b style="color:' + (todoN > 0 ? '#FCD34D' : '#86EFAC') + '">' + todoN + '</b></div>') +
      '</div></div>';

    ctx.on('stat', function (a) {
      var k = a.getAttribute('data-arg'), L = [];
      if (k === 'rec') { missions.forEach(function (t) { L.push([U.date(num(t.departAt)) + ' · ' + C.route(t), cash(num(t.price)), GREEN, 'trip/' + str(t.id)]); }); ui.detail('Recettes apportées', cash(rec), GREEN, L, 'Le prix de chaque mission, ' + lab + '.'); }
      else if (k === 'dep') {
        /* une ligne par catégorie (v37) ; touchée, elle montre ses dépenses */
        S.expenses.slice().sort(function (x, y) { return num(y.date) - num(x.date); }).forEach(function (e) {
          if (!C.expenseOfDriver(e, id) || num(e.date) < start) return;
          L.push([U.date(num(e.date)) + (str(e.truckPlate) !== '' ? ' · ' + str(e.truckPlate) : ''), cash(num(e.amount)), RED, 'expense/' + str(e.id), str(e.category) !== '' ? str(e.category) : 'Autre', num(e.amount)]);
        });
        ui.detail('Dépenses', cash(spent), RED, L, 'Ses dépenses par catégorie, ' + lab + '.', { gtr: 1 });
      }
      else ui.detail('Bénéfice', cash(rec - spent), rec - spent >= 0 ? GREEN : RED, [['Recettes apportées', cash(rec), GREEN], ['Dépenses', '− ' + cash(spent), RED], ['Bénéfice', cash(rec - spent)]], 'Recettes − dépenses, ' + lab + '.');
    });
    h += ui.fiche({ icon: 'person', color: BLUE, title: 'Fiche du chauffeur', sub: [str(d.name), str(d.phone)].filter(Boolean).join(' · '), act: (G.has('flotte') || canRevoke) && !G.is.viewer() ? 'edit' : '',
      label: G.has('flotte') ? 'Modifier le chauffeur' : "Retirer l'accès à l'application",
      rows: ui.kv('Nom complet', str(d.name)) + ui.kv('Téléphone', dash(str(d.phone))) + ui.kv('N° de permis', dash(str(d.licenseNo))) + ui.kv('Fin de validité du permis', num(d.licenseEnd) > 0 ? U.date(num(d.licenseEnd)) : '—') });
    h += '<div class="puces">' + (str(d.phone) === '' ? '' : '<span data-notr>' + esc(str(d.phone)) + '</span>') + '<span>' + esc(missions.length + ' mission' + (missions.length > 1 ? 's' : '')) + '</span>' +
      (todoN > 0 ? '<span class="alerte">' + esc(todoN + ' à vérifier') + '</span>' : '') + '</div>';

    /* État : mission, permis, accès */
    var onTrip = C.currentTripOf(id), phone = str(d.phone), inv = inviteFor(id);
    var pc = '<div class="pills">' + (onTrip ? ui.pill('En mission : ' + C.route(onTrip), BLUE_BG, BLUE) : ui.pill('Libre', GREEN_BG, DGREEN)) + docPill('Permis', num(d.licenseEnd)) +
      (acc === 'actif' ? ui.pill('Accès actif', GREEN_BG, DGREEN) : acc === 'code' ? ui.pill('Code envoyé', ORANGE_BG, ORANGE) : acc === 'retire' ? ui.pill('Accès retiré', RED_BG, DRED) : ui.pill('Sans accès', LINE, GREY)) + '</div>';
    var acts = '';
    if (phone !== '') {
      acts += '<a class="btn ghost" href="tel:' + esc(phone.replace(/[^0-9+]/g, '')) + '">Appeler</a>';
      var wa = PAYS.waNumber(phone, G.country());
      if (wa) acts += '<a class="btn ghost vertt" target="_blank" rel="noopener" href="https://wa.me/' + esc(wa) + '">WhatsApp</a>';
    }
    if (acc !== 'actif') acts += accessButton(d);
    if (acts) pc += '<div class="row2 sous serre">' + acts + '</div>';
    if (acc === 'code' && inv && G.has('inviter') && !G.is.viewer()) pc += ui.link('Annuler ce code', 'accCancel');
    if (onTrip) pc += '<button type="button" class="link" data-go="trip/' + esc(str(onTrip.id)) + '">Voir la mission en cours  ›</button>';
    if (G.canPay()) {
      var ps = C.payState('d_' + id, C.monthKey(Date.now()));
      if (ps[0] > 0) pc += ui.kv('Salaire du mois', ps[5] > 0 ? 'reste ' + cash(ps[5]) : 'payé', { color: ps[5] > 0 ? RED : GREEN, bold: true, go: 'salary/d_' + id });
    }
    h += '<div class="card">' + pc + '</div>';

    if (todoN > 0) h += '<section class="card sec"><h3>' + ui.badge('receipt', ORANGE, ui.tint(ORANGE, 0.86), 30) + '<span class="tt">' + esc(todoN + ' saisie' + (todoN > 1 ? 's' : '') + ' à vérifier') +
      '</span><button type="button" class="link" data-go="activity">Voir</button></h3><p class="small muted">Ouvrez chaque mission pour valider ses reçus.</p></section>';
    if (Object.keys(byCat).length) h += ui.section('Ses dépenses par catégorie', 'chart', '#7C3AED', G.categoryBars(byCat, spent));
    var ml = '';
    if (current && num(current.departAt) < start) ml += missionRow(current);
    ml += missions.map(missionRow).join('');
    h += ui.section('Ses missions · ' + lab, 'route', BLUE, ml ? '<div class="list plat">' + ml + '</div>' : '<p class="muted">Aucune mission sur cette période.</p>');
    if (loose.length) h += '<h4 class="titre">Saisies hors mission</h4>' + G.missionGroups(loose, false);
    return h;
  };

  function editDriver(d) {
    var isNew = !d;
    var h = ui.field('Nom complet', 'name', d ? str(d.name) : '', C.ex(C.X.DRIVER), { cap: 'words' }) + ui.field('Téléphone', 'phone', d ? str(d.phone) : '', C.ex(C.X.PHONE), { type: 'tel' }) +
      ui.field('N° de permis (facultatif)', 'lic', d ? str(d.licenseNo) : '', '', { cap: 'characters' }) + ui.field('Fin de validité du permis', 'end', d ? dateIn(num(d.licenseEnd)) : '', '', { type: 'date', vide: 1 }) +
      (isNew ? '' : '<button type="button" class="btn rougep full sous" data-extra>Supprimer</button>');
    var sh = ui.form(isNew ? 'Nouveau chauffeur' : 'Modifier le chauffeur', h, 'Enregistrer', function (sh) {
      var n = sh.val('name');
      if (n === '') { ui.toast('Indiquez le nom.'); return false; }
      var m = d ? copyOf(d) : {};
      m.name = n; m.phone = sh.val('phone'); m.licenseNo = sh.val('lic'); m.licenseEnd = dateOut(sh.val('end'), d ? num(d.licenseEnd) : 0);
      if (isNew) { m.createdAt = Date.now(); if (!G.save('drivers', null, m)) return; }
      else { var up = G.changes(d, m); if (up) G.update('drivers', str(d.id), up, 'Enregistrement refusé'); }
      G.audit(isNew ? 'Chauffeur ajouté' : 'Chauffeur modifié', n);
      ui.toast('Enregistré');
    });
    if (!sh) return;
    var x = sh.body.querySelector('[data-extra]');
    if (x) x.onclick = function () {
      sh.after = function () {
        ui.confirm('Supprimer ' + str(d.name) + ' ?', "Ses voyages et dépenses déjà enregistrés restent dans l'historique.", 'OK', function () {
          softDelete('drivers', str(d.id)); G.audit('Chauffeur supprimé', str(d.name)); G.back();
        }, true);
      };
      sh.close();
    };
  }
  G.editDriver = editDriver;
})();
