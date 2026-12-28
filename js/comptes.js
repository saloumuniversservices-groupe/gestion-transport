/* Gestion Transport Pro — les comptes de l'entreprise (v42)
   Le propriétaire, 27/12/2026 : « Argent doit avoir un compte pour l'entreprise », « chaque entreprise doit pouvoir ajouter les comptes dont elle a besoin »,
   « que tout corresponde bien et que les calculs restent justes » ; dessin et règles montrés avant, « oui ».
   - Un compte = accounts/{id} { name, kind: especes | mobile | banque, mode, hab: [{ f, t }], closed } : jamais le solde (il est lu par toute l'équipe, pour choisir un compte).
   - cashMoves/{id}, lu et écrit seulement par ceux qui ont la comptabilité : kind depart (d_<compte> : l'argent compté au départ), transfert (account → to), apport,
     retrait, ecart (différence après un comptage), range (r_<fiche> : le compte choisi après coup pour une fiche qui n'en avait pas).
   - Le solde ne s'écrit jamais : argent de départ + tout ce qui est entré − tout ce qui est sorti, relu à chaque fois (book()). Une fiche compte dans un seul compte.
     Une fiche notée avant le départ d'un compte ne le touche pas : son argent était déjà compté.
   - Le compte de départ « Paiements des clients » (v44 ; le propriétaire, 27/12/2026 : « les paiements des clients doivent rester dans un autre compte tant qu'il n'y a pas de virement de
     Wave, Orange Money, espèces, chèques à la banque, donc traçabilité de tout mouvement », « il doit y avoir un compte de départ où les paiements des clients se versent ») : ce n'est pas une
     fiche de accounts. Un paiement en espèces, Wave, Orange Money, chèque… y attend (id « cli:<moyen> ») ; il en sort seulement par un versement = cashMoves transfert, account « cli:<moyen> »,
     to = le compte, parts [{ p: paiement, a: somme }], feeExp = la dépense des frais. Un virement ou une carte est déjà à la banque : il y entre tout de suite.
   - Un solde s'écrit une seule fois, au premier comptage : après, un nouveau compte commence à 0 et l'argent entre par un paiement de client ou par un dépôt qui dit d'où il vient.
   - Jamais deux fois : un plein payé par le compte station ne sort pas (le dépôt est déjà sorti), une dépense payée avec les frais de voyage non plus (ils sont déjà sortis). */
