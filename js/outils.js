/* Gestion Transport Pro — petits outils communs (mêmes règles que Ui.java et MainActivity.java de l'application Android :
   montants, dates, « il y a 5 min »…). Tout texte venant des données passe par esc() avant d'être mis dans la page. */
(function () {
  'use strict';
  var U = {};
  var DAY = 86400000;

  U.str = function (o) { return o == null ? '' : String(o); };
  U.dash = function (s) { return s == null || s === '' ? '-' : String(s); };
  /* « 45 000 », « 45.000 », « 45000 FCFA » → 45000 : seulement les chiffres (comme Ui.parseMoney) */
  U.parseMoney = function (s) {
    s = String(s == null ? '' : s);
    /* « 350,75 » (dirhams, dinars, cedis, rands…) : arrondi à 351, jamais lu 35 075 ; « 45.000 » et « 1,500 » restent des milliers (v45) */
    var c = /^([\d\s\u00a0\u202f.,]*)[.,](\d{0,2})\s*$/.exec(s), up = c && c[2] !== '' && +(c[2] + '0').slice(0, 2) >= 50 ? 1 : 0;
    var d = (c ? c[1] : s).replace(/[^0-9]/g, '');
    if (up) return d ? parseInt(d, 10) + 1 : 1;
    if (!d) return 0;
    var v = parseInt(d, 10);
    return isNaN(v) ? 0 : v;
  };
  /* Une somme pendant qu'on l'écrit : « 1500 » → « 1 500 » ; une virgule ou un point reste, avec 2 chiffres au plus (les centimes) */
  U.moneyTyping = function (v) {
    var c = /^([\d\s\u00a0\u202f]*)[.,](\d{0,2})$/.exec(v), d = (c ? c[1] : v).replace(/[^0-9]/g, '');
    if (d === '') return '';
    return U.money(parseInt(d, 10)).replace(/\u00a0/g, ' ') + (c ? ',' + c[2] : '');
  };
  U.num = function (o) {
    if (typeof o === 'number') return isFinite(o) ? Math.trunc(o) : 0;
    if (typeof o === 'string') return U.parseMoney(o);
    return 0;
  };
  U.dbl = function (o) {
    if (typeof o === 'number') return isFinite(o) ? o : 0;
    if (typeof o === 'string') { var c = o.trim().replace(/,/g, '.').replace(/[^0-9.]/g, ''), v = c ? parseFloat(c) : 0; return isNaN(v) ? 0 : v; }
    return 0;
  };
  U.yes = function (o) { return o === true; };
  U.mapOf = function (o) { return o && typeof o === 'object' && !Array.isArray(o) ? o : null; };
  U.find = function (list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; };

  /* 1000000 → « 1 000 000 » (espaces insécables) */
  U.money = function (v) {
    v = U.num(v);
    var neg = v < 0, s = String(Math.abs(v)), b = '', n = 0;
    for (var i = s.length - 1; i >= 0; i--) { b = s.charAt(i) + b; if (++n % 3 === 0 && i > 0) b = '\u00a0' + b; }
    return (neg ? '-' : '') + b;
  };
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  U.time = function (ms) { if (!(ms > 0)) return ''; var d = new Date(ms); return p2(d.getHours()) + ':' + p2(d.getMinutes()); };
  U.date = function (ms) { if (!(ms > 0)) return '—'; var d = new Date(ms); return p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + d.getFullYear(); };
  U.dateTime = function (ms) { if (!(ms > 0)) return '—'; return U.date(ms) + '\u00a0' + U.time(ms); };
  U.startOfDay = function (ms) { var d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };
  U.daysUntil = function (ms) { return Math.round((U.startOfDay(ms) - U.startOfDay(Date.now())) / DAY); };
  /* « aujourd'hui 14:05 », « hier 09:12 » ou « 12/11/2026 » */
  U.when = function (ms) {
    if (!(ms > 0)) return '—';
    var d = U.daysUntil(ms);
    if (d === 0) return "aujourd'hui " + U.time(ms);
    if (d === -1) return 'hier ' + U.time(ms);
    return U.date(ms);
  };
  U.ago = function (ms) {
    if (!(ms > 0)) return 'jamais';
    var m = Math.floor((Date.now() - ms) / 60000);
    if (m < 1) return "à l'instant";
    if (m < 60) return 'il y a ' + m + ' min';
    if (m < 24 * 60) return 'il y a ' + Math.floor(m / 60) + ' h ' + (m % 60 > 0 ? (m % 60) + ' min' : '');
    return 'le ' + U.dateTime(ms);
  };
  /* Début de la période : 0 jour, 1 semaine (lundi), 2 mois, 3 année */
  U.periodStart = function (period) {
    var d = new Date(U.startOfDay(Date.now()));
    if (period === 1) { while (d.getDay() !== 1) d.setDate(d.getDate() - 1); }
    else if (period === 2) d.setDate(1);
    else if (period === 3) { d.setMonth(0); d.setDate(1); }
    return d.getTime();
  };
  U.isMonday = function () { return new Date().getDay() === 1; };
  /* Numéro de la semaine dans l'année (comme Calendar.WEEK_OF_YEAR en France : semaine ISO) */
  U.weekOfYear = function () {
    var d = new Date(); d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
    var w1 = new Date(d.getFullYear(), 0, 4);
    return 1 + Math.round(((d - w1) / DAY - 3 + ((w1.getDay() + 6) % 7)) / 7);
  };

  U.esc = function (s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };
  /* Pour chercher : sans accents, en minuscules */
  U.norm = function (s) {
    s = String(s == null ? '' : s).toLowerCase();
    try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) { }
    return s;
  };
  /* Sans accents ni espaces : « 150000 » trouve « 150 000 », « cheikhmbow » trouve « Cheikh Mbow » (flat, found) */
  U.flat = function (s) { return U.norm(s).replace(/[\s\u00a0\u202f]/g, ''); };
  U.found = function (query, key) { var q = U.flat(query); return q === '' || U.flat(key).indexOf(q) >= 0; };
  /* « 15,01 » → 15.01 (parseDouble, parsePrice) */
  U.parseDouble = function (s) { var c = String(s == null ? '' : s).trim().replace(',', '.').replace(/[^0-9.]/g, ''), v = parseFloat(c); return isNaN(v) ? 0 : v; };
  U.parsePrice = function (s) { return Math.round(U.parseDouble(s) * 100) / 100; };
  U.plural = function (n, one, many) { return n + ' ' + (n > 1 ? many : one); };
  /* Tableau trié par date, la plus récente en haut (copie) */
  U.newest = function (list, key) { return list.slice().sort(function (a, b) { return U.num(b[key]) - U.num(a[key]); }); };
  U.DAY = DAY;
  window.GTP_U = U;
})();
