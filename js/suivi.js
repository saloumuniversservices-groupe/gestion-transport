/* Gestion Transport Pro — Flotte : « Suivi en direct » (carte de tous les véhicules en route) et « À surveiller ».
   Repris de renderLive() et renderAlerts() de MainActivity.java. Les positions viennent du téléphone du chauffeur :
   l'application Android suit le trajet même écran éteint ; sur iPhone, le logiciel suit tant qu'il reste ouvert à l'écran (js/chauffeur.js, v62). */
(function () {
  'use strict';
  var G = window.GTP, S = G.S, U = window.GTP_U, IC = window.GTP_IC, C = G.calc, ui = G.ui;
  var esc = U.esc, str = U.str, num = U.num, dbl = U.dbl, find = U.find;
  var BLUE = '#1E3A8A', BLUE_BG = '#EFF6FF', GREEN = '#047857', GREEN_BG = '#ECFDF5', RED = '#B91C1C', ORANGE = '#92400E', ORANGE_BG = '#FEF3C7';

  /* Les onglets de la rubrique Véhicules, les mêmes que ses lignes du menu (v41 ; avant : Véhicules, Chauffeurs et Suivi en direct mélangés) */
  G.fleetTabs = function (active) { var n = C.alerts().length; return ui.tabs(['Liste des véhicules', 'À surveiller' + (n ? ' (' + n + ')' : '')], active, '', ['trucks', 'alerts']); };

  G.views.live = function (ctx) {
    var live = S.trips.filter(function (t) { return str(t.status) === 'en_cours' && num(t.lastAt) > 0; });
    live.sort(function (a, b) { return num(b.lastAt) - num(a.lastAt); });
    ctx.head({ title: 'Suivi en direct', sub: live.length + ' véhicule' + (live.length > 1 ? 's' : '') + ' suivi' + (live.length > 1 ? 's' : '') });
    var h = G.tripTabs(4), m;
    if (S.trucks.length) {
      var et = [[], [], []];
      S.trucks.forEach(function (t) { var st = str(t.status); et[st === 'en_route' ? 0 : st === 'garage' ? 2 : 1].push(t); });
      h += ui.band([['En route', String(et[0].length), '', '0'], ['Disponibles', String(et[1].length), '#86EFAC', '1'], ['Au garage', String(et[2].length), et[2].length ? '#FCD34D' : '', '2']]);
      ctx.on('stat', function (a) {
        var k = +a.getAttribute('data-arg');
        ui.detail(['En route', 'Disponibles', 'Au garage'][k], String(et[k].length), '', et[k].map(function (t) { var d = find(S.drivers, str(t.driverId)); return [str(t.plate) + ' · ' + C.vtypeLabel(t), d ? str(d.name) : '', '', 'truck/' + str(t.id)]; }), 'Touchez un véhicule pour ouvrir sa fiche.');
      });
    }
    if (!live.length) m = ui.note("Aucun véhicule n'envoie sa position pour l'instant. Le suivi démarre quand le chauffeur appuie sur « Démarrer le trajet ».");
    else {
      m = G.mapBox('fleet', { line: [], markers: live.map(function (t) {
        return { lat: dbl(t.lastLat), lng: dbl(t.lastLng), label: str(t.truckPlate) + ' · ' + U.ago(num(t.lastAt)), color: t.tracking === true ? '#16A34A' : '#F59E0B' };
      }) }, 300);
      m += '<div class="list plat">' + live.map(function (t) {
        var on = t.tracking === true;
        return '<button type="button" class="item" data-go="trip/' + esc(str(t.id)) + '">' + ui.badge('truck', on ? GREEN : ORANGE, on ? GREEN_BG : ORANGE_BG, 36) +
          '<span class="grow"><b data-notr>' + esc(str(t.truckPlate) + ' · ' + str(t.driverName)) + '</b><span>' + esc(C.route(t)) + '</span></span>' +
          '<span class="val small" style="color:' + (on ? GREEN : ORANGE) + '">' + esc(U.ago(num(t.lastAt))) + '</span>' + IC('chevron', 18, 'chev') + '</button>';
      }).join('') + '</div>';
    }
    h += ui.section('Carte', 'map', GREEN, m);
    ctx.after(G.mapsMount);
    return h;
  };

  var alFilter = 0;
  G.views.alerts = function (ctx) {
    var al = C.alerts();
    ctx.head({ title: 'À surveiller', sub: al.length ? 'Documents, vidanges, carburant et contrôles' : 'Tout est à jour' });
    ctx.on('alFilter', function (a) { alFilter = +a.getAttribute('data-arg'); G.refresh(); });
    var h = G.fleetTabs(1), nr = 0, rows = [];
    if (!al.length) return h + '<div class="card"><p class="muted">Rien à signaler pour l\'instant.</p></div>';
    al.forEach(function (x) { if (x[2] === 'r') nr++; });
    if (alFilter === 1 && !nr) alFilter = 0;
    if (alFilter === 2 && nr === al.length) alFilter = 0;
    /* le plus pressé d'abord (rouge), puis ce qui arrive bientôt (orange) */
    al.filter(function (x) { return x[2] === 'r'; }).concat(al.filter(function (x) { return x[2] !== 'r'; })).forEach(function (x) {
      var go = C.alertTarget(x[0]), red = x[2] === 'r';
      if ((alFilter === 1 && !red) || (alFilter === 2 && red)) return;
      rows.push('<' + (go ? 'button type="button" data-go="' + esc(go) + '"' : 'div') + ' class="item" data-k="' + esc(U.norm(x[0] + ' ' + x[1])) + '">' + ui.badge('warning', red ? RED : ORANGE, red ? '#FEE2E2' : ORANGE_BG, 36) +
        '<span class="grow"><b>' + esc(x[0]) + '</b><span style="color:' + (red ? RED : ORANGE) + '">' + esc(x[1]) + '</span></span>' + ui.pill(red ? 'Urgent' : 'Bientôt', red ? '#FEE2E2' : ORANGE_BG, red ? '#991B1B' : ORANGE) + (go ? IC('chevron', 18, 'chev') : '') + '</' + (go ? 'button' : 'div') + '>');
    });
    return h + ui.search('Chercher : véhicule, chauffeur, papier…', rows.length) + ui.filters([['État', ui.chips(['Tous ' + al.length, 'Urgents ' + nr, 'Bientôt ' + (al.length - nr)], alFilter, 'alFilter')]]) +
      ui.box(rows, ui.th('À surveiller', 'Détail', { badge: 36, pill: 'État' })) + '<p class="small muted">Touchez une ligne pour ouvrir la fiche du véhicule ou du chauffeur.</p>';
  };
})();
