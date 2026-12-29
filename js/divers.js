/* Gestion Transport Pro — Saisies annulées, recherche du haut, guide d'utilisation, à propos, confidentialité.
   Repris de MainActivity.java (renderTrash, restoreDeleted, renderSearch, fillSearch, renderGuide, guideParts, introPages, showIntro,
   renderAbout, renderPrivacy, addContactRows), avec les mêmes mots.
   Rien ne s'efface : une saisie annulée garde son motif, sa date et son auteur ; elle se rétablit pendant 30 jours. */
(function () {
  'use strict';
  var G = window.GTP, S = G.S, U = window.GTP_U, IC = window.GTP_IC, C = G.calc, ui = G.ui;
  var esc = U.esc, str = U.str, num = U.num, find = U.find, dash = U.dash;
  var BLUE = '#1E3A8A';
  var SITE_URL = 'https://saloumuniversservices-groupe.com', DEF_PHONE = '+221779483690', DEF_WHATSAPP = '+221777281699', DEF_EMAIL = 'sunsgroupesarl@gmail.com';
  function card(inner) { return '<div class="card">' + inner + '</div>'; }

  /* ---------- Saisies annulées (renderTrash) ---------- */
  function cancelledList(coll) { return coll === 'trips' ? S.cTrips : coll === 'payments' ? S.cPayments : S.cExpenses; }
  function restoreDeleted(coll, m, label) {
    ui.confirm('Rétablir ' + label + ' ?', 'Il réapparaîtra dans les listes.', 'OK', function () {
      G.update(coll, str(m.id), { deleted: false, updatedAt: Date.now() }, 'Refusé');
      G.audit('Rétabli', label);
      ui.toast('Rétabli');
    });
  }
  G.views.trash = function (ctx) {
    var all = [], open = null;
    S.cTrips.forEach(function (m) { all.push(['trips', m]); });
    S.cExpenses.forEach(function (m) { all.push(['expenses', m]); });
    S.cPayments.forEach(function (m) { all.push(['payments', m]); });
    all.sort(function (a, b) { return num(b[1].cancelledAt) - num(a[1].cancelledAt); });
    ctx.head({ title: 'Saisies annulées', sub: all.length ? all.length + ' · hors calculs, jamais effacées' : 'Aucune' });
    ctx.on('trashOpen', function (a) {
      var p = str(a.getAttribute('data-arg')), i = p.indexOf('/'), coll = p.substring(0, i), m = find(cancelledList(coll), p.substring(i + 1));
      if (m) open = ui.sheet('Saisie annulée', G.cancelledRow(coll, m, true).replace(/ data-go="[^"]*"/, ''));
    });
    /* « Rétablir » se trouve dans la fenêtre : elle se ferme d'abord, la question vient juste après le Retour */
    ctx.on('restore', function (a) {
      var arg = a.getAttribute('data-arg');
      function ask() { G.common.restore({ getAttribute: function () { return arg; } }); }
      if (open && !open.closed) { open.after = ask; open.close(); } else ask();
    });
    ctx.on('undelete', function (a) {
      var p = str(a.getAttribute('data-arg')), i = p.indexOf('/'), coll = p.substring(0, i);
      var m = find(coll === 'trucks' ? S.dTrucks : coll === 'drivers' ? S.dDrivers : S.dClients, p.substring(i + 1));
      if (m) restoreDeleted(coll, m, str(coll === 'trucks' ? m.plate : m.name));
    });
    var h = '<p class="small muted">Rien n\'est effacé : chaque annulation garde son motif, sa date et son auteur. Une saisie se rétablit pendant ' + C.TRASH_DAYS + ' jours.</p>', sup = '';
    if (S.dTrucks.length || S.dDrivers.length || S.dClients.length) {
      var dc = '<b>Véhicules, chauffeurs et clients supprimés</b><p class="small muted">Touchez une ligne pour le rétablir.</p>';
      [['trucks', S.dTrucks, 'plate', 'Véhicule'], ['drivers', S.dDrivers, 'name', 'Chauffeur'], ['clients', S.dClients, 'name', 'Client']].forEach(function (g) {
        var ok = !G.is.viewer() && (g[0] === 'clients' ? G.has('clients') : G.has('flotte'));
        g[1].forEach(function (m) {
          var tag = ok ? 'button' : 'div';
          dc += '<' + tag + ' class="kv"' + (ok ? ' type="button" data-act="undelete" data-arg="' + esc(g[0] + '/' + str(m.id)) + '"' : '') + '><span>' + esc(g[3]) + ' · <span data-notr>' + esc(str(m[g[2]])) + '</span></span><b style="color:#4B5563">' +
            esc(U.date(num(m.deletedAt))) + ' · <span data-notr>' + esc(str(m.deletedBy)) + '</span></b></' + tag + '>';
        });
      });
      sup = card(dc);
    }
    if (!all.length) return h + sup;
    var rows = all.map(function (it) {
      var coll = it[0], m = it[1], lab = C.trashLabel(coll, m), when = U.date(num(m.cancelledAt));
      return '<button type="button" class="item annule" data-act="trashOpen" data-arg="' + esc(coll + '/' + str(m.id)) + '" data-k="' + esc(U.norm(lab + ' ' + when + ' ' + str(m.cancelReason))) + '"><span class="grow"><b class="barree une">' + esc(lab) +
        '</b><span class="neg une">' + esc(when) + ' · <span data-notr>' + esc(str(m.cancelReason)) + '</span></span></span>' + IC('chevron', 18, 'chev') + '</button>';
    });
    return h + ui.search('Chercher une saisie annulée (montant, motif, date)', rows.length) + ui.box(rows, ui.th('Saisie annulée', 'Date et motif', {})) + sup;
  };

  /* ---------- Recherche du haut (renderSearch, fillSearch) ---------- */
  /* Où chercher : la même liste dans la barre du haut (js/barre.js) et sur la page Recherche */
  G.searchKinds = function () {
    var cl = G.has('clients') || G.has('compta');
    return [['', 'Tout'], ['trips', 'Voyages']].concat(cl ? [['clients', 'Clients'], ['invoices', 'Factures']] : []).concat([['trucks', 'Véhicules'], ['drivers', 'Chauffeurs']]);
  };
  /* Les résultats rangés par genre ; « tout » montre les 6 premiers de chaque genre, « Voir tout › » montre tout le genre */
  G.searchHTML = function (raw, kind) {
    var q = U.norm(raw || '').trim(), ok = {}, h = '', max = kind ? 200 : 6;
    if (q.length < 2) return '<p class="small muted">Tapez au moins 2 lettres.</p>';
    G.searchKinds().forEach(function (k) { if (k[0] && (!kind || k[0] === kind)) ok[k[0]] = 1; });
    /* tous les mots écrits, dans n'importe quel ordre */
    var words = q.split(/\s+/);
    function hit(key) { key = U.norm(key); return words.every(function (w) { return key.indexOf(w) >= 0; }); }
    function group(k, title, list, row) {
      if (!ok[k] || !list.length) return;
      h += '<div class="lh"><b>' + esc(title + ' (' + list.length + ')') + '</b>' + (list.length > max ? '<button type="button" data-act="gsKind" data-arg="' + k + '">' + 'Voir tout ›' + '</button>' : '') + '</div>' + ui.list(list.slice(0, max).map(row));
    }
    var trips = ok.trips || ok.invoices ? C.sortedTrips() : [];
    group('trips', 'Voyages', trips.filter(function (t) { return hit(C.route(t) + ' ' + str(t.client) + ' ' + str(t.driverName) + ' ' + str(t.truckPlate) + ' ' + str(t.invoiceNo) + ' ' + str(t.cargo)); }), function (t) {
      return ui.row({ icon: 'route', color: BLUE, title: C.route(t), sub: U.date(num(t.departAt)) + ' · ' + dash(str(t.driverName)) + (str(t.invoiceNo) === '' ? '' : ' · ' + str(t.invoiceNo)), go: 'trip/' + str(t.id) });
    });
    group('clients', 'Clients', S.clients.filter(function (c) { return hit(str(c.name) + ' ' + str(c.phone)); }), function (c) { return ui.row({ icon: 'box', color: BLUE, title: str(c.name), sub: dash(str(c.phone)), go: 'client/' + str(c.id) }); });
    group('invoices', 'Factures', trips.filter(function (t) { return str(t.invoiceNo) !== '' && hit(str(t.invoiceNo) + ' ' + str(t.client) + ' ' + C.route(t)); }).sort(function (a, b) { return num(b.invoiceAt) - num(a.invoiceAt); }), function (t) {
      return ui.row({ icon: 'receipt', color: BLUE, title: str(t.invoiceNo), sub: U.date(num(t.invoiceAt)) + ' · ' + dash(str(t.client)) + ' · ' + G.cash(num(t.price)), go: 'invoice/' + str(t.id) });
    });
    group('trucks', 'Véhicules', S.trucks.filter(function (t) { return hit(str(t.plate) + ' ' + str(t.type)); }), function (t) { return ui.row({ icon: C.vtypeIcon(C.vtypeOf(t)), color: BLUE, title: str(t.plate), sub: C.vtypeLabel(t), go: 'truck/' + str(t.id) }); });
    group('drivers', 'Chauffeurs', S.drivers.filter(function (d) { return hit(str(d.name) + ' ' + str(d.phone)); }), function (d) { return ui.row({ icon: 'person', color: BLUE, title: str(d.name), sub: dash(str(d.phone)), go: 'driverView/' + str(d.id) }); });
    return h || '<p class="muted">' + esc('Aucun résultat pour « ' + String(raw).trim() + ' ».') + '</p>';
  };
  var sKind = 0;
  G.views.search = function (ctx) {
    var K = G.searchKinds(); if (sKind >= K.length) sKind = 0;
    ctx.head({ title: 'Recherche', sub: 'Voyages, clients, véhicules, chauffeurs', back: true });
    ctx.on('sKind', function (a) { sKind = +a.getAttribute('data-arg'); G.refresh(); });
    ctx.on('gsKind', function (a) { K.forEach(function (k, i) { if (k[0] === a.getAttribute('data-arg')) sKind = i; }); G.refresh(); });
    ctx.after(function (el) {
      var i = el.querySelector('[data-area=global]');
      if (i && document.activeElement !== i) { try { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } catch (e) { } }
    });
    return ui.chips(K.map(function (k) { return k[1]; }), sKind, 'sKind') + ui.searchArea('global', 'Tapez un nom, une ville, une plaque…', function (q) { return G.searchHTML(q, K[sKind][0]); });
  };

  /* ---------- Coordonnées de l'éditeur (addContactRows) ---------- */
  function prettyPhone(p) {
    var d = String(p || '').replace(/[^0-9+]/g, '');
    if (d.indexOf('+221') === 0 && d.length === 13) return '+221 ' + d.substring(4, 6) + ' ' + d.substring(6, 9) + ' ' + d.substring(9, 11) + ' ' + d.substring(11);
    return p || '';
  }
  function plusOf(p) { p = String(p || ''); return p.charAt(0) === '+' ? p : '+' + p; }
  function contactRow(label, value, href, ext) {
    return '<a class="kv lien" href="' + esc(href) + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '><span>' + esc(label) + '</span><b class="fort" data-notr>' + esc(value) + '</b></a>';
  }
  function contactRows() {
    var ph = plusOf(S.cfg.phone || DEF_PHONE), wa = plusOf(S.cfg.whatsapp || DEF_WHATSAPP), mail = S.cfg.email || DEF_EMAIL;
    return contactRow('Téléphone', prettyPhone(ph), 'tel:' + ph.replace(/[^0-9+]/g, '')) + contactRow('Assistance WhatsApp', prettyPhone(wa), 'https://wa.me/' + wa.replace(/[^0-9]/g, ''), true) +
      contactRow('E-mail', mail, 'mailto:' + mail + '?subject=' + encodeURIComponent('Gestion Transport Pro')) + contactRow('Site web', SITE_URL.replace('https://', ''), SITE_URL, true);
  }

  /* ---------- Guide d'utilisation (renderGuide) ---------- */
  function guideParts() {
    /* le guide du chauffeur (v62) */
    if (G.is.driver()) return [
      ['Se connecter', "Touchez « J'ai un code d'accès » et entrez le code reçu de votre PDG. Chaque code ne sert qu'une fois. Ensuite, vous entrez avec votre numéro de téléphone et votre code secret."],
      ['Ma mission', "La mission du jour s'affiche à l'accueil. Touchez « Démarrer le trajet » en partant, « Je suis arrivé » chez le client, puis « Retour » en rentrant.", 'driver'],
      ['La position', "Au départ, autorisez la position. Le suivi marche tant que le logiciel est ouvert à l'écran : gardez le téléphone allumé, sur un support et branché. Si vous ouvrez une autre application, revenez vite : le suivi reprend tout seul.", 'driver'],
      ['Les dépenses', "Touchez la bonne case (péage, pneus, réparation, dépannage…), entrez le montant, dites qui a payé (« Moi » ou « L'entreprise ») et prenez la photo du reçu.", 'driver'],
      ['Le plein avec un bon', 'À la station, touchez « Carburant », demandez le bon et donnez le code au pompiste. Après le plein, saisissez seulement le compteur : le prix et le montant sont déjà remplis. Photographiez ensuite le reçu et le compteur de la pompe : les deux photos sont obligatoires.', 'driver'],
      ['Sans réseau', "Continuez à saisir normalement. Quand le réseau revient, ouvrez le logiciel : « Tout est envoyé » en haut de l'écran confirme que tout est parti."]];
    /* [titre, texte, la page à ouvrir (une adresse, « !touche », ou rien), pour qui] : la page est écrite à côté de son texte, une rubrique de plus ne décale rien (v70) */
    return [
      ['Démarrer', 'Menu › Paramètres › Infos de l\'entreprise : ajoutez le logo, l\'adresse, le téléphone, le NINEA et le RCCM. Ils apparaissent sur les factures et les PDF.', G.is.owner() ? 'settings' : null],
      ['Véhicules et chauffeurs', 'Menu › Véhicules › « + Véhicule » : immatriculation et type (camion remorque, porte-conteneur, bus ou minibus). Menu › Chauffeurs › « + Chauffeur » : nom et téléphone. Puis ouvrez sa fiche, touchez « Donner un code » et envoyez-lui ce code par WhatsApp.', 'trucks'],
      ['Voyages', 'Menu › Voyages › « + Nouveau voyage » : véhicule, chauffeur, client, trajet, prix et frais de voyage. Suivez la position dans « Suivi en direct ». Quand les comptes sont justes, terminez le voyage : il est verrouillé. Archivez-le ensuite pour alléger la liste.', 'trips/0'],
      ['Clients et factures', 'Créez la facture depuis le voyage ou la fiche du client et envoyez-la en PDF. Une facture validée se corrige par un avoir. Enregistrez chaque paiement : le reste à payer se met à jour seul.', G.has('clients') || G.has('compta') ? 'clients/0' : null],
      ['Dépenses et reçus', 'Les dépenses des chauffeurs arrivent dans « Dépenses » avec leur photo. Validez, modifiez ou annulez. « Points à vérifier » signale ce qui sort de l\'ordinaire : c\'est un simple contrôle.', G.is.seesAll() ? 'activity' : null],
      ['Carburant et stations', 'Menu › Argent › Comptes station : créez la station, faites un dépôt avec la photo du reçu. Le chauffeur demande un bon : approuvez-le dans menu › Carburant › Bons de carburant. Dans la fiche du plein, « Envoyer à la station » demande la confirmation. « Relevé WhatsApp » envoie le mois entier.', G.seesStations() ? 'stations' : null],
      ['Comptes de l\'entreprise', 'Menu › Argent › Comptes de l\'entreprise. La première fois, touchez « Compter mon argent et créer mes comptes » : la caisse, le téléphone, la banque. L\'argent se compte une seule fois. Ensuite, touchez « Faire un dépôt » pour en ajouter et « Retirer de l\'argent » pour en enlever, avec le motif. Les dépenses, les salaires et les frais de voyage sortent du compte choisi.', G.cpt && G.cpt.sees() ? 'comptes' : null, G.canPay()],
      ['Paiements des clients', 'Une fois vos comptes créés, l\'argent d\'un client attend dans « Paiements des clients ». Touchez « Verser à la banque » et choisissez les paiements : ils entrent dans votre compte. Un virement y entre tout de suite. Touchez un paiement pour voir où il a été versé, quand et par qui.', G.cpt && G.cpt.sees() && G.cpt.on() ? 'comptes/clients' : null, G.canPay()],
      ['Performance et salaires', 'Menu › Performance : les recettes, les dépenses et le bénéfice de chaque mois. Touchez un mois pour le détail, le rapport PDF et l\'export Excel ; les salaires versés y sont comptés. Payez les salaires dans menu › Argent › Salaires. Le PDG clôture le mois quand les comptes sont vérifiés. Rien ne s\'efface : tout ce qui est annulé reste dans « Saisies annulées ».', G.has('compta') ? 'compta/0' : null],
      ['Voir ou modifier une fiche', 'Ouvrez un client, un véhicule, un chauffeur, un voyage, une station ou un compte, puis touchez la case « Voir ou modifier » : toutes ses infos s\'affichent, avec la touche pour les changer. Les cases de chiffres se touchent aussi : elles montrent leur détail, ligne par ligne.', null],
      ['Équipe et accès', 'Le PDG invite un gestionnaire (avec ses tâches : voyages, dépenses, clients, flotte, invitations, comptabilité, annulation) ou un observateur, qui consulte sans rien modifier.', 'access'],
      ['Abonnement et assistance', '30 jours d\'essai gratuit. Ensuite, le PDG choisit sa formule dans menu › Paramètres › Mon abonnement. Sans paiement, les données restent consultables et les saisies reprennent dès que l\'abonnement est payé. Supprimer un compte : dans l\'application Android, menu › Mon compte.', G.is.owner() && S.aboReady ? 'abo' : '!account'],
      ['Le logiciel et l\'application', "Le logiciel s'ouvre sur téléphone, iPhone et ordinateur : il sert au PDG, aux gestionnaires et aux observateurs. Les chauffeurs prennent l'application Android : elle suit le trajet même écran éteint. Avec un iPhone, ils utilisent le logiciel : il suit le trajet tant qu'il reste ouvert à l'écran. Tous montrent les mêmes données, tout de suite.", null]].filter(function (x) { return x.length < 4 || x[3]; });
  }
  function introPages() {
    if (G.is.driver()) return [
      ['Bienvenue', "Votre mission du jour s'affiche ici. Touchez « Démarrer le trajet » en partant, « Je suis arrivé » chez le client, puis « Retour » en rentrant."],
      ['Vos dépenses', 'Péage, vidange, pneus, réparation : touchez la bonne case, entrez le montant et prenez toujours la photo du reçu.'],
      ['Le plein avec un bon', 'À la station, touchez « Carburant », demandez le bon et donnez le code au pompiste. Sans réseau, continuez : tout part dès que le réseau revient.']];
    if (G.is.owner()) return [
      ['Bienvenue', "Gestion Transport Pro réunit vos voyages, véhicules, chauffeurs, clients, dépenses et comptes au même endroit. L'essai est gratuit pendant 30 jours."],
      ['Votre flotte', 'Ajoutez vos véhicules (menu › Véhicules) et vos chauffeurs (menu › Chauffeurs), puis donnez un code à chaque chauffeur depuis sa fiche.'],
      ['Vos voyages', 'Créez un voyage : le chauffeur le démarre, vous suivez sa position, et ses dépenses arrivent avec la photo du reçu.'],
      ['Vos comptes', 'Facturez, encaissez et suivez l\'argent de l\'entreprise, compte par compte (menu › Argent). Le guide d\'utilisation est toujours dans le menu.']];
    return [
      ['Bienvenue', 'Vous voyez seulement les parties de l\'entreprise que le PDG vous a confiées.'],
      ['Reçus à vérifier', 'Les dépenses des chauffeurs arrivent avec leur photo. Regardez-la, puis validez, modifiez ou annulez.'],
      ["Besoin d'aide ?", "Le guide d'utilisation est toujours dans le menu, au-dessus de « À propos »."]];
  }
  G.showIntro = showIntro;
  function showIntro(i) {
    var pages = introPages();
    if (i < 0 || i >= pages.length) return;
    var last = i === pages.length - 1;
    var sh = ui.sheet(pages[i][0], '<p>' + esc(pages[i][1]) + '</p><p class="small muted" data-notr>' + (i + 1) + ' / ' + pages.length + '</p><div class="row2">' +
      (last ? '' : '<button type="button" class="btn ghost" data-close>Passer</button>') + '<button type="button" class="btn" data-next>' + (last ? 'Commencer' : 'Suivant') + '</button></div>');
    sh.body.querySelector('[data-next]').onclick = function () { if (!last) sh.after = function () { showIntro(i + 1); }; sh.close(); };
  }
  /* Les guillemets, « › » et « : » restent collés à leur mot : une ligne ne finit plus par « tout seul */
  function nb(t) { return String(t).replace(/« /g, '«\u00a0').replace(/ ([»›:;!?])/g, '\u00a0$1'); }
  var openPart = {};
  G.views.guide = function (ctx) {
    ctx.head({ title: "Guide d'utilisation", sub: G.is.driver() ? 'Guide du chauffeur' : 'Gestion Transport Pro' });
    ctx.on('gPart', function (a) { var i = a.getAttribute('data-arg'); openPart[i] = !openPart[i]; G.refresh(); });
    ctx.on('gIntro', function () { showIntro(0); });
    var h = guideParts().map(function (pz, i) {
      var to = pz[2], on = !!openPart[i];
      return '<div class="card guide"><button type="button" class="g-tete" data-act="gPart" data-arg="' + i + '" aria-expanded="' + (on ? 'true' : 'false') + '"><b class="g-num">' + (i + 1) + '.</b><b class="grow">' + esc(pz[0]) + '</b>' + IC('chevron', 18, 'g-chev') + '</button>' +
        (on ? '<p class="muted" data-notr>' + esc(nb(window.GTP_I18N.t(pz[1]))) + '</p>' + (to ? '<button type="button" class="btn full sous"' + (to.charAt(0) === '!' ? ' data-act="' + esc(to.substring(1)) + '"' : ' data-go="' + esc(to) + '"') + '>Ouvrir cette page</button>' : '') : '') + '</div>';
    }).join('');
    return h + card(ui.link('Revoir le résumé de bienvenue', 'gIntro') + contactRows());
  };

  /* ---------- À propos (renderAbout) ---------- */
  G.views.about = function (ctx) {
    ctx.head({ title: 'À propos', sub: 'Gestion Transport Pro' });
    return card('<div class="apropos"><img src="img/icon-192.png" alt="" width="72" height="72"><b class="gros" data-notr>Gestion Transport Pro</b><span class="small muted">' + esc('Version ' + G.APP_V) + '</span>' +
      '<span class="small muted">Éditée par Saloum Univers Services Groupe</span></div>' +
      "<p>La gestion complète d'une entreprise de transport, sur téléphone, iPhone et ordinateur : voyages, véhicules, chauffeurs, dépenses avec photos des reçus, suivi GPS, clients, factures et comptabilité.</p>" +
      contactRows() + '<button type="button" class="link" data-go="privacy">Politique de confidentialité</button>' +
      '<p class="small muted centre">' + esc('© ' + new Date().getFullYear() + ' Saloum Univers Services Groupe. Tous droits réservés.') + '</p>');
  };

  /* ---------- Confidentialité (renderPrivacy) ---------- */
  G.views.privacy = function (ctx) {
    ctx.head({ title: 'Confidentialité', sub: 'Gestion Transport Pro', back: true });
    var parts = [
      ['Qui est responsable', 'Saloum Univers Services Groupe SARL, Guédiawaye (Dakar, Sénégal), édite Gestion Transport Pro. Chaque entreprise cliente reste propriétaire de ses données.'],
      ['Données enregistrées', "Le compte (nom, e-mail ou téléphone), les données de l'entreprise (véhicules, chauffeurs, clients, voyages, factures, paiements, dépenses), les photos des reçus et de la pompe, et l'historique des actions."],
      ['Position GPS', "La position du téléphone d'un chauffeur est enregistrée seulement pendant une mission, après qu'il a appuyé sur « Démarrer le trajet », pour le suivi du voyage. Elle est aussi lue au moment d'un plein pour proposer la station la plus proche. Le suivi s'arrête à la fin de la mission."],
      ['Qui voit les données', "Seuls les membres de l'entreprise, selon leur rôle. Un chauffeur ne voit que ses propres saisies. L'éditeur voit seulement les infos de l'entreprise, son abonnement et des nombres d'utilisation (dernière ouverture, nombre de véhicules, de chauffeurs et de voyages), jamais le détail de ses voyages, ses clients ni ses comptes. Les données ne sont ni vendues ni utilisées pour de la publicité."],
      ['Où elles sont gardées', "Sur les serveurs Google Firebase, avec des connexions chiffrées. Dans l'application Android, les rapports de plantage (Crashlytics) servent seulement à corriger l'application."],
      ['Durée', "Vos informations restent à votre disposition tant que votre entreprise utilise l'application. Si vous demandez la suppression de votre compte, elles sont définitivement effacées sous 30 jours."],
      ['Vos droits', "Vous pouvez demander à consulter, corriger ou supprimer vos données, depuis l'application Android (« Mon compte › Supprimer mon compte ») ou en nous écrivant."]];
    return card(parts.map(function (pz) { return '<b>' + esc(pz[0]) + '</b><p class="small muted">' + esc(pz[1]) + '</p>'; }).join('') + contactRows() +
      '<a class="link" target="_blank" rel="noopener" href="' + esc(S.cfg.privacyUrl || SITE_URL + '/confidentialite.html') + '">Version en ligne</a>');
  };
})();
