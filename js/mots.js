/* Gestion Transport Pro — montant en toutes lettres, pour les factures : 850000 → « huit cent cinquante mille ».
   Repris de Words.java (français, anglais, espagnol, portugais, arabe) : les deux doivent écrire la même chose. */
(function () {
  'use strict';
  var U = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize'];
  var T = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante'];
  function fl(a, b) { return Math.floor(a / b); }
  function ends(s, e) { return s.length >= e.length && s.substring(s.length - e.length) === e; }
  function below100(n) {
    if (n < 17) return U[n];
    if (n < 20) return 'dix-' + U[n - 10];
    if (n < 70) { var d = fl(n, 10), r = n % 10; if (r === 0) return T[d]; if (r === 1) return T[d] + ' et un'; return T[d] + '-' + U[r]; }
    if (n < 80) return n === 71 ? 'soixante et onze' : 'soixante-' + below100(n - 60);
    if (n === 80) return 'quatre-vingts';
    return 'quatre-vingt-' + below100(n - 80);
  }
  function below1000(n) {
    var h = fl(n, 100), r = n % 100, s = '';
    if (h === 1) s = 'cent'; else if (h > 1) s = below100(h) + ' cent' + (r === 0 ? 's' : '');
    if (r > 0) s = (s === '' ? '' : s + ' ') + below100(r);
    return s;
  }
  function beforeMille(n) {
    var s = below1000(n);
    if (ends(s, 'cents')) s = s.substring(0, s.length - 1);
    if (ends(s, 'vingts')) s = s.substring(0, s.length - 1);
    return s;
  }
  function groups(n) { return [fl(n, 1e9), fl(n, 1e6) % 1000, fl(n, 1000) % 1000, n % 1000]; }
  function fr(n) {
    if (n < 0) return 'moins ' + fr(-n);
    if (n === 0) return 'zéro';
    var g = groups(n), md = g[0], mi = g[1], th = g[2], r = g[3], sb = '';
    if (md > 0) sb += below1000(md) + (md > 1 ? ' milliards' : ' milliard');
    if (mi > 0) { if (sb) sb += ' '; sb += below1000(mi) + (mi > 1 ? ' millions' : ' million'); }
    if (th > 0) { if (sb) sb += ' '; sb += th === 1 ? 'mille' : beforeMille(th) + ' mille'; }
    if (r > 0) { if (sb) sb += ' '; sb += below1000(r); }
    return sb;
  }
  /* Espagnol */
  var SU = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte',
    'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
  var ST = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
  var SH = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];
  function es100(n) { if (n < 30) return SU[n]; return ST[fl(n, 10)] + (n % 10 > 0 ? ' y ' + SU[n % 10] : ''); }
  function es1000(n) {
    if (n === 100) return 'cien';
    var h = fl(n, 100), r = n % 100, s = h > 0 ? SH[h] : '';
    if (r > 0) s = (s === '' ? '' : s + ' ') + es100(r);
    return s;
  }
  function esApoc(s) {
    if (ends(s, 'veintiuno')) return s.substring(0, s.length - 9) + 'veintiún';
    if (ends(s, 'uno')) return s.substring(0, s.length - 1);
    return s;
  }
  function es(n) {
    if (n < 0) return 'menos ' + es(-n);
    if (n === 0) return 'cero';
    var g = groups(n), md = g[0], mi = g[1], th = g[2], r = g[3], sb = '';
    if (md > 0) sb += md === 1 ? 'mil millones' : esApoc(es1000(md)) + ' mil millones';
    if (mi > 0) { if (sb) sb += ' '; sb += mi === 1 ? 'un millón' : esApoc(es1000(mi)) + ' millones'; }
    if (th > 0) { if (sb) sb += ' '; sb += th === 1 ? 'mil' : esApoc(es1000(th)) + ' mil'; }
    if (r > 0) { if (sb) sb += ' '; sb += es1000(r); }
    return sb;
  }
  /* Anglais */
  var EU = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  var ET = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  function en100(n) { if (n < 20) return EU[n]; return ET[fl(n, 10)] + (n % 10 > 0 ? '-' + EU[n % 10] : ''); }
  function en1000(n) { var h = fl(n, 100), r = n % 100; if (h === 0) return en100(r); return EU[h] + ' hundred' + (r > 0 ? ' and ' + en100(r) : ''); }
  function en(n) {
    if (n < 0) return 'minus ' + en(-n);
    if (n === 0) return 'zero';
    var div = [1e9, 1e6, 1000], name = [' billion', ' million', ' thousand'], sb = '', rest = n, i, g;
    for (i = 0; i < 3; i++) { g = fl(rest, div[i]); rest %= div[i]; if (g > 0) { if (sb) sb += ' '; sb += en1000(g) + name[i]; } }
    if (rest > 0) { if (sb) sb += rest < 100 ? ' and ' : ' '; sb += en1000(rest); }
    return sb;
  }
  /* Portugais */
  var PU = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezasseis', 'dezassete', 'dezoito', 'dezanove'];
  var PT = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
  var PH = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
  function pt100(n) { if (n < 20) return PU[n]; return PT[fl(n, 10)] + (n % 10 > 0 ? ' e ' + PU[n % 10] : ''); }
  function pt1000(n) { if (n === 100) return 'cem'; var h = fl(n, 100), r = n % 100; if (h === 0) return pt100(r); return PH[h] + (r > 0 ? ' e ' + pt100(r) : ''); }
  function pt(n) {
    if (n < 0) return 'menos ' + pt(-n);
    if (n === 0) return 'zero';
    var g = groups(n), bi = g[0], mi = g[1], th = g[2], r = g[3], parts = [], sb = '', i;
    if (bi > 0) parts.push(bi === 1 ? 'mil milhões' : pt1000(bi) + ' mil milhões');
    if (mi > 0) parts.push(mi === 1 ? 'um milhão' : pt1000(mi) + ' milhões');
    if (th > 0) parts.push(th === 1 ? 'mil' : pt1000(th) + ' mil');
    if (r > 0) parts.push(pt1000(r));
    for (i = 0; i < parts.length; i++) {
      if (i > 0) sb += (i === parts.length - 1 && (r < 100 || r % 100 === 0) && r > 0) ? ' e ' : ' ';
      sb += parts[i];
    }
    return sb;
  }
  /* Arabe */
  var AU = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
  var AT = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
  var AH = ['', 'مائة', 'مئتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];
  function ar100(n) { if (n < 20) return AU[n]; var u = n % 10; return u === 0 ? AT[fl(n, 10)] : AU[u] + ' و' + AT[fl(n, 10)]; }
  function ar1000(n) { var h = fl(n, 100), r = n % 100; if (h === 0) return ar100(r); return AH[h] + (r > 0 ? ' و' + ar100(r) : ''); }
  function arGroup(g, one, two, few) { if (g === 1) return one; if (g === 2) return two; if (g >= 3 && g <= 10) return AU[g] + ' ' + few; return ar1000(g) + ' ' + one; }
  function ar(n) {
    if (n < 0) return 'ناقص ' + ar(-n);
    if (n === 0) return 'صفر';
    var g = groups(n), bi = g[0], mi = g[1], th = g[2], r = g[3], parts = [];
    if (bi > 0) parts.push(arGroup(bi, 'مليار', 'ملياران', 'مليارات'));
    if (mi > 0) parts.push(arGroup(mi, 'مليون', 'مليونان', 'ملايين'));
    if (th > 0) parts.push(arGroup(th, 'ألف', 'ألفان', 'آلاف'));
    if (r > 0) parts.push(ar1000(r));
    return parts.join(' و');
  }
  var M = { of: function (n, lang) { n = Math.round(Number(n) || 0); return lang === 'en' ? en(n) : lang === 'pt' ? pt(n) : lang === 'ar' ? ar(n) : lang === 'es' ? es(n) : fr(n); } };
  if (typeof window !== 'undefined') window.GTP_MOTS = M;
  if (typeof module !== 'undefined') module.exports = M;
})();
