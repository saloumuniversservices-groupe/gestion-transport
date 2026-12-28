/* Gestion Transport Pro — la base : connexion à Firebase, compte, droits et listes en direct.
   Même base et mêmes comptes que l'application Android (MainActivity.java) : chaque règle d'ici est reprise de là-bas,
   avec les mêmes noms, pour que les deux restent d'accord. Ce fichier ne dessine rien : voir js/ecran.js. */
(function () {
  'use strict';
  var U = window.GTP_U, P = window.GTP_PAYS;
  var str = U.str, num = U.num;
  var PHONE_DOMAIN = '@tel.transportmanager.app';
  /* L'essai : 1 mois (le propriétaire, 27/12/2026 : « pour l'essayer, un mois c'est bon ») ; une entreprise créée avant le 28/12/2026 garde ses 60 jours.
     Après la fin (essai ou abonnement) : 5 jours de plus pour payer, puis lecture seule. */
  var TRIAL_DAYS = 30, OLD_TRIAL = 60, OLD_BEFORE = Date.UTC(2026, 11, 28), GRACE_DAYS = 5;
  /* Marge pour les horloges mal réglées : on relit les 2 derniers jours de changements ; relecture complète une fois par semaine. */
  var SYNC_MARGIN = 2 * U.DAY, FULL_EVERY = 7 * U.DAY;

  var S = {
    uid: null, companyId: null, role: '', userName: '', myDriverId: '', email: '',
    company: {}, companyName: '', myMember: {}, cfg: {},
    trucks: [], drivers: [], stations: [], trips: [], expenses: [], invites: [], clients: [], payments: [], members: [],
    staff: [], payroll: [], deposits: [], bons: [], resets: [], accounts: [], cashMoves: [], cCash: [], accReady: false, cashReady: false,
    abos: [], aboWait: [], aboCfg: {}, aboReady: false, editor: false,
    dTrucks: [], dDrivers: [], dStations: [], cTrips: [], cExpenses: [], dClients: [], cPayments: [], cPayroll: [], cDeposits: [],
    pendingIds: {}, fullHistory: false, online: navigator.onLine !== false, pending: 0, lastPendingShown: 0, ready: false
  };
  var G = window.GTP = window.GTP || {};
  G.S = S; G.views = {}; G.PHONE_DOMAIN = PHONE_DOMAIN; G.TRIAL_DAYS = TRIAL_DAYS;
  G.PERM_KEYS = ['voyages', 'depenses', 'clients', 'flotte', 'inviter', 'compta', 'supprimer'];
  G.PERM_LABELS = ['Voyages : créer, modifier, clôturer', 'Dépenses : saisir et valider les reçus', 'Clients, paiements et factures', 'Véhicules et chauffeurs',
    'Inviter des chauffeurs', 'Voir la comptabilité, les bénéfices et les rapports', 'Annuler des saisies (avec motif, jamais effacées)'];
  G.PERM_SHORT = ['Voyages', 'Dépenses', 'Clients', 'Flotte', 'Invitations', 'Comptabilité', 'Annulation'];

  var auth = null, db = null, regs = [], pendingBy = [], payListening = false, depListening = false, bonErrShown = false;

  /* ---------- Réglages gardés sur l'appareil (comme les « prefs » de l'application) ---------- */
  var prefs = {
    get: function (k, d) { try { var v = localStorage.getItem('gtp_' + k); return v == null ? d : v; } catch (e) { return d; } },
    num: function (k, d) { var v = parseInt(prefs.get(k, ''), 10); return isNaN(v) ? d : v; },
    set: function (k, v) { try { localStorage.setItem('gtp_' + k, String(v)); } catch (e) { } },
    del: function (k) { try { localStorage.removeItem('gtp_' + k); } catch (e) { } },
    has: function (k) { try { return localStorage.getItem('gtp_' + k) != null; } catch (e) { return false; } }
  };
  G.prefs = prefs;

  /* ---------- Droits (mêmes règles que l'application) ---------- */
  function onTrial() { var plan = str(S.company.plan); return plan === '' || plan === 'essai'; }
  /* Fin de l'accès d'une entreprise (la mienne, ou une autre pour l'éditeur) ; Infinity = pas de fin */
  function untilOf(c) {
    if (!c || !Object.keys(c).length) return Infinity;
    var plan = str(c.plan);
    if (plan !== '' && plan !== 'essai') { var paid = num(c.paidUntil); return paid > 0 ? paid : Infinity; }
    var created = num(c.createdAt);
    if (created <= 0) return Infinity;
    return Math.max(created + (created < OLD_BEFORE ? OLD_TRIAL : TRIAL_DAYS) * U.DAY, num(c.trialEnds));
  }
  function accessUntil() { return untilOf(S.company); }
  function locked() { return Date.now() > accessUntil() + GRACE_DAYS * U.DAY; }
  /* La date est passée, mais il reste quelques jours pour payer */
  function inGrace() { return Date.now() > accessUntil() && !locked(); }
  function isStaff() { return S.role === 'patron' || S.role === 'gestionnaire'; }
  function isDriver() { return S.role === 'chauffeur'; }
  /* Observateur en lecture seule : voit tout, ne modifie rien (aussi quand l'essai ou l'abonnement est terminé). */
  function isViewer() { return S.role === 'lecteur' || locked(); }
  function seesAll() { return isStaff() || isViewer(); }
  function isOwner() { return S.role === 'patron'; }
  function myPerms() {
    var m = U.mapOf(S.myMember.perms) || {}, on = {};
    Object.keys(m).forEach(function (k) { if (m[k] === true) on[k] = true; });
    return on;
  }
  /* Droit sur une tâche : le PDG a tout, le gestionnaire ce que le PDG lui a confié, l'observateur voit la comptabilité. */
  function has(perm) {
    if (isOwner()) return true;
    if (S.role === 'gestionnaire') return myPerms()[perm] === true;
    if (isViewer()) return perm === 'compta';
    return false;
  }
  function canEdit() { return isOwner() || (S.role === 'gestionnaire' && Object.keys(myPerms()).length > 0); }
  function canPay() { return isOwner() || (S.role === 'gestionnaire' && has('compta')); }
  function canApproveBons() { return !isViewer() && has('depenses'); }
  function seesStations() { return has('depenses') || has('compta'); }
  function canDeposit() { return !isViewer() && (isOwner() || has('compta')); }
  function canEditStations() { return !isViewer() && (has('flotte') || has('depenses') || has('compta')); }
  function roleLabel(r) {
    switch (r || '') {
      case 'patron': return 'PDG';
      case 'gestionnaire': return 'Gestionnaire';
      case 'lecteur': return 'Observateur (lecture seule)';
      case 'chauffeur': return 'Chauffeur';
      default: return r || '';
    }
  }
  function permSummary(perms) {
    var m = U.mapOf(perms); if (!m) return 'Aucune tâche';
    var out = [];
    G.PERM_KEYS.forEach(function (k, i) { if (m[k] === true) out.push(G.PERM_SHORT[i]); });
    return out.length ? out.join(', ') : 'Aucune tâche';
  }
  function country() { var c = str(S.company.country); return c === '' ? 'Sénégal' : c; }
  /* Monnaie de l'entreprise (FCFA au Sénégal) */
  function cur() { var c = P.af(country()); return c ? c[P.F.CUR] : 'FCFA'; }
  function cash(v) { return U.money(v) + ' ' + cur(); }
  function loginCountry() { return prefs.get('login_country', 'Sénégal'); }
  G.is = { staff: isStaff, driver: isDriver, viewer: isViewer, owner: isOwner, locked: locked, trial: onTrial, seesAll: seesAll };
  G.has = has; G.canEdit = canEdit; G.canPay = canPay; G.canApproveBons = canApproveBons; G.seesStations = seesStations;
  G.canDeposit = canDeposit; G.canEditStations = canEditStations; G.myPerms = myPerms; G.accessUntil = accessUntil; G.untilOf = untilOf; G.inGrace = inGrace; G.GRACE_DAYS = GRACE_DAYS;
  G.roleLabel = roleLabel; G.permSummary = permSummary; G.country = country; G.cur = cur; G.cash = cash; G.loginCountry = loginCountry;

  /* ---------- Identifiant de connexion ---------- */
  /* Un numéro de téléphone devient un identifiant de connexion (le chauffeur n'a pas besoin d'e-mail). */
  function toEmail(raw) {
    var s = raw == null ? '' : String(raw).trim();
    if (s === '' || s.indexOf('@') >= 0) return s;
    var d = P.intl(s, S.companyId ? country() : loginCountry());
    return d === '' ? '' : d + PHONE_DOMAIN;
  }
  function phoneKey(raw) {
    var e = toEmail(raw), n = PHONE_DOMAIN.length;
    return e.slice(-n) === PHONE_DOMAIN ? e.substring(0, e.length - n) : '';
  }
  /* Un chauffeur qui a récupéré son accès a un nouveau compte ; logins/{numéro} donne le bon. */
  function resolveLogin(raw) {
    var e = toEmail(raw);
    if (String(raw).indexOf('@') >= 0) return Promise.resolve(e);
    return db.collection('logins').doc(phoneKey(raw)).get().then(function (d) {
      return d && d.exists && str(d.get('email')) !== '' ? str(d.get('email')) : e;
    }, function () { return e; });
  }
  function authError(e) {
    var m = ((e && (e.code || '')) + ' ' + (e && e.message || '')).toLowerCase();
    if (m.indexOf('network') >= 0) return 'Pas de connexion Internet. Réessayez quand le réseau revient.';
    if (m.indexOf('already-in-use') >= 0 || m.indexOf('already in use') >= 0) return 'Ce compte existe déjà. Utilisez « Se connecter ».';
    if (m.indexOf('badly formatted') >= 0 || m.indexOf('invalid-email') >= 0) return "L'identifiant n'est pas valide.";
    if (m.indexOf('weak') >= 0) return 'Le mot de passe est trop court.';
    if (m.indexOf('credential') >= 0 || m.indexOf('password') >= 0 || m.indexOf('user-not-found') >= 0 || m.indexOf('no user') >= 0) return 'Identifiant ou mot de passe incorrect.';
    if (m.indexOf('blocked') >= 0 || m.indexOf('too-many') >= 0 || m.indexOf('too many') >= 0) return "Trop d'essais. Attendez quelques minutes.";
    return e && e.message ? e.message : 'Erreur inconnue.';
  }
  G.toEmail = toEmail; G.phoneKey = phoneKey; G.authError = authError;

  /* ---------- Firebase ---------- */
  G.start = function () {
    firebase.initializeApp(window.GTP_FB);
    auth = firebase.auth(); db = firebase.firestore();
    try { db.settings({ cacheSizeBytes: firebase.firestore.CACHE_SIZE_UNLIMITED, merge: true }); } catch (e) { }
    /* Mémoire hors ligne : le logiciel garde les fiches dans l'appareil, comme l'application. */
    db.enablePersistence({ synchronizeTabs: true }).catch(function () { });
    G.auth = auth; G.db = db;
    window.addEventListener('online', function () { S.online = true; G.emit('sync'); });
    window.addEventListener('offline', function () { S.online = false; G.emit('sync'); });
    auth.onAuthStateChanged(function (u) {
      if (holdProfile) return;   /* un compte est en train de se créer : sa fiche n'est pas encore écrite */
      if (u) { if (S.uid !== u.uid) loadProfile(u.uid); }
      else { clearSession(); G.emit('login'); }
    });
  };

  /* Petits signaux entre la base et l'écran : 'login', 'busy', 'session', 'refresh', 'sync', 'alert', 'toast' */
  var subs = {};
  G.on = function (ev, f) { (subs[ev] = subs[ev] || []).push(f); };
  G.emit = function (ev, a, b, c) { (subs[ev] || []).forEach(function (f) { try { f(a, b, c); } catch (e) { if (window.console) console.error(e); } }); };
  function refresh() { G.emit('refresh'); }

  G.signIn = function (raw, pw, keep) {
    var P0 = firebase.auth.Auth.Persistence;
    return auth.setPersistence(keep ? P0.LOCAL : P0.SESSION).catch(function () { })
      .then(function () { return resolveLogin(raw); })
      .then(function (e) { return auth.signInWithEmailAndPassword(e, pw); });
  };
  G.resetPassword = function (email) { return auth.sendPasswordResetEmail(email); };

  /* ---------- Créer une entreprise, ou entrer avec un code d'accès (showSignup, createCompany, showJoin, joinCompany de l'application) ---------- */
  var holdProfile = false;
  function keepLogin() { return auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(function () { }); }
  /* o : company, name, phone, email, pw, country. Le compte créé est le PDG ; 1 mois d'essai. */
  G.signUp = function (o) {
    holdProfile = true;
    return keepLogin().then(function () { return auth.createUserWithEmailAndPassword(o.email, o.pw); }).then(function (r) {
      var now = Date.now(), cRef = db.collection('companies').doc(), b = db.batch(), uid = r.user.uid;
      b.set(cRef, { name: o.company, phone: o.phone, ownerUid: uid, createdAt: now, plan: 'essai', trialEnds: now + TRIAL_DAYS * U.DAY, country: o.country });
      b.set(db.collection('users').doc(uid), { companyId: cRef.id, role: 'patron', name: o.name, email: o.email, phone: o.phone, driverId: '', inviteCode: '', createdAt: now });
      return b.commit().then(function () { holdProfile = false; loadProfile(uid); }, function (err) {
        holdProfile = false; auth.signOut();
        throw { company: true, message: err && err.message || '' };
      });
    }, function (err) { holdProfile = false; throw err; });
  };
  /* Le code existe, n'a pas servi et n'a pas expiré : rend sa fiche, sinon null. */
  G.inviteGet = function (code) {
    return db.collection('invites').doc(code).get().then(function (d) {
      if (!d || !d.exists || d.get('used') === true || num(d.get('expiresAt')) < Date.now()) return null;
      return d.data() || {};
    });
  };
  /* Une personne crée son accès avec le code reçu du PDG. Gestionnaire ou observateur : contact = son e-mail. Chauffeur (v62) : contact = son numéro de téléphone ;
     le compte s'appelle <numéro>@tel…, et logins/{numéro} donne le bon compte quand il a changé de code secret (joinCompany de l'application). */
  G.joinWithCode = function (code, inv, name, contact, pw) {
    holdProfile = true;
    var drv = str(inv.role) === 'chauffeur', email = drv ? toEmail(contact) : contact;
    function join(user, rejoin) {
      var now = Date.now(), b = db.batch(), used = {}, k, cid = str(inv.companyId), role = str(inv.role);
      for (k in inv) if (Object.prototype.hasOwnProperty.call(inv, k)) used[k] = inv[k];
      used.used = true; used.usedBy = user.uid; used.usedAt = now; used.usedByName = name;
      b.set(db.collection('users').doc(user.uid), { companyId: cid, role: role, driverId: str(inv.driverId), inviteCode: code, name: name, email: user.email, phone: contact, createdAt: now });
      b.set(db.collection('invites').doc(code), used);
      b.set(db.collection('companies').doc(cid).collection('members').doc(user.uid), { name: name, role: role, driverId: str(inv.driverId), contact: drv ? contact : user.email, joinedAt: now, revoked: false,
        perms: role === 'gestionnaire' && U.mapOf(inv.perms) ? inv.perms : {} });
      return b.commit().then(function () {
        var k = drv ? phoneKey(contact) : '';
        if (k !== '' && str(user.email).slice(-PHONE_DOMAIN.length) === PHONE_DOMAIN) db.collection('logins').doc(k).set({ email: user.email, updatedAt: Date.now() }).catch(function () { });
        holdProfile = false; loadProfile(user.uid);
      }, function (err) {
        holdProfile = false;
        if (!rejoin) { try { user.delete(); } catch (e) { } }
        auth.signOut();
        throw { refused: true, message: err && err.message || '' };
      });
    }
    return keepLogin().then(function () { return auth.createUserWithEmailAndPassword(email, pw); }).then(function (r) { return join(r.user, false); }, function (err) {
      var em = ((err && err.code || '') + ' ' + (err && err.message || '')).toLowerCase();
      if (em.indexOf('already-in-use') < 0 && em.indexOf('already in use') < 0) { holdProfile = false; throw err; }
      /* Compte déjà existant (accès retiré puis nouveau code) : on se reconnecte avec l'ancien mot de passe. */
      return auth.signInWithEmailAndPassword(email, pw).then(function (r) { return join(r.user, true); }, function () {
        if (!drv) { holdProfile = false; throw { exists: true }; }
        /* Code secret oublié : un nouveau compte pour ce numéro (l'ancien accès est déjà retiré) */
        return auth.createUserWithEmailAndPassword(phoneKey(contact) + '.r' + Math.floor(Date.now() / 1000) + PHONE_DOMAIN, pw).then(function (r) { return join(r.user, false); }, function (e3) { holdProfile = false; throw e3; });
      });
    });
  };
  /* Chauffeur : « Code secret oublié ? » (driverForgot) : l'état de sa demande, puis la demande elle-même */
  G.resetGet = function (k) { return db.collection('resets').doc(k).get().then(function (d) { return d && d.exists ? d.data() || {} : {}; }); };
  G.resetAsk = function (k) { return db.collection('resets').doc(k).set({ phone: k, status: 'demande', createdAt: Date.now() }); };
  G.logout = function () { G.emit('logout'); stopListeners(); clearSession(); return auth.signOut(); };

  function clearSession() {
    stopListeners();
    ['trucks', 'drivers', 'stations', 'trips', 'expenses', 'invites', 'clients', 'payments', 'members', 'staff', 'payroll', 'deposits', 'bons', 'resets', 'accounts', 'cashMoves', 'cCash',
      'dTrucks', 'dDrivers', 'dStations', 'cTrips', 'cExpenses', 'dClients', 'cPayments', 'cPayroll', 'cDeposits'].forEach(function (k) { S[k].length = 0; });
    S.accReady = false; S.cashReady = false; S.tripsKnown = false; S.fleetKnown = false; S.pendingIds = {}; S.company = {}; S.companyName = ''; S.myMember = {}; S.uid = null; S.companyId = null; S.role = ''; S.userName = ''; S.myDriverId = ''; S.email = ''; S.ready = false;
  }

  function loadProfile(userId) {
    G.emit('busy', 'Chargement…');
    db.collection('users').doc(userId).get().then(function (d) {
      if (!d || !d.exists) {
        auth.signOut();
        G.emit('alert', 'Compte non lié', "Ce compte n'est rattaché à aucune entreprise.");
        return;
      }
      S.uid = userId;
      S.companyId = d.get('companyId');
      S.role = str(d.get('role'));
      S.userName = str(d.get('name'));
      S.myDriverId = str(d.get('driverId'));
      S.email = (auth.currentUser && auth.currentUser.email) || '';
      S.ready = true;
      db.collection('companies').doc(S.companyId).get().then(function (cd) { if (cd && cd.exists) { S.companyName = str(cd.get('name')); refresh(); } }, function () { });
      startListeners();
      G.emit('session');
    }, function (err) {
      G.emit('failed', 'Impossible de charger le compte', (err && err.message || '') + '\n\nVérifiez la connexion Internet.', function () { loadProfile(userId); });
    });
  }

  /* ---------- Données en direct ---------- */
  function col(name) { return db.collection('companies').doc(S.companyId).collection(name); }
  G.col = col;
  function stopListeners() { S.aboCfg = {}; S.aboReady = false; S.editor = false; fill(S.abos, []); fill(S.aboWait, []); regs.forEach(function (u) { try { u(); } catch (e) { } }); regs = []; pendingBy = []; payListening = false; depListening = false; }
  function isCancelled(m) { return !!m && (m.cancelled === true || m.deleted === true); }
  G.isCancelled = isCancelled;
  function historyCutoff() { var k = new Date(); k.setMonth(k.getMonth() - 12); k.setDate(1); return U.startOfDay(k.getTime()); }
  function docMap(d) { var m = d.data() || {}; m.id = d.id; return m; }
  function fill(target, list) { target.length = 0; Array.prototype.push.apply(target, list); }
  function setPending(target, n) {
    var i; for (i = 0; i < pendingBy.length; i++) if (pendingBy[i][0] === target) { pendingBy[i][1] = n; break; }
    if (i === pendingBy.length) pendingBy.push([target, n]);
    var t = 0; pendingBy.forEach(function (p) { t += p[1]; });
    S.pending = t; G.emit('sync');
  }

  /* les voyages sont-ils arrivés ? Rien dans l'appareil et pas encore de réponse du serveur : on ne sait pas (v64) */
  function known(target, n, fromCache) { if (target === S.trips && (n > 0 || !fromCache)) S.tripsKnown = true; if (target === S.trucks && !fromCache) S.fleetKnown = true; }
  function listen(q, target, cancelled, isExpenses) {
    regs.push(q.onSnapshot({ includeMetadataChanges: true }, function (qs) {
      var keep = [], gone = [], pend = 0;
      if (isExpenses) S.pendingIds = {};
      qs.forEach(function (d) {
        var p = d.metadata.hasPendingWrites; if (p) pend++;
        var m = docMap(d);
        if (cancelled && isCancelled(m)) { gone.push(m); return; }
        keep.push(m);
        if (isExpenses && p) S.pendingIds[d.id] = true;
      });
      fill(target, keep); if (cancelled) fill(cancelled, gone);
      known(target, keep.length + gone.length, qs.metadata.fromCache);
      setPending(target, pend);
      refresh();
    }, function (e) { G.emit('toast', 'Synchronisation : ' + (e && e.message || '')); }));
  }
  function syncKey(name) { return 'sync_' + S.companyId + '_' + S.uid + '_' + name; }

  /* L'appareil garde tout dans sa mémoire hors ligne ; on ne demande à Firebase que les fiches modifiées depuis la dernière
     synchronisation (champ updatedAt). Relecture complète une fois par semaine. Moins de lectures, donc moins de frais. */
  function listenDelta(name, full, target, cancelled, isExpenses) {
    var since = prefs.num(syncKey(name), 0), lastFull = prefs.num(syncKey(name) + '_full', 0), now = Date.now();
    var doFull = since <= 0 || now - lastFull > FULL_EVERY || (isExpenses && S.fullHistory);
    if (doFull) {
      regs.push(full.onSnapshot({ includeMetadataChanges: true }, function (qs) {
        if (!qs.metadata.fromCache) { prefs.set(syncKey(name), Date.now()); prefs.set(syncKey(name) + '_full', Date.now()); }
      }, function () { }));
      listen(full, target, cancelled, isExpenses);
      return;
    }
    var store = {}, order = [], pendingSet = {};
    var cutoff = isExpenses && !S.fullHistory ? historyCutoff() : -Infinity;
    function put(m) { if (!store[m.id]) order.push(m.id); store[m.id] = m; }
    function rebuild() {
      var keep = [], gone = [];
      if (isExpenses) S.pendingIds = {};
      order.forEach(function (id) {
        var m = store[id];
        if (cutoff !== -Infinity && num(m.date) < cutoff) return;
        if (cancelled && isCancelled(m)) { gone.push(m); return; }
        keep.push(m);
        if (isExpenses && pendingSet[id]) S.pendingIds[id] = true;
      });
      fill(target, keep); if (cancelled) fill(cancelled, gone);
      refresh();
    }
    /* 1) Tout ce que l'appareil connaît déjà : gratuit, sans réseau. */
    full.get({ source: 'cache' }).then(function (qs) {
      qs.forEach(function (d) { if (!store[d.id]) put(docMap(d)); });
      if (target === S.trips) S.tripsKnown = true;
      rebuild();
    }, function () { });
    /* 2) Seulement les changements depuis la dernière fois. */
    regs.push(col(name).where('updatedAt', '>', since - SYNC_MARGIN).onSnapshot({ includeMetadataChanges: true }, function (qs) {
      var pend = 0;
      qs.forEach(function (d) {
        var p = d.metadata.hasPendingWrites; if (p) pend++;
        if (p) pendingSet[d.id] = true; else delete pendingSet[d.id];
        put(docMap(d));
      });
      setPending(target, pend);
      if (!qs.metadata.fromCache) prefs.set(syncKey(name), Date.now());
      rebuild();
    }, function () {
      /* Index manquant ou refus : on revient à la lecture complète au prochain démarrage. */
      prefs.del(syncKey(name));
    }));
  }

  /* Comptes de l'entreprise (js/comptes.js) : tant que la base ne les accepte pas (règles pas publiées), rien ne s'affiche et rien ne gêne */
  /* { includeMetadataChanges } : sans lui, une liste vide déjà connue de l'appareil n'est jamais confirmée par la base,
     et « Comptes de l'entreprise » disparaissait du menu à la 2e ouverture tant qu'aucun compte n'était créé (v67). */
  function listenAcc(q, target, cancelled, flag) {
    regs.push(q.onSnapshot({ includeMetadataChanges: true }, function (qs) {
      var keep = [], gone = [];
      qs.forEach(function (d) { var m = docMap(d); if (cancelled && isCancelled(m)) gone.push(m); else keep.push(m); });
      fill(target, keep); if (cancelled) fill(cancelled, gone);
      /* hors réseau et rien dans l'appareil : on ne sait pas encore si la base accepte les comptes */
      if (!(qs.metadata && qs.metadata.fromCache && !keep.length && !gone.length)) S[flag] = true;
      refresh();
    }, function () { S[flag] = false; refresh(); }));
  }
  function startPayListeners() {
    if (payListening || !S.companyId || !canPay()) return;
    payListening = true;
    listen(col('staff'), S.staff, null, false);
    listen(col('payroll'), S.payroll, S.cPayroll, false);
    listenAcc(col('cashMoves'), S.cashMoves, S.cCash, 'cashReady');
  }
  /* Dépôts : lus par ceux qui voient les dépenses ou la comptabilité (les droits arrivent après le profil). */
  function startDepositListener() {
    if (depListening || !S.companyId || isDriver() || !seesStations()) return;
    depListening = true;
    listen(col('deposits'), S.deposits, S.cDeposits, false);
  }
  function watchBons() {
    if (!seesAll()) return;
    var since = Date.now() - 30 * U.DAY;
    regs.push(col('bons').where('updatedAt', '>', since).onSnapshot(function (qs) {
      var l = []; qs.forEach(function (d) { l.push(docMap(d)); });
      fill(S.bons, l); refresh();
    }, function (e) {
      if (!bonErrShown) { bonErrShown = true; G.emit('alert', 'Bons de carburant', 'Lecture impossible : ' + (e && e.message || '') + '\n\nRéessayez dans un instant. Si le problème continue, contactez le support.'); }
    }));
  }
  /* Codes oubliés des chauffeurs : resets/{numéro} en « demande » */
  var resetsCheckedAt = 0;
  function checkResets(force) {
    if (!has('inviter') || isViewer() || !S.drivers.length) return;
    if (!force && Date.now() - resetsCheckedAt < 60000) return;
    resetsCheckedAt = Date.now();
    S.drivers.forEach(function (d) {
      if (d.deleted === true) return;
      var k = phoneKey(str(d.phone));
      if (k.length < 9) return;
      db.collection('resets').doc(k).get().then(function (r) {
        for (var i = S.resets.length - 1; i >= 0; i--) if (str(S.resets[i].phone) === k) S.resets.splice(i, 1);
        if (!r || !r.exists || str(r.get('status')) !== 'demande') { refresh(); return; }
        var m = r.data(); m.driverId = str(d.id); m.driverName = str(d.name);
        S.resets.push(m); refresh();
      }, function () { });
    });
  }
  G.checkResets = checkResets;

  /* Abonnement (js/abos.js) : le PDG lit les réglages (numéros à payer) et ses paiements ; l'éditeur, lui, lit aussi les paiements à confirmer.
     Les règles de la base disent qui est l'éditeur : le logiciel essaie seulement de lire une fiche que lui seul peut lire.
     Tant que les règles ne sont pas publiées, la base refuse : rien ne s'affiche. */
  function watchAbo() {
    if (!isOwner()) return;
    var reg = db.collection('aboReglages');
    regs.push(reg.doc('public').onSnapshot({ includeMetadataChanges: true }, function (d) {
      if (d.metadata && d.metadata.fromCache && !d.exists) return;
      S.aboCfg = d.exists && d.data() || {}; S.aboReady = true; refresh();
    }, function () { S.aboReady = false; refresh(); }));
    function list(q, target) { regs.push(q.onSnapshot(function (qs) { var l = []; qs.forEach(function (d) { l.push(docMap(d)); }); fill(target, l); refresh(); }, function () { })); }
    list(db.collection('abos').where('ownerUid', '==', S.uid), S.abos);
    var uid = S.uid;
    reg.doc('compteur').get().then(function () {
      if (S.uid !== uid) return;
      S.editor = true; list(db.collection('abos').where('status', '==', 'attente'), S.aboWait); refresh();
    }, function () { });
  }

  function startListeners() {
    stopListeners();
    regs.push(db.collection('config').doc('app').onSnapshot(function (d) {
      if (!d || !d.exists) return;
      ['whatsapp', 'email', 'phone', 'privacyUrl', 'deleteUrl', 'demoAccounts'].forEach(function (k) { var v = d.get(k); if (v != null && String(v).trim() !== '') S.cfg[k] = String(v).trim(); });
    }, function () { }));
    regs.push(db.collection('companies').doc(S.companyId).onSnapshot(function (d) {
      if (!d || !d.exists || !d.data()) return;
      S.company = d.data(); S.companyName = str(S.company.name);
      refresh();
    }, function () { }));
    var me = col('members').doc(S.uid);
    me.get().then(function (d) {
      if (d && !d.exists) me.set({ name: S.userName, role: S.role, driverId: S.myDriverId, contact: S.email, joinedAt: Date.now(), revoked: false, perms: {} }).catch(function () { });
    }, function () { });
    regs.push(me.onSnapshot(function (d) {
      if (!d || !d.exists) return;
      if (d.get('revoked') === true) { G.emit('revoked'); return; }
      S.myMember = d.data() || {};
      startPayListeners(); startDepositListener();
      refresh();
    }, function () { }));
    listen(col('trucks'), S.trucks, S.dTrucks, false);
    listen(col('drivers'), S.drivers, S.dDrivers, false);
    listen(col('stations'), S.stations, S.dStations, false);
    /* Un chauffeur ne lit que ses propres missions et ses propres saisies (js/chauffeur.js, v62) */
    if (isDriver()) {
      listen(col('trips').where('driverId', '==', S.myDriverId), S.trips, S.cTrips, false);
      listen(col('expenses').where('byUid', '==', S.uid), S.expenses, S.cExpenses, true);
      return;
    }
    listenDelta('trips', col('trips'), S.trips, S.cTrips, false);
    listenDelta('expenses', S.fullHistory ? col('expenses') : col('expenses').where('date', '>=', historyCutoff()), S.expenses, S.cExpenses, true);
    if (isOwner() || S.role === 'gestionnaire') listen(db.collection('invites').where('companyId', '==', S.companyId), S.invites, null, false);
    listenDelta('clients', col('clients'), S.clients, S.dClients, false);
    listenDelta('payments', col('payments'), S.payments, S.cPayments, false);
    listen(col('members'), S.members, null, false);
    if (seesAll()) listenAcc(col('accounts'), S.accounts, null, 'accReady');
    startPayListeners(); startDepositListener(); watchBons(); watchAbo();
    setTimeout(function () { if (S.uid) checkResets(true); }, 4000);
  }
  /* ---------- Enregistrer (save(), audit(), cancelFields() de l'application) ----------
     Toute écriture pose updatedAt : la synchronisation économe en dépend. Rien ne s'efface : on annule avec un motif. */
  function lockedAlert() {
    G.emit(isOwner() && S.aboReady ? 'locked' : 'alert', onTrial() ? 'Votre essai est terminé' : 'Votre abonnement est terminé',
      "Rien n'est perdu : tout votre travail reste disponible et vous pouvez le consulter. Les nouvelles saisies reprendront dès l'activation de votre abonnement.");
  }
  function refused(title) { return function (err) { G.emit('alert', title || 'Enregistrement refusé', err && err.message || ''); }; }
  function clean(data) { var m = {}; Object.keys(data).forEach(function (k) { if (k !== 'id' && data[k] !== undefined) m[k] = data[k]; }); return m; }
  /* Écrit la fiche entière (comme save()) ; id vide = nouvelle fiche. Rend sa référence. */
  G.save = function (collection, id, data) {
    if (locked()) { lockedAlert(); return null; }
    var ref = id ? col(collection).doc(id) : col(collection).doc();
    var m = clean(data); m.updatedAt = Date.now();
    ref.set(m).catch(refused());
    return ref;
  };
  /* Change seulement quelques cases d'une fiche. */
  G.update = function (collection, id, up, title) {
    if (locked()) { lockedAlert(); return; }
    if (!up.updatedAt) up.updatedAt = Date.now();
    col(collection).doc(id).update(up).catch(refused(title || 'Refusé'));
  };
  G.batch = function () { return db.batch(); };
  /* Cases changées entre l'ancienne fiche et la nouvelle (une modification n'envoie que cela, pour ne rien écraser de ce qu'un autre appareil
     écrit au même moment). Une case retirée de la nouvelle fiche est effacée dans la base. */
  G.changes = function (old, now) {
    var up = {}, n = 0, k;
    /* Une case absente et une case vide (« », 0, non) se lisent pareil dans le logiciel et dans l'application : ce n'est pas un changement. */
    function same(a, b) { return JSON.stringify(a) === JSON.stringify(b) || ((a === undefined || a === null) && (b === '' || b === 0 || b === false)); }
    for (k in now) if (Object.prototype.hasOwnProperty.call(now, k) && k !== 'id' && !same(old[k], now[k])) { up[k] = now[k]; n++; }
    for (k in old) if (Object.prototype.hasOwnProperty.call(old, k) && k !== 'id' && !Object.prototype.hasOwnProperty.call(now, k)) { up[k] = firebase.firestore.FieldValue.delete(); n++; }
    return n ? up : null;
  };
  /* Lire puis écrire d'un seul geste (un bon ne reçoit qu'une décision) : f(tx) rend une promesse */
  G.tx = function (f) { return db.runTransaction(f); };
  G.newRef = function (collection) { return col(collection).doc(); };
  G.audit = function (action, detail) {
    if (!S.companyId || !S.uid) return;
    col('audit').add({ at: Date.now(), byUid: S.uid, byName: S.userName, role: S.role, action: action, detail: detail == null ? '' : detail }).catch(function () { });
  };
  G.cancelFields = function (reason, group) {
    var now = Date.now();
    return { cancelled: true, cancelledAt: now, cancelledBy: S.userName + ' (' + roleLabel(S.role).replace(' (lecture seule)', '') + ')', cancelledByUid: S.uid,
      cancelReason: reason, cancelGroup: group, updatedAt: now };
  };
  G.restoreFields = function () { return { cancelled: false, restoredAt: Date.now(), restoredBy: S.userName, updatedAt: Date.now() }; };
  G.refused = refused; G.lockedAlert = lockedAlert; G.historyCutoff = historyCutoff;
  /* Photo d'un reçu ou d'une preuve (receipts/{id}, case img en base64), gardée en mémoire. */
  var photos = {};
  G.photo = function (id) {
    if (photos[id]) return Promise.resolve(photos[id]);
    return col('receipts').doc(id).get().then(function (d) {
      var b64 = d && d.exists ? d.get('img') : null;
      if (!b64) return null;
      photos[id] = 'data:image/jpeg;base64,' + String(b64).replace(/^data:[^,]*,/, '');
      return photos[id];
    });
  };
  G.photoForget = function (id) { delete photos[id]; };
  /* Trajet d'un voyage (trips/{id}/track) : écouté seulement tant que sa page est ouverte. */
  G.watchTrack = function (tid, cb) {
    return col('trips').doc(tid).collection('track').orderBy('at', 'asc').limit(3000).onSnapshot(function (qs) {
      var pts = [];
      qs.forEach(function (d) { var a = U.dbl(d.get('lat')), b = U.dbl(d.get('lng')); if (a !== 0 || b !== 0) pts.push([a, b]); });
      cb(pts);
    }, function () { });
  };

  /* Dépenses de plus de 12 mois : chargées à la demande. */
  G.loadFullHistory = function () { if (S.fullHistory) return; S.fullHistory = true; G.emit('toast', 'Chargement des mois anciens…'); startListeners(); };

  /* Accès retiré par le PDG pendant que le logiciel est ouvert */
  G.on('revoked', function () { G.logout(); });
})();
