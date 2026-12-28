/* Gestion Transport Pro — Voyages : la liste (En cours, Terminés, Annulés, Archivés), la fiche d'un voyage,
   « Nouveau voyage » et « Modifier le voyage », terminer, rouvrir, archiver, annuler, régler les frais du chauffeur.
   Repris de MainActivity.java (renderTrips, renderTrip, editTrip, finishTrip, reopenTrip, cancelTrip, setArchived, settleDialog…),
   avec les mêmes mots et les mêmes cases dans les fiches : ce que le logiciel écrit, l'application le lit, et l'inverse.
   Rien ne s'efface : un voyage s'annule avec un motif et se rétablit pendant 30 jours. */
(function () {
  'use strict';
  var G = window.GTP, S = G.S, U = window.GTP_U, IC = window.GTP_IC, C = G.calc, ui = G.ui;
  var esc = U.esc, str = U.str, num = U.num, dbl = U.dbl, find = U.find, dash = U.dash, mapOf = U.mapOf;
  var BLUE = '#1E3A8A', BLUE_BG = '#EFF6FF', GREEN = '#047857', GREEN_BG = '#ECFDF5', RED = '#B91C1C', RED_BG = '#FEE2E2', ORANGE = '#92400E', ORANGE_BG = '#FEF3C7',
    GREY = '#4B5563', INK = '#111827', AMBER = '#F59E0B', NAVY2 = '#1B2D52', LINE = '#E5E7EB', DGREEN = '#065F46';
  function open(t) { return str(t.status) === 'en_cours'; }
  function cur() { return G.cur(); }

  /* ---------- Lignes ---------- */
  /* Ligne d'un voyage : trajet, date · plaque · chauffeur, état du trajet, bénéfice (tripRow) */
  function tripRow(t, key) {
    var id = str(t.id), profit = num(t.price) - C.tripExpenses(id), op = open(t);
    var sub = U.date(num(t.departAt)) + ' · ' + dash(str(t.truckPlate)) + ' · ' + dash(str(t.driverName));
    var st = op ? C.tripStatus(t) : '';
    /* le client et l'état du paiement sur la ligne (v19) */
    var cl = find(S.clients, str(t.clientId)), cn = cl ? str(cl.name) : str(t.client), price = num(t.price);
    var pay = G.has('clients') || G.has('compta') ? payPill(price, C.paidForTrip(id)) : '';
    return '<button type="button" class="item" data-go="trip/' + esc(id) + '"' + (key != null ? ' data-k="' + esc(U.norm(key)) + '"' : '') + '>' +
      ui.badge('route', op ? BLUE : GREEN, op ? BLUE_BG : GREEN_BG, 38) +
      '<span class="grow"><b>' + esc(C.route(t)) + '</b><span>' + esc(sub) + '</span>' + (cn !== '' ? '<span data-notr>' + esc(cn) + '</span>' : '<span class="plus sans">Sans client</span>') + (st ? '<span class="fort" style="color:' + (t.tracking === true ? GREEN : BLUE) + '">' + esc(st) + '</span>' : '') + '</span>' +
      '<span class="droite">' + (G.has('compta') ? '<span class="val ' + (profit >= 0 ? 'pos' : 'neg') + '">' + esc((profit >= 0 ? '+' : '') + G.cash(profit)) + '</span>' : '') + pay + '</span>' + IC('chevron', 18, 'chev') + '</button>';
  }
  G.tripRow = tripRow;

  /* Ligne barrée d'une saisie annulée (cancelledRow) */
  function cancelledRow(coll, m, withRestore) {
    var id = str(m.id);
    var h = '<div class="barre"' + (coll === 'expenses' ? ' data-go="expense/' + esc(id) + '"' : '') + '><b>' + esc(C.trashLabel(coll, m)) + '</b>' +
      '<span class="neg">' + esc('Annulée le ' + U.dateTime(num(m.cancelledAt)) + ' par ' + str(m.cancelledBy) + ' · motif : ' + str(m.cancelReason)) + '</span>';
    var grouped = coll !== 'trips' && str(m.cancelGroup) !== '';
    if (grouped) h += '<span>Annulée avec son voyage.</span>';
    var allowed = !G.is.viewer() && (coll === 'trips' ? G.has('voyages') && G.has('depenses') && G.has('supprimer')
      : coll === 'payments' ? G.has('clients') && G.has('supprimer')
        : (m.verified === true ? G.is.owner() : G.has('depenses') && G.has('supprimer')));
    if (withRestore && allowed && !grouped && !C.isClosed(num(coll === 'trips' ? m.departAt : m.date))) {
      if (C.restorable(m)) {
        var left = C.TRASH_DAYS - Math.floor((Date.now() - num(m.cancelledAt)) / U.DAY);
        h += ui.link('Rétablir (encore ' + left + ' j)', 'restore', coll + '/' + id);
      } else h += '<span>Délai de ' + C.TRASH_DAYS + ' jours dépassé : archivée définitivement.</span>';
    }
    return h + '</div>';
  }
  G.cancelledRow = cancelledRow;

  /* Rétablir une saisie annulée (restore) : un voyage revient avec ses dépenses et ses paiements. */
  G.restore = function (coll, m) {
    var id = str(m.id), b = G.batch();
    if (coll === 'trips') {
      var up = G.restoreFields();
      up.status = str(m.statusBefore) === '' ? 'termine' : str(m.statusBefore);
      b.update(G.col('trips').doc(id), up);
      S.cExpenses.forEach(function (e) { if (str(e.cancelGroup) === id) b.update(G.col('expenses').doc(str(e.id)), G.restoreFields()); });
      S.cPayments.forEach(function (p) { if (str(p.cancelGroup) === id) b.update(G.col('payments').doc(str(p.id)), G.restoreFields()); });
    } else b.update(G.col(coll).doc(id), G.restoreFields());
    b.commit().catch(G.refused('Refusé'));
    G.audit('Saisie rétablie', C.trashLabel(coll, m));
    ui.toast('Rétabli : les calculs sont mis à jour');
  };
  G.common.restore = function (a) {
    var p = str(a.getAttribute('data-arg')), i = p.indexOf('/'), coll = p.substring(0, i), id = p.substring(i + 1);
    var m = find(coll === 'trips' ? S.cTrips : coll === 'payments' ? S.cPayments : S.cExpenses, id);
    if (!m) return;
    ui.confirm('Rétablir cette saisie ?', 'Elle reviendra dans les calculs.', 'OK', function () { G.restore(coll, m); });
  };

  /* Ligne d'une dépense : vignette du reçu (ou icône), détail, montant, état (expenseRow) */
  function expenseRow(e, showWho, full) {
    var id = str(e.id), cat = str(e.category), col = C.catColor(cat), photo = e.hasPhoto === true;
    var sb = '', more = '';
    if (showWho && str(e.byName) !== '') sb += str(e.byName) + ' · ';
    if (full && str(e.truckPlate) !== '') sb += str(e.truckPlate) + ' · ';
    sb += full ? U.dateTime(num(e.createdAt) > 0 ? num(e.createdAt) : num(e.date)) : U.when(num(e.createdAt) > 0 ? num(e.createdAt) : num(e.date));
    if (dbl(e.liters) > 0) sb += ' · ' + C.fmtLiters(dbl(e.liters)) + ' L';
    if (full && dbl(e.liters) > 0 && G.priceText) sb += ' · ' + G.priceText(e) + ' ' + G.cur() + ' / L';
    if (num(e.odometer) > 0) sb += ' · ' + U.money(num(e.odometer)) + ' km';
    if (C.oldDriverFuel(e)) sb += ' · ancienne saisie';
    /* Page « Dépenses des chauffeurs » : le reçu, le compte station, les frais de voyage, qui a vérifié (v19) */
    if (full) {
      more = '<span class="plus' + (photo ? '' : ' sans') + '">' + esc(photo ? (e.hasPump === true ? 'Reçu et photo de la pompe' : 'Reçu joint') : 'Pas de reçu') + '</span>';
      if (str(e.stationName) !== '') more += '<span class="plus">' + esc('Station : ' + str(e.stationName)) + '</span>';
      if (e.fromAdvance === true) more += '<span class="plus">' + esc('Payé avec les frais de voyage') + '</span>';
      else if (str(e.paidBy) === 'chauffeur') more += '<span class="plus">' + esc('Payé par le chauffeur : à rembourser') + '</span>';
      else if (str(e.paidBy) === 'entreprise') more += '<span class="plus">' + esc("Payé par l'entreprise") + '</span>';
      if (e.verified === true && str(e.verifiedBy) !== '') more += '<span class="plus">' + esc('Vérifié par ' + str(e.verifiedBy) + (num(e.verifiedAt) > 0 ? ' · ' + U.date(num(e.verifiedAt)) : '')) + '</span>';
    }
    var note = str(e.note);
    var pill = S.pendingIds[id] ? ui.pill('En attente', ORANGE_BG, ORANGE) : C.toCheck(e) ? ui.pill('À vérifier', ORANGE_BG, ORANGE) : e.verified === true ? ui.pill('Vérifié', GREEN_BG, DGREEN) : '';
    return '<button type="button" class="item exp" data-go="expense/' + esc(id) + '">' +
      (photo ? '<img class="thumb" alt="" data-photo="' + esc(id) + '">' : ui.badge(C.catIcon(cat), col, ui.tint(col, 0.85), 52)) +
      '<span class="grow"><b>' + (photo ? '<i style="color:' + col + '">' + IC(C.catIcon(cat), 16) + '</i> ' : '') + esc(cat) + '</b><span>' + esc(sb) + '</span>' + (note ? '<span class="une" data-notr>' + esc(note) + '</span>' : '') + more + '</span>' +
      '<span class="droite"><span class="val neg">' + esc(U.money(num(e.amount))) + '</span>' + pill + '</span></button>';
  }
  G.expenseRow = expenseRow;

  /* Pastille « Payé / Partiel / Impayé » (payPill) */
  function payPill(price, paid) {
    if (price <= 0) return ui.pill('Prix non saisi', LINE, GREY);
    if (paid >= price) return ui.pill('Payé', GREEN_BG, DGREEN);
    if (paid > 0) return ui.pill('Partiel', ORANGE_BG, ORANGE);
    return ui.pill('Impayé', RED_BG, '#991B1B');
  }
  G.payPill = payPill;
  function paymentRow(p) {
    var t = find(S.trips, str(p.tripId));
    /* On touche un paiement pour le modifier (tâche Clients, voyage pas encore verrouillé) */
    var can = G.has('clients') && !G.is.viewer() && !C.isLocked(t), tag = can ? 'button type="button" data-act="payEdit" data-arg="' + esc(str(p.id)) + '"' : 'div';
    return '<' + tag + ' class="item">' + ui.badge('money', GREEN, GREEN_BG, 34) + '<span class="grow"><b>' + esc(str(p.method) + (str(p.note) === '' ? '' : ' · ' + str(p.note))) + '</b><span>' +
      esc(U.date(num(p.date)) + (t ? ' · ' + C.route(t) : '')) + '</span></span><span class="val pos">' + esc('+' + U.money(num(p.amount))) + '</span></' + (can ? 'button' : 'div') + '>';
  }
  G.paymentRow = paymentRow;

  /* ---------- La liste ---------- */
  /* Les onglets de la rubrique Voyages, les mêmes que ses lignes du menu (« Suivi en direct » compris) */
  G.tripTabs = function (active) {
    var a = 0, b = 0, ar = 0;
    S.trips.forEach(function (t) { if (open(t)) a++; else b++; if (C.isArchived(t)) ar++; });
    return ui.tabs(['En cours (' + a + ')', 'Terminés (' + (b - ar) + ')', 'Annulés (' + S.cTrips.length + ')', 'Archivés (' + ar + ')', 'Suivi en direct'], active, '', ['trips/0', 'trips/1', 'trips/2', 'trips/3', 'live']);
  };
  G.views.trips = function (ctx) {
    var tab = parseInt(ctx.arg, 10) || 0; if (tab < 0 || tab > 3) tab = 0;
    G.tabs.trips = tab;
    ctx.head({ title: 'Voyages', sub: S.trips.length + ' voyage' + (S.trips.length > 1 ? 's' : ''), action: G.has('voyages') ? { label: '+ Nouveau voyage', act: 'tripNew' } : null });
    var h = G.tripTabs(tab);
    if (tab === 2) {
      var cs = U.newest(S.cTrips, 'cancelledAt');
      return h + '<div class="card">' + (cs.length ? cs.map(function (t) { return cancelledRow('trips', t, true); }).join('') : '<p class="muted">Aucun voyage annulé.</p>') + '</div>';
    }
    var rows = [], ca = 0, enc = 0, shown = [];
    C.sortedTrips().forEach(function (t) {
      if (tab === 3) { if (!C.isArchived(t)) return; }
      else if (open(t) !== (tab === 0) || C.isArchived(t)) return;
      ca += num(t.price); enc += Math.min(num(t.price), C.paidForTrip(str(t.id))); shown.push(t);
      rows.push(tripRow(t, C.route(t) + ' ' + str(t.client) + ' ' + str(t.driverName) + ' ' + str(t.truckPlate) + ' ' + str(t.invoiceNo) + ' ' + U.date(num(t.departAt))));
    });
    /* Trois cases en haut : prix des voyages de l'onglet, encaissé, reste à encaisser (v19) */
    if (rows.length && (G.has('clients') || G.has('compta'))) {
      h += ui.band([['Prix des voyages · ' + G.cur(), U.money(ca), '', 'ca'], ['Encaissé · ' + G.cur(), U.money(enc), '#86EFAC', 'enc'],
        ['Reste · ' + G.cur(), U.money(Math.max(0, ca - enc)), ca - enc > 0 ? '#FCA5A5' : '#86EFAC', 'rest']]);
      /* Chaque case se touche et montre son détail, voyage par voyage (v26) */
      ctx.on('stat', function (a) {
        var k = a.getAttribute('data-arg'), L = [];
        shown.forEach(function (t) {
          var pr = num(t.price), pd = Math.min(pr, C.paidForTrip(str(t.id))), v = k === 'ca' ? pr : k === 'enc' ? pd : pr - pd;
          /* une ligne par client (v37) ; touchée, elle montre ses voyages */
          if (v > 0) L.push([U.date(num(t.departAt)) + ' · ' + C.route(t), G.cash(v), k === 'rest' ? '#B91C1C' : k === 'enc' ? '#047857' : '', 'trip/' + str(t.id), str(t.client) !== '' ? str(t.client) : 'Sans client', v, num(t.departAt)]);
        });
        if (k === 'ca') ui.detail('Prix des voyages', G.cash(ca), '', L, 'Le prix de chaque voyage de cette liste.', { per: 1 });
        else if (k === 'enc') ui.detail('Encaissé', G.cash(enc), '#047857', L, 'Ce qui est déjà payé sur chaque voyage.', { per: 1 });
        else ui.detail('Reste', G.cash(Math.max(0, ca - enc)), ca - enc > 0 ? '#B91C1C' : '#047857', L, 'Ce qui reste à encaisser sur chaque voyage.');
      });
    }
    h += ui.search('Chercher : ville, client, chauffeur, plaque…', rows.length);
    h += rows.length ? ui.box(rows, ui.th('Voyage', 'Date, véhicule, chauffeur et client', { badge: 38, droite: G.has('compta') ? 'Bénéfice et paiement' : 'Paiement' })) : '<div class="card"><p class="muted">' + esc(tab === 0 ? 'Aucun voyage en cours. Appuyez sur « + Nouveau ».'
      : tab === 3 ? "Aucun voyage archivé. L'archivage range la liste sans toucher aux comptes." : 'Aucun voyage terminé.') + '</p></div>';
    if (tab === 1 && G.has('voyages') && !G.is.viewer() && rows.length) h += '<button type="button" class="btn ghost full sous" data-act="archive">Archiver les voyages terminés et payés</button>';
    if (tab === 3 && rows.length) h += '<p class="small muted sous">Les voyages archivés restent dans la Comptabilité et les factures. Ouvrez-en un pour le désarchiver.</p>';
    ctx.on('archive', archiveDialog);
    return h;
  };

  /* Archiver : range la liste des terminés sans toucher aux comptes (setArchived, archiveDialog) */
  function setArchived(list, on) {
    if (!list.length) return;
    var b = G.batch(), now = Date.now();
    list.forEach(function (t) { b.update(G.col('trips').doc(str(t.id)), { archived: on, archivedAt: now, archivedBy: S.userName, updatedAt: now }); });
    b.commit().catch(G.refused('Refusé'));
    G.audit(on ? 'Voyages archivés' : 'Voyage désarchivé', list.length === 1 ? C.route(list[0]) : list.length + ' voyages');
    ui.toast(on ? list.length + ' voyage(s) archivé(s) : les comptes ne changent pas' : 'Voyage remis dans les terminés');
  }
  function archiveDialog() {
    var limit = Date.now() - 30 * U.DAY, old = [], all = [];
    S.trips.forEach(function (t) {
      if (open(t) || C.isArchived(t) || !C.fullyPaid(t)) return;
      all.push(t);
      if (num(t.departAt) < limit) old.push(t);
    });
    if (!all.length) { ui.alert('Rien à archiver', 'Seuls les voyages terminés et entièrement payés peuvent être archivés.'); return; }
    ui.choose('Archiver des voyages', [{ label: 'Terminés et payés de plus de 30 jours (' + old.length + ')', value: old }, { label: 'Tous les terminés et payés (' + all.length + ')', value: all }], function (sel) {
      if (!sel.length) { ui.toast('Aucun voyage de plus de 30 jours.'); return; }
      ui.confirm('Archiver ' + sel.length + ' voyage(s) ?', 'Ils quittent la liste des terminés et vont dans « Archivés ». Leurs montants, factures, reçus et paiements restent dans la Comptabilité. Vous pourrez les désarchiver.', 'OK',
        function () { setArchived(sel, true); });
    });
  }

  /* ---------- Trajet GPS du voyage ouvert : écouté seulement tant que sa page est affichée ---------- */
  var trackTrip = null, trackPts = [], trackStop = null;
  function watchTrack(tid) {
    if (tid === trackTrip) return;
    unwatchTrack();
    trackTrip = tid;
    trackStop = G.watchTrack(tid, function (pts) { if (trackTrip !== tid) return; trackPts = pts; G.refresh(); });
  }
  function unwatchTrack() {
    if (trackStop) try { trackStop(); } catch (e) { }
    if (trackTrip && G.mapDrop) G.mapDrop('trip_' + trackTrip);
    trackStop = null; trackTrip = null; trackPts = [];
  }
  G.on('page', function (screen, arg) { if (trackTrip && !(screen === 'trip' && arg === trackTrip)) unwatchTrack(); });

  /* Frise Départ → Arrivée → Retour (missionSteps) */
  G.missionSteps = missionSteps;
  function missionSteps(t) {
    var names = ['Départ', 'Arrivée', 'Retour'], at = [num(t.driverStartedAt), num(t.driverArrivedAt), num(t.driverReturnedAt)];
    return '<div class="frise">' + names.map(function (n, i) {
      var done = at[i] > 0;
      return '<div class="' + (done ? 'fait' : '') + '">' + ui.badge(done ? 'check' : 'flag', '#fff', done ? GREEN : '#9CA3AF', 26) + '<b>' + esc(n) + '</b><span>' + esc(done ? U.when(at[i]) : '—') + '</span></div>';
    }).join('') + '</div>';
  }
  /* Carte « Suivi de la mission » (addTrackingCard) */
  function trackingCard(t) {
    var tid = str(t.id), live = t.tracking === true, h = missionSteps(t);
    /* Mission terminée (voyage terminé, ou le chauffeur est revenu) : plus de carte ni de position, seulement les trois étapes (demande du propriétaire, 26/12/2026) */
    if (str(t.status) !== 'en_cours' || num(t.driverReturnedAt) > 0) return ui.section('Suivi de la mission', 'route', BLUE, h + ui.note('Mission terminée : le suivi sur la carte est fermé.'));
    if (num(t.lastAt) === 0) {
      return ui.section('Suivi de la mission', 'route', live ? GREEN : BLUE, h + ui.note(num(t.driverStartedAt) > 0 ? 'En attente de la première position du chauffeur…'
        : 'Le suivi GPS commencera quand le chauffeur appuiera sur « Démarrer le trajet » dans son application.'));
    }
    watchTrack(tid);
    h += '<div class="ligne">' + ui.pill(live ? 'Suivi en direct' : 'Suivi arrêté', live ? GREEN_BG : '#F3F4F6', live ? DGREEN : GREY) + '<span class="muted small">' + esc('Dernière position ' + U.ago(num(t.lastAt))) + '</span></div>';
    /* plus rien depuis un moment (v62) : on dit pourquoi, pour ne pas croire que le véhicule est arrêté */
    var quiet = num(t.driverStartedAt) > 0 ? Math.floor((Date.now() - num(t.lastAt)) / 60000) : 0;
    if (quiet >= 20) h += '<div class="gps-non doux"><b>' + esc('Aucune position depuis ' + (quiet < 60 ? quiet + ' min' : Math.floor(quiet / 60) + ' h ' + (quiet % 60 > 0 ? quiet % 60 + ' min' : ''))) + '</b><span>Téléphone éteint ou sans réseau. Sur iPhone, le suivi s\'arrête aussi quand l\'écran s\'éteint ou qu\'une autre application est ouverte.</span></div>';
    var lat = dbl(t.lastLat), lng = dbl(t.lastLng);
    h += G.mapBox('trip_' + tid, { line: trackPts, markers: [{ lat: lat, lng: lng, label: dash(str(t.truckPlate)) + ' · ' + U.ago(num(t.lastAt)), color: live ? '#16A34A' : '#6B7280' }] }, 300);
    var km = 0, i;
    for (i = 1; i < trackPts.length; i++) km += C.haversine(trackPts[i - 1][0], trackPts[i - 1][1], trackPts[i][0], trackPts[i][1]);
    h += ui.kv('Distance parcourue', C.f1(km) + ' km', { bold: true });
    h += ui.kv('Positions reçues', String(trackPts.length));
    if (dbl(t.lastSpeed) > 3) h += ui.kv('Vitesse', Math.round(dbl(t.lastSpeed)) + ' km/h');
    h += '<a class="btn ghost full sous" target="_blank" rel="noopener" href="https://maps.google.com/?q=' + lat + ',' + lng + '">Ouvrir dans Google Maps</a>';
    return ui.section('Suivi de la mission', 'route', live ? GREEN : BLUE, h);
  }
  function thumbs(ids) {
    return '<div class="vignettes">' + ids.map(function (id) { return '<button type="button" data-act="photo" data-arg="' + esc(id) + '"><img alt="" data-photo="' + esc(id) + '"></button>'; }).join('') + '</div>';
  }
  /* Contrôle avant départ et bon de livraison faits par le chauffeur (addProofCards) */
  function proofCards(t) {
    var tid = str(t.id), h = '', ck = mapOf(t.checklist), dv = mapOf(t.delivery);
    if (ck) {
      var pr = num(ck.problems), items = mapOf(ck.items);
      var c = ui.note('Fait ' + U.when(num(ck.at)) + (pr > 0 ? ' · ' + pr + ' problème(s)' : ' · tout est bon'), pr > 0 ? RED : GREEN, true);
      if (items) C.CHECK_ITEMS.forEach(function (it) { var bad = str(items[it[0]]) === 'probleme'; c += ui.kv(it[1], bad ? 'Problème' : 'Bon', { color: bad ? RED : GREEN, bold: bad }); });
      if (str(ck.note) !== '') c += ui.note('« ' + str(ck.note) + ' »', null, false, true);
      if (ck.hasPhoto === true) c += thumbs([tid + '_check']);
      h += ui.section('Contrôle avant départ', 'check', pr > 0 ? RED : GREEN, c);
    }
    if (dv) {
      var d = ui.kv('Reçu par', str(dv.receiver), { bold: true }) + ui.kv('Le', U.dateTime(num(dv.at)));
      if (str(dv.note) !== '') d += ui.note('« ' + str(dv.note) + ' »', null, false, true);
      var ids = [];
      if (dv.hasPhoto === true) ids.push(tid + '_bl');
      if (dv.hasSign === true) ids.push(tid + '_sign');
      if (ids.length) d += thumbs(ids);
      h += ui.section('Bon de livraison', 'receipt', GREEN, d);
    }
    return h;
  }
  /* Carte « Paiement du client » (addPaymentCard). L'encaissement et la facture arrivent avec la partie Clients. */
  function paymentCard(t) {
    var tid = str(t.id), price = num(t.price), paid = C.paidForTrip(tid), rest = price - paid;
    var cl = find(S.clients, str(t.clientId)), cname = cl ? str(cl.name) : str(t.client);
    var h = '<div class="ligne">' + (cl ? '<button type="button" class="link grow" data-go="client/' + esc(str(cl.id)) + '" data-notr>' + esc(dash(cname)) + '</button>' : '<b class="grow" data-notr>' + esc(dash(cname)) + '</b>') + payPill(price, paid) + '</div>';
    h += ui.kv('Prix du transport', U.money(price) + ' ' + cur());
    h += ui.kv('Déjà payé', U.money(paid) + ' ' + cur(), { color: GREEN });
    h += ui.kv(rest >= 0 ? 'Reste à payer' : 'Trop-perçu', U.money(Math.abs(rest)) + ' ' + cur(), { color: rest > 0 ? RED : GREEN, bold: true });
    var ps = S.payments.filter(function (p) { return str(p.tripId) === tid; }).sort(function (a, b) { return num(a.date) - num(b.date); });
    if (ps.length) h += '<div class="list plat">' + ps.map(paymentRow).join('') + '</div>';
    if (str(t.invoiceNo) !== '') h += ui.kv('Facture', str(t.invoiceNo) + ' du ' + U.date(num(t.invoiceAt)));
    if (C.isLocked(t) && rest <= 0) h += ui.note('✓ Soldé et fermé : plus aucun paiement à enregistrer.', GREEN, true);
    if (G.tripPayActions) h += G.tripPayActions(t, rest, cl);
    return ui.section('Paiement du client', 'money', GREEN, h);
  }
  /* Barres par catégorie (addCategoryBars) */
  function categoryBars(byCat, total) {
    return Object.keys(byCat).sort(function (x, y) { return byCat[y] - byCat[x]; }).map(function (cat) {
      var col = C.catColor(cat), v = byCat[cat], pct = total > 0 ? Math.round(v * 100 / total) : 0;
      return '<div class="barcat">' + ui.badge(C.catIcon(cat), col, ui.tint(col, 0.85), 28) + '<div class="grow"><div class="ligne"><b class="grow">' + esc(cat) + '</b><span class="muted small fort">' + esc(U.money(v) + '  (' + pct + ' %)') + '</span></div>' +
        '<div class="barre-h"><i style="width:' + (total > 0 ? Math.min(100, v * 100 / total) : 0) + '%;background:' + col + '"></i></div></div></div>';
    }).join('');
  }
  G.categoryBars = categoryBars;
  /* Carte « Carburant du voyage » (addTripFuelCard) */
  function tripFuelCard(t) {
    var tid = str(t.id), truck = str(t.truckId);
    if (truck === '') return '';
    var fills = S.expenses.filter(function (e) { return str(e.category) === C.FUEL && str(e.truckId) === truck && num(e.odometer) > 0; }).sort(function (a, b) { return num(a.odometer) - num(b.odometer); });
    var lit = 0, allLit = 0, km = 0;
    fills.forEach(function (f, i) {
      if (str(f.tripId) !== tid) return;
      allLit += dbl(f.liters);
      if (i > 0) { var d = num(f.odometer) - num(fills[i - 1].odometer); if (d > 0) { km += d; lit += dbl(f.liters); } }
    });
    if (allLit <= 0) return '';
    var h = ui.kv('Litres saisis', C.fmtLiters(allLit) + ' L');
    if (km > 0) {
      var cons = lit * 100 / km, avg = C.consumption(truck), high = avg > 0 && cons > avg * 1.2;
      h += ui.kv('Distance (compteur)', U.money(km) + ' km');
      h += ui.kv('Consommation', C.f1(cons) + ' L / 100 km', { color: high ? RED : GREEN, bold: true });
      if (avg > 0) h += ui.kv('Moyenne du véhicule', C.f1(avg) + ' L / 100 km', { color: GREY });
      if (high) h += ui.note('Plus de 20 % au-dessus de la moyenne : à vérifier.', RED, true);
    } else h += ui.note('Saisissez le compteur à chaque plein pour calculer la consommation.');
    return ui.section('Carburant du voyage', 'fuel', '#2563EB', h);
  }
  /* Carte « Frais de voyage du chauffeur » avec le règlement au retour (addAdvanceCard) */
  function advanceCard(t, adv, fromAdvance) {
    if (adv <= 0 && fromAdvance <= 0) return '';
    var rest = adv - fromAdvance, st = mapOf(t.settle);
    var h = ui.kv('Remis au chauffeur', U.money(adv)) + ui.kv('Dépensé sur les frais', U.money(fromAdvance));
    h += rest >= 0 ? ui.kv('Le chauffeur doit rendre', U.money(rest), { color: ORANGE, bold: true }) : ui.kv('À rembourser au chauffeur', U.money(-rest), { color: RED, bold: true });
    if (st) {
      var dir = str(st.dir);
      var what = dir === 'rien' ? 'aucun montant à échanger' : U.money(num(st.amount)) + ' ' + cur() + ' ' + (dir === 'rendu' ? 'rendus par le chauffeur' : 'remboursés au chauffeur');
      h += ui.note('✓ Soldé le ' + U.date(num(st.at)) + ' : ' + what + (str(st.method) === '' || dir === 'rien' ? '' : ' (' + str(st.method) + ')') + ' · ' + str(st.by), GREEN, true);
      if (G.is.owner() && !C.isLocked(t)) h += ui.link('Annuler ce règlement', 'unsettle');
    } else if (!G.is.viewer() && G.has('voyages') && G.has('depenses')) {
      var back = num(t.driverReturnedAt) > 0 || !open(t);
      h += back ? '<button type="button" class="btn full sous" data-act="settle">Régler les frais de voyage</button>' : ui.note('Le règlement se fait au retour du chauffeur.');
    } else h += ui.note('Pas encore réglé.', ORANGE, true);
    return ui.section('Frais de voyage du chauffeur', 'money', st ? GREEN : ORANGE, h);
  }
  /* Carte « Carburant autorisé » (addFuelAllowedCard) */
  function fuelAllowedCard(t) {
    var allowed = num(t.fuelAllowedL);
    if (allowed <= 0) return '';
    var served = C.tripLiters(str(t.id)), rest = allowed - served;
    return ui.section('Carburant autorisé · ' + allowed + ' L', 'fuel', '#2563EB',
      '<div class="barre-h"><i style="width:' + Math.min(100, served * 100 / allowed) + '%;background:' + (served > allowed ? RED : '#2563EB') + '"></i></div>' +
      '<div class="ligne"><b class="grow small">' + esc('Servi ' + C.fmtLiters(served) + ' L') + '</b><b class="small" style="color:' + (rest >= 0 ? GREEN : RED) + '">' + esc(rest >= 0 ? 'Reste ' + C.fmtLiters(rest) + ' L' : 'Dépassé de ' + C.fmtLiters(-rest) + ' L') + '</b></div>');
  }

  /* ---------- La fiche d'un voyage ---------- */
  var fresh = {};
  G.views.trip = function (ctx) {
    var tripId = ctx.arg, t = find(S.trips, tripId);
    if (!t) {
      var gone = find(S.cTrips, tripId);
      ctx.head({ title: 'Voyage', back: true });
      if (gone) return '<div class="card">' + cancelledRow('trips', gone, true) + '</div>';
      return '<div class="card"><p class="muted">' + (fresh[tripId] && Date.now() - fresh[tripId] < 8000 ? 'Enregistrement…' : S.trips.length || S.cTrips.length ? 'Ce voyage est introuvable.' : 'Chargement…') + '</p><button type="button" class="btn" data-go="trips/0">Voyages</button></div>';
    }
    var op = open(t), locked = C.isLocked(t), closed = C.isClosed(num(t.departAt)), price = num(t.price);
    ctx.head({ title: C.route(t), sub: 'Départ ' + U.dateTime(num(t.departAt)), back: true });
    var h = '<div class="tete"><div class="pills">' +
      ui.pill(op ? 'En route' : C.isArchived(t) ? 'Archivé' : locked ? 'Terminé · verrouillé' : 'Arrivé · à terminer', op ? AMBER : locked ? GREEN_BG : ORANGE_BG, op ? INK : locked ? DGREEN : ORANGE) +
      (str(t.truckPlate) !== '' ? '<span data-notr>' + ui.pill(str(t.truckPlate), NAVY2, '#fff') + '</span>' : '') +
      (str(t.driverName) !== '' ? '<span data-notr>' + ui.pill(str(t.driverName), NAVY2, '#fff') + '</span>' : '') +
      (closed ? ui.pill('Mois clôturé', '#EDE9FE', '#5B21B6') : '') + '</div>';
    if (G.has('compta')) {
      var sp0 = C.tripSpent(tripId);
      h += '<div class="stats">' + ui.kpi('Prix · ' + cur(), U.money(price), '#86EFAC', 'prix') + ui.kpi('Dépenses · ' + cur(), U.money(sp0), '#FCA5A5', 'dep') + ui.kpi('Bénéfice · ' + cur(), U.money(price - sp0), price - sp0 >= 0 ? '#fff' : '#FCA5A5', 'ben') + '</div>';
      ctx.on('stat', function (a) {
        var k = a.getAttribute('data-arg'), L = [], bc = {}, paidT = C.paidForTrip(tripId);
        S.expenses.forEach(function (e) { if (str(e.tripId) === tripId && e.cancelled !== true) bc[str(e.category)] = (bc[str(e.category)] || 0) + num(e.amount); });
        Object.keys(bc).sort(function (x, y) { return bc[y] - bc[x]; }).forEach(function (c) { L.push([c, U.money(bc[c]) + ' ' + cur(), RED]); });
        if (k === 'prix') ui.detail('Prix', U.money(price) + ' ' + cur(), GREEN, [['Prix du transport', U.money(price) + ' ' + cur()], ['Déjà payé', U.money(paidT) + ' ' + cur(), GREEN], ['Reste à payer', U.money(Math.max(0, price - paidT)) + ' ' + cur(), price - paidT > 0 ? RED : GREEN]]);
        else if (k === 'dep') ui.detail('Dépenses', U.money(sp0) + ' ' + cur(), RED, L, 'Les dépenses de ce voyage, par catégorie.');
        else ui.detail('Bénéfice', U.money(price - sp0) + ' ' + cur(), price - sp0 >= 0 ? GREEN : RED, [['Prix du transport', U.money(price) + ' ' + cur(), GREEN]].concat(L.map(function (l) { return [l[0], '− ' + l[1], RED]; })), 'Le prix, moins les dépenses de ce voyage.');
      });
    }
    h += '</div>';
    var tcl = find(S.clients, str(t.clientId)), tdr = find(S.drivers, str(t.driverId)), ttr = find(S.trucks, str(t.truckId));
    var info = ui.kv('Client', dash(tcl ? str(tcl.name) : str(t.client)), tcl ? { color: BLUE, bold: true, go: 'client/' + str(tcl.id) } : null);
    info += ui.kv('Chauffeur', dash(str(t.driverName)), tdr ? { color: BLUE, bold: true, go: 'driverView/' + str(tdr.id) } : null);
    info += ui.kv('Véhicule', dash(str(t.truckPlate)) + (ttr ? ' · ' + C.vtypeLabel(ttr) : ''), ttr ? { color: BLUE, bold: true, go: 'truck/' + str(ttr.id) } : null);
    info += ui.kv(str(t.loadType) === 'voyageurs' ? 'Passagers' : 'Chargement', dash(str(t.cargo)));
    info += ui.kv('Prix du transport', U.money(price) + ' ' + cur(), { color: GREEN, bold: true });
    if (!op && num(t.arrivedAt) > 0) info += ui.kv('Arrivé le', U.dateTime(num(t.arrivedAt)));
    if (locked) info += ui.kv('Terminé le', U.dateTime(num(t.lockedAt))) + ui.kv('Terminé par', dash(str(t.lockedBy)));
    /* « Informations » est la case du voyage : en haut, avec « Modifier le voyage » dedans (v69) */
    h += ui.fiche({ icon: 'box', color: BLUE, title: 'Fiche du voyage', sub: [tcl ? str(tcl.name) : str(t.client), str(t.cargo)].filter(Boolean).join(' · '), act: C.canEditTrip(t) ? 'edit' : '', label: 'Modifier le voyage', rows: info });
    if (op && num(t.driverArrivedAt) > 0) h += '<div class="card vert"><div class="ligne">' + IC('flag', 22) + '<b class="grow">' + esc('Le chauffeur a signalé son arrivée ' + U.when(num(t.driverArrivedAt)) + '. Vous pouvez terminer le voyage.') + '</b></div></div>';
    if (!S.fullHistory && num(t.departAt) < G.historyCutoff()) h += '<div class="card">' + ui.note('Voyage de plus de 12 mois : ses dépenses ne sont pas encore chargées.', ORANGE, true) + ui.link('Charger les mois anciens', 'fullHistory') + '</div>';
    h += trackingCard(t);
    h += proofCards(t);

    h += paymentCard(t);

    var list = S.expenses.filter(function (e) { return str(e.tripId) === tripId; }).sort(function (a, b) { return num(b.createdAt != null ? b.createdAt : b.date) - num(a.createdAt != null ? a.createdAt : a.date); });
    var todo = list.filter(C.toCheck), photos = list.filter(function (e) { return e.hasPhoto === true; });
    var total = 0, fromAdvance = 0, byCat = {};
    list.forEach(function (e) { total += num(e.amount); if (e.fromAdvance === true) fromAdvance += num(e.amount); byCat[str(e.category)] = (byCat[str(e.category)] || 0) + num(e.amount); });
    if (list.length) h += ui.section('Répartition des dépenses · ' + U.money(total), 'chart', '#7C3AED', categoryBars(byCat, total));
    if (G.has('compta')) h += tripFuelCard(t);
    var fr = '';
    if (photos.length) fr += '<p class="small muted fort">' + esc('Reçus (' + photos.length + ')') + '</p>' + thumbs(photos.map(function (e) { return str(e.id); }));
    if (list.length) fr += '<div class="list plat">' + list.map(function (e) { return expenseRow(e, true); }).join('') + '</div>';
    if (G.has('depenses') && !G.is.viewer() && todo.length) fr += '<button type="button" class="btn full vert sous" data-act="verifyAll">' + esc('Tout valider (' + todo.length + ')') + '</button>';
    if (!list.length) fr += ui.note('Aucun frais saisi. Le chauffeur peut les saisir depuis son téléphone.');
    fr += ui.kv('Total des frais', U.money(total) + ' ' + cur(), { color: RED, bold: true });
    var cl0 = S.cExpenses.filter(function (e) { return str(e.tripId) === tripId; });
    if (cl0.length) fr += '<p class="small muted fort">' + esc('Annulées (' + cl0.length + ', hors calculs)') + '</p>' + cl0.map(function (e) { return cancelledRow('expenses', e, true); }).join('');
    if (G.editExpense && G.has('depenses') && !G.is.viewer() && !closed && !locked) fr += '<button type="button" class="btn ghost full sous" data-act="addExpense">+ Ajouter un frais</button>';
    h += ui.section('Dépenses de la mission (' + list.length + ')', 'receipt', RED, fr);

    var profit = price - total;
    if (G.has('compta')) h += '<div class="card ' + (profit >= 0 ? 'vert' : 'rouge') + '"><div class="ligne"><b class="grow">Bénéfice du voyage</b><b class="gros">' + esc(U.money(profit) + ' ' + cur()) + '</b></div></div>';
    h += advanceCard(t, num(t.advance), fromAdvance);
    h += fuelAllowedCard(t);

    if (!locked && G.has('voyages') && !G.is.viewer() && !closed) h += '<button type="button" class="btn full vert sous" data-act="finish">Terminer le voyage</button>';
    if (locked) h += '<div class="card vert"><b class="small">Voyage terminé et verrouillé : il ne peut plus être modifié. Seuls les paiements du client peuvent encore être encaissés.</b>' + (C.canReopen() && !closed ? ui.link('Rouvrir le voyage', 'reopen') : '') + '</div>';
    if (G.has('voyages') && !G.is.viewer() && !op) h += C.isArchived(t) ? ui.link('Voyage archivé · le remettre dans les terminés', 'unarchive') : ui.link('Archiver ce voyage (les comptes ne changent pas)', 'archiveOne');
    if (C.canCancelTrip(t)) h += '<button type="button" class="btn full rougep sous" data-act="cancel">Annuler ce voyage</button>';

    ctx.on('edit', function () { editTrip(t); });
    ctx.on('fullHistory', G.loadFullHistory);
    ctx.on('verifyAll', function () { ui.confirm('Valider ' + todo.length + ' saisie(s) ?', 'Vous confirmez avoir vérifié les montants et les reçus.', 'OK', function () { verifyAll(todo); }); });
    ctx.on('addExpense', function () { if (G.pickCategory) G.pickCategory(function (c) { G.editExpense(null, tripId, c); }); });
    ctx.on('settle', function () { settleDialog(t, num(t.advance) - fromAdvance); });
    ctx.on('unsettle', function () {
      ui.confirm('Annuler le règlement ?', 'Les frais redeviendront « à régler ».', 'OK', function () {
        G.update('trips', tripId, { settle: null }); G.audit('Règlement annulé', C.route(t));
      });
    });
    ctx.on('finish', function () { finishTrip(t); });
    ctx.on('reopen', function () { reopenTrip(t); });
    ctx.on('unarchive', function () { setArchived([t], false); });
    ctx.on('archiveOne', function () {
      if (!C.fullyPaid(t)) ui.confirm("Ce voyage n'est pas entièrement payé", "L'archiver quand même ? Le reste à encaisser restera dans les créances.", 'OK', function () { setArchived([t], true); });
      else setArchived([t], true);
    });
    ctx.on('cancel', function () { cancelTrip(t); });
    ctx.after(G.mapsMount);
    return h;
  };

  /* Valider d'un coup les saisies du chauffeur (verifyAll) */
  function verifyAll(list) {
    var b = G.batch(), now = Date.now();
    list.forEach(function (e) { b.update(G.col('expenses').doc(str(e.id)), { verified: true, verifiedBy: S.userName, verifiedAt: now, updatedAt: now }); });
    b.commit().catch(G.refused('Validation refusée'));
    G.audit('Dépenses validées', list.length + ' saisie(s)');
    ui.toast('Validé');
  }
  G.verifyAll = verifyAll;

  function setTruckStatus(truckId, status) {
    if (!find(S.trucks, truckId)) return;
    G.update('trucks', truckId, { status: status }, 'Enregistrement refusé');
  }
  G.setTruckStatus = setTruckStatus;

  /* Règlement des frais de voyage au retour du chauffeur (settleDialog) */
  function settleDialog(t, rest) {
    var tid = str(t.id), unchecked = 0;
    S.expenses.forEach(function (e) { if (str(e.tripId) === tid && C.toCheck(e)) unchecked++; });
    if (unchecked > 0) { ui.alert('Saisies à vérifier', 'Il reste ' + unchecked + " saisie(s) du chauffeur à vérifier sur ce voyage. Vérifiez-les d'abord : le montant à régler en dépend."); return; }
    var dir = rest > 0 ? 'rendu' : rest < 0 ? 'rembourse' : 'rien';
    var h = '<p class="fort">' + esc(rest > 0 ? 'Le chauffeur doit rendre ' + U.money(rest) + ' ' + cur() + '.'
      : rest < 0 ? "L'entreprise doit rembourser " + U.money(-rest) + ' ' + cur() + ' au chauffeur.' : 'Les comptes sont justes : rien à échanger.') + '</p>';
    if (rest !== 0) h += ui.moneyField(rest > 0 ? 'Montant rendu (' + cur() + ')' : 'Montant remboursé (' + cur() + ')', 'amt', Math.abs(rest), '0') +
      ui.select('Mode', 'method', C.payMethods().map(function (m) { return [m, m]; }), C.payMethods()[0]) + G.cpt.field('account', 'method');
    var ssh = ui.form('Régler les frais de voyage', h, 'Confirmer', function (sh) {
      var a = rest === 0 ? 0 : U.parseMoney(sh.val('amt')), method = rest === 0 ? '' : sh.val('method');
      var st = { dir: dir, amount: a, method: method, at: Date.now(), by: S.userName }, ac = rest === 0 ? '' : G.cpt.val(sh, 'account');
      if (ac) st.account = ac;
      G.update('trips', tid, { settle: st });
      G.audit('Frais de voyage réglés', C.route(t) + ' · ' + str(t.driverName) + (dir === 'rien' ? ' · rien à échanger'
        : ' · ' + U.money(a) + ' ' + cur() + ' ' + (dir === 'rendu' ? 'rendus' : 'remboursés') + ' (' + method + ')'));
      ui.toast('Frais réglés');
    });
    G.cpt.wire(rest === 0 ? null : ssh);
  }

  /* Terminer un voyage : tout doit être vérifié et réglé, puis il est verrouillé (finishTrip) */
  function finishTrip(t) {
    var tid = str(t.id), todo = [], fromAdv = 0;
    S.expenses.forEach(function (e) { if (str(e.tripId) !== tid) return; if (C.toCheck(e)) todo.push(e); if (e.fromAdvance === true) fromAdv += num(e.amount); });
    var adv = num(t.advance), settleNeeded = (adv > 0 || fromAdv > 0) && !mapOf(t.settle);
    if (todo.length || settleNeeded) {
      var f = '<p class="fort">Avant de terminer ce voyage, il faut :</p>', rest = adv - fromAdv, drv = dash(str(t.driverName));
      if (todo.length) {
        f += ui.note('✗ ' + todo.length + ' dépense' + (todo.length > 1 ? 's' : '') + ' à vérifier', RED, true);
        if (G.has('depenses')) f += '<button type="button" class="link" data-x="verify">Vérifier et tout valider</button>';
      }
      if (settleNeeded) {
        f += ui.note('✗ Frais du chauffeur non réglés : ' + (rest > 0 ? drv + ' doit rendre ' + G.cash(rest) : rest < 0 ? 'à rembourser ' + G.cash(-rest) + ' à ' + drv : 'à confirmer'), RED, true);
        if (G.has('voyages') && G.has('depenses') && !todo.length) f += '<button type="button" class="link" data-x="settle">Régler les frais maintenant</button>';
        else if (todo.length) f += '<p class="small muted">(à faire après la vérification des dépenses)</p>';
      }
      var sh = ui.sheet('Pas encore possible', f + '<div class="row2"><button type="button" class="btn full" data-close>Fermer</button></div>');
      var bv = sh.body.querySelector('[data-x=verify]'), bs = sh.body.querySelector('[data-x=settle]');
      if (bv) bv.onclick = function () { sh.after = function () { ui.confirm('Valider ' + todo.length + ' saisie(s) ?', 'Vous confirmez avoir vérifié les montants et les reçus.', 'OK', function () { verifyAll(todo); }); }; sh.close(); };
      if (bs) bs.onclick = function () { sh.after = function () { settleDialog(t, rest); }; sh.close(); };
      return;
    }
    var w = 'Vérifié :\n✓ Toutes les dépenses sont vérifiées\n';
    if (adv > 0 || fromAdv > 0) w += '✓ Les frais du chauffeur sont réglés\n';
    var pax = str(t.loadType) === 'voyageurs', price = num(t.price), paid = C.paidForTrip(tid);
    if (!pax && price > 0 && str(t.invoiceNo) === '') w += "⚠ La facture n'est pas encore validée\n";
    if (price - paid > 0) w += '⚠ Le client doit encore ' + G.cash(price - paid) + ' (vous pourrez toujours encaisser)\n';
    w += "\nUne fois terminé, ce voyage ne pourra plus être modifié : ni le prix, ni les frais, ni les dépenses. Il ne pourra être rouvert qu'avec un motif.";
    var done = false;
    var c = ui.sheet('Terminer le voyage ?', '<p>' + esc(w) + '</p><div class="row2"><button type="button" class="btn ghost" data-close>Pas encore</button><button type="button" class="btn" data-ok>Terminer</button></div>', { onClose: function () {
      if (!done) return;
      var now = Date.now(), up = { locked: true, lockedAt: now, lockedBy: S.userName, updatedAt: now };
      if (open(t)) { up.status = 'termine'; up.arrivedAt = now; }
      G.update('trips', tid, up);
      if (open(t)) setTruckStatus(str(t.truckId), 'disponible');
      G.audit('Voyage terminé et verrouillé', C.route(t));
      ui.toast('Voyage terminé');
    } });
    c.body.querySelector('[data-ok]').onclick = function () { done = true; c.close(); };
  }

  /* Rouvrir un voyage terminé, avec un motif gardé dans l'historique (reopenTrip) */
  function reopenTrip(t) {
    ui.askReason('Rouvrir ce voyage ?', C.route(t) + " redeviendra modifiable. Le motif reste dans l'historique du voyage et des actions.", function (reason) {
      var now = Date.now(), log = Array.isArray(t.reopens) ? t.reopens.slice() : [];
      log.push({ at: now, by: S.userName, reason: reason });
      G.update('trips', str(t.id), { locked: false, reopens: log, updatedAt: now });
      G.audit('Voyage rouvert', C.route(t) + ' · motif : ' + reason);
      ui.toast('Voyage rouvert');
    }, 'Rouvrir le voyage');
  }

  /* Annuler un voyage : ses dépenses et ses paiements sont annulés avec lui (cancelTrip) */
  function cancelTrip(t) {
    var tid = str(t.id), done = S.payments.filter(function (p) { return str(p.tripId) === tid; });
    for (var q = 0; q < done.length; q++) if (G.cpt.versedStop(done[q])) return;   /* un de ses paiements est déjà versé à la banque */
    ui.askReason('Annuler ce voyage ?', C.route(t) + ' : ses dépenses et paiements seront annulés avec lui. Le suivi GPS et les preuves restent consultables.', function (reason) {
      var b = G.batch(), tu = G.cancelFields(reason, tid);
      tu.statusBefore = str(t.status); tu.status = 'annule';
      b.update(G.col('trips').doc(tid), tu);
      S.expenses.forEach(function (e) { if (str(e.tripId) === tid) b.update(G.col('expenses').doc(str(e.id)), G.cancelFields(reason, tid)); });
      S.payments.forEach(function (p) { if (str(p.tripId) === tid) b.update(G.col('payments').doc(str(p.id)), G.cancelFields(reason, tid)); });
      b.commit().catch(G.refused('Annulation refusée'));
      if (open(t)) setTruckStatus(str(t.truckId), 'disponible');
      G.audit('Voyage annulé', C.route(t) + ' · ' + U.money(num(t.price)) + ' ' + cur() + ' · motif : ' + reason);
      ui.toast('Voyage annulé');
      if (G.canBack()) G.back(); else G.go('trips/0', true);
    });
  }

  /* ---------- Nouveau voyage et modification (editTrip) ---------- */
  var TXT = { cap: 'sentences' };
  /* Cases du chargement selon le type du véhicule choisi (buildLoadForm) */
  function loadForm(vt, vals) {
    function f(key, label, hint, o) { return ui.field(label, 'load_' + key, vals[key] || '', hint, o); }
    switch (vt) {
      case 'porteur': return f('what', 'Marchandise', 'Ex. Riz, ciment, engrais', TXT) + f('qty', 'Poids (tonnes)', 'Ex. 30', { mode: 'decimal' });
      case 'benne': return f('what', 'Matériau', 'Ex. Sable, gravier, basalte', TXT) + f('qty', 'Poids (tonnes)', 'Ex. 25', { mode: 'decimal' }) + f('rot', 'Nombre de rotations (facultatif)', 'Ex. 4', { mode: 'numeric' });
      case 'conteneur':
        if (!vals.size) vals.size = '40 pieds';
        return f('ref', 'N° du conteneur', 'Ex. MSKU 123456-7', { cap: 'characters' }) + ui.select('Taille', 'load_size', [['20 pieds', '20 pieds'], ['40 pieds', '40 pieds']], vals.size) + f('what', 'Marchandise (facultatif)', 'Ex. Riz', TXT);
      case 'voyageurs':
        return f('pax', 'Nombre de passagers', 'Ex. 32', { mode: 'numeric' }) + ui.moneyField('Prix de la place (' + cur() + ')', 'load_seat', U.parseMoney(vals.seat || ''), C.exMoney(5000)) + '<p class="fort pos" data-recette></p>';
      case 'citerne': return f('what', 'Produit', 'Ex. Gasoil, eau, gaz', TXT) + f('qty', 'Quantité (litres)', 'Ex. 30 000', { mode: 'numeric' });
      case 'livraison': return f('parcels', 'Nombre de colis', 'Ex. 12', { mode: 'numeric' }) + f('address', 'Adresse de livraison', C.ex(C.X.MARKET), TXT) + f('what', 'Contenu (facultatif)', 'Ex. Cartons de lait', TXT);
      case 'frigo': return f('what', 'Marchandise', 'Ex. Poisson, viande', TXT) + f('qty', 'Poids (tonnes)', 'Ex. 10', { mode: 'decimal' }) + f('temp', 'Température (°C)', 'Ex. -18', { mode: 'numeric' });
      default: return f('what', 'Chargement', 'Ex. Ciment 30 tonnes', TXT);
    }
  }
  var LOAD_KEYS = ['what', 'qty', 'rot', 'ref', 'size', 'pax', 'seat', 'parcels', 'address', 'temp'];
  function dayValue(ms) { var d = new Date(ms); function p(n) { return n < 10 ? '0' + n : '' + n; } return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }

  function editTrip(t) {
    if (t && C.isLocked(t)) { ui.alert('Voyage terminé', 'Ce voyage est terminé et verrouillé : il ne peut plus être modifié.'); return; }
    if (t && str(t.invoiceNo) !== '') {
      ui.alert('Facture validée', 'Ce voyage a la facture ' + str(t.invoiceNo) + ". Une facture validée ne se modifie plus.\n\nPour corriger une erreur : ouvrez la facture, puis « Annuler par un avoir ». Le voyage redeviendra modifiable.");
      return;
    }
    var isNew = !t, legacyClient = t ? str(t.client) : '', depart0 = t ? num(t.departAt) : Date.now();
    var loadVals = {}, lo = t ? t.load : null;
    if (mapOf(lo)) Object.keys(lo).forEach(function (k) { loadVals[k] = String(lo[k]); });
    else if (t) loadVals.what = str(t.cargo);
    function byName(list, field) { return list.slice().sort(function (x, y) { return str(x[field]).localeCompare(str(y[field]), undefined, { sensitivity: 'base' }); }); }
    var clients = byName(S.clients, 'name'), trucks = byName(S.trucks, 'plate'), drivers = byName(S.drivers, 'name'), pm = C.payMethods();
    var h = ui.field('Départ', 'from', t ? str(t.from) : '', C.ex(C.X.CITY), { cap: 'words' }) + ui.field('Destination', 'to', t ? str(t.to) : '', C.ex(C.X.DEST), { cap: 'words' });
    h += '<div data-box="client">' + ui.select('Client', 'client', [['', legacyClient === '' ? 'Choisir un client' : legacyClient]].concat(G.editClient ? [['+', '+ Nouveau client']] : [], clients.map(function (c) { return [str(c.id), str(c.name)]; })), t ? str(t.clientId) : '') + '</div>';
    h += ui.select('Véhicule', 'truck', [['', 'Choisir un véhicule']].concat(trucks.map(function (x) { return [str(x.id), str(x.plate)]; })), t ? str(t.truckId) : '');
    h += ui.select('Chauffeur', 'driver', [['', 'Choisir un chauffeur']].concat(drivers.map(function (x) { return [str(x.id), str(x.name)]; })), t ? str(t.driverId) : '');
    h += '<div data-box="load"></div>';
    h += ui.moneyField('Prix du transport (' + cur() + ')', 'price', t ? num(t.price) : 0, C.exMoney(850000));
    if (isNew) h += '<div data-box="dep">' + ui.moneyField('Acompte versé par le client (' + cur() + ')', 'deposit', 0, '0') + '</div>' + ui.select("Mode de paiement de l'acompte", 'depMethod', pm.map(function (m) { return [m, m]; }), pm[0]) + G.cpt.field('depAcc', 'depMethod', 1);
    h += ui.moneyField('Frais de voyage remis au chauffeur (' + cur() + ')', 'advance', t ? num(t.advance) : 0, '0');
    if (G.cpt.on()) h += '<div data-box="advAcc" hidden>' + G.cpt.spend('advAcc', t ? G.cpt.advAcc(t) : '', 'Ces frais sortent de quel compte') + '</div>';
    h += ui.moneyField('Carburant autorisé pour ce voyage (litres, facultatif)', 'fuelAl', t ? num(t.fuelAllowedL) : 0, 'Ex. 150');
    h += ui.field('Date de départ', 'depart', dayValue(depart0), '', { type: 'date' });

    var sh = ui.form(isNew ? 'Nouveau voyage' : 'Modifier le voyage', h, 'Enregistrer', function (sh) {
      var a = sh.val('from'), b = sh.val('to');
      if (a === '' || b === '') { ui.toast('Indiquez le départ et la destination.'); return false; }
      var d0 = new Date(depart0), dv = sh.val('depart').split('-'), depart = depart0;
      if (dv.length === 3 && +dv[0] > 1990) { d0.setFullYear(+dv[0], +dv[1] - 1, +dv[2]); depart = d0.getTime(); }
      if (C.isClosed(depart)) { ui.toast('Ce mois est clôturé : choisissez une autre date de départ.'); return false; }
      var m = {}, k;
      if (t) for (k in t) if (Object.prototype.hasOwnProperty.call(t, k) && k !== 'id') m[k] = t[k];
      m.from = a; m.to = b;
      var selCl = find(S.clients, sh.val('client'));
      m.clientId = selCl ? str(selCl.id) : '';
      m.client = selCl ? str(selCl.name) : legacyClient;
      readLoad();
      var load = {};
      shown.forEach(function (key) { var v = (loadVals[key] || '').trim(); if (v !== '') load[key] = v; });
      m.load = load; m.loadType = loadType;
      var pax = loadType === 'voyageurs';
      if (pax) { m.clientId = ''; m.client = ''; }
      m.cargo = C.cargoText(loadType, load);
      m.price = U.parseMoney(sh.val('price'));
      m.advance = U.parseMoney(sh.val('advance'));
      if (G.cpt.on() && m.advance > (t ? num(t.advance) : 0) && sh.val('advAcc') === '') { ui.toast('Dites de quel compte sortent les frais de voyage.'); return false; }
      var parts = G.cpt.advNew(t, m.advance, G.cpt.val(sh, 'advAcc'));
      if (parts) m.advParts = parts;
      m.fuelAllowedL = Math.max(0, U.parseMoney(sh.val('fuelAl')));
      m.departAt = depart;
      var tr = find(S.trucks, sh.val('truck')), dr = find(S.drivers, sh.val('driver')), oldTruck = t ? str(t.truckId) : '';
      m.truckId = tr ? str(tr.id) : ''; m.truckPlate = tr ? str(tr.plate) : '';
      m.driverId = dr ? str(dr.id) : ''; m.driverName = dr ? str(dr.name) : '';
      if (isNew) { m.status = 'en_cours'; m.createdAt = Date.now(); m.driverArrivedAt = 0; }
      var ref;
      if (isNew) { ref = G.save('trips', null, m); if (!ref) return false; fresh[ref.id] = Date.now(); }
      else {
        /* Modification : seules les cases changées partent, pour ne pas écraser la position que le chauffeur envoie au même moment. */
        var up = {}, n = 0;
        for (k in m) if (Object.prototype.hasOwnProperty.call(m, k) && JSON.stringify(m[k]) !== JSON.stringify(t[k])) { up[k] = m[k]; n++; }
        if (n) G.update('trips', str(t.id), up, 'Enregistrement refusé');
        ref = { id: str(t.id) };
      }
      if (str(m.status) === 'en_cours') {
        if (oldTruck !== '' && oldTruck !== str(m.truckId)) setTruckStatus(oldTruck, 'disponible');
        if (tr) setTruckStatus(str(tr.id), 'en_route');
      }
      var depMethod = isNew ? sh.val('depMethod') : pm[0];
      var dep = pax || !isNew ? 0 : U.parseMoney(sh.val('deposit'));
      var depA = isNew ? G.cpt.val(sh, 'depAcc') : '', ax = depA ? { account: depA } : {};
      if (pax) syncPassengerCash(ref.id, num(m.price), depMethod, m, ax);
      if (dep > 0) G.save('payments', null, Object.assign(ax, { amount: dep, method: depMethod, note: 'Acompte', date: Date.now(), tripId: ref.id, clientId: str(m.clientId), clientName: str(m.client), createdAt: Date.now(), byName: S.userName }));
      if (!isNew && str(m.clientId) !== '') syncPaymentsClient(ref.id, str(m.clientId), str(m.client));
      G.audit(isNew ? 'Voyage créé' : open(t) ? 'Voyage modifié' : 'Voyage clôturé modifié',
        a + ' – ' + b + ' · ' + U.money(num(m.price)) + ' ' + cur() + (!isNew && num(t.price) !== num(m.price) ? ' (avant : ' + U.money(num(t.price)) + ' ' + cur() + ')' : ''));
      return isNew ? function () { G.go('trip/' + ref.id); } : true;
    });
    if (!sh) return;
    G.cpt.wire(sh);
    var F = sh.form, E = F.elements, box = F.querySelector('[data-box=load]'), loadType = '', shown = [];
    /* « Ces frais sortent de quel compte » : seulement quand on remet de l'argent en plus au chauffeur */
    var ab = F.querySelector('[data-box=advAcc]');
    if (ab) { var advSee = function () { ab.hidden = U.parseMoney(E.advance.value) <= (t ? num(t.advance) : 0); }; E.advance.addEventListener('input', advSee); advSee(); }
    function readLoad() { shown.forEach(function (key) { var e = E['load_' + key]; if (e) loadVals[key] = e.value; }); }
    function recette() {
      var out = F.querySelector('[data-recette]'); if (!out) return;
      var n = U.parseMoney(E.load_pax.value), pr = U.parseMoney(E.load_seat.value);
      if (n > 0 && pr > 0) { out.textContent = 'Recette : ' + n + ' × ' + U.money(pr) + ' = ' + G.cash(n * pr); E.price.value = U.money(n * pr).replace(/\u00a0/g, ' '); }
      else out.textContent = '';
    }
    function build() {
      readLoad();
      var tr = find(S.trucks, E.truck.value);
      loadType = tr ? C.loadKind(C.vtypeOf(tr)) : '';
      box.innerHTML = loadForm(loadType, loadVals);
      shown = LOAD_KEYS.filter(function (key) { return !!E['load_' + key]; });
      var pax = loadType === 'voyageurs';
      F.querySelector('[data-box=client]').hidden = pax;
      var dep = F.querySelector('[data-box=dep]');
      if (dep) { dep.hidden = pax; E.depMethod.parentNode.querySelector('span').textContent = pax ? 'Recette des places encaissée en :' : "Mode de paiement de l'acompte"; }
      if (pax) { E.load_pax.oninput = recette; E.load_seat.addEventListener('input', recette); var n0 = U.parseMoney(E.load_pax.value), p0 = U.parseMoney(E.load_seat.value); if (n0 > 0 && p0 > 0) F.querySelector('[data-recette]').textContent = 'Recette : ' + n0 + ' × ' + U.money(p0) + ' = ' + G.cash(n0 * p0); }
    }
    E.truck.onchange = function () {
      var tr = find(S.trucks, E.truck.value);
      if (tr && str(tr.driverId) !== '' && E.driver.value === '') E.driver.value = str(tr.driverId);
      build();
    };
    E.client.onchange = function () {
      if (E.client.value !== '+' || !G.editClient) return;
      E.client.value = '';
      G.editClient(null, function (id, name) {
        var c = find(S.clients, id), o = document.createElement('option');
        o.value = id; o.textContent = name || (c ? str(c.name) : '…'); E.client.appendChild(o); E.client.value = id;
      });
    };
    build();
  }
  G.editTrip = editTrip;
  G.common.tripNew = function () { editTrip(null); };
  /* Adresse « trip-new » (étape « Créez votre premier voyage ») : la liste, puis la fiche à remplir */
  G.views['trip-new'] = function (ctx) {
    ctx.head({ title: 'Voyages' });
    setTimeout(function () { G.go('trips/0', true); if (G.has('voyages') && !G.is.viewer()) editTrip(null); }, 0);
    return '';
  };

  /* Voyageurs : la recette des places (passagers × prix) est encaissée toute seule (syncPassengerCash) */
  function syncPassengerCash(tripId, amount, method, trip, ax) {
    var auto = null, now = Date.now();
    S.payments.forEach(function (p) { if (str(p.tripId) === tripId && p.auto === true) auto = p; });
    if (auto) {
      if (num(auto.amount) === amount) return;
      G.update('payments', str(auto.id), { amount: amount, updatedAt: now }, 'Encaissement non mis à jour');
      G.audit('Recette passagers corrigée', C.route(trip) + ' · ' + G.cash(amount));
      return;
    }
    if (amount <= 0) return;
    G.save('payments', null, Object.assign({ amount: amount, method: method, note: 'Recette passagers', auto: true, date: now, tripId: tripId, clientId: '', clientName: 'Passagers', createdAt: now, byName: S.userName }, ax || {}));
    G.audit('Recette passagers encaissée', C.route(trip) + ' · ' + G.cash(amount) + ' (' + method + ')');
  }
  /* Le client du voyage change : ses paiements le suivent (syncPaymentsClient) */
  function syncPaymentsClient(tid, clientId, name) {
    S.payments.forEach(function (p) {
      if (str(p.tripId) !== tid || str(p.clientId) === clientId) return;
      G.col('payments').doc(str(p.id)).update({ clientId: clientId, clientName: name, updatedAt: Date.now() }).catch(function () { });
    });
  }
})();
