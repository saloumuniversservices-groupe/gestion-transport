/* Gestion Transport Pro — les comptes de l'entreprise (v42)
   Le propriétaire, 27/12/2026 : « Argent doit avoir un compte pour l'entreprise », « chaque entreprise doit pouvoir ajouter les comptes dont elle a besoin »,
   « que tout corresponde bien et que les calculs restent justes » ; dessin et règles montrés avant, « oui ».
   - Un compte = accounts/{id} { name, kind: especes | mobile | banque, mode, hab: [{ f, t }], closed } : jamais le solde (il est lu par toute l'équipe, pour choisir un compte).
   - cashMoves/{id}, lu et écrit seulement par ceux qui ont la comptabilité : kind depart (d_<compte> : l'argent compté au départ), transfert (account → to), apport,
     retrait, ecart (différence après un comptage), range (r_<fiche> : le compte choisi après coup pour une fiche qui n'en avait pas).
   - Le solde ne s'écrit jamais : argent de départ + tout ce qui est entré − tout ce qui est sorti, relu à chaque fois (book()). Une fiche compte dans un seul compte.
     Une fiche notée avant le départ d'un compte ne le touche pas : son argent était déjà compté.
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
  var KINDS = [['especes', 'Espèces (une caisse)'], ['mobile', 'Téléphone (Wave, Orange Money…)'], ['banque', 'Banque']];
  var KIND_N = { especes: 'Espèces', mobile: 'Téléphone', banque: 'Banque' }, KIND_I = { especes: 'money', mobile: 'phone_', banque: 'bank' }, KIND_C = { especes: GREEN, mobile: '#7C3AED', banque: BLUE };
  K.on = function () { return S.accounts.length > 0; };
  /* La page existe seulement quand la base accepte les comptes (règles publiées) et pour ceux qui ont la comptabilité */
  K.sees = function () { return S.accReady && G.canPay(); };
  /* « Virement », « Virement bancaire », « Chèque », « Carte bancaire » vont à la banque */
  K.modeOf = function (m) { m = str(m); return /virement|ch[eè]que|banque|carte|bancaire/i.test(m) ? 'Banque' : m; };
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
  K.name = function (id) { var a = find(S.accounts, id); return a ? str(a.name) : ''; };

  /* ---------- Les cases des fiches (paiement, dépense, salaire, dépôt, voyage) ----------
     K.field : suit la case du moyen de paiement (of) ; ne se montre que s'il y a deux comptes ou plus pour ce moyen. K.spend : choisir parmi tous les comptes. */
  K.field = function (name, of) {
    return K.on() ? '<label class="field" data-acc="' + name + '" data-of="' + of + '" hidden><span>Dans quel compte</span><select class="input" name="' + name + '"></select></label><p class="small muted" data-accn="' + name + '" hidden></p>' : '';
  };
  K.wire = function (sh, start) {
    if (!sh) return;
    [].forEach.call(sh.form.querySelectorAll('[data-acc]'), function (w) {
      var n = w.getAttribute('data-acc'), E = sh.form.elements, src = E[w.getAttribute('data-of')], sel = E[n], note = sh.form.querySelector('[data-accn="' + n + '"]'), first = start && start[n];
      function upd() {
        var mode = K.modeOf(src.value), l = K.open(mode), old = first || sel.value; first = '';
        sel.innerHTML = l.map(function (a) { return '<option data-notr value="' + esc(str(a.id)) + '">' + esc(str(a.name)) + '</option>'; }).join('');
        sel.value = l.some(function (a) { return str(a.id) === old; }) ? old : K.def(mode, Date.now());
        w.hidden = l.length < 2 || w.hasAttribute('data-off');
        if (note) { note.hidden = l.length > 0; note.textContent = l.length ? '' : I.t('Aucun compte pour ce moyen de paiement : la somme ira dans « À ranger ».'); }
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
      add('payments_' + str(p.id), { a: num(p.amount), at: num(p.createdAt) || num(p.date), d: num(p.date), mode: str(p.method), acc: str(p.account), n: c ? str(c.name) : str(p.clientName) || (t ? str(t.client) : ''), nt: 1, s: t ? C.route(t) : str(p.note),
        g: 'Paiements des clients', ic: 'money', by: str(p.byName), go: t ? 'trip/' + str(t.id) : c ? 'client/' + str(c.id) : '' });
    });
    S.expenses.forEach(function (e) {
      if (str(e.stationId) !== '' || e.fromAdvance === true) return;
      add('expenses_' + str(e.id), { a: -num(e.amount), at: num(e.createdAt) || num(e.date), d: num(e.date), mode: '', acc: str(e.account), n: str(e.category) || 'Autre', s: [str(e.truckPlate) || str((find(S.trucks, str(e.truckId)) || {}).plate), str(e.note)].filter(Boolean).join(' · '),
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
        one('cash_' + o.cm + '_a', -num(m.amount), str(m.account), { n: nm, nt: 1, g: 'Transferts', ic: 'swap', tr: 1 }); one('cash_' + o.cm + '_b', num(m.amount), str(m.to), { n: nm, nt: 1, g: 'Transferts', ic: 'swap', tr: 1 });
      } else if (k === 'apport') one('cash_' + o.cm, num(m.amount), str(m.account), { n: 'Argent ajouté', g: 'Argent ajouté', ic: 'money' });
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
    var D = starts(), rg = ranges(), B = { mv: [], un: [], bal: {}, dep: D, start: 0, d0: 0, inn: 0, out: 0, ec: 0, total: 0, neg: [] }, k;
    for (k in D) { B.bal[k] = D[k].a; B.d0 += D[k].a; if (!B.start || D[k].at < B.start) B.start = D[k].at; }
    if (!K.on()) return B;
    raw().forEach(function (r) {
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
    for (k in B.bal) { B.total += B.bal[k]; if (B.bal[k] < 0) B.neg.push(k); }
    B.ok = B.total === B.d0 + B.inn - B.out + B.ec;   /* un transfert dont un seul côté compterait, ou un compte perdu, se voit ici */
    return B;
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
    var h = '<p class="muted">' + esc("Comptez l'argent de chaque compte aujourd'hui. Laissez le montant vide si vous n'avez pas ce compte. Vous pourrez en ajouter d'autres après.") + '</p>' +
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
    if (!a) h += ui.select("C'est quoi ?", 'kind', KINDS, 'especes') + '<div data-mob hidden>' + ui.select('Quel moyen de paiement ?', 'mode', mob.map(function (m) { return [m, m]; }), mob[0]) + '</div>' +
      '<div data-bank hidden>' + bankField('bank') + '</div>' + nm +
      ui.moneyField("Argent dedans aujourd'hui (" + cur() + ')', 'amount', 0, C.exMoney(250000)) + '<p class="small muted">' + esc('Comptez bien cet argent : le logiciel part de cette somme.') + '</p>';
    else {
      if (!isHab(a) && a.closed !== true) h += '<label class="check"><input type="checkbox" name="hab"><span>' + esc('Compte habituel : proposé en premier') + '</span></label>';
      h += '<button type="button" class="btn ' + (a.closed === true ? 'ghost' : 'rougep') + ' full sous" data-x>' + (a.closed === true ? 'Rouvrir ce compte' : 'Fermer ce compte') + '</button>';
    }
    var sh = ui.form(a ? 'Modifier le compte' : 'Nouveau compte', h, 'Enregistrer', function (sh) {
      var n = sh.val('name'), b = G.batch();
      if (n === '') { ui.toast('Donnez un nom au compte.'); return false; }
      if (oneName(n, a ? str(a.id) : '')) { ui.toast('Un autre compte a déjà ce nom.'); return false; }
      if (!a) {
        var kind = sh.val('kind'), am = U.parseMoney(sh.val('amount'));
        if (sh.val('amount') === '') { ui.toast("Écrivez l'argent qu'il y a dedans (0 s'il est vide)."); return false; }
        putAccount(b, n, kind, kind === 'mobile' ? sh.val('mode') : '', am); b.commit().catch(G.refused());
        G.audit('Compte ajouté', n + ' · ' + cash(am)); ui.toast('Compte ajouté'); return;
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
    if (v !== 0) { ui.alert('Ce compte n\'est pas vide', 'Il reste ' + cash(v) + '. Transférez cette somme dans un autre compte, puis fermez-le.'); return; }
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
  function transfer(from) {
    var l = K.open(), now = Date.now();
    if (l.length < 2) { ui.alert('Un seul compte', 'Ajoutez un autre compte pour pouvoir transférer.'); return; }
    var h = ui.select("De quel compte sort l'argent", 'from', [['', 'À choisir']].concat(accOpts(l)), from || '') + ui.select('Dans quel compte il entre', 'to', [['', 'À choisir']].concat(accOpts(l)), '') +
      ui.moneyField('Montant (' + cur() + ')', 'amount', 0, C.exMoney(200000)) + ui.field('Date', 'date', G.dayValue(now), '', { type: 'date' }) + ui.field('Note (facultatif)', 'note', '', 'Ex. dépôt à la banque', { cap: 'sentences' });
    ui.form('Transférer', h, 'Enregistrer', function (sh) {
      var a = sh.val('from'), t = sh.val('to'), v = U.parseMoney(sh.val('amount')), date = G.dayPicked(sh.val('date'), now);
      if (a === '' || t === '') { ui.toast('Choisissez les deux comptes.'); return false; }
      if (a === t) { ui.toast('Choisissez deux comptes différents.'); return false; }
      if (v <= 0) { ui.toast('Indiquez le montant.'); return false; }
      if (!dateOk(date, [a, t]) || !enough(sh, a, v)) return false;
      var m = mvBase('transfert', v, a, date, sh.val('note')); m.to = t;
      G.save('cashMoves', null, m); G.audit('Transfert', K.name(a) + ' → ' + K.name(t) + ' · ' + cash(v)); ui.toast('Transfert enregistré');
    });
  }
  function putOrTake(id) {
    var l = K.open(), now = Date.now();
    var h = ui.select('Que faites-vous ?', 'what', [['apport', "J'ajoute de l'argent"], ['retrait', "Je retire de l'argent"]], 'apport') + ui.select('Quel compte', 'acc', [['', 'À choisir']].concat(accOpts(l)), id || (l.length === 1 ? str(l[0].id) : '')) +
      ui.moneyField('Montant (' + cur() + ')', 'amount', 0, C.exMoney(200000)) + ui.field('Pourquoi (obligatoire)', 'note', '', 'Ex. argent mis par le PDG', { cap: 'sentences' }) + ui.field('Date', 'date', G.dayValue(now), '', { type: 'date' }) +
      '<p class="small muted">' + esc("Un paiement de client, une dépense ou un salaire se note à sa place : il entre ou sort tout seul.") + '</p>';
    ui.form('Ajouter ou retirer', h, 'Enregistrer', function (sh) {
      var k = sh.val('what'), a = sh.val('acc'), v = U.parseMoney(sh.val('amount')), n = sh.val('note'), date = G.dayPicked(sh.val('date'), now);
      if (a === '') { ui.toast('Choisissez le compte.'); return false; }
      if (v <= 0) { ui.toast('Indiquez le montant.'); return false; }
      if (n.length < 3) { ui.toast('Dites pourquoi.'); return false; }
      if (!dateOk(date, [a]) || (k === 'retrait' && !enough(sh, a, v))) return false;
      G.save('cashMoves', null, mvBase(k, v, a, date, n)); G.audit(k === 'apport' ? 'Argent ajouté' : 'Argent retiré', K.name(a) + ' · ' + cash(v) + ' · ' + n); ui.toast('Enregistré');
    });
  }
  /* Compter l'argent : la différence est notée avec un motif, jamais cachée */
  function count(a) {
    var id = str(a.id), v = K.book().bal[id];
    var h = ui.kv('Le logiciel dit', cash(v), { bold: true }) + ui.moneyField("Argent que vous avez vraiment (" + cur() + ')', 'amount', 0, U.money(Math.max(0, v))) + '<p class="fort" data-diff></p>' +
      '<div data-why hidden>' + ui.field("D'où vient la différence ? (obligatoire)", 'note', '', 'Ex. dépense oubliée, monnaie perdue', { cap: 'sentences' }) + '</div>';
    var sh = ui.form("Compter l'argent", h, 'Enregistrer', function (sh) {
      if (sh.val('amount') === '') { ui.toast("Écrivez l'argent que vous avez compté."); return false; }
      var d = U.parseMoney(sh.val('amount')) - K.book().bal[id], n = sh.val('note');
      if (d === 0) { G.audit('Compte vérifié', str(a.name) + ' · ' + cash(v)); ui.toast('Le compte est juste.'); return; }
      if (n.length < 3) { ui.toast("Dites d'où vient la différence."); return false; }
      G.save('cashMoves', null, mvBase('ecart', d, id, Date.now(), n)); G.audit('Différence au comptage', str(a.name) + ' · ' + signed(d) + ' ' + cur() + ' · ' + n); ui.toast('Enregistré');
    });
    if (!sh) return;
    var out = sh.body.querySelector('[data-diff]'), why = sh.body.querySelector('[data-why]');
    sh.form.addEventListener('input', function () {
      var t = sh.val('amount'), d = U.parseMoney(t) - v; why.hidden = t === '' || d === 0;
      out.style.color = d === 0 ? GREEN : RED; out.textContent = t === '' ? '' : d === 0 ? I.t('Le compte est juste.') : I.t(d < 0 ? 'Il manque' : 'Il y a en plus') + ' ' + cash(Math.abs(d));
    });
  }
  /* Choisir le compte d'une fiche après coup */
  function setAcc(r) {
    if (C.isClosed(r.d)) { ui.alert('Mois clôturé', 'Ce mois est clôturé : le compte ne change plus.'); return; }
    ui.choose('Quel compte ?', K.open().map(function (a) { return { label: str(a.name), sub: I.t(KIND_N[str(a.kind)] || ''), value: str(a.id), on: str(a.id) === r.acc }; }), function (id) {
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
        n: k === 'transfert' ? K.name(str(m.account)) + ' → ' + K.name(str(m.to)) : k === 'apport' ? 'Argent ajouté' : k === 'retrait' ? 'Argent retiré' : 'Différence au comptage', nt: k === 'transfert', s: str(m.cancelReason), g: 'Annulé', ic: 'delete', by: str(m.cancelledBy) };
    });
  }
  function row(r, withAcc) {
    var col = r.x ? GREY : r.a > 0 ? GREEN : RED, bits = [U.date(r.d)];
    if (r.x || (!r.ec && r.g !== r.n)) bits.push(I.t(r.g));
    if (withAcc && r.acc && !r.tr) bits.push(K.name(r.acc));
    var t = r.nt ? r.n : I.t(r.n);
    return '<button type="button" class="item' + (r.x ? ' annule' : '') + '" data-act="mv" data-arg="' + esc(r.k) + '" data-k="' + esc([t, r.s, bits.join(' '), U.money(Math.abs(r.a)), Math.abs(r.a), r.by].join(' ')) + '">' + ui.badge(r.ic, col, ui.tint(col, 0.88), 36) +
      '<span class="grow"><b data-notr' + (r.x ? ' class="barree"' : '') + '>' + esc(t || I.t(r.g)) + '</b><span data-notr>' + esc(bits.join(' · ')) + '</span>' + (r.s ? '<span data-notr' + (r.x ? ' class="neg"' : '') + '>' + esc(r.s) + '</span>' : '') + '</span>' +
      '<span class="val' + (r.x ? ' barree' : r.tr && withAcc ? '' : r.a > 0 ? ' pos' : ' neg') + '">' + esc(r.tr && withAcc ? U.money(Math.abs(r.a)) : signed(r.a)) + '</span>' + IC('chevron', 18, 'chev') + '</button>';
  }
  function openMv(r) {
    var h = '<div class="dt-top"><small>' + esc(r.g) + '</small><div class="dt-v" style="color:' + (r.x ? GREY : r.a > 0 ? GREEN : RED) + '">' + esc((r.tr ? U.money(Math.abs(r.a)) : signed(r.a)) + ' ' + cur()) + '</div></div>';
    h += '<div class="kv"><span>Nom</span><b' + (r.nt ? ' data-notr' : '') + '>' + esc(r.n || '—') + '</b></div>' + ui.kv('Date', U.date(r.d));
    if (!r.tr) h += '<div class="kv"><span>Compte</span><b' + (r.acc ? ' data-notr' : ' style="color:' + RED + '"') + '>' + esc(r.acc ? K.name(r.acc) : 'À ranger') + '</b></div>';
    if (r.mode) h += ui.kv('Mode', r.mode);
    if (r.s) h += '<div class="kv"><span>' + (r.x ? 'Motif' : 'Détail') + '</span><b data-notr>' + esc(r.s) + '</b></div>';
    if (r.by) h += '<div class="kv"><span>' + (r.x ? 'Annulé par' : 'Saisi par') + '</span><b data-notr>' + esc(r.by) + '</b></div>';
    var b = [];
    if (!r.cm && K.open().length) b.push('<button type="button" class="btn" data-b="acc">' + (r.acc ? 'Changer de compte' : 'Choisir le compte') + '</button>');
    if (r.go) b.push('<button type="button" class="btn ghost" data-b="go">Ouvrir la fiche</button>');
    if (r.cm && !r.x && G.has('supprimer') && !C.isClosed(r.d)) b.push('<button type="button" class="btn rougep" data-b="no">Annuler ce mouvement</button>');
    if (r.x && G.has('supprimer') && !C.isClosed(r.d) && Date.now() - num(r.x.cancelledAt) < C.TRASH_DAYS * U.DAY) b.push('<button type="button" class="btn ghost" data-b="yes">Rétablir</button>');
    var sh = ui.sheet('Mouvement', h + (b.length ? '<div class="' + (b.length > 1 ? 'row2' : '') + ' sous">' + b.join('') + '</div>' : ''));
    sh.body.addEventListener('click', function (e) {
      var x = e.target.closest('[data-b]'); if (!x) return;
      var w = x.getAttribute('data-b');
      sh.after = function () {
        if (w === 'acc') setAcc(r);
        else if (w === 'go') G.go(r.go);
        else if (G.is.locked()) G.lockedAlert();
        else if (w === 'yes') { G.update('cashMoves', r.cm, G.restoreFields()); G.audit('Saisie rétablie', r.n + ' · ' + cash(Math.abs(r.a))); }
        else ui.askReason('Annuler ce mouvement ?', r.n + ' · ' + cash(Math.abs(r.a)), function (why) { G.update('cashMoves', r.cm, G.cancelFields(why, '')); G.audit('Mouvement annulé', r.n + ' · ' + cash(Math.abs(r.a)) + ' · motif : ' + why); });
      };
      sh.close();
    });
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
  G.views.comptes = function (ctx) {
    if (!K.sees()) return noRight(ctx);
    var can = !G.is.viewer(), L = K.list();
    ctx.on('cptNew', function () { editAccount(null); }); ctx.on('cptFirst', firstForm); ctx.on('cptTr', function () { transfer(''); }); ctx.on('cptPut', function () { putOrTake(''); });
    if (!L.length) {
      ctx.head({ title: "Comptes de l'entreprise", sub: "Où est l'argent" });
      return '<div class="card"><b class="gros3">' + esc("Où est l'argent de l'entreprise ?") + '</b><p>' + esc("Dites au logiciel combien il y a dans la caisse, sur Wave, sur Orange Money, à la banque. Après, il compte tout seul : ce que les clients paient entre, les dépenses et les salaires sortent.") + '</p>' +
        '<p class="small muted">' + esc("Chaque entreprise ajoute les comptes qu'elle veut : une caisse par ville, plusieurs banques…") + '</p>' + (can ? '<button type="button" class="btn full sous" data-act="cptFirst">Compter mon argent et créer mes comptes</button>' : '') + '</div>';
    }
    if (!S.cashReady) { ctx.head({ title: "Comptes de l'entreprise" }); return LOAD; }
    if (ctx.arg === 'ranger') return toSort(ctx);
    var B = K.book(); needOld(B);
    var op = L.filter(function (a) { return a.closed !== true; }), cl = L.filter(function (a) { return a.closed === true; });
    ctx.head({ title: "Comptes de l'entreprise", sub: op.length + (op.length > 1 ? ' comptes' : ' compte'), action: can ? { label: '+ Compte', act: 'cptNew' } : null });
    var h = '';
    if (B.un.length) h += ui.notice('money', B.un.length + (B.un.length > 1 ? ' sommes à ranger dans un compte' : ' somme à ranger dans un compte'), 'Ranger', 'data-go="comptes/ranger"', 'rouge');
    B.neg.forEach(function (id) { h += ui.notice('warning', '« ' + K.name(id) + ' » : ' + cash(B.bal[id]) + '. ' + I.t("Une entrée manque, ou une sortie est dans le mauvais compte."), 'Voir', 'data-go="compte/' + esc(id) + '"', 'rouge'); });
    var real = B.mv.filter(function (r) { return !r.tr && !r.ec; }), inM = monthOf(real, function (r) { return r.a > 0 ? r.a : 0; }), outM = monthOf(real, function (r) { return r.a < 0 ? -r.a : 0; });
    h += ui.band([["Argent de l'entreprise · " + cur(), (B.total < 0 ? '− ' : '') + U.money(Math.abs(B.total)), B.total < 0 ? '#FCA5A5' : '', 't'], ['Entré ce mois · ' + cur(), U.money(inM), '#86EFAC', 'in'], ['Sorti ce mois · ' + cur(), U.money(outM), '#FCA5A5', 'out']]);
    ctx.on('stat', function (a) {
      var k = a.getAttribute('data-arg');
      if (k === 't') { ui.detail("Argent de l'entreprise", cash(B.total), B.total < 0 ? RED : GREEN, L.map(function (x) { var v = B.bal[str(x.id)]; return [str(x.name), cash(v), v < 0 ? RED : '', 'compte/' + str(x.id)]; }), "L'argent de chaque compte maintenant."); return; }
      if (k === 'ail') { var W = withDrivers(); ui.detail('Chez les chauffeurs', cash(W.n), '', W.l, "Les frais de voyage remis et pas encore réglés, moins ce qui est déjà dépensé."); return; }
      var out = k === 'out';
      ui.detail(out ? 'Sorti' : 'Entré', cash(out ? outM : inM), out ? RED : GREEN, real.filter(function (r) { return out ? r.a < 0 : r.a > 0; }).map(function (r) { return [U.date(r.d) + ' · ' + (r.nt ? r.n : I.t(r.n)), cash(Math.abs(r.a)), out ? RED : GREEN, r.go || 'compte/' + r.acc, r.g, Math.abs(r.a), r.d]; }),
        out ? "Tout l'argent sorti des comptes." : "Tout l'argent entré dans les comptes.", { per: 1, per0: 2, gtr: 1 });
    });
    h += '<div class="lh cat-t"><b>' + esc("Où est l'argent") + '</b></div><div class="tuiles cpt">' + op.map(function (a) {
      var v = B.bal[str(a.id)], c = KIND_C[str(a.kind)] || BLUE;
      return '<button type="button" class="tuile" data-go="compte/' + esc(str(a.id)) + '">' + ui.badge(KIND_I[str(a.kind)] || 'money', c, ui.tint(c, 0.86), 38) + '<span class="grow"><small data-notr>' + esc(str(a.name)) + '</small><b' + (v < 0 ? ' style="color:' + RED + '"' : '') + '>' + esc((v < 0 ? '− ' : '') + U.money(Math.abs(v))) + '</b><i>Voir le détail ›</i></span></button>';
    }).join('') + '</div>';
    if (can) h += '<div class="row2 sous"><button type="button" class="btn" data-act="cptTr">Transférer</button><button type="button" class="btn ghost" data-act="cptPut">Ajouter ou retirer</button></div>';
    var stn = 0; S.stations.forEach(function (s) { stn += C.stationBalance(str(s.id))[2]; });
    var wd = withDrivers();
    if (stn || wd.n) h += '<div class="lh cat-t"><b>' + esc('Encore ailleurs (pas compté dans le total)') + '</b></div><div class="tuiles cpt">' +
      '<button type="button" class="tuile" data-go="stations">' + ui.badge('fuel', '#2563EB', ui.tint('#2563EB', 0.86), 38) + '<span class="grow"><small>Dans les stations</small><b>' + esc(U.money(stn)) + '</b><i>Voir le détail ›</i></span></button>' +
      '<button type="button" class="tuile" data-act="stat" data-arg="ail">' + ui.badge('person', ORANGE, ui.tint(ORANGE, 0.86), 38) + '<span class="grow"><small>Chez les chauffeurs</small><b>' + esc(U.money(wd.n)) + '</b><i>Voir le détail ›</i></span></button></div>';
    h += '<div class="lh cat-t"><b>Mouvements</b></div>' + pack(ctx, dedup(B.mv).concat(goneRows('')).sort(function (a, b) { return U.startOfDay(b.d) - U.startOfDay(a.d) || b.at - a.at; }), true, ui.th('Nom', 'Date, genre et compte', { badge: 36, val: 'Montant' }));
    h += ui.section('Vérification du calcul', 'check', B.ok && !B.un.length ? GREEN : RED, ui.kv('Argent de départ', cash(B.d0)) + ui.kv('Tout ce qui est entré', '+' + U.money(B.inn) + ' ' + cur(), { color: GREEN }) + ui.kv('Tout ce qui est sorti', '− ' + U.money(B.out) + ' ' + cur(), { color: RED }) +
      (B.ec ? ui.kv('Différences au comptage', signed(B.ec) + ' ' + cur()) : '') + ui.kv(L.length > 1 ? 'Total des ' + L.length + ' comptes' : 'Total du compte', cash(B.total), { bold: true }) +
      (!B.ok ? ui.note('Le total ne tombe pas juste : prévenez l\'assistance.', RED, true) : B.un.length ? ui.note(B.un.length + (B.un.length > 1 ? ' sommes ne sont pas encore dans un compte : rangez-les pour avoir le vrai total.' : ' somme n\'est pas encore dans un compte : rangez-la pour avoir le vrai total.'), RED, true) : ui.note('✓ Calcul vérifié', GREEN, true)));
    if (cl.length) h += ui.section('Comptes fermés', 'history', GREY, cl.map(function (a) { return ui.kv(str(a.name), cash(B.bal[str(a.id)]), { go: 'compte/' + str(a.id) }); }).join(''));
    return h;
  };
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
    ctx.head({ title: str(a.name), sub: I.t(KIND_N[str(a.kind)] || '') + (str(a.mode) ? ' · ' + str(a.mode) : '') + (a.closed === true ? ' · ' + I.t('fermé') : isHab(a) && K.open(modeOfAcc(a)).length > 1 ? ' · ' + I.t('compte habituel') : ''), action: can ? { label: 'Modifier', act: 'cptEdit' } : null });
    ctx.on('cptEdit', function () { editAccount(a); }); ctx.on('cptCount', function () { count(a); }); ctx.on('cptTr', function () { transfer(id); }); ctx.on('cptPut', function () { putOrTake(id); });
    var inM = monthOf(l, function (r) { return r.a > 0 ? r.a : 0; }), outM = monthOf(l, function (r) { return r.a < 0 ? -r.a : 0; });
    ctx.on('stat', function (x) {
      var k = x.getAttribute('data-arg');
      if (k === 's') { var i = 0, o = 0; l.forEach(function (r) { if (r.a > 0) i += r.a; else o -= r.a; }); ui.detail('Solde', cash(v), v < 0 ? RED : GREEN, [['Argent de départ, le ' + U.date(dep.at), cash(dep.a)], ['Tout ce qui est entré', '+' + U.money(i) + ' ' + cur(), GREEN], ['Tout ce qui est sorti', '− ' + U.money(o) + ' ' + cur(), RED]], "L'argent de départ, plus ce qui est entré, moins ce qui est sorti."); return; }
      var out = k === 'out';
      ui.detail(out ? 'Sorti' : 'Entré', cash(out ? outM : inM), out ? RED : GREEN, l.filter(function (r) { return out ? r.a < 0 : r.a > 0; }).map(function (r) { return [U.date(r.d) + ' · ' + (r.nt ? r.n : I.t(r.n)), cash(Math.abs(r.a)), out ? RED : GREEN, r.go, r.g, Math.abs(r.a), r.d]; }), '', { per: 1, per0: 2, gtr: 1 });
    });
    var h = ui.band([['Solde · ' + cur(), (v < 0 ? '− ' : '') + U.money(Math.abs(v)), v < 0 ? '#FCA5A5' : '#86EFAC', 's'], ['Entré ce mois · ' + cur(), U.money(inM), '#86EFAC', 'in'], ['Sorti ce mois · ' + cur(), U.money(outM), '#FCA5A5', 'out']]);
    if (can && a.closed !== true) h += '<div class="row3 sous"><button type="button" class="btn" data-act="cptCount">' + esc("Compter l'argent") + '</button><button type="button" class="btn ghost" data-act="cptTr">Transférer</button><button type="button" class="btn ghost" data-act="cptPut">Ajouter ou retirer</button></div>';
    h += pack(ctx, l.concat(goneRows(id)).sort(function (x, y) { return U.startOfDay(y.d) - U.startOfDay(x.d) || y.at - x.at; }), false, ui.th('Nom', 'Date et genre', { badge: 36, val: 'Montant' }));
    h += '<p class="small muted">' + esc('Argent de départ : ' + cash(dep.a) + ', compté le ' + U.dateTime(dep.at) + '.') + '</p>';
    return h;
  };
})();
