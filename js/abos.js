/* Gestion Transport Pro — l'abonnement (v51).
   Décisions du propriétaire (27/12/2026) : un prix par entreprise selon la taille du parc, TVA incluse (Départ 15 000 F, Route 35 000 F, Convoi 75 000 F
   par mois ; 1 an = 10 mois payés), essai gratuit d'un mois, dessins montrés avant.
   1) Le PDG : « Mon abonnement » (écran abo) : sa formule d'après ses véhicules, le prix avec la TVA, où payer, « J'ai payé » avec le reçu.
   2) L'éditeur seulement : « Abonnements » (écran abos) : les paiements à confirmer (« J'ai reçu l'argent » active tout de suite), chaque entreprise, ses paiements.
   Données : abos/{id} (un paiement, ou des jours offerts), aboPhotos/{id} (le reçu), aboReglages/public (numéros à payer), aboReglages/compteur (numéros des factures),
   companies/{cid} : plan, paidUntil, trialEnds (écrits par l'éditeur seulement : ce sont les règles de la base qui le garantissent).
   3) Payer avec Wave, tout seul (v57, le propriétaire, 28/12/2026 : « prendre des paiements automatiquement », « faire supporter les frais au client ») : le PDG touche
   « Payer avec Wave », confirme dans Wave ; le programme de paiement (outils/paiement/worker.js, Cloudflare) relit le paiement chez Wave, active l'abonnement et fait la facture.
   Éteint tant que l'éditeur ne l'allume pas (Abonnements › « Paiement Wave automatique », aboReglages/public.wave { on, fee }). « J'ai payé » reste pour les autres moyens.
   PLANS, YEAR, withFee(), addMonths() et startOf() sont les mêmes que dans outils/paiement/worker.js : ils changent ensemble (outils/paiement/essai.mjs le vérifie).
   4) Contrôler les entreprises (v65, le propriétaire, 28/12/2026) : usages/{cid} = des nombres seulement (dernière ouverture, véhicules, chauffeurs, voyages des
   30 derniers jours, date du dernier voyage), envoyés par chaque entreprise (usageSend), lus par l'éditeur seul. Jamais ses voyages, ses clients ni ses comptes.
   Compte de démo de l'éditeur : aboReglages/demo { ids } : gratuit, marqué « Démo », compté dans aucun chiffre.
   Rien ne s'efface, aucun message ne part tout seul. */
