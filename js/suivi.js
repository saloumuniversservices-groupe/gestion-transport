/* Gestion Transport Pro — Flotte : « Suivi en direct » (carte de tous les véhicules en route) et « À surveiller ».
   Repris de renderLive() et renderAlerts() de MainActivity.java. Les positions viennent de l'application Android du chauffeur :
   elle seule suit le trajet du départ au retour, même écran éteint. */
(function () {
  'use strict';
  var G = window.GTP, S = G.S, U = window.GTP_U, IC = window.GTP_IC, C = G.calc, ui = G.ui;
  var esc = U.esc, str = U.str, num = U.num, dbl = U.dbl;
  var BLUE = '#1E3A8A', BLUE_BG = '#EFF6FF', GREEN = '#047857', GREEN_BG = '#ECFDF5', RED = '#B91C1C', ORANGE = '#92400E', ORANGE_BG = '#FEF3C7';

  /* Onglets de la flotte (fleetTabs) */
  G.fleetTabs = function (active) { return ui.tabs(['Véhicules', 'Chauffeurs', 'Suivi en direct'], active, '', ['trucks', 'drivers', 'live']); };

  G.views.live = function (ctx) {
    var live = S.trips.filter(function (t) { return str(t.status) === 'en_cours' && num(t.lastAt) > 0; });
    live.sort(function (a, b) { return num(b.lastAt) - num(a.lastAt); });
    ctx.head({ title: 'Suivi en direct', sub: live.length + ' véhicule' + (live.length > 1 ? 's' : '') + ' suivi' + (live.length > 1 ? 's' : '') });
    var h = G.fleetTabs(2), m;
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
    if (S.trucks.length) {
      var route = 0, dispo = 0, garage = 0;
      S.trucks.forEach(function (t) { var st = str(t.status); if (st === 'en_route') route++; else if (st === 'garage') garage++; else dispo++; });
      h += ui.section('État des véhicules', 'truck', BLUE, '<div class="pills">' + ui.pill(route + ' en route', BLUE_BG, BLUE) + ui.pill(dispo + (dispo > 1 ? ' disponibles' : ' disponible'), GREEN_BG, '#065F46') + ui.pill(garage + ' au garage', ORANGE_BG, ORANGE) + '</div>');
    }
    ctx.after(G.mapsMount);
    return h;
  };

  G.views.alerts = function (ctx) {
    var al = C.alerts();
    ctx.head({ title: 'À surveiller', sub: al.length ? 'Documents, vidanges, carburant et contrôles' : 'Tout est à jour' });
    var h = '<p class="small muted sous">Touchez une ligne pour ouvrir la fiche du véhicule ou du chauffeur.</p>';
    if (!al.length) return h + '<div class="card"><p class="muted">Rien à signaler pour l\'instant.</p></div>';
    return h + '<div class="list">' + al.map(function (x) {
      var go = C.alertTarget(x[0]), red = x[2] === 'r';
      return '<' + (go ? 'button type="button" data-go="' + esc(go) + '"' : 'div') + ' class="item">' + ui.badge('warning', red ? RED : ORANGE, red ? '#FEE2E2' : ORANGE_BG, 36) +
        '<span class="grow"><b>' + esc(x[0]) + '</b><span style="color:' + (red ? RED : ORANGE) + '">' + esc(x[1]) + '</span></span>' + (go ? IC('chevron', 18, 'chev') : '') + '</' + (go ? 'button' : 'div') + '>';
    }).join('') + '</div>';
  };
})();
