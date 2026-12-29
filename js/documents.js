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
    return I.need(lg).then(function () { return Promise.all([G.logoImg(), Pdf.img(str(S.company.payQr))]); }).then(function (im) {
      var logo = im[0], qr = im[1], W = Pdf.W, M = Pdf.M, draft = no === D.DRAFT;
      var p = new Pdf(S.companyName + ' · Facture ' + no, lg);
      /* Présentation comme la facture de Gestion SU (demande du propriétaire, 26/12/2026) : bande de couleur en haut, titre et numéro à droite,
         la date et l'heure dans un petit cadre, la pastille de l'état, puis deux cases : le client et le transport. */
      var price = num(t.price), paid = C.paidForTrip(str(t.id)), rest = price - paid;
      p.band();
      var top = head(p, logo, 16, 62, true);
      p.textAt('FACTURE', 360, top - 4, W - M - 360, 25, true, Pdf.BLUE, 'r');
      var hy = top + 28;
      if (draft) { p.pillAt('BROUILLON', W - M, hy, 9.5, '#FEF2F2', Pdf.RED, Pdf.RED); hy += 24; p.textAt('Sans valeur comptable', 360, hy, W - M - 360, 9, false, Pdf.GREY, 'r'); hy += 14; }
      else {
        p.textAt('N° ' + no, 360, hy, W - M - 360, 11.5, true, Pdf.INK, 'r'); hy += 18;
        var hd = new Date(at), hm = (hd.getHours() < 10 ? '0' : '') + hd.getHours() + ':' + (hd.getMinutes() < 10 ? '0' : '') + hd.getMinutes();
        p.pillAt(U.date(at) + '  ·  ' + hm, W - M, hy, 9.5, '#EFF6FF', Pdf.INK, Pdf.BLUE); hy += 24;
        if (price > 0) p.pillAt(rest <= 0 ? 'PAYÉE' : paid > 0 ? 'Partiel' : 'Impayé', W - M, hy, 9, rest <= 0 ? Pdf.GREEN : paid > 0 ? Pdf.AMBER : Pdf.RED, rest > 0 && paid > 0 ? Pdf.INK : Pdf.WHITE);
      }
      p.y = top + 104;
      /* Les deux cases : le client à gauche, le transport à droite */
      var cl = find(S.clients, str(t.clientId)), ci = '';
      if (cl) {
        if (str(cl.address) !== '') ci += str(cl.address) + '\n';
        if (str(cl.phone) !== '') ci += 'Tél. ' + str(cl.phone) + '\n';
        if (str(cl.ninea) !== '') ci += 'NINEA : ' + str(cl.ninea);
      }
      ci = ci.trim();
      var ti = C.route(t) + '\n' + 'Date du voyage : ' + U.date(num(t.departAt)) + (str(t.driverName) === '' ? '' : '\n' + 'Chauffeur : ' + str(t.driverName));
      var cw = (W - 2 * M - 14) / 2, cname = dash(cl ? str(cl.name) : str(t.client)), plate = str(t.truckPlate);
      var h1 = 24 + p.measure(cname, cw - 28, 12, true) + (ci ? p.measure(ci, cw - 28, 9.5, false) + 4 : 0) + 12;
      var h2 = 24 + (plate ? 24 : 0) + p.measure(ti, cw - 28, 9.5, false) + 12, bh = Math.max(h1, h2, 78);
      function caseBox(x, title) {
        p.roundRect(x, p.y, x + cw, p.y + bh, 7, '#F8FAFC'); p.roundStroke(x, p.y, x + cw, p.y + bh, 7, Pdf.LINE, 1);
        p.rect(x, p.y + 9, x + 3.5, p.y + 30, Pdf.BLUE);
        p.textAt(title, x + 14, p.y + 9, cw - 28, 8.5, true, Pdf.GREY, 'n');
      }
      caseBox(M, 'FACTURÉ À');
      var yy = p.y + 24; yy += p.textAt(cname, M + 14, yy, cw - 28, 12, true, Pdf.INK, 'n') + 4;
      if (ci) p.textAt(ci, M + 14, yy, cw - 28, 9.5, false, Pdf.GREY, 'n');
      var x2 = M + cw + 14; caseBox(x2, 'Transport'); yy = p.y + 24;
      if (plate) {   /* la plaque dans son petit cadre, comme sur les factures de Gestion SU */
        p.c.font = 'bold 11px sans-serif'; var pw0 = Math.min(cw - 28, plate.length * 7.4 + 16);
        p.roundRect(x2 + 14, yy, x2 + 14 + pw0, yy + 18, 3, Pdf.WHITE); p.roundStroke(x2 + 14, yy, x2 + 14 + pw0, yy + 18, 3, Pdf.INK, 1.2);
        p.textAt(plate, x2 + 14, yy + 3, pw0, 11, true, Pdf.INK, 'c'); yy += 24;
      }
      p.textAt(ti, x2 + 14, yy, cw - 28, 9.5, false, Pdf.INK, 'n');
      p.y += bh + 18;
      /* Le tableau, les totaux et les paiements, comme la facture de Gestion SU (le propriétaire, 27/12/2026 : « la facture doit être comme celle de Gestion SU ») :
         en-tête sombre arrondi « Désignation, Qté × prix, Montant », le titre de la partie souligné, le sous-total, le cadre du total à droite,
         chaque paiement sur sa ligne (« Payé (moyen) »), la bande « Reste à payer » seulement s'il reste quelque chose, et « Merci de votre confiance ! » à gauche.
         Plus de tampon penché « PAYÉE » : la pastille du haut le dit déjà. */
      var L = M, R = W - M, sub = '';
      if (str(t.cargo) !== '') sub = (str(t.loadType) === 'voyageurs' ? 'Passagers : ' : 'Marchandise : ') + str(t.cargo);
      p.roundRect(L, p.y, R, p.y + 24, 5, Pdf.NAVY);
      p.textAt('DÉSIGNATION', L + 12, p.y + 7, 200, 9, true, Pdf.WHITE, 'l'); p.textAt('QTÉ × PRIX', 300, p.y + 7, 130, 9, true, Pdf.WHITE, 'r'); p.textAt(I.tr('MONTANT', lg) + ' (' + cur() + ')', 430, p.y + 7, R - 12 - 430, 9, true, Pdf.WHITE, 'r');
      p.y += 34;
      var st0 = p.textAt('TRANSPORT', L + 12, p.y, 200, 10, true, Pdf.BLUE, 'l'); p.rect(L + 12, p.y + st0 + 1, L + 12 + 62, p.y + st0 + 2.2, Pdf.BLUE); p.y += st0 + 10;
      var des = 'Transport ' + C.route(t), dh = p.measure(des, 270, 10.5, false) + (sub ? p.measure(sub, 270, 9, false) + 2 : 0) + 14 + 12;
      p.rect(L, p.y, R, p.y + dh, '#F3F5F9');
      var dy = p.y + 8; dy += p.textAt(des, L + 12, dy, 270, 10.5, false, Pdf.INK, 'n') + 2;
      if (sub) dy += p.textAt(sub, L + 12, dy, 270, 9, false, Pdf.GREY, 'n') + 2;
      p.textAt('Date du voyage : ' + U.date(num(t.departAt)), L + 12, dy, 270, 9, false, Pdf.GREY, 'n');
      p.textAt('1 × ' + U.money(price), 300, p.y + 8, 130, 10, false, Pdf.GREY, 'r'); p.textAt(U.money(price), 430, p.y + 8, R - 12 - 430, 10.5, true, Pdf.INK, 'r');
      p.y += dh + 8;
      p.textAt('Sous-total transport', 250, p.y, 180, 9.5, false, Pdf.GREY, 'r'); p.textAt(U.money(price), 430, p.y, R - 12 - 430, 10.5, true, Pdf.INK, 'r');
      p.y += 18; p.rect(L, p.y, R, p.y + 1, Pdf.LINE); p.y += 14;
      /* le cadre du total, à droite ; à gauche, le merci et le montant en lettres */
      var bx = 318, ty0 = p.y, mx = R - 12;
      p.roundRect(bx, ty0, R, ty0 + 34, 7, '#F3F5F9'); p.roundStroke(bx, ty0, R, ty0 + 34, 7, Pdf.LINE, 1);
      p.textAt('Total', bx + 12, ty0 + 10, 100, 12, true, Pdf.INK, 'l'); p.textAt(U.money(price) + ' ' + cur(), bx + 70, ty0 + 9, mx - bx - 70, 13, true, Pdf.INK, 'r');
      p.textAt('Merci de votre confiance !', L, ty0 + 4, bx - L - 16, 13, true, Pdf.INK, 'l');
      var words = MOTS.of(price, lg);
      var wh = p.textAt('Arrêtée la présente facture à la somme de : ' + words.charAt(0).toUpperCase() + words.substring(1) + ' ' + I.tr(PAYS.words(G.country()), lg) + '.', L, ty0 + 26, bx - L - 16, 9, false, Pdf.GREY, 'n');
      var yb = ty0 + 44, pays = S.payments.filter(function (x) { return str(x.tripId) === str(t.id) && x.cancelled !== true; }).sort(function (x, y) { return num(y.date) - num(x.date); });
      pays.forEach(function (x) {
        p.textAt(I.tr('Payé', lg) + ' (' + I.tr(str(x.method), lg) + ') · ' + U.date(num(x.date)), bx + 12, yb, 170, 9.5, false, Pdf.GREY, 'l'); p.textAt(U.money(num(x.amount)), bx + 150, yb, mx - bx - 150, 10, true, Pdf.INK, 'r'); yb += 16;
      });
      if (pays.length > 1) { p.textAt('Total payé', bx + 12, yb, 150, 10, true, Pdf.GREEN, 'l'); p.textAt(U.money(paid), bx + 150, yb, mx - bx - 150, 10.5, true, Pdf.GREEN, 'r'); yb += 16; }
      if (!pays.length) { p.textAt('Payé', bx + 12, yb, 150, 9.5, false, Pdf.GREY, 'l'); p.textAt(U.money(paid), bx + 150, yb, mx - bx - 150, 10, true, Pdf.INK, 'r'); yb += 16; }
      if (rest > 0) {
        yb += 4; p.roundRect(bx, yb, R, yb + 32, 7, Pdf.RED);
        p.textAt('Reste à payer', bx + 12, yb + 9, 130, 12, true, Pdf.WHITE, 'l'); p.textAt(U.money(rest) + ' ' + cur(), bx + 110, yb + 8, mx - bx - 110, 14, true, Pdf.WHITE, 'r');
        yb += 36;
      }
      p.y = Math.max(yb, ty0 + 26 + wh) + 14;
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
      p.space(16);
      var note = str(S.company.invoiceNote);
      /* les moyens de l'entreprise, sinon ceux de son pays (v45) */
      var par = C.payMethods().filter(function (m) { return m !== 'Espèces' && m !== 'PI-SPI' && !/virement|ch[eè]que|carte/i.test(m); }).slice(0, 2);
      p.text(note === '' ? I.tr('Paiement par', lg) + ' ' + par.map(function (m) { return m + ', '; }).join('') + I.tr('virement ou espèces', lg) + '. ' + I.tr('Merci pour votre confiance', lg) + '.' : note, 9.5, false, Pdf.GREY);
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
    return Promise.all([G.logoImg()].concat(ids.map(function (id) { return G.photo(id).then(Pdf.img, function () { return null; }); }))).then(function (im) {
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
    return Promise.all([G.logoImg(), d.hasPhoto === true ? G.photo(id).then(Pdf.img, function () { return null; }) : null]).then(function (im) {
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
    return Promise.all([G.logoImg(), ph(id, e.hasPhoto === true), ph(id + '_p', e.hasPump === true)]).then(function (im) {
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

  /* ---------- Rapport d'un mois (buildReport) ---------- */
  function inR(v, s, e) { return v >= s && v < e; }
  /* Les salaires et avances vraiment versés pendant une période, le plus ancien d'abord (une prime ou une retenue n'est pas une sortie d'argent) */
  function paidOut(s, e) { return S.payroll.filter(function (x) { var k = str(x.kind); return (k === 'salaire' || k === 'avance') && inR(num(x.date), s, e); }).sort(function (a, b) { return num(a.date) - num(b.date); }); }
  D.reportPdf = function (s, e, label) {
    brand();
    return G.logoImg().then(function (logo) {
      var W = Pdf.W, M = Pdf.M, p = new Pdf(S.companyName + ' · Rapport ' + label), x0 = M;
      if (logo) { p.image(logo, M, M, 54, 54); x0 = M + 64; }
      p.textAt(S.companyName, x0, M, 300, 15, true, Pdf.NAVY, 'l');
      p.textAt('Rapport mensuel · ' + label, x0, M + 22, 300, 11, false, Pdf.GREY, 'l');
      p.textAt('Édité le ' + U.dateTime(Date.now()) + '\npar ' + S.userName, 360, M, W - M - 360, 8.5, false, Pdf.GREY, 'r');
      p.y = M + 70;

      var billed = 0, spent = 0, mt = [], me = [], z, w, r;
      S.trips.forEach(function (t) { if (inR(num(t.departAt), s, e)) { mt.push(t); billed += num(t.price); } });
      mt.sort(function (a, b) { return num(a.departAt) - num(b.departAt); });
      S.expenses.forEach(function (x) { if (inR(num(x.date), s, e)) { me.push(x); spent += num(x.amount); } });
      /* Les salaires et avances versés comptent dans les dépenses, comme sur la page du mois (C.periodFigures) : un seul bénéfice partout (v70) */
      var pays = paidOut(s, e), sal = 0; pays.forEach(function (x) { sal += num(x.amount); }); spent += sal;
      var cashed = C.paymentsSince(s, e);
      p.kpis(["Chiffre d'affaires", 'Encaissé', 'Dépenses', 'Bénéfice'], [U.money(billed), U.money(cashed), U.money(spent), U.money(billed - spent)],
        [Pdf.INK, Pdf.GREEN, Pdf.RED, billed - spent >= 0 ? Pdf.GREEN : Pdf.RED]);
      p.text(mt.length + ' voyage(s) · montants en ' + cur() + " · bénéfice = chiffre d'affaires − dépenses.", 8.5, false, Pdf.GREY);
      p.text(G.canPay() ? 'Les dépenses comprennent les salaires et les avances versés.' : 'Salaires et avances non compris dans ce rapport.', 8.5, !G.canPay(), G.canPay() ? Pdf.GREY : Pdf.RED);

      p.section('Voyages du mois');
      w = [1.75, 2.8, 1.85, 1.9, 1.5, 1.3, 1.5]; r = [false, false, false, false, true, true, true];   /* date et plaque un peu plus larges que dans l'application : elles passaient sur deux lignes */
      p.row(['Date', 'Trajet', 'Véhicule', 'Chauffeur', 'Prix', 'Frais', 'Bénéfice'], w, r, true, false, false);
      z = false;
      mt.forEach(function (t) {
        var fr = C.tripExpenses(str(t.id));
        p.row([U.date(num(t.departAt)), C.route(t), str(t.truckPlate), str(t.driverName), U.money(num(t.price)), U.money(fr), U.money(num(t.price) - fr)], w, r, false, z, false);
        z = !z;
      });
      if (!mt.length) p.text('Aucun voyage ce mois.', 9.5, false, Pdf.GREY);

      p.section('Par véhicule');
      w = [1.9, 1.3, 1.7, 1.7, 1.7, 1.4, 1.4]; r = [false, true, true, true, true, true, true];
      p.row(['Véhicule', 'Voyages', 'Recettes', 'Dépenses', 'Bénéfice', 'Carburant', 'L/100 km'], w, r, true, false, false);
      z = false;
      S.trucks.forEach(function (tr) {
        var id = str(tr.id), n = 0, rec = 0, dep = 0, lit = 0, c = C.consumption(id);
        mt.forEach(function (t) { if (str(t.truckId) === id) { n++; rec += num(t.price); } });
        me.forEach(function (x) { if (str(x.truckId) === id) { dep += num(x.amount); if (str(x.category) === C.FUEL) lit += dbl(x.liters); } });
        p.row([str(tr.plate), String(n), U.money(rec), U.money(dep), U.money(rec - dep), lit > 0 ? Math.round(lit) + ' L' : '-', c > 0 ? C.f1(c) : '-'], w, r, false, z, false);
        z = !z;
      });

      if (sal > 0) { p.y += 4; p.text('Les salaires et avances ne sont pas partagés entre les véhicules : ils sont comptés dans le bénéfice du mois.', 8.5, false, Pdf.GREY); }

      p.section('Par chauffeur');
      w = [3, 1.4, 2, 1.6, 1.6]; r = [false, true, true, true, true];
      p.row(['Chauffeur', 'Missions', 'Dépenses saisies', 'Sans reçu', 'À vérifier'], w, r, true, false, false);
      z = false;
      S.drivers.forEach(function (d) {
        var id = str(d.id), n = 0, noPhoto = 0, todo = 0, dep = 0;
        mt.forEach(function (t) { if (str(t.driverId) === id) n++; });
        me.forEach(function (x) { if (str(x.driverId) === id) { dep += num(x.amount); if (x.hasPhoto !== true) noPhoto++; if (C.toCheck(x)) todo++; } });
        p.row([str(d.name), String(n), U.money(dep), String(noPhoto), String(todo)], w, r, false, z, false);
        z = !z;
      });

      if (pays.length) {
        p.section('Salaires et avances');
        w = [3, 2, 1.7, 1.7, 1.7]; r = [false, false, true, true, true];
        p.row(['Nom', 'Poste', 'Salaire versé', 'Avances', 'Total'], w, r, true, false, false);
        var who = {}, order = [];
        pays.forEach(function (x) { var k = str(x.staffId); if (!who[k]) { who[k] = [str(x.name), str(x.role), 0, 0]; order.push(k); } who[k][str(x.kind) === 'avance' ? 3 : 2] += num(x.amount); });
        order.sort(function (a, b) { return who[b][2] + who[b][3] - who[a][2] - who[a][3]; });
        z = false;
        order.forEach(function (k) { var a = who[k]; p.row([a[0], a[1], U.money(a[2]), U.money(a[3]), U.money(a[2] + a[3])], w, r, false, z, false); z = !z; });
        p.row(['Total', '', '', '', U.money(sal)], w, r, false, false, true);
      }

      var byCat = {}, cats;
      me.forEach(function (x) { byCat[str(x.category)] = (byCat[str(x.category)] || 0) + num(x.amount); });
      if (sal > 0) byCat['Salaires et avances'] = sal;
      cats = Object.keys(byCat).sort(function (a, b) { return byCat[b] - byCat[a]; });
      if (cats.length) {
        p.section('Dépenses par catégorie');
        w = [4, 2, 1.2]; r = [false, true, true];
        p.row(['Catégorie', 'Montant', 'Part'], w, r, true, false, false);
        z = false;
        cats.forEach(function (k) { p.row([k, U.money(byCat[k]), (spent > 0 ? Math.round(byCat[k] * 100 / spent) : 0) + ' %'], w, r, false, z, false); z = !z; });
      }

      if (S.clients.length) {
        p.section('Créances clients (à ce jour)');
        w = [4, 2, 2, 2]; r = [false, true, true, true];
        p.row(['Client', 'Facturé', 'Payé', 'Reste'], w, r, true, false, false);
        z = false;
        S.clients.forEach(function (cl) {
          var b = C.clientBalance(str(cl.id));
          if (b[0] === 0 && b[1] === 0) return;
          p.row([str(cl.name), U.money(b[0]), U.money(b[1]), U.money(Math.max(0, b[2]))], w, r, false, z, b[2] > 0);
          z = !z;
        });
      }

      p.section("Points d'attention");
      var todoAll = 0, noPhotoAll = 0, any = false;
      me.forEach(function (x) { if (C.toCheck(x)) todoAll++; if (str(x.byRole) === 'chauffeur' && x.hasPhoto !== true) noPhotoAll++; });
      C.fuelAnomalies(s, e).forEach(function (a) {
        p.text('• Carburant anormal : ' + a[1] + ' le ' + a[0] + ' : ' + a[2] + ' L/100 km (moyenne ' + a[3] + ')' + (a[4] === '' ? '' : ', saisi par ' + a[4]), 9.5, false, Pdf.RED); any = true;
      });
      if (todoAll > 0) { p.text('• ' + todoAll + ' dépense(s) de chauffeurs pas encore vérifiée(s).', 9.5, false, Pdf.INK); any = true; }
      if (noPhotoAll > 0) { p.text('• ' + noPhotoAll + ' dépense(s) de chauffeurs sans photo de reçu.', 9.5, false, Pdf.INK); any = true; }
      C.alerts().forEach(function (a) { p.text('• ' + a[0] + ' : ' + a[1], 9.5, false, a[2] === 'r' ? Pdf.RED : Pdf.INK); any = true; });
      if (!any) p.text('Rien à signaler.', 9.5, false, Pdf.GREEN);
      return { blob: p.save(), name: 'Rapport-' + label.replace(/ /g, '-') + '.pdf' };
    });
  };

  /* ---------- Export d'un mois pour Excel (buildCsv) : voyages, dépenses, paiements ---------- */
  function csv(v) {
    var s = v == null ? '' : String(v).replace(/\r/g, ' ').replace(/\n/g, ' ');
    if (s.indexOf(';') >= 0 || s.indexOf('"') >= 0) s = '"' + s.replace(/"/g, '""') + '"';
    return s;
  }
  D.exportCsv = function (s, e, label) {
    var sb = '\ufeff' + 'VOYAGES ' + label + '\n' + I.t('Date;Trajet;Client;Véhicule;Chauffeur;Prix;Frais;Bénéfice;Payé;Reste;Facture;Statut') + '\n';
    C.sortedTrips().forEach(function (t) {
      if (!inR(num(t.departAt), s, e)) return;
      var id = str(t.id), price = num(t.price), fr = C.tripExpenses(id), paid = C.paidForTrip(id), cl = find(S.clients, str(t.clientId));
      sb += [U.date(num(t.departAt)), csv(C.route(t)), csv(cl ? str(cl.name) : str(t.client)), csv(str(t.truckPlate)), csv(str(t.driverName)), price, fr, price - fr, paid, price - paid,
        csv(str(t.invoiceNo)), str(t.status) === 'en_cours' ? 'En cours' : 'Terminé'].join(';') + '\n';
    });
    sb += '\n' + 'DÉPENSES ' + label + '\n' + I.t('Date;Catégorie;Montant;Véhicule;Voyage;Saisi par;Litres;Compteur km;Payé avec;Reçu;Vérifié;Note') + '\n';
    S.expenses.filter(function (x) { return inR(num(x.date), s, e); }).sort(function (a, b) { return num(a.date) - num(b.date); }).forEach(function (x) {
      var t = find(S.trips, str(x.tripId));
      sb += [U.date(num(x.date)), csv(str(x.category)), num(x.amount), csv(str(x.truckPlate)), csv(t ? C.route(t) : ''), csv(str(x.byName)), dbl(x.liters) > 0 ? C.fmtLiters(dbl(x.liters)) : '',
        num(x.odometer) > 0 ? num(x.odometer) : '', x.fromAdvance === true ? 'Frais de voyage' : 'Caisse', x.hasPhoto === true ? 'Oui' : 'Non', C.toCheck(x) ? 'Non' : 'Oui', csv(str(x.note))].join(';') + '\n';
    });
    sb += '\n' + 'PAIEMENTS CLIENTS ' + label + '\n' + I.t('Date;Client;Montant;Mode;Référence') + '\n';
    S.payments.forEach(function (pm) {
      if (!inR(num(pm.date), s, e)) return;
      sb += [U.date(num(pm.date)), csv(str(pm.clientName)), num(pm.amount), csv(str(pm.method)), csv(str(pm.note))].join(';') + '\n';
    });
    var out = paidOut(s, e);
    if (out.length) {
      sb += '\n' + 'SALAIRES ET AVANCES ' + label + '\n' + I.t('Date;Nom;Poste;Mois;Type;Montant;Mode;Note') + '\n';
      out.forEach(function (x) { sb += [U.date(num(x.date)), csv(str(x.name)), csv(str(x.role)), csv(str(x.month)), csv(C.kindLabel(str(x.kind))), num(x.amount), csv(str(x.method)), csv(str(x.note))].join(';') + '\n'; });
    }
    return { blob: new Blob([sb], { type: 'text/csv;charset=utf-8' }), name: 'Export-' + label.replace(/ /g, '-') + '.csv', text: sb };
  };

  /* ---------- Reçu de salaire d'une personne pour un mois (payslipPdf). p = [id, nom, poste, téléphone] ---------- */
  D.payslipPdf = function (p0, month, ml) {
    brand();
    var st = C.payState(p0[0], month);
    var lines = S.payroll.filter(function (x) { return str(x.staffId) === p0[0] && str(x.month) === month; }).sort(function (a, b) { return num(a.date) - num(b.date); });
    return G.logoImg().then(function (logo) {
      var W = Pdf.W, M = Pdf.M, pdf = new Pdf(S.companyName + ' · Reçu de salaire ' + ml), x0 = M, info = '', co = S.company;
      if (logo) { pdf.image(logo, M, M, 60, 60); x0 = M + 72; }
      pdf.textAt(S.companyName, x0, M, 300, 16, true, Pdf.NAVY, 'l');
      if (str(co.address) !== '') info += str(co.address) + '\n';
      if (str(co.ninea) !== '') info += 'NINEA : ' + str(co.ninea);
      pdf.textAt(info.trim(), x0, M + 22, 300, 9, false, Pdf.GREY, 'l');
      pdf.textAt('REÇU DE SALAIRE', 330, M, W - M - 330, 18, true, Pdf.BLUE, 'r');
      pdf.textAt('Période : ' + ml, 330, M + 26, W - M - 330, 10, true, Pdf.INK, 'r');
      pdf.y = M + 90;
      pdf.text('Employé : ' + p0[1] + '\nPoste : ' + p0[2] + (p0[3] === '' ? '' : '\nTéléphone : ' + p0[3]), 11, false, Pdf.INK);
      pdf.space(10);
      var w = [5, 2], r = [false, true], net = st[0] + st[1] - st[2];
      pdf.row(['Élément', 'Montant (' + cur() + ')'], w, r, true, false, false);
      pdf.row(['Salaire de base', U.money(st[0])], w, r, false, false, false);
      if (st[1] > 0) pdf.row(['Primes', '+ ' + U.money(st[1])], w, r, false, true, false);
      if (st[2] > 0) pdf.row(['Retenues', '- ' + U.money(st[2])], w, r, false, false, false);
      pdf.row(['Net à payer pour le mois', U.money(net)], w, r, false, false, true);
      pdf.space(12);
      pdf.section('Versements');
      var pw = [2, 2.2, 2.4, 2], pr = [false, false, false, true], z = false;
      pdf.row(['Date', 'Nature', 'Mode', 'Montant'], pw, pr, true, false, false);
      lines.forEach(function (x) {
        var k = str(x.kind);
        if (k !== 'salaire' && k !== 'avance') return;
        pdf.row([U.date(num(x.date)), C.kindLabel(k), str(x.method), U.money(num(x.amount))], pw, pr, false, z, false);
        z = !z;
      });
      pdf.space(8);
      pdf.total('Total versé', U.money(st[3] + st[4]) + ' ' + cur(), 11, true, Pdf.GREEN, 330);
      pdf.total(st[5] > 0 ? 'Reste à payer' : 'Solde', U.money(Math.max(0, st[5])) + ' ' + cur(), 12, true, st[5] > 0 ? Pdf.RED : Pdf.GREEN, 330);
      pdf.space(10);
      var words = MOTS.of(st[3] + st[4], pdf.lang);
      pdf.text('Arrêté le présent reçu à la somme versée de : ' + words.charAt(0).toUpperCase() + words.substring(1) + ' ' + I.tr(PAYS.words(G.country()), pdf.lang) + '.', 9.5, false, Pdf.INK);
      pdf.space(40);
      pdf.need(60);
      pdf.textAt("L'employeur", M, pdf.y, 200, 10, true, Pdf.INK, 'l');
      pdf.textAt("L'employé(e)", 330, pdf.y, W - M - 330, 10, true, Pdf.INK, 'r');
      return { blob: pdf.save(), name: 'Recu-salaire-' + slug(p0[1]) + '-' + month + '.pdf' };
    });
  };
})();
