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
        (G.is.owner() && S.aboReady ? '<button type="button" class="btn amber full sous" data-go="abo">S\'abonner</button>' : '') +
        '<button type="button" class="link" data-act="support">Contacter l\'assistance sur WhatsApp</button></div>';
    }
    if (!G.is.owner()) return '';
    if (!G.is.trial() && (left > 7 || S.aboReady)) return '';   /* la ligne « S'abonner » le dit déjà */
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
  /* Une case de chiffre de l'accueil : elle se touche pour voir son détail (data-act="stat"), ou ouvre une page (go) */
  function tuile(icon, color, label, value, arg, go, vcol) {
    return '<button type="button" class="tuile" ' + (go ? 'data-go="' + esc(go) + '"' : 'data-act="stat" data-arg="' + esc(arg) + '"') + '>' + ui.badge(icon, color, ui.tint(color, 0.86), 38) +
      '<span class="grow"><small>' + esc(label) + '</small><b' + (vcol ? ' style="color:' + vcol + '"' : '') + '>' + esc(value) + '</b><i>Voir le détail ›</i></span></button>';
  }
  /* Une case qui fait quelque chose, dessinée comme les cases de chiffres (le propriétaire, 27/12/2026 : « Nouveau voyage et Encaisser peuvent être une carte comme les autres ») */
  function tuileAct(icon, color, label, word, attrs) {
    return '<button type="button" class="tuile faire" ' + attrs + '>' + ui.badge(icon, color, ui.tint(color, 0.86), 38) + '<span class="grow"><b>' + esc(label) + '</b><i>' + esc(word) + ' ›</i></span></button>';
  }
  /* La période de l'accueil, comme le tableau de bord de Gestion SU : aujourd'hui, hier, 7 jours, ce mois, autres dates */
  var hPer = 3, hFrom = 0, hTo = 0;
  function isoDay(ms) { var d = new Date(ms); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function dayMs(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '')); return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : 0; }
  function range() {
    var t0 = U.startOfDay(Date.now());
    if (hPer === 0) return [t0, t0 + U.DAY];
    if (hPer === 1) return [t0 - U.DAY, t0];
    if (hPer === 2) return [t0 - 6 * U.DAY, t0 + U.DAY];
    if (hPer === 4 && hFrom > 0) return [hFrom, (hTo > 0 ? hTo : t0) + U.DAY];
    return [U.periodStart(2), t0 + U.DAY];
  }
  function inR(v, r) { return v >= r[0] && v < r[1]; }

  /* Le bas de l'accueil, comme le tableau de bord de Gestion SU : des graphiques dessinés à la main (SVG), en bleu et orange (v22) */
  var PAL = ['#1E3A8A', '#F59E0B', '#13213F', '#FCD34D', '#93C5FD', '#9CA3AF'];
  function nice(m) { if (m <= 0) return 4; var p = Math.pow(10, Math.floor(Math.log(m) / Math.LN10)), f = m / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 4 ? 4 : f <= 8 ? 8 : 10) * p; }
  function axes(top) {
    var g = '';
    for (var i = 0; i <= 4; i++) { var y = 20 + 160 * (1 - i / 4); g += '<line x1="78" y1="' + y + '" x2="590" y2="' + y + '" stroke="#E5E7EB" stroke-width="1"/><text x="72" y="' + (y + 4) + '" text-anchor="end" font-size="11" fill="#6B7280">' + esc(U.money(top * i / 4)) + '</text>'; }
    return g;
  }
  function legend(a, b) { return '<div class="g-leg"><span><i style="background:#1E3A8A"></i>' + esc(a) + '</span><span><i style="background:#F59E0B"></i>' + esc(b) + '</span></div>'; }
  function bars(labels, A, B, la, lb) {
    var top = nice(Math.max.apply(null, A.concat(B, [0]))), n = labels.length, w = 512 / n, g = axes(top);
    for (var i = 0; i < n; i++) {
      var x = 78 + w * i + w / 2, ha = 160 * A[i] / top, hb = 160 * B[i] / top;
      g += '<rect x="' + (x - 17) + '" y="' + (180 - ha) + '" width="15" height="' + ha + '" rx="2" fill="#1E3A8A"/><rect x="' + (x + 2) + '" y="' + (180 - hb) + '" width="15" height="' + hb + '" rx="2" fill="#F59E0B"/>' +
        '<text x="' + x + '" y="198" text-anchor="middle" font-size="11" fill="#6B7280">' + esc(labels[i]) + '</text>';
    }
    return '<svg class="graf" viewBox="0 0 600 206" data-notr dir="ltr">' + g + '</svg>' + legend(la, lb);
  }
  function lines(labels, A, B, la, lb) {
    var top = nice(Math.max.apply(null, A.concat(B, [0]))), n = labels.length, w = 512 / n, g = axes(top), pa = [], pb = [];
    for (var i = 0; i < n; i++) {
      var x = 78 + w * i + w / 2; pa.push(x + ',' + (180 - 160 * A[i] / top)); pb.push(x + ',' + (180 - 160 * B[i] / top));
      g += '<text x="' + x + '" y="198" text-anchor="middle" font-size="11" fill="#6B7280">' + esc(labels[i]) + '</text>';
    }
    g += '<polyline points="' + pb.join(' ') + '" fill="none" stroke="#F59E0B" stroke-width="2.5" stroke-linejoin="round"/><polyline points="' + pa.join(' ') + '" fill="none" stroke="#1E3A8A" stroke-width="2.5" stroke-linejoin="round"/>';
    return '<svg class="graf" viewBox="0 0 600 206" data-notr dir="ltr">' + g + '</svg>' + legend(la, lb);
  }
  /* Un anneau et sa liste : items = [[nom, montant]], les 5 plus gros, le reste dans « Autres » */
  function donut(items, vide) {
    items = items.filter(function (x) { return x[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; });
    if (!items.length) return '<p class="g-vide">' + esc(vide) + '</p>';
    if (items.length > 5) { var rest = 0; items.slice(5).forEach(function (x) { rest += x[1]; }); items = items.slice(0, 5); items.push(['Autres', rest]); }
    var tot = 0, off = 25, g = '', L = '';
    items.forEach(function (x) { tot += x[1]; });
    items.forEach(function (x, i) {
      var p = x[1] * 100 / tot;
      g += '<circle cx="21" cy="21" r="15.9155" fill="none" stroke="' + PAL[i] + '" stroke-width="6" stroke-dasharray="' + p + ' ' + (100 - p) + '" stroke-dashoffset="' + off + '"/>';
      off -= p; if (off < 0) off += 100;
      L += '<div class="g-l"><i style="background:' + PAL[i] + '"></i><span class="grow"' + (i < 5 ? ' data-notr' : '') + '>' + esc(x[0]) + '</span><b>' + esc(U.money(x[1])) + '</b><small>' + Math.round(p) + ' %</small></div>';
    });
    return '<div class="g-don"><svg viewBox="0 0 42 42">' + g + '</svg><div class="grow">' + L + '</div></div>';
  }
  /* L'argent reçu par moyen de paiement : une barre et un pourcentage par moyen */
  function modes(items, vide) {
    items = items.filter(function (x) { return x[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; });
    if (!items.length) return '<p class="g-vide">' + esc(vide) + '</p>';
    var tot = 0; items.forEach(function (x) { tot += x[1]; });
    return items.map(function (x, i) {
      var p = Math.round(x[1] * 100 / tot);
      return '<div class="g-m">' + ui.badge('money', '#fff', PAL[i % 2 ? 1 : 0], 34) + '<span class="grow"><span>' + esc(x[0]) + '</span><span class="prog"><i style="width:' + Math.max(p, 3) + '%;background:' + PAL[i % 2 ? 1 : 0] + '"></i></span></span><b>' + esc(G.cash(x[1])) + '</b><small>' + p + ' %</small></div>';
    }).join('');
  }
  function bloc(title, inner, link, go) { return '<section class="cadre"><div class="lh"><b>' + esc(title) + '</b>' + (link ? '<button type="button" data-go="' + esc(go) + '">' + esc(link) + '</button>' : '') + '</div><div class="g-in">' + inner + '</div></section>'; }
  function addTo(map, k, v) { map[k] = (map[k] || 0) + v; }
  function pairs(map) { return Object.keys(map).map(function (k) { return [k, map[k]]; }); }

  G.views.home = function (ctx) {
    G.homeHead();
    var has = G.has, is = G.is, money = has('compta'), cur = G.cur();
    /* L'ordre de l'accueil (le propriétaire, 27/12/2026) : bonjour, Alertes et À faire, les périodes, puis les cases (Nouveau voyage et Encaisser d'abord) */
    var first = S.userName.trim() ? S.userName.trim().split(/\s+/)[0] : '', mon = U.isMonday();
    var d = new Date().toLocaleDateString(I.locale(), { weekday: 'long', day: 'numeric', month: 'long' }), sub = '<span data-notr>' + esc(d.charAt(0).toUpperCase() + d.substring(1)) + '</span>';
    if (is.owner() && is.trial() && !is.locked()) {
      var until = G.accessUntil(), left = daysLeft(until);
      if (isFinite(until) && left > (S.aboReady ? 7 : 0)) sub += ' · <span class="' + (left <= 7 ? 'neg fort' : '') + '">' + esc('Essai gratuit · ' + left + ' jour' + (left > 1 ? 's' : '') + " · jusqu'au " + U.date(until)) + '</span>';
    }
    var acts = '';
    if (!is.viewer()) {
      if (has('voyages')) acts += tuileAct('add', '#B45309', 'Nouveau voyage', 'Ajouter', 'data-act="tripNew"');
      if (has('clients')) acts += tuileAct('money', '#047857', 'Encaisser', 'Ouvrir', 'data-go="clients/1"');
    }
    /* Le haut de l'accueil, jusqu'aux périodes, c'est l'entreprise. Téléphone : son logo sur le bleu, puis le bonjour sur fond blanc (v55) ;
       sans logo, le PDG voit la touche pour l'ajouter. Ordinateur : un bandeau bleu à la hauteur de celui du menu, sans vide (v56) */
    var logo = G.logoTag('');
    var h = '<div class="haut">' + (logo !== '' ? '<div class="h-logo">' + logo + '</div>' : '') + '<div class="h-in">' +
      (logo === '' && is.owner() ? '<button type="button" class="h-logo vide" data-go="settings">' + IC('image', 20) + '<span>Ajoutez votre logo</span></button>' : '') +
      '<section class="salut"><div class="grow"><h2>' + esc(mon ? (first ? 'Bonne semaine, ' + first + ' !' : 'Bonne semaine !') : (first ? 'Bonjour ' + first : 'Bonjour')) + '</h2><div class="small">' + sub + '</div>' +
      (mon ? '<div class="small">' + esc(WEEK_BOSS[U.weekOfYear() % WEEK_BOSS.length]) + '</div>' : '') + '</div></section>';
    if (is.viewer()) h += '<div class="card blue">Accès en lecture seule : vous voyez tout, en direct, sans pouvoir modifier.</div>';
    if (!(is.owner() && is.trial() && !is.locked())) h += planBanner();
    h += G.aboNotices();   /* la fin de l'essai ou de l'abonnement approche (js/abos.js) */

    /* Alertes et À faire, côte à côte */
    var al = C.alerts(), toVerify = C.toVerifyCount(), relance = (has('clients') || has('compta')) ? C.clientsToChase() : 0, todo = [];
    var pb = C.pendingBons();
    if (has('inviter') && !is.viewer() && S.resets.length) todo.push([S.resets.length + (S.resets.length > 1 ? ' codes oubliés' : ' code oublié') + ' · ' + str(S.resets[0].driverName), 'Ouvrir', '#B91C1C', '', 'resets']);
    if (G.canApproveBons() && pb.length) todo.push([pb.length + (pb.length > 1 ? ' bons à approuver' : ' bon à approuver') + ' · ' + str(pb[0].byName), 'Ouvrir', '#B91C1C', '', 'bonsPending']);
    if (toVerify > 0) todo.push([toVerify + (toVerify > 1 ? ' reçus à vérifier' : ' reçu à vérifier'), 'Ouvrir', '#92400E', 'activity/0']);
    if (relance > 0) todo.push([relance + (relance > 1 ? ' clients à relancer' : ' client à relancer') + ' · ' + G.cash(C.receivables()), 'Ouvrir', '#92400E', 'clients/1']);
    /* sur un grand écran, chaque boîte montre ses trois premières lignes (v56) */
    function lines(L, none) {
      return '<span class="bl">' + (L.length ? L.slice(0, 3).map(function (x, n) { return '<i>' + esc(x[0]) + (n === 2 && L.length > 3 ? ' …' : '') + '</i>'; }).join('') : '<i>' + esc(none) + '</i>') + '</span>';
    }
    h += '<div class="deux-b"><button type="button" class="boite' + (al.length ? ' rouge' : '') + '" data-go="alerts">' + IC('warning', 22) + '<span class="grow"><b>' + esc('Alertes · ' + al.length) + '</b><small>' +
      esc(al.length ? al.slice(0, 2).map(function (x) { return x[0]; }).join(' · ') + (al.length > 2 ? '…' : '') : 'Rien à signaler') + '</small>' + lines(al, 'Rien à signaler') + '</span></button>' +
      '<button type="button" class="boite" data-act="todo">' + IC('check', 22) + '<span class="grow"><b>' + esc('À faire · ' + todo.length) + '</b><small>' +
      esc(todo.length ? todo.slice(0, 2).map(function (x) { return x[0]; }).join(' · ') + (todo.length > 2 ? '…' : '') : 'Tout est à jour') + '</small>' + lines(todo, 'Tout est à jour') + '</span></button></div></div>';
    ctx.on('todo', function () {
      var sh = ui.sheet("À faire aujourd'hui", '<p class="small muted">' + esc(todo.length ? 'Touchez une ligne pour ouvrir sa page.' : 'Tout est à jour.') + '</p>' + todo.map(function (x, n) {
        return '<button type="button" class="kv dt-l" data-td="' + n + '"><span style="color:' + x[2] + '">' + esc(x[0]) + '</span><b>' + esc(x[1]) + '</b></button>';
      }).join(''));
      sh.el.classList.add('side');
      /* la fenêtre se ferme d'abord (Retour), puis la page ou la fenêtre suivante s'ouvre */
      sh.body.addEventListener('click', function (e) {
        var b = e.target.closest('[data-td]'); if (!b) return;
        var x = todo[+b.getAttribute('data-td')];
        sh.after = function () { if (x[4] && G.common[x[4]]) G.common[x[4]](); else G.go(x[3]); };
        sh.close();
      });
    });

    /* Les périodes */
    var r = range();
    h += ui.chips(["Aujourd'hui", 'Hier', '7 jours', 'Ce mois', hPer === 4 && hFrom > 0 ? U.date(r[0]) + ' → ' + U.date(r[1] - 1) : 'Autres dates'], hPer, 'hPer') + '</div>';   /* fin de .haut */
    ctx.on('hPer', function (a) {
      var k = +a.getAttribute('data-arg');
      if (k !== 4) { hPer = k; G.refresh(); return; }
      ui.form('Autres dates', ui.field('Du', 'from', isoDay(hFrom > 0 ? hFrom : U.periodStart(2)), '', { type: 'date' }) + ui.field('Au', 'to', isoDay(hTo > 0 ? hTo : Date.now()), '', { type: 'date' }), 'Voir', function (sh) {
        var a0 = dayMs(sh.val('from')), b0 = dayMs(sh.val('to'));
        if (a0 <= 0 || b0 <= 0 || b0 < a0) { ui.toast('Choisissez deux dates, la première avant la deuxième.'); return false; }
        hFrom = a0; hTo = b0; hPer = 4;
        return function () { G.refresh(); };
      });
    });

    /* La grille des cases de chiffres, sur la période choisie */
    var trips = S.trips.filter(function (t) { return inR(num(t.departAt), r); }), nv = 0;
    S.trips.forEach(function (t) { if (str(t.status) === 'en_cours') nv++; });
    var fg = C.periodFigures(r[0], r[1]), fuel = 0, fuelL = [], expL = [];
    S.expenses.forEach(function (e) {
      if (!inR(num(e.date), r)) return;
      var line = [U.date(num(e.date)) + ' · ' + str(e.category) + (str(e.truckPlate) !== '' ? ' · ' + str(e.truckPlate) : ''), G.cash(num(e.amount)), '#B91C1C', 'expense/' + str(e.id), C.famOf(str(e.category)).n, num(e.amount)];
      expL.push(line); if (str(e.category) === C.FUEL) { fuel += num(e.amount); fuelL.push([U.date(num(e.date)) + (str(e.byName) !== '' ? ' · ' + str(e.byName) : ''), line[1], line[2], line[3], str(e.truckPlate) !== '' ? str(e.truckPlate) : 'Véhicule pas noté', num(e.amount)]); }
    });
    var tu = tuile('route', '#1E3A8A', 'Voyages', String(trips.length), 'v');
    if (money) tu += tuile('receipt', '#1E3A8A', "Chiffre d'affaires · " + cur, U.money(fg[0]), 'ca');
    if (money || has('clients')) tu += tuile('money', '#047857', 'Encaissé · ' + cur, U.money(fg[1]), 'enc', '', '#047857') + tuile('box', '#B91C1C', 'À encaisser · ' + cur, U.money(C.receivables()), '', 'clients/1', C.receivables() > 0 ? '#B91C1C' : '');
    if (money) tu += tuile('receipt', '#92400E', 'Dépenses · ' + cur, U.money(fg[2]), 'dep') + tuile('fuel', '#2563EB', 'Carburant · ' + cur, U.money(fuel), 'fuel') +
      tuile('trend_up', fg[0] - fg[2] >= 0 ? '#047857' : '#B91C1C', 'Bénéfice · ' + cur, (fg[0] - fg[2] > 0 ? '+' : '') + U.money(fg[0] - fg[2]), 'ben', '', fg[0] - fg[2] >= 0 ? '#047857' : '#B91C1C');
    tu += tuile('receipt', '#92400E', 'Dépenses à vérifier', String(toVerify), '', 'activity/0');
    h += '<div class="tuiles acc">' + acts + tu + '</div>';
    ctx.on('stat', function (a) {
      var k = a.getAttribute('data-arg'), L = [], per = U.date(r[0]) + ' → ' + U.date(r[1] - 1);
      if (k === 'v' || k === 'ca') {
        trips.slice().sort(function (x, y) { return num(y.departAt) - num(x.departAt); }).forEach(function (t) { L.push([U.date(num(t.departAt)) + ' · ' + C.route(t), G.cash(num(t.price)), '', 'trip/' + str(t.id), str(t.client) !== '' ? str(t.client) : 'Sans client', num(t.price)]); });
        ui.detail(k === 'v' ? 'Voyages' : "Chiffre d'affaires", k === 'v' ? String(trips.length) : G.cash(fg[0]), '', L, 'Les voyages partis du ' + per + '.');
      } else if (k === 'enc') {
        S.payments.forEach(function (p) { if (p.cancelled === true || !inR(num(p.date), r)) return; var c = U.find(S.clients, str(p.clientId)); L.push([U.date(num(p.date)) + ' · ' + U.dash(str(p.method)), '+' + G.cash(num(p.amount)), '#047857', c ? 'client/' + str(c.id) : '', c ? str(c.name) : 'Sans client', num(p.amount)]); });
        ui.detail('Encaissé', G.cash(fg[1]), '#047857', L, 'Les paiements reçus du ' + per + '.');
      } else if (k === 'dep') ui.detail('Dépenses', G.cash(fg[2]), '#B91C1C', expL, 'Les dépenses du ' + per + ' ; les salaires et les avances versés sont comptés dans le total.', { gtr: 1 });
      else if (k === 'fuel') ui.detail('Carburant', G.cash(fuel), '#2563EB', fuelL, 'Les pleins du ' + per + '.');
      else if (k === 'ben') ui.detail('Bénéfice', G.cash(fg[0] - fg[2]), fg[0] - fg[2] >= 0 ? '#047857' : '#B91C1C', [["Chiffre d'affaires", G.cash(fg[0]), ''], ['Dépenses', '− ' + G.cash(fg[2]), '#B91C1C'], ['Bénéfice', G.cash(fg[0] - fg[2]), fg[0] - fg[2] >= 0 ? '#047857' : '#B91C1C']], 'Du ' + per + ' : le prix des voyages, moins les dépenses.');
    });
    if (is.owner()) h += setupProgress();

    /* Voyages en cours */
    var vr = [], st = C.sortedTrips();
    for (var i = 0; i < st.length && vr.length < 5; i++) {
      var t = st[i];
      if (str(t.status) !== 'en_cours') continue;
      vr.push(ui.row({ icon: 'route', color: t.tracking === true ? '#047857' : '#1E3A8A', title: C.route(t), sub: U.dash(str(t.driverName)) + (num(t.lastAt) > 0 ? ' · vu ' + U.ago(num(t.lastAt)) : ''), go: 'trip/' + str(t.id) }));
    }
    if (!vr.length) vr.push(ui.row({ icon: 'route', color: '#4B5563', title: 'Aucun voyage en cours' }));
    var voy = cadre(ui.listHeader('Voyages en cours', 'Tout voir', 'trips/0') + ui.list(vr));

    /* Le bénéfice de chaque mois (les 4 derniers) */
    var ben = '';
    if (money) {
      var br = [], k = new Date(C.monthStart());
      for (var m = 0; m < 4; m++) {
        var ms = k.getTime(), f2 = C.periodFigures(ms, C.nextMonth(ms)), bn = f2[0] - f2[2];
        if (m === 0 || f2[0] > 0 || f2[2] > 0) br.push(ui.row({ title: C.monthName(ms), sub: 'recettes ' + U.money(f2[0]) + ' · dépenses ' + G.cash(f2[2]), val: (bn > 0 ? '+' : '') + G.cash(bn), valCls: bn >= 0 ? 'pos' : 'neg', go: 'month/' + ms }));
        k.setMonth(k.getMonth() - 1);
      }
      ben = cadre(ui.listHeader('Bénéfice de chaque mois', 'Tout voir', 'compta/0') + ui.list(br));
    }
    /* Le bas de l'écran, comme Gestion SU : graphiques des 6 derniers mois, meilleurs clients, dépenses par type, moyens de paiement, voyages récents */
    var bas = '', vide = 'Rien sur la période.';
    if (money) {
      var ml = [], mA = [], mB = [], mE = [], kk = new Date(C.monthStart()); kk.setMonth(kk.getMonth() - 5);
      for (var q = 0; q < 6; q++) {
        var m0 = kk.getTime(), f6 = C.periodFigures(m0, C.nextMonth(m0));
        ml.push(('0' + (kk.getMonth() + 1)).slice(-2) + '/' + String(kk.getFullYear()).slice(-2)); mA.push(f6[0]); mE.push(f6[1]); mB.push(f6[2]);
        kk.setMonth(kk.getMonth() + 1);
      }
      var byCl = {}, byCat = {};
      trips.forEach(function (t) { if (t.cancelled === true) return; var c = U.find(S.clients, str(t.clientId)); addTo(byCl, c ? str(c.name) : (str(t.client) !== '' ? str(t.client) : 'Sans client'), num(t.price)); });
      S.expenses.forEach(function (e) { if (e.cancelled === true || !inR(num(e.date), r)) return; addTo(byCat, U.dash(str(e.category)), num(e.amount)); });
      bas += '<div class="cols g-2"><div>' + bloc('Recettes et dépenses', bars(ml, mA, mB, 'Recettes', 'Dépenses'), 'Tout voir', 'compta/0') + '</div><div>' + bloc('Meilleurs clients', donut(pairs(byCl), vide), 'Tout voir', 'clients/0') + '</div></div>' +
        '<div class="cols g-2"><div>' + bloc('Encaissé et dépensé', lines(ml, mE, mB, 'Encaissé', 'Dépensé')) + '</div><div>' + bloc('Dépenses par type', donut(pairs(byCat), vide), 'Tout voir', 'activity/1') + '</div></div>';
    }
    var pm = '';
    if (money || has('clients')) {
      var byM = {};
      S.payments.forEach(function (p) { if (p.cancelled === true || !inR(num(p.date), r)) return; addTo(byM, U.dash(str(p.method)), num(p.amount)); });
      pm = bloc('Argent reçu par moyen de paiement', modes(pairs(byM), vide));
    }
    var rec = S.trips.filter(function (t) { return t.cancelled !== true; }).sort(function (x, y) { return num(y.departAt) - num(x.departAt); }).slice(0, 5).map(function (t) {
      return ui.row({ icon: 'route', color: '#1E3A8A', title: C.route(t), sub: U.date(num(t.departAt)) + ' · ' + U.dash(str(t.truckPlate)) + (str(t.client) !== '' ? ' · ' + str(t.client) : ''), val: money ? G.cash(num(t.price)) : '', go: 'trip/' + str(t.id) });
    });
    var recent = rec.length ? cadre(ui.listHeader('Voyages récents', 'Tout voir', 'trips/1') + ui.list(rec)) : '';
    bas += '<div class="cols g-2"><div>' + pm + '</div><div>' + recent + '</div></div>';
    ctx.on('support', function () { G.openSupport(); });
    return '<div class="accueil">' + h + '<div class="cols"><div>' + voy + goodNews() + '</div><div>' + ben + '</div></div>' + bas + '</div>';
  };
})();
