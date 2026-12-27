/* Gestion Transport Pro — l'accueil du PDG, du gestionnaire et de l'observateur.
   Même contenu que renderHome() de l'application Android : salutation, bénéfice du mois, « À faire aujourd'hui »,
   voyages en cours, bénéfices du jour / de la semaine / du mois / de l'année. Sur ordinateur, deux colonnes. */
(function () {
  'use strict';
  var G = window.GTP, S = G.S, U = window.GTP_U, IC = window.GTP_IC, I = window.GTP_I18N, C = G.calc, ui = G.ui;
  var esc = U.esc, str = U.str, num = U.num;
  var WEEK_BOSS = ['Une nouvelle semaine commence. Bon courage !', 'Que cette semaine vous apporte de bons voyages et de bonnes affaires.', 'Nouvelle semaine, nouveaux trajets. Belle semaine à toute l\'équipe.'];

  function daysLeft(until) { return Math.floor((until - Date.now() + 86399999) / U.DAY); }

  /* Bloc bleu : salutation, date, bénéfice du mois comparé au mois dernier, 2 actions rapides */
  function hero() {
    var first = S.userName.trim() ? S.userName.trim().split(/\s+/)[0] : '', mon = U.isMonday();
    var g = mon ? (first ? 'Bonne semaine, ' + first + ' !' : 'Bonne semaine !') : (first ? 'Bonjour ' + first : 'Bonjour');
    var d = new Date().toLocaleDateString(I.locale(), { weekday: 'long', day: 'numeric', month: 'long' });
    var h = '<section class="hero"><h2>' + esc(g) + '</h2><div class="dt" data-notr>' + esc(d.charAt(0).toUpperCase() + d.substring(1)) + '</div>';
    if (mon) h += '<div class="wk">' + esc(WEEK_BOSS[U.weekOfYear() % WEEK_BOSS.length]) + '</div>';
    if (G.has('compta')) {
      var ms = U.periodStart(2), now = Date.now(), k = new Date(ms); k.setMonth(k.getMonth() - 1);
      var pms = k.getTime(), cur = C.revenueSince(ms) - C.expensesSince(ms), prev = C.profitBetween(pms, Math.min(ms, pms + (now - ms)));
      var rev = C.revenueSince(ms), nt = 0;
      S.trips.forEach(function (t) { if (num(t.departAt) >= ms) nt++; });
      h += '<div class="lb">Bénéfice du mois</div><button type="button" class="big' + (cur < 0 ? ' neg' : '') + '" data-go="compta/0">' + esc((cur > 0 ? '+' : '') + G.cash(cur)) + '</button>';
      if (prev === 0 || cur === prev) {
        /* Pas de chiffres le mois dernier : on montre l'activité du mois à la place */
        if (nt > 0) h += '<div class="ac">' + esc('Recettes du mois · ' + G.cash(rev) + ' · ' + nt + (nt > 1 ? ' voyages' : ' voyage')) + '</div>';
      } else {
        var pct = Math.round(Math.abs((cur - prev) * 100 / Math.abs(prev))), up = cur > prev;
        h += '<div class="cmp ' + (up ? 'up' : 'down') + '">' + IC(up ? 'trend_up' : 'trend_down', 18) + '<span>' + esc(Math.min(pct, 999) + (up ? ' % de plus que le mois dernier à la même date' : ' % de moins que le mois dernier à la même date')) + '</span></div>';
      }
    }
    /* L'essai gratuit dans une pastille, sous le bénéfice */
    if (G.is.owner() && G.is.trial() && !G.is.locked()) {
      var until = G.accessUntil(), left = daysLeft(until);
      if (isFinite(until)) h += '<div><span class="trial' + (left <= 7 ? ' soon' : '') + '">' + esc('Essai gratuit · ' + left + ' jour' + (left > 1 ? 's' : '') + " · jusqu'au " + U.date(until)) + '</span></div>';
    }
    if (!G.is.viewer()) {
      var a = '';
      if (G.has('voyages')) a += '<button type="button" class="btn amber" data-act="tripNew">' + IC('add', 20) + '<span>Nouveau voyage</span></button>';
      if (G.has('clients')) a += '<button type="button" class="btn white" data-go="clients/1">' + IC('money', 20) + '<span>Encaisser</span></button>';
      if (a) h += '<div class="acts">' + a + '</div>';
    }
    return h + '</section>';
  }

  /* Mise en place de l'entreprise : ce qu'il reste à faire, pour le PDG */
  function setupProgress() {
    var team = S.members.some(function (m) { return str(m.id) !== S.uid && str(m.role) !== 'chauffeur' && m.revoked !== true; });
    var steps = [
      [S.trucks.length > 0, 'truck', 'Ajoutez vos véhicules', 'trucks'],
      [S.drivers.length > 0, 'person', 'Ajoutez vos chauffeurs', 'drivers'],
      [S.trips.length > 0, 'route', 'Créez votre premier voyage', 'trip-new'],
      [S.clients.length > 0, 'box', 'Ajoutez un client', 'clients/0'],
      [str(S.company.logo) !== '', 'image', 'Ajoutez votre logo (factures)', 'settings'],
      [team, 'key', 'Invitez un gestionnaire', 'access']];
    var done = steps.filter(function (s) { return s[0]; }).length;
    if (done === steps.length) return '';
    var pct = Math.round(done * 100 / steps.length);
    return '<details class="card pret"><summary><b>' + esc('Votre entreprise est prête à ' + pct + ' %') + '</b><span class="prog"><i style="width:' + Math.max(pct, 4) + '%"></i></span><span class="small muted">' +
      esc(done + ' étape' + (done > 1 ? 's' : '') + ' sur ' + steps.length + ' · voir ce qui reste') + '</span></summary>' +
      steps.filter(function (s) { return !s[0]; }).map(function (s) { return '<button type="button" class="step" data-go="' + s[3] + '">' + IC(s[1], 20) + '<span>' + esc(s[2]) + '</span>' + IC('chevron', 18, 'chev') + '</button>'; }).join('') + '</details>';
  }

  /* Essai ou abonnement : une ligne discrète, ou un encadré quand c'est terminé */
  function planBanner() {
    var until = G.accessUntil();
    if (!isFinite(until)) return '';
    var left = daysLeft(until);
    if (G.is.locked()) {
      return '<div class="card orange"><h3 style="color:#92400E">' + esc(G.is.trial() ? 'Votre essai est terminé' : 'Votre abonnement est terminé') + '</h3>' +
        '<div class="small">Rien n\'est perdu : tout votre travail reste disponible et vous pouvez le consulter. Les nouvelles saisies reprendront dès l\'activation de votre abonnement.</div>' +
        '<button type="button" class="link" data-act="support">Contacter l\'assistance sur WhatsApp</button></div>';
    }
    if (!G.is.owner()) return '';
    if (!G.is.trial() && left > 7) return '';
    var soon = left <= 7;
    return '<div class="planline' + (soon ? ' soon' : '') + '">' + esc((G.is.trial() ? 'Essai gratuit · ' : 'Abonnement · ') + left + ' jour' + (left > 1 ? 's' : '') + " · jusqu'au " + U.date(until)) + '</div>';
  }

  function goodNews() {
    var news = [], bestPlate = null, best = 0, withCons = 0;
    S.trucks.forEach(function (t) {
      var cs = C.consumption(str(t.id));
      if (cs <= 0) return;
      withCons++;
      if (bestPlate == null || cs < best) { best = cs; bestPlate = str(t.plate); }
    });
    if (withCons >= 2 && bestPlate != null) news.push(['Véhicule le plus économe · ' + bestPlate + ' · ' + C.f1(best) + ' L/100 km', 'trucks']);
    var lastPay = null, weekAgo = Date.now() - 7 * U.DAY;
    S.payments.forEach(function (p) { if (num(p.date) >= weekAgo && (!lastPay || num(p.date) > num(lastPay.date))) lastPay = p; });
    if (lastPay && G.has('clients')) {
      var cl = U.find(S.clients, str(lastPay.clientId));
      news.push(['Paiement reçu · ' + (cl ? str(cl.name) + ' · ' : '') + G.cash(num(lastPay.amount)), 'clients/0']);
    }
    if (!news.length) return '';
    var doy = Math.floor((U.startOfDay(Date.now()) - new Date(new Date().getFullYear(), 0, 1).getTime()) / U.DAY) + 1;
    var n = news[doy % news.length];
    return '<button type="button" class="news" data-go="' + n[1] + '">' + ui.badge('trend_up', '#fff', '#047857', 36) + '<span class="grow"><small>Bonne nouvelle</small><span>' + esc(n[0]) + '</span></span></button>';
  }

  function cadre(inner) { return '<section class="cadre">' + inner + '</section>'; }
  function tuile(icon, color, label, value, go) {
    return '<button type="button" class="tuile" data-go="' + esc(go) + '">' + ui.badge(icon, color, ui.tint(color, 0.86), 38) + '<span class="grow"><small>' + esc(label) + '</small><b>' + esc(value) + '</b></span>' + IC('chevron', 18, 'chev') + '</button>';
  }
  G.views.home = function (ctx) {
    G.homeHead();
    var has = G.has, is = G.is, h = hero();
    h += '<button type="button" class="hsearch" data-go="search">' + IC('search', 20) + '<span>Rechercher…</span></button>';
    if (is.viewer()) h += '<div class="card blue">Accès en lecture seule : vous voyez tout, en direct, sans pouvoir modifier.</div>';
    if (is.owner()) h += setupProgress();
    if (!(is.owner() && is.trial() && !is.locked())) h += planBanner();

    /* À faire */
    var al = C.alerts(), toVerify = C.toVerifyCount(), relance = (has('clients') || has('compta')) ? C.clientsToChase() : 0, tr = [];
    if (al.length) tr.push(ui.row({ icon: 'warning', color: '#B91C1C', title: al.length + ' à surveiller', sub: 'Documents, vidanges, carburant, contrôles', go: 'alerts' }));
    if (has('inviter') && !is.viewer() && S.resets.length) tr.push(ui.row({ icon: 'key', color: '#B91C1C', title: S.resets.length + (S.resets.length > 1 ? ' codes oubliés' : ' code oublié'), sub: str(S.resets[0].driverName) + ' demande un nouveau code', act: 'resets' }));
    var pb = C.pendingBons();
    if (G.canApproveBons() && pb.length) tr.push(ui.row({ icon: 'fuel', color: '#B91C1C', title: pb.length + (pb.length > 1 ? ' bons à approuver' : ' bon à approuver'), sub: str(pb[0].byName) + ' · ' + str(pb[0].stationName), act: 'bonsPending' }));
    if (toVerify > 0) tr.push(ui.row({ icon: 'receipt', color: '#92400E', title: toVerify + (toVerify > 1 ? ' reçus à vérifier' : ' reçu à vérifier'), sub: 'Saisies des chauffeurs', go: 'activity' }));
    if (relance > 0) tr.push(ui.row({ icon: 'box', color: '#92400E', title: relance + (relance > 1 ? ' clients à relancer' : ' client à relancer'), sub: U.money(C.receivables()) + ' ' + G.cur() + ' à encaisser', go: 'clients/1' }));
    var todo = ui.listHeader(tr.length ? "À faire aujourd'hui · " + tr.length : "À faire aujourd'hui");
    if (!tr.length) tr.push(ui.row({ icon: 'check', color: '#047857', title: 'Tout est à jour' }));
    todo = cadre(todo + ui.list(tr)) + goodNews();

    /* Voyages en cours */
    var vr = [], st = C.sortedTrips();
    for (var i = 0; i < st.length && vr.length < 5; i++) {
      var t = st[i];
      if (str(t.status) !== 'en_cours') continue;
      vr.push(ui.row({ icon: 'route', color: t.tracking === true ? '#047857' : '#1E3A8A', title: C.route(t), sub: U.dash(str(t.driverName)) + (num(t.lastAt) > 0 ? ' · vu ' + U.ago(num(t.lastAt)) : ''), go: 'trip/' + str(t.id) }));
    }
    if (!vr.length) vr.push(ui.row({ icon: 'route', color: '#4B5563', title: 'Aucun voyage en cours' }));
    var voy = cadre(ui.listHeader('Voyages en cours', 'Tout voir', 'trips/0') + ui.list(vr));

    /* Bénéfices du jour, de la semaine, du mois et de l'année */
    var ben = '';
    if (has('compta')) {
      var names = ["Aujourd'hui", 'Cette semaine', 'Ce mois', 'Cette année'], br = [];
      for (var p = 0; p < 4; p++) {
        var s0 = U.periodStart(p), rc = C.revenueSince(s0), dp = C.expensesSince(s0), bn = rc - dp;
        if (p < 2 && rc === 0 && dp === 0) continue; /* pas de ligne à zéro */
        if (p === 3 && rc === C.revenueSince(U.periodStart(2)) && dp === C.expensesSince(U.periodStart(2))) continue; /* année = mois */
        br.push(ui.row({ title: names[p], sub: 'recettes ' + U.money(rc) + ' · dépenses ' + G.cash(dp), val: (bn > 0 ? '+' : '') + G.cash(bn), valCls: bn >= 0 ? 'pos' : 'neg', go: 'compta/0/' + p }));
      }
      if (br.length) ben = cadre(ui.listHeader('Bénéfices', 'Tout voir', 'compta/0') + ui.list(br));
    }
    ctx.on('support', G.openSupport || function () { });
    /* Les cases du haut, encadrées comme dans Gestion SU : chacune ouvre sa page */
    var nv = 0; st.forEach(function (t) { if (str(t.status) === 'en_cours') nv++; });
    var tu = tuile('route', '#1E3A8A', 'Voyages en cours', String(nv), 'trips/0');
    if (has('clients') || has('compta')) tu += tuile('money', '#047857', 'À encaisser · ' + G.cur(), U.money(C.receivables()), 'clients/1');
    tu += tuile('receipt', '#92400E', 'Dépenses à vérifier', String(toVerify), 'activity/0') + tuile('warning', '#B91C1C', 'À surveiller', String(al.length), 'alerts');
    return '<div class="accueil">' + h + '<div class="tuiles">' + tu + '</div><div class="cols"><div>' + todo + ben + '</div><div>' + voy + '</div></div></div>';
  };
})();