(function () {
  'use strict';
  var G = window.GTP, S = G.S, U = window.GTP_U, IC = window.GTP_IC, I = window.GTP_I18N, C = G.calc, ui = G.ui, D = G.docs, Pdf = G.Pdf, MOTS = window.GTP_MOTS;
  var esc = U.esc, str = U.str, num = U.num, find = U.find, dash = U.dash, DAY = U.DAY;
  var BLUE = '#1E3A8A', BLUE_BG = '#EFF6FF', GREEN = '#047857', GREEN_BG = '#ECFDF5', RED = '#B91C1C', RED_BG = '#FEE2E2', ORANGE = '#92400E', ORANGE_BG = '#FEF3C7', GREY = '#4B5563', GREY_BG = '#F3F4F6';
  var PLANS = [
    { id: 'depart', name: 'Départ', max: 5, price: 15000, sub: '1 à 5 véhicules' },
    { id: 'route', name: 'Route', max: 15, price: 35000, sub: '6 à 15 véhicules' },
    { id: 'convoi', name: 'Convoi', max: 40, price: 75000, sub: '16 à 40 véhicules' }];
  var TVA = 18, YEAR = 10;   /* TVA en %, et le nombre de mois payés pour un an */
  var PAY_URL = 'https://gtp-paiement.mbow72816.workers.dev';   /* le programme de paiement (aucun secret ici) */
  /* Qui vend (sur la facture de l'abonnement) */
  var ME = { name: 'SALOUM UNIVERS SERVICES GROUPE SARL', address: 'Cité Keur Gorgui, Dakar', ninea: '012911922', rccm: 'SN.DKR.2026.B.10704' };

  function planBy(id) { return PLANS.filter(function (p) { return p.id === id; })[0] || null; }
  function planName(id) { var p = planBy(id); return p ? p.name : id === 'mesure' ? 'Sur mesure' : id === 'offert' ? 'Gratuit' : 'Essai gratuit'; }
  function planFor(n) { return PLANS.filter(function (p) { return n <= p.max; })[0] || null; }
  function priceOf(p, months) { return p.price * (months === 12 ? YEAR : months); }
  function cfa(n) { return U.money(n) + ' FCFA'; }
  function split(ttc) { var ht = Math.round(ttc / (1 + TVA / 100)); return { ht: ht, tva: ttc - ht }; }
  function monthsTxt(m) { return m === 12 ? '1 an' : m + ' mois'; }
  /* Wave automatique : allumé par l'éditeur, pour une entreprise du Sénégal (le compte Wave est au Sénégal) */
  function waveOn() { var w = S.aboCfg.wave, c = str(S.company.country); return !!(w && w.on === true) && (c === '' || c === 'Sénégal'); }
  function waveFee() { var w = S.aboCfg.wave, f = w ? parseFloat(w.fee) : 0; return f > 0 ? Math.min(10, f) : 0; }   /* pas num() : il arrondit, et 1,5 % deviendrait 1 % */
  /* Le total à demander pour que, les frais de Wave retirés, il reste le prix : 15 000 à 1 % → 15 152 */
  function withFee(x) { var f = waveFee(); return f > 0 ? Math.ceil(x / (1 - f / 100) - 1e-9) : x; }
  /* n mois plus tard, le même jour (le 31 devient le dernier jour du mois) */
  function addMonths(ms, n) { var d = new Date(ms), j = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(j, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return d.getTime(); }
  /* Où commence ce qui est payé : après ce qui reste. Payé pendant les 5 jours de plus : à la date de fin, sinon aujourd'hui. */
  function startOf(co) { var u = G.untilOf(co), now = Date.now(); if (!isFinite(u)) return now; return u >= now - G.GRACE_DAYS * DAY ? u : now; }
  function abos() { return G.db.collection('abos'); }
  function regl(id) { return G.db.collection('aboReglages').doc(id); }
  function coRef(cid) { return G.db.collection('companies').doc(cid); }
  function kindTxt(a) { return a.kind === 'cadeau' ? U.plural(num(a.days), 'jour offert', 'jours offerts') : a.kind === 'gratuit' ? 'Gratuit' : planName(str(a.plan)) + ' · ' + monthsTxt(num(a.months)); }
  function stateOf(a) {
    return a.status === 'ok' ? ['Confirmé', GREEN_BG, GREEN] : a.status === 'refus' ? ['Pas reçu', RED_BG, RED] : a.status === 'annule' ? ['Annulé', GREY_BG, GREY] : ['À confirmer', ORANGE_BG, ORANGE];
  }
  /* L'éditeur : ce qui ne va pas dans un paiement (le montant n'est pas celui de la formule, ou le parc est trop grand pour elle) */
  function odd(a) {
    var p = planBy(str(a.plan)), w = [];
    if (!p || a.kind !== 'paie' || a.byUid !== a.ownerUid) return '';
    if (num(a.amount) - num(a.fee) !== priceOf(p, num(a.months))) w.push('Le prix de cette formule est ' + cfa(priceOf(p, num(a.months))) + ', pas ' + cfa(num(a.amount)) + '.');
    if (num(a.vehicles) > p.max) w.push(num(a.vehicles) + ' véhicules enregistrés : trop pour cette formule.');
    return w.join(' ');
  }
  function oddNote(a) { var w = odd(a); return w ? ui.note('⚠ ' + w, RED, true) : ''; }
  function pill(x) { return ui.pill(x[0], x[1], x[2]); }
  function left(u) { return Math.max(0, Math.ceil((u - Date.now()) / DAY)); }
  function modes() { return (Array.isArray(S.aboCfg.pay) ? S.aboCfg.pay : []).filter(function (m) { return m && str(m.num) !== ''; }); }

  /* L'assistance sur WhatsApp (elle manquait sur la carte « Votre essai est terminé ») */
  G.openSupport = function (text) { G.waText('+' + String(S.cfg.whatsapp || '221777281699').replace(/\D/g, ''), typeof text === 'string' ? text : I.t('Bonjour, j\'ai une question sur Gestion Transport Pro.') + ' (' + S.companyName + ')'); };

  /* Une photo de reçu d'abonnement */
  function seePhoto(id) {
    var sh = ui.sheet('Reçu du paiement', '<p class="muted">Chargement…</p>');
    G.db.collection('aboPhotos').doc(id).get().then(function (d) {
      var b = d && d.exists ? d.get('img') : ''; if (sh.closed) return;
      sh.body.innerHTML = b ? '<img class="photo" alt="" src="data:image/jpeg;base64,' + esc(b) + '">' : '<p class="muted">Pas de photo.</p>';
    }, function () { if (!sh.closed) sh.body.innerHTML = '<p class="muted">Photo impossible à lire. Vérifiez Internet.</p>'; });
  }

  /* ---------- Une ligne en haut de l'accueil : la fin approche, est passée, ou (éditeur) des paiements attendent ---------- */
  G.aboNotices = function () {
    var h = '';
    if (S.editor && S.aboWait.length) h += ui.notice('money', U.plural(S.aboWait.length, "paiement d'abonnement à confirmer", "paiements d'abonnement à confirmer"), 'Voir', 'data-go="abos"');
    if (!G.is.owner() || !S.aboReady) return h;
    var u = G.accessUntil(); if (!isFinite(u)) return h;
    var wait = S.abos.some(function (a) { return a.status === 'attente'; }), n = left(u);
    if (wait) return h + ui.notice('check', 'Paiement envoyé : nous vérifions, puis votre abonnement continue.', 'Voir', 'data-go="abo"', 'bleu');
    if (G.is.locked()) return h;
    if (G.inGrace()) return h + ui.notice('warning', (G.is.trial() ? 'Votre essai est fini.' : 'Votre abonnement est fini.') + ' ' + I.t('Encore ' + U.plural(left(u + G.GRACE_DAYS * DAY), 'jour', 'jours') + ' pour payer.'), "S'abonner", 'data-go="abo"', 'rouge');
    if (n <= 7) h += ui.notice('calendar', (G.is.trial() ? 'Essai gratuit : ' : 'Abonnement : ') + 'encore ' + U.plural(n, 'jour', 'jours') + '.', "S'abonner", 'data-go="abo"');
    return h;
  };

  /* ---------- Le PDG : Mon abonnement ---------- */
  var sel = { plan: '', months: 1 };
  function payRow(a, withCo) {
    var st = stateOf(a);
    return '<button type="button" class="item' + (a.status === 'annule' || a.status === 'refus' ? ' annule' : '') + '" data-go="aboPay/' + esc(str(a.id)) + '" data-k="' + esc(U.norm(str(a.companyName) + ' ' + kindTxt(a) + ' ' + str(a.no) + ' ' + str(a.ref) + ' ' + str(a.mode))) + '">' +
      ui.badge('receipt', BLUE, ui.tint(BLUE, 0.86), 36) + '<span class="grow"><b' + (withCo ? ' data-notr' : '') + '>' + esc(withCo ? str(a.companyName) : kindTxt(a)) + '</b><span>' + esc((withCo ? kindTxt(a) + ' · ' : '') + U.date(num(a.createdAt)) + (str(a.mode) === '' ? '' : ' · ' + str(a.mode)) + (str(a.no) === '' ? '' : ' · ' + str(a.no))) + '</span></span>' +
      '<span class="val">' + esc(num(a.amount) > 0 ? cfa(num(a.amount)) : '—') + '</span>' + pill(st) + IC('chevron', 18, 'chev') + '</button>';
  }
  function payBox(list, withCo) { return ui.box(list.map(function (a) { return payRow(a, withCo); }), ui.th(withCo ? 'Entreprise' : 'Formule', 'Date et moyen', { badge: 36, val: 'Montant', pill: 'État' })); }

  G.views.abo = function (ctx) {
    var u = G.accessUntil(), n = S.trucks.length, best = planFor(n), co = S.company, l = U.newest(S.abos, 'createdAt');
    var wait = l.filter(function (a) { return a.status === 'attente'; })[0], last = l.filter(function (a) { return a.kind === 'paie'; })[0], locked = G.is.locked();
    ctx.head({ title: 'Mon abonnement', sub: S.companyName, back: true });
    if (!G.is.owner()) return '<div class="card"><p class="muted">Seul le PDG voit l\'abonnement de l\'entreprise.</p></div>';
    if (!S.aboReady) return '<div class="card"><p class="muted">Cette page n\'est pas disponible pour l\'instant. Vérifiez Internet, puis réessayez.</p>' + ui.link("Contacter l'assistance sur WhatsApp", 'support') + '</div>';
    ctx.on('support', function () { G.openSupport(); });
    ctx.on('plan', function (a) { sel.plan = a.getAttribute('data-arg'); G.refresh(); });
    ctx.on('months', function (a) { sel.months = a.getAttribute('data-arg') === '1' ? 12 : 1; G.refresh(); });
    ctx.on('copy', function (a) { var t = a.getAttribute('data-arg'); if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { ui.toast('Numéro copié'); }, function () { }); });
    ctx.on('undo', function () {
      ui.confirm('Annuler cette demande ?', "Faites-le seulement si vous n'avez pas payé, ou si vous vous êtes trompé. Vous pourrez en envoyer une autre.", 'Annuler la demande', function () {
        abos().doc(str(wait.id)).update({ status: 'annule', cancelledAt: Date.now(), updatedAt: Date.now() }).catch(G.refused('Refusé'));
      }, true, 'Fermer');
    });
    ctx.on('tell', function () { G.openSupport(paidMsg(wait)); });
    ctx.on('paid', function () { paid(cur, sel.months); });
    ctx.on('wave', function () { payWave(cur, sel.months); });
    /* 1) où j'en suis */
    var st = !isFinite(u) ? ['Gratuit', 'Votre entreprise utilise Gestion Transport Pro gratuitement.', GREEN] :
      locked ? [G.is.trial() ? 'Essai fini' : 'Abonnement fini', "Fini depuis le " + U.date(u) + ". Tout reste visible, rien n'est perdu. Les nouvelles saisies reprennent dès votre paiement confirmé.", RED] :
      G.inGrace() ? [G.is.trial() ? 'Essai fini' : 'Abonnement fini', 'Fini depuis le ' + U.date(u) + '. Encore ' + U.plural(left(u + G.GRACE_DAYS * DAY), 'jour', 'jours') + ' pour payer.', RED] :
      [planName(str(co.plan)), "Jusqu'au " + U.date(u) + ' · encore ' + U.plural(left(u), 'jour', 'jours'), left(u) <= 7 ? ORANGE : GREEN];
    var h = '<div class="card abo-etat"><b' + (planBy(str(co.plan)) && st[0] === planName(str(co.plan)) ? ' data-notr' : '') + ' style="color:' + st[2] + '">' + esc(st[0]) + '</b><p>' + esc(st[1]) + '</p></div>';
    if (!isFinite(u)) return h + (l.length ? ui.listHeader('Mes paiements') + payBox(l) : '');
    if (wait) {
      h += ui.section('Paiement envoyé', 'check', BLUE, '<p>Nous vérifions que l\'argent est arrivé. Votre abonnement continue dès que c\'est confirmé.</p>' +
        ui.kv('Formule', kindTxt(wait)) + ui.kv('Montant', cfa(num(wait.amount)), { bold: true }) + ui.kv('Payé avec', dash(str(wait.mode))) + (str(wait.ref) === '' ? '' : ui.kv('Numéro du reçu', str(wait.ref))) + ui.kv('Envoyé le', U.dateTime(num(wait.createdAt))) +
        '<button type="button" class="btn full vert sous" data-act="tell">Prévenir sur WhatsApp</button>' + ui.link('Annuler cette demande', 'undo'));
      return h + others(l, wait);
    }
    if (last && last.status === 'refus') h += '<div class="card orange"><b style="color:' + RED + '">' + esc("Votre paiement du " + U.date(num(last.createdAt)) + " n'a pas été trouvé") + '</b><p data-notr>' + esc(str(last.reason)) + '</p>' + ui.link("Contacter l'assistance sur WhatsApp", 'support') + '</div>';
    /* 2) la formule : celle de mon parc, ou une plus grande */
    if (!best) return h + '<div class="card"><b>' + esc('Vous avez ' + n + ' véhicules : prix sur demande') + '</b><p class="muted">Au-dessus de 40 véhicules, nous préparons un prix pour vous.</p><button type="button" class="btn full vert" data-act="support">Demander le prix sur WhatsApp</button></div>' + others(l);
    var cur = planBy(sel.plan); if (!cur || cur.max < n) cur = best;
    var pays = modes(), months = sel.months, ttc = priceOf(cur, months), t = split(ttc), from = startOf(co);
    h += ui.listHeader('Votre formule') + '<div class="abo-p">' + PLANS.map(function (p) {
      var no = p.max < n, on = p === cur;
      return '<button type="button" class="abo-c' + (on ? ' on' : '') + (no ? ' non' : '') + '"' + (no ? ' disabled' : ' data-act="plan" data-arg="' + p.id + '"') + ' aria-pressed="' + on + '"><span class="grow"><b data-notr>' + esc(p.name) + '</b><small>' + esc(p.sub) + '</small>' +
        (p === best ? '<i>' + esc(n > 0 ? 'Pour vos ' + U.plural(n, 'véhicule', 'véhicules') : 'Pour commencer') + '</i>' : '') + '</span><span class="abo-x"><b>' + esc(U.money(p.price)) + ' F</b><small>par mois</small></span></button>';
    }).join('') + '</div><p class="small muted">Tout est compris dans les trois formules : chauffeurs et gestionnaires sans limite.</p>';
    h += '<div class="card">' + ui.chips(['1 mois', '1 an, 2 mois offerts'], months === 12 ? 1 : 0, 'months') +
      ui.kv('Du ' + U.date(from), 'au ' + U.date(addMonths(from, months))) + ui.kv('Prix hors taxes', cfa(t.ht)) + ui.kv('TVA ' + TVA + ' %', cfa(t.tva)) + ui.kv('À payer, TVA incluse', cfa(ttc), { bold: true, color: BLUE }) + '</div>';
    /* 3) où payer : Wave tout seul d'abord (quand il est allumé), puis à la main */
    var auto = waveOn();
    if (auto) {
      var tot = withFee(ttc);
      h += ui.section('Payer avec Wave', 'phone', BLUE, (tot > ttc ? ui.kv('Abonnement, TVA incluse', cfa(ttc)) + ui.kv('Frais de paiement Wave', cfa(tot - ttc)) : '') + ui.kv('Total à payer', cfa(tot), { bold: true, color: BLUE }) +
        '<button type="button" class="btn amber full sous" data-act="wave">' + esc('Payer ' + cfa(tot) + ' avec Wave') + '</button><p class="small muted">Vous confirmez dans Wave. L\'abonnement s\'active tout seul et votre facture est prête tout de suite.</p>');
    }
    if (!pays.length && !auto) h += '<div class="card"><p class="muted">Pour payer, écrivez-nous sur WhatsApp : nous vous donnons le numéro.</p><button type="button" class="btn full vert" data-act="support">Écrire sur WhatsApp</button></div>';
    else if (pays.length) h += ui.section(auto ? 'Payer autrement' : 'Où payer', 'money', GREEN, pays.map(function (m) {
      return '<div class="kv"><span>' + esc(str(m.name)) + '</span><b data-notr>' + esc(str(m.num)) + '</b><button type="button" class="abo-cp" data-act="copy" data-arg="' + esc(str(m.num)) + '">Copier</button></div>';
    }).join('') + (str(S.aboCfg.nom) !== '' ? '<p class="small muted">' + esc('Au nom de : ') + '<span data-notr>' + esc(str(S.aboCfg.nom)) + '</span></p>' : '') +
      '<p class="small muted">Payez d\'abord, gardez le reçu, puis touchez la touche ci-dessous.</p><button type="button" class="btn ' + (auto ? 'ghost' : 'amber') + ' full" data-act="paid">' + esc("J'ai payé " + cfa(ttc)) + '</button>');
    return h + others(l);
  };
  function others(l, but) { l = l.filter(function (a) { return a !== but; }); return l.length ? ui.listHeader('Mes paiements') + payBox(l) : ''; }
  function paidMsg(a) {
    return I.t('Bonjour, je viens de payer mon abonnement Gestion Transport Pro.') + '\n' + I.t('Entreprise') + ' : ' + S.companyName + '\n' + I.t('Formule') + ' : ' + planName(str(a.plan)) + ' · ' + I.t(monthsTxt(num(a.months))) + '\n' +
      I.t('Montant') + ' : ' + cfa(num(a.amount)).replace(/\u00a0/g, ' ') + ' (' + str(a.mode) + ')' + (str(a.ref) === '' ? '' : '\n' + I.t('Numéro du reçu') + ' : ' + str(a.ref));
  }
  function buyer(co, name) { return { name: name || str(co.name), address: str(co.address), phone: str(co.phone), email: str(co.email), ninea: str(co.ninea), rccm: str(co.rccm), country: str(co.country) }; }
  /* « J'ai payé » : comment, le numéro du reçu ou sa photo. Une seule demande à la fois. */
  function paid(p, months) {
    var ttc = priceOf(p, months), pays = modes(), busy = false;
    var sh = ui.form("J'ai payé " + cfa(ttc), '<p class="muted">' + esc(p.name + ' · ' + monthsTxt(months)) + '</p>' + ui.select('Payé avec', 'mode', [['', 'Choisir…']].concat(pays.map(function (m) { return [str(m.name), str(m.name)]; })), '') +
      ui.field('Numéro du reçu (transaction)', 'ref', '', 'Ex. T_ABC123', { cap: 'characters' }) + ui.photoPicker('Photo du reçu'), 'Envoyer', function (sh) {
      var mode = sh.val('mode'), ref = sh.val('ref');
      if (mode === '') { ui.toast('Dites avec quoi vous avez payé.'); return false; }
      if (ref === '' && !sh.photo) { ui.toast('Écrivez le numéro du reçu ou joignez sa photo.'); return false; }
      if (busy) return false; busy = true;
      var r = abos().doc(), now = Date.now(), b = G.batch();
      b.set(r, { kind: 'paie', companyId: S.companyId, companyName: S.companyName, ownerUid: S.uid, byUid: S.uid, byName: S.userName, phone: str(S.company.phone), plan: p.id, months: months, vehicles: S.trucks.length,
        amount: ttc, mode: mode, ref: ref, hasPhoto: !!sh.photo, buyer: buyer(S.company, S.companyName), status: 'attente', createdAt: now, updatedAt: now });
      if (sh.photo) b.set(G.db.collection('aboPhotos').doc(r.id), { img: sh.photo, ownerUid: S.uid, createdAt: now });
      b.commit().catch(G.refused('Envoi refusé'));
      return function () { ui.toast('Paiement envoyé. Nous vérifions.'); };
    }, true);
    if (sh) ui.photoWire(sh);
  }

  /* ---------- Payer avec Wave (v57) : le programme de paiement prépare, le client confirme dans Wave, la fenêtre se met à jour toute seule ---------- */
  function ask(path, body) {
    return G.auth.currentUser.getIdToken().then(function (t) {
      return fetch(PAY_URL + path, { method: body ? 'POST' : 'GET', headers: body ? { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' } : { Authorization: 'Bearer ' + t }, body: body ? JSON.stringify(body) : undefined });
    }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw { mot: j.erreur }; return j; }); });
  }
  var WHY = { 'trop de véhicules': 'Vous avez trop de véhicules pour cette formule. Choisissez la formule au-dessus.', 'trop de demandes': 'Trop de demandes. Réessayez dans une heure, ou payez autrement.', gratuit: 'Votre entreprise utilise Gestion Transport Pro gratuitement.' };
  function payWave(p, months, test) {
    var ttc = p ? priceOf(p, months) : 100, sh = ui.sheet(test ? 'Essayer Wave' : 'Payer avec Wave', ''), ref = '', timer = 0, busy = false, lost = 0;
    function body(html) { if (!sh.closed) sh.body.innerHTML = (p ? '<p class="muted">' + esc(p.name + ' · ' + monthsTxt(months)) + '</p>' : '') + html; }
    function wrong(text) {
      body(ui.note(text, RED, true) + '<div class="row2"><button type="button" class="btn ghost" data-close>Fermer</button><button type="button" class="btn" data-x="again">Réessayer</button></div>');
      if (!sh.closed) sh.body.querySelector('[data-x=again]').onclick = start;
    }
    function start() {
      clearTimeout(timer); lost = 0; body('<div class="abo-w8"><div class="spin"></div><p>Nous préparons votre paiement…</p></div>');
      ask('/commencer', test ? { essai: true } : { plan: p.id, months: months }).then(function (j) {
        if (sh.closed) return; ref = j.ref; ttc = num(j.price);
        body((num(j.fee) > 0 ? ui.kv(test ? 'Essai' : 'Abonnement, TVA incluse', cfa(ttc)) + ui.kv('Frais de paiement Wave', cfa(num(j.fee))) : '') + ui.kv('Total à payer', cfa(num(j.total)), { bold: true, color: BLUE }) +
          '<a class="btn amber full sous" href="' + esc(/^https:\/\//.test(j.url) ? j.url : '#') + '" target="_blank" rel="noopener" data-x="open">Ouvrir Wave</a><p class="small muted">Confirmez dans Wave, puis revenez ici : cette page se met à jour toute seule. Sur un ordinateur, scannez le code avec votre téléphone.</p>' +
          '<div class="abo-w8" hidden data-x="wait"><div class="spin"></div><p>En attente de votre paiement…</p></div>');
        sh.body.querySelector('[data-x=open]').addEventListener('click', function () { var w = sh.body.querySelector('[data-x=wait]'); if (w) w.hidden = false; });
        timer = setTimeout(look, 5000);
      }, function (e) { wrong(WHY[e && e.mot] || 'Wave ne répond pas. Réessayez dans un instant, ou payez autrement.'); });
    }
    /* Où en est le paiement ? Toutes les 4 secondes tant que la fenêtre est ouverte, et dès qu'on revient dans le logiciel */
    function look() {
      clearTimeout(timer); if (sh.closed || busy || ref === '') return;
      if (document.hidden) { timer = setTimeout(look, 4000); return; }
      busy = true;
      ask('/etat?ref=' + ref).then(function (j) {
        busy = false; if (sh.closed) return; lost = 0;
        if (j.status === 'paye') {
          document.removeEventListener('visibilitychange', look);
          sh.after = function () { ui.toast(test ? 'Wave marche : les 100 F sont arrivés.' : 'Paiement reçu. Merci !'); if (!test && j.abo) G.go('aboPay/' + j.abo); };
          sh.close(); return;
        }
        if (j.status === 'ferme') { wrong("Cette demande est fermée. Si vous n'avez pas payé, recommencez."); return; }
        timer = setTimeout(look, 4000);
      }, function () { busy = false; lost++; timer = setTimeout(look, Math.min(30000, 4000 * lost)); });
    }
    document.addEventListener('visibilitychange', look);
    sh.onClose = function () { clearTimeout(timer); document.removeEventListener('visibilitychange', look); };
    start();
  }

  /* ---------- Un paiement (le PDG voit les siens, l'éditeur tous) ---------- */
  var cache = {}, cos = [], cosAt = 0, all = [], allAt = 0, busyLoad = false, againLoad = false, demo = [], uses = {}, usesOk = false;
  function aboById(id) { return find(S.abos, id) || find(S.aboWait, id) || find(all, id) || cache[id] || null; }
  G.views.aboPay = function (ctx) {
    var id = ctx.arg, a = aboById(id), ed = S.editor;
    ctx.head({ title: a && a.kind !== 'paie' ? 'Jours offerts' : 'Paiement', sub: a ? str(a.companyName) : '', back: true });
    if (!a) {
      abos().doc(id).get().then(function (d) { if (d.exists) { cache[id] = d.data(); cache[id].id = id; G.refresh(); } }, function () { });
      return '<div class="card"><p class="muted">Chargement…</p></div>';
    }
    ctx.on('photo', function () { seePhoto(id); });
    ctx.on('ok', function () { accept(a); }); ctx.on('no', function () { refuse(a); }); ctx.on('cancel', function () { cancelPay(a); });
    var mk = function () { return D.aboInvoice(a); };
    function send() { ui.toast('Préparation du document…'); mk().then(function (r) { G.pdfLast = r; G.sharePdf(r.blob, r.name, okMsg(a), 'Facture ' + str(a.no), ed ? str(a.phone) : ''); }, function (e) { ui.alert('Document impossible', String(e && e.message || e)); }); }
    ctx.on('doc', function (b) { G.docDo(b.getAttribute('data-arg'), mk, send, function () { return { title: 'Facture ' + str(a.no), msg: okMsg(a), phone: ed ? str(a.phone) : '' }; }); });
    ctx.on('pdf', send);
    var s = stateOf(a), t = split(num(a.amount));
    var h = '<div class="card"><div class="abo-t">' + pill(s) + (str(a.no) === '' ? '' : '<b data-notr>' + esc(str(a.no)) + '</b>') + '</div>' + ui.kv(a.kind === 'paie' ? 'Formule' : 'Offert', kindTxt(a));
    if (num(a.fee) > 0) h += ui.kv('Abonnement, TVA incluse', cfa(num(a.amount) - num(a.fee))) + ui.kv('Frais de paiement Wave', cfa(num(a.fee)));
    if (a.kind === 'paie') h += ui.kv('Prix hors taxes', cfa(t.ht)) + ui.kv('TVA ' + TVA + ' %', cfa(t.tva)) + ui.kv('Payé, TVA incluse', cfa(num(a.amount)), { bold: true }) + ui.kv('Payé avec', dash(str(a.mode))) + (str(a.ref) === '' ? '' : ui.kv('Numéro du reçu', str(a.ref)));
    if (num(a.until) > 0) h += ui.kv('Période', 'du ' + U.date(num(a.from)) + ' au ' + U.date(num(a.until)));
    h += ui.kv(a.kind === 'paie' ? 'Envoyé le' : 'Noté le', U.dateTime(num(a.createdAt))) + (num(a.okAt) > 0 ? ui.kv('Confirmé le', U.dateTime(num(a.okAt))) : '') + (ed && num(a.vehicles) > 0 ? ui.kv('Véhicules enregistrés', String(num(a.vehicles))) : '');
    if (str(a.reason) !== '') h += '<p class="note" data-notr>' + esc(str(a.reason)) + '</p>';
    if (ed && a.status === 'attente') h += oddNote(a) + (str(a.note) === '' ? '' : ui.note(str(a.note), '', false, true));
    if (a.hasPhoto === true) h += ui.link('Voir le reçu', 'photo');
    h += '</div>';
    if (a.status === 'ok' && a.kind === 'paie') h += '<div class="card"><b>Facture</b>' + ui.docBar({}) + '</div>';
    if (ed) {
      h += '<button type="button" class="link" data-go="aboCo/' + esc(str(a.companyId)) + '">Voir l\'entreprise</button>';
      if (a.status === 'attente') h += '<div class="row2"><button type="button" class="btn ghost rouget" data-act="no">Pas reçu</button><button type="button" class="btn amber" data-act="ok">J\'ai reçu l\'argent</button></div>';
      if (a.status === 'ok') h += '<button type="button" class="btn ghost rouget full" data-act="cancel">' + (a.kind === 'paie' ? 'Annuler ce paiement' : 'Annuler ce cadeau') + '</button>';
    }
    return h;
  };
  function okMsg(a) {
    return 'Bonjour,\n\nVotre paiement de *' + cfa(num(a.amount)).replace(/\u00a0/g, ' ') + '* est bien reçu, merci.\nVotre abonnement *' + planName(str(a.plan)) + '* est actif jusqu\'au *' + U.date(num(a.until)) + '*.\nVoici votre facture n° ' + str(a.no) + '.\n\nGestion Transport Pro';
  }

  /* ---------- L'éditeur ---------- */
  function load(force) {
    if (busyLoad) { if (force) againLoad = true; return; }   /* changé pendant une lecture : on relit juste après */
    if (!force && Date.now() - cosAt < 60000) return;
    busyLoad = true;
    function soft(p) { return p.catch(function () { return null; }); }   /* règle pas encore publiée : la page marche sans */
    Promise.all([G.db.collection('companies').get(), abos().orderBy('createdAt', 'desc').limit(500).get(), soft(regl('demo').get()), soft(G.db.collection('usages').get())]).then(function (r) {
      cos = []; r[0].forEach(function (d) { var m = d.data() || {}; m.id = d.id; cos.push(m); });
      all = []; r[1].forEach(function (d) { var m = d.data() || {}; m.id = d.id; all.push(m); });
      demo = r[2] && r[2].exists && Array.isArray(r[2].get('ids')) ? r[2].get('ids') : []; uses = {}; usesOk = !!r[3]; if (r[3]) r[3].forEach(function (d) { uses[d.id] = d.data() || {}; });
      cosAt = allAt = Date.now(); busyLoad = false; if (againLoad) { againLoad = false; load(true); } G.refresh();
    }, function (e) { busyLoad = againLoad = false; cosAt = Date.now(); ui.toast('Lecture impossible. Vérifiez Internet.'); if (window.console) console.warn(e); });
  }
  function stale() { cosAt = 0; load(true); }
  /* État d'une entreprise : [mot, fond, couleur, genre] */
  function coState(c) {
    var u = G.untilOf(c), tr = str(c.plan) === '' || str(c.plan) === 'essai', n = left(u);
    if (isDemo(c)) return ['Démo', BLUE, '#fff', 'demo'];
    if (!isFinite(u)) return ['Gratuit', BLUE_BG, BLUE, 'abo'];
    if (u < Date.now()) return ['Fini', RED_BG, RED, 'fini'];
    if (n <= 7) return ['Encore ' + U.plural(n, 'jour', 'jours'), ORANGE_BG, ORANGE, tr ? 'essai' : 'abo'];
    return tr ? ['Essai', GREY_BG, GREY, 'essai'] : ['Abonnée', GREEN_BG, GREEN, 'abo'];
  }
  function isDemo(c) { return demo.indexOf(c.id) >= 0; }
  /* « Ouvert aujourd'hui », « Pas ouvert depuis 20 jours » (en orange à partir de 14 jours) */
  function seen(x) {
    var n = -U.daysUntil(num(x.lastAt));
    return n <= 0 ? "Ouvert aujourd'hui" : n === 1 ? 'Ouvert hier' : n < 14 ? 'Ouvert il y a ' + n + ' jours' : 'Pas ouvert depuis ' + n + ' jours';
  }
  function useLine(c) {
    var x = uses[c.id]; if (!x) return '';
    var old = -U.daysUntil(num(x.lastAt)) >= 14;
    return '<span' + (old ? ' style="color:' + ORANGE + '"' : '') + '>' + esc(seen(x) + ' · ' + U.plural(num(x.vehicles), 'véhicule', 'véhicules') + ' · ' + U.plural(num(x.trips30), 'voyage', 'voyages') + ' en 30 jours') + '</span>';
  }
  function useCard(c) {
    if (!usesOk) return '';
    var x = uses[c.id], p = planBy(str(c.plan)), h = ui.listHeader('Utilisation') + '<div class="card">';
    if (!x) return h + '<p class="muted">Pas encore de nombres : ils arrivent quand le PDG ou un gestionnaire ouvre le logiciel.</p></div>';
    h += ui.kv('Dernière ouverture', U.when(num(x.lastAt)), -U.daysUntil(num(x.lastAt)) >= 14 ? { color: ORANGE } : null) + ui.kv('Véhicules', String(num(x.vehicles))) + ui.kv('Chauffeurs', String(num(x.drivers))) +
      ui.kv('Voyages des 30 derniers jours', String(num(x.trips30))) + ui.kv('Dernier voyage', num(x.lastTripAt) > 0 ? U.date(num(x.lastTripAt)) : 'Aucun');
    if (p && num(x.vehicles) > p.max) h += ui.note('⚠ ' + num(x.vehicles) + ' véhicules : trop pour la formule ' + p.name + ' (' + p.sub + ').', RED, true);
    return h + '<p class="small muted">Seulement des nombres : vous ne voyez jamais ses voyages, ses clients ni ses comptes.</p></div>';
  }
  /* Compte de démo : gratuit, sans date de fin, et compté dans aucun chiffre */
  function setDemo(c, on) {
    function mark() { regl('demo').set({ ids: demo.filter(function (i) { return i !== c.id; }).concat(on ? [c.id] : []), updatedAt: Date.now() }, { merge: true }).then(function () { stale(); ui.toast(on ? 'Compte de démo' : 'Ce compte est de nouveau un client'); }, G.refused()); }
    if (on) ui.confirm('Compte de démo ?', '« ' + dash(str(c.name)) + ' » reste gratuit, sans date de fin, et ne compte plus dans vos entreprises clientes.', 'Oui, compte de démo', function () {
      if (isFinite(G.untilOf(c))) activate(abos().doc(), { kind: 'gratuit', companyId: c.id, companyName: str(c.name), ownerUid: str(c.ownerUid), byUid: S.uid, byName: S.userName, phone: str(c.phone), buyer: buyer(c), hasPhoto: false, status: 'ok', createdAt: Date.now(), amount: 0, reason: 'Compte de démo' }, mark);
      else mark();
    }, false, 'Fermer');
    else ui.confirm("Ce n'est plus un compte de démo ?", 'Cette entreprise compte de nouveau avec vos clients. Elle reste gratuite : pour changer, ouvrez la ligne « Gratuit » de « Ses paiements » et touchez « Annuler ce cadeau ».', 'Oui', function () { mark(); }, false, 'Fermer');
  }
  function need() { return '<div class="card"><p class="muted">Cette page est réservée à l\'éditeur de Gestion Transport Pro.</p></div>'; }
  var filt = 0;
  G.views.abos = function (ctx) {
    var tab = str(ctx.arg) === '1' ? 1 : 0;
    ctx.head({ title: 'Abonnements', sub: 'Gestion Transport Pro', action: S.editor ? { label: 'Mes numéros', act: 'nums' } : null });
    if (!S.editor) return need();
    load();
    ctx.on('nums', editNums); ctx.on('waveSet', editWave);
    ctx.on('ok', function (b) { var a = aboById(b.getAttribute('data-arg')); if (a) accept(a); });
    ctx.on('no', function (b) { var a = aboById(b.getAttribute('data-arg')); if (a) refuse(a); });
    ctx.on('photo', function (b) { seePhoto(b.getAttribute('data-arg')); });
    ctx.on('filt', function (b) { filt = +b.getAttribute('data-arg'); G.refresh(); });
    var h = ui.tabs(['Entreprises', 'Paiements'], tab, 'abos');
    if (!modes().length) h += ui.notice('money', 'Écrivez vos numéros Wave et Orange Money : vos clients en ont besoin pour payer.', 'Écrire', 'data-act="nums"');
    U.newest(S.aboWait, 'createdAt').forEach(function (a) {
      h += '<div class="card abo-w"><div class="abo-t"><span class="grow"><b data-notr>' + esc(str(a.companyName)) + '</b><small>' + esc(kindTxt(a) + ' · ' + dash(str(a.mode)) + (str(a.ref) === '' ? '' : ' · n° ' + str(a.ref)) + ' · ' + U.dateTime(num(a.createdAt))) + '</small></span><b class="abo-m">' + esc(cfa(num(a.amount))) + '</b></div>' +
        oddNote(a) + (a.hasPhoto === true ? '<button type="button" class="link" data-act="photo" data-arg="' + esc(str(a.id)) + '">Voir le reçu</button>' : '') +
        '<div class="row2"><button type="button" class="btn ghost rouget" data-act="no" data-arg="' + esc(str(a.id)) + '">Pas reçu</button><button type="button" class="btn amber" data-act="ok" data-arg="' + esc(str(a.id)) + '">J\'ai reçu l\'argent</button></div></div>';
    });
    if (!cosAt) return h + '<div class="card"><p class="muted">Chargement…</p></div>';
    var mine = find(cos, S.companyId);
    if (mine && !isDemo(mine)) { h += ui.notice('truck', '« ' + dash(str(mine.name)) + " » : c'est votre compte de démo ?", 'Oui', 'data-act="demo"'); ctx.on('demo', function () { setDemo(mine, true); }); }
    var L = cos.map(function (c) { return { c: c, s: coState(c), u: G.untilOf(c) }; }), m0 = new Date(); m0.setDate(1); m0.setHours(0, 0, 0, 0);
    var A = L.filter(function (x) { return x.s[3] === 'abo'; }), E = L.filter(function (x) { return x.s[3] === 'essai'; }), Z = L.filter(function (x) { return x.s[3] === 'fini'; }), M = L.filter(function (x) { return x.s[3] === 'demo'; }), F = L.filter(function (x) { return x.s[3] !== 'demo' && isFinite(x.u) && x.u >= Date.now() && left(x.u) <= 7; });
    var pays = all.filter(function (a) { return a.kind === 'paie' && a.status === 'ok'; }), got = 0; pays.forEach(function (a) { if (num(a.okAt) >= m0.getTime()) got += num(a.amount); });
    function lines(l) { return l.map(function (x) { return [str(x.c.name), isFinite(x.u) ? "jusqu'au " + U.date(x.u) : 'Gratuit', '', 'aboCo/' + x.c.id]; }); }
    ctx.on('stat', function (b) {
      var k = b.getAttribute('data-arg');
      if (k === 'a') ui.detail('Abonnées', String(A.length), '', lines(A)); if (k === 'e') ui.detail('En essai gratuit', String(E.length), '', lines(E)); if (k === 'f') ui.detail('Finissent cette semaine', String(F.length), '', lines(F));
      if (k === 'm') ui.detail('Reçu ce mois', cfa(got), GREEN, pays.filter(function (a) { return num(a.okAt) >= m0.getTime(); }).map(function (a) { return [str(a.companyName), cfa(num(a.amount)), '', 'aboPay/' + a.id]; }), 'Dont TVA : ' + cfa(split(got).tva));
    });
    h += ui.band([['Abonnées', String(A.length), '', 'a'], ['En essai gratuit', String(E.length), '', 'e'], ['Finissent cette semaine', String(F.length), F.length ? '#FCD34D' : '', 'f'], ['Reçu ce mois · FCFA', U.money(got), '', 'm']]);
    var wv = S.aboCfg.wave || {}; h += '<div class="card">' + ui.kv('Paiement Wave automatique', wv.on === true ? 'Allumé · frais ' + String(waveFee()).replace('.', ',') + ' %' : 'Éteint', { act: 'waveSet', color: wv.on === true ? GREEN : GREY }) + '</div>';
    if (tab === 1) { var P = U.newest(all, 'createdAt'); return h + (P.length ? ui.search('Chercher une entreprise, un numéro de reçu', P.length) + payBox(P, true) : ui.empty('receipt', "Aucun paiement pour l'instant.")); }
    var V = filt === 1 ? A : filt === 2 ? E : filt === 3 ? Z : filt === 4 ? M : L;
    V = V.slice().sort(function (a, b) { return num(b.c.createdAt) - num(a.c.createdAt); });
    h += ui.search('Chercher une entreprise, un numéro, un pays', V.length) + ui.filters([['État', ui.chips(['Toutes ' + L.length, 'Abonnées ' + A.length, 'En essai ' + E.length, 'Finies ' + Z.length].concat(M.length ? ['Démo ' + M.length] : []), filt, 'filt')]]);
    return h + (V.length ? ui.box(V.map(function (x) {
      var c = x.c;
      return '<button type="button" class="item" data-go="aboCo/' + esc(c.id) + '" data-k="' + esc(U.norm(str(c.name) + ' ' + str(c.phone) + ' ' + str(c.country) + ' ' + planName(str(c.plan)))) + '">' + ui.badge('truck', BLUE, ui.tint(BLUE, 0.86), 36) + '<span class="grow"><b data-notr>' + esc(dash(str(c.name))) + '</b><span>' +
        esc(planName(str(c.plan)) + (isFinite(x.u) ? " · jusqu'au " + U.date(x.u) : '')) + '</span><span data-notr>' + esc([str(c.phone), str(c.country)].filter(Boolean).join(' · ')) + '</span>' + useLine(c) + '</span>' + pill(x.s) + IC('chevron', 18, 'chev') + '</button>';
    }), ui.th('Entreprise', 'Formule et contact', { badge: 36, pill: 'État' })) : ui.empty('truck', 'Aucune entreprise ici.'));
  };
  function editNums() {
    var P = Array.isArray(S.aboCfg.pay) ? S.aboCfg.pay : [];
    function v(n) { var m = P.filter(function (x) { return x && x.name === n; })[0]; return m ? str(m.num) : ''; }
    ui.form('Mes numéros pour être payé', '<p class="muted">Chaque PDG les voit dans « Mon abonnement ». Laissez vide ce que vous n\'utilisez pas.</p>' + ui.field('Wave', 'wave', v('Wave'), '', { type: 'tel' }) + ui.field('Orange Money', 'om', v('Orange Money'), '', { type: 'tel' }) +
      ui.field('Virement (banque et numéro de compte)', 'vir', v('Virement'), '') + ui.field('Au nom de', 'nom', str(S.aboCfg.nom) || 'Saloum Univers Services Groupe', ''), 'Enregistrer', function (sh) {
      var pay = [['Wave', 'wave'], ['Orange Money', 'om'], ['Virement', 'vir']].map(function (x) { return { name: x[0], num: sh.val(x[1]) }; }).filter(function (x) { return x.num !== ''; });
      if (!pay.length) { ui.toast('Écrivez au moins un numéro.'); return false; }
      regl('public').set({ pay: pay, nom: sh.val('nom'), updatedAt: Date.now() }, { merge: true }).then(function () { ui.toast('Enregistré'); }, G.refused());
    }, true);
  }

  /* Allumer Wave automatique : seulement si le programme de paiement a ses clés. Les frais (%) s'ajoutent au prix du client. */
  function editWave() {
    var w = S.aboCfg.wave || {}, sh = ui.form('Paiement Wave automatique', '<p class="muted">Le client paie dans Wave, l\'abonnement s\'active et la facture se fait toute seule.</p>' + ui.select('État', 'on', [['', 'Éteint'], ['1', 'Allumé']], w.on === true ? '1' : '') +
      ui.field('Frais ajoutés au prix du client (%)', 'fee', w.fee == null ? '1' : String(w.fee).replace('.', ','), 'Ex. 1', { mode: 'decimal' }) + '<p class="small muted">Mettez le taux que Wave vous prend. Écrivez 0 si vous payez les frais vous-même.</p>' +
      '<button type="button" class="link" data-x="test">Essayer avec 100 F, sans abonnement</button>', 'Enregistrer', function (sh) {
      var fee = parseFloat(sh.val('fee').replace(',', '.')), on = sh.val('on') === '1';
      if (!(fee >= 0 && fee <= 10)) { ui.toast('Écrivez un taux de 0 à 10.'); return false; }
      function save() { regl('public').set({ wave: { on: on, fee: fee }, updatedAt: Date.now() }, { merge: true }).then(function () { ui.toast('Enregistré'); }, G.refused()); }
      if (!on) { save(); return; }
      fetch(PAY_URL + '/pret').then(function (r) { return r.json(); }).then(function (j) { if (j.pret !== true) throw 0; save(); sh.close(); }).catch(function () { ui.alert('Pas encore prêt', "La clé de Wave n'est pas encore en place dans le programme de paiement."); });
      return false;
    }, true);
    if (sh) sh.body.querySelector('[data-x=test]').onclick = function () { sh.after = function () { payWave(null, 0, true); }; sh.close(); };
  }

  /* Activer : tout est relu et écrit d'un seul geste (le paiement, l'entreprise, le numéro de la facture) */
  function activate(ref, make, done) {
    G.tx(function (tx) {
      return tx.get(ref).then(function (da) {
        var a = da.exists ? da.data() : make;
        if (da.exists && a.status !== 'attente') throw { message: 'Ce paiement est déjà traité.' };
        return Promise.all([tx.get(coRef(a.companyId)), tx.get(regl('compteur'))]).then(function (r) {
          if (!r[0].exists) throw { message: 'Entreprise introuvable.' };
          var co = r[0].data(), now = Date.now(), y = new Date(now).getFullYear(), n = num(r[1].exists ? r[1].get('n' + y) : 0) + 1, up = { updatedAt: now }, w = { status: 'ok', okAt: now, okBy: S.userName, updatedAt: now };
          w.prev = { plan: str(co.plan), paidUntil: num(co.paidUntil), trialEnds: num(co.trialEnds) };
          if (a.kind === 'gratuit') { up.plan = 'offert'; up.paidUntil = 0; }
          else {
            w.from = startOf(co);
            if (a.kind === 'cadeau') {
              w.until = w.from + num(a.days) * DAY;
              if (str(co.plan) === '' || str(co.plan) === 'essai') { up.plan = 'essai'; up.trialEnds = w.until; } else { up.plan = str(co.plan); up.paidUntil = w.until; }
            } else {
              w.until = addMonths(w.from, num(a.months)); w.no = 'ABO-' + y + '-' + ('000' + n).slice(-4); up.plan = str(a.plan); up.paidUntil = w.until;
              var k = { updatedAt: now }; k['n' + y] = n; tx.set(regl('compteur'), k, { merge: true });
            }
          }
          tx.update(coRef(a.companyId), up);
          if (da.exists) tx.update(ref, w); else { Object.keys(w).forEach(function (x) { a[x] = w[x]; }); a.updatedAt = now; tx.set(ref, a); }
          Object.keys(w).forEach(function (x) { a[x] = w[x]; }); a.id = ref.id; return a;
        });
      });
    }).then(function (a) { cache[a.id] = a; stale(); if (done) done(a); }, function (e) { ui.alert('Pas enregistré', e && e.message || 'Il faut Internet pour activer un abonnement.'); });
  }
  function accept(a) {
    ui.confirm("J'ai reçu l'argent", str(a.companyName) + ' : ' + cfa(num(a.amount)) + ' (' + dash(str(a.mode)) + '). ' + (odd(a) ? '⚠ ' + odd(a) + ' ' : '') + I.t("L'abonnement s'active tout de suite et la facture est faite. Vérifiez d'abord que l'argent est sur votre compte."), "Oui, j'ai reçu", function () {
      activate(abos().doc(str(a.id)), null, function (x) { ui.toast("Abonnement activé jusqu'au " + U.date(num(x.until))); G.go('aboPay/' + x.id, cur() === 'aboPay'); });
    }, false, 'Fermer');
  }
  function cur() { return location.hash.replace(/^#\/?/, '').split('/')[0]; }
  function refuse(a) {
    ui.form('Paiement pas reçu', '<p class="muted">Le PDG verra ce message sur sa page « Mon abonnement ».</p>' + ui.field('Pourquoi', 'why', '', "Ex. le numéro du reçu n'existe pas sur mon compte Wave", { cap: 'sentences' }), 'Envoyer', function (sh) {
      var w = sh.val('why'); if (w.length < 3) { ui.toast('Écrivez pourquoi.'); return false; }
      abos().doc(str(a.id)).update({ status: 'refus', reason: w, okAt: Date.now(), okBy: S.userName, updatedAt: Date.now() }).then(stale, G.refused('Refusé'));
    }, true);
  }
  /* Annuler un paiement confirmé par erreur : seulement le dernier de l'entreprise ; elle revient comme avant */
  function cancelPay(a) {
    ui.form(a.kind === 'paie' ? 'Annuler ce paiement' : 'Annuler ce cadeau', '<p class="muted">L\'abonnement de l\'entreprise redevient comme avant. Rien n\'est effacé : la ligne reste, barrée.</p>' + ui.field('Motif (obligatoire)', 'why', '', '', { cap: 'sentences' }), 'Annuler', function (sh) {
      var w = sh.val('why'); if (w.length < 3) { ui.toast('Écrivez le motif.'); return false; }
      var ref = abos().doc(str(a.id));
      G.tx(function (tx) {
        return Promise.all([tx.get(ref), tx.get(coRef(str(a.companyId)))]).then(function (r) {
          var x = r[0].data(), co = r[1].data(), p = x.prev || {}, trial = x.kind === 'cadeau' && str(co.plan) === 'essai';
          if (x.status !== 'ok') throw { message: 'Déjà annulé.' };
          if (x.kind === 'gratuit' ? str(co.plan) !== 'offert' : num(trial ? co.trialEnds : co.paidUntil) !== num(x.until)) throw { message: "Un paiement plus récent existe pour cette entreprise : annulez d'abord le dernier." };
          tx.update(coRef(str(a.companyId)), { plan: str(p.plan) || 'essai', paidUntil: num(p.paidUntil), trialEnds: num(p.trialEnds), updatedAt: Date.now() });
          tx.update(ref, { status: 'annule', reason: w, cancelledAt: Date.now(), cancelledBy: S.userName, updatedAt: Date.now() });
        });
      }).then(function () { delete cache[a.id]; stale(); ui.toast('Annulé'); }, function (e) { ui.alert('Pas annulé', e && e.message || ''); });
    }, true);
  }

  /* Une entreprise : son état, noter un paiement reçu autrement, offrir des jours, la rendre gratuite */
  G.views.aboCo = function (ctx) {
    var c = find(cos, ctx.arg);
    ctx.head({ title: c ? dash(str(c.name)) : 'Entreprise', sub: 'Abonnement', back: true });
    if (!S.editor) return need();
    load();
    if (!c) return '<div class="card"><p class="muted">Chargement…</p></div>';
    var u = G.untilOf(c), s = coState(c), L = all.filter(function (a) { return a.companyId === c.id; }), tel = str(c.phone).split('/')[0].trim();
    function base(kind) { return { kind: kind, companyId: c.id, companyName: str(c.name), ownerUid: str(c.ownerUid), byUid: S.uid, byName: S.userName, phone: str(c.phone), buyer: buyer(c), hasPhoto: false, status: 'ok', createdAt: Date.now() }; }
    ctx.on('wa', function () { G.waText(tel, I.t('Bonjour') + ',\n\n'); });
    ctx.on('note', function () {
      ui.form('Paiement reçu', '<p class="muted">Pour un client qui vous a payé directement (espèces, chèque…).</p>' + ui.select('Formule', 'plan', PLANS.map(function (p) { return [p.id, p.name + ' · ' + p.sub]; }).concat([['mesure', 'Sur mesure · plus de 40 véhicules']]), 'depart') +
        ui.select('Durée', 'months', [['1', '1 mois'], ['3', '3 mois'], ['6', '6 mois'], ['12', '1 an']], '1') + ui.moneyField('Montant reçu, TVA incluse (FCFA)', 'amount', 0, 'Ex. 15 000') +
        ui.select('Payé avec', 'mode', [['', 'Choisir…'], ['Espèces', 'Espèces'], ['Wave', 'Wave'], ['Orange Money', 'Orange Money'], ['Virement', 'Virement'], ['Chèque', 'Chèque']], '') + ui.field('Numéro du reçu (facultatif)', 'ref', '', '', { cap: 'characters' }), 'Activer', function (sh) {
        var m = U.parseMoney(sh.val('amount'));
        if (!(m > 0)) { ui.toast('Écrivez le montant reçu.'); return false; }
        if (sh.val('mode') === '') { ui.toast('Dites avec quoi il a payé.'); return false; }
        var a = base('paie'); a.plan = sh.val('plan'); a.months = +sh.val('months'); a.amount = m; a.mode = sh.val('mode'); a.ref = sh.val('ref'); a.vehicles = 0;
        return function () { activate(abos().doc(), a, function (x) { ui.toast("Abonnement activé jusqu'au " + U.date(num(x.until))); }); };
      }, true);
    });
    ctx.on('gift', function () {
      ui.form('Offrir des jours', '<p class="muted">Les jours s\'ajoutent à la date de fin.</p>' + ui.field('Combien de jours', 'days', '', 'Ex. 15', { mode: 'numeric' }) + ui.field('Pourquoi (facultatif)', 'why', '', '', { cap: 'sentences' }), 'Offrir', function (sh) {
        var n = parseInt(sh.val('days'), 10); if (!(n > 0 && n <= 365)) { ui.toast('Écrivez un nombre de jours, de 1 à 365.'); return false; }
        var a = base('cadeau'); a.days = n; a.amount = 0; a.reason = sh.val('why');
        return function () { activate(abos().doc(), a, function (x) { ui.toast("Jusqu'au " + U.date(num(x.until))); }); };
      }, true);
    });
    ctx.on('free', function () {
      ui.confirm('Rendre gratuit ?', 'Cette entreprise utilisera Gestion Transport Pro sans payer et sans date de fin. Vous pourrez annuler.', 'Rendre gratuit', function () { var a = base('gratuit'); a.amount = 0; activate(abos().doc(), a, function () { ui.toast('Entreprise gratuite'); }); }, false, 'Fermer');
    });
    var h = '<div class="card"><div class="abo-t">' + pill(s) + '<b>' + esc(planName(str(c.plan))) + '</b></div>' + ui.kv('Fin', isFinite(u) ? U.date(u) : 'Sans fin') + '<div class="kv"><span>Téléphone</span><b data-notr>' + esc(dash(str(c.phone))) + '</b></div><div class="kv"><span>E-mail</span><b data-notr>' + esc(dash(str(c.email))) + '</b></div>' +
      ui.kv('Pays', dash(str(c.country))) + ui.kv('Inscrite le', U.date(num(c.createdAt))) + '</div>' +
      '<div class="row2"><button type="button" class="btn amber" data-act="note">Paiement reçu</button><button type="button" class="btn ghost" data-act="gift">Offrir des jours</button></div>' +
      (tel === '' ? '' : '<button type="button" class="btn ghost vertt full sous" data-act="wa">Écrire sur WhatsApp</button>') + (isFinite(u) ? ui.link('Rendre gratuit, sans date de fin', 'free') : '') +
      ui.link(isDemo(c) ? "Ce n'est plus un compte de démo" : 'Marquer comme compte de démo', 'demo');
    ctx.on('demo', function () { setDemo(c, !isDemo(c)); });
    h += useCard(c);
    return h + (L.length ? ui.listHeader('Ses paiements') + payBox(U.newest(L, 'createdAt')) : '');
  };

  /* ---------- La facture d'un abonnement (toujours en français : c'est la facture de Saloum Univers Services Groupe) ---------- */
  D.aboInvoice = function (a) {
    var mark = Pdf.MARK; Pdf.MARK = null; Pdf.BRAND = '';
    function pic(src) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; }); }
    return pic('img/icon-512.png').then(function (logo) {
      var W = Pdf.W, M = Pdf.M, R = W - M, t = split(num(a.amount)), b = U.mapOf(a.buyer) || {}, p, off = a.status === 'annule';
      p = new Pdf('Gestion Transport Pro · Facture ' + str(a.no), 'fr');
      p.band();
      if (logo) p.image(logo, M, M, 58, 58);
      var x0 = M + 70, y = M;
      y += p.textAt(ME.name, x0, y, 270, 13, true, Pdf.NAVY, 'l') + 3;
      p.textAt(ME.address + '\nTél. ' + (S.cfg.phone || '+221779483690') + '\n' + (S.cfg.email || 'sunsgroupesarl@gmail.com') + '\nNINEA : ' + ME.ninea + '\nRCCM : ' + ME.rccm, x0, y, 270, 9, false, Pdf.GREY, 'l');
      p.textAt('FACTURE', 360, M - 4, R - 360, 25, true, Pdf.BLUE, 'r'); p.textAt('N° ' + str(a.no), 360, M + 28, R - 360, 11.5, true, Pdf.INK, 'r');
      p.pillAt(U.date(num(a.okAt)), R, M + 47, 9.5, '#EFF6FF', Pdf.INK, Pdf.BLUE); p.pillAt(off ? 'ANNULÉE' : 'PAYÉE', R, M + 72, 9, off ? Pdf.RED : Pdf.GREEN, Pdf.WHITE);
      p.y = M + 112;
      var ci = [str(b.address), str(b.phone) ? 'Tél. ' + str(b.phone) : '', str(b.ninea) ? 'NINEA : ' + str(b.ninea) : '', str(b.rccm) ? 'RCCM : ' + str(b.rccm) : '', str(b.country)].filter(Boolean).join('\n'), nm = str(b.name) || str(a.companyName);
      var bh = 30 + p.measure(nm, 440, 12, true) + (ci ? p.measure(ci, 440, 9.5, false) + 4 : 0) + 12;
      p.roundRect(M, p.y, R, p.y + bh, 7, '#F8FAFC'); p.roundStroke(M, p.y, R, p.y + bh, 7, Pdf.LINE, 1); p.rect(M, p.y + 9, M + 3.5, p.y + 30, Pdf.BLUE);
      p.textAt('FACTURÉ À', M + 14, p.y + 9, 200, 8.5, true, Pdf.GREY, 'l'); var yy = p.y + 24; yy += p.textAt(nm, M + 14, yy, 440, 12, true, Pdf.INK, 'l') + 4; if (ci) p.textAt(ci, M + 14, yy, 440, 9.5, false, Pdf.GREY, 'l');
      p.y += bh + 20;
      p.roundRect(M, p.y, R, p.y + 24, 5, Pdf.NAVY); p.textAt('DÉSIGNATION', M + 12, p.y + 7, 200, 9, true, Pdf.WHITE, 'l'); p.textAt('DURÉE', 330, p.y + 7, 90, 9, true, Pdf.WHITE, 'r'); p.textAt('MONTANT HT (FCFA)', 420, p.y + 7, R - 12 - 420, 9, true, Pdf.WHITE, 'r');
      p.y += 32; p.rect(M, p.y, R, p.y + 48, '#F3F5F9');
      p.textAt('Abonnement Gestion Transport Pro, formule ' + planName(str(a.plan)), M + 12, p.y + 9, 280, 10.5, false, Pdf.INK, 'l'); p.textAt('Du ' + U.date(num(a.from)) + ' au ' + U.date(num(a.until)), M + 12, p.y + 27, 280, 9, false, Pdf.GREY, 'l');
      var fee = num(a.fee), h1 = fee > 0 ? split(num(a.amount) - fee).ht : t.ht;
      p.textAt(monthsTxt(num(a.months)), 330, p.y + 9, 90, 10, false, Pdf.GREY, 'r'); p.textAt(U.money(h1), 420, p.y + 9, R - 12 - 420, 10.5, true, Pdf.INK, 'r');
      if (fee > 0) { p.y += 52; p.rect(M, p.y, R, p.y + 30, '#F3F5F9'); p.textAt('Frais de paiement ' + str(a.mode), M + 12, p.y + 9, 280, 10.5, false, Pdf.INK, 'l'); p.textAt(U.money(t.ht - h1), 420, p.y + 9, R - 12 - 420, 10.5, true, Pdf.INK, 'r'); p.y -= 18; }
      p.y += 64;
      var bx = 318, mx = R - 12, top = p.y;
      [['Total hors taxes', t.ht], ['TVA ' + TVA + ' %', t.tva]].forEach(function (x) { p.textAt(x[0], bx + 12, p.y, 130, 10, false, Pdf.GREY, 'l'); p.textAt(U.money(x[1]), bx + 130, p.y, mx - bx - 130, 10.5, true, Pdf.INK, 'r'); p.y += 18; });
      p.roundRect(bx, p.y, R, p.y + 34, 7, '#F3F5F9'); p.roundStroke(bx, p.y, R, p.y + 34, 7, Pdf.LINE, 1);
      p.textAt('Total TTC', bx + 12, p.y + 10, 100, 12, true, Pdf.INK, 'l'); p.textAt(cfa(num(a.amount)), bx + 80, p.y + 9, mx - bx - 80, 13, true, Pdf.INK, 'r'); p.y += 42;
      p.textAt('Payé (' + dash(str(a.mode)) + ')' + (str(a.ref) === '' ? '' : ' · n° ' + str(a.ref)), bx + 12, p.y, 150, 9.5, false, Pdf.GREY, 'l'); p.textAt(U.money(num(a.amount)), bx + 150, p.y, mx - bx - 150, 10, true, Pdf.GREEN, 'r');
      p.textAt('Merci de votre confiance !', M, top + 2, bx - M - 16, 13, true, Pdf.INK, 'l');
      var w = MOTS.of(num(a.amount), 'fr'); p.textAt('Arrêtée la présente facture à la somme de : ' + w.charAt(0).toUpperCase() + w.substring(1) + ' francs CFA, toutes taxes comprises.', M, top + 24, bx - M - 16, 9, false, Pdf.GREY, 'l');
      var r = { blob: p.save(), name: 'Facture-' + str(a.no) + '.pdf', lang: 'fr' }; Pdf.MARK = mark; return r;
    }).catch(function (e) { Pdf.MARK = mark; throw e; });
  };

  /* ---------- Utilisation (v65) : des nombres seulement, pour l'éditeur ----------
     Une fois toutes les 12 heures au plus et par appareil, quand les listes sont vraiment arrivées du serveur. Refusé (règle pas publiée) : réessayé une heure après. */
  function usageSend() {
    if (!S.uid || !S.companyId || !(G.is.owner() || S.role === 'gestionnaire' || S.role === 'lecteur') || !S.fleetKnown || !S.tripsKnown) return;
    var k = 'usage_' + S.companyId, now = Date.now(), n = 0, last = 0, H12 = DAY / 2;
    if (now - G.prefs.num(k, 0) < H12) return;
    S.trips.forEach(function (t) { var d = num(t.departAt) || num(t.createdAt); if (d > now) return; if (d > last) last = d; if (d >= now - 30 * DAY) n++; });
    G.prefs.set(k, now);
    G.db.collection('usages').doc(S.companyId).set({ lastAt: now, vehicles: S.trucks.length, drivers: S.drivers.length, trips30: n, lastTripAt: last, updatedAt: now })
      .catch(function () { G.prefs.set(k, now - H12 + DAY / 24); });
  }
  G.usageSend = usageSend;
  G.on('session', function () { setTimeout(usageSend, 20000); });
  setInterval(usageSend, 10 * 60000);
})();
