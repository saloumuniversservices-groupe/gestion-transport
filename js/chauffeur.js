/* Gestion Transport Pro — l'espace du chauffeur dans le logiciel (v62 ; le propriétaire, 28/12/2026 : « version iPhone, pour les chauffeurs »).
   Repris de renderDriverHome(), checklistDialog(), deliveryDialog(), requestBonDialog(), fuelEntryDialog() de MainActivity.java et de TrackingService.java :
   mêmes mots, mêmes cases dans les fiches, mêmes écritures ; ce que le chauffeur fait ici ou dans l'application Android arrive pareil chez le PDG.
   La seule différence est le suivi : une page web ne reçoit plus la position dès que l'écran s'éteint ou qu'une autre application passe devant (Apple l'interdit).
   L'écran est donc gardé allumé, le chauffeur est prévenu, et un suivi coupé se voit chez lui comme chez le PDG. Sur Android, l'application reste le bon choix. */
(function () {
  'use strict';
  var G = window.GTP, S = G.S, U = window.GTP_U, IC = window.GTP_IC, I = window.GTP_I18N, C = G.calc, ui = G.ui;
  var esc = U.esc, str = U.str, num = U.num, dbl = U.dbl, dash = U.dash, find = U.find, prefs = G.prefs, cur = G.cur;
  var BLUE = '#1E3A8A', GREEN = '#047857', RED = '#B91C1C', ORANGE = '#92400E', GREY = '#6B7280', INK = '#111827', FUELB = '#2563EB';
  var IPHONE = G.install.ios, ANDROID = G.install.android, BON_MS = 2 * 3600000;

  function open(t) { return str(t.status) === 'en_cours'; }
  /* Voyage en cours du chauffeur connecté, le plus récent (myTrip) */
  function myTrip() { var best = null; S.trips.forEach(function (t) { if (open(t) && str(t.driverId) === S.myDriverId && (!best || num(t.departAt) > num(best.departAt))) best = t; }); return best; }
  function myTruck() { return S.trucks.filter(function (t) { return S.myDriverId !== '' && str(t.driverId) === S.myDriverId; })[0] || null; }
  function spentOf(tid) { var s = 0; S.expenses.forEach(function (e) { if (str(e.tripId) === tid && e.fromAdvance === true) s += num(e.amount); }); return s; }
  function first() { return S.userName.trim() === '' ? '' : S.userName.trim().split(/\s+/)[0]; }
  function spaced(c) { c = str(c); return c.length === 6 ? c.substring(0, 3) + ' ' + c.substring(3) : c; }
  function dist(m) { return m < 1000 ? Math.round(m) + ' m' : C.f1(m / 1000) + ' km'; }

  /* ==================== Le suivi (TrackingService) ====================
     Une position par minute au plus, sauf si le camion a bougé de 300 m ; camion arrêté : un signal toutes les 10 minutes. */
  var GAP = 60000, FAR = 300, IDLE = 10 * 60000;
  var T = { tid: '', watch: null, sent: null, sentAt: 0, last: null, err: '', live: false, lock: null, awake: null, seen: false };
  G.suivi = T;
  function trackKey() { return 'suivi_' + S.companyId; }
  function tripRef(tid) { return G.col('trips').doc(tid); }
  function put(tid, up) { up.updatedAt = Date.now(); tripRef(tid).update(up).catch(function () { }); }
  function canGps() { return !!navigator.geolocation; }

  function start(tid) {
    if (T.tid === tid && T.watch != null) return;
    if (T.tid && T.tid !== tid) stop();
    if (!canGps()) { T.tid = tid; T.err = 'non'; G.refresh(); return; }
    T.tid = tid; T.seen = false; T.sent = null; T.sentAt = 0; prefs.set(trackKey(), tid);
    watch(); keepAwake(); G.refresh();
  }
  function watch(encore) {
    if (T.watch != null) { try { navigator.geolocation.clearWatch(T.watch); } catch (e) { } }
    if (!encore) T.err = '';
    T.watch = navigator.geolocation.watchPosition(onPos, onErr, { enableHighAccuracy: true, maximumAge: 10000, timeout: 60000 });
  }
  function onErr(e) {
    if (!T.tid || !e) return;
    var was = T.err; T.err = e.code === 1 ? 'refus' : e.code === 2 ? 'eteint' : T.err;   /* 3 = la position met du temps : on attend */
    if (T.err !== was) { if (T.err !== '' && T.live) { T.live = false; put(T.tid, { tracking: false }); } G.refresh(); }
    /* iPhone : 2 = le téléphone ne trouve pas sa position pour l'instant (tunnel, parking…), le GPS n'est pas éteint : on redemande toutes les 20 secondes (v64) */
    if (IPHONE && e.code === 2) { clearTimeout(T.re); T.re = setTimeout(function () { if (T.tid && T.err === 'eteint' && !document.hidden) watch(true); }, 20000); }
  }
  function onPos(p) {
    var c = p.coords, now = Date.now(); T.last = { lat: c.latitude, lng: c.longitude, acc: c.accuracy || 0, at: now };
    if (!T.tid) return;
    var fresh = T.err !== ''; T.err = '';
    if (!T.live) { T.live = true; put(T.tid, { tracking: true }); fresh = true; }
    var d = T.sent ? C.haversine(T.sent.lat, T.sent.lng, c.latitude, c.longitude) * 1000 : 0, w = now - T.sentAt;
    if ((T.sent && ((w < GAP && d < FAR) || (d < 50 && w < IDLE))) || c.accuracy > 500) { if (fresh) G.refresh(); return; }
    T.sent = { lat: c.latitude, lng: c.longitude }; T.sentAt = now;
    var v = c.speed > 0 ? c.speed * 3.6 : 0;
    tripRef(T.tid).collection('track').add({ lat: c.latitude, lng: c.longitude, acc: c.accuracy || 0, speed: v, at: now }).catch(function () { });
    put(T.tid, { lastLat: c.latitude, lastLng: c.longitude, lastSpeed: v, lastAt: now, tracking: true });
    prefs.set(trackKey() + '_at', now);
    if (fresh) G.refresh();
  }
  /* fini : la mission est finie ou le chauffeur se déconnecte ; sinon le suivi pourra reprendre sur ce téléphone */
  function stop(fini) {
    if (T.watch != null) { try { navigator.geolocation.clearWatch(T.watch); } catch (e) { } }
    if (T.tid && T.live && S.companyId) put(T.tid, { tracking: false });
    if (fini) { prefs.del(trackKey()); prefs.del(trackKey() + '_at'); prefs.del(trackKey() + '_trou'); }
    T.tid = ''; T.watch = null; T.live = false; T.sent = null; T.sentAt = 0; T.err = '';
    if (T.lock) { try { T.lock.release(); } catch (e2) { } T.lock = null; } T.awake = null;
  }
  /* L'écran reste allumé pendant la mission. Quand le téléphone ne le permet pas, le chauffeur règle lui-même le verrouillage automatique. */
  function keepAwake() {
    if (!T.tid) return;
    if (!navigator.wakeLock) { T.awake = false; return; }
    navigator.wakeLock.request('screen').then(function (l) {
      var was = T.awake; T.lock = l; T.awake = true; if (was === false) G.refresh();
      l.addEventListener('release', function () { if (T.lock === l) { T.lock = null; if (!document.hidden) setTimeout(keepAwake, 500); } });
    }, function () { if (document.hidden) return; var was = T.awake; T.awake = false; if (was !== false) G.refresh(); });
  }
  /* L'écran s'éteint ou une autre application passe devant : on le dit tout de suite au PDG ; au retour, on reprend, et on dit combien de temps le suivi a manqué. */
  var hiddenAt = 0;
  function away() { if (!T.tid || hiddenAt) return; hiddenAt = Date.now(); if (T.live) { T.live = false; put(T.tid, { tracking: false }); } }
  function back() {
    if (!T.tid || document.hidden) return;
    var from = hiddenAt; hiddenAt = 0;
    if (from && Date.now() - from > 2 * 60000) { hole(from); G.refresh(); }
    if (from) T.sentAt = 0; watch(); if (!T.lock) keepAwake();
  }
  function hole(from) { prefs.set(trackKey() + '_trou', from + ':' + Date.now()); }
  document.addEventListener('visibilitychange', function () { if (document.hidden) away(); else back(); });
  window.addEventListener('pagehide', away);
  window.addEventListener('pageshow', back);
  G.on('logout', function () { stop(true); if (bonStop) { bonStop(); bonStop = null; } });
  G.on('login', function () { stop(); });
  /* Après chaque changement : la mission finie (ici, dans l'application ou par le PDG) arrête le suivi ; une mission déjà partie sur ce téléphone le reprend. */
  function check() {
    if (!G.is.driver() || !S.ready) return;
    if (T.tid) {
      var t = find(S.trips, T.tid); if (t) T.seen = true;
      if (t ? !open(t) || num(t.driverReturnedAt) > 0 || str(t.driverId) !== S.myDriverId : T.seen) stop(true);
      return;
    }
    var m = myTrip();
    if (!m || num(m.driverStartedAt) === 0 || num(m.driverReturnedAt) > 0 || prefs.get(trackKey(), '') !== str(m.id)) return;
    /* le logiciel avait été fermé pendant la mission */
    var at = prefs.num(trackKey() + '_at', 0); if (at && Date.now() - at > 15 * 60000) hole(at);
    start(str(m.id));
  }
  G.on('refresh', check);

  /* La position du moment, pour proposer la station la plus proche et contrôler le lieu du plein (freshLocation : moins de 10 minutes, 300 m près) */
  function here(cb) {
    if (T.last && Date.now() - T.last.at < 120000) { cb(T.last); return; }
    if (!canGps()) { cb(null); return; }
    navigator.geolocation.getCurrentPosition(function (p) { T.last = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy || 0, at: Date.now() }; cb(T.last); }, function () { cb(null); }, { enableHighAccuracy: true, maximumAge: 300000, timeout: 12000 });
  }
  function freshPos() { return T.last && Date.now() - T.last.at < 10 * 60000 && T.last.acc <= 300 ? T.last : null; }
  function metres(p, s) { return C.haversine(p.lat, p.lng, dbl(s.lat), dbl(s.lng)) * 1000; }

  function gpsBox(title, text, label, act, soft) {
    return '<div class="gps-non' + (soft ? ' doux' : '') + '"><b>' + esc(title) + '</b>' + text.split('\n').map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + (label ? '<button type="button" class="btn amber full" data-act="' + act + '">' + esc(label) + '</button>' : '') + '</div>';
  }
  /* L'état vrai du suivi (addGpsState) */
  function gpsState(t) {
    var tid = str(t.id), at = num(t.lastAt), got = at > 0 && at >= num(t.driverStartedAt), h = '';
    if (T.tid !== tid) {
      /* suivi par un autre téléphone (l'application Android, par exemple) : on ne double pas les positions */
      if (t.tracking === true && Date.now() - at < 12 * 60000) return '<p class="gps-oui">' + IC('route', 18) + '<span>' + esc('Suivi GPS actif sur un autre téléphone · dernière position ' + U.ago(at)) + '</span></p>';
      return gpsBox('Le suivi n\'est pas lancé sur ce téléphone', "Votre trajet n'est pas suivi.", 'Reprendre le suivi', 'gpsStart');
    }
    if (T.err === 'non') return gpsBox('Ce téléphone ne donne pas sa position', "Votre trajet n'est pas suivi.");
    if (T.err === 'refus') return gpsBox("Votre position n'est pas autorisée", "Votre trajet n'est pas suivi.", 'Autoriser la position', 'gpsHelp');
    if (T.err === 'eteint' && IPHONE) return gpsBox("Position introuvable pour l'instant", "Votre trajet n'est pas suivi.\nLe logiciel réessaie tout seul.", 'Allumer le GPS', 'gpsHelp');
    if (T.err === 'eteint') return gpsBox('Le GPS du téléphone est éteint', "Votre trajet n'est pas suivi.", 'Allumer le GPS', 'gpsHelp');
    h += '<p class="gps-oui' + (got && T.live ? '' : ' attend') + '">' + IC('route', 18) + '<span>' + esc(got ? 'Suivi GPS actif · dernière position ' + U.ago(at) : 'Suivi GPS actif · recherche de la première position…') + '</span></p>';
    var tr = prefs.get(trackKey() + '_trou', '').split(':');
    if (tr.length === 2 && Date.now() - tr[1] < 12 * 3600000) h += gpsBox('Le suivi s\'est arrêté de ' + U.time(+tr[0]) + ' à ' + U.time(+tr[1]), "L'écran était éteint, ou une autre application était ouverte.", "J'ai compris", 'gpsOk', true);
    h += gpsBox('Gardez ce téléphone allumé', "Laissez le logiciel ouvert à l'écran, sur un support et branché. Le suivi s'arrête si l'écran s'éteint ou si vous ouvrez une autre application." +
      (T.awake === false ? (IPHONE ? "\nL'écran peut s'éteindre tout seul : Réglages › Luminosité et affichage › Verrouillage automatique › Jamais." : "\nL'écran peut s'éteindre tout seul : allongez la mise en veille dans les réglages du téléphone.") : ''), '', '', true);
    return h;
  }
  function gpsHelp() {
    var l = IPHONE ? ['Ouvrez « Réglages », puis « Confidentialité et sécurité ».', 'Touchez « Service de localisation » et allumez-le.', "Dans la liste, touchez « Sites web Safari » (ou « Transport Pro »), puis « Lorsque l'app est active ».", 'Revenez ici et touchez « Réessayer ».']
      : ['Allumez la localisation du téléphone.', "Touchez le cadenas à côté de l'adresse du logiciel, puis « Position » et « Autoriser ».", 'Revenez ici et touchez « Réessayer ».'];
    var sh = ui.sheet('Autoriser la position', '<ol class="pas">' + l.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol><button type="button" class="btn full" data-ok>Réessayer</button>');
    sh.body.querySelector('[data-ok]').onclick = function () { sh.after = function () { if (T.tid) { watch(); T.err = ''; G.refresh(); } }; sh.close(); };
  }

  /* ==================== L'accueil du chauffeur ==================== */
  var WEEK = ["Prends soin de toi et de la route.", "Que cette semaine t'apporte de bons trajets.", 'Nouvelle semaine, nouveaux trajets. Bon courage !', 'Roule prudemment, on compte sur toi.'];
  var ROAD = ['Prudence, et à très bientôt.', "Prends ton temps, la sécurité d'abord.", 'Bonne route, et reviens-nous en forme.'];

  function head() {
    var t = document.getElementById('top'); if (!t) return;
    t.innerHTML = '<div class="t-row"><div class="t-co" data-notr>' + esc(S.companyName || '') + '</div><button type="button" class="t-ico t-acc" data-act="account" aria-label="Mon compte">' + IC('person', 24) + '</button></div>';
  }
  /* les voyages ne sont pas encore arrivés : ne pas dire « Aucune mission » trop tôt */
  function wait() { return !S.tripsKnown && S.online; }
  function hero(t) {
    var mon = U.isMonday(), f = first(), n = S.online ? Object.keys(S.pendingIds).length : S.pending, d = new Date().toLocaleDateString(I.locale(), { weekday: 'long', day: 'numeric', month: 'long' });
    var h = '<div class="hero"><h2>' + esc(mon ? (f ? 'Bonne semaine, ' + f + ' !' : 'Bonne semaine !') : f ? 'Bonjour ' + f : 'Bonjour') + '</h2><div class="dt" data-notr>' + esc(d.charAt(0).toUpperCase() + d.slice(1)) + '</div>';
    if (mon) h += '<div class="wk">' + esc(WEEK[U.weekOfYear() % WEEK.length]) + '</div>';
    h += '<div class="envoi' + (n > 0 || !S.online ? ' attend' : '') + '">' + IC(n > 0 || !S.online ? 'cloud_off' : 'check', 16) + '<span>' + esc(n > 0 ? n + ' saisie(s) en attente de réseau' : S.online ? 'Tout est envoyé' : 'Pas de réseau : continuez, tout partira après') + '</span></div>';
    if (G.is.locked()) return h + '</div><div class="card orange"><b style="color:' + ORANGE + '">' + esc(G.is.trial() ? "L'essai de votre entreprise est terminé" : "L'abonnement de votre entreprise est terminé") + '</b><p class="note">' + esc('Les nouvelles saisies reprendront dès que votre PDG aura renouvelé. Rien n\'est perdu.') + '</p></div>';
    h += '<div class="lb">Ma mission</div><div class="big' + (t ? '' : ' non') + '"' + (t ? ' data-notr' : '') + '>' + esc(t ? C.route(t) : wait() ? 'Chargement…' : 'Aucune mission en cours') + '</div>';
    if (t) {
      h += '<div class="dt">' + esc(dash(str(t.truckPlate)) + (str(t.cargo) === '' ? '' : ' · ' + str(t.cargo))) + '</div>';
      var adv = num(t.advance), rest = adv - spentOf(str(t.id));
      if (adv > 0) h += '<div class="reste' + (rest >= 0 ? '' : ' moins') + '">' + esc('Reste des frais de voyage · ' + G.cash(rest)) + '</div>';
    } else if (!wait()) h += '<div class="dt">Vous pouvez quand même saisir vos dépenses.</div>';
    return h + '<div class="acts"><button type="button" class="btn amber" data-act="cFuel">' + IC('fuel', 22) + 'Carburant</button><button type="button" class="btn white" data-act="cExp">' + IC('receipt', 22) + 'Dépense</button></div></div>';
  }

  G.views.driver = function (ctx) {
    var t = myTrip(), h; head(); h = hero(t);
    ctx.on('cFuel', function () { driverCategory(C.FUEL, t); });
    ctx.on('cExp', function () { G.pickCategory(function (c) { driverCategory(c, t); }); });
    ctx.on('gpsStart', function () { start(str(t.id)); });
    ctx.on('gpsHelp', gpsHelp);
    ctx.on('gpsOk', function () { prefs.del(trackKey() + '_trou'); G.refresh(); });
    ctx.on('cGo', function () { checklistSheet(t); });
    ctx.on('cArr', function () { deliverySheet(t); });
    ctx.on('cBack', function () {
      ui.confirm('Êtes-vous de retour ?', "Le suivi GPS va s'arrêter et votre entreprise sera informée.", 'OK', function () {
        G.update('trips', str(t.id), { driverReturnedAt: Date.now() }); G.audit('Retour', C.route(t)); stop(true); ui.toast('Retour signalé. Suivi arrêté.');
      });
    });
    if (G.is.locked()) return h;
    if (IPHONE && G.install.can()) h += ui.notice('home', "Mettez l'icône sur votre écran d'accueil", 'Installer', 'data-act="install"', 'bleu');
    else if (ANDROID && !G.appli) h += '<a class="a-verif bleu" href="' + esc(G.appPage()) + '">' + ui.badge('truck', BLUE, ui.tint(BLUE, 0.85), 32) + '<b class="grow">Sur Android, l\'application suit le trajet même écran éteint</b><span class="av-v">Télécharger</span><span class="dt-ch">›</span></a>';
    h += fuelCard(t, ctx);
    if (t) {
      var st = num(t.driverStartedAt), ar = num(t.driverArrivedAt), re = num(t.driverReturnedAt), m = '<p class="small muted">' + esc('Départ ' + U.dateTime(num(t.departAt))) + '</p>' + G.missionSteps(t);
      if (st > 0 && re === 0) m += gpsState(t);
      if (st === 0 && ar === 0) m += '<button type="button" class="btn full" data-act="cGo">Démarrer le trajet</button><p class="small muted">Un court contrôle du véhicule vous sera demandé. Votre position sera ensuite envoyée pendant la mission, jusqu\'à votre retour.</p>';
      else if (ar === 0) m += '<button type="button" class="btn full vert" data-act="cArr">Je suis arrivé</button>';
      else if (re === 0) m += '<button type="button" class="btn full retour" data-act="cBack">Je suis de retour</button>';
      else m += ui.pill('Mission terminée · retour ' + U.when(re), '#ECFDF5', '#065F46');
      h += ui.section('Étapes de la mission', 'route', BLUE, m);
      var adv = num(t.advance), sp = spentOf(str(t.id)), se = U.mapOf(t.settle);
      h += ui.section('Mes frais de voyage', 'money', '#EA580C', '<div class="trois">' + ui.stat('Argent reçu', U.money(adv)) + ui.stat('Dépensé', U.money(sp), RED) + ui.stat('Reste', U.money(adv - sp), adv - sp >= 0 ? GREEN : RED) + '</div>' +
        (se ? ui.note('Soldé le ' + U.date(num(se.at)) + ' avec ' + str(se.by), GREEN, true) : ''));
    }
    var mine = U.newest(S.expenses, 'createdAt');
    function rows(q) {
      var l = mine.filter(function (e) { return U.found(q, [str(e.category), str(e.note), str(e.stationName), String(num(e.amount)), U.date(num(e.date)), str(e.truckPlate)].join(' ')); }).slice(0, q.trim() === '' ? 20 : 100);
      return l.length ? '<div class="list plat">' + l.map(function (e) { return G.expenseRow(e, false, false); }).join('') + '</div>' : '<p class="muted">Aucune saisie ne correspond à la recherche.</p>';
    }
    return h + ui.section('Mes dernières saisies', 'receipt', GREY, !mine.length ? '<p class="muted">' + (wait() ? 'Chargement…' : 'Aucune saisie pour l\'instant.') + '</p>' : mine.length < 4 ? rows('') : ui.searchArea('mes', 'Rechercher…', rows));
  };
  /* Après avoir choisi un type de dépense ; le carburant passe toujours par un bon (driverCategory) */
  function driverCategory(c, t) {
    if (G.is.locked()) { G.lockedAlert(); return; }
    if (c !== C.FUEL) { G.editExpense(null, t ? str(t.id) : '', c); return; }
    if (bonWaiting() || bonActive()) { ui.toast('Votre bon est affiché sous le bloc bleu.'); return; }
    clearBon(); requestBon(t);
  }

  /* ---------- Contrôle avant départ, puis départ (checklistDialog) ---------- */
  function proof(img, tid, kind) { return { img: img, byUid: S.uid, tripId: tid, kind: kind, createdAt: Date.now() }; }
  function checklistSheet(t) {
    var tid = str(t.id), h = ui.note('Vérifiez chaque point avant de partir. Le trajet démarre ensuite.');
    h += C.CHECK_ITEMS.map(function (it) {
      return '<div class="ctl"><b>' + esc(it[1]) + '</b><span class="ctl-c"><label><input type="radio" name="ck_' + it[0] + '" value="ok"><span>Bon</span></label><label class="pb"><input type="radio" name="ck_' + it[0] + '" value="probleme"><span>Problème</span></label></span></div>';
    }).join('') + ui.field('Remarque (facultatif)', 'note', '', 'Ex. pneu arrière gauche usé', { cap: 'sentences' }) + ui.photoPicker('Photo du véhicule (facultatif)');
    var sh = ui.form('Contrôle avant départ', h, 'Valider et démarrer', function (sh) {
      var items = {}, pb = 0, i;
      for (i = 0; i < C.CHECK_ITEMS.length; i++) {
        var it = C.CHECK_ITEMS[i], c = sh.form.querySelector('input[name=ck_' + it[0] + ']:checked');
        if (!c) { ui.toast('Répondez pour : ' + it[1]); return false; }
        items[it[0]] = c.value; if (c.value !== 'ok') pb++;
      }
      var photo = sh.photo, ck = { items: items, problems: pb, note: sh.val('note'), at: Date.now(), hasPhoto: !!photo };
      function go() {
        var b = G.batch(), now = Date.now();
        if (photo) b.set(G.col('receipts').doc(tid + '_check'), proof(photo, tid, 'controle'));
        b.update(tripRef(tid), { checklist: ck, driverStartedAt: now, updatedAt: now });
        b.commit().catch(G.refused('Refusé'));
        G.audit('Départ', C.route(t) + (pb > 0 ? ' · ' + pb + ' problème(s) signalé(s)' : ' · contrôle bon'));
        start(tid); bonneRoute(t);
      }
      return pb > 0 ? function () { ui.confirm(pb + ' problème(s) signalé(s)', 'Le PDG sera averti. Démarrer quand même ?', 'OK', go); } : go;
    });
    if (sh) ui.photoWire(sh);
  }
  /* Carte « Bonne route », signée du nom de l'entreprise ; se ferme seule (bonRouteCard) */
  function bonneRoute(t) {
    var f = first(), sh = ui.sheet('Départ', '<div class="bonne"><div class="bn-c">🚚</div><b class="gros2">' + esc(f ? 'Bonne route, ' + f + ' !' : 'Bonne route !') + '</b><p class="bn-r" data-notr>' + esc(C.route(t)) + '</p><p>' + esc(ROAD[Math.floor(Date.now() / 86400000) % ROAD.length]) + '</p>' +
      '<p class="small muted" data-notr>' + esc(S.companyName ? '— ' + S.companyName : '') + '</p></div>' + gpsBox('Gardez ce téléphone allumé', "Laissez le logiciel ouvert à l'écran, sur un support et branché. Le suivi s'arrête si l'écran s'éteint ou si vous ouvrez une autre application.", '', '', true) +
      '<button type="button" class="btn full" data-close>Merci</button>');
    setTimeout(function () { if (!sh.closed) sh.close(); }, 15000);
  }

  /* ---------- Arrivée : bon de livraison (deliveryDialog) ---------- */
  function deliverySheet(t) {
    var tid = str(t.id), h = ui.note("Preuve de livraison : elle protège l'entreprise en cas de litige.") +
      ui.field('Nom de la personne qui reçoit', 'who', '', C.ex(C.X.RECEIVER), { cap: 'words' }) +
      ui.field('Remarque (facultatif)', 'note', '', str(S.company.activity) === 'voyageurs' ? 'Ex. 1 bagage abîmé' : 'Ex. 2 sacs abîmés', { cap: 'sentences' }) + ui.photoPicker('Photo du bon de livraison signé') +
      '<div class="field"><span>Signature de la personne qui reçoit</span><canvas class="signe" data-signe></canvas><button type="button" class="link" data-efface>Effacer la signature</button></div>';
    var sign = null, sh = ui.form('Bon de livraison', h, "Confirmer l'arrivée", function (sh) {
      var who = sh.val('who'), now = Date.now(), im = sign.image();
      if (who === '') { ui.toast('Écrivez le nom de la personne qui reçoit.'); return false; }
      if (!sh.photo && !im) { ui.toast('Ajoutez la photo du bon ou la signature.'); return false; }
      var b = G.batch();
      if (sh.photo) b.set(G.col('receipts').doc(tid + '_bl'), proof(sh.photo, tid, 'bon'));
      if (im) b.set(G.col('receipts').doc(tid + '_sign'), proof(im, tid, 'signature'));
      b.update(tripRef(tid), { delivery: { receiver: who, note: sh.val('note'), at: now, hasPhoto: !!sh.photo, hasSign: !!im }, driverArrivedAt: now, updatedAt: now });
      b.commit().catch(G.refused('Refusé'));
      G.audit('Arrivée', C.route(t) + ' · reçu par ' + who);
      ui.toast('Arrivée et livraison enregistrées');
    });
    if (!sh) return;
    ui.photoWire(sh); sign = signature(sh.body.querySelector('[data-signe]'));
    sh.body.querySelector('[data-efface]').onclick = function () { sign.clear(); };
  }
  /* Signer avec le doigt (SignatureView) */
  function signature(c) {
    var g = c.getContext('2d'), r = c.getBoundingClientRect(), k = 2, on = false, some = false, p = null;
    c.width = Math.round(r.width * k); c.height = Math.round(r.height * k);
    function clear() { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); some = false; }
    function at(e) { var q = c.getBoundingClientRect(); return [(e.clientX - q.left) * k, (e.clientY - q.top) * k]; }
    clear(); g.lineWidth = 5; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#111827';
    c.addEventListener('pointerdown', function (e) { on = true; p = at(e); try { c.setPointerCapture(e.pointerId); } catch (x) { } e.preventDefault(); });
    c.addEventListener('pointermove', function (e) { if (!on) return; var q = at(e); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); p = q; some = true; e.preventDefault(); });
    ['pointerup', 'pointercancel'].forEach(function (n) { c.addEventListener(n, function () { on = false; }); });
    return { clear: clear, image: function () {
      if (!some) return null;
      for (var q = 80, b; ; q -= 10) { b = c.toDataURL('image/jpeg', q / 100).replace(/^data:[^,]*,/, ''); if (b.length * 3 / 4 <= 120000 || q <= 30) return b; }
    } };
  }

  /* ==================== Le plein avec un bon ==================== */
  /* Le bon en cours est gardé sur le téléphone, comme dans l'application : { bid, st, sid, sname, max, trip, req, code, at, amax, price, by, pay, why } */
  var bonStop = null, bonOf = '';
  function bonKey() { return 'bon_' + S.companyId + '_' + S.uid; }
  function bon() { try { return JSON.parse(prefs.get(bonKey(), '')) || {}; } catch (e) { return {}; } }
  function setBon(up) { var b = bon(), k; for (k in up) b[k] = up[k]; prefs.set(bonKey(), JSON.stringify(b)); }
  function clearBon() { prefs.del(bonKey()); if (bonStop) { bonStop(); bonStop = null; } bonOf = ''; }
  function bonWaiting() { var st = bon().st; return st === 'demande' || st === 'urgence'; }
  function bonActive() { var b = bon(); return str(b.code) !== '' && Date.now() - num(b.at) < 6 * 3600000; }
  function bonStatus(st) { var id = str(bon().bid); if (id) G.col('bons').doc(id).update({ status: st, updatedAt: Date.now() }).catch(function () { }); }
  /* La réponse du PDG ou du gestionnaire arrive toute seule (watchMyBon, applyMyBon) */
  function watchBon() {
    var id = str(bon().bid);
    if (!G.is.driver() || id === '' || (bonStop && bonOf === id)) return;
    if (bonStop) bonStop(); bonOf = id;
    bonStop = G.col('bons').doc(id).onSnapshot(function (d) {
      if (!d || !d.exists || bonOf !== id) return;
      var st = str(d.get('status')), b = bon();
      if (st === b.nst) return;
      if (st === 'approuve') { setBon({ st: st, code: str(d.get('code')), at: num(d.get('decidedAt')), amax: num(d.get('amount')), price: dbl(d.get('price')), by: str(d.get('decidedByName')), pay: str(d.get('payMode')) === 'frais' ? 'frais' : 'station' }); ui.toast('Bon approuvé : code ' + spaced(d.get('code'))); }
      else if (st === 'refuse') { setBon({ st: st, why: str(d.get('reason')), code: '' }); ui.toast('Bon refusé'); }
      setBon({ nst: st }); G.refresh();
    }, function () { });
  }
  G.on('refresh', watchBon);

  /* La carte « Faire le plein », seulement pendant un bon (addDriverFuelCard) */
  function fuelCard(t, ctx) {
    var b = bon(), st = str(b.st), h;
    if (st === '' || (st === 'approuve' && !bonActive())) return '';
    ctx.on('bNew', function () { clearBon(); requestBon(t); });
    ctx.on('bStop', function () { ui.confirm('Annuler la demande de bon ?', '', 'OK', function () { bonStatus('annule'); clearBon(); G.refresh(); }, false, 'Fermer'); });
    ctx.on('bDrop', function () { ui.confirm('Abandonner ce bon ?', 'Faites-le si la station ne vous a rien servi.', 'OK', function () { bonStatus('abandonne'); clearBon(); G.refresh(); }); });
    ctx.on('bFill', fillSheet);
    if (st === 'demande' || st === 'urgence') h = ui.note((st === 'urgence' ? "Bon d'urgence demandé · " : 'Bon demandé · ') + str(b.sname)) + '<b class="gros2" style="color:' + (st === 'urgence' ? RED : ORANGE) + '">' + (st === 'urgence' ? 'Urgence envoyée' : "En attente d'approbation") + '</b>' +
      ui.note("Votre responsable a reçu la demande. Le code s'affichera ici dès qu'il aura répondu.") + ui.link('Annuler la demande', 'bStop');
    else if (st === 'refuse') h = '<b class="gros2" style="color:' + RED + '">Bon refusé</b>' + (b.why ? '<p class="note"><span>Motif : </span><span data-notr>' + esc(b.why) + '</span></p>' : '') + '<button type="button" class="btn full" data-act="bNew">Demander un bon</button>';
    else {
      var ok = Date.now() - num(b.at) < BON_MS, fr = b.pay === 'frais', bp = dbl(b.price), am = num(b.amax);
      h = ui.note('Bon en cours · ' + str(b.sname)) + '<div class="gros-code" data-notr>' + esc(spaced(b.code)) + '</div>' + ui.note(ok ? "Valable jusqu'à " + U.time(num(b.at) + BON_MS) : "Bon expiré : saisissez le plein s'il a été servi, sinon demandez un nouveau bon.", ok ? GREEN : ORANGE, true) +
        ui.note(fr ? 'Ce plein est réglé avec vos frais de voyage.' : 'Donnez simplement ce code au pompiste.', fr ? ORANGE : INK, true);
      if (bp > 0) h += ui.kv('Prix du litre', C.fmtPrice(bp) + ' ' + cur());
      if (am > 0) h += ui.kv('Montant autorisé', U.money(am) + ' ' + cur() + (bp > 0 ? ' · ' + C.fmtLiters(am / bp) + ' L' : ''), { color: BLUE, bold: true });
      if (b.by) h += ui.note('Approuvé par ' + b.by);
      h += '<button type="button" class="btn full" data-act="bFill">Saisir le plein</button>' + ui.link('Abandonner ce bon', 'bDrop');
    }
    return ui.section('Faire le plein', 'fuel', FUELB, h);
  }
  /* Plafond : le plus petit entre le réservoir et le reste autorisé pour le voyage (bonMax) */
  function bonMax(t, truck) {
    var tank = truck ? num(truck.tankL) : 0, max = tank > 0 ? tank : 0;
    if (t && num(t.fuelAllowedL) > 0) { var rest = Math.max(0, num(t.fuelAllowedL) - C.tripLiters(str(t.id))); max = max > 0 ? Math.min(max, rest) : rest; }
    return max;
  }
  function requestBon(t) {
    var L = S.stations.slice().sort(function (a, b) { return str(a.name).localeCompare(str(b.name)); }), truck = t ? find(S.trucks, str(t.truckId)) : myTruck(), max = bonMax(t, truck);
    if (!L.length && !t) { ui.alert('Aucune station', "Votre entreprise n'a pas encore de compte station. Une demande de bon est possible pendant une mission."); return; }
    if (t && num(t.fuelAllowedL) > 0 && max <= 0) { ui.alert('Carburant autorisé atteint', 'Tout le carburant prévu pour ce voyage a déjà été servi. Appelez le PDG ou le gestionnaire pour augmenter le carburant autorisé.'); return; }
    var opts = [['', 'Choisir la station']].concat(L.map(function (s) { return [str(s.id), str(s.name), 1]; }));
    if (t) opts.push(['_autre', 'Autre station (payée avec les frais de voyage)']);
    var sh = ui.form('Demander un bon', ui.select('Station', 'station', opts, L.length === 1 && !t ? str(L[0].id) : '') + '<div data-autre hidden>' + ui.field('Nom de la station', 'other', '', 'Nom de la station, ex. Shell Kaffrine', { cap: 'words' }) + '</div><p class="small muted" data-pres></p>' +
      (max > 0 ? ui.note('Maximum pour ce plein : ' + C.fmtLiters(Math.floor(max)) + ' L', INK, true) : ''), 'Envoyer la demande', function (sh) {
      var id = sh.val('station'), other = id === '_autre', s = find(S.stations, id), name = other ? sh.val('other') : s ? str(s.name) : '';
      if (id === '') { ui.toast('Choisissez la station.'); return false; }
      if (name === '') { ui.toast('Écrivez le nom de la station.'); return false; }
      var now = Date.now(), ref = G.newRef('bons');
      ref.set({ status: 'demande', byUid: S.uid, byName: S.userName, driverId: S.myDriverId, tripId: t ? str(t.id) : '', route: t ? C.route(t) : '', truckId: truck ? str(truck.id) : '', truckPlate: truck ? str(truck.plate) : '',
        stationId: other ? '' : id, stationName: name, km: 0, maxL: max, createdAt: now, updatedAt: now }).catch(function (err) {
        clearBon(); G.refresh(); ui.alert('Demande refusée', (err && err.message || '') + '\n\nRéessayez dans un instant. Si le problème continue, contactez le support.');
      });
      prefs.del(bonKey()); setBon({ bid: ref.id, st: 'demande', nst: 'demande', req: now, sid: other ? '' : id, sname: name, max: max, trip: t ? str(t.id) : '' });
      G.audit('Bon demandé', name + (truck ? ' · ' + str(truck.plate) : ''));
      watchBon(); ui.toast('Demande envoyée à votre responsable.'); G.refresh();
    });
    if (!sh) return;
    var sel = sh.form.elements.station;
    sel.addEventListener('change', function () { sh.body.querySelector('[data-autre]').hidden = sel.value !== '_autre'; });
    here(function (p) {
      if (!p || sh.closed) return;
      var best = null, bd = 0;
      L.forEach(function (s) { if (dbl(s.lat) === 0) return; var m = metres(p, s); if (!best || m < bd) { best = s; bd = m; } });
      if (!best) return;
      if (sel.value === '') { sel.value = str(best.id); sel.dispatchEvent(new Event('change', { bubbles: true })); }
      sh.body.querySelector('[data-pres]').textContent = I.t('Station la plus proche proposée d\'après votre position.') + ' ' + str(best.name) + ' · ' + dist(bd);
    });
  }

  /* Le plein servi : compteur, montant s'il est plus petit, les deux photos (fuelEntryDialog, saveStationFill) */
  function fillSheet() {
    var b = bon(); if (!b.code) return;
    var station = find(S.stations, str(b.sid)) || find(S.dStations, str(b.sid)), t = find(S.trips, str(b.trip)), truck = t ? find(S.trucks, str(t.truckId)) : myTruck(), max = dbl(b.max), am = num(b.amax), bp = dbl(b.price), fixed = bp > 0 && am > 0, fr = b.pay === 'frais';
    var last = truck ? C.truckKm(truck) : 0;
    var h = '<div class="card gris centre"><p class="small' + (fr ? ' fort" style="color:' + ORANGE : ' muted') + '">' + (fr ? 'Ce plein est réglé avec vos frais de voyage' : 'Code à donner au pompiste') + '</p><div class="gros-code" data-notr>' + esc(spaced(b.code)) + '</div><p class="small muted">' + esc(str(b.sname) + " · valable jusqu'à " + U.time(num(b.at) + BON_MS)) + '</p>' +
      (max > 0 ? '<b style="color:' + BLUE + '">' + esc('Maximum ' + C.fmtLiters(Math.floor(max)) + ' L') + '</b>' : '') + '</div>';
    if (fixed) h += ui.kv('Prix du litre', C.fmtPrice(bp) + ' ' + cur(), { bold: true }) + ui.kv('Montant autorisé', U.money(am) + ' ' + cur(), { color: BLUE, bold: true }) + ui.kv('Litres', C.fmtLiters(am / bp) + ' L', { bold: true });
    h += ui.moneyField('Compteur du véhicule (km)', 'km', 0, last > 0 ? 'Dernier relevé : ' + U.money(last) : 'Ex. 125 400') + '<p class="small" style="color:' + RED + '" data-km></p>';
    if (fixed) h += '<label class="check"><input type="checkbox" name="less"><span>La station a servi moins</span></label><div data-moins hidden>' + ui.moneyField('Montant servi (' + cur() + ')', 'amount', 0, C.exMoney(90000)) + '<p class="small muted" data-lit></p></div>';
    else h += ui.field('Litres servis (lus sur la pompe)', 'liters', '', 'Ex. 120', { mode: 'decimal' }) + ui.moneyField('Montant affiché sur la pompe (' + cur() + ')', 'amount', 0, C.exMoney(90000));
    h += '<div data-pompe>' + ui.photoPicker('Photo du compteur de la pompe (litres et montant)', 'Photo obligatoire.') + '</div><div data-recu>' + ui.photoPicker('Photo du reçu de la station', 'Photo obligatoire.') + '</div>' +
      ui.field('Explication (facultatif)', 'note', '', 'Ex. réservoir presque vide, longue route', { cap: 'sentences' });
    here(function () { });
    var sh = ui.form('Saisir le plein', h, 'Valider le plein', function (sh) {
      var km = U.parseMoney(sh.val('km')), E = sh.form.elements, amt, lit, fl = [];
      if (km <= 0) { ui.toast('Indiquez le compteur du véhicule.'); return false; }
      if (last > 0 && km < last) { ui.toast('Le compteur est plus bas que le dernier relevé (' + U.money(last) + ' km). Vérifiez le chiffre.'); return false; }
      if (fixed) {
        amt = E.less.checked ? U.parseMoney(sh.val('amount')) : am;
        if (amt <= 0) { ui.toast('Indiquez le montant servi.'); return false; }
        if (amt > am) { ui.toast('Le montant ne peut pas dépasser le bon (' + U.money(am) + ' ' + cur() + ').'); return false; }
        lit = Math.round(amt * 100 / bp) / 100;
      } else {
        lit = U.parseDouble(sh.val('liters')); amt = U.parseMoney(sh.val('amount'));
        if (lit <= 0) { ui.toast('Indiquez les litres.'); return false; }
        if (amt <= 0) { ui.toast('Indiquez le montant de la pompe.'); return false; }
      }
      if (!sh.pump) { ui.toast('Prenez la photo du compteur de la pompe.'); return false; }
      if (!sh.photo) { ui.toast('Prenez la photo du reçu de la station.'); return false; }
      var tank = truck ? num(truck.tankL) : 0, price = fixed ? bp : dbl(S.company.fuelPrice), p = freshPos(), d = -1;
      if (tank > 0 && lit > tank * 1.05) fl.push('Litres au-dessus du réservoir (' + tank + ' L)');
      else if (max > 0 && lit > max * 1.05) fl.push('Au-dessus du maximum du bon (' + C.fmtLiters(Math.floor(max)) + ' L)');
      if (fixed && amt < am) fl.push('Servi moins que le bon : ' + U.money(amt) + ' sur ' + U.money(am) + ' ' + cur());
      if (!fixed && price > 0 && Math.abs(amt - lit * price) > lit * price * 0.03) fl.push('Montant différent de litres × prix (' + U.money(Math.round(lit * price)) + ' ' + cur() + ')');
      if (p && station && dbl(station.lat) !== 0) { d = metres(p, station); if (d > 1000) fl.push('Saisi à ' + C.f1(d / 1000) + ' km de la station'); }
      if (am > 0 && amt > am) fl.push('Dépasse le bon de ' + U.money(am) + ' ' + cur());
      if (Date.now() - num(b.at) > 3 * 3600000) fl.push('Saisi plus de 3 h après le bon');
      function save() { saveFill(b, station, t, truck, lit, amt, km, sh.val('note'), fl, p, d, sh.photo, sh.pump); }
      if (!fl.length) { save(); return; }
      ui.confirm('À vérifier', 'Ce plein sera marqué « À vérifier » pour le gestionnaire :\n' + fl.map(function (x) { return '\n• ' + x; }).join('') + "\n\nC'est un simple contrôle. Si tout est normal, ajoutez une explication.", 'Enregistrer', function () { save(); sh.close(); }, false, 'Corriger');
      return false;
    });
    if (!sh) return;
    ui.photoWire(sh, sh.body.querySelector('[data-pompe]'), 'pump'); ui.photoWire(sh, sh.body.querySelector('[data-recu]'), 'photo');
    var F = sh.form.elements;
    F.km.addEventListener('input', function () {
      var v = U.parseMoney(F.km.value), bad = last > 0 && v > 0 && v < last && String(v).length >= String(last).length - 1;
      sh.body.querySelector('[data-km]').textContent = bad ? I.t('Dernier compteur connu : ' + U.money(last) + ' km. Vérifiez le chiffre.') : '';
    });
    if (fixed) {
      F.less.addEventListener('change', function () { sh.body.querySelector('[data-moins]').hidden = !F.less.checked; });
      F.amount.addEventListener('input', function () { var v = U.parseMoney(F.amount.value); sh.body.querySelector('[data-lit]').textContent = v > 0 ? '= ' + C.fmtLiters(Math.round(v * 100 / bp) / 100) + ' L' : ''; });
    }
  }
  function saveFill(b, station, t, truck, lit, amt, km, note, fl, p, d, photo, pump) {
    var ref = G.newRef('expenses'), now = Date.now(), fr = b.pay === 'frais', shut = t && C.isLocked(t), bat = G.batch();
    if (shut) fl = fl.concat(['Voyage déjà terminé : plein enregistré sans voyage']);
    var m = { category: C.FUEL, amount: amt, liters: lit, odometer: km, note: note, date: now, tripId: !t || shut ? '' : str(t.id), truckId: truck ? str(truck.id) : '', truckPlate: truck ? str(truck.plate) : '',
      paidWith: fr ? 'frais' : 'station', stationName: station ? str(station.name) : str(b.sname), bonCode: str(b.code), bonAt: num(b.req) || num(b.at), bonId: str(b.bid), bonAmount: num(b.amax), bonApprovedBy: str(b.by),
      noReceipt: false, checkFlags: fl, createdAt: now, updatedAt: now, byUid: S.uid, byName: S.userName, byRole: S.role, driverId: S.myDriverId, verified: false, verifiedBy: '', verifiedAt: 0, hasPhoto: true, hasPump: true };
    m.fromAdvance = fr && m.tripId !== '';
    if (!fr) m.stationId = station ? str(station.id) : str(b.sid);
    if (dbl(b.price) > 0) m.unitPrice = dbl(b.price);
    if (p) { m.lat = p.lat; m.lng = p.lng; }
    if (d >= 0) m.distM = Math.round(d);
    bat.set(G.col('receipts').doc(ref.id), { img: photo, byUid: S.uid, createdAt: now });
    bat.set(G.col('receipts').doc(ref.id + '_p'), { img: pump, byUid: S.uid, createdAt: now });
    bat.set(ref, m);
    if (b.bid) bat.update(G.col('bons').doc(str(b.bid)), { status: 'utilise', expenseId: ref.id, usedAt: now, updatedAt: now });
    bat.commit().catch(G.refused());
    G.audit('Plein station', m.stationName + ' · bon ' + str(b.code) + ' · ' + C.fmtLiters(lit) + ' L · ' + U.money(amt) + ' ' + cur() + (fr ? ' · frais de voyage' : ''));
    clearBon(); ui.toast("Plein enregistré. Envoi automatique dès qu'il y a du réseau."); G.refresh();
  }

  /* L'heure de la dernière position reste juste sans rien toucher */
  setInterval(function () { if (T.tid && !document.hidden) G.refresh(); }, 30000);
  /* Le résumé de bienvenue, une seule fois (maybeShowIntro) */
  G.on('session', function () {
    if (!G.is.driver() || prefs.has('intro_' + S.uid)) return;
    setTimeout(function () { if (G.is.driver() && !document.querySelector('.sheet-bg')) { prefs.set('intro_' + S.uid, '1'); G.showIntro(0); } }, 1200);
  });
})();
