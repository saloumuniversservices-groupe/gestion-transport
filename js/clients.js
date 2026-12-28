/* Gestion Transport Pro — Clients, créances, paiements et factures.
   Repris de MainActivity.java (renderClients, renderInvoices, renderClient, renderInvoice, editClient, editPayment, attachClient,
   remindClient, requestPayment, validateInvoice, avoirInvoice, shareInvoice…), avec les mêmes mots et les mêmes cases.
   Une facture validée reçoit son numéro dans counters/FAC-<année> (lu et écrit d'un seul geste) ; elle ne s'efface pas : elle s'annule par un avoir. */
(function () {
  'use strict';
  var G = window.GTP, S = G.S, U = window.GTP_U, IC = window.GTP_IC, I = window.GTP_I18N, C = G.calc, ui = G.ui, PAYS = window.GTP_PAYS, D = G.docs;
  var esc = U.esc, str = U.str, num = U.num, find = U.find, dash = U.dash;
  var BLUE = '#1E3A8A', BLUE_BG = '#EFF6FF', GREEN = '#047857', GREEN_BG = '#ECFDF5', RED = '#B91C1C', RED_BG = '#FEE2E2', ORANGE = '#92400E', GREY = '#4B5563', INK = '#111827', DGREEN = '#065F46';
  function cur() { return G.cur(); }
  function cash(v) { return U.money(v) + ' ' + cur(); }
  function plain(s) { return String(s).replace(/\u00a0/g, ' '); }
  function copyOf(m) { var o = {}, k; for (k in m) if (Object.prototype.hasOwnProperty.call(m, k) && k !== 'id') o[k] = m[k]; return o; }
  function canWrite() { return G.has('clients') && !G.is.viewer(); }
  function needOnline(what) {
    if (navigator.onLine !== false) return true;
    ui.alert('Pas de réseau', what + " a besoin d'Internet. Réessayez quand le réseau revient.");
    return false;
  }
  function canCancelPayment(p) { return !G.is.viewer() && !C.isClosed(num(p.date)) && G.has('clients') && G.has('supprimer'); }
  function periodStart(period) {
    var k = new Date(U.startOfDay(Date.now()));
    if (period === 1) { while (k.getDay() !== 1) k.setDate(k.getDate() - 1); }
    else if (period === 2) k.setDate(1);
    else if (period === 3) { k.setMonth(0); k.setDate(1); }
    return k.getTime();
  }

  /* Ligne d'une facture, comme dans Gestion SU : la date et le numéro, puis le client, le total, l'état et ce qui reste dû */
  function invRow(t, noClient) {
    var price = num(t.price), paid = Math.min(price, C.paidForTrip(str(t.id))), rest = price - paid;
    return '<button type="button" class="item fac" data-go="invoice/' + esc(str(t.id)) + '">' + ui.badge('receipt', BLUE, BLUE_BG, 36) + '<span class="grow"><b><span class="f-d" data-notr>' + esc(U.date(D.invoiceDate(t))) + '</span> ' + esc(str(t.invoiceNo)) + '</b><span>' +
      esc((noClient ? '' : dash(str(t.client)) + ' · ') + C.route(t) + (C.isArchived(t) ? ' · archivé' : '')) + '</span>' + (rest > 0 ? '<span class="neg fort">' + esc('Dû ' + U.money(rest)) + '</span>' : '') + '</span>' +
      '<span class="val">' + esc(U.money(price)) + '</span>' + G.payPill(price, paid) + IC('chevron', 18, 'chev') + '</button>';
  }
  G.invRow = invRow;
  /* ---------- Clients : Liste, Créances, Factures ---------- */
  var invShown = [], invPeriod = 4, invStatus = 0;   /* la page s'ouvre sur « Tout » : sur « Semaine » elle paraissait vide (v19) */
  function invoicesBody(q) {
    var h = ui.filters([['Période', ui.chips(["Aujourd'hui", 'Semaine', 'Mois', 'Année', 'Tout'], invPeriod, 'invPeriod')], ['État', ui.chips(['Toutes', 'Payées', 'Partielles', 'Impayées'], invStatus, 'invStatus')]]);
    var from = invPeriod === 4 ? 0 : periodStart(invPeriod), l = [], billed = 0, cashed = 0, rows = [];
    S.trips.forEach(function (t) {
      if (str(t.invoiceNo) === '' || D.invoiceDate(t) < from) return;
      var price = num(t.price), paid = Math.min(price, C.paidForTrip(str(t.id))), st = paid >= price && price > 0 ? 1 : paid > 0 ? 2 : 3;
      if (invStatus !== 0 && invStatus !== st) return;
      l.push(t); billed += price; cashed += paid;
    });
    l.sort(function (a, b) { return str(a.invoiceNo) < str(b.invoiceNo) ? 1 : str(a.invoiceNo) > str(b.invoiceNo) ? -1 : 0; });
    /* Les trois cases en haut, comme les autres pages (v41 ; avant : trois lignes sous les filtres). Elles suivent la période et l'état choisis. */
    invShown = l;
    var top = ui.band([['Facturé · ' + cur(), U.money(billed), '', 'f'], ['Encaissé · ' + cur(), U.money(cashed), '#86EFAC', 'e'], ['Reste à encaisser · ' + cur(), U.money(billed - cashed), billed - cashed > 0 ? '#FCA5A5' : '#86EFAC', 'r']]);
    l.forEach(function (t) {
      var price = num(t.price), paid = C.paidForTrip(str(t.id));
      if (!U.found(q, str(t.invoiceNo) + ' ' + str(t.client) + ' ' + C.route(t) + ' ' + U.date(D.invoiceDate(t)))) return;
      rows.push(invRow(t));
    });
    if (invStatus === 0) S.trips.forEach(function (t) {
      D.avoirsOf(t).forEach(function (a) {
        var ia = num(a.invoiceAt) > 0 ? num(a.invoiceAt) : num(a.at);
        if (ia < from || !U.found(q, str(a.invoiceNo) + ' ' + str(a.avoirNo) + ' ' + str(t.client) + ' ' + C.route(t))) return;
        rows.push('<button type="button" class="item annule" data-go="trip/' + esc(str(t.id)) + '">' + ui.badge('receipt', RED, ui.tint(RED, 0.88), 36) + '<span class="grow"><b class="barree">' + esc(str(a.invoiceNo)) + '</b><span class="neg">' +
          esc("Annulée par l'avoir " + str(a.avoirNo) + ' le ' + U.date(num(a.at)) + ' · ' + str(a.reason)) + '</span></span><span class="val barree">' + esc(U.money(num(a.amount))) + '</span>' + ui.pill('Annulée', '#FEE2E2', RED) + IC('chevron', 18, 'chev') + '</button>');
      });
    });
    return { top: top, body: h + (rows.length ? ui.box(rows, ui.th('Date et numéro', 'Client et trajet', { badge: 36, val: 'Montant', pill: 'État' }))
      : '<div class="card"><p class="muted">' + (q.trim() === '' ? 'Aucune facture pour ces filtres. Une facture se valide depuis un voyage, avec « Valider la facture ».' : 'Aucune facture ne correspond à la recherche.') + '</p></div>') };
  }

  /* L'onglet « Factures », montré aussi dans la Comptabilité (renderInvoices) */
  G.invoicesArea = function (ctx) {
    ctx.on('invPeriod', function (a) { invPeriod = +a.getAttribute('data-arg'); ui.areaRefresh('inv'); });
    ctx.on('invStatus', function (a) { invStatus = +a.getAttribute('data-arg'); ui.areaRefresh('inv'); });
    ctx.on('stat', function (a) {
      var k = a.getAttribute('data-arg'), s = 0, L = [];
      invShown.forEach(function (t) {
        var price = num(t.price), paid = Math.min(price, C.paidForTrip(str(t.id))), v = k === 'f' ? price : k === 'e' ? paid : price - paid;
        s += v; if (v > 0) L.push([U.date(D.invoiceDate(t)) + ' · ' + str(t.invoiceNo) + ' · ' + C.route(t), cash(v), k === 'r' ? RED : k === 'e' ? GREEN : '', 'invoice/' + str(t.id), str(t.client) !== '' ? str(t.client) : 'Sans client', v]);
      });
      ui.detail(k === 'f' ? 'Facturé' : k === 'e' ? 'Encaissé' : 'Reste à encaisser', cash(s), k === 'e' || s === 0 ? GREEN : k === 'r' ? RED : '', L, k === 'f' ? 'Le montant de chaque facture de la liste.' : k === 'e' ? 'Ce qui est déjà payé sur chaque facture de la liste.' : 'Ce qui reste à payer sur chaque facture de la liste.');
    });
    return ui.searchArea('inv', 'Chercher une facture (numéro, client, ville)', invoicesBody);
  };

  /* Factures : une rubrique à part (le propriétaire, 26/12/2026 : « séparer les factures ») ; les anciennes adresses clients/2 et compta/1 l'ouvrent aussi */
  G.views.invoices = function (ctx) {
    var n = 0; S.trips.forEach(function (t) { if (str(t.invoiceNo) !== '') n++; });
    ctx.head({ title: 'Factures', sub: n + ' facture' + (n > 1 ? 's' : '') });
    return G.invoicesArea(ctx);
  };
  G.views.clients = function (ctx) {
    var tab = parseInt(ctx.arg, 10) || 0; if (tab < 0 || tab > 2) tab = 0;
    if (tab === 2) return G.views.invoices(ctx);
    G.tabs.clients = tab;
    ctx.head({ title: 'Clients', sub: S.clients.length + ' client' + (S.clients.length > 1 ? 's' : '') + ' · ' + cash(C.receivables()) + ' à encaisser', action: G.has('clients') ? { label: '+ Client', act: 'clientNew' } : null });
    ctx.on('clientNew', function () { editClient(null, null); });
    ctx.on('remindAll', function () { remindAll(); });
    ctx.on('attach', function (a) { var t = find(S.trips, a.getAttribute('data-arg')); if (t) attachClient(t); });
    ctx.on('invPeriod', function (a) { invPeriod = +a.getAttribute('data-arg'); ui.areaRefresh('inv'); });
    ctx.on('invStatus', function (a) { invStatus = +a.getAttribute('data-arg'); ui.areaRefresh('inv'); });
    var h = ui.tabs(['Liste des clients', 'Créances'], tab, 'clients'), sans = '';
    var orphan = C.unlinkedTrips();
    if (orphan.length && tab === 1) {
      var sum = 0, oc = '';
      orphan.forEach(function (t) { sum += num(t.price) - C.paidForTrip(str(t.id)); });
      oc += '<p class="small muted">' + esc(cash(sum) + ' à encaisser sur des voyages rattachés à aucun client.') + '</p><div class="list plat">';
      orphan.forEach(function (t) {
        var rest = num(t.price) - C.paidForTrip(str(t.id));
        oc += '<div class="item"><button type="button" class="grow nu" data-go="trip/' + esc(str(t.id)) + '"><b>' + esc(C.route(t)) + '</b><span class="neg fort">' + esc(U.date(num(t.departAt)) + ' · reste ' + U.money(rest)) + '</span></button>' +
          (C.canEditTrip(t) ? ui.link('Rattacher', 'attach', str(t.id)) : '') + '</div>';
      });
      sans = ui.section('Voyages sans client', 'warning', ORANGE, oc + '</div>');   /* montré après la liste des clients qui doivent */
    }
    if (orphan.length && tab === 0) h += ui.notice('warning', orphan.length + (orphan.length > 1 ? ' voyages sans client' : ' voyage sans client'), 'Voir', 'data-go="clients/1"');
    if (!S.clients.length) return h + sans + '<div class="card"><p class="muted">Ajoutez vos clients pour suivre ce qu\'ils vous doivent et leur envoyer des factures.</p></div>';
    var l = S.clients.slice(), bals = {};
    l.forEach(function (c) { bals[str(c.id)] = C.clientBalance(str(c.id)); });
    if (tab === 0) l.sort(function (a, b) { return str(a.name).localeCompare(str(b.name), undefined, { sensitivity: 'base' }); });
    else l.sort(function (a, b) { return bals[str(b.id)][2] - bals[str(a.id)][2]; });
    /* Liste : trois cases en haut, facturé, payé, reste (v19) */
    if (tab === 0) {
      var tf = 0, tp = 0, trr = 0;
      l.forEach(function (c) { var b = bals[str(c.id)]; tf += b[0]; tp += b[1]; trr += Math.max(0, b[2]); });
      h += ui.band([['Facturé · ' + cur(), U.money(tf), '', 'f'], ['Payé · ' + cur(), U.money(tp), '#86EFAC', 'p'], ['Reste · ' + cur(), U.money(trr), trr > 0 ? '#FCA5A5' : '#86EFAC', 'r']]);
      /* Chaque case se touche et montre son détail, client par client (v26) */
      ctx.on('stat', function (a) {
        /* Comme toutes les fenêtres de détail (v37) : une ligne par client (son nom et son total) ; touchée, elle montre ses voyages ou ses paiements */
        var k = a.getAttribute('data-arg'), L = [], nm = {}, gt = {}, seen = {};
        l.forEach(function (c) { nm[str(c.id)] = str(c.name); });
        if (k === 'p') {
          S.payments.slice().sort(function (x, y) { return num(y.date) - num(x.date); }).forEach(function (p) {
            var n = nm[str(p.clientId)], t = find(S.trips, str(p.tripId)); if (n == null) return;
            L.push([U.date(num(p.date)) + ' · ' + dash(str(p.method)) + (t ? ' · ' + C.route(t) : ''), '+' + cash(num(p.amount)), GREEN, t ? 'trip/' + str(t.id) : 'client/' + str(p.clientId), n, num(p.amount), num(p.date)]);
          });
          ui.detail('Payé', cash(tp), GREEN, L, 'Ce que chaque client a déjà payé.', { per: 1 });
        } else if (k === 'f') {
          C.sortedTrips().forEach(function (t) {
            var n = nm[str(t.clientId)]; if (n == null) return;
            L.push([U.date(num(t.departAt)) + ' · ' + (str(t.invoiceNo) === '' ? '' : str(t.invoiceNo) + ' · ') + C.route(t), cash(num(t.price)), '', 'trip/' + str(t.id), n, num(t.price), num(t.departAt)]);
          });
          ui.detail('Facturé', cash(tf), '', L, 'Le prix des voyages de chaque client.', { per: 1 });
        } else {
          l.forEach(function (c) { var b = bals[str(c.id)][2]; if (b > 0) gt[str(c.name)] = (gt[str(c.name)] || 0) + b; });
          C.sortedTrips().forEach(function (t) {
            var n = nm[str(t.clientId)], rest = num(t.price) - C.paidForTrip(str(t.id)); if (n == null || !(n in gt) || rest <= 0) return;
            seen[n] = 1; L.push([U.date(num(t.departAt)) + ' · ' + (str(t.invoiceNo) === '' ? '' : str(t.invoiceNo) + ' · ') + C.route(t), cash(rest), RED, 'trip/' + str(t.id), n, rest, num(t.departAt)]);
          });
          l.forEach(function (c) { var n = str(c.name); if ((n in gt) && !seen[n]) { seen[n] = 1; L.push(['Voir la fiche du client', cash(gt[n]), RED, 'client/' + str(c.id), n, gt[n], 0]); } });
          ui.detail('Reste', cash(trr), trr > 0 ? RED : GREEN, L, 'Ce que chaque client doit encore.', { groupTotal: gt });
        }
      });
    }
    if (tab === 1) {
      /* Les mêmes cases qu'ailleurs (v41) : tout ce qui est à encaisser, ce que doivent les clients, et les voyages sans client */
      var due = C.receivables(), dl = l.filter(function (c) { return bals[str(c.id)][2] > 0; }), ds = 0, os = 0;
      dl.forEach(function (c) { ds += bals[str(c.id)][2]; });
      orphan.forEach(function (t) { os += num(t.price) - C.paidForTrip(str(t.id)); });
      var LC = dl.map(function (c) { return [str(c.name), cash(bals[str(c.id)][2]), RED, 'client/' + str(c.id)]; });
      var LO = orphan.map(function (t) { return [U.date(num(t.departAt)) + ' · ' + C.route(t), cash(num(t.price) - C.paidForTrip(str(t.id))), RED, 'trip/' + str(t.id)]; });
      h += ui.band([['Total à encaisser · ' + cur(), U.money(due), due > 0 ? '#FCA5A5' : '#86EFAC', 't'], ['Clients qui doivent', String(dl.length), '', 'c'], ['Voyages sans client · ' + cur(), U.money(os), os > 0 ? '#FCD34D' : '#86EFAC', 'o']]);
      ctx.on('stat', function (a) {
        var k = a.getAttribute('data-arg');
        if (k === 't') ui.detail('Total à encaisser', cash(due), due > 0 ? RED : GREEN, LC.concat(LO), 'Ce que chaque client doit encore, et les voyages sans client.');
        else if (k === 'c') ui.detail('Clients qui doivent', cash(ds), ds > 0 ? RED : GREEN, LC, 'Ce que chaque client doit encore.');
        else ui.detail('Voyages sans client', cash(os), os > 0 ? RED : GREEN, LO, 'Rattachez ces voyages à un client, en bas de cette page.');
      });
      if (due > 0) h += '<button type="button" class="btn full orange sous" data-act="remindAll">Relancer tous les clients qui doivent</button>';
    }
    var rows = [];
    l.forEach(function (cl) {
      var id = str(cl.id), bal = bals[id], nt = 0;
      if (tab === 1 && bal[2] <= 0) return;
      var lastT = 0, oldDue = 0, lastP = 0;
      S.trips.forEach(function (t) {
        if (str(t.clientId) !== id) return; nt++;
        var dt = num(t.departAt); if (dt > lastT) lastT = dt;
        if (num(t.price) - C.paidForTrip(str(t.id)) > 0 && dt > 0 && (oldDue === 0 || dt < oldDue)) oldDue = dt;
      });
      S.payments.forEach(function (p) { if (str(p.clientId) === id && p.cancelled !== true && num(p.date) > lastP) lastP = num(p.date); });
      var plus = (lastT > 0 ? 'Dernier voyage : ' + U.date(lastT) : '') + (lastP > 0 ? (lastT > 0 ? ' · ' : '') + 'dernier paiement : ' + U.date(lastP) : '');
      var late = bal[2] > 0 && oldDue > 0 ? Math.max(0, Math.floor((Date.now() - oldDue) / 86400000)) : -1;
      rows.push('<button type="button" class="item" data-go="client/' + esc(id) + '" data-k="' + esc(str(cl.name) + ' ' + str(cl.phone) + ' ' + str(cl.address)) + '">' + ui.badge('box', BLUE, BLUE_BG, 36) +
        '<span class="grow"><b>' + esc(str(cl.name)) + '</b><span>' + esc(nt + ' voyage' + (nt > 1 ? 's' : '') + ' · ' + dash(str(cl.phone))) + '</span>' + (plus ? '<span>' + esc(plus) + '</span>' : '') +
        (late >= 0 ? '<span class="neg fort">' + esc('Doit depuis ' + late + ' jour(s)') + '</span>' : '') + '</span>' +
        (bal[2] > 0 ? ui.pill('Doit ' + U.money(bal[2]), RED_BG, '#991B1B') : ui.pill('À jour', GREEN_BG, DGREEN)) + IC('chevron', 18, 'chev') + '</button>');
    });
    if (rows.length) h += ui.search('Chercher un client (nom, téléphone)', rows.length) + ui.box(rows, ui.th('Client', 'Voyages, téléphone et dernier paiement', { badge: 36, pill: 'État' }));
    if (tab === 1 && !rows.length && !orphan.length) h += '<div class="card"><p class="note fort pos">Aucune créance : tous les clients sont à jour.</p></div>';
    return h + sans;
  };

  /* ---------- La fiche d'un client ---------- */
  G.views.client = function (ctx) {
    var cl = find(S.clients, ctx.arg);
    if (!cl) { ctx.head({ title: 'Client', back: true }); return '<div class="card"><p class="muted">Ce client est introuvable.</p></div>'; }
    var id = str(cl.id), bal = C.clientBalance(id), cc = D.clientCountry(cl);
    I.need(D.clientLang(cl));   /* sa langue est prête avant qu'on touche « Relancer » */
    ctx.head({ title: str(cl.name), sub: (str(cl.phone) === '' ? '' : str(cl.phone) + ' · ') + PAYS.flag(cc ? cc[0] : '') + ' ' + I.nameOf(D.clientLang(cl)), back: true });
    ctx.on('edit', function () { editClient(cl, null); });
    ctx.on('remind', function () { remindClient(cl); });
    ctx.on('pay', function () { editPayment(null, '', id); });
    var h = '<div class="tete"><div class="stats">' + ui.kpi('Facturé · ' + cur(), U.money(bal[0]), '', 'f') + ui.kpi('Payé · ' + cur(), U.money(bal[1]), '#86EFAC', 'p') +
      ui.kpi('Reste · ' + cur(), U.money(Math.max(0, bal[2])), bal[2] > 0 ? '#FCA5A5' : '#86EFAC', 'r') + '</div></div>';
    ctx.on('stat', function (a) {
      var k = a.getAttribute('data-arg'), L = [];
      if (k === 'p') {
        S.payments.filter(function (p) { return str(p.clientId) === id && p.cancelled !== true; }).sort(function (x, y) { return num(y.date) - num(x.date); })
          .forEach(function (p) { var t = find(S.trips, str(p.tripId)); L.push([U.date(num(p.date)) + ' · ' + dash(str(p.method)) + (t ? ' · ' + C.route(t) : ''), '+' + cash(num(p.amount)), GREEN, t ? 'trip/' + str(t.id) : '', '', num(p.amount), num(p.date)]); });
        ui.detail('Payé', cash(bal[1]), GREEN, L, 'Chaque paiement reçu de ce client, le plus récent en haut.', { per: 1 });
        return;
      }
      C.sortedTrips().forEach(function (t) {
        if (str(t.clientId) !== id) return;
        var price = num(t.price), rest = price - C.paidForTrip(str(t.id));
        if (k === 'r') { if (rest > 0) L.push([U.date(num(t.departAt)) + ' · ' + (str(t.invoiceNo) === '' ? '' : str(t.invoiceNo) + ' · ') + C.route(t), cash(rest), RED, 'trip/' + str(t.id)]); }
        else L.push([U.date(num(t.departAt)) + ' · ' + (str(t.invoiceNo) === '' ? '' : str(t.invoiceNo) + ' · ') + C.route(t), cash(price), '', 'trip/' + str(t.id), '', price, num(t.departAt)]);
      });
      if (k === 'r') ui.detail('Reste', cash(Math.max(0, bal[2])), bal[2] > 0 ? RED : GREEN, L, 'Ce qui reste à payer, voyage par voyage.');
      else ui.detail('Facturé', cash(bal[0]), '', L, 'Le prix de chaque voyage de ce client.', { per: 1 });
    });
    var acts = '';
    if (str(cl.phone) !== '') {
      acts += '<a class="btn ghost" href="tel:' + esc(str(cl.phone).replace(/[^0-9+]/g, '')) + '">Appeler</a>';
      if (bal[2] > 0) acts += '<button type="button" class="btn orange" data-act="remind">Relancer</button>';
    }
    if (G.has('clients')) acts += bal[2] > 0 ? (G.is.viewer() ? '' : '<button type="button" class="btn vert" data-act="pay">+ Paiement</button>') : '<span class="fait">✓ Tout est payé</span>';
    h += ui.fiche({ icon: 'box', color: BLUE, title: 'Fiche du client', sub: [str(cl.phone), str(cl.address)].filter(Boolean).join(' · '), act: G.has('clients') && !G.is.viewer() ? 'edit' : '', label: 'Modifier le client',
      rows: ui.kv('Nom', str(cl.name)) + ui.kv('Téléphone', dash(str(cl.phone))) + ui.kv('Adresse', dash(str(cl.address))) + ui.kv('NINEA', dash(str(cl.ninea))) +
        ui.kv('Pays du client', cc ? PAYS.flag(cc[0]) + ' ' + PAYS.name(cc) : '—') + ui.kv('Langue du client', I.nameOf(D.clientLang(cl))) });
    if (acts) h += '<div class="row2 sous">' + acts + '</div>';
    var tr = '', n = 0, fac = [];
    S.trips.forEach(function (t) { if (str(t.clientId) === id && str(t.invoiceNo) !== '') fac.push(t); });
    fac.sort(function (x, y) { return D.invoiceDate(y) - D.invoiceDate(x) || (str(x.invoiceNo) < str(y.invoiceNo) ? 1 : -1); });
    C.sortedTrips().forEach(function (t) {
      if (str(t.clientId) !== id) return;
      n++;
      var price = num(t.price), paid = C.paidForTrip(str(t.id));
      tr += '<button type="button" class="item" data-go="trip/' + esc(str(t.id)) + '"><span class="grow"><b>' + esc(C.route(t)) + '</b><span>' + esc(U.date(num(t.departAt)) + (str(t.invoiceNo) === '' ? '' : ' · ' + str(t.invoiceNo)) + ' · ' + U.money(price)) +
        '</span></span>' + G.payPill(price, paid) + '</button>';
    });
    var np = S.payments.filter(function (p) { return str(p.clientId) === id; }).length;
    h += '<div class="puces">' + (str(cl.phone) === '' ? '' : '<span data-notr>' + esc(str(cl.phone)) + '</span>') + '<span>' + esc(n + ' voyage' + (n > 1 ? 's' : '')) + '</span><span>' + esc(fac.length + ' facture' + (fac.length > 1 ? 's' : '')) +
      '</span><span>' + esc(np + ' paiement' + (np > 1 ? 's' : '')) + '</span>' + (str(cl.address) === '' ? '' : '<span data-notr>' + esc(str(cl.address)) + '</span>') + '</div>';
    h += ui.section('Factures', 'receipt', BLUE, fac.length ? '<div class="list plat">' + fac.map(function (t) { return invRow(t, true); }).join('') + '</div>' : '<p class="muted">Aucune facture validée pour ce client.</p>');
    h += ui.section('Voyages', 'route', BLUE, n ? '<div class="list plat">' + tr + '</div>' : '<p class="muted">Aucun voyage pour ce client.</p>');
    var ps = S.payments.filter(function (p) { return str(p.clientId) === id; }).sort(function (x, y) { return num(y.date) - num(x.date); });
    h += ui.section('Paiements et reçus', 'money', GREEN, ps.length ? '<div class="list plat">' + ps.map(G.paymentRow).join('') + '</div>' : '<p class="muted">Aucun paiement enregistré.</p>');
    return h;
  };

  /* ---------- Messages au client ---------- */
  /* Relance : tout ce que le client doit, voyage par voyage, dans sa langue (remindClient) */
  function remindClient(cl) {
    var id = str(cl.id), lg = D.clientLang(cl);
    var sb = 'Bonjour ' + str(cl.name) + ',\n\nSauf erreur de notre part, les transports suivants restent à régler :\n';
    C.sortedTrips().forEach(function (t) {
      if (str(t.clientId) !== id) return;
      var rest = num(t.price) - C.paidForTrip(str(t.id));
      if (rest <= 0) return;
      sb += '• ' + C.route(t) + ', ' + U.date(num(t.departAt)) + (str(t.invoiceNo) === '' ? '' : ' (' + str(t.invoiceNo) + ')') + ' : ' + U.money(rest) + ' ' + cur() + '\n';
    });
    sb += '\n*Total : ' + U.money(Math.max(0, C.clientBalance(id)[2])) + ' ' + cur() + '*\n\n' + D.howToPayText();
    /* Le numéro de l'entreprise (Infos de l'entreprise › Téléphone) : le client sait qui appeler, même si un gestionnaire envoie la relance */
    if (str(S.company.phone) !== '') sb += 'Pour toute question, appelez-nous : ' + str(S.company.phone) + '\n';
    sb += 'Merci.\n';
    I.withLang(lg, function () { G.waText(str(cl.phone), plain(I.tr(sb, lg) + S.companyName)); });
    G.audit('Relance client', str(cl.name));
  }
  G.remindClient = remindClient;

  /* « Relancer tous » : un client après l'autre (WhatsApp n'envoie pas à plusieurs d'un coup depuis un numéro ordinaire).
     Chaque client reçoit son propre message, avec son nom et son montant ; la liste coche ceux qui sont faits (jusqu'à la fin de la journée, sur cet appareil). */
  var RKEY = 'gtp_relances';
  function relDone() {
    var d = {}; try { d = JSON.parse(localStorage.getItem(RKEY) || '{}') || {}; } catch (e) { d = {}; }
    var day = U.date(Date.now()); if (d.day !== day) d = { day: day, ids: {} };
    if (!d.ids) d.ids = {};
    return d;
  }
  function relMark(id) { var d = relDone(); d.ids[id] = Date.now(); try { localStorage.setItem(RKEY, JSON.stringify(d)); } catch (e) { /* mémoire pleine : la liste ne coche pas, rien d'autre */ } }
  function remindAll() {
    var all = [], no = 0;
    S.clients.forEach(function (cl) {
      var b = C.clientBalance(str(cl.id))[2]; if (b <= 0) return;
      if (str(cl.phone) === '') { no++; return; }
      all.push([cl, b]);
    });
    all.sort(function (x, y) { return y[1] - x[1]; });
    if (!all.length) { ui.alert('Relancer tous', no ? "Aucun client à relancer n'a de numéro de téléphone." : 'Aucune créance : tous les clients sont à jour.'); return; }
    var sh = ui.sheet('Relancer tous', '');
    function draw() {
      var d = relDone().ids, left = all.filter(function (x) { return !d[str(x[0].id)]; }), h = '';
      h += '<p class="small muted">' + esc("WhatsApp s'ouvre avec le message prêt pour un client : touchez Envoyer, revenez ici, puis touchez « Suivant ».") + '</p>';
      if (left.length) h += '<button type="button" class="btn full orange" data-rel="' + esc(str(left[0][0].id)) + '">' + esc((left.length === all.length ? 'Commencer : ' : 'Suivant : ') + str(left[0][0].name)) + '</button>';
      else h += '<p class="note fort pos">' + esc('Tous les clients de la liste sont relancés.') + '</p>';
      h += '<p class="small muted sous">' + esc((all.length - left.length) + ' sur ' + all.length + ' relancé(s) aujourd\'hui') + '</p><div class="list plat">';
      all.forEach(function (x) {
        var id = str(x[0].id), ok = !!d[id];
        h += '<div class="item">' + ui.badge(ok ? 'check' : 'box', ok ? GREEN : BLUE, ok ? GREEN_BG : BLUE_BG, 34) + '<span class="grow"><b>' + esc(str(x[0].name)) + '</b><span>' + esc(cash(x[1]) + ' · ' + str(x[0].phone)) + '</span></span>' +
          '<button type="button" class="link" data-rel="' + esc(id) + '">' + esc(ok ? 'Renvoyer' : 'Relancer') + '</button></div>';
      });
      h += '</div>';
      if (no) h += '<p class="small muted sous">' + esc(no + ' client(s) sans numéro de téléphone : pas dans la liste.') + '</p>';
      sh.body.innerHTML = h;
      if (I.tree) I.tree(sh.body);
    }
    sh.body.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-rel]') : null; if (!b) return;
      var cl = find(S.clients, b.getAttribute('data-rel')); if (!cl) return;
      remindClient(cl); relMark(str(cl.id)); draw();
    });
    draw();
  }
  G.remindAll = remindAll;
  /* Demande de paiement d'une facture (requestPayment) */
  function requestPayment(t, cl, rest) {
    var no = str(t.invoiceNo), lg = cl ? D.clientLang(cl) : I.lang;
    var sb = 'Bonjour' + (cl ? ' ' + str(cl.name) : '') + ',\n\nFacture ' + (no === '' ? '' : no + ' ') + '· ' + C.route(t) + ', ' + U.date(num(t.departAt)) + '\n*Reste à payer : ' + U.money(rest) + ' ' + cur() + '*\n\n' +
      D.howToPayText() + '\nMotif à indiquer : facture ' + (no === '' ? C.route(t) : no) + '.\nMerci.\n';
    I.withLang(lg, function () { G.waText(cl ? str(cl.phone) : '', plain(I.tr(sb, lg) + S.companyName)); });
    G.audit('Demande de paiement envoyée', (no === '' ? C.route(t) : no) + ' · ' + cash(rest));
  }

  /* ---------- Paiements ---------- */
  function cancelPayment(p) {
    if (G.cpt.versedStop(p)) return;   /* déjà versé à la banque : le versement s'annule d'abord */
    ui.askReason('Annuler ce paiement ?', cash(num(p.amount)) + ' · ' + str(p.method), function (reason) {
      G.update('payments', str(p.id), G.cancelFields(reason, ''), 'Annulation refusée');
      G.audit('Paiement annulé', cash(num(p.amount)) + ' · motif : ' + reason);
      ui.toast('Paiement annulé');
    });
  }
  function editPayment(p, tid, clientId) {
    var isNew = !p, t = find(S.trips, tid);
    if (C.isLocked(t) && !isNew) { ui.alert('Voyage terminé', 'Les paiements déjà enregistrés sur un voyage terminé ne se modifient plus.'); return; }
    if (C.isLocked(t) && num(t.price) - C.paidForTrip(tid) <= 0) { ui.alert('Facture soldée', 'Ce voyage est terminé et entièrement payé : la facture est fermée.'); return; }
    if (!clientId && t) clientId = str(t.clientId);
    var cid = clientId || '', suggested = t ? Math.max(0, num(t.price) - C.paidForTrip(tid)) : 0, date0 = p ? num(p.date) : Date.now(), overOk = false;
    var methods = C.payMethods(), m0 = p ? str(p.method) : methods[0];
    if (methods.indexOf(m0) < 0) methods = methods.concat([m0]);
    var h = ui.moneyField('Montant reçu (' + cur() + ')', 'amount', p ? num(p.amount) : suggested, C.exMoney(400000)) + ui.select('Mode de paiement', 'method', methods.map(function (x) { return [x, x]; }), m0) + G.cpt.field('account', 'method', 1) +
      /* Plusieurs moyens pour le même encaissement, comme « Plusieurs moyens » de Gestion SU : un paiement est enregistré par moyen (v21) */
      (isNew ? '<button type="button" class="link" data-plus>+ Un autre moyen de paiement</button><div data-more hidden>' +
        ui.moneyField('2e montant (' + cur() + ')', 'amount2', 0, '') + ui.select('2e moyen', 'method2', methods.map(function (x) { return [x, x]; }), methods[Math.min(1, methods.length - 1)]) + G.cpt.field('account2', 'method2', 1) +
        ui.moneyField('3e montant (' + cur() + ')', 'amount3', 0, '') + ui.select('3e moyen', 'method3', methods.map(function (x) { return [x, x]; }), methods[Math.min(2, methods.length - 1)]) + G.cpt.field('account3', 'method3', 1) +
        '<p class="small muted" data-tot></p></div>' : '') +
      ui.field('Référence de la transaction ou note (facultatif)', 'note', p ? str(p.note) : '', C.ex(C.X.REF)) + ui.field('Date', 'date', G.dayValue(date0), '', { type: 'date' }) +
      (isNew || !canCancelPayment(p) ? '' : '<button type="button" class="btn rougep full sous" data-extra>Annuler ce paiement</button>');
    var sh = ui.form(isNew ? 'Paiement reçu' : 'Modifier le paiement', h, 'Enregistrer', function (sh) {
      var a = U.parseMoney(sh.val('amount')), date = G.dayPicked(sh.val('date'), date0), method = sh.val('method');
      if (a <= 0) { ui.toast('Indiquez le montant.'); return false; }
      if (C.isClosed(date)) { ui.toast('Ce mois est clôturé : choisissez une autre date.'); return false; }
      var parts = [[a, method, G.cpt.val(sh, 'account')]];
      if (isNew && sh.form.elements.amount2) [2, 3].forEach(function (k) { var v = U.parseMoney(sh.val('amount' + k)); if (v > 0) parts.push([v, sh.val('method' + k), G.cpt.val(sh, 'account' + k)]); });
      var a1 = a; a = 0; parts.forEach(function (x) { a += x[0]; });
      /* Un client ne paie pas plus que ce qu'il doit (sauf confirmation) */
      var old = isNew ? 0 : num(p.amount), rem = t ? num(t.price) - C.paidForTrip(tid) + old : cid !== '' ? C.clientBalance(cid)[2] + old : Infinity;
      if (a > rem && !overOk) {
        overOk = true;
        ui.alert('Montant trop élevé', (rem <= 0 ? "Ce client n'a plus rien à payer." : 'Il reste seulement ' + cash(rem) + ' à payer.') + "\n\nVérifiez le montant. Pour l'enregistrer quand même, touchez encore « Enregistrer ».");
        return false;
      }
      if (!isNew && G.cpt.versedStop(p, a, method)) return false;
      var m = p ? copyOf(p) : {}, cl = find(S.clients, cid);
      m.amount = a1; m.method = method; if (parts[0][2]) m.account = parts[0][2]; else delete m.account; m.note = sh.val('note'); m.date = date; m.tripId = tid || ''; m.clientId = cid;
      m.clientName = cl ? str(cl.name) : t ? str(t.client) : '';
      if (isNew) {
        /* un paiement par moyen, tous au même jour et avec la même note */
        parts.forEach(function (x, k) { var one = copyOf(m); one.amount = x[0]; one.method = x[1]; if (x[2]) one.account = x[2]; else delete one.account; one.createdAt = Date.now() + k; one.byName = S.userName; G.save('payments', null, one); });
        if (parts.length > 1) method = parts.map(function (x) { return x[1] + ' ' + U.money(x[0]); }).join(' + ');
      }
      else { var up = G.changes(p, m); if (up) G.update('payments', str(p.id), up, 'Enregistrement refusé'); }
      G.audit(isNew ? 'Paiement reçu' : 'Paiement modifié', cash(a) + ' · ' + method + (t ? ' · ' + C.route(t) : '') + (!isNew && num(p.amount) !== a ? ' (avant : ' + cash(num(p.amount)) + ')' : ''));
      ui.toast('Paiement enregistré');
    });
    if (!sh) return;
    G.cpt.wire(sh, { account: p ? str(p.account) : '' });
    sh.form.elements.amount.addEventListener('input', function () { overOk = false; });
    var plus = sh.body.querySelector('[data-plus]'), more = sh.body.querySelector('[data-more]');
    if (plus) {
      plus.onclick = function () { more.hidden = false; plus.hidden = true; };
      sh.form.addEventListener('input', function () {
        overOk = false;
        var tot = U.parseMoney(sh.val('amount')) + U.parseMoney(sh.val('amount2')) + U.parseMoney(sh.val('amount3')), el = sh.body.querySelector('[data-tot]');
        if (el) el.textContent = I.t('Total encaissé') + ' : ' + cash(tot);
      });
    }
    var x = sh.body.querySelector('[data-extra]');
    if (x) x.onclick = function () { sh.after = function () { cancelPayment(p); }; sh.close(); };
  }
  G.editPayment = editPayment;

  /* ---------- Fiche d'un client ---------- */
  function editClient(c, after) {
    var isNew = !c, c0 = D.clientCountry(c), ctry = c0 ? c0[0] : '', ctryManual = !!c && c.countryManual === true, lang = D.clientLang(c), langManual = D.isLangManual(c);
    var h = ui.field('Nom du client ou de la société', 'name', c ? str(c.name) : '', str(S.company.activity) === 'voyageurs' ? 'Ex. Agence de voyage, association' : 'Ex. Société de ciment, grossiste de riz', { cap: 'words' }) +
      ui.field('Téléphone (WhatsApp)', 'phone', c ? str(c.phone) : '', C.ex(C.X.PHONE), { type: 'tel' }) + ui.field('Adresse', 'address', c ? str(c.address) : '', C.ex(C.X.ZONE), { cap: 'sentences' }) +
      ui.field('NINEA (facultatif)', 'ninea', c ? str(c.ninea) : '', '', { cap: 'characters' }) +
      '<div class="field"><span>Pays du client</span><button type="button" class="choisir" data-pays></button></div>' +
      '<div class="field"><span>Langue du client (factures et messages WhatsApp)</span><button type="button" class="choisir" data-langue></button></div>' +
      (isNew || !G.has('supprimer') || G.is.viewer() ? '' : '<button type="button" class="btn rougep full sous" data-extra>Supprimer ce client</button>');
    var sh = ui.form(isNew ? 'Nouveau client' : 'Modifier le client', h, 'Enregistrer', function (sh) {
      var n = sh.val('name');
      if (n === '') { ui.toast('Indiquez le nom du client.'); return false; }
      var m = c ? copyOf(c) : {}, id;
      m.name = n; m.phone = sh.val('phone'); m.address = sh.val('address'); m.ninea = sh.val('ninea'); m.lang = lang; m.langManual = langManual;
      if (ctry !== '') m.country = ctry;
      m.countryManual = ctryManual;
      if (isNew) { m.createdAt = Date.now(); var ref = G.save('clients', null, m); if (!ref) return; id = ref.id; }
      else { id = str(c.id); var up = G.changes(c, m); if (up) G.update('clients', id, up, 'Enregistrement refusé'); }
      G.audit(isNew ? 'Client ajouté' : 'Client modifié', n);
      if (after) return function () { after(id, n); };
    });
    if (!sh) return;
    var cbox = sh.body.querySelector('[data-pays]'), lbox = sh.body.querySelector('[data-langue]'), E = sh.form.elements;
    function paint() {
      var cc = PAYS.get(ctry);
      cbox.textContent = cc ? PAYS.flag(cc[0]) + '  ' + PAYS.name(cc) + (ctryManual ? '' : '   · ' + I.t('détecté')) : '—';
      lbox.textContent = '🌐  ' + I.nameOf(lang) + '   · ' + I.t(langManual ? 'choisi' : 'automatique');
    }
    cbox.setAttribute('data-notr', ''); lbox.setAttribute('data-notr', '');
    E.phone.addEventListener('input', function () {
      if (ctryManual) return;
      var cc = PAYS.fromPhone(E.phone.value, G.country());
      if (!cc) return;
      ctry = cc[0]; if (!langManual) lang = cc[2];
      paint();
    });
    cbox.onclick = function () {
      var home = PAYS.byFrenchName(G.country()), all = PAYS.ALL.slice().sort(function (x, y) {
        if (home && x === home) return -1;
        if (home && y === home) return 1;
        return U.norm(PAYS.name(x)) < U.norm(PAYS.name(y)) ? -1 : 1;
      });
      var ch = ui.choose('Pays du client', all.map(function (cc) { return { label: PAYS.flag(cc[0]) + '  ' + PAYS.name(cc), sub: '+' + cc[1] + ' · ' + I.nameOf(cc[2]), value: cc[0], on: cc[0] === ctry, find: PAYS.searchText(cc) }; }), function (v) {
        var cc = PAYS.get(v); if (!cc) return;
        ctry = cc[0]; ctryManual = true; if (!langManual) lang = cc[2];
        paint();
      }, true);
      ch.el.setAttribute('data-notr', '');
    };
    lbox.onclick = function () {
      var hello = { fr: 'Bonjour', en: 'Hello', es: 'Hola', pt: 'Olá', ar: 'مرحبا' };
      var ch = ui.choose('Langue', I.CODES.map(function (code) { return { label: I.nameOf(code), sub: hello[code], value: code, on: code === lang }; }), function (code) { lang = code; langManual = true; paint(); });
      ch.el.setAttribute('data-notr', '');
    };
    paint();
    var x = sh.body.querySelector('[data-extra]');
    if (x) x.onclick = function () {
      sh.after = function () {
        ui.confirm('Supprimer ' + str(c.name) + ' ?', 'Ses voyages et paiements restent enregistrés.', 'OK', function () {
          G.update('clients', str(c.id), { deleted: true, deletedAt: Date.now(), deletedBy: S.userName }, 'Suppression refusée');
          G.audit('Client supprimé', str(c.name));
          G.back();
        }, true);
      };
      sh.close();
    };
  }
  G.editClient = editClient;

  /* Choisir un client pour un voyage qui n'en a pas (attachClient, setTripClient) */
  function setTripClient(t, clientId) {
    var cl = find(S.clients, clientId), name = cl ? str(cl.name) : '', tid = str(t.id);
    G.update('trips', tid, { clientId: clientId, client: name }, 'Enregistrement refusé');
    S.payments.forEach(function (p) {
      if (str(p.tripId) !== tid || str(p.clientId) === clientId) return;
      G.col('payments').doc(str(p.id)).update({ clientId: clientId, clientName: name, updatedAt: Date.now() }).catch(function () { });
    });
    G.audit('Voyage rattaché à un client', C.route(t) + ' vers ' + name);
    ui.toast('Voyage rattaché à ' + name);
  }
  function attachClient(t) {
    var cl = S.clients.slice().sort(function (x, y) { return str(x.name).localeCompare(str(y.name), undefined, { sensitivity: 'base' }); });
    ui.choose('Rattacher « ' + C.route(t) + ' » à', [{ label: '+ Nouveau client', value: '+' }].concat(cl.map(function (c) { return { label: str(c.name), sub: str(c.phone), value: str(c.id) }; })), function (v) {
      if (v === '+') editClient(null, function (id) { setTimeout(function () { setTripClient(t, id); }, 300); });
      else setTripClient(t, v);
    }, cl.length > 8);
  }

  /* ---------- Factures ---------- */
  /* Plus grand numéro déjà utilisé sur cet appareil (sécurité si le compteur n'existe pas encore) : maxNo */
  function maxNo(prefix, avoir) {
    var max = 0;
    S.trips.concat(S.cTrips).forEach(function (t) {
      var ns = avoir ? [] : [str(t.invoiceNo)];
      D.avoirsOf(t).forEach(function (a) { ns.push(str(avoir ? a.avoirNo : a.invoiceNo)); });
      ns.forEach(function (n) { if (n.indexOf(prefix) !== 0) return; var v = parseInt(n.substring(prefix.length), 10); if (!isNaN(v)) max = Math.max(max, v); });
    });
    return max;
  }
  function pad4(n) { return n < 10000 ? ('0000' + n).slice(-4) : String(n); }
  /* Fabrique le PDF puis ouvre la fenêtre d'envoi (shareInvoice) */
  function shareInvoice(t, no, at) {
    ui.toast(no === D.DRAFT ? 'Préparation du brouillon…' : 'Préparation de la facture…');
    D.buildInvoice(t, no, at).then(function (r) {
      var cl = find(S.clients, str(t.clientId)), phone = cl ? str(cl.phone) : '';
      G.pdfLast = r;
      G.viewPdf(r.blob, r.name, D.invoiceMessage(t, no, at, r.lang), no === D.DRAFT ? 'Brouillon de facture' : 'Facture ' + no, phone, function () { G.audit('Facture envoyée', no + ' · ' + (cl ? str(cl.name) : '')); });
    }, function (err) { ui.alert('Facture impossible', String(err && err.message || err)); });
  }
  function makeInvoice(t) {
    var no = str(t.invoiceNo) || D.DRAFT;
    shareInvoice(t, no, no === D.DRAFT ? Date.now() : num(t.invoiceAt));
  }
  G.makeInvoice = makeInvoice;
  /* Valide la facture : elle reçoit son numéro et le voyage ne peut plus changer (prix, client, trajet, chargement). */
  function validateInvoice(t) {
    if (!G.has('clients')) { ui.alert('Facture', "Vous n'avez pas la tâche Clients et factures."); return; }
    if (G.is.locked()) { G.lockedAlert(); return; }
    if (num(t.price) <= 0) { ui.alert('Prix manquant', "Indiquez d'abord le prix du transport (Modifier le voyage)."); return; }
    ui.confirm('Valider la facture ?', "Elle reçoit son numéro définitif. Ensuite, le prix, le client, le trajet et le chargement de ce voyage ne pourront plus être modifiés. Pour corriger une erreur, il faudra l'annuler par un avoir.", 'OK', function () {
      if (!needOnline("La validation d'une facture")) return;
      var at = Date.now(), year = new Date().getFullYear(), prefix = 'FAC-' + year + '-', localMax = maxNo(prefix, false);
      var cref = G.col('counters').doc('FAC-' + year), tref = G.col('trips').doc(str(t.id));
      ui.toast('Validation de la facture…');
      G.tx(function (tx) {
        return tx.get(tref).then(function (ts) {
          if (str(ts.get('invoiceNo')) !== '') throw new Error('Ce voyage a déjà la facture ' + str(ts.get('invoiceNo')) + '.');
          return tx.get(cref).then(function (cs) {
            var n = Math.max(cs.exists ? num(cs.get('n')) : 0, localMax) + 1, no = prefix + pad4(n);
            tx.set(cref, { n: n, updatedAt: at });
            tx.update(tref, { invoiceNo: no, invoiceAt: at, updatedAt: at });
            return no;
          });
        });
      }).then(function (no) {
        G.audit('Facture validée', no + ' · ' + C.route(t));
        t.invoiceNo = no; t.invoiceAt = at;   /* la page de la facture s'ouvre tout de suite, sans attendre le retour de la base */
        G.go('invoice/' + str(t.id));
        shareInvoice(t, no, at);
      }, function (err) { G.refresh(); ui.alert('Validation refusée', String(err && err.message || err)); });
    });
  }
  /* Annule une facture validée par un avoir (motif obligatoire) ; le voyage redevient modifiable. */
  function avoirInvoice(t) {
    var no = str(t.invoiceNo);
    ui.askReason('Annuler la facture ' + no + ' par un avoir ?', 'La facture reste dans l\'historique avec la mention « Annulée par avoir ». Le voyage redevient modifiable et pourra recevoir une nouvelle facture.', function (reason) {
      if (!needOnline("L'avoir")) return;
      var now = Date.now(), year = new Date().getFullYear(), prefix = 'AV-' + year + '-', localMax = maxNo(prefix, true);
      var cref = G.col('counters').doc('AV-' + year), tref = G.col('trips').doc(str(t.id));
      ui.toast("Préparation de l'avoir…");
      G.tx(function (tx) {
        return tx.get(tref).then(function (ts) {
          if (str(ts.get('invoiceNo')) !== no) throw new Error('Cette facture a déjà été modifiée.');
          return tx.get(cref).then(function (cs) {
            var n = Math.max(cs.exists ? num(cs.get('n')) : 0, localMax) + 1, av = prefix + pad4(n), old = ts.get('avoirs'), list = Array.isArray(old) ? old.slice() : [];
            tx.set(cref, { n: n, updatedAt: now });
            list.push({ invoiceNo: no, invoiceAt: num(ts.get('invoiceAt')), avoirNo: av, amount: num(ts.get('price')), reason: reason, at: now, by: S.userName });
            tx.update(tref, { invoiceNo: '', invoiceAt: 0, avoirs: list, updatedAt: now });
            return av;
          });
        });
      }).then(function (av) {
        G.audit('Facture annulée par avoir', no + ' › ' + av + ' · motif : ' + reason);
        ui.toast('Facture ' + no + " annulée par l'avoir " + av);
        G.refresh(); G.back();
      }, function (err) { G.refresh(); ui.alert('Avoir refusé', String(err && err.message || err)); });
    }, "Annuler par un avoir");
  }

  /* La page d'une facture (renderInvoice) */
  G.views.invoice = function (ctx) {
    var t = find(S.trips, ctx.arg);
    if (!t || str(t.invoiceNo) === '') { ctx.head({ title: 'Facture', sub: 'annulée ou introuvable', back: true }); return '<div class="card"><p class="muted">Cette facture est annulée ou introuvable.</p></div>'; }
    var tid = str(t.id), no = str(t.invoiceNo), price = num(t.price), paid = C.paidForTrip(tid), rest = price - paid, locked = C.isLocked(t), cl = find(S.clients, str(t.clientId));
    if (cl) I.need(D.clientLang(cl));
    ctx.head({ title: no, sub: 'du ' + U.date(D.invoiceDate(t)), back: true });
    var h = '<div class="card"><div class="ligne"><b class="gros grow">' + esc(cash(price)) + '</b>' + G.payPill(price, paid) + '</div>' +
      ui.note(locked ? (rest <= 0 ? 'Validée · soldée · fermée' : 'Validée · voyage terminé · reste à encaisser') : 'Validée · non modifiable', locked && rest <= 0 ? GREEN : GREY, locked) +
      ui.kv('Client', dash(cl ? str(cl.name) : str(t.client)), { bold: true }) + ui.kv('Trajet', C.route(t)) + ui.kv('Date du voyage', U.date(num(t.departAt)));
    if (str(t.cargo) !== '') h += ui.kv('Chargement', str(t.cargo));
    if (str(t.truckPlate) !== '') h += ui.kv('Véhicule', str(t.truckPlate));
    if (str(t.driverName) !== '') h += ui.kv('Chauffeur', str(t.driverName));
    h += '</div>';
    var ps = S.payments.filter(function (p) { return str(p.tripId) === tid; }).sort(function (a, b) { return num(a.date) - num(b.date); });
    h += ui.section('Paiements', 'money', GREEN, (ps.length ? '<div class="list plat">' + ps.map(G.paymentRow).join('') + '</div>' : '<p class="small muted">Aucun paiement reçu pour l\'instant.</p>') +
      ui.kv('Déjà payé', cash(paid), { color: GREEN }) + ui.kv(rest >= 0 ? 'Reste à payer' : 'Trop-perçu', cash(Math.abs(rest)), { color: rest > 0 ? RED : GREEN, bold: true }));
    var canX = G.has('clients') && G.has('supprimer') && !G.is.viewer() && !C.isClosed(D.invoiceDate(t)) && !locked;
    h += ui.docBar({ cancel: canX ? 'avoir' : '' });
    if (canWrite() && rest > 0) h += '<button type="button" class="btn full ghost vertt sous" data-act="pay">+ Encaisser</button>';
    h += ui.link('Voir le voyage  ›', 'trip');
    if (rest > 0 && canWrite()) {
      h += '<button type="button" class="btn full vert sous" data-act="ask">Demander le paiement (WhatsApp)</button>';
      if (!C.enabledPayMethods().length && G.is.owner()) h += ui.link('Configurer vos moyens de paiement (' + C.payMethods().slice(1, 4).join(', ') + '…)', 'payConf');
    }
    if (cl && rest > 0 && str(cl.phone) !== '') h += ui.link('Relancer le client (toutes ses factures)', 'remind');
    if (canX) h += '<p class="small muted">« Annuler » annule la facture par un avoir, avec un motif. Rien n\'est effacé.</p>';
    else if (locked && C.canReopen()) h += '<p class="small muted">Facture fermée avec son voyage. Pour la corriger, rouvrez d\'abord le voyage.</p>';
    ctx.on('pdf', function () { makeInvoice(t); });
    ctx.on('doc', function (a) { G.docDo(a.getAttribute('data-arg'), function () { return D.buildInvoice(t, no, num(t.invoiceAt)); }, function () { makeInvoice(t); }, function (r) {
      var c0 = find(S.clients, str(t.clientId));
      return { msg: D.invoiceMessage(t, no, num(t.invoiceAt), r.lang), title: 'Facture ' + no, phone: c0 ? str(c0.phone) : '', sent: function () { G.audit('Facture envoyée', no + ' · ' + (c0 ? str(c0.name) : '')); } };
    }); });
    ctx.on('pay', function () { editPayment(null, tid, str(t.clientId)); });
    ctx.on('trip', function () { G.go('trip/' + tid); });
    ctx.on('ask', function () { requestPayment(t, cl, rest); });
    ctx.on('remind', function () { if (cl) remindClient(cl); });
    ctx.on('avoir', function () { avoirInvoice(t); });
    ctx.on('payConf', function () { if (G.editPayMethods) G.editPayMethods(G.country()); else G.go('settings'); });
    return h;
  };

  /* ---------- Dans la fiche d'un voyage : les touches de la carte « Paiement du client » (addPaymentCard) ---------- */
  G.tripPayActions = function (t, rest, cl) {
    var tid = str(t.id), acts = '', h = '';
    if (cl) I.need(D.clientLang(cl));
    if (str(t.invoiceNo) !== '') acts += '<button type="button" class="btn" data-go="invoice/' + esc(tid) + '">Voir la facture</button>';
    else {
      acts += '<button type="button" class="btn ghost" data-act="invPreview" data-arg="' + esc(tid) + '">Aperçu facture</button>';
      if (canWrite() && str(t.loadType) !== 'voyageurs') acts += '<button type="button" class="btn" data-act="invValidate" data-arg="' + esc(tid) + '">Valider la facture</button>';
    }
    if (canWrite() && !(C.isLocked(t) && rest <= 0)) acts += '<button type="button" class="btn ghost vertt" data-act="payAdd" data-arg="' + esc(tid) + '">+ Paiement</button>';
    h += '<div class="row2 sous serre">' + acts + '</div>';
    if (rest > 0 && cl && str(cl.phone) !== '') h += ui.link('Relancer le client par WhatsApp', 'clientRemind', str(cl.id));
    return h;
  };
  G.common.invPreview = function (a) { var t = find(S.trips, a.getAttribute('data-arg')); if (t) makeInvoice(t); };
  G.common.invValidate = function (a) { var t = find(S.trips, a.getAttribute('data-arg')); if (t) validateInvoice(t); };
  G.common.payAdd = function (a) { var t = find(S.trips, a.getAttribute('data-arg')); if (t) editPayment(null, str(t.id), str(t.clientId)); };
  G.common.clientRemind = function (a) { var cl = find(S.clients, a.getAttribute('data-arg')); if (cl) remindClient(cl); };
  /* Toucher un paiement : le modifier (paymentRow) */
  G.common.payEdit = function (a) {
    var p = find(S.payments, a.getAttribute('data-arg')); if (!p) return;
    if (C.isClosed(num(p.date))) { ui.alert('Mois clôturé', 'Ce paiement ne peut plus être modifié.'); return; }
    editPayment(p, str(p.tripId), str(p.clientId));
  };
})();
