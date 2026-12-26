/* Gestion Transport Pro — la carte (Leaflet, mêmes tuiles Esri que l'application : MAP_HTML de MainActivity.java).
   Une carte est gardée en mémoire sous son nom : quand la page se redessine (nouvelle position reçue), la même carte est
   reposée à sa place, sans se recharger ni perdre son zoom. Leaflet n'est chargé que si une carte est affichée. */
(function () {
  'use strict';
  var G = window.GTP;
  var CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css', JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
  var TILES = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';
  var maps = {}, data = {}, loading = null;

  function load() {
    if (window.L) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise(function (ok, ko) {
      var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = CSS; document.head.appendChild(l);
      var s = document.createElement('script'); s.src = JS; s.onload = function () { ok(); };
      s.onerror = function () { loading = null; ko(new Error('carte')); };
      document.head.appendChild(s);
    });
    return loading;
  }
  /* Même dessin que setData() de l'application : trajet bleu, point de départ vert, véhicules en gros points. */
  function setData(m, d) {
    var L = window.L, b = [], json = JSON.stringify(d);
    if (json === m.json) return;
    m.json = json;
    m.layer.clearLayers();
    if (d.line && d.line.length > 1) {
      L.polyline(d.line, { color: '#1E3A8A', weight: 4, opacity: 0.85 }).addTo(m.layer); b = b.concat(d.line);
      L.circleMarker(d.line[0], { radius: 7, color: '#fff', weight: 2, fillColor: '#16A34A', fillOpacity: 1 }).bindTooltip(window.GTP_I18N.t('Départ')).addTo(m.layer);
    }
    (d.markers || []).forEach(function (k) {
      L.circleMarker([k.lat, k.lng], { radius: 10, color: '#fff', weight: 3, fillColor: k.color, fillOpacity: 1 })
        .bindTooltip(k.label, { permanent: d.markers.length < 4, direction: 'top', className: 'map-lbl' }).addTo(m.layer);
      b.push([k.lat, k.lng]);
    });
    if (b.length && m.first) { if (b.length === 1) m.map.setView(b[0], 13); else m.map.fitBounds(b, { padding: [30, 30], maxZoom: 15 }); m.first = false; }
  }
  function mount(key, slot) {
    var m = maps[key];
    if (!m) { m = maps[key] = { el: document.createElement('div'), map: null, layer: null, first: true, json: '' }; m.el.className = 'map-in'; }
    slot.appendChild(m.el);
    load().then(function () {
      var L = window.L;
      if (!m.map) {
        m.map = L.map(m.el, { zoomControl: true }).setView([14.5, -14.5], 6);
        L.tileLayer(TILES, { maxZoom: 19, attribution: 'Tiles &copy; Esri' }).addTo(m.map);
        m.layer = L.layerGroup().addTo(m.map);
      } else m.map.invalidateSize();
      if (data[key]) setData(m, data[key]);
    }, function () { slot.innerHTML = '<p class="muted small">Carte indisponible : vérifiez la connexion Internet.</p>'; });
  }
  /* Emplacement d'une carte dans une page ; elle y est posée juste après l'affichage (ctx.after(G.mapsMount)). */
  G.mapBox = function (key, d, height) { data[key] = d; return '<div class="map" data-map="' + key + '" style="height:' + (height || 300) + 'px"></div>'; };
  G.mapsMount = function (root) {
    var l = (root || document).querySelectorAll('[data-map]');
    Array.prototype.forEach.call(l, function (slot) { mount(slot.getAttribute('data-map'), slot); });
  };
  G.mapDrop = function (key) { var m = maps[key]; if (m && m.map) try { m.map.remove(); } catch (e) { } delete maps[key]; delete data[key]; };
})();