(function () {
  'use strict';
  var G = window.GTP, S = G.S, U = window.GTP_U, IC = window.GTP_IC, I = window.GTP_I18N, C = G.calc, ui = G.ui;
  var esc = U.esc, str = U.str, num = U.num, find = U.find;
  var BLUE = '#1E3A8A', BLUE_BG = '#EFF6FF', GREEN = '#047857', RED = '#B91C1C', RED_BG = '#FEE2E2', ORANGE = '#92400E', GREY = '#4B5563', GREY_BG = '#F3F4F6';
  var K = G.cpt = {};
  function cur() { return G.cur(); }
  function cash(v) { return (v < 0 ? '− ' : '') + U.money(Math.abs(v)) + ' ' + cur(); }
  function signed(v) { return (v < 0 ? '− ' : '+') + U.money(Math.abs(v)); }
  function mapOf(o) { return U.mapOf(o); }

  /* ---------- Les comptes ---------- */
  /* « Téléphone (…) » avec les moyens du pays ; un pays sans paiement par téléphone n'a pas ce choix */
  function kinds() { var m = mobiles(); return [['especes', 'Espèces (une caisse)']].concat(m.length ? [['mobile', 'Téléphone (' + m.slice(0, 2).join(', ') + (m.length > 2 ? '…' : '') + ')']] : [], [['banque', 'Banque']]); }
  var KIND_N = { especes: 'Espèces', mobile: 'Téléphone', banque: 'Banque' }, KIND_I = { especes: 'money', mobile: 'phone_', banque: 'bank' }, KIND_C = { especes: GREEN, mobile: '#7C3AED', banque: BLUE };
  K.on = function () { return S.accounts.length > 0; };
  /* La page existe seulement quand la base accepte les comptes (règles publiées) et pour ceux qui ont la comptabilité */
  K.sees = function () { return S.accReady && G.canPay(); };
  /* « Virement », « Virement bancaire », « Chèque », « Carte bancaire » vont à la banque. Selon le pays, d'autres moyens arrivent aussi tout droit sur le compte en banque (v45) :
     EFT (Afrique du Sud, Namibie), InstaPay (Égypte), Multicaixa Express (Angola), Bankak (Soudan), Juice (Maurice), Vinti4 (Cap-Vert), SnapScan (Afrique du Sud) */
  K.modeOf = function (m) { m = str(m); return /virement|ch[eè]que|banque|carte|bancaire/i.test(m) || /^(eft|instapay|multicaixa express|bankak|juice|vinti4|snapscan)$/i.test(m.trim()) ? 'Banque' : m; };
  function modeOfAcc(a) { return str(a.kind) === 'banque' ? 'Banque' : str(a.kind) === 'especes' ? 'Espèces' : str(a.mode); }
  K.list = function () {
    var o = { especes: 0, mobile: 1, banque: 2 };
    return S.accounts.slice().sort(function (a, b) { return (o[str(a.kind)] || 0) - (o[str(b.kind)] || 0) || num(a.createdAt) - num(b.createdAt) || str(a.name).localeCompare(str(b.name)); });
  };
  K.open = function (mode) { return K.list().filter(function (a) { return a.closed !== true && (mode == null || modeOfAcc(a) === mode); }); };
  /* Le compte habituel d'un moyen de paiement à un moment donné : changer de compte habituel ne déplace pas ce qui est déjà noté */
  K.def = function (mode, t) {
    var l = K.list().filter(function (a) { return modeOfAcc(a) === mode; }), i, j, h;
    for (i = 0; i < l.length; i++) { h = Array.isArray(l[i].hab) ? l[i].hab : []; for (j = 0; j < h.length; j++) if (h[j] && num(h[j].f) <= t && (num(h[j].t) === 0 || t < num(h[j].t))) return str(l[i].id); }
    for (i = 0; i < l.length; i++) if (l[i].closed !== true) return str(l[i].id);
    return '';
  };
  function isHab(a) { return K.def(modeOfAcc(a), Date.now()) === str(a.id); }
  /* « Paiements des clients » : le compte de départ. cliMode : le moyen qui attend son versement ; vide = l'argent est déjà à la banque (virement, carte) */
  var CLI = 'cli:';
  function isCli(id) { return str(id).indexOf(CLI) === 0; }
  K.cliMode = function (m) { m = str(m); return m === '' ? '' : /ch[eè]que/i.test(m) ? 'Chèques' : K.modeOf(m) === 'Banque' ? '' : m; };
  K.name = function (id) { if (isCli(id)) return I.t('Paiements des clients') + ' · ' + I.t(str(id).slice(CLI.length)); var a = find(S.accounts, id); return a ? str(a.name) : ''; };

  /* ---------- Les cases des fiches (paiement, dépense, salaire, dépôt, voyage) ----------
     K.field : suit la case du moyen de paiement (of) ; ne se montre que s'il y a deux comptes ou plus pour ce moyen. K.spend : choisir parmi tous les comptes.
     cli : l'argent d'un client ; sauf un virement, il attend dans « Paiements des clients » : pas de compte à choisir. */
  K.field = function (name, of, cli) {
    return K.on() ? '<label class="field" data-acc="' + name + '" data-of="' + of + '"' + (cli ? ' data-cli' : '') + ' hidden><span>Dans quel compte</span><select class="input" name="' + name + '"></select></label><p class="small muted" data-accn="' + name + '" hidden></p>' : '';
  };
  K.wire = function (sh, start) {
    if (!sh) return;
    [].forEach.call(sh.form.querySelectorAll('[data-acc]'), function (w) {
      var n = w.getAttribute('data-acc'), E = sh.form.elements, src = E[w.getAttribute('data-of')], sel = E[n], note = sh.form.querySelector('[data-accn="' + n + '"]'), first = start && start[n];
      function upd() {
        var mode = K.modeOf(src.value), wait = w.hasAttribute('data-cli') && K.cliMode(src.value) !== '', l = wait ? [] : K.open(mode), old = first || sel.value; first = '';
        sel.innerHTML = l.map(function (a) { return '<option data-notr value="' + esc(str(a.id)) + '">' + esc(str(a.name)) + '</option>'; }).join('');
        sel.value = l.some(function (a) { return str(a.id) === old; }) ? old : K.def(mode, Date.now());
        w.hidden = l.length < 2 || w.hasAttribute('data-off');
        if (note) { note.hidden = l.length > 0; note.textContent = l.length ? '' : I.t(wait ? "Cet argent attend dans « Paiements des clients » jusqu'à son versement à la banque." : 'Aucun compte pour ce moyen de paiement : la somme ira dans « À ranger ».'); }
      }
      src.addEventListener('change', upd); upd();
    });
  };
  K.val = function (sh, name) { return K.on() ? sh.val(name) : ''; };
  K.spend = function (name, value, label) {
    if (!K.on()) return '';
    var l = K.open(), v = value || (l.length === 1 ? str(l[0].id) : '');
    if (v && !l.some(function (a) { return str(a.id) === v; }) && find(S.accounts, v)) l = l.concat([find(S.accounts, v)]);
    return ui.select(label || 'Payé avec quel compte', name, [['', 'À choisir']].concat(l.map(function (a) { return [str(a.id), str(a.name), 1]; })), v);
  };

  /* ---------- Tout ce qui entre et sort ---------- */
  function ranges() { var r = {}; S.cashMoves.forEach(function (m) { if (str(m.kind) === 'range') r[str(m.id)] = m; }); return r; }
  /* Les frais de voyage remis : une somme au départ, plus ce qui est ajouté après (advParts) */
  function advParts(t) {
    var a = num(t.advance), p = Array.isArray(t.advParts) ? t.advParts.filter(mapOf) : [], s = 0;
    p.forEach(function (x) { s += num(x.a); });
    if (p.length && s === a) return p.map(function (x) { return { a: num(x.a), at: num(x.at), acc: str(x.acc) }; });
    return a > 0 ? [{ a: a, at: num(t.createdAt) || num(t.departAt), acc: p.length ? str(p[0].acc) : '' }] : [];
  }
  K.advNew = function (t, amount, acc) {   /* les cases à écrire sur le voyage */
    var now = Date.now(), old = t ? num(t.advance) : 0;
    if (!K.on() || amount === old) return null;
    if (amount <= 0) return [];
    var p = t ? advParts(t) : [];
    p.push({ a: amount - old, at: now, acc: acc || (p.length ? p[p.length - 1].acc : '') });
    return p;
  };
  K.advAcc = function (t) { var p = t ? advParts(t) : []; return p.length ? p[p.length - 1].acc : ''; };
  function raw() {
    var R = [];
    function add(k, o) { o.k = k; if (o.a) R.push(o); }
    S.payments.forEach(function (p) {
      var c = find(S.clients, str(p.clientId)), t = find(S.trips, str(p.tripId));
      add('payments_' + str(p.id), { a: num(p.amount), at: num(p.createdAt) || num(p.date), d: num(p.date), mode: str(p.method), cli: K.cliMode(p.method), pid: str(p.id), acc: str(p.account), n: c ? str(c.name) : str(p.clientName) || (t ? str(t.client) : ''), nt: 1, s: t ? C.route(t) : str(p.note),
        g: 'Paiements des clients', ic: 'money', by: str(p.byName), go: t ? 'trip/' + str(t.id) : c ? 'client/' + str(c.id) : '' });
    });
    S.expenses.forEach(function (e) {
      if (str(e.stationId) !== '' || e.fromAdvance === true) return;
      add('expenses_' + str(e.id), { a: -num(e.amount), at: num(e.createdAt) || num(e.date), d: num(e.date), mode: '', acc: str(e.account), n: str(e.category) || 'Autre', s: [str(e.paidBy) === 'chauffeur' ? I.t('à rembourser au chauffeur') : '', str(e.truckPlate) || str((find(S.trucks, str(e.truckId)) || {}).plate), str(e.note)].filter(Boolean).join(' · '),
        g: 'Dépenses', ic: C.catIcon(str(e.category)), by: str(e.byName), go: 'expense/' + str(e.id) });
    });
    S.trips.forEach(function (t) {
      advParts(t).forEach(function (p, i) { add('advance_' + str(t.id) + '_' + i, { a: -p.a, at: p.at, d: p.at || num(t.departAt), mode: '', acc: p.acc, n: str(t.driverName), nt: 1, s: C.route(t), g: 'Frais de voyage remis', ic: 'route', by: '', go: 'trip/' + str(t.id) }); });
      var st = mapOf(t.settle), dir = st ? str(st.dir) : '';
      if (dir === 'rendu' || dir === 'rembourse') add('settle_' + str(t.id), { a: dir === 'rendu' ? num(st.amount) : -num(st.amount), at: num(st.at), d: num(st.at), mode: str(st.method), acc: str(st.account), n: str(t.driverName), nt: 1, s: C.route(t),
        g: dir === 'rendu' ? 'Frais de voyage rendus' : 'Frais de voyage remboursés', ic: 'route', by: str(st.by), go: 'trip/' + str(t.id) });
    });
    S.payroll.forEach(function (p) {
      var k = str(p.kind); if (k !== 'salaire' && k !== 'avance') return;
      add('payroll_' + str(p.id), { a: -num(p.amount), at: num(p.createdAt) || num(p.date), d: num(p.date), mode: str(p.method), acc: str(p.account), n: str(p.name), nt: 1, s: I.t(C.kindLabel(k)), g: 'Salaires et avances', ic: 'person', by: str(p.byName), go: 'salary/' + str(p.staffId) });
    });
    S.deposits.forEach(function (d) {
      add('deposits_' + str(d.id), { a: -num(d.amount), at: num(d.createdAt) || num(d.date), d: num(d.date), mode: str(d.method), acc: str(d.account), n: str(d.stationName), nt: 1, s: str(d.note), g: 'Dépôts aux stations', ic: 'fuel', by: str(d.byName), go: 'deposit/' + str(d.id) });
    });
    S.cashMoves.forEach(function (m) {
      var k = str(m.kind), o = { at: num(m.createdAt), d: num(m.date), mode: '', s: str(m.note), by: str(m.byName), go: '', cm: str(m.id) };
      function one(key, a, acc, x) { var r = {}; Object.keys(o).forEach(function (q) { r[q] = o[q]; }); r.a = a; r.acc = acc; Object.keys(x).forEach(function (q) { r[q] = x[q]; }); add(key, r); }
      if (k === 'transfert') {
        var nm = K.name(str(m.account)) + ' → ' + K.name(str(m.to));
        var ve = isCli(m.account), g = ve ? 'Versements des paiements' : 'Transferts', ic = ve ? 'bank' : 'swap';
        one('cash_' + o.cm + '_a', -num(m.amount), str(m.account), { n: nm, nt: 1, g: g, ic: ic, tr: 1, mv: m }); one('cash_' + o.cm + '_b', num(m.amount), str(m.to), { n: nm, nt: 1, g: g, ic: ic, tr: 1, mv: m });
      } else if (k === 'apport') one('cash_' + o.cm, num(m.amount), str(m.account), { n: str(m.src) === 'pdg' ? 'Argent mis par le PDG' : 'Argent ajouté', g: 'Argent ajouté', ic: 'money', mv: m });
      else if (k === 'retrait') one('cash_' + o.cm, -num(m.amount), str(m.account), { n: 'Argent retiré', g: 'Argent retiré', ic: 'money' });
      else if (k === 'ecart') one('cash_' + o.cm, num(m.amount), str(m.account), { n: 'Différence au comptage', g: 'Différences au comptage', ic: 'check', ec: 1 });
    });
    return R;
  }
  /* L'argent de départ de chaque compte */
  function starts() {
    var d = {};
    S.accounts.forEach(function (a) { var m = find(S.cashMoves, 'd_' + str(a.id)); d[str(a.id)] = { a: m ? num(m.amount) : 0, at: m ? num(m.createdAt) : num(a.createdAt) }; });
    return d;
  }
  function counts(r, at) { return r.at >= at && r.d >= U.startOfDay(at); }
  /* Le livre des comptes : mv = ce qui compte, avec son compte ; un = « À ranger » ; bal = le solde de chaque compte ; et la vérification */
  K.book = function () {
    var D = starts(), rg = ranges(), B = { mv: [], un: [], bal: {}, dep: D, start: 0, d0: 0, inn: 0, out: 0, ec: 0, total: 0, neg: [], pays: [], bad: [], cli: 0, co: 0 }, k;
    for (k in D) { B.bal[k] = D[k].a; B.d0 += D[k].a; if (!B.start || D[k].at < B.start) B.start = D[k].at; }
    if (!K.on()) return B;
    raw().forEach(function (r) {
      /* l'argent d'un client attend dans le compte de départ ; un versement l'en sort */
      var cli = r.cli ? CLI + r.cli : isCli(r.acc) ? r.acc : '';
      if (cli) {
        if (!counts(r, B.start)) return;
        if (B.bal[cli] == null) B.bal[cli] = 0;
        r.acc = r.base = cli; B.mv.push(r); B.bal[cli] += r.a; if (!r.tr) B.inn += r.a; return;
      }
      var base = D[r.acc] ? r.acc : r.mode ? K.def(K.modeOf(r.mode), r.at) : '', x = rg['r_' + r.k];
      /* le compte choisi après coup, tant que la fiche elle-même n'a pas changé de compte depuis */
      if (x && str(x.was) === base && D[str(x.account)]) base = str(x.account);
      r.base = D[r.acc] ? r.acc : r.mode ? K.def(K.modeOf(r.mode), r.at) : ''; r.acc = base;
      if (base === '') { if (counts(r, B.start)) B.un.push(r); return; }
      if (!counts(r, D[base].at)) return;
      B.mv.push(r); B.bal[base] += r.a;
      if (r.tr) return;
      if (r.ec) B.ec += r.a; else if (r.a > 0) B.inn += r.a; else B.out -= r.a;
    });
    function late(a, b) { return U.startOfDay(b.d) - U.startOfDay(a.d) || b.at - a.at; }
    B.mv.sort(late); B.un.sort(late);
    for (k in B.bal) { B.total += B.bal[k]; if (isCli(k)) B.cli += B.bal[k]; else { B.co += B.bal[k]; if (B.bal[k] < 0) B.neg.push(k); } }
    /* paiement par paiement : ce qui attend doit faire juste le solde du compte de départ ; un paiement annulé ou baissé après son versement se voit ici */
    var V = versedMap(), wait = 0; B.pays = []; B.bad = [];
    B.mv.forEach(function (r) { if (!r.cli) return; var v = V[r.pid] || { a: 0, l: [] }, x = { r: r, id: r.pid, m: r.cli, v: v.a, rest: r.a - v.a, l: v.l }; v.ok = 1; B.pays.push(x); wait += x.rest; if (x.rest < 0) B.bad.push(v); });
    for (k in V) if (!V[k].ok) { wait -= V[k].a; B.bad.push(V[k]); }
    B.ok = B.total === B.d0 + B.inn - B.out + B.ec && wait === B.cli;   /* un transfert dont un seul côté compterait, ou un compte perdu, se voit ici */
    return B;
  };
  /* Ce qui est déjà versé de chaque paiement d'un client : { a: somme, l: [[versement, sa part]] } */
  function versedMap() {
    var m = {};
    S.cashMoves.forEach(function (c) {
      if (str(c.kind) !== 'transfert' || !isCli(c.account) || !Array.isArray(c.parts)) return;
      c.parts.forEach(function (x) { if (!mapOf(x)) return; var k = str(x.p), o = m[k] || (m[k] = { a: 0, l: [] }); o.a += num(x.a); o.l.push([c, num(x.a)]); });
    });
    return m;
  }
  /* Un paiement déjà versé ne s'annule pas et ne baisse pas tant que son versement est là : rend true (et le dit) s'il faut s'arrêter */
  K.versedStop = function (p, amount, method) {
    if (!p || !K.sees() || !S.cashReady) return false;
    var v = versedMap()[str(p.id)];
    if (!v || v.a <= 0 || (amount != null && amount >= v.a && K.cliMode(method) === K.cliMode(p.method))) return false;
    var c = v.l[v.l.length - 1][0];
    ui.alert('Paiement déjà versé', cash(v.a) + ' de ce paiement sont déjà versés dans « ' + K.name(str(c.to)) + ' », le ' + U.date(num(c.date)) + '. Annulez d\'abord ce versement dans Comptes de l\'entreprise, puis corrigez le paiement.');
    return true;
  };
  /* Ce qu'il y a sur un compte maintenant (pour prévenir « pas assez d'argent ») ; null si la personne ne voit pas les soldes */
  K.balance = function (id) { return K.sees() && S.cashReady && find(S.accounts, id) ? K.book().bal[id] : null; };
  K.todo = function () { return K.sees() && S.cashReady && K.on() ? K.book().un.length : 0; };

  /* ---------- Écrire ---------- */
  function mvBase(kind, amount, acc, date, note) {
    var now = Date.now();
    return { kind: kind, amount: amount, account: acc, date: date, note: note || '', byUid: S.uid, byName: S.userName, createdAt: now, updatedAt: now, cancelled: false };
  }
  function oneName(n, but) { n = U.norm(n); return S.accounts.some(function (a) { return a.closed !== true && str(a.id) !== but && U.norm(str(a.name)) === n; }); }
  function mobiles() { return C.payMethods().filter(function (m) { return m !== 'Espèces' && K.modeOf(m) !== 'Banque' && m !== 'PI-SPI'; }); }
  /* Les banques connues du pays de l'entreprise (js/banques.js) : on en choisit une, ou « Une autre banque » et on écrit son nom */
  function banks() { var c = window.GTP_PAYS.byFrenchName(G.country()), B = window.GTP_BANQUES; return c && B ? B.of(c[0]) : []; }
  function bankField(name) {
    var l = banks(); if (!l.length) return '';
    return ui.select('Quelle banque ?', name, [['', 'À choisir']].concat(l.map(function (b) { return [b, b, 1]; }), [['+', 'Une autre banque (écrire son nom)']]), '');
  }
  /* La banque choisie remplit le nom du compte ; un nom écrit par la personne n'est jamais remplacé */
  function bankWire(sel, inp) {
    if (!sel || !inp) return;
    var auto = inp.value;
    sel.addEventListener('change', function () {
      var v = sel.value;
      if (inp.value.trim() === '' || inp.value === auto) { inp.value = auto = v === '+' ? '' : v; }
      if (v === '+') inp.focus();
    });
  }
  function putAccount(b, name, kind, mode, amount) {
    var now = Date.now(), ref = G.newRef('accounts'), a = { name: name, kind: kind, mode: mode, hab: [], closed: false, byUid: S.uid, byName: S.userName, createdAt: now, updatedAt: now };
    var m = kind === 'banque' ? 'Banque' : kind === 'especes' ? 'Espèces' : mode;
    if (!K.open(m).length && !(putAccount.seen && putAccount.seen[m])) a.hab = [{ f: 0, t: 0 }];
    if (putAccount.seen) putAccount.seen[m] = 1;
    b.set(ref, a);
    var d = mvBase('depart', amount, ref.id, now, ''); b.set(G.col('cashMoves').doc('d_' + ref.id), d);
    return ref;
  }
  /* Les premiers comptes, d'un seul coup : un nom et l'argent compté pour chacun */
  function firstForm() {
    var many = banks().length ? 4 : 1, i0, l = [['Espèces', 'Caisse', 'especes']].concat(mobiles().map(function (m) { return [m, m, 'mobile']; })); i0 = l.length;
    for (var j = 0; j < many; j++) l.push([j ? 'Autre banque' : 'Banque', banks().length ? '' : 'Banque', 'banque']);
    var h = '<p class="muted">' + esc("Comptez l'argent de chaque compte aujourd'hui. On l'écrit une seule fois : après, l'argent entre par un paiement de client ou par un dépôt. Laissez le montant vide si vous n'avez pas ce compte.") + '</p>' +
      l.map(function (x, i) {
        return '<fieldset class="cpt-f"' + (i > i0 ? ' data-more hidden' : '') + '><legend>' + esc(x[0]) + '</legend>' + (x[2] === 'banque' ? bankField('b' + i) : '') + ui.field('Nom du compte', 'n' + i, x[1], x[2] === 'banque' ? 'Ex. ' + (banks()[0] || 'Banque') : '', { cap: 'words' }) +
          ui.moneyField("Argent dedans aujourd'hui (" + cur() + ')', 'a' + i, 0, C.exMoney(250000)) + '</fieldset>';
      }).join('') + (many > 1 ? '<button type="button" class="link" data-plus>+ Une autre banque</button>' : '');
    var sh = ui.form('Vos comptes', h, 'Enregistrer', function (sh) {
      var got = [], seen = {}, i, n, v;
      for (i = 0; i < l.length; i++) {
        v = sh.val('a' + i); n = sh.val('n' + i);
        if (v === '') { if (i >= i0 && many > 1 && n !== '') { ui.toast('Écrivez le montant de « ' + n + ' » (0 si le compte est vide).'); return false; } continue; }
        if (n === '') { ui.toast('Donnez un nom à chaque compte.'); return false; }
        if (seen[U.norm(n)]) { ui.toast('Deux comptes ont le même nom.'); return false; }
        seen[U.norm(n)] = 1; got.push([n, l[i][2], l[i][2] === 'mobile' ? l[i][0] : '', U.parseMoney(v)]);
      }
      if (!got.length) { ui.toast('Écrivez le montant d\'au moins un compte (0 s\'il est vide).'); return false; }
      var b = G.batch(); putAccount.seen = {};
      got.forEach(function (x) { putAccount(b, x[0], x[1], x[2], x[3]); }); putAccount.seen = null;
      b.commit().catch(G.refused());
      G.audit('Comptes créés', got.map(function (x) { return x[0] + ' ' + cash(x[3]); }).join(' · '));
      ui.toast('Comptes enregistrés');
    });
    if (!sh) return;
    for (var q = i0; q < l.length; q++) bankWire(sh.form.elements['b' + q], sh.form.elements['n' + q]);
    var plus = sh.form.querySelector('[data-plus]');
    if (plus) plus.onclick = function () { var m = sh.form.querySelectorAll('[data-more][hidden]'); if (m.length) m[0].hidden = false; if (m.length <= 1) plus.hidden = true; };
  }
  function editAccount(a) {
    var mob = mobiles(), nm = ui.field('Nom du compte', 'name', a ? str(a.name) : '', 'Ex. Caisse ' + C.exVal(C.X.CITY), { cap: 'words' }), h = a ? nm : '';
    if (!a) h += ui.select("C'est quoi ?", 'kind', kinds(), 'especes') + '<div data-mob hidden>' + ui.select('Quel moyen de paiement ?', 'mode', mob.map(function (m) { return [m, m]; }), mob[0]) + '</div>' +
      '<div data-bank hidden>' + bankField('bank') + '</div>' + nm +
      '<p class="small muted">' + esc("Ce compte commence à 0. Il se remplit par un dépôt.") + '</p>';
    else {
      if (!isHab(a) && a.closed !== true) h += '<label class="check"><input type="checkbox" name="hab"><span>' + esc('Compte habituel : proposé en premier') + '</span></label>';
      if (G.is.owner() && a.closed !== true) h += '<button type="button" class="link" data-corr>' + esc("Le montant n'est pas juste ? Le corriger") + '</button>';
      h += '<button type="button" class="btn ' + (a.closed === true ? 'ghost' : 'rougep') + ' full sous" data-x>' + (a.closed === true ? 'Rouvrir ce compte' : 'Fermer ce compte') + '</button>';
    }
    var sh = ui.form(a ? 'Modifier le compte' : 'Nouveau compte', h, 'Enregistrer', function (sh) {
      var n = sh.val('name'), b = G.batch();
      if (n === '') { ui.toast('Donnez un nom au compte.'); return false; }
      if (oneName(n, a ? str(a.id) : '')) { ui.toast('Un autre compte a déjà ce nom.'); return false; }
      if (!a) {
        var kind = sh.val('kind');
        putAccount(b, n, kind, kind === 'mobile' ? sh.val('mode') : '', 0); b.commit().catch(G.refused());
        G.audit('Compte ajouté', n); ui.toast('Compte ajouté'); return;
      }
      var up = {}, k = 0;
      if (n !== str(a.name)) { up.name = n; k++; }
      if (sh.form.elements.hab && sh.form.elements.hab.checked) { makeHab(b, a, up); k++; }
      if (!k) return;
      up.updatedAt = Date.now(); b.update(G.col('accounts').doc(str(a.id)), up); b.commit().catch(G.refused());
      G.audit('Compte modifié', str(a.name) + (up.name ? ' → ' + n : '') + (up.hab ? ' · ' + 'compte habituel' : '')); ui.toast('Enregistré');
    });
    if (!sh) return;
    var ks = sh.form.elements.kind, mb = sh.form.querySelector('[data-mob]'), x = sh.form.querySelector('[data-x]');
    var bk = sh.form.querySelector('[data-bank]'), nameIn = sh.form.elements.name, HINT = nameIn.placeholder;
    if (ks) ks.onchange = function () {
      mb.hidden = ks.value !== 'mobile'; bk.hidden = ks.value !== 'banque';
      nameIn.placeholder = ks.value === 'banque' ? 'Ex. ' + (banks()[0] || 'Banque') : ks.value === 'mobile' ? 'Ex. ' + (mob[0] || 'Wave') : HINT;
    };
    if (bk) bankWire(sh.form.elements.bank, nameIn);
    if (x) x.onclick = function () { sh.after = function () { if (a.closed === true) reopen(a); else closeAcc(a); }; sh.close(); };
    var cr = sh.form.querySelector('[data-corr]'); if (cr) cr.onclick = function () { sh.after = function () { count(a); }; sh.close(); };
  }
  function endHab(a, now) { return (Array.isArray(a.hab) ? a.hab : []).map(function (h) { return num(h.t) === 0 ? { f: num(h.f), t: now } : { f: num(h.f), t: num(h.t) }; }); }
  function makeHab(b, a, up) {
    var now = Date.now(), m = modeOfAcc(a);
    K.list().forEach(function (o) { if (str(o.id) !== str(a.id) && modeOfAcc(o) === m && (o.hab || []).some(function (h) { return num(h.t) === 0; })) b.update(G.col('accounts').doc(str(o.id)), { hab: endHab(o, now), updatedAt: now }); });
    up.hab = (Array.isArray(a.hab) ? a.hab.map(function (h) { return { f: num(h.f), t: num(h.t) }; }) : []).concat([{ f: now, t: 0 }]);
  }
  /* Un compte se ferme seulement quand il est vide ; rien ne s'efface */
  function closeAcc(a) {
    var id = str(a.id), v = K.book().bal[id];
    if (v !== 0) { ui.alert('Ce compte n\'est pas vide', 'Il reste ' + cash(v) + '. Déposez cette somme dans un autre compte, puis fermez-le.'); return; }
    ui.confirm('Fermer ce compte ?', 'On ne pourra plus le choisir. Son historique reste, et vous pouvez le rouvrir.', 'Fermer ce compte', function () {
      var b = G.batch(), now = Date.now(), hab = isHab(a), up = { closed: true, closedAt: now, updatedAt: now };
      if (hab) up.hab = endHab(a, now);
      b.update(G.col('accounts').doc(id), up);
      var nx = hab ? K.open(modeOfAcc(a)).filter(function (o) { return str(o.id) !== id; })[0] : null;
      if (nx) b.update(G.col('accounts').doc(str(nx.id)), { hab: (nx.hab || []).concat([{ f: now, t: 0 }]), updatedAt: now });
      b.commit().catch(G.refused()); G.audit('Compte fermé', str(a.name));
    }, true);
  }
  function reopen(a) { G.update('accounts', str(a.id), { closed: false }); G.audit('Compte rouvert', str(a.name)); }
  function accOpts(l) { return l.map(function (a) { return [str(a.id), str(a.name), 1]; }); }
  function dateOk(date, ids) {
    var D = starts(), bad = '';
    ids.forEach(function (id) { if (D[id] && date < U.startOfDay(D[id].at)) bad = U.date(D[id].at); });
    if (bad) { ui.alert('Date trop ancienne', "L'argent de départ de ce compte a été compté le " + bad + '. Choisissez ce jour ou un jour après.'); return false; }
    if (C.isClosed(date)) { ui.toast('Ce mois est clôturé : choisissez une autre date.'); return false; }
    if (date > Date.now() + 60000) { ui.toast('Cette date n\'est pas encore arrivée.'); return false; }
    return true;
  }
  /* Pas assez d'argent dans le compte : prévenu une fois, une 2e touche enregistre */
  function enough(sh, id, amount) {
    var v = K.book().bal[id];
    if (amount <= v || sh.sure === id + amount) return true;
    sh.sure = id + amount;
    ui.alert('Pas assez d\'argent dans ce compte', 'Il y a ' + cash(v) + ' dans « ' + K.name(id) + ' ».' + '\n\n' + 'Vérifiez le montant et le compte. Pour enregistrer quand même, touchez encore « Enregistrer ».');
    return false;
  }
  /* Photo du reçu : dans receipts/{id du mouvement}, comme les autres reçus */
  function addPhoto(b, sh, ref, m) { if (!sh.photo) return; m.hasPhoto = true; b.set(G.col('receipts').doc(ref.id), { img: sh.photo, byUid: S.uid, createdAt: Date.now() }); }
  /* Les frais de l'envoi (Wave vers la banque…) : une vraie dépense, sortie du compte où l'argent est entré */
  function addFee(b, fee, acc, date, what) {
    var now = Date.now(), ref = G.newRef('expenses');
    b.set(ref, { category: 'Autre', amount: fee, note: I.t('Frais de versement') + ' : ' + what, date: date, tripId: '', truckId: '', truckPlate: '', driverId: '', fromAdvance: false, account: acc, byUid: S.uid, byName: S.userName, byRole: S.role,
      hasPhoto: false, verified: true, verifiedBy: S.userName, verifiedAt: now, createdAt: now, updatedAt: now });
    return ref.id;
  }
  function kvNow(name, a, z) { return '<div class="kv"><span data-notr>' + esc(name) + '</span><b data-notr dir="ltr">' + esc(U.money(a).replace(/^-/, '− ') + ' → ' + (z < 0 ? '− ' : '') + U.money(Math.abs(z)) + ' ' + cur()) + '</b></div>'; }
  function waiting(B) { return B.pays.filter(function (x) { return x.rest > 0; }).sort(function (a, b) { return a.r.d - b.r.d || a.r.at - b.r.at; }); }
  function sumRest(l) { var n = 0; l.forEach(function (x) { n += x.rest; }); return n; }
  function modesOf(l) { var o = ['Espèces'].concat(mobiles(), ['Chèques']), got = {}; l.forEach(function (x) { got[x.m] = 1; if (o.indexOf(x.m) < 0) o.push(x.m); }); return o.filter(function (m) { return got[m]; }); }

  /* Verser à la banque l'argent des clients qui attend : on choisit les paiements, le compte, la date ; rien d'autre ne le fait sortir du compte de départ */
  function verser(mode, pid) {
    var B = K.book(), W = waiting(B), now = Date.now(), ms = modesOf(W), one = pid && W.filter(function (x) { return x.id === pid; })[0];
    if (!W.length) { ui.alert('Rien à verser', "Aucun paiement de client n'attend son versement."); return; }
    var to = K.open('Banque').concat(K.open().filter(function (a) { return str(a.kind) !== 'banque'; })), bq = K.open('Banque');
    if (!to.length) { ui.alert('Aucun compte ouvert', "Ajoutez d'abord un compte, par exemple votre banque."); return; }
    if (one) mode = one.m;
    if (ms.indexOf(mode) < 0) mode = ms.length === 1 ? ms[0] : '';
    var h = ui.select('Quel argent ?', 'mode', [['', 'À choisir']].concat(ms.map(function (m) { return [m, I.t(m) + ' · ' + cash(sumRest(W.filter(function (x) { return x.m === m; }))), 1]; })), mode) + '<div data-pays></div>' +
      ui.moneyField('Montant versé (' + cur() + ')', 'amount', 0, '0') + ui.select('Dans quel compte il entre', 'to', [['', 'À choisir']].concat(accOpts(to)), bq.length === 1 ? str(bq[0].id) : '') + ui.field('Date', 'date', G.dayValue(now), '', { type: 'date' }) +
      (G.has('depenses') ? ui.moneyField('Frais (facultatif, notés dans Dépenses)', 'fee', 0, '0') : '') + ui.photoPicker('Photo du reçu (facultatif)') + ui.field('Note (facultatif)', 'note', '', 'Ex. bordereau n° 1452', { cap: 'sentences' }) + '<div class="apercu" data-ap hidden></div>';
    var sh = ui.form('Verser à la banque', h, 'Enregistrer le versement', function (sh) {
      var m = sh.val('mode'), t = sh.val('to'), v = U.parseMoney(sh.val('amount')), fee = U.parseMoney(sh.val('fee')), date = G.dayPicked(sh.val('date'), now), L = picked(), tot = sumRest(L), left = v, parts = [], last = 0;
      if (m === '') { ui.toast("Choisissez l'argent à verser."); return false; }
      if (!L.length) { ui.toast('Choisissez au moins un paiement.'); return false; }
      if (v <= 0) { ui.toast('Indiquez le montant.'); return false; }
      if (v > tot) { ui.alert('Montant trop élevé', 'Les paiements choisis font ' + cash(tot) + '. On ne peut pas verser plus.'); return false; }
      if (m === 'Chèques' && v !== tot) { ui.alert('Un chèque se dépose en entier', 'Les chèques choisis font ' + cash(tot) + '. Pour en déposer moins, enlevez un chèque de la liste.'); return false; }
      if (t === '') { ui.toast('Choisissez le compte où il entre.'); return false; }
      if (fee >= v) { ui.toast('Les frais sont plus grands que la somme : vérifiez.'); return false; }
      /* les plus anciens paiements d'abord ; le dernier peut être versé en partie */
      L.forEach(function (x) { if (left <= 0) return; var a = Math.min(left, x.rest); parts.push({ p: x.id, a: a }); left -= a; last = Math.max(last, x.r.d); });
      if (!dateOk(date, [t])) return false;
      if (date < U.startOfDay(last)) { ui.alert('Date trop ancienne', 'Le client a payé le ' + U.date(last) + ' : le versement ne peut pas être avant.'); return false; }
      var b = G.batch(), ref = G.newRef('cashMoves'), w = mvBase('transfert', v, CLI + m, date, sh.val('note')), what = m + ' → ' + K.name(t);
      w.to = t; w.parts = parts;
      if (fee > 0) { w.fee = fee; w.feeExp = addFee(b, fee, t, date, what); }
      addPhoto(b, sh, ref, w); b.set(ref, w); b.commit().catch(G.refused());
      G.audit('Versement des paiements', what + ' · ' + cash(v) + ' · ' + parts.length + (parts.length > 1 ? ' paiements' : ' paiement') + (fee > 0 ? ' · frais ' + cash(fee) : '')); ui.toast('Versement enregistré');
    });
    if (!sh) return;
    ui.photoWire(sh);
    var box = sh.form.querySelector('[data-pays]'), ap = sh.form.querySelector('[data-ap]'), E = sh.form.elements;
    function mine() { return W.filter(function (x) { return x.m === E.mode.value; }); }
    function picked() { var on = {}; [].forEach.call(box.querySelectorAll('input[type=checkbox]:checked'), function (i) { on[i.value] = 1; }); return mine().filter(function (x) { return on[x.id]; }); }
    function put() { var n = sumRest(picked()); E.amount.value = n > 0 ? U.money(n).replace(/\u00a0/g, ' ') : ''; show(); }
    function list() {
      var l = mine().slice().reverse();
      box.innerHTML = !l.length ? '' : '<div class="field"><span>' + esc(l.length > 1 ? 'Paiements à verser : enlevez ceux qui restent' : 'Paiement à verser') + '</span>' + (l.length > 5 ? '<input class="input" type="search" data-vq placeholder="' + esc(I.t('Chercher : nom, montant…')) + '">' : '') + '<div class="vers-l">' + l.map(function (x) {
        return '<label class="check vers" data-vk="' + esc(U.norm([x.r.n, x.r.s, x.rest, U.money(x.rest)].join(' '))) + '"><input type="checkbox" value="' + esc(x.id) + '"' + (!one || x.id === one.id ? ' checked' : '') + '><span class="grow"><b data-notr>' + esc(x.r.n || '—') + '</b><small data-notr>' + esc([U.date(x.r.d), x.r.s].filter(Boolean).join(' · ')) + '</small></span><b data-notr>' + esc(U.money(x.rest)) + '</b></label>';
      }).join('') + '</div></div>';
      I.tree(box); put();
    }
    function show() {
      var v = U.parseMoney(sh.val('amount')), t = sh.val('to'), f = U.parseMoney(sh.val('fee')), id = CLI + E.mode.value;
      ap.hidden = !(v > 0 && t && E.mode.value); if (ap.hidden) return;
      ap.innerHTML = kvNow(K.name(id), B.bal[id] || 0, (B.bal[id] || 0) - v) + kvNow(K.name(t), B.bal[t], B.bal[t] + v - f) + (f > 0 ? '<div class="kv"><span>Frais, dans Dépenses</span><b class="neg" data-notr dir="ltr">− ' + esc(U.money(f) + ' ' + cur()) + '</b></div>' : '<div class="kv"><span>' + esc("Total de l'entreprise") + '</span><b>ne change pas</b></div>');
      I.tree(ap);
    }
    E.mode.addEventListener('change', function () { one = null; list(); });
    box.addEventListener('change', function (e) { if (e.target.type === 'checkbox') put(); });
    box.addEventListener('input', function (e) { if (!e.target.hasAttribute('data-vq')) return; var q = U.norm(e.target.value); [].forEach.call(box.querySelectorAll('[data-vk]'), function (r) { r.hidden = q !== '' && r.getAttribute('data-vk').indexOf(q) < 0; }); });
    sh.form.addEventListener('input', show); E.to.addEventListener('change', show);
    list();
  }
  K.verser = verser;

  /* Faire un dépôt : l'argent dit toujours d'où il vient (un autre compte, les paiements des clients, l'argent du PDG) */
  function deposit(from, to) {
    var l = K.open(), now = Date.now(), own = G.is.owner(), B = K.book(), W = waiting(B);
    if (l.length < 2 && !own && !W.length) { ui.alert('Un seul compte', 'Ajoutez un autre compte pour pouvoir y déposer.'); return; }
    var h = ui.select("D'où vient l'argent ?", 'from', [['', 'À choisir']].concat(accOpts(l), W.length ? [['cli', 'Paiements des clients, à verser']] : [], own ? [['pdg', 'Argent mis par le PDG'], ['autre', "Autre argent (dites d'où il vient)"]] : []), from || '') +
      ui.select('Dans quel compte il entre', 'to', [['', 'À choisir']].concat(accOpts(l)), to || (l.length === 1 ? str(l[0].id) : '')) + ui.moneyField('Montant (' + cur() + ')', 'amount', 0, C.exMoney(200000)) + ui.field('Date', 'date', G.dayValue(now), '', { type: 'date' }) +
      (G.has('depenses') ? '<div data-fee>' + ui.moneyField('Frais (facultatif, notés dans Dépenses)', 'fee', 0, '0') + '</div>' : '') + ui.field('Note (facultatif)', 'note', '', 'Ex. bordereau n° 1452', { cap: 'sentences' }) + ui.photoPicker('Photo du reçu (facultatif)') +
      '<p class="small muted">' + esc("Un paiement de client, une dépense ou un salaire se note à sa place : il entre ou sort tout seul.") + '</p><div class="apercu" data-ap hidden></div>';
    function ext(v) { return v === 'pdg' || v === 'autre'; }
    var sh = ui.form('Faire un dépôt', h, 'Enregistrer le dépôt', function (sh) {
      var a = sh.val('from'), t = sh.val('to'), v = U.parseMoney(sh.val('amount')), n = sh.val('note'), date = G.dayPicked(sh.val('date'), now), x = ext(a), fee = x ? 0 : U.parseMoney(sh.val('fee'));
      if (a === '') { ui.toast("Dites d'où vient l'argent."); return false; }
      if (t === '') { ui.toast('Choisissez le compte où il entre.'); return false; }
      if (a === t) { ui.toast('Choisissez deux comptes différents.'); return false; }
      if (v <= 0) { ui.toast('Indiquez le montant.'); return false; }
      if (x && n.length < 3) { ui.toast(a === 'pdg' ? 'Dites pourquoi.' : "Dites d'où vient l'argent."); return false; }
      if (fee >= v) { ui.toast('Les frais sont plus grands que la somme : vérifiez.'); return false; }
      if (!dateOk(date, x ? [t] : [a, t]) || (!x && !enough(sh, a, v))) return false;
      var b = G.batch(), ref = G.newRef('cashMoves'), m = mvBase(x ? 'apport' : 'transfert', v, x ? t : a, date, n), what = (x ? I.t(a === 'pdg' ? 'Argent mis par le PDG' : 'Autre argent') : K.name(a)) + ' → ' + K.name(t);
      if (x) m.src = a; else m.to = t;
      if (fee > 0) { m.fee = fee; m.feeExp = addFee(b, fee, t, date, what); }
      addPhoto(b, sh, ref, m); b.set(ref, m); b.commit().catch(G.refused());
      G.audit('Dépôt', what + ' · ' + cash(v) + (n ? ' · ' + n : '')); ui.toast('Dépôt enregistré');
    });
    if (!sh) return;
    ui.photoWire(sh);
    var E = sh.form.elements, ap = sh.form.querySelector('[data-ap]'), fb = sh.form.querySelector('[data-fee]'), lab = E.note.parentNode.querySelector('span');
    function show() {
      var a = E.from.value, t = E.to.value, v = U.parseMoney(sh.val('amount')), x = ext(a), f = x ? 0 : U.parseMoney(sh.val('fee'));
      if (fb) fb.hidden = x;
      lab.textContent = I.t(a === 'pdg' ? 'Pourquoi (obligatoire)' : a === 'autre' ? "D'où vient cet argent (obligatoire)" : 'Note (facultatif)');
      E.note.placeholder = I.t(a === 'pdg' ? 'Ex. argent mis pour les réparations' : a === 'autre' ? 'Ex. compte oublié au premier comptage' : 'Ex. bordereau n° 1452');
      ap.hidden = !(v > 0 && a && t && a !== t); if (ap.hidden) return;
      ap.innerHTML = (x ? '' : kvNow(K.name(a), B.bal[a], B.bal[a] - v)) + kvNow(K.name(t), B.bal[t], B.bal[t] + v - f) + (f > 0 ? '<div class="kv"><span>Frais, dans Dépenses</span><b class="neg" data-notr dir="ltr">− ' + esc(U.money(f) + ' ' + cur()) + '</b></div>' : '') +
        (!x && !f ? '<div class="kv"><span>' + esc("Total de l'entreprise") + '</span><b>ne change pas</b></div>' : '');
      I.tree(ap);
    }
    E.from.addEventListener('change', function () { if (E.from.value === 'cli') { sh.after = function () { verser('', ''); }; sh.close(); return; } show(); });
    E.to.addEventListener('change', show); sh.form.addEventListener('input', show); show();
  }
  /* Retirer de l'argent de l'entreprise : le motif est obligatoire */
  function takeOut(id) {
    var l = K.open(), now = Date.now();
    var h = ui.select("De quel compte sort l'argent", 'acc', [['', 'À choisir']].concat(accOpts(l)), id || (l.length === 1 ? str(l[0].id) : '')) +
      ui.moneyField('Montant (' + cur() + ')', 'amount', 0, C.exMoney(200000)) + ui.field('Pourquoi (obligatoire)', 'note', '', 'Ex. pris par le PDG', { cap: 'sentences' }) + ui.field('Date', 'date', G.dayValue(now), '', { type: 'date' }) +
      '<p class="small muted">' + esc("Pour mettre cet argent dans un autre compte, touchez plutôt « Faire un dépôt ». Une dépense ou un salaire se note à sa place.") + '</p>';
    ui.form("Retirer de l'argent", h, 'Enregistrer', function (sh) {
      var a = sh.val('acc'), v = U.parseMoney(sh.val('amount')), n = sh.val('note'), date = G.dayPicked(sh.val('date'), now);
      if (a === '') { ui.toast('Choisissez le compte.'); return false; }
      if (v <= 0) { ui.toast('Indiquez le montant.'); return false; }
      if (n.length < 3) { ui.toast('Dites pourquoi.'); return false; }
      if (!dateOk(date, [a]) || !enough(sh, a, v)) return false;
      G.save('cashMoves', null, mvBase('retrait', v, a, date, n)); G.audit('Argent retiré', K.name(a) + ' · ' + cash(v) + ' · ' + n); ui.toast('Enregistré');
    });
  }
  /* Corriger le montant (« Compter l'argent » jusqu'à la v68) : la différence est notée avec un motif, jamais cachée. L'argent se compte une seule fois,
     à la création des comptes ; ensuite la touche n'est plus sur la page, seulement dans « Modifier le compte », pour le PDG (v69) */
  function count(a) {
    var id = str(a.id), B = K.book(), v = B.bal[id];
    /* sur le même téléphone ou dans la même caisse, il y a aussi l'argent des clients pas encore versé : il se compte avec */
    var w = isHab(a) && str(a.kind) !== 'banque' ? B.bal[CLI + modeOfAcc(a)] || 0 : 0, all = v + w;
    var h = (w ? ui.kv('Dans ce compte', cash(v)) + ui.kv('Paiements des clients, pas encore versés', cash(w)) : '') + ui.kv(w ? 'Vous devez trouver en tout' : 'Le logiciel dit', cash(all), { bold: true }) + ui.moneyField("Argent que vous avez vraiment (" + cur() + ')', 'amount', 0, U.money(Math.max(0, all))) + '<p class="fort" data-diff></p>' +
      '<div data-why hidden>' + ui.field("D'où vient la différence ? (obligatoire)", 'note', '', 'Ex. dépense oubliée, monnaie perdue', { cap: 'sentences' }) + '</div>';
    var sh = ui.form('Corriger le montant', h, 'Enregistrer', function (sh) {
      if (sh.val('amount') === '') { ui.toast("Écrivez l'argent que vous avez compté."); return false; }
      var d = U.parseMoney(sh.val('amount')) - all, n = sh.val('note');
      if (d === 0) { G.audit('Compte vérifié', str(a.name) + ' · ' + cash(all)); ui.toast('Le compte est juste.'); return; }
      if (n.length < 3) { ui.toast("Dites d'où vient la différence."); return false; }
      G.save('cashMoves', null, mvBase('ecart', d, id, Date.now(), n)); G.audit('Différence au comptage', str(a.name) + ' · ' + signed(d) + ' ' + cur() + ' · ' + n); ui.toast('Enregistré');
    });
    if (!sh) return;
    var out = sh.body.querySelector('[data-diff]'), why = sh.body.querySelector('[data-why]');
    sh.form.addEventListener('input', function () {
      var t = sh.val('amount'), d = U.parseMoney(t) - all; why.hidden = t === '' || d === 0;
      out.style.color = d === 0 ? GREEN : RED; out.textContent = t === '' ? '' : d === 0 ? I.t('Le compte est juste.') : I.t(d < 0 ? 'Il manque' : 'Il y a en plus') + ' ' + cash(Math.abs(d));
    });
  }
  /* Choisir le compte d'une fiche après coup */
  /* Juste après « Valider » : si cette fiche n'a pas encore de compte, on le demande (v46) */
  K.askAcc = function (k, title) {
    if (!K.on() || !K.sees() || !S.cashReady || G.is.viewer()) return;
    var r = K.book().un.filter(function (x) { return x.k === k; })[0]; if (r) setAcc(r, title);
  };
  function setAcc(r, title) {
    if (C.isClosed(r.d)) { ui.alert('Mois clôturé', 'Ce mois est clôturé : le compte ne change plus.'); return; }
    ui.choose(title || 'Quel compte ?', K.open().map(function (a) { return { label: str(a.name), sub: I.t(KIND_N[str(a.kind)] || ''), value: str(a.id), on: str(a.id) === r.acc }; }), function (id) {
      if (id === r.acc) return;
      if (G.is.locked()) { G.lockedAlert(); return; }
      var m = mvBase('range', 0, id, Date.now(), ''); m.ref = r.k; m.was = r.base;
      G.col('cashMoves').doc('r_' + r.k).set(m).catch(G.refused());
      G.audit('Compte choisi', (r.n || r.g) + ' · ' + cash(Math.abs(r.a)) + ' · ' + (r.acc ? K.name(r.acc) + ' → ' : '') + K.name(id)); ui.toast('Rangé');
    });
  }

  /* ---------- Les lignes ---------- */
  function goneRows(id) {
    return S.cCash.filter(function (m) { return str(m.kind) !== 'range' && (!id || str(m.account) === id || str(m.to) === id); }).map(function (m) {
      var k = str(m.kind);
      return { k: 'x_' + str(m.id), x: m, a: k === 'transfert' && id && str(m.to) !== id ? -num(m.amount) : k === 'retrait' ? -num(m.amount) : num(m.amount), at: num(m.createdAt), d: num(m.date), acc: str(m.account), cm: str(m.id),
        n: k === 'transfert' ? K.name(str(m.account)) + ' → ' + K.name(str(m.to)) : k === 'apport' ? (str(m.src) === 'pdg' ? 'Argent mis par le PDG' : 'Argent ajouté') : k === 'retrait' ? 'Argent retiré' : 'Différence au comptage', nt: k === 'transfert', s: str(m.cancelReason), g: 'Annulé', ic: 'delete', by: str(m.cancelledBy), mv: m };
    });
  }
  function row(r, withAcc) {
    var col = r.x ? GREY : r.a > 0 ? GREEN : RED, bits = [U.date(r.d)];
    if (r.x || (!r.ec && r.g !== r.n && !(r.cli && withAcc))) bits.push(I.t(r.g));
    if (withAcc && r.acc && !r.tr) bits.push(K.name(r.acc));
    var t = r.nt ? r.n : I.t(r.n);
    return '<button type="button" class="item' + (r.x ? ' annule' : '') + '" data-act="mv" data-arg="' + esc(r.k) + '" data-k="' + esc([t, r.s, bits.join(' '), U.money(Math.abs(r.a)), Math.abs(r.a), r.by].join(' ')) + '">' + ui.badge(r.ic, col, ui.tint(col, 0.88), 36) +
      '<span class="grow"><b data-notr' + (r.x ? ' class="barree"' : '') + '>' + esc(t || I.t(r.g)) + '</b><span data-notr>' + esc(bits.join(' · ')) + '</span>' + (r.s ? '<span data-notr' + (r.x ? ' class="neg"' : '') + '>' + esc(r.s) + '</span>' : '') + '</span>' +
      '<span class="val' + (r.x ? ' barree' : r.tr && withAcc ? '' : r.a > 0 ? ' pos' : ' neg') + '">' + esc(r.tr && withAcc ? U.money(Math.abs(r.a)) : signed(r.a)) + '</span>' + IC('chevron', 18, 'chev') + '</button>';
  }
  /* La trace d'un paiement de client, la plus récente en haut : versé (où, quand, par qui, reçu), payé par le client */
  function trace(x) {
    var h = '';
    x.l.slice().sort(function (a, b) { return num(b[0].createdAt) - num(a[0].createdAt); }).forEach(function (y) {
      var c = y[0];
      h += '<div class="trace">' + ui.badge('bank', BLUE, BLUE_BG, 32) + '<span class="grow"><b data-notr>' + esc(I.t('Versé') + ' : ' + K.name(str(c.to)) + ', ' + cash(y[1])) + '</b><small data-notr>' + esc([U.date(num(c.date)), I.t('noté le') + ' ' + U.dateTime(num(c.createdAt)), str(c.byName), str(c.note)].filter(Boolean).join(' · ')) + '</small>' +
        (c.hasPhoto ? '<button type="button" class="link" data-ph="' + esc(str(c.id)) + '">Voir le reçu</button>' : '') + '</span></div>';
    });
    var p = find(S.payments, x.id), t = p ? find(S.trips, str(p.tripId)) : null;
    h += '<div class="trace">' + ui.badge('money', GREEN, '#ECFDF5', 32) + '<span class="grow"><b data-notr>' + esc(I.t('Payé par le client') + ' : ' + I.t(x.m) + ', ' + cash(x.r.a)) + '</b><small data-notr>' + esc([U.date(x.r.d), x.r.by, t && str(t.invoiceNo), p && str(p.note)].filter(Boolean).join(' · ')) + '</small></span></div>';
    return '<div class="lh cat-t"><b>' + esc("La trace de cet argent") + '</b></div>' + h;
  }
  function openMv(r) {
    var x = r.cli ? K.book().pays.filter(function (y) { return y.id === r.pid; })[0] : null, m = r.mv, ve = m && isCli(m.account), can = !G.is.viewer();
    var h = '<div class="dt-top"><small>' + esc(r.g) + '</small><div class="dt-v" style="color:' + (r.x ? GREY : r.tr ? BLUE : r.a > 0 ? GREEN : RED) + '">' + esc((r.tr ? U.money(Math.abs(r.a)) : signed(r.a)) + ' ' + cur()) + '</div></div>';
    h += '<div class="kv"><span>' + (r.tr || ve ? 'De → vers' : 'Nom') + '</span><b' + (r.nt ? ' data-notr' : '') + '>' + esc(r.n || '—') + '</b></div>' + ui.kv('Date', U.date(r.d));
    if (!r.tr && !x) h += '<div class="kv"><span>Compte</span><b' + (r.acc ? ' data-notr' : ' style="color:' + RED + '"') + '>' + esc(r.acc ? K.name(r.acc) : 'À ranger') + '</b></div>';
    if (x) h += ui.kv('Versé', cash(x.v), { color: x.v ? GREEN : '' }) + ui.kv('Attend encore son versement', cash(x.rest), { color: x.rest > 0 ? ORANGE : x.rest < 0 ? RED : '', bold: true });
    else if (r.mode) h += ui.kv('Mode', r.mode);
    if (m && num(m.fee) > 0) h += ui.kv('Frais, dans Dépenses', cash(num(m.fee)));
    if (r.s) h += '<div class="kv"><span>' + (r.x ? 'Motif' : 'Détail') + '</span><b data-notr>' + esc(r.s) + '</b></div>';
    if (r.by && !x) h += '<div class="kv"><span>' + (r.x ? 'Annulé par' : 'Saisi par') + '</span><b data-notr>' + esc(r.by) + '</b></div>';
    if (m && !r.x) h += ui.kv('Noté le', U.dateTime(num(m.createdAt)));
    if (x) h += trace(x);
    if (ve && Array.isArray(m.parts) && m.parts.length) h += '<div class="lh cat-t"><b>Paiements versés</b></div>' + m.parts.slice().reverse().map(function (y) {
      var p = find(S.payments, str(y.p)) || find(S.cPayments, str(y.p)), c = p && find(S.clients, str(p.clientId)), t = p && find(S.trips, str(p.tripId));
      return '<div class="kv"><span data-notr>' + esc([p ? U.date(num(p.date)) : '', c ? str(c.name) : p ? str(p.clientName) : '', t ? C.route(t) : ''].filter(Boolean).join(' · ') + (p && p.cancelled === true ? ' (' + I.t('Annulé') + ')' : '')) + '</span><b data-notr>' + esc(cash(num(y.a))) + '</b></div>';
    }).join('');
    var b = [];
    if (x && x.rest > 0 && can) b.push('<button type="button" class="btn" data-b="vers">Verser à la banque</button>');
    if (!r.cm && !x && can && K.open().length) b.push('<button type="button" class="btn" data-b="acc">' + (r.acc ? 'Changer de compte' : 'Choisir le compte') + '</button>');
    if (m && m.hasPhoto) b.push('<button type="button" class="btn ghost" data-ph="' + esc(r.cm) + '">Voir le reçu</button>');
    if (r.go) b.push('<button type="button" class="btn ghost" data-b="go">Ouvrir la fiche</button>');
    if (r.cm && !r.x && G.has('supprimer') && !C.isClosed(r.d)) b.push('<button type="button" class="btn rougep" data-b="no">' + (ve ? 'Annuler ce versement' : 'Annuler ce mouvement') + '</button>');
    if (r.x && G.has('supprimer') && !C.isClosed(r.d) && Date.now() - num(r.x.cancelledAt) < C.TRASH_DAYS * U.DAY) b.push('<button type="button" class="btn ghost" data-b="yes">Rétablir</button>');
    var sh = ui.sheet(x ? 'Paiement d\'un client' : ve ? 'Versement' : 'Mouvement', h + (b.length ? '<div class="' + (b.length > 1 ? 'row2' : '') + ' sous">' + b.join('') + '</div>' : ''));
    sh.body.addEventListener('click', function (e) {
      var ph = e.target.closest('[data-ph]'); if (ph) { ui.photoView(ph.getAttribute('data-ph')); return; }
      var y = e.target.closest('[data-b]'); if (!y) return;
      var w = y.getAttribute('data-b');
      sh.after = function () {
        if (w === 'acc') setAcc(r);
        else if (w === 'vers') verser('', r.pid);
        else if (w === 'go') G.go(r.go);
        else if (G.is.locked()) G.lockedAlert();
        else if (w === 'yes') backMv(r);
        else ui.askReason(ve ? 'Annuler ce versement ?' : 'Annuler ce mouvement ?', r.n + ' · ' + cash(Math.abs(r.a)), function (why) { offMv(r, why); });
      };
      sh.close();
    });
  }
  /* Annuler un mouvement : ses frais s'annulent avec lui ; un versement annulé remet les paiements en attente */
  function offMv(r, why) {
    var b = G.batch(), m = r.mv || {}, fee = str(m.feeExp), e = fee && find(S.expenses, fee);
    b.update(G.col('cashMoves').doc(r.cm), G.cancelFields(why, ''));
    if (e && G.has('depenses')) b.update(G.col('expenses').doc(fee), G.cancelFields(why, r.cm));
    b.commit().catch(G.refused()); G.audit('Mouvement annulé', r.n + ' · ' + cash(Math.abs(r.a)) + ' · motif : ' + why);
  }
  /* Rétablir : jamais si ses paiements ont été versés une autre fois, annulés ou baissés entre-temps */
  function backMv(r) {
    var m = r.mv || {}, V = versedMap(), bad = false, fee = str(m.feeExp), e = fee && find(S.cExpenses, fee);
    if (isCli(m.account)) (m.parts || []).forEach(function (y) { var p = find(S.payments, str(y.p)); if (!p || num(p.amount) - (V[str(y.p)] || { a: 0 }).a < num(y.a)) bad = true; });
    if (bad) { ui.alert('Ce versement ne peut pas revenir', "Un de ses paiements a été versé une autre fois, ou annulé. Notez un nouveau versement."); return; }
    var b = G.batch(); b.update(G.col('cashMoves').doc(r.cm), G.restoreFields());
    if (e && str(e.cancelGroup) === r.cm) b.update(G.col('expenses').doc(fee), G.restoreFields());
    b.commit().catch(G.refused()); G.audit('Saisie rétablie', r.n + ' · ' + cash(Math.abs(r.a)));
  }
  function wireRows(ctx, l) { ctx.on('mv', function (a) { var k = a.getAttribute('data-arg'), r = l.filter(function (x) { return x.k === k; })[0]; if (r) openMv(r); }); }
  var per = 4, shown = 60;
  function perBox() { return ui.filters([['Période', ui.chips(ui.PERIODS, per, 'cptPer')]]); }
  function pack(ctx, l, withAcc, th) {
    var s = ui.since(per), k = l.filter(function (r) { return s === 0 || r.d >= s; });
    ctx.on('cptPer', function (a) { per = +a.getAttribute('data-arg'); shown = 60; G.refresh(); });
    ctx.on('cptMore', function () { shown += 200; G.refresh(); });
    wireRows(ctx, l);
    var part = k.slice(0, shown);
    return ui.search('Chercher : nom, montant, compte…', part.length) + perBox() + (part.length ? ui.box(part.map(function (r) { return row(r, withAcc); }), th) : '<div class="card"><p class="muted">Aucun mouvement sur cette période.</p></div>') +
      (k.length > shown ? ui.link('Afficher plus', 'cptMore') : '');
  }
  /* Les dépenses de plus de 12 mois ne sont lues que si un compte est parti avant */
  function needOld(B) { if (B.start && B.start < G.historyCutoff() && !S.fullHistory) G.loadFullHistory(); }
  function monthOf(l, f) { var s = ui.since(2), n = 0; l.forEach(function (r) { if (r.d >= s) n += f(r); }); return n; }
  var LOAD = '<div class="card"><p class="muted">Chargement…</p></div>';
  function noRight(ctx) { ctx.head({ title: "Comptes de l'entreprise" }); return '<div class="card"><p>' + esc("Seuls le PDG et les personnes qui ont la comptabilité voient l'argent de l'entreprise.") + '</p></div>'; }

  /* ---------- La page « Comptes de l'entreprise » ---------- */
  function modeIcon(m) { return m === 'Espèces' ? 'money' : m === 'Chèques' ? 'doc' : 'phone_'; }
  function tile(at, icon, c, name, v, nt, ed) {   /* ed : un compte qu'on peut modifier */
    return '<button type="button" class="tuile" ' + at + '>' + ui.badge(icon, c, ui.tint(c, 0.86), 38) + '<span class="grow"><small' + (nt ? ' data-notr' : '') + '>' + esc(name) + '</small><b' + (v < 0 ? ' style="color:' + RED + '"' : '') + '>' + esc((v < 0 ? '− ' : '') + U.money(Math.abs(v))) + '</b><i>' + (ed ? 'Voir ou modifier ›' : 'Voir le détail ›') + '</i></span></button>';
  }
  function modesAll(B) {   /* les cases du compte de départ : espèces, chaque moyen de l'entreprise, chèques, et ceux qui ont déjà reçu de l'argent */
    var o = ['Espèces'].concat(mobiles(), ['Chèques']); B.pays.forEach(function (x) { if (o.indexOf(x.m) < 0) o.push(x.m); }); return o;
  }
  /* Un paiement annulé ou baissé après son versement : on montre le versement à corriger */
  function badNotice(ctx, B) {
    if (!B.bad.length) return '';
    var c = B.bad[0].l[0] && B.bad[0].l[0][0]; if (!c) return '';
    ctx.on('cptBad', function () { var r = B.mv.filter(function (x) { return x.k === 'cash_' + str(c.id) + '_a'; })[0]; if (r) openMv(r); });
    return ui.notice('warning', "Un paiement a été annulé ou changé après son versement : annulez ce versement, puis notez-le de nouveau.", 'Voir', 'data-act="cptBad"', 'rouge');
  }
  G.views.comptes = function (ctx) {
    if (!K.sees()) return noRight(ctx);
    var can = !G.is.viewer(), L = K.list();
    ctx.on('cptNew', function () { editAccount(null); }); ctx.on('cptFirst', firstForm); ctx.on('cptDep', function () { deposit('', ''); }); ctx.on('cptOut', function () { takeOut(''); }); ctx.on('cptVers', function () { verser(cliM, ''); });
    if (!L.length) {
      ctx.head({ title: "Comptes de l'entreprise", sub: "Où est l'argent" });
      return '<div class="card"><b class="gros3">' + esc("Où est l'argent de l'entreprise ?") + '</b><p>' + esc("Dites une seule fois combien il y a dans la caisse, sur le téléphone et à la banque. Après, l'argent entre seulement par un paiement de client ou par un dépôt, et chaque mouvement garde sa trace.") + '</p>' +
        '<p class="small muted">' + esc("Chaque entreprise ajoute les comptes qu'elle veut : une caisse par ville, plusieurs banques…") + '</p>' + (can ? '<button type="button" class="btn full sous" data-act="cptFirst">Compter mon argent et créer mes comptes</button>' : '') + '</div>';
    }
    if (!S.cashReady) { ctx.head({ title: "Comptes de l'entreprise" }); return LOAD; }
    if (ctx.arg === 'ranger') return toSort(ctx);
    if (ctx.arg === 'clients' || ctx.arg.indexOf('clients/') === 0) return cliPage(ctx, can);
    cliM = '';
    var B = K.book(); needOld(B);
    var op = L.filter(function (a) { return a.closed !== true; }), cl = L.filter(function (a) { return a.closed === true; }), MD = modesAll(B);
    ctx.head({ title: "Comptes de l'entreprise", sub: op.length + (op.length > 1 ? ' comptes' : ' compte'), action: can ? { label: '+ Nouveau compte', act: 'cptNew' } : null });
    var h = badNotice(ctx, B);
    if (B.un.length) h += ui.notice('money', B.un.length + (B.un.length > 1 ? ' sommes à ranger dans un compte' : ' somme à ranger dans un compte'), 'Ranger', 'data-go="comptes/ranger"', 'rouge');
    B.neg.forEach(function (id) { h += ui.notice('warning', '« ' + K.name(id) + ' » : ' + cash(B.bal[id]) + '. ' + I.t("Une entrée manque, ou une sortie est dans le mauvais compte."), 'Voir', 'data-go="compte/' + esc(id) + '"', 'rouge'); });
    var real = B.mv.filter(function (r) { return !r.tr && !r.ec; }), inM = monthOf(real, function (r) { return r.a > 0 ? r.a : 0; }), outM = monthOf(real, function (r) { return r.a < 0 ? -r.a : 0; });
    h += ui.band([["Argent de l'entreprise · " + cur(), (B.total < 0 ? '− ' : '') + U.money(Math.abs(B.total)), B.total < 0 ? '#FCA5A5' : '', 't'], ['Entré ce mois · ' + cur(), U.money(inM), '#86EFAC', 'in'], ['Sorti ce mois · ' + cur(), U.money(outM), '#FCA5A5', 'out']]);
    ctx.on('stat', function (a) {
      var k = a.getAttribute('data-arg');
      if (k === 't') {
        ui.detail("Argent de l'entreprise", cash(B.total), B.total < 0 ? RED : GREEN, [[I.t('Paiements des clients') + ' (' + I.t('pas encore versés') + ')', cash(B.cli), B.cli < 0 ? RED : ORANGE, 'comptes/clients']].concat(L.map(function (x) { var v = B.bal[str(x.id)]; return [str(x.name), cash(v), v < 0 ? RED : '', 'compte/' + str(x.id)]; })), "L'argent de chaque compte maintenant.");
        return;
      }
      if (k === 'ail') { var W = withDrivers(); ui.detail('Chez les chauffeurs', cash(W.n), '', W.l, "Les frais de voyage remis et pas encore réglés, moins ce qui est déjà dépensé."); return; }
      var out = k === 'out';
      ui.detail(out ? 'Sorti' : 'Entré', cash(out ? outM : inM), out ? RED : GREEN, real.filter(function (r) { return out ? r.a < 0 : r.a > 0; }).map(function (r) { return [U.date(r.d) + ' · ' + (r.nt ? r.n : I.t(r.n)), cash(Math.abs(r.a)), out ? RED : GREEN, r.go || 'compte/' + r.acc, r.g, Math.abs(r.a), r.d]; }),
        out ? "Tout l'argent sorti des comptes." : "Tout l'argent entré dans les comptes.", { per: 1, per0: 2, gtr: 1 });
    });
    /* 1) le compte de départ : ce que les clients ont payé et qui n'est pas encore versé */
    h += '<section class="card cpt-b"><button type="button" class="cpt-t" data-go="comptes/clients"><span class="grow"><b>Paiements des clients</b><small>Pas encore versés à la banque</small></span><b class="cpt-n" style="color:' + (B.cli < 0 ? RED : ORANGE) + '">' + esc(cash(B.cli)) + '</b>' + IC('chevron', 18, 'chev') + '</button><div class="tuiles cpt">' +
      MD.map(function (m) { var c = m === 'Espèces' ? GREEN : m === 'Chèques' ? '#0F766E' : '#7C3AED'; return tile('data-go="comptes/clients/' + esc(encodeURIComponent(m)) + '"', modeIcon(m), c, m, B.bal[CLI + m] || 0); }).join('') + '</div>' +
      (can && B.cli > 0 ? '<button type="button" class="btn full sous" data-act="cptVers">Verser à la banque</button>' : '') + '</section>';
    /* 2) les comptes de l'entreprise */
    h += '<section class="card cpt-b"><div class="cpt-t"><span class="grow"><b>' + esc("Comptes de l'entreprise") + '</b><small>' + esc("Banque, caisse… : l'argent déjà versé ou déposé") + '</small></span><b class="cpt-n" style="color:' + (B.co < 0 ? RED : GREEN) + '">' + esc(cash(B.co)) + '</b></div><div class="tuiles cpt">' + op.map(function (a) {
      return tile('data-go="compte/' + esc(str(a.id)) + '"', KIND_I[str(a.kind)] || 'money', KIND_C[str(a.kind)] || BLUE, str(a.name), B.bal[str(a.id)], 1, can);
    }).join('') + '</div>' + (can ? '<div class="row2 sous"><button type="button" class="btn" data-act="cptDep">Faire un dépôt</button><button type="button" class="btn ghost" data-act="cptOut">' + esc("Retirer de l'argent") + '</button></div>' : '') + '</section>';
    var stn = 0; S.stations.forEach(function (s) { stn += C.stationBalance(str(s.id))[2]; });
    var wd = withDrivers();
    if (stn || wd.n) h += '<div class="lh cat-t"><b>' + esc('Encore ailleurs (pas compté dans le total)') + '</b></div><div class="tuiles cpt">' + tile('data-go="stations"', 'fuel', '#2563EB', 'Dans les stations', stn) + tile('data-act="stat" data-arg="ail"', 'person', ORANGE, 'Chez les chauffeurs', wd.n) + '</div>';
    h += '<div class="lh cat-t"><b>Mouvements</b></div>' + pack(ctx, dedup(B.mv).concat(goneRows('')).sort(function (a, b) { return U.startOfDay(b.d) - U.startOfDay(a.d) || b.at - a.at; }), true, ui.th('Nom', 'Date, genre et compte', { badge: 36, val: 'Montant' }));
    h += ui.section('Vérification du calcul', 'check', B.ok && !B.un.length ? GREEN : RED, ui.kv('Argent de départ', cash(B.d0)) + ui.kv('Tout ce qui est entré', '+' + U.money(B.inn) + ' ' + cur(), { color: GREEN }) + ui.kv('Tout ce qui est sorti', '− ' + U.money(B.out) + ' ' + cur(), { color: RED }) +
      (B.ec ? ui.kv('Différences au comptage', signed(B.ec) + ' ' + cur()) : '') + ui.kv('Paiements des clients, pas encore versés', cash(B.cli)) + ui.kv(L.length > 1 ? 'Total des ' + L.length + ' comptes' : 'Total du compte', cash(B.co)) + ui.kv('En tout', cash(B.total), { bold: true }) +
      (!B.ok ? ui.note('Le total ne tombe pas juste : prévenez l\'assistance.', RED, true) : B.un.length ? ui.note(B.un.length + (B.un.length > 1 ? ' sommes ne sont pas encore dans un compte : rangez-les pour avoir le vrai total.' : ' somme n\'est pas encore dans un compte : rangez-la pour avoir le vrai total.'), RED, true) : ui.note('✓ Calcul vérifié', GREEN, true)));
    if (cl.length) h += ui.section('Comptes fermés', 'history', GREY, cl.map(function (a) { return ui.kv(str(a.name), cash(B.bal[str(a.id)]), { go: 'compte/' + str(a.id) }); }).join(''));
    return h;
  };
  /* La page « Paiements des clients » : chaque paiement et sa trace, jusqu'à la banque */
  var cliE = 0, cliM = '';
  function cliPage(ctx, can) {
    var B = K.book(), MD = modesAll(B); needOld(B);
    cliM = ctx.arg === 'clients' ? '' : ctx.arg.slice(8);
    ctx.head({ title: 'Paiements des clients', sub: 'Pas encore versés à la banque', action: can && B.cli > 0 ? { label: 'Verser à la banque', act: 'cptVers' } : null });
    var all = B.pays.filter(function (x) { return cliM === '' || x.m === cliM; }).sort(function (a, b) { return U.startOfDay(b.r.d) - U.startOfDay(a.r.d) || b.r.at - a.r.at; });
    var ve = B.mv.filter(function (r) { return r.tr && /_a$/.test(r.k) && isCli(r.acc) && (cliM === '' || r.acc === CLI + cliM); }), s = ui.since(per), wait = 0;
    all.forEach(function (x) { wait += x.rest; });
    var inM = monthOf(all.map(function (x) { return x.r; }), function (r) { return r.a; }), veM = monthOf(ve, function (r) { return -r.a; });
    ctx.on('stat', function (a) {
      var k = a.getAttribute('data-arg');
      if (k === 'w') ui.detail('À verser à la banque', cash(wait), ORANGE, all.filter(function (x) { return x.rest !== 0; }).map(function (x) { return [U.date(x.r.d) + ' · ' + x.r.n, cash(x.rest), ORANGE, x.r.go, x.m, x.rest, x.r.d]; }), 'Ce que les clients ont payé et qui attend encore son versement.', { gtr: 1 });
      else if (k === 'in') ui.detail('Reçu des clients', cash(inM), GREEN, all.map(function (x) { return [U.date(x.r.d) + ' · ' + x.r.n, cash(x.r.a), GREEN, x.r.go, x.m, x.r.a, x.r.d]; }), 'Sans les virements et les cartes : ils sont déjà à la banque.', { per: 1, per0: 2, gtr: 1 });
      else ui.detail('Versé', cash(veM), BLUE, ve.map(function (r) { return [U.date(r.d) + ' · ' + K.name(str(r.mv.to)), cash(-r.a), BLUE, 'compte/' + str(r.mv.to), str(r.acc).slice(CLI.length), -r.a, r.d]; }), '', { per: 1, per0: 2, gtr: 1 });
    });
    var h = badNotice(ctx, B) + ui.band([['À verser · ' + cur(), (wait < 0 ? '− ' : '') + U.money(Math.abs(wait)), '#FCD34D', 'w'], ['Reçu ce mois · ' + cur(), U.money(inM), '#86EFAC', 'in'], ['Versé ce mois · ' + cur(), U.money(veM), '', 've']]);
    var l = all.filter(function (x) { return (s === 0 || x.r.d >= s) && (cliE === 2 || (cliE === 0 ? x.rest !== 0 : x.v > 0)); }), part = l.slice(0, shown);
    ctx.on('cptPer', function (a) { per = +a.getAttribute('data-arg'); shown = 60; G.refresh(); }); ctx.on('cptMore', function () { shown += 200; G.refresh(); });
    ctx.on('cptE', function (a) { cliE = +a.getAttribute('data-arg'); shown = 60; G.refresh(); });
    ctx.on('cptM', function (a) { var i = +a.getAttribute('data-arg'); shown = 60; G.go('comptes/clients' + (i ? '/' + encodeURIComponent(MD[i - 1]) : ''), true); });
    ctx.on('mv', function (a) { var k = a.getAttribute('data-arg'), x = all.filter(function (y) { return y.r.k === k; })[0]; if (x) openMv(x.r); });
    h += ui.search('Chercher : client, trajet, montant…', part.length) + ui.filters([['État', ui.chips(['À verser', 'Versés', 'Tous'], cliE, 'cptE')], ['Moyen', ui.chips(['Tous'].concat(MD), MD.indexOf(cliM) + 1, 'cptM')], ['Période', ui.chips(ui.PERIODS, per, 'cptPer')]]);
    if (!part.length) return h + '<div class="card"><p class="muted">' + esc(cliE === 0 ? 'Rien à verser : tout est déjà à la banque.' : 'Aucun paiement sur cette période.') + '</p></div>';
    return h + ui.box(part.map(function (x) {
      var last = x.l.length ? x.l[x.l.length - 1][0] : null, part1 = x.v > 0 && x.rest > 0, c = x.rest === 0 ? GREEN : x.rest < 0 ? RED : ORANGE, bits = [U.date(x.r.d), I.t(x.m)];
      if (last) bits.push(I.t('versé le') + ' ' + U.date(num(last.date)) + ' → ' + K.name(str(last.to)));
      return '<button type="button" class="item" data-act="mv" data-arg="' + esc(x.r.k) + '" data-k="' + esc([x.r.n, x.r.s, bits.join(' '), U.money(x.r.a), x.r.a].join(' ')) + '">' + ui.badge(modeIcon(x.m), c, ui.tint(c, 0.88), 36) + '<span class="grow"><b data-notr>' + esc(x.r.n || '—') + '</b><span data-notr>' + esc(bits.join(' · ')) + '</span>' + (x.r.s ? '<span data-notr>' + esc(x.r.s) + '</span>' : '') + '</span>' +
        '<span class="val">' + esc(U.money(cliE === 0 ? x.rest : x.r.a)) + '</span>' + ui.pill(x.rest === 0 ? 'Versé' : part1 ? 'En partie' : 'À verser', ui.tint(c, 0.86), c) + IC('chevron', 18, 'chev') + '</button>';
    }), ui.th('Client', 'Date, moyen et versement', { badge: 36, pill: 'État', val: 'Montant' })) + (l.length > shown ? ui.link('Afficher plus', 'cptMore') : '');
  }
  /* Un transfert fait une seule ligne dans la liste de tous les comptes */
  function dedup(l) { return l.filter(function (r) { return !r.tr || /_a$/.test(r.k); }); }
  function withDrivers() {
    var n = 0, l = [];
    S.trips.forEach(function (t) {
      if (mapOf(t.settle) || num(t.advance) <= 0) return;
      var v = num(t.advance); S.expenses.forEach(function (e) { if (str(e.tripId) === str(t.id) && e.fromAdvance === true) v -= num(e.amount); });
      if (v === 0) return;
      n += v; l.push([U.date(num(t.departAt)) + ' · ' + C.route(t), cash(v), v < 0 ? RED : '', 'trip/' + str(t.id), str(t.driverName) || '—', v]);
    });
    return { n: n, l: l };
  }
  /* « À ranger » : les sommes sans compte (une dépense notée par un chauffeur, un moyen de paiement sans compte) */
  function toSort(ctx) {
    var B = K.book(), n = B.un.length;
    ctx.head({ title: 'À ranger', sub: n + (n > 1 ? ' sommes sans compte' : ' somme sans compte') });
    ctx.on('mv', function (a) { var k = a.getAttribute('data-arg'), r = B.un.filter(function (x) { return x.k === k; })[0]; if (r) openMv(r); });
    if (!n) return '<div class="card">' + ui.note('✓ Tout est rangé.', GREEN, true) + '</div>';
    return '<p class="small muted">' + esc("Touchez une ligne, puis choisissez le compte d'où l'argent est sorti ou dans lequel il est entré.") + '</p>' + ui.search('Chercher : nom, montant, compte…', n) + ui.box(B.un.map(function (r) { return row(r, true); }), ui.th('Nom', 'Date et genre', { badge: 36, val: 'Montant' }));
  }

  /* ---------- La page d'un compte ---------- */
  G.views.compte = function (ctx) {
    if (!K.sees()) return noRight(ctx);
    var id = ctx.arg, a = find(S.accounts, id);
    if (!a) { ctx.head({ title: 'Compte' }); return '<div class="card"><p class="muted">Compte introuvable.</p></div>'; }
    if (!S.cashReady) { ctx.head({ title: str(a.name) }); return LOAD; }
    var B = K.book(), v = B.bal[id], dep = B.dep[id], l = B.mv.filter(function (r) { return r.acc === id; }), can = !G.is.viewer(); needOld(B);
    ctx.head({ title: str(a.name), sub: I.t(KIND_N[str(a.kind)] || '') + (str(a.mode) ? ' · ' + str(a.mode) : '') + (a.closed === true ? ' · ' + I.t('fermé') : isHab(a) && K.open(modeOfAcc(a)).length > 1 ? ' · ' + I.t('compte habituel') : '') });
    ctx.on('cptEdit', function () { editAccount(a); }); ctx.on('cptDep', function () { if (str(a.kind) === 'banque') deposit('', id); else deposit(id, ''); }); ctx.on('cptOut', function () { takeOut(id); });
    var inM = monthOf(l, function (r) { return r.a > 0 ? r.a : 0; }), outM = monthOf(l, function (r) { return r.a < 0 ? -r.a : 0; });
    ctx.on('stat', function (x) {
      var k = x.getAttribute('data-arg');
      if (k === 's') { var i = 0, o = 0; l.forEach(function (r) { if (r.a > 0) i += r.a; else o -= r.a; }); ui.detail('Solde', cash(v), v < 0 ? RED : GREEN, [['Argent de départ, le ' + U.date(dep.at), cash(dep.a)], ['Tout ce qui est entré', '+' + U.money(i) + ' ' + cur(), GREEN], ['Tout ce qui est sorti', '− ' + U.money(o) + ' ' + cur(), RED]], "L'argent de départ, plus ce qui est entré, moins ce qui est sorti."); return; }
      var out = k === 'out';
      ui.detail(out ? 'Sorti' : 'Entré', cash(out ? outM : inM), out ? RED : GREEN, l.filter(function (r) { return out ? r.a < 0 : r.a > 0; }).map(function (r) { return [U.date(r.d) + ' · ' + (r.nt ? r.n : I.t(r.n)), cash(Math.abs(r.a)), out ? RED : GREEN, r.go, r.g, Math.abs(r.a), r.d]; }), '', { per: 1, per0: 2, gtr: 1 });
    });
    var h = ui.band([['Solde · ' + cur(), (v < 0 ? '− ' : '') + U.money(Math.abs(v)), v < 0 ? '#FCA5A5' : '#86EFAC', 's'], ['Entré ce mois · ' + cur(), U.money(inM), '#86EFAC', 'in'], ['Sorti ce mois · ' + cur(), U.money(outM), '#FCA5A5', 'out']]);
    var many = K.open(modeOfAcc(a)).length > 1;
    h += ui.fiche({ icon: KIND_I[str(a.kind)] || 'money', color: KIND_C[str(a.kind)] || BLUE, title: 'Fiche du compte', sub: str(a.name) + ' · ' + I.t(KIND_N[str(a.kind)] || ''), act: can ? 'cptEdit' : '', label: 'Modifier le compte',
      rows: ui.kv('Nom du compte', str(a.name)) + ui.kv('Type de compte', I.t(KIND_N[str(a.kind)] || '') + (str(a.mode) ? ' · ' + str(a.mode) : '')) + (many ? ui.kv('Compte habituel', isHab(a) ? 'Oui' : 'Non') : '') +
        ui.kv('Argent de départ', cash(dep.a)) + ui.kv('Compté le', U.dateTime(dep.at)) + (a.closed === true ? ui.kv('État', 'fermé', { color: RED }) : '') });
    if (can && a.closed !== true) h += '<div class="row2 sous"><button type="button" class="btn" data-act="cptDep">Faire un dépôt</button><button type="button" class="btn ghost" data-act="cptOut">' + esc("Retirer de l'argent") + '</button></div>';
    h += pack(ctx, l.concat(goneRows(id)).sort(function (x, y) { return U.startOfDay(y.d) - U.startOfDay(x.d) || y.at - x.at; }), false, ui.th('Nom', 'Date et genre', { badge: 36, val: 'Montant' }));
    h += '<p class="small muted">' + esc('Argent de départ : ' + cash(dep.a) + ', compté le ' + U.dateTime(dep.at) + '.') + '</p>';
    return h;
  };
})();
