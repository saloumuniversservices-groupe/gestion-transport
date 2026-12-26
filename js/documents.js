/* Gestion Transport Pro — les documents PDF : facture, relevé d'une station, reçu de dépôt, vérification d'un plein.
   Repris de MainActivity.java (buildInvoice, invoiceMessage, statementPdf, depositPdf, fillPdf) : mêmes mots, même mise en page. */
(function () {
  'use strict';
  var G = window.GTP, S = G.S, U = window.GTP_U, I = window.GTP_I18N, C = G.calc, PAYS = window.GTP_PAYS, Pdf = G.Pdf, MOTS = window.GTP_MOTS;
  var str = U.str, num = U.num, dbl = U.dbl, find = U.find, dash = U.dash;
  var D = G.docs = {};
  D.DRAFT = 'BROUILLON';
  function cur() { return G.cur(); }
  function prettyPhone(p) {
    var d = String(p || '').replace(/[^0-9+]/g, '');
    if (d.indexOf('+221') === 0 && d.length === 13) return '+221 ' + d.substring(4, 6) + ' ' + d.substring(6, 9) + ' ' + d.substring(9, 11) + ' ' + d.substring(11);
    return p || '';
  }
  function brand() { var w = S.cfg.whatsapp || '+221777281699'; if (w.charAt(0) !== '+') w = '+' + w; Pdf.BRAND = 'Créé avec Gestion Transport Pro · ' + prettyPhone(w); }
  function ymd(ms) { var d = new Date(ms); return d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2); }
  function slug(s) { return String(s).replace(/[^A-Za-z0-9]+/g, '-'); }
  /* Langue et pays d'un client (clientCountry, clientLang, isLangManual, tripLang) */
  D.clientCountry = function (cl) {
    if (cl) { var c = PAYS.get(str(cl.country)); if (c) return c; c = PAYS.fromPhone(str(cl.phone), G.country()); if (c) return c; }
    return PAYS.byFrenchName(G.country());
  };
  D.isLangManual = function (cl) {
    if (!cl) return false;
    if (typeof cl.langManual === 'boolean') return cl.langManual;
    var l = str(cl.lang); return I.docLang(l) === l && l !== 'fr' && l !== '';
  };
  function known(l) { return l !== '' && I.CODES.indexOf(l) >= 0; }
  D.clientLang = function (cl) {
    if (!cl) { var h = PAYS.byFrenchName(G.country()); return h ? h[2] : I.lang; }
    var l = str(cl.lang);
    if (D.isLangManual(cl) && known(l)) return l;
    var c = D.clientCountry(cl);
    if (c && known(c[2])) return c[2];
    return known(l) ? l : I.lang;
  };
  D.tripLang = function (t) { var cl = find(S.clients, str(t.clientId)); return cl ? D.clientLang(cl) : I.lang; };
  D.invoiceDate = function (t) { var d = num(t.invoiceAt); return d > 0 ? d : num(t.departAt); };
  D.avoirsOf = function (t) { return Array.isArray(t.avoirs) ? t.avoirs.filter(function (a) { return a && typeof a === 'object'; }) : []; };
  /* « Vous pouvez payer par : … » (howToPayText) */
  D.howToPayText = function () {
    var en = C.enabledPayMethods();
    if (!en.length) return 'Paiement possible en espèces ou par mobile money.\n';
    return 'Vous pouvez payer par :\n' + en.map(function (h) { return '• ' + h[0] + (h[1] === '' ? '' : ' : ' + h[1]) + '\n'; }).join('');
  };

  /* En-tête : logo, nom de l'entreprise, coordonnées. Rend la position du texte. */
  function head(p, logo, size, logoSize, full) {
    var x0 = Pdf.M, top = Pdf.M, co = S.company, info = '';
    if (logo) { p.image(logo, Pdf.M, Pdf.M, logoSize, logoSize); x0 = Pdf.M + logoSize + 12; }
    /* L'en-tête garde sa place dans toutes les langues : l'entreprise à gauche, le titre à droite (en arabe, les deux se croisaient ; à reprendre dans l'application) */
    p.textAt(S.companyName, x0, top, full ? 290 : 300, size, true, Pdf.NAVY, 'l');
    if (str(co.address) !== '') info += str(co.address) + '\n';
    if (str(co.phone) !== '') info += 'Tél. ' + str(co.phone) + '\n';
    if (full) {
      if (str(co.email) !== '') info += str(co.email) + '\n';
      if (str(co.ninea) !== '') info += 'NINEA : ' + str(co.ninea) + '\n';
      if (str(co.rccm) !== '') info += 'RCCM : ' + str(co.rccm);
    }
    p.textAt(info.trim(), x0, top + (full ? 24 : 22), full ? 290 : 300, 9, false, Pdf.GREY, 'l');
    return top;
  }

  /* ---------- Facture ---------- */
  D.buildInvoice = function (t, no, at) {
    var lg = I.docLang(D.tripLang(t));
    brand();
    return I.need(lg).then(function () { return Promise.all([Pdf.img(str(S.company.logo)), Pdf.img(str(S.company.payQr))]); }).then(function (im) {
      var logo = im[0], qr = im[1], W = Pdf.W, M = Pdf.M, draft = no === D.DRAFT;
      var p = new Pdf(S.companyName + ' · Facture ' + no, lg);
      var top = head(p, logo, 17, 70, true);
      p.textAt('FACTURE', 360, top, W - M - 360, 24, true, Pdf.BLUE, 'r');
      p.textAt(draft ? 'BROUILLON · non validée\nSans valeur comptable' : 'N° ' + no + '\nDate : ' + U.date(at), 360, top + 32, W - M - 360, 10, true, draft ? Pdf.RED : Pdf.INK, 'r');
      p.y = top + 100;
      /* Client */
      var cl = find(S.clients, str(t.clientId)), ci = dash(cl ? str(cl.name) : str(t.client));
      if (cl) {
        if (str(cl.address) !== '') ci += '\n' + str(cl.address);
        if (str(cl.phone) !== '') ci += '\nTél. ' + str(cl.phone);
        if (str(cl.ninea) !== '') ci += '\nNINEA : ' + str(cl.ninea);
      }
      var bh = p.measure(ci, 240, 10, false) + 30;
      p.roundRect(320, p.y, W - M, p.y + bh, 6, Pdf.LIGHT);
      p.textAt('FACTURÉ À', 332, p.y + 8, 220, 8.5, true, Pdf.GREY, 'n');
      p.textAt(ci, 332, p.y + 20, 220, 10, false, Pdf.INK, 'n');
      p.y += bh + 20;
      /* Lignes */
      var w = [5.2, 1.6, 1.8], right = [false, false, true], sub = '';
      p.row(['Désignation', 'Date', 'Montant (' + cur() + ')'], w, right, true, false, false);
      if (str(t.cargo) !== '') sub += (str(t.loadType) === 'voyageurs' ? 'Passagers : ' : 'Marchandise : ') + str(t.cargo);
      if (str(t.truckPlate) !== '') sub += (sub ? '\n' : '') + 'Véhicule : ' + str(t.truckPlate);
      if (str(t.driverName) !== '') sub += (sub ? '\n' : '') + 'Chauffeur : ' + str(t.driverName);
      var price = num(t.price), paid = C.paidForTrip(str(t.id)), rest = price - paid, tx = 330;
      p.row(['Transport ' + C.route(t) + (sub ? '\n' + sub : ''), U.date(num(t.departAt)), U.money(price)], w, right, false, false, false);
      p.space(10);
      p.total('Total', U.money(price) + ' ' + cur(), 11, true, Pdf.INK, tx);
      if (paid > 0) p.total('Déjà payé', '- ' + U.money(paid) + ' ' + cur(), 10, false, Pdf.GREEN, tx);
      p.line(tx, p.y, W - M, p.y, Pdf.NAVY, 1);
      p.space(4);
      p.total(rest > 0 ? 'Reste à payer' : 'Montant réglé', U.money(Math.max(0, rest)) + ' ' + cur(), 13, true, rest > 0 ? Pdf.RED : Pdf.GREEN, tx);
      p.space(10);
      var words = MOTS.of(price, lg);
      p.text('Arrêtée la présente facture à la somme de : ' + words.charAt(0).toUpperCase() + words.substring(1) + ' ' + I.tr(PAYS.words(G.country()), lg) + '.', 9.5, false, Pdf.INK);
      if (rest <= 0 && price > 0) {
        p.need(50); p.y += 10;   /* 10 points plus bas que l'application : le coin du tampon penché touchait la ligne du dessus (à reprendre dans Pdf.java) */
        var c = p.c;
        c.save(); c.translate(140, p.y + 20); c.rotate(-12 * Math.PI / 180); c.translate(-140, -(p.y + 20));
        p.roundStroke(70, p.y, 210, p.y + 38, 6, Pdf.GREEN, 2.5);
        p.textAt('PAYÉE', 70, p.y + 7, 140, 20, true, Pdf.GREEN, 'c');
        c.restore();
        p.y += 48;
      }
      /* Comment payer */
      var how = C.enabledPayMethods(), anyHow = how.some(function (h) { return h[1] !== ''; });
      if (rest > 0 && (anyHow || qr)) {
        p.section('Comment payer');
        var hs = '';
        how.forEach(function (h) { if (h[1] !== '') hs += h[0] + ' : ' + h[1] + '\n'; });
        hs += 'Motif à indiquer : facture ' + (draft ? 'en cours' : no);
        if (qr) { p.need(110); var qy = p.y; p.image(qr, W - M - 100, qy, 100, 100); p.textAt(hs, M, qy, 330, 10, false, Pdf.INK, 'n'); p.y = qy + 106; }
        else p.text(hs, 10, false, Pdf.INK);
      }
      /* Paiements */
      var ps = S.payments.filter(function (x) { return str(x.tripId) === str(t.id); });
      if (ps.length) {
        p.section('Paiements reçus');
        var pw = [2, 2.5, 3, 2], pr = [false, false, false, true], z = false;
        p.row(['Date', 'Mode', 'Référence', 'Montant'], pw, pr, true, false, false);
        ps.forEach(function (x) { p.row([U.date(num(x.date)), str(x.method), str(x.note), U.money(num(x.amount))], pw, pr, false, z, false); z = !z; });
      }
      p.space(16);
      var note = str(S.company.invoiceNote);
      p.text(note === '' ? 'Paiement par Wave, Orange Money, virement ou espèces. Merci pour votre confiance.' : note, 9.5, false, Pdf.GREY);
      return { blob: p.save(), name: 'Facture-' + no + '.pdf', lang: lg };
    });
  };
  /* Petit message qui accompagne la facture (copié pour la légende WhatsApp) */
  D.invoiceMessage = function (t, no, at, lg) {
    function tr(s) { return I.tr(s, lg); }
    var cl = find(S.clients, str(t.clientId)), name = cl ? str(cl.name) : str(t.client);
    var price = num(t.price), paid = C.paidForTrip(str(t.id)), rest = Math.max(0, price - paid);
    var sb = tr('Bonjour') + (name === '' ? '' : ' ' + name) + ',\n\n';
    if (no === D.DRAFT) sb += tr('Voici le brouillon de votre facture pour le transport');
    else sb += tr('Voici votre facture') + ' *' + tr('n°') + ' ' + no + '* ' + tr('du') + ' ' + U.date(at) + ' ' + tr('pour le transport');
    sb += ' *' + C.route(t) + '*.\n\n';
    sb += tr('Montant') + ' : *' + U.money(price) + ' ' + cur() + '*\n' + tr('Déjà payé') + ' : ' + U.money(paid) + ' ' + cur() + '\n' + tr('Reste à payer') + ' : *' + U.money(rest) + ' ' + cur() + '*\n\n';
    if (rest <= 0) sb += tr('Merci, votre facture est soldée.') + '\n\n';
    else {
      var en = C.enabledPayMethods();
      if (!en.length) sb += tr('Paiement possible en espèces ou par mobile money.') + '\n';
      else { sb += tr('Vous pouvez payer par :') + '\n'; en.forEach(function (h) { sb += '• ' + h[0] + (h[1] === '' ? '' : ' : ' + h[1]) + '\n'; }); }
      sb += '\n';
    }
    return (sb + tr('Cordialement,') + '\n' + S.companyName).replace(/\u00a0/g, ' ');
  };

  /* ---------- Relevé pour la station (avec les photos des reçus de dépôt) ---------- */
  D.statementPdf = function (s, deps, fills, opening, start, periodLabel) {
    brand();
    var ids = deps.filter(function (d) { return d.hasPhoto === true; }).map(function (d) { return str(d.id); });
    return Promise.all([Pdf.img(str(S.company.logo))].concat(ids.map(function (id) { return G.photo(id).then(Pdf.img, function () { return null; }); }))).then(function (im) {
      var logo = im[0], photos = {}, W = Pdf.W, M = Pdf.M, name = str(s.name);
      ids.forEach(function (id, i) { photos[id] = im[i + 1]; });
      var p = new Pdf(S.companyName + ' · Relevé ' + name), x0 = M, top = M;
      if (logo) { p.image(logo, M, M, 60, 60); x0 = M + 72; }
      p.textAt(S.companyName, x0, top, 300, 16, true, Pdf.NAVY, 'n');
      if (str(S.company.phone) !== '') p.textAt('Tél. ' + str(S.company.phone), x0, top + 22, 300, 9, false, Pdf.GREY, 'n');
      p.textAt('RELEVÉ', 360, top, W - M - 360, 22, true, Pdf.BLUE, 'r');
      p.textAt(name + '\n' + periodLabel + '\n' + U.date(Date.now()), 330, top + 30, W - M - 330, 10, true, Pdf.INK, 'r');
      p.y = top + 90;
      p.text('Relevé du compte carburant', 13, true, Pdf.NAVY);
      var dep = 0, served = 0;
      deps.forEach(function (d) { dep += num(d.amount); }); fills.forEach(function (e) { served += num(e.amount); });
      p.space(6);
      var bal = opening + dep - served;
      if (start > 0) p.kpis(['Solde au début', 'Total déposé', 'Total servi', 'Solde'], [U.money(opening), U.money(dep), U.money(served), U.money(bal)], [Pdf.INK, Pdf.GREEN, Pdf.RED, bal >= 0 ? Pdf.GREEN : Pdf.RED]);
      else p.kpis(['Total déposé', 'Total servi', 'Solde'], [U.money(dep), U.money(served), U.money(dep - served)], [Pdf.GREEN, Pdf.RED, dep - served >= 0 ? Pdf.GREEN : Pdf.RED]);
      var z;
      p.section('Dépôts');
      if (!deps.length) p.text('Aucun dépôt sur la période.', 9.5, false, Pdf.GREY);
      else {
        var w = [1.6, 1.6, 3, 1.8], r = [false, false, false, true];
        p.row(['Date', 'Mode', 'Note', 'Montant (' + cur() + ')'], w, r, true, false, false); z = false;
        deps.forEach(function (d) { p.row([U.date(num(d.date)), str(d.method), str(d.note), U.money(num(d.amount))], w, r, false, z, false); z = !z; });
      }
      p.section('Bons servis');
      if (!fills.length) p.text('Aucun plein sur la période.', 9.5, false, Pdf.GREY);
      else {
        var w2 = [2.1, 1.3, 1.8, 1.1, 1.8], r2 = [false, false, false, true, true];
        p.row(['Date', 'Bon', 'Véhicule', 'Litres', 'Montant (' + cur() + ')'], w2, r2, true, false, false); z = false;
        fills.forEach(function (e) {
          var bon = str(e.bonCode);
          p.row([U.dateTime(num(e.date)), bon === '' ? '—' : G.spaced(bon), dash(str(e.truckPlate)), dbl(e.liters) > 0 ? C.fmtLiters(dbl(e.liters)) : '—', U.money(num(e.amount))], w2, r2, false, z, false); z = !z;
        });
      }
      p.space(10);
      p.total('Solde', U.money(bal) + ' ' + cur(), 12, true, bal >= 0 ? Pdf.GREEN : Pdf.RED, 300);
      p.space(8);
      p.text('Merci de comparer avec votre cahier et de nous signaler tout code inconnu.', 9.5, false, Pdf.GREY);
      var first = true;
      deps.forEach(function (d) {
        var bm = photos[str(d.id)]; if (!bm) return;
        var maxH = 330, maxW = W - 2 * M, sc = Math.min(maxW / bm.naturalWidth, maxH / bm.naturalHeight);
        /* Le titre ne reste pas seul en bas d'une page : il passe à la page suivante avec la première photo (à reprendre dans l'application) */
        if (first) { p.need(bm.naturalHeight * sc + 64); p.section('Reçus des dépôts'); first = false; }
        p.need(bm.naturalHeight * sc + 30);
        p.text(U.date(num(d.date)) + ' · ' + str(d.method) + ' · ' + U.money(num(d.amount)) + ' ' + cur(), 10, true, Pdf.INK);
        p.image(bm, M, p.y + 2, maxW, maxH);
        p.y += bm.naturalHeight * sc + 14;
      });
      return { blob: p.save(), name: 'Releve-' + slug(name) + '-' + ymd(Date.now()) + '.pdf' };
    });
  };

  /* ---------- Reçu de dépôt ---------- */
  D.depositPdf = function (d) {
    brand();
    var id = str(d.id);
    return Promise.all([Pdf.img(str(S.company.logo)), d.hasPhoto === true ? G.photo(id).then(Pdf.img, function () { return null; }) : null]).then(function (im) {
      var W = Pdf.W, M = Pdf.M, p = new Pdf(S.companyName + ' · Reçu de dépôt'), top = head(p, im[0], 16, 60, false), bm = im[1];
      p.textAt('REÇU DE DÉPÔT', 330, top, W - M - 330, 20, true, Pdf.BLUE, 'r');
      p.textAt('Réf. ' + id.substring(0, 8).toUpperCase() + '\n' + U.date(num(d.date)), 330, top + 30, W - M - 330, 10, true, Pdf.INK, 'r');
      p.y = top + 90;
      if (G.isCancelled(d)) { p.text('DÉPÔT ANNULÉ · motif : ' + str(d.cancelReason), 12, true, Pdf.RED); p.space(6); }
      p.kpis(['Montant déposé', 'Station'], [U.money(num(d.amount)) + ' ' + cur(), str(d.stationName)], [Pdf.GREEN, Pdf.INK]);
      p.section('Détails');
      var w = [1.4, 3], r = [false, false], s = find(S.stations, str(d.stationId)), z = false;
      [['Station', str(d.stationName) + (!s || str(s.city) === '' ? '' : ' · ' + str(s.city))], ['Date', U.date(num(d.date))], ['Mode', str(d.method)],
        ['Montant en lettres', MOTS.of(num(d.amount), p.lang) + ' ' + cur()], ['Saisi par', dash(str(d.byName))], ['Note', dash(str(d.note))]].forEach(function (l) { p.row(l, w, r, false, z, false); z = !z; });
      p.space(8);
      p.text('Merci de confirmer la réception.', 9.5, false, Pdf.GREY);
      if (bm) {
        p.section('Photo du reçu');
        var maxW = W - 2 * M, maxH = Pdf.H - 56 - p.y;
        if (maxH < 160) maxH = 160;
        var sc = Math.min(maxW / bm.naturalWidth, maxH / bm.naturalHeight);
        p.image(bm, M + (maxW - bm.naturalWidth * sc) / 2, p.y, maxW, maxH);
        p.y += bm.naturalHeight * sc + 6;
      }
      return { blob: p.save(), name: 'Depot-' + slug(str(d.stationName)) + '-' + ymd(num(d.date)) + '.pdf' };
    });
  };

  /* ---------- Vérification d'un plein (les deux photos côte à côte) ---------- */
  D.fillPdf = function (e) {
    brand();
    var id = str(e.id);
    function ph(pid, on) { return on ? G.photo(pid).then(Pdf.img, function () { return null; }) : null; }
    return Promise.all([Pdf.img(str(S.company.logo)), ph(id, e.hasPhoto === true), ph(id + '_p', e.hasPump === true)]).then(function (im) {
      var W = Pdf.W, M = Pdf.M, p = new Pdf(S.companyName + ' · Vérification de plein'), top = head(p, im[0], 16, 60, false), a = im[1], b = im[2];
      p.textAt('VÉRIFICATION DE PLEIN', 300, top, W - M - 300, 18, true, Pdf.BLUE, 'r');
      var when = num(e.date) > 0 ? num(e.date) : num(e.createdAt);
      p.textAt('Bon n° ' + G.spaced(str(e.bonCode)) + '\n' + U.dateTime(when), 300, top + 28, W - M - 300, 10, true, Pdf.INK, 'r');
      p.y = top + 86;
      if (G.isCancelled(e)) { p.text('PLEIN ANNULÉ', 12, true, Pdf.RED); p.space(6); }
      p.kpis(['Montant', 'Litres', 'Station'], [U.money(num(e.amount)) + ' ' + cur(), C.fmtLiters(dbl(e.liters)) + ' L', str(e.stationName)], [Pdf.GREEN, Pdf.INK, Pdf.INK]);
      p.section('Détails');
      var w = [1.4, 3], r = [false, false], z = false;
      [['N° de bon', dash(G.spaced(str(e.bonCode)))], ['Bon demandé', num(e.bonAt) > 0 ? U.dateTime(num(e.bonAt)) : '-'], ['Véhicule', dash(str(e.truckPlate))], ['Chauffeur', dash(str(e.byName))],
        ['Prix au litre', G.priceText(e) + ' ' + cur()], ['Compteur', num(e.odometer) > 0 ? U.money(num(e.odometer)) + ' km' : '-']].forEach(function (l) { p.row(l, w, r, false, z, false); z = !z; });
      p.space(6);
      p.text('Merci de confirmer ce plein.', 9.5, false, Pdf.GREY);
      if (a || b) {
        p.section(a && b ? 'Photo du reçu · Photo de la pompe' : a ? 'Photo du reçu' : 'Photo de la pompe');
        var gap = 10, full = W - 2 * M, maxH = Pdf.H - 56 - p.y;
        if (maxH < 160) maxH = 160;
        var pics = a && b ? [a, b] : [a || b], colW = pics.length === 2 ? (full - gap) / 2 : full, used = 0;
        pics.forEach(function (bm, i) {
          var sc = Math.min(colW / bm.naturalWidth, maxH / bm.naturalHeight), iw = bm.naturalWidth * sc;
          p.image(bm, M + i * (colW + gap) + (colW - iw) / 2, p.y, colW, maxH);
          used = Math.max(used, bm.naturalHeight * sc);
        });
        p.y += used + 6;
      }
      return { blob: p.save(), name: 'Plein-' + slug(str(e.stationName)) + '-bon-' + str(e.bonCode).replace(/[^0-9A-Za-z]/g, '') + '.pdf' };
    });
  };
})();
