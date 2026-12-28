/* Gestion Transport Pro — Carburant : « Comptes station » (l'argent déposé chez une station, les pleins qui le font baisser,
   les dépôts) et « Bons de carburant » (le chauffeur demande, le responsable approuve avec un montant ou refuse avec un motif).
   Repris de MainActivity.java (renderStations, renderStation, renderDeposit, editStation, editDeposit, renderBons, fillBons,
   approveBonDialog, decideBon, notifyStationBon…), avec les mêmes mots et les mêmes cases. */
(function () {
  'use strict';
  var G = window.GTP, S = G.S, U = window.GTP_U, IC = window.GTP_IC, I = window.GTP_I18N, C = G.calc, ui = G.ui;
  var esc = U.esc, str = U.str, num = U.num, dbl = U.dbl, find = U.find, dash = U.dash;
  var BLUE = '#1E3A8A', BLUE_BG = '#EFF6FF', GREEN = '#047857', GREEN_BG = '#ECFDF5', RED = '#B91C1C', RED_BG = '#FEE2E2', ORANGE = '#92400E', ORANGE_BG = '#FEF3C7',
    GREY = '#4B5563', INK = '#111827', NAVY2 = '#1B2D52', DGREEN = '#065F46', FUELC = '#2563EB';
  function cur() { return G.cur(); }
  function tr(s) { return I.tr(s, I.lang); }
  function plain(s) { return String(s).replace(/\u00a0/g, ' '); }
  var spaced = function (c) { return G.spaced(c); };

  /* Touche « Voir les bons » en haut de Comptes station (addBonsCard) */
  function bonsCard() {
    var n = C.pendingBons().length;
    return n > 0 ? ui.notice('fuel', n + (n > 1 ? ' bons à approuver' : ' bon à approuver'), 'Voir', 'data-go="bons"', 'rouge') : '';
  }

  /* ---------- Comptes station : la liste ---------- */
  G.views.stations = function (ctx) {
    if (!S.fullHistory) { var cut = G.historyCutoff(); if (S.deposits.some(function (d) { return num(d.date) < cut; })) G.loadFullHistory(); }
    ctx.head({ title: 'Comptes station', sub: S.stations.length ? S.stations.length + ' station' + (S.stations.length > 1 ? 's' : '') : 'Argent déposé chez les stations',
      action: G.canEditStations() ? { label: '+ Station', act: 'stationNew' } : null });
    ctx.on('stationNew', function () { editStation(null); });
    if (!S.stations.length) {
      return '<div class="card"><b>Aucune station pour l\'instant.</b><p class="muted">Ajoutez la station où l\'entreprise dépose de l\'argent. Les chauffeurs pourront alors faire le plein avec un bon, et chaque plein sera déduit automatiquement du solde.</p>' +
        (G.canEditStations() ? '<button type="button" class="btn full sous" data-act="stationNew">Ajouter une station</button>' : '') + '</div>';
    }
    var list = S.stations.slice().sort(function (a, b) { return str(a.name).localeCompare(str(b.name), undefined, { sensitivity: 'base' }); }), total = 0, tdep = 0, tsrv = 0;
    list.forEach(function (s) { var b = C.stationBalance(str(s.id)); tdep += b[0]; tsrv += b[1]; total += b[2]; });
    var h = bonsCard() + ui.band([['Déposé · ' + cur(), U.money(tdep), '', 'd'], ['Servi · ' + cur(), U.money(tsrv), '#FCA5A5', 's'], ['Solde total · ' + cur(), U.money(total), total >= 0 ? '#86EFAC' : '#FCA5A5', 't']]);
    ctx.on('stat', function (a) {
      var k = a.getAttribute('data-arg');
      if (k !== 't') {
        ui.detail(k === 'd' ? 'Déposé' : 'Servi', U.money(k === 'd' ? tdep : tsrv) + ' ' + cur(), k === 'd' ? GREEN : RED, list.map(function (s) { var b = C.stationBalance(str(s.id)); return [str(s.name) + ' · ' + dash(str(s.city)), U.money(b[k === 'd' ? 0 : 1]) + ' ' + cur(), k === 'd' ? GREEN : RED, 'station/' + str(s.id)]; }),
          k === 'd' ? "L'argent déposé dans chaque station." : 'Le carburant servi par chaque station.');
        return;
      }
      ui.detail('Solde total', U.money(total) + ' ' + cur(), total >= 0 ? GREEN : RED, list.map(function (s) { var b = C.stationBalance(str(s.id))[2]; return [str(s.name) + ' · ' + dash(str(s.city)), U.money(b) + ' ' + cur(), b >= 0 ? GREEN : RED, 'station/' + str(s.id)]; }), 'Le solde de chaque station : ce qui est déposé, moins ce qui est servi.');
    });
    var rows = list.map(function (s) {
      var sid = str(s.id), bal = C.stationBalance(sid), fills = C.stationFills(sid), chk = 0, sd = C.stationDeposits(sid);
      fills.forEach(function (e) { if (C.toCheck(e)) chk++; });
      var sub = '<span>' + esc(dash(str(s.city)) + ' · ' + fills.length + ' plein(s)') + '</span>';
      sub += '<span>' + esc('Déposé ' + U.money(bal[0]) + ' · servi ' + U.money(bal[1])) + '</span>';
      if (sd.length) sub += '<span class="pos">' + esc('Dernier dépôt : ' + U.date(num(sd[0].date)) + ' · +' + U.money(num(sd[0].amount))) + '</span>';
      if (C.stationLow(sid)) sub += '<span class="fort" style="color:' + (bal[2] < 0 ? RED : ORANGE) + '">' + (bal[2] < 0 ? 'Solde négatif' : 'Solde bas') + '</span>';
      if (chk > 0) sub += '<span class="fort" style="color:' + ORANGE + '">' + esc(chk + ' à vérifier') + '</span>';
      return '<button type="button" class="item" data-go="station/' + esc(sid) + '" data-k="' + esc(str(s.name) + ' ' + str(s.city) + ' ' + str(s.phone)) + '">' + ui.badge('fuel', FUELC, BLUE_BG, 38) +
        '<span class="grow"><b>' + esc(str(s.name)) + '</b><span class="multi">' + sub + '</span></span><span class="val ' + (bal[2] >= 0 ? 'pos' : 'neg') + '">' + esc(U.money(bal[2])) + '</span>' + IC('chevron', 18, 'chev') + '</button>';
    });
    return h + ui.search('Chercher une station (nom, ville, téléphone)', rows.length) + ui.box(rows, ui.th('Station', 'Ville, pleins, dépôts', { badge: 38, val: 'Solde' })) +
      '<p class="small muted">Touchez une station pour voir son solde, ses pleins et ses dépôts. Les chauffeurs ne voient jamais le solde.</p>';
  };

  /* ---------- La page d'une station ---------- */
  function fillRow(e) {
    var id = str(e.id), bon = str(e.bonCode);
    var t1 = dash(str(e.truckPlate)) + (dbl(e.liters) > 0 ? ' · ' + C.fmtLiters(dbl(e.liters)) + ' L' : '');
    var t2 = dash(str(e.byName)) + (bon === '' ? '' : ' · Bon ' + bon) + ' · ' + U.dateTime(num(e.date));
    return '<button type="button" class="item exp" data-go="expense/' + esc(id) + '"><span class="grow"><b>' + esc(t1) + '</b><span>' + esc(t2) + '</span></span><span class="droite"><span class="val neg">' + esc(U.money(num(e.amount))) + '</span>' +
      (S.pendingIds[id] ? ui.pill('En attente', ORANGE_BG, ORANGE) : C.toCheck(e) ? ui.pill('À vérifier', ORANGE_BG, ORANGE) : e.verified === true ? ui.pill('Vérifié', GREEN_BG, DGREEN) : '') + '</span></button>';
  }
  function depositKey(d) { var a = num(d.amount); return U.money(a) + ' ' + a + ' ' + U.date(num(d.date)) + ' ' + str(d.method) + ' ' + str(d.byName) + ' ' + str(d.note); }
  function depositRow(d, gone) {
    var id = str(d.id);
    return '<button type="button" class="item exp' + (gone ? ' annule' : '') + '" data-go="deposit/' + esc(id) + '">' + (d.hasPhoto === true ? '<img class="thumb" alt="" data-photo="' + esc(id) + '">' : ui.badge('money', GREEN, GREEN_BG, 46)) +
      '<span class="grow"><b>' + esc(U.date(num(d.date)) + ' · ' + str(d.method)) + '</b><span class="une' + (gone ? ' neg' : '') + '" data-notr>' + esc(gone ? 'Annulé : ' + str(d.cancelReason) : dash(str(d.byName)) + (str(d.note) === '' ? '' : ' · ' + str(d.note))) + '</span></span>' +
      '<span class="val ' + (gone ? 'barree' : 'pos') + '">' + esc('+' + U.money(num(d.amount))) + '</span>' + IC('chevron', 18, 'chev') + '</button>';
  }

  G.views.station = function (ctx) {
    var s = find(S.stations, ctx.arg);
    if (!s) { ctx.head({ title: 'Comptes station', back: true }); return '<div class="card"><p class="muted">Cette station est introuvable.</p></div>'; }
    var sid = str(s.id), bal = C.stationBalance(sid), avg = C.avgFill(sid);
    var sub = str(s.city) + (str(s.phone) === '' ? '' : (str(s.city) === '' ? '' : ' · ') + str(s.phone));
    ctx.head({ title: str(s.name), sub: sub || null, back: true });
    ctx.on('edit', function () { editStation(s); });
    ctx.on('deposit', function () { editDeposit(s); });
    ctx.on('statement', function () { statementDialog(s); });

    var top = ui.band([['Solde disponible · ' + cur(), U.money(bal[2]), bal[2] >= 0 ? '#86EFAC' : '#FCA5A5', 'sol'], ['Déposé · ' + cur(), U.money(bal[0]), '', 'dep'], ['Servi · ' + cur(), U.money(bal[1]), '#FCA5A5', 'srv']]), h = '<div class="card">';
    if (avg > 0 && bal[2] > 0) { var left = Math.floor(bal[2] / avg); h += '<div class="small muted">' + esc('≈ ' + left + ' plein' + (left > 1 ? 's' : '') + ' restant' + (left > 1 ? 's' : '')) + '</div>'; }
    if (bal[2] < 0) h += ui.note('Solde négatif : la station a servi plus que l\'argent déposé. Faites un dépôt ou vérifiez les pleins.', RED, true);
    else if (avg > 0 && bal[2] < avg) h += ui.note('Solde bas : pensez à faire un dépôt.', ORANGE, true);
    var deps = C.stationDeposits(sid);
    if (deps.length) {
      var ld = deps[0];
      h += '<button type="button" class="dernier" data-go="deposit/' + esc(str(ld.id)) + '">' + (ld.hasPhoto === true ? '<img class="thumb" alt="" data-photo="' + esc(str(ld.id)) + '">' : ui.badge('money', GREEN, '#fff', 40)) +
        '<span class="grow"><small>Dernier dépôt</small><b>' + esc(U.date(num(ld.date))) + '</b><small>' + esc(str(ld.method)) + '</small></span><b class="pos">' + esc('+' + U.money(num(ld.amount))) + '</b>' + IC('chevron', 18, 'chev') + '</button>';
    }
    ctx.on('stat', function (a) {
      if (a.getAttribute('data-arg') === 'sol') { ui.detail('Solde disponible', U.money(bal[2]) + ' ' + cur(), bal[2] >= 0 ? GREEN : RED, [['Déposé', U.money(bal[0]) + ' ' + cur(), GREEN], ['Servi', '− ' + U.money(bal[1]) + ' ' + cur(), RED]], "L'argent déposé, moins le carburant servi."); return; }
      if (a.getAttribute('data-arg') === 'dep') ui.detail('Déposé', U.money(bal[0]) + ' ' + cur(), GREEN, C.stationDeposits(sid).filter(function (d) { return d.cancelled !== true; }).map(function (d) {
        return [U.date(num(d.date)) + ' · ' + dash(str(d.method)), '+' + U.money(num(d.amount)), GREEN, 'deposit/' + str(d.id)]; }), "Chaque dépôt d'argent fait à cette station, le plus récent en haut.");
      else ui.detail('Servi', U.money(bal[1]) + ' ' + cur(), RED, C.stationFills(sid).map(function (e) {
        return [U.date(num(e.date)) + ' · ' + dash(str(e.byName)), U.money(num(e.amount)), RED, 'expense/' + str(e.id)]; }), 'Chaque plein servi par cette station, le plus récent en haut.');
    });
    h += '<div class="row2 sous">' + (G.canDeposit() ? '<button type="button" class="btn vert" data-act="deposit">+ Dépôt</button>' : '') + '<button type="button" class="btn ghost" data-act="statement">Relevé WhatsApp</button></div></div>';
    h = top + ui.fiche({ icon: 'fuel', color: FUELC, title: 'Fiche de la station', sub: str(s.name) + (sub ? ' · ' + sub : ''), act: G.canEditStations() ? 'edit' : '', label: 'Modifier la station',
      rows: ui.kv('Nom de la station', str(s.name)) + ui.kv('Ville ou quartier', dash(str(s.city))) + ui.kv('Téléphone du gérant', dash(str(s.phone))) + ui.kv('Position de la station', dbl(s.lat) !== 0 ? 'Position enregistrée ✓' : '—') }) + h;

    var fills = C.stationFills(sid), chk = 0;
    fills.forEach(function (e) { if (C.toCheck(e)) chk++; });
    h += ui.section('Pleins' + (chk > 0 ? ' · ' + chk + ' à vérifier' : ''), 'fuel', FUELC, !fills.length ? '<p class="muted">Aucun plein pour l\'instant.</p>'
      : ui.searchArea('st_fills', 'Chercher un plein : chauffeur, plaque, montant, date', function (q) {
        var out = [], n = 0, max = q.trim() === '' ? 60 : 200;
        fills.forEach(function (e) { if (n >= max || !U.found(q, G.expenseKey(e))) return; n++; out.push(fillRow(e)); });
        return out.length ? '<div class="list plat">' + out.join('') + '</div>' : '<p class="muted">Aucun plein ne correspond à la recherche.</p>';
      }));
    var gone = S.cDeposits.filter(function (d) { return str(d.stationId) === sid; });
    h += ui.section('Dépôts', 'money', GREEN, (!deps.length ? '<p class="muted">Aucun dépôt pour l\'instant.</p>' : '') + (deps.length + gone.length === 0 ? '' : ui.searchArea('st_deps', 'Chercher un dépôt : montant, date, moyen', function (q) {
      var out = [];
      deps.forEach(function (d) { if (U.found(q, depositKey(d))) out.push(depositRow(d, false)); });
      gone.forEach(function (d) { if (U.found(q, depositKey(d))) out.push(depositRow(d, true)); });
      return out.length ? '<div class="list plat">' + out.join('') + '</div>' : q.trim() === '' ? '' : '<p class="muted">Aucun dépôt ne correspond à la recherche.</p>';
    })));
    return h + '<p class="small muted">Le dépôt n\'est pas une dépense : seuls les pleins comptent dans les dépenses des voyages. Les chauffeurs ne voient jamais le solde.</p>';
  };

  /* ---------- Station : ajouter, modifier, retirer ---------- */
  function editStation(s) {
    var isNew = !s, pos = [s ? dbl(s.lat) : 0, s ? dbl(s.lng) : 0], X = C.X;
    var h = ui.field('Nom de la station', 'name', s ? str(s.name) : '', C.ex(X.STATION), { cap: 'words' }) +
      ui.field('Ville ou quartier', 'city', s ? str(s.city) : '', C.ex(X.STCITY), { cap: 'words' }) +
      ui.field('Téléphone du gérant (WhatsApp)', 'phone', s ? str(s.phone) : '', C.ex(X.PHONE), { type: 'tel' }) +
      '<div class="field"><span>Position de la station</span><p class="small ' + (pos[0] !== 0 ? 'pos' : 'muted') + '" data-pos>' + (pos[0] !== 0 ? 'Position enregistrée ✓' : 'Pas encore de position. Elle sert à proposer la station la plus proche au chauffeur.') +
      '</p><button type="button" class="btn ghost full" data-here>Je suis à la station : prendre la position</button></div>' +
      (!isNew && G.has('supprimer') ? '<button type="button" class="btn rougep full sous" data-retire>Retirer la station</button>' : '');
    var sh = ui.form(isNew ? 'Nouvelle station' : 'Modifier la station', h, 'Enregistrer', function (sh) {
      var n = sh.val('name');
      if (n === '') { ui.toast('Indiquez le nom de la station.'); return false; }
      var m = {}, k;
      if (s) for (k in s) if (Object.prototype.hasOwnProperty.call(s, k)) m[k] = s[k];
      m.name = n; m.city = sh.val('city'); m.phone = sh.val('phone'); m.lat = pos[0]; m.lng = pos[1];
      if (isNew) { m.createdAt = Date.now(); m.deleted = false; m.byName = S.userName; }
      G.save('stations', isNew ? null : str(s.id), m);
      G.audit(isNew ? 'Station ajoutée' : 'Station modifiée', n);
      ui.toast('Enregistré');
    });
    if (!sh) return;
    var pl = sh.body.querySelector('[data-pos]');
    sh.body.querySelector('[data-here]').onclick = function () {
      if (!navigator.geolocation) { ui.toast('Position introuvable. Activez la localisation et réessayez.'); return; }
      navigator.geolocation.getCurrentPosition(function (p) {
        pos[0] = p.coords.latitude; pos[1] = p.coords.longitude;
        pl.textContent = I.t('Position enregistrée ✓ (précision ' + Math.round(p.coords.accuracy) + ' m)'); pl.className = 'small pos';
      }, function (e) { ui.toast(e && e.code === 1 ? 'Autorisez la localisation, puis réessayez.' : 'Position introuvable. Activez la localisation et réessayez.'); }, { enableHighAccuracy: true, timeout: 15000 });
    };
    var rb = sh.body.querySelector('[data-retire]');
    if (rb) rb.onclick = function () {
      sh.after = function () {
        ui.confirm('Retirer cette station ?', "Elle n'apparaîtra plus pour les chauffeurs. Les pleins et dépôts restent dans les comptes.", 'OK', function () {
          G.update('stations', str(s.id), { deleted: true, deletedAt: Date.now() });
          G.audit('Station retirée', str(s.name));
        });
      };
      sh.close();
    };
  }
  G.editStation = editStation;

  /* ---------- Dépôts ---------- */
  function editDeposit(s) {
    var now = Date.now();
    var h = '<b class="gros3">' + esc(str(s.name)) + '</b>' + ui.moneyField('Montant déposé (' + cur() + ')', 'amount', 0, C.exMoney(1000000)) +
      ui.select('Mode de dépôt', 'method', C.depMethods().map(function (m) { return [m, m]; }), 'Espèces') + G.cpt.field('account', 'method') +
      ui.field('Date', 'date', G.dayValue(now), '', { type: 'date' }) + ui.field('Note (facultatif)', 'note', '', 'Ex. reçu n° 1452', { cap: 'sentences' }) +
      ui.photoPicker('Photo du reçu de dépôt (facultatif)');
    var sh = ui.form('Nouveau dépôt', h, 'Enregistrer', function (sh) {
      var amt = U.parseMoney(sh.val('amount')), date = G.dayPicked(sh.val('date'), now), method = sh.val('method');
      if (amt <= 0) { ui.toast('Indiquez le montant.'); return false; }
      if (C.isClosed(date)) { ui.toast('Ce mois est clôturé : choisissez une autre date.'); return false; }
      var ref = G.newRef('deposits'), b = G.batch();
      var m = { stationId: str(s.id), stationName: str(s.name), amount: amt, method: method, date: date, note: sh.val('note'), byUid: S.uid, byName: S.userName,
        createdAt: Date.now(), updatedAt: Date.now(), cancelled: false, hasPhoto: !!sh.photo };
      if (G.cpt.val(sh, 'account')) m.account = G.cpt.val(sh, 'account');
      if (sh.photo) b.set(G.col('receipts').doc(ref.id), { img: sh.photo, byUid: S.uid, createdAt: Date.now() });
      b.set(ref, m);
      b.commit().catch(G.refused());
      G.audit('Dépôt station', str(s.name) + ' · ' + U.money(amt) + ' ' + cur() + ' · ' + method);
      ui.toast('Dépôt enregistré');
    });
    G.cpt.wire(sh);
    if (sh) ui.photoWire(sh);
  }
  /* Message à la station après un dépôt (depositText) */
  function depositText(d, attached) {
    var sb = G.companyHeader() + tr('Bonjour,') + '\n\n' + tr('Nous avons effectué un dépôt sur notre compte carburant.') + '\n\n';
    sb += tr('Station') + ' : ' + str(d.stationName) + '\n' + tr('Montant') + ' : *' + U.money(num(d.amount)) + ' ' + cur() + '*\n' + tr('Date') + ' : ' + U.date(num(d.date)) + '\n' + tr('Mode') + ' : ' + tr(str(d.method)) + '\n';
    if (str(d.note) !== '') sb += tr('Note') + ' : ' + str(d.note) + '\n';
    sb += '\n' + tr(attached ? 'Le reçu est joint à ce message. Merci de nous confirmer la réception.' : 'Merci de nous confirmer la réception.') + '\n\n';
    return plain(sb + tr('Cordialement,') + '\n' + S.companyName);
  }
  function sendDeposit(d) {
    var s = find(S.stations, str(d.stationId)), phone = s ? str(s.phone) : '', id = str(d.id);
    function mark() { if (G.canDeposit()) G.col('deposits').doc(id).update({ sentAt: Date.now(), updatedAt: Date.now() }).catch(function () { }); }
    G.audit('Dépôt envoyé à la station', str(d.stationName) + ' · ' + U.money(num(d.amount)) + ' ' + cur());
    if (d.hasPhoto !== true) { G.waText(phone, depositText(d, false)); mark(); return; }
    var day = new Date(num(d.date)), name = 'Depot-' + day.getFullYear() + ('0' + (day.getMonth() + 1)).slice(-2) + ('0' + day.getDate()).slice(-2) + '-' + id.substring(0, 5) + '.jpg';
    G.sharePhoto(id, name, depositText(d, true), depositText(d, false), phone).then(function (ok) { if (ok) mark(); });
  }

  G.views.deposit = function (ctx) {
    var d = find(S.deposits, ctx.arg) || find(S.cDeposits, ctx.arg);
    if (!d) { ctx.head({ title: 'Dépôt', back: true }); return '<div class="card"><p class="muted">Ce dépôt est introuvable.</p></div>'; }
    var id = str(d.id), gone = G.isCancelled(d), s = find(S.stations, str(d.stationId));
    ctx.head({ title: 'Dépôt', sub: str(d.stationName) + ' · ' + U.date(num(d.date)), back: true });
    var h = '<div class="tete"><b class="gros2" style="color:' + (gone ? '#FCA5A5' : '#86EFAC') + '">' + esc('+' + U.money(num(d.amount)) + ' ' + cur()) + '</b><div class="pills">' + ui.pill(str(d.method), NAVY2, '#fff') + (gone ? ui.pill('Annulé', RED_BG, RED) : '') + '</div></div>';
    if (gone) h += '<div class="card rouge"><p class="note fort neg">' + esc('Dépôt annulé le ' + U.date(num(d.cancelledAt)) + ' par ' + dash(str(d.cancelledBy)) + ' · motif : ' + str(d.cancelReason)) + '</p><p class="small neg">Il ne compte plus dans le solde de la station.</p></div>';
    h += G.photoBox(id, d.hasPhoto === true, 'Pas de photo du reçu pour ce dépôt.');
    var det = ui.kv('Station', str(d.stationName), s ? { color: BLUE, bold: true, go: 'station/' + str(s.id) } : { bold: true }) + ui.kv('Montant', U.money(num(d.amount)) + ' ' + cur(), { color: GREEN, bold: true }) +
      ui.kv('Date', U.date(num(d.date))) + ui.kv('Mode', str(d.method)) + ui.kv('Saisi par', dash(str(d.byName))) + ui.kv('Saisi le', U.dateTime(num(d.createdAt)));
    if (str(d.note) !== '') det += '<div class="kv"><span>Note</span><b data-notr>' + esc(str(d.note)) + '</b></div>';
    if (num(d.sentAt) > 0) det += ui.kv('Dernier envoi préparé', U.dateTime(num(d.sentAt)));
    h += ui.section('Détails', 'money', GREEN, det);
    if (!gone) {
      h += '<button type="button" class="btn full vert sous" data-act="send">Envoyer à la station (WhatsApp)</button>';
      h += '<button type="button" class="btn full ghost sous" data-act="pdf">Envoyer en PDF</button>';
      if (G.canDeposit() && G.has('supprimer') && !C.isClosed(num(d.date))) h += '<button type="button" class="btn full rougep sous" data-act="cancel">Annuler le dépôt</button>';
    }
    ctx.on('send', function () { sendDeposit(d); });
    ctx.on('pdf', function () {
      ui.toast('Préparation du PDF…');
      G.docs.depositPdf(d).then(function (r) {
        G.pdfLast = r;
        G.sharePdf(r.blob, r.name, depositText(d, true), 'Reçu de dépôt', s ? str(s.phone) : '', function () { if (G.canDeposit()) G.col('deposits').doc(id).update({ sentAt: Date.now(), updatedAt: Date.now() }).catch(function () { }); });
        G.audit('Reçu de dépôt PDF', str(d.stationName) + ' · ' + U.money(num(d.amount)) + ' ' + cur());
      }, function (err) { ui.alert('PDF impossible', String(err && err.message || err)); });
    });
    ctx.on('cancel', function () {
      ui.askReason('Annuler ce dépôt ?', U.money(num(d.amount)) + ' ' + cur() + ' · ' + str(d.stationName), function (reason) {
        G.update('deposits', id, G.cancelFields(reason, ''));
        G.audit('Dépôt annulé', str(d.stationName) + ' · ' + U.money(num(d.amount)) + ' ' + cur() + ' · motif : ' + reason);
        ui.toast('Dépôt annulé');
      });
    });
    return h;
  };

  /* ---------- Relevé pour la station ---------- */
  function statementDialog(s) {
    var opts = ['Ce mois-ci', 'Le mois dernier', 'Depuis le début'];
    ui.choose('Relevé pour la station', opts.map(function (o, i) { return { label: o, value: i }; }), function (w) {
      var k = new Date(); k.setDate(1); k.setHours(0, 0, 0, 0);
      var start = k.getTime(), end = Infinity;
      if (w === 1) { end = start; k.setMonth(k.getMonth() - 1); start = k.getTime(); } else if (w === 2) start = 0;
      sendStatement(s, start, end, opts[w]);
    });
  }
  /* Relevé pour la station, en PDF avec les photos des reçus de dépôt (sendStationStatement) ; le message est copié pour la légende. */
  function sendStatement(s, start, end, label) {
    var sid = str(s.id), opening = 0, dep = 0, served = 0, deps = [], fills = [];
    C.stationDeposits(sid).forEach(function (d) { var t = num(d.date); if (t < start) opening += num(d.amount); else if (t < end) { deps.push(d); dep += num(d.amount); } });
    C.stationFills(sid).forEach(function (e) { var t = num(e.date); if (t < start) opening -= num(e.amount); else if (t < end) { fills.push(e); served += num(e.amount); } });
    deps.reverse(); fills.reverse();
    ui.toast('Préparation du relevé…');
    G.audit('Relevé station envoyé', str(s.name) + ' · ' + label);
    G.docs.statementPdf(s, deps, fills, opening, start, label).then(function (r) {
      var msg = G.companyHeader() + tr('Bonjour,') + '\n\n' + tr('Veuillez trouver ci-joint le relevé de notre compte carburant.') + '\n\n' + tr('Station') + ' : ' + str(s.name) + '\n' + tr('Période') + ' : ' + tr(label) + '\n' +
        tr('Solde') + ' : *' + U.money(opening + dep - served) + ' ' + cur() + '*\n\n' + tr('Merci de le comparer avec votre cahier et de nous signaler tout code inconnu.') + '\n\n' + tr('Cordialement,') + '\n' + S.companyName;
      G.pdfLast = r;
      G.sharePdf(r.blob, r.name, plain(msg), 'Relevé pour la station', str(s.phone));
    }, function (err) { ui.alert('Relevé impossible', String(err && err.message || err)); });
  }
  /* Le même relevé écrit en message, sans fichier (pas utilisé pour l'instant : gardé pour un appareil qui ne saurait pas joindre un PDF) */
  function statementText(s, start, end, label) {
    var sid = str(s.id), opening = 0, dep = 0, served = 0, deps = [], fills = [];
    C.stationDeposits(sid).forEach(function (d) { var t = num(d.date); if (t < start) opening += num(d.amount); else if (t < end) { deps.push(d); dep += num(d.amount); } });
    C.stationFills(sid).forEach(function (e) { var t = num(e.date); if (t < start) opening -= num(e.amount); else if (t < end) { fills.push(e); served += num(e.amount); } });
    deps.reverse(); fills.reverse();
    var sb = G.companyHeader() + tr('Bonjour,') + '\n\n' + tr('Relevé du compte carburant') + '\n\n' + tr('Station') + ' : ' + str(s.name) + '\n' + tr('Période') + ' : ' + tr(label) + '\n';
    if (start > 0) sb += tr('Solde au début') + ' : ' + U.money(opening) + ' ' + cur() + '\n';
    sb += tr('Total déposé') + ' : ' + U.money(dep) + ' ' + cur() + '\n' + tr('Total servi') + ' : ' + U.money(served) + ' ' + cur() + '\n' + tr('Solde') + ' : *' + U.money(opening + dep - served) + ' ' + cur() + '*\n';
    if (deps.length) sb += '\n*' + tr('Dépôts') + '*\n' + deps.map(function (d) { return U.date(num(d.date)) + ' · ' + tr(str(d.method)) + ' · +' + U.money(num(d.amount)); }).join('\n') + '\n';
    if (fills.length) {
      var max = 40, shown = fills.slice(0, max);
      sb += '\n*' + tr('Pleins') + '*\n' + shown.map(function (e) {
        return U.dateTime(num(e.date)) + (str(e.bonCode) === '' ? '' : ' · ' + tr('Bon') + ' ' + spaced(e.bonCode)) + (str(e.truckPlate) === '' ? '' : ' · ' + str(e.truckPlate)) + ' · ' + U.money(num(e.amount));
      }).join('\n') + '\n';
      if (fills.length > max) sb += '… ' + (fills.length - max) + ' ' + tr('autres') + '\n';
    }
    sb += '\n' + tr('Merci de le comparer avec votre cahier et de nous signaler tout code inconnu.') + '\n\n' + tr('Cordialement,') + '\n' + S.companyName;
    return plain(sb);
  }
  G.statementText = statementText;

  /* ---------- Bons de carburant (30 derniers jours) ---------- */
  var bonFilter = 0, bonStation = 0, bonDriver = 0, bonLastQ = '';
  function codeTxt(b) { var c = str(b.code); return c === '' ? '' : 'Code ' + spaced(c) + ' · '; }
  function bonKey(b) {
    var amt = num(b.amount);
    return str(b.byName) + ' ' + str(b.stationName) + ' ' + str(b.truckPlate) + ' ' + str(b.route) + ' ' + str(b.code) + ' ' + spaced(b.code) + ' ' + (amt > 0 ? U.money(amt) + ' ' + amt : '') + ' ' + U.dateTime(num(b.createdAt)) + ' ' +
      U.dateTime(num(b.usedAt)) + ' ' + str(b.decidedByName) + ' ' + str(b.reason) + ' ' + C.payLabel(b) + (C.isUrgentBon(b) ? ' urgence' : '');
  }
  /* Message à la station : « Bon n° 482 103 autorisé… » (bonStationText) */
  function bonStationText(b) {
    var amt = num(b.amount), pr = dbl(b.price), sb = G.companyHeader();
    sb += tr('Bon de carburant n°') + ' *' + spaced(b.code) + '* ' + tr('autorisé') + '\n\n' + tr('Station') + ' : ' + str(b.stationName) + '\n';
    if (str(b.truckPlate) !== '') sb += tr('Véhicule') + ' : ' + str(b.truckPlate) + '\n';
    sb += tr('Chauffeur') + ' : ' + str(b.byName) + '\n' + tr('Montant maximum') + ' : *' + U.money(amt) + ' ' + cur() + '*';
    if (pr > 0) sb += ' (' + C.fmtLiters(amt / pr) + ' L ' + tr('à') + ' ' + C.fmtPrice(pr) + ' ' + cur() + '/L)';
    sb += '\n' + tr("Valable jusqu'à") + ' *' + U.time(num(b.decidedAt) + C.BON_MS) + '*\n\n' + tr('Merci de servir ce chauffeur sur présentation de ce code.') + '\n' + tr('Approuvé par') + ' ' + str(b.decidedByName);
    return plain(sb);
  }
  function notifyStationBon(b) {
    var st = find(S.stations, str(b.stationId)), phone = st ? str(st.phone) : '', msg = bonStationText(b);
    if (phone === '') {
      ui.confirm('Numéro de la station manquant', 'Ajoutez le numéro WhatsApp de ' + str(b.stationName) + ' dans sa fiche (Comptes station › la station › Modifier). Vous pouvez aussi envoyer le message à un autre contact.', 'Envoyer quand même', function () { G.shareText(msg); }, false, 'Fermer');
      return;
    }
    G.waText(phone, msg);
    G.audit('Station prévenue du bon', str(b.stationName) + ' · ' + spaced(b.code));
  }
  /* Fenêtre d'un bon en cours : le message pour la station, avec « Prévenir la station » */
  function bonSheet(b) {
    var go = false;
    var sh = ui.sheet('Bon ' + spaced(b.code), '<p class="pre" data-notr>' + esc(bonStationText(b)) + '</p><div class="row2"><button type="button" class="btn ghost" data-close>Fermer</button><button type="button" class="btn" data-ok>Prévenir la station</button></div>',
      { onClose: function () { if (go) notifyStationBon(b); } });
    sh.body.querySelector('[data-ok]').onclick = function () { go = true; sh.close(); };
  }

  function bonsBody(q) {
    var all = S.bons.filter(function (b) { return U.found(q, bonKey(b)); }), n = [0, 0, 0, 0], sts = [], drs = [], h = '';
    all.forEach(function (b) { n[C.bonTab(b)]++; });
    if (q.trim() !== '' && bonLastQ.trim() === '') bonFilter = 0;   /* une recherche qui commence repasse sur « Tous » */
    bonLastQ = q;
    var filtres = [['État', ui.chips(['Tous ' + all.length, 'À approuver ' + n[0], 'En cours ' + n[1], 'Utilisés ' + n[2], 'Refusés ' + n[3]], bonFilter, 'bonFilter')]];
    S.bons.forEach(function (b) { if (sts.indexOf(str(b.stationName)) < 0) sts.push(str(b.stationName)); if (drs.indexOf(str(b.byName)) < 0) drs.push(str(b.byName)); });
    if (bonStation > sts.length) bonStation = 0;
    if (bonDriver > drs.length) bonDriver = 0;
    if (sts.length > 1) filtres.push(['Station', ui.chips(['Toutes les stations'].concat(sts), bonStation, 'bonStation')]);
    if (drs.length > 1) filtres.push(['Chauffeur', ui.chips(['Tous les chauffeurs'].concat(drs), bonDriver, 'bonDriver')]);
    h += ui.filters(filtres);
    /* Les cases en haut (v41) : à approuver, montant des bons en cours, montant des bons utilisés */
    var am = [0, 0, 0, 0]; S.bons.forEach(function (b) { am[C.bonTab(b)] += num(b.amount); });
    var na = C.pendingBons().length, top = ui.band([['À approuver', String(na), na ? '#FCA5A5' : '#86EFAC', '0'], ['En cours · ' + cur(), U.money(am[1]), '#86EFAC', '1'], ['Utilisés · ' + cur(), U.money(am[2]), '', '2']]);
    var l = all.filter(function (b) {
      if (bonFilter > 0 && C.bonTab(b) !== bonFilter - 1) return false;
      if (bonStation > 0 && sts[bonStation - 1] !== str(b.stationName)) return false;
      if (bonDriver > 0 && drs[bonDriver - 1] !== str(b.byName)) return false;
      return true;
    });
    function rank(b) { return str(b.status) === 'urgence' ? 0 : C.bonTab(b) === 0 ? 1 : 2; }
    l.sort(function (a, b) { var ua = rank(a), ub = rank(b); return ua !== ub ? ua - ub : num(b.createdAt) - num(a.createdAt); });
    if (!l.length) return { top: top, body: h + '<div class="card">' + ui.list([ui.row({ icon: 'fuel', color: GREY, title: q.trim() === '' ? 'Aucun bon ici' : 'Aucun bon ne correspond à la recherche' })]) +
      (q.trim() === '' && !S.bons.length ? '<p class="small muted sous">' + esc("Comment ça marche : le chauffeur demande un bon dans l'application, avant de faire le plein. Vous l'approuvez ici avec le prix du litre et le montant. Il montre le code à la station, puis le plein arrive dans « Dépenses ».") + '</p>' : '') + '</div>' };
    var now = Date.now(), lab = ['À approuver', 'En cours', 'Utilisé', 'Refusé'], bg = [RED_BG, GREEN_BG, '#F3F4F6', ORANGE_BG], fg = [RED, DGREEN, GREY, ORANGE];
    var rows = l.map(function (b) {
      var st = str(b.status), amt = num(b.amount), pr = dbl(b.price), id = str(b.id);
      var money = amt > 0 && pr > 0 ? C.fmtLiters(amt / pr) + ' L' : '';   /* le montant est dans sa colonne */
      var title = str(b.byName) + ' · ' + str(b.stationName), sub, col, act = '', plate = str(b.truckPlate) === '' ? '' : ' · ' + str(b.truckPlate);
      if (st === 'urgence') {
        var ready = num(b.urgentAt) + C.EMERG_MS;
        title = 'URGENCE · ' + title; col = RED;
        sub = 'Urgence depuis ' + U.time(num(b.urgentAt)) + plate + ' · ' + (ready > now ? 'sans réponse, le chauffeur pourra faire le plein seul à ' + U.time(ready) : 'le chauffeur peut faire le plein seul');
        if (G.canApproveBons()) act = ' data-act="bonApprove" data-arg="' + esc(id) + '"';
      } else if (st === 'demande') {
        sub = 'Demandé le ' + U.dateTime(num(b.createdAt)) + plate; col = RED;
        if (G.canApproveBons()) act = ' data-act="bonApprove" data-arg="' + esc(id) + '"';
      } else if (st === 'approuve') {
        var until = num(b.decidedAt) + C.BON_MS, frais = C.payLabel(b) === 'frais de voyage';
        sub = 'Code ' + spaced(b.code) + ' · ' + money + ' · ' + C.payLabel(b) + ' · ' + (until > now ? "valable jusqu'à " + U.time(until) : 'expiré') + ' · approuvé par ' + str(b.decidedByName);
        col = until > now ? GREEN : ORANGE;
        if (until > now && G.canApproveBons() && !frais) act = ' data-act="bonShow" data-arg="' + esc(id) + '"';
      } else if (st === 'utilise') {
        var ex = find(S.expenses, str(b.expenseId));
        if (b.emergency === true) {
          var ok = !!ex && ex.verified === true;
          title = 'Urgence · ' + title; col = ok ? BLUE : RED;
          sub = codeTxt(b) + money + ' · frais de voyage · ' + U.dateTime(num(b.usedAt)) + ' · ' + (ok ? 'validé par ' + str(ex.verifiedBy) : 'sans approbation, à valider');
        } else {
          sub = codeTxt(b) + money + ' · ' + C.payLabel(b) + ' · ' + U.dateTime(num(b.usedAt) > 0 ? num(b.usedAt) : num(b.updatedAt)) + ' · approuvé par ' + str(b.decidedByName); col = BLUE;
        }
        if (str(b.expenseId) !== '') act = ' data-go="expense/' + esc(str(b.expenseId)) + '"';
      } else if (st === 'refuse') {
        sub = codeTxt(b) + 'Refusé par ' + str(b.decidedByName) + ' · ' + str(b.reason) + ' · ' + U.dateTime(num(b.decidedAt)); col = ORANGE;
      } else {
        sub = (st === 'abandonne' ? 'Abandonné par le chauffeur' : 'Annulé par le chauffeur') + ' · ' + U.dateTime(num(b.updatedAt)); col = GREY;
      }
      var tb = C.bonTab(b), lb = tb === 3 && st !== 'refuse' ? (st === 'abandonne' ? 'Abandonné' : 'Annulé') : lab[tb], tag = act ? 'button type="button"' : 'div';
      return '<' + tag + ' class="item"' + act + '>' + ui.badge('fuel', col, ui.tint(col, 0.86), 36) + '<span class="grow"><b>' + esc(title) + '</b><span>' + esc(sub) + '</span></span>' + '<span class="val">' + (amt > 0 ? esc(U.money(amt)) : '') + '</span>' + ui.pill(lb, bg[tb], fg[tb]) +
        (act ? IC('chevron', 18, 'chev') : '') + '</' + (act ? 'button' : 'div') + '>';
    });
    return { top: top, body: h + ui.box(rows, ui.th('Chauffeur et station', 'Demande, code et litres', { badge: 36, val: 'Montant', pill: 'État' })) };
  }
  G.views.bons = function (ctx) {
    ctx.head({ title: 'Bons de carburant', sub: '30 derniers jours' });
    function pick(name) { return function (a) { var i = +a.getAttribute('data-arg'); if (name === 'f') bonFilter = i; else if (name === 's') bonStation = i; else bonDriver = i; ui.areaRefresh('bons'); }; }
    ctx.on('bonFilter', pick('f')); ctx.on('bonStation', pick('s')); ctx.on('bonDriver', pick('d'));
    ctx.on('bonApprove', function (a) { var b = find(S.bons, a.getAttribute('data-arg')); if (b) approveBon(b); });
    ctx.on('bonShow', function (a) { var b = find(S.bons, a.getAttribute('data-arg')); if (b) bonSheet(b); });
    ctx.on('stat', function (a) {
      var k = +a.getAttribute('data-arg'), s = 0, L = [];
      S.bons.slice().sort(function (x, y) { return num(y.createdAt) - num(x.createdAt); }).forEach(function (b) {
        if (C.bonTab(b) !== k) return;
        s += num(b.amount);
        L.push([U.dateTime(num(b.createdAt)) + ' · ' + str(b.stationName), k === 0 ? 'À approuver' : U.money(num(b.amount)) + ' ' + cur(), k === 0 ? RED : '', str(b.expenseId) !== '' ? 'expense/' + str(b.expenseId) : '', str(b.byName), num(b.amount)]);
      });
      if (k === 0) L = L.map(function (x) { return [x[4] + ' · ' + x[0], x[1], x[2], x[3]]; });
      ui.detail(['À approuver', 'En cours', 'Utilisés'][k], k === 0 ? String(L.length) : U.money(s) + ' ' + cur(), k === 0 && L.length ? RED : '', L, ['Les bons demandés par les chauffeurs, pas encore approuvés.', 'Les bons approuvés, pas encore utilisés à la station.', 'Les bons déjà utilisés à la station, par chauffeur.'][k]);
    });
    return ui.searchArea('bons', 'Rechercher : nom, code, station…', bonsBody);
  };

  /* ---------- Approuver ou refuser un bon ---------- */
  function approveBon(b) {
    var sid = str(b.stationId), bt = find(S.trips, str(b.tripId)), canStation = sid !== '', canFrais = !!bt, mode = canStation ? 'station' : 'frais', urgent = str(b.status) === 'urgence';
    var h = (urgent ? ui.note('URGENCE : le chauffeur risque la panne sèche.', RED, true) : '') + ui.kv('Chauffeur', str(b.byName));
    if (str(b.truckPlate) !== '') h += ui.kv('Véhicule', str(b.truckPlate));
    if (str(b.route) !== '') h += ui.kv('Voyage', str(b.route));
    h += ui.kv('Station', str(b.stationName));
    if (num(b.km) > 0) h += ui.kv('Compteur', U.money(num(b.km)) + ' km');
    h += ui.kv('Demandé', U.dateTime(num(b.createdAt)));
    if (dbl(b.maxL) > 0) h += ui.kv('Maximum prévu', C.fmtLiters(Math.floor(dbl(b.maxL))) + ' L');
    var p0 = C.coFuelPrice();
    h += ui.field('Prix du litre (' + cur() + ')', 'price', p0 > 0 ? C.fmtPrice(p0).replace(/[\s\u00a0\u202f]/g, '') : '', 'Ex. ' + C.fmtPrice(dbl(C.exVal(C.X.FUEL))), { mode: 'decimal' }) +
      ui.moneyField('Montant du bon (' + cur() + ')', 'amount', 0, C.exMoney(150000)) + '<p class="note fort" style="color:' + BLUE + '" data-calc></p>';
    if (canStation || canFrais) {
      h += '<div class="field"><span>Payé avec</span><div class="row2 haut">' + (canStation ? '<button type="button" class="btn choix" data-mode="station">Compte de la station</button>' : '') +
        (canFrais ? '<button type="button" class="btn choix" data-mode="frais">Frais de voyage</button>' : '') + '</div></div>';
      if (canStation) { var bl = C.stationBalance(sid); h += '<p class="small" style="color:' + (bl[2] > 0 ? GREY : RED) + '">' + esc('Solde de ' + str(b.stationName) + ' : ' + U.money(bl[2]) + ' ' + cur()) + '</p>'; }
      else h += '<p class="small muted">Station hors compte : seulement sur les frais de voyage.</p>';
      if (canFrais) {
        var adv = num(bt.advance), spent = 0;
        S.expenses.forEach(function (e) { if (str(e.tripId) === str(bt.id) && e.fromAdvance === true) spent += num(e.amount); });
        h += '<p class="small" style="color:' + (adv - spent > 0 ? GREY : RED) + '">' + esc('Reste des frais de voyage : ' + U.money(adv - spent) + ' ' + cur()) + '</p>';
      }
    } else h += ui.note("Ce bon n'a ni compte station ni voyage en cours : il ne peut pas être payé. Refusez-le avec un motif.", RED, true);
    h += '<button type="button" class="btn rougep full sous" data-refuse>Refuser</button>';
    var sh = ui.form(urgent ? "Bon d'urgence" : 'Bon demandé', h, 'Approuver', function (sh) {
      var v = U.parseMoney(sh.val('amount')), p = U.parsePrice(sh.val('price'));
      if (!canStation && !canFrais) { ui.toast('Ce bon ne peut pas être payé : refusez-le.'); return false; }
      if (p <= 0) { ui.toast('Indiquez le prix du litre.'); return false; }
      if (v <= 0) { ui.toast('Indiquez le montant du bon.'); return false; }
      return function () { decideBon(b, true, v, '', p, mode); };
    });
    if (!sh) return;
    var E = sh.form.elements, calc = sh.body.querySelector('[data-calc]');
    function upd() { var v = U.parseMoney(E.amount.value), p = U.parsePrice(E.price.value); calc.textContent = v > 0 && p > 0 ? '= ' + C.fmtLiters(v / p) + ' L' : ''; }
    E.amount.addEventListener('input', upd); E.price.addEventListener('input', upd);
    function paint() { Array.prototype.forEach.call(sh.body.querySelectorAll('[data-mode]'), function (x) { x.classList.toggle('on', x.getAttribute('data-mode') === mode); }); }
    Array.prototype.forEach.call(sh.body.querySelectorAll('[data-mode]'), function (x) { x.onclick = function () { mode = x.getAttribute('data-mode'); paint(); }; });
    paint();
    sh.body.querySelector('[data-refuse]').onclick = function () {
      sh.after = function () {
        ui.form('Refuser le bon', ui.field('Motif du refus', 'why', '', 'Ex. plein déjà fait ce matin', { cap: 'sentences' }), 'Refuser', function (s2) {
          var r = s2.val('why');
          if (r === '') { ui.toast('Indiquez le motif.'); return false; }
          return function () { decideBon(b, false, 0, r, 0, ''); };
        });
      };
      sh.close();
    };
  }
  G.approveBon = approveBon;
  /* Bons à approuver : un seul → sa fenêtre ; plusieurs → on choisit (openPendingBons) */
  G.openPendingBons = function () {
    var pb = C.pendingBons();
    if (!pb.length) { ui.toast('Aucun bon en attente.'); return; }
    if (pb.length === 1) { approveBon(pb[0]); return; }
    ui.choose('Bons à approuver', pb.map(function (b) { return { label: str(b.byName) + ' · ' + str(b.stationName) + ' · ' + U.time(num(b.createdAt)), value: str(b.id) }; }), function (id) { var b = find(S.bons, id); if (b) approveBon(b); });
  };
  G.common.bonsPending = function () { G.openPendingBons(); };
  function code6() {
    var n;
    try { var a = new Uint32Array(1); window.crypto.getRandomValues(a); n = a[0] % 1000000; } catch (e) { n = Math.floor(Math.random() * 1000000); }
    return ('000000' + n).slice(-6);
  }
  /* Une seule décision par bon : si quelqu'un d'autre a déjà répondu, on le dit (decideBon). */
  function decideBon(b, ok, amount, reason, price, payM) {
    if (G.is.locked()) { G.lockedAlert(); return; }
    var priceL = C.priceValue(price), ref = G.col('bons').doc(str(b.id)), code = code6(), now = Date.now();
    G.tx(function (tx) {
      return tx.get(ref).then(function (d) {
        var cur0 = d.get('status');
        if (cur0 === 'utilise' && d.get('emergency') === true) return "Le chauffeur a déjà fait le plein d'urgence. Vérifiez-le dans « Reçus à vérifier ».";
        if (cur0 !== 'demande' && cur0 !== 'urgence') return 'Déjà traité par ' + str(d.get('decidedByName')) + '.';
        var up = { status: ok ? 'approuve' : 'refuse', decidedBy: S.uid, decidedByName: S.userName, decidedAt: now, updatedAt: now };
        if (ok) { up.amount = amount; up.code = code; up.price = priceL; up.payMode = payM; } else up.reason = reason;
        tx.update(ref, up);
        return '';
      });
    }).then(function (msg) {
      if (msg) { ui.alert('Bon déjà traité', msg); return; }
      G.audit(ok ? 'Bon approuvé' : 'Bon refusé', str(b.byName) + ' · ' + str(b.stationName) +
        (ok ? ' · ' + U.money(amount) + ' ' + cur() + ' · code ' + spaced(code) + ' · ' + (payM === 'frais' ? 'frais de voyage' : 'compte station') : ' · ' + reason));
      if (!ok) { ui.alert('Bon refusé', 'Le chauffeur est informé du motif.'); return; }
      var bb = {}, k;
      for (k in b) if (Object.prototype.hasOwnProperty.call(b, k)) bb[k] = b[k];
      bb.code = code; bb.amount = amount; bb.price = priceL; bb.decidedAt = now; bb.decidedByName = S.userName; bb.payMode = payM;
      if (payM === 'frais') { ui.alert('Bon approuvé', 'Code ' + spaced(code) + ' · ' + U.money(amount) + ' ' + cur() + ' · payé avec les frais de voyage. Le chauffeur le reçoit sur son téléphone dès qu\'il a du réseau.'); return; }
      ui.confirm('Bon approuvé', 'Code ' + spaced(code) + ' · ' + U.money(amount) + ' ' + cur() + ' · ' + C.fmtPrice(dbl(priceL)) + ' ' + cur() + "/L.\nLe chauffeur le reçoit sur son téléphone dès qu'il a du réseau.\n\nPrévenez la station pour qu'elle reconnaisse le code.",
        'Prévenir la station', function () { notifyStationBon(bb); }, false, 'Fermer');
    }, G.refused());
  }
})();
