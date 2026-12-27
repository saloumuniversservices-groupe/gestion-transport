/* Faux Firebase pour les essais : rien de vrai n'est touché. Données dans window.FAUX (chemin → { id: fiche }). */
(function () {
  var DB = window.FAUX || {}, WRITES = window.FAUX_WRITES = [], LIVE = [], again = 0;
  /* Après une écriture, les listes en direct sont relues (comme Firebase le fait tout de suite sur l'appareil). */
  function wrote() { clearTimeout(again); again = setTimeout(function () { LIVE.slice().forEach(function (f) { try { f(); } catch (e) { console.error(e); } }); }, 15); }
  function snapDoc(path, id) { var c = DB[path] || {}, d = c[id]; return { id: id, exists: !!d, data: function () { return d ? JSON.parse(JSON.stringify(d)) : undefined; }, get: function (k) { return d ? d[k] : undefined; }, metadata: { hasPendingWrites: false, fromCache: false } }; }
  /* L'abonnement : la base refuse tant que FAUX_ABO n'est pas mis ; « compteur » et les listes de l'éditeur : seulement avec FAUX_EDITEUR (comme les vraies règles) */
  function non(path, id) { return path === 'aboReglages' && (!window.FAUX_ABO || (id === 'compteur' && !window.FAUX_EDITEUR)); }
  function Query(path, filters) { this.path = path; this.filters = filters || []; }
  Query.prototype.where = function (f, op, v) { return new Query(this.path, this.filters.concat([[f, op, v]])); };
  Query.prototype.orderBy = function () { return this; };
  Query.prototype.limit = function () { return this; };
  Query.prototype._run = function () {
    var c = DB[this.path] || {}, fs = this.filters, docs = [];
    Object.keys(c).forEach(function (id) {
      var d = c[id], ok = fs.every(function (f) { var x = d[f[0]]; return f[1] === '==' ? x === f[2] : f[1] === '>=' ? x >= f[2] : f[1] === '>' ? x > f[2] : f[1] === '<' ? x < f[2] : true; });
      if (ok) docs.push(snapDoc(this.path, id));
    }, this);
    return { docs: docs, size: docs.length, empty: !docs.length, forEach: function (f) { docs.forEach(f); }, metadata: { fromCache: false, hasPendingWrites: false }, docChanges: function () { return []; } };
  };
  Query.prototype.get = function () { return Promise.resolve(this._run()); };
  /* FAUX_REFUS = ['accounts'] : la base refuse de lire ces listes (règles pas publiées) */
  Query.prototype.onSnapshot = function (a, b, c) { var next = typeof a === 'function' ? a : b, no = typeof a === 'function' ? b : c, self = this; if ((window.FAUX_REFUS || []).some(function (x) { return new RegExp('/' + x + '$').test(self.path || self._path || ''); })) { setTimeout(function () { if (no) no({ code: 'permission-denied' }); }, 20); return function () { }; } var f = function () { next(self._run()); }; setTimeout(f, 20); LIVE.push(f); return function () { var i = LIVE.indexOf(f); if (i >= 0) LIVE.splice(i, 1); }; };
  Query.prototype.doc = function (id) { var path = this.path; id = id || ('n' + Math.random().toString(36).slice(2, 10));
    return { id: id, path: path + '/' + id,
      get: function () { return non(path, id) ? Promise.reject({ code: 'permission-denied', message: 'refusé' }) : Promise.resolve(snapDoc(path, id)); },
      onSnapshot: function (a, b, c) { if (non(path, id)) { var no = typeof a === 'function' ? b : c; setTimeout(function () { if (no) no({ code: 'permission-denied' }); }, 20); return function () { }; } var next = typeof a === 'function' ? a : b, f = function () { next(snapDoc(path, id)); }; setTimeout(f, 20); LIVE.push(f); return function () { var i = LIVE.indexOf(f); if (i >= 0) LIVE.splice(i, 1); }; },
      set: function (v, o) { WRITES.push([o && o.merge ? 'set+' : 'set', path + '/' + id, v]); var c = DB[path] = DB[path] || {}, n = JSON.parse(JSON.stringify(v));
        if (o && o.merge && c[id]) Object.keys(n).forEach(function (k) { c[id][k] = n[k]; }); else c[id] = n;
        wrote(); return Promise.resolve(); },
      update: function (v) { WRITES.push(['update', path + '/' + id, v]); var d = (DB[path] = DB[path] || {})[id] || {}; Object.keys(v).forEach(function (k) { d[k] = v[k]; }); DB[path][id] = d; wrote(); return Promise.resolve(); },
      delete: function () { WRITES.push(['delete', path + '/' + id]); if (DB[path]) delete DB[path][id]; return Promise.resolve(); },
      collection: function (n) { return new Query(path + '/' + id + '/' + n); } };
  };
  Query.prototype.add = function (v) { var d = this.doc(); return d.set(v).then(function () { return d; }); };
  var user = window.FAUX_USER || null, cbs = [];
  var auth = { get currentUser() { return user; }, onAuthStateChanged: function (cb) { cbs.push(cb); setTimeout(function () { cb(user); }, 30); return function () { }; },
    setPersistence: function () { return Promise.resolve(); },
    signInWithEmailAndPassword: function (e, p) { if (p !== 'bon') return Promise.reject({ code: 'auth/invalid-credential', message: 'invalid credential' }); user = { uid: 'u1', email: e }; cbs.forEach(function (cb) { cb(user); }); return Promise.resolve({ user: user }); },
    createUserWithEmailAndPassword: function (e, p) {
      if (e === 'pris@exemple.com') return Promise.reject({ code: 'auth/email-already-in-use', message: 'already in use' });
      user = { uid: 'unew', email: e, delete: function () { WRITES.push(['compte effacé', e]); return Promise.resolve(); } }; cbs.forEach(function (cb) { cb(user); }); return Promise.resolve({ user: user }); },
    sendPasswordResetEmail: function () { return Promise.resolve(); },
    signOut: function () { user = null; cbs.forEach(function (cb) { cb(null); }); return Promise.resolve(); } };
  var fs = { runTransaction: function (f) { return Promise.resolve().then(function () { return f({ get: function (r) { return r.get(); }, update: function (r, v) { r.update(v); }, set: function (r, v, o) { r.set(v, o); } }); }); }, settings: function () { }, enablePersistence: function () { return Promise.resolve(); }, collection: function (n) { return new Query(n); }, batch: function () { var ops = []; return { set: function (r, v) { ops.push(function () { return r.set(v); }); }, update: function (r, v) { ops.push(function () { return r.update(v); }); }, delete: function (r) { ops.push(function () { return r.delete(); }); }, commit: function () { ops.forEach(function (o) { o(); }); return Promise.resolve(); } }; } };
  var firestore = function () { return fs; };
  firestore.CACHE_SIZE_UNLIMITED = -1;
  firestore.FieldValue = { serverTimestamp: function () { return Date.now(); }, increment: function (n) { return n; }, delete: function () { return null; } };
  var fauth = function () { return auth; };
  fauth.Auth = { Persistence: { LOCAL: 'local', SESSION: 'session' } };
  window.firebase = { initializeApp: function () { }, auth: fauth, firestore: firestore };
})();
