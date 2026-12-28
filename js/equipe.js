/* Gestion Transport Pro — Entreprise : équipe et accès, historique des actions, infos de l'entreprise, moyens de paiement des clients.
   Repris de MainActivity.java (renderAccess, memberSheet, setRevoked, editPermsDialog, inviteManager, renderAudit, editSettings, editPayMethods),
   avec les mêmes mots et les mêmes cases. Le verrouillage par empreinte reste dans l'application Android : un navigateur ne sait pas le faire. */
(function () {
  'use strict';
  var G = window.GTP, S = G.S, U = window.GTP_U, IC = window.GTP_IC, I = window.GTP_I18N, C = G.calc, ui = G.ui, PAYS = window.GTP_PAYS;
  var esc = U.esc, str = U.str, num = U.num, find = U.find, dash = U.dash;
  var BLUE = '#1E3A8A', BLUE_BG = '#EFF6FF', GREEN = '#047857', GREEN_BG = '#ECFDF5', RED = '#B91C1C', RED_BG = '#FEE2E2', ORANGE = '#92400E', DGREEN = '#065F46', DRED = '#991B1B';
  function companyRef() { return G.db.collection('companies').doc(S.companyId); }

  /* ---------- Tâches d'un gestionnaire (editPermsDialog) ---------- */
  function editPermsDialog(title, current, done) {
    var cur = U.mapOf(current) || {};
    var h = '<p class="small muted">Cochez ce que cette personne a le droit de faire. Vous pourrez changer à tout moment.</p>' + G.PERM_KEYS.map(function (k, i) {
      return '<label class="check"><input type="checkbox" name="p_' + k + '"' + (cur[k] === true ? ' checked' : '') + '><span' + (k === 'supprimer' ? ' style="color:' + RED + '"' : '') + '>' + esc(G.PERM_LABELS[i]) + '</span></label>';
    }).join('');
    ui.form(title, h, 'Valider', function (sh) {
      var perms = {};
      G.PERM_KEYS.forEach(function (k) { perms[k] = !!sh.form.elements['p_' + k].checked; });
      return function () { done(perms); };
    });
  }
  /* Le PDG choisit les tâches du gestionnaire, puis un code d'accès est créé (inviteManager) */
  function inviteManager() { editPermsDialog('Tâches du nouveau gestionnaire', {}, function (perms) { G.createInvite('gestionnaire', null, perms); }); }

  function setRevoked(m, revoked) {
    ui.confirm(revoked ? "Retirer l'accès de " + str(m.name) + ' ?' : "Rétablir l'accès de " + str(m.name) + ' ?',
      revoked ? 'Il sera déconnecté et ne pourra plus voir ni saisir de données. Ses saisies passées restent enregistrées.' : "Il pourra de nouveau utiliser l'application avec son compte.", 'OK', function () {
        if (G.is.locked()) { G.lockedAlert(); return; }
        var b = G.batch(), did = str(m.driverId), now = Date.now();
        b.update(G.col('members').doc(str(m.id)), { revoked: revoked, revokedAt: now, revokedBy: S.userName });
        if (str(m.role) === 'chauffeur' && did !== '' && find(S.drivers, did)) b.update(G.col('drivers').doc(did), { accessState: revoked ? 'retire' : 'actif', accessAt: now });
        b.commit().catch(G.refused('Refusé'));
        G.audit(revoked ? 'Accès retiré' : 'Accès rétabli', str(m.name) + ' (' + G.roleLabel(str(m.role)) + ')');
      }, revoked);
  }
  /* Fiche d'une personne de l'équipe (memberSheet) */
  function memberSheet(m, actions) {
    var rev = m.revoked === true, mgr = str(m.role) === 'gestionnaire';
    var h = '<p>' + esc(G.roleLabel(str(m.role))) + (str(m.contact) === '' ? '' : ' · <span data-notr>' + esc(str(m.contact)) + '</span>') + '</p>';
    if (num(m.joinedAt) > 0) h += '<p class="muted">' + esc('Arrivé le ' + U.date(num(m.joinedAt))) + '</p>';
    if (mgr) h += '<p>' + esc('Tâches : ' + G.permSummary(m.perms)) + '</p>';
    if (rev) h += '<p class="neg">' + esc('Accès retiré le ' + U.date(num(m.revokedAt))) + '</p>';
    if (actions) {
      h += '<button type="button" class="btn full ' + (rev ? '' : 'rougep') + '" data-x="rev">' + (rev ? "Rétablir l'accès" : "Retirer l'accès") + '</button>';
      if (mgr && !rev) h += '<button type="button" class="btn ghost full sous" data-x="perms">Tâches</button>';
    }
    var sh = ui.sheet(str(m.name), h + '<div class="row2 sous"><button type="button" class="btn ghost full" data-close>Fermer</button></div>');
    var a = sh.body.querySelector('[data-x=rev]'), p = sh.body.querySelector('[data-x=perms]');
    if (a) a.onclick = function () { sh.after = function () { setRevoked(m, !rev); }; sh.close(); };
    if (p) p.onclick = function () {
      sh.after = function () {
        editPermsDialog('Tâches de ' + str(m.name), m.perms, function (perms) {
          G.col('members').doc(str(m.id)).update({ perms: perms }).catch(G.refused('Refusé'));
          G.audit('Tâches modifiées', str(m.name) + ' · ' + G.permSummary(perms));
          ui.toast('Tâches enregistrées');
        });
      };
      sh.close();
    };
  }

  /* ---------- Équipe et accès (renderAccess) ---------- */
  G.views.access = function (ctx) {
    var owner = G.is.owner(), h = '';
    ctx.head({ title: owner ? 'Équipe et accès' : 'Sécurité', sub: owner ? 'Vous décidez qui fait quoi' : G.roleLabel(S.role) });
    ctx.on('invMgr', inviteManager);
    ctx.on('invDrv', function () { G.inviteDriverFromMenu(); });
    ctx.on('invObs', function () { G.createInvite('lecteur', null); });
    ctx.on('member', function (a) { var m = find(S.members, a.getAttribute('data-arg')); if (m) memberSheet(m, owner && str(m.id) !== S.uid && str(m.role) !== 'patron'); });
    ctx.on('codeCancel', function (a) { var i = find(S.invites, a.getAttribute('data-arg')); if (i) G.cancelCode(i); });
    ctx.on('codeShow', function (a) { var i = find(S.invites, a.getAttribute('data-arg')); if (i) G.showCodeDialog(str(i.id), str(i.role), find(S.drivers, str(i.driverId)), num(i.expiresAt) - num(i.createdAt)); });
    if (owner) {
      h += '<div class="row3"><button type="button" class="btn" data-act="invMgr">+ Gestionnaire</button><button type="button" class="btn ghost" data-act="invDrv">+ Chauffeur</button><button type="button" class="btn ghost" data-act="invObs">+ Observateur</button></div>' +
        '<p class="small muted">Un observateur voit tout, mais ne modifie rien.</p>';
    } else if (S.role === 'gestionnaire') {
      h += ui.section('Mes tâches', 'check', GREEN, '<p class="fort">' + esc(G.permSummary(S.myMember.perms)) + '</p><p class="small muted">Fixées par le PDG.</p>');
    }
    if (owner) {
      var rows = S.members.slice().sort(function (a, b) { return str(a.name).localeCompare(str(b.name), undefined, { sensitivity: 'base' }); }).map(function (m) {
        var me = str(m.id) === S.uid, rev = m.revoked === true, act = !me && str(m.role) !== 'patron';
        return '<button type="button" class="item" data-act="member" data-arg="' + esc(str(m.id)) + '" data-k="' + esc(U.norm(str(m.name) + ' ' + G.roleLabel(str(m.role)) + ' ' + str(m.contact) + (rev ? ' retiré' : ' actif'))) + '">' +
          ui.badge(rev ? 'lock' : 'person', rev ? RED : BLUE, rev ? RED_BG : BLUE_BG, 36) + '<span class="grow"><b><span data-notr>' + esc(str(m.name)) + '</span>' + (me ? ' (vous)' : '') + '</b><span>' + esc(G.roleLabel(str(m.role))) +
          ' · <span data-notr>' + esc(dash(str(m.contact))) + '</span></span></span>' + (rev ? ui.pill('Retiré', RED_BG, DRED) : ui.pill('Actif', GREEN_BG, DGREEN)) + (act ? IC('chevron', 18, 'chev') : '') + '</button>';
      });
      h += ui.search('Chercher une personne (nom, rôle, téléphone)', rows.length) + (rows.length ? ui.box(rows, ui.th('Votre équipe', 'Rôle et contact', { badge: 36, pill: 'Accès' })) : '<div class="card"><p class="small muted">La liste se remplit quand chacun ouvre la nouvelle version de l\'application.</p></div>');
      var pend = S.invites.filter(function (i) { return i.used !== true && num(i.expiresAt) > Date.now(); });
      if (pend.length) h += ui.section("Codes d'accès en attente", 'key', ORANGE, '<div class="list plat">' + pend.map(function (i) {
        return '<div class="item"><button type="button" class="grow nu" data-act="codeShow" data-arg="' + esc(str(i.id)) + '"><b><span data-notr>' + esc(G.fmtCode(str(i.id))) + '</span> · ' + esc(G.roleLabel(str(i.role))) + '</b><span>' +
          (str(i.driverName) === '' ? '' : '<span data-notr>' + esc(str(i.driverName)) + '</span> · ') + esc('expire le ' + U.date(num(i.expiresAt))) + '</span></button>' +
          '<button type="button" class="link" style="color:' + RED + '" data-act="codeCancel" data-arg="' + esc(str(i.id)) + '">Annuler</button></div>';
      }).join('') + '</div>');
    }
    if (owner || G.is.viewer()) h += '<button type="button" class="btn ghost full sous" data-go="audit">Historique des actions</button>';
    return h;
  };

  /* ---------- Historique des actions (renderAudit) : les 300 dernières, relues au plus une fois par minute ---------- */
  var auditList = null, auditAt = 0, auditBusy = false, auditDays = 30;
  function loadAudit() {
    if (auditBusy || (auditList && Date.now() - auditAt < 60000)) return;
    auditBusy = true;
    G.col('audit').orderBy('at', 'desc').limit(300).get().then(function (qs) {
      var l = [];
      qs.forEach(function (d) { l.push(d.data() || {}); });
      l.sort(function (a, b) { return num(b.at) - num(a.at); });
      auditList = l; auditAt = Date.now(); auditBusy = false;
      if (location.hash.indexOf('#/audit') === 0) G.refresh();
    }, function (err) {
      auditBusy = false; auditAt = Date.now(); auditList = auditList || [];
      ui.toast('Historique indisponible : ' + (err && err.message || ''));
      if (location.hash.indexOf('#/audit') === 0) G.refresh();
    });
  }
  G.views.audit = function (ctx) {
    ctx.head({ title: 'Historique des actions', sub: 'Qui a fait quoi, et quand' });
    if (!G.is.owner() && !G.is.viewer()) return '<div class="card"><p class="muted">L\'historique des actions est réservé au PDG.</p></div>';
    ctx.on('auditDays', function (a) { var i = +a.getAttribute('data-arg'); auditDays = i === 0 ? 7 : i === 1 ? 30 : 0; G.refresh(); });
    loadAudit();
    var h = ui.filters([['Période', ui.chips(['7 jours', '30 jours', 'Tout (300 dernières)'], auditDays === 7 ? 0 : auditDays === 30 ? 1 : 2, 'auditDays')]]);
    if (!auditList) return h + '<div class="card"><p class="muted">Chargement…</p></div>';
    var since = auditDays === 0 ? 0 : Date.now() - auditDays * U.DAY, lastDay = '', n = 0, rows = '';
    auditList.forEach(function (a) {
      if (num(a.at) < since) return;
      var day = U.date(num(a.at)), act = str(a.action).replace('Dépense supprimée', 'Dépense annulée').replace('Paiement supprimé', 'Paiement annulé');
      var danger = act.indexOf('supprim') >= 0 || act.indexOf('retiré') >= 0 || act.indexOf('Supprim') >= 0 || act.indexOf('annul') >= 0;
      if (day !== lastDay) { rows += '<div class="jour">' + esc(day) + '</div>'; lastDay = day; }
      n++;
      rows += '<div class="item" data-k="' + esc(U.norm(act + ' ' + str(a.detail) + ' ' + str(a.byName) + ' ' + day)) + '">' + ui.badge(danger ? 'delete' : 'edit', danger ? RED : BLUE, danger ? RED_BG : BLUE_BG, 32) +
        '<span class="grow"><b>' + esc(act) + (str(a.detail) === '' ? '' : ' · <span data-notr>' + esc(str(a.detail)) + '</span>') + '</b><span>' + esc(U.time(num(a.at))) + ' · <span data-notr>' + esc(str(a.byName)) + '</span> (' +
        esc(G.roleLabel(str(a.role))) + ')</span></span></div>';
    });
    return (n >= 4 ? ui.search('Chercher : action, personne, montant…', n) : '') + h + (n ? ui.box(rows, ui.th('Action', 'Heure et personne', { badge: 32, chev: 0 })) : '<div class="card"><p class="muted">Aucune action sur cette période.</p></div>');
  };

  /* ---------- Infos de l'entreprise (editSettings) ---------- */
  function countryLine(fr) { var a = PAYS.af(fr); return a ? PAYS.flag(a[PAYS.F.ISO]) + '  ' + PAYS.name(PAYS.get(a[PAYS.F.ISO])) + ' · ' + a[PAYS.F.CUR] : fr; }
  /* Les pays d'Afrique, dans l'ordre de l'alphabet, avec recherche (pickAfricaCountry) */
  function pickAfricaCountry(title, current, cb) {
    function nm(c) { var k = PAYS.get(c[PAYS.F.ISO]); return k ? PAYS.name(k) : c[PAYS.F.FR]; }
    var opts = PAYS.AF.slice().sort(function (a, b) { return nm(a).localeCompare(nm(b), I.lang, { sensitivity: 'base' }); }).map(function (c) {
      return { label: PAYS.flag(c[PAYS.F.ISO]) + '  ' + nm(c) + ' · ' + c[PAYS.F.CUR], sub: '+' + c[PAYS.F.DIAL], value: c[PAYS.F.FR], on: c[PAYS.F.FR] === current, find: PAYS.searchText(c) };
    });
    var sh = ui.choose(title, opts, cb, true);
    sh.el.setAttribute('data-notr', '');
  }
  G.pickAfricaCountry = pickAfricaCountry;
  function actName(a) { for (var i = 0; i < C.ACTIVITIES.length; i++) if (C.ACTIVITIES[i][0] === a) return C.ACTIVITIES[i][1]; return C.ACTIVITIES[0][1]; }

  G.views.settings = function (ctx) {
    var co = S.company, owner = G.is.owner();
    ctx.head({ title: "Infos de l'entreprise", sub: S.companyName });
    ctx.on('edit', editSettings);
    ctx.on('pay', function () { editPayMethods(G.country()); });
    if (!owner) return '<div class="card"><p class="muted">Seul le PDG voit et modifie les infos de l\'entreprise.</p></div>';
    function v(x) { return '<span data-notr>' + esc(dash(str(x))) + '</span>'; }
    function kv(label, html) { return '<div class="kv"><span>' + esc(label) + '</span><b>' + html + '</b></div>'; }
    /* Le logo a sa carte tout en haut, avec sa touche (le propriétaire, 26/12/2026 : « je ne vois pas où mettre le logo ») */
    var lg = '<div class="card logo-carte">' + (str(co.logo) !== '' ? G.logoTag('logo-co') : ui.badge('image', '#1E3A8A', '#EFF6FF', 52)) +
      '<div class="grow"><b>' + esc("Logo de l'entreprise") + '</b><p class="small muted">' + esc(str(co.logo) !== '' ? 'Il est en haut du logiciel, sur les factures et sur les rapports.' : 'Pas encore de logo. Il sera en haut du logiciel, sur les factures et sur les rapports.') + '</p>' +
      (G.is.viewer() ? '' : '<button type="button" class="btn orange" data-act="edit">' + esc(str(co.logo) !== '' ? 'Changer le logo' : 'Choisir le logo') + '</button>') + '</div></div>';
    var need = [['Téléphone', co.phone], ['E-mail', co.email], ['Adresse', co.address], ['NINEA', co.ninea], ['RCCM', co.rccm], ['Logo', co.logo]], miss = need.filter(function (x) { return str(x[1]) === ''; }).map(function (x) { return x[0]; });
    var pct = Math.round((need.length - miss.length) * 100 / need.length);
    if (miss.length) lg += '<div class="card"><b>' + esc('Fiche remplie à ' + pct + ' %') + '</b><div class="prog"><i style="width:' + Math.max(pct, 4) + '%"></i></div><p class="small muted">' + esc('Il manque pour vos factures : ' + miss.join(', ') + '.') + '</p></div>';
    var h = lg + '<div class="card">' +
      kv("Nom de l'entreprise", v(S.companyName)) + kv('Téléphone', v(co.phone)) + kv('E-mail', v(co.email)) + kv('Adresse', v(co.address)) + kv('NINEA', v(co.ninea)) + kv('RCCM', v(co.rccm)) +
      kv('Mention en bas des factures', v(co.invoiceNote)) + kv('Pays (fixe la monnaie des montants)', '<span data-notr>' + esc(countryLine(G.country())) + '</span>') +
      kv("Activité de l'entreprise", esc(actName(C.activity()))) + kv('Prix officiel du litre de gasoil (' + G.cur() + ')', esc(C.coFuelPrice() > 0 ? C.fmtPrice(C.coFuelPrice()) : '—')) +
      (G.is.viewer() ? '' : '<button type="button" class="btn amber full sous" data-act="edit">' + IC('edit', 18) + '<span>Modifier les infos</span></button>') + '</div>';
    var en = C.enabledPayMethods(), pm = en.length ? en.map(function (m) { return kv(m[0], v(m[1])); }).join('') : '<p class="small muted">Aucun moyen de paiement coché pour l\'instant.</p>';
    if (str(co.payQr) !== '') pm += '<img class="qr-co" alt="" src="data:image/jpeg;base64,' + esc(str(co.payQr)) + '">';
    if (!G.is.viewer()) pm += '<button type="button" class="btn ghost vertt full sous" data-act="pay">Moyens de paiement des clients…</button>';
    return h + ui.section('Moyens de paiement des clients', 'money', GREEN, pm);
  };

  /* Une image choisie dans l'appareil, réduite comme dans l'application (logo : nettoyé, 900 px et 90 Ko pour rester net en grand ; QR : 600 px et 120 Ko) */
  function imagePick(sh, name, maxPx, maxBytes) {
    var inp = sh.body.querySelector('[data-img="' + name + '"]'), prev = sh.body.querySelector('[data-prev="' + name + '"]');
    sh[name] = null;
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      G.encodePhoto(f, maxPx, maxBytes, name === 'logo').then(function (b64) { sh[name] = b64; prev.src = 'data:image/jpeg;base64,' + b64; prev.hidden = false; }, function () { ui.toast('Image illisible.'); });
      inp.value = '';
    };
  }
  function imageField(label, name, current, btn) {
    return '<div class="field"><span>' + esc(label) + '</span><img class="img-prev" alt="" data-prev="' + name + '"' + (current ? ' src="data:image/jpeg;base64,' + esc(current) + '"' : ' hidden') + '>' +
      '<label class="btn ghost full">' + esc(btn) + '<input type="file" accept="image/*" hidden data-img="' + name + '"></label></div>';
  }
  function editSettings() {
    var co = S.company, ctry = G.country(), exFuel = U.parseDouble(C.exVal(C.X.FUEL));
    /* Jusqu'à trois numéros, gardés dans la même case « phone » séparés par « / » (les règles de la base n'acceptent pas de nouvelle case) */
    var tel = str(co.phone).split('/').map(function (x) { return x.trim(); }).filter(function (x) { return x !== ''; });
    var h = imageField('Logo (sur les factures et rapports)', 'logo', str(co.logo), str(co.logo) !== '' ? 'Changer le logo' : 'Choisir le logo') +
      ui.field("Nom de l'entreprise", 'name', S.companyName, '', { cap: 'words' }) + ui.field('Téléphone', 'phone', tel[0] || '', '', { type: 'tel' }) +
      ui.field('2e numéro (facultatif)', 'phone2', tel[1] || '', '', { type: 'tel' }) + ui.field('3e numéro (facultatif)', 'phone3', tel.slice(2).join(' / '), '', { type: 'tel' }) + ui.field('E-mail', 'email', str(co.email), '', { type: 'email' }) +
      ui.field('Adresse', 'address', str(co.address), C.ex(C.X.ADDR), { cap: 'sentences' }) + ui.field('NINEA', 'ninea', str(co.ninea), '', { cap: 'characters' }) + ui.field('RCCM', 'rccm', str(co.rccm), C.ex(C.X.RCCM), { cap: 'characters' }) +
      ui.field('Mention en bas des factures', 'note', str(co.invoiceNote), C.ex(C.X.INVNOTE), { cap: 'sentences' }) +
      '<div class="field"><span>Pays (fixe la monnaie des montants)</span><button type="button" class="choisir" data-pays data-notr></button></div>' +
      ui.select("Activité de l'entreprise", 'activity', C.ACTIVITIES, C.activity()) +
      ui.field('Prix officiel du litre de gasoil (' + G.cur() + ')', 'fuel', C.coFuelPrice() > 0 ? C.fmtPrice(C.coFuelPrice()).replace(/\u00a0/g, ' ') : '', exFuel > 0 ? 'Ex. ' + C.fmtPrice(exFuel) : '', { mode: 'decimal' });
    var sh = ui.form("Paramètres de l'entreprise", h, 'Enregistrer', function (sh) {
      var n = sh.val('name');
      if (n === '') { ui.toast("Indiquez le nom de l'entreprise."); return false; }
      var up = { name: n, phone: [sh.val('phone'), sh.val('phone2'), sh.val('phone3')].filter(function (x) { return x !== ''; }).join(' / '), email: sh.val('email'), address: sh.val('address'), ninea: sh.val('ninea'), rccm: sh.val('rccm'), invoiceNote: sh.val('note'), country: ctry,
        activity: sh.val('activity'), fuelPrice: C.priceValue(Math.max(0, U.parsePrice(sh.val('fuel')))) };
      if (sh.logo) up.logo = sh.logo;
      up.updatedAt = Date.now();
      companyRef().update(up).catch(G.refused('Enregistrement refusé'));
      G.audit('Paramètres modifiés', n);
      ui.toast('Enregistré');
    });
    if (!sh) return;
    var cb = sh.body.querySelector('[data-pays]');
    function paint() { cb.textContent = countryLine(ctry); }
    cb.onclick = function () { pickAfricaCountry("Pays de l'entreprise", ctry, function (k) { ctry = k; paint(); }); };
    paint();
    imagePick(sh, 'logo', 900, 90000);
  }
  G.editSettings = editSettings;

  /* Moyens de paiement des clients : ce qui est coché apparaît sur les factures (editPayMethods) */
  function editPayMethods(ctry) {
    var names = C.payCatalog(ctry).slice(), cur0 = {}, list = S.company.payMethods;
    if (Array.isArray(list)) list.forEach(function (m) { if (m && typeof m === 'object') { cur0[str(m.name)] = m; if (names.indexOf(str(m.name)) < 0) names.push(str(m.name)); } });
    var h = '<p class="small muted">Cochez ce que vos clients peuvent utiliser pour vous payer, avec le numéro, l\'alias PI-SPI ou le lien de paiement. Ces informations apparaissent sur vos factures.</p>';
    names.forEach(function (n, i) {
      var m = cur0[n], on = !!m && m.on === true;
      var hint = n === 'PI-SPI' ? 'Votre alias PI-SPI (ex. saloum.transport)' : n.indexOf('Virement') === 0 ? 'Banque et RIB / IBAN' : n === 'Chèque' ? "À l'ordre de…" : n.indexOf('Carte') === 0 ? 'Lien de paiement (facultatif)' : 'Numéro ou lien marchand';
      h += '<label class="check"><input type="checkbox" name="on' + i + '"' + (on ? ' checked' : '') + ' data-pm="' + i + '"><span>' + esc(n) + '</span></label>' +
        '<input class="input pm-v" name="v' + i + '" autocomplete="off" placeholder="' + esc(hint) + '" value="' + esc(m ? str(m.value) : '') + '"' + (on ? '' : ' hidden') + '>';
    });
    h += ui.field('Autre moyen (nom)', 'other', '', C.ex(C.X.MOMO), { cap: 'words' }) + '<input class="input pm-v" name="otherV" autocomplete="off" placeholder="Numéro ou lien de cet autre moyen">' +
      imageField('QR code de paiement (PI-SPI ou marchand), imprimé sur les factures', 'qr', str(S.company.payQr), str(S.company.payQr) !== '' ? 'Changer le QR code' : 'Ajouter la photo du QR code') +
      "<p class=\"small muted\">Utilisez le QR donné par votre banque ou votre application mobile money : l'argent arrive ainsi sur votre compte.</p>";
    var sh = ui.form('Moyens de paiement', h, 'Enregistrer', function (sh) {
      var E = sh.form.elements, out = names.map(function (n, i) { return { name: n, on: !!E['on' + i].checked, value: String(E['v' + i].value).trim() }; }), on = sh.val('other');
      if (on !== '') out.push({ name: on, on: true, value: sh.val('otherV') });
      var up = { payMethods: out };
      if (sh.qr) up.payQr = sh.qr;
      up.updatedAt = Date.now();
      companyRef().update(up).catch(G.refused('Enregistrement refusé'));
      G.audit('Moyens de paiement modifiés', '');
      ui.toast('Moyens de paiement enregistrés');
    });
    if (!sh) return;
    Array.prototype.forEach.call(sh.body.querySelectorAll('[data-pm]'), function (cb) {
      cb.onchange = function () { sh.form.elements['v' + cb.getAttribute('data-pm')].hidden = !cb.checked; };
    });
    imagePick(sh, 'qr', 600, 120000);
  }
  G.editPayMethods = editPayMethods;
})();
