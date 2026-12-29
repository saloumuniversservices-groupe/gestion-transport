/* Gestion Transport Pro — petit moteur de mise en page PDF (A4) : titres, textes, tableaux, sauts de page automatiques.
   Repris de Pdf.java : mêmes mesures (595 × 842 points, marge 40), mêmes couleurs, mêmes fonctions (textAt, text, row, total, section, kpis, image).
   Sans aucune dépendance : chaque page est dessinée sur un canevas (le navigateur sait écrire toutes les langues, l'arabe compris),
   puis rangée comme une image nette dans un vrai fichier PDF écrit ici à la main. */
(function () {
  'use strict';
  var G = window.GTP, I = window.GTP_I18N, U = window.GTP_U;
  var W = 595, H = 842, M = 40, SCALE = 2.5, FONT = 'Roboto, "Segoe UI", "Helvetica Neue", Arial, "Noto Sans", "Noto Sans Arabic", sans-serif';
  var COL = { NAVY: '#13213F', BLUE: '#1E3A8A', GREY: '#6B7280', LINE: '#E5E7EB', LIGHT: '#F3F4F6', GREEN: '#047857', RED: '#B91C1C', INK: '#111827', AMBER: '#F59E0B', WHITE: '#FFFFFF' };
  var LH = 1.29;            /* hauteur d'une ligne (police × 1,172 × interligne 1,1 de l'application) */
  var mctx = null;
  function measurer() { if (!mctx) mctx = document.createElement('canvas').getContext('2d'); return mctx; }
  function font(size, bold) { return (bold ? 'bold ' : '') + size + 'px ' + FONT; }
  function isRtl(s) { var m = /[A-Za-z\u00C0-\u024F\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/.exec(s); return !!m && /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/.test(m[0]); }
  /* Coupe un texte en lignes qui tiennent dans la largeur (comme StaticLayout) */
  function wrap(ctx, s, width) {
    var out = [];
    String(s).split('\n').forEach(function (par) {
      var words = par.split(' '), line = '', i, w, t, k, part;
      for (i = 0; i < words.length; i++) {
        w = words[i]; t = line === '' ? w : line + ' ' + w;
        if (ctx.measureText(t).width <= width || line === '') {
          if (line === '' && ctx.measureText(w).width > width) {           /* un mot plus large que la colonne : coupé lettre par lettre */
            part = '';
            for (k = 0; k < w.length; k++) { if (ctx.measureText(part + w.charAt(k)).width > width && part !== '') { out.push(part); part = ''; } part += w.charAt(k); }
            line = part;
          } else line = t;
        } else { out.push(line); i--; line = ''; }
      }
      out.push(line);
    });
    return out;
  }

  function Pdf(footer, lang) {
    this.lang = I.docLang(lang || I.lang);
    this.footer = I.tr(footer, this.lang);
    this.pages = []; this.pageNo = 0; this.c = null; this.y = M; this.title = footer;
    this.newPage();
  }
  Pdf.W = W; Pdf.H = H; Pdf.M = M; Pdf.BRAND = '';
  for (var k in COL) if (Object.prototype.hasOwnProperty.call(COL, k)) Pdf[k] = COL[k];
  var P = Pdf.prototype;
  P.tr = function (s) { return I.tr(s == null ? '' : String(s), this.lang); };
  P.newPage = function () {
    if (this.c) this.finishPage();
    this.pageNo++;
    var cv = document.createElement('canvas'); cv.width = Math.round(W * SCALE); cv.height = Math.round(H * SCALE);
    var c = cv.getContext('2d');
    c.scale(SCALE, SCALE); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.textBaseline = 'alphabetic';
    /* Le logo de l'entreprise en décor, très pâle, au milieu de chaque page (demande du propriétaire, 26/12/2026) */
    if (Pdf.MARK) {
      var mi = Pdf.MARK, mw = mi.naturalWidth || mi.width, mh = mi.naturalHeight || mi.height, ms = mw && mh ? Math.min(330 / mw, 330 / mh) : 0;
      if (ms) { c.save(); c.globalAlpha = 0.07; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(mi, (W - mw * ms) / 2, (H - mh * ms) / 2, mw * ms, mh * ms); c.restore(); }
    }
    this.pages.push(cv); this.c = c; this.y = M;
  };
  P.finishPage = function () {
    var c = this.c;
    this.line(M, H - 34, W - M, H - 34, COL.LINE, 0.6);
    c.font = font(8, false); c.fillStyle = COL.GREY; c.direction = 'ltr'; c.textAlign = 'left';
    c.fillText(this.footer, M, H - 22);
    var n = (this.lang === 'pt' ? 'Página ' : this.lang === 'ar' ? 'صفحة ' : 'Page ') + this.pageNo;
    c.textAlign = 'right'; c.fillText(n, W - M, H - 22);
    if (Pdf.BRAND) { c.font = font(7, false); c.textAlign = 'center'; c.fillText(this.tr(Pdf.BRAND), W / 2, H - 11); }
    c.textAlign = 'left';
  };
  /* Garantit la place restante, sinon nouvelle page */
  P.need = function (h) { if (this.y + h > H - 50) this.newPage(); };
  P.line = function (x0, y0, x1, y1, color, w) { var c = this.c; c.beginPath(); c.strokeStyle = color; c.lineWidth = w; c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
  P.rect = function (x0, y0, x1, y1, color) { this.c.fillStyle = color; this.c.fillRect(x0, y0, x1 - x0, y1 - y0); };
  function rr(c, x0, y0, x1, y1, r) {
    c.beginPath(); c.moveTo(x0 + r, y0); c.lineTo(x1 - r, y0); c.quadraticCurveTo(x1, y0, x1, y0 + r); c.lineTo(x1, y1 - r); c.quadraticCurveTo(x1, y1, x1 - r, y1);
    c.lineTo(x0 + r, y1); c.quadraticCurveTo(x0, y1, x0, y1 - r); c.lineTo(x0, y0 + r); c.quadraticCurveTo(x0, y0, x0 + r, y0); c.closePath();
  }
  P.roundRect = function (x0, y0, x1, y1, r, color) { rr(this.c, x0, y0, x1, y1, r); this.c.fillStyle = color; this.c.fill(); };
  P.roundStroke = function (x0, y0, x1, y1, r, color, w) { rr(this.c, x0, y0, x1, y1, r); this.c.strokeStyle = color; this.c.lineWidth = w; this.c.stroke(); };
  /* Texte sur plusieurs lignes dans une largeur donnée, à la position (x, haut). Rend la hauteur. al : 'n' normal, 'o' opposé, 'c' centré. */
  P.textAt = function (s, x, top, width, size, bold, color, al) {
    var c = this.c; s = this.tr(s); width = Math.max(1, width);
    c.font = font(size, bold); c.fillStyle = color;
    var lines = wrap(c, s, width), lh = size * LH, i, ln, rtl, right;
    for (i = 0; i < lines.length; i++) {
      ln = lines[i]; if (ln === '') continue;
      rtl = isRtl(ln); c.direction = rtl ? 'rtl' : 'ltr';
      if (al === 'c') { c.textAlign = 'center'; c.fillText(ln, x + width / 2, top + size * 0.93 + i * lh); continue; }
      right = al === 'r' ? true : al === 'l' ? false : (al === 'o') !== rtl;   /* 'l' et 'r' : toujours à gauche, toujours à droite, quelle que soit la langue */
      c.textAlign = right ? 'right' : 'left';
      c.fillText(ln, right ? x + width : x, top + size * 0.93 + i * lh);
    }
    c.direction = 'ltr'; c.textAlign = 'left';
    return lines.length * lh;
  };
  /* Pastille de texte, calée à droite sur xr (comme les pastilles des factures de Gestion SU). Rend sa largeur. */
  P.pillAt = function (s, xr, top, size, bg, fg, stroke) {
    var c = this.c; s = this.tr(s); c.font = font(size, true);
    var w = c.measureText(s).width + 18, h = size + 9;
    rr(c, xr - w, top, xr, top + h, h / 2); c.fillStyle = bg; c.fill();
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1; c.stroke(); }
    c.fillStyle = fg; c.direction = isRtl(s) ? 'rtl' : 'ltr'; c.textAlign = 'center'; c.fillText(s, xr - w / 2, top + size * 0.93 + 4);
    c.direction = 'ltr'; c.textAlign = 'left';
    return w;
  };
  /* Bande de couleur tout en haut de la page */
  P.band = function () { this.rect(0, 0, W, 11, COL.BLUE); this.rect(0, 11, W, 14.5, COL.AMBER); };
  P.measure = function (s, width, size, bold) { var c = measurer(); c.font = font(size, bold); return wrap(c, this.tr(s), Math.max(1, width)).length * size * LH; };
  P.text = function (s, size, bold, color) {
    var h = this.measure(s, W - 2 * M, size, bold);
    this.need(h); this.textAt(s, M, this.y, W - 2 * M, size, bold, color, 'n'); this.y += h + 4;
  };
  P.space = function (h) { this.y += h; };
  P.hr = function () { this.need(8); this.line(M, this.y + 3, W - M, this.y + 3, COL.LINE, 0.8); this.y += 8; };
  /* Titre de section avec barre de couleur */
  P.section = function (title) {
    this.need(84); this.y += 8;   /* la place du titre, de l'en-tête du tableau et de sa première ligne : jamais un titre seul en bas d'une page (v70) */
    this.rect(M, this.y, M + 4, this.y + 16, COL.AMBER);
    this.textAt(title, M + 10, this.y, W - 2 * M, 13, true, COL.NAVY, 'n');
    this.y += 24;
  };
  /* Ligne de tableau. weights = largeurs relatives ; right[i] = aligné à droite ; header = fond foncé et texte blanc ; zebra = fond gris clair. */
  P.row = function (cells, weights, right, header, zebra, bold) {
    var total = 0, avail = W - 2 * M, pad = 6, size = 9.5, h = 0, ws = [], i, x;
    weights.forEach(function (w) { total += w; });
    for (i = 0; i < cells.length; i++) { ws[i] = avail * weights[i] / total; h = Math.max(h, this.measure(cells[i], ws[i] - 2 * pad, size, header || bold)); }
    h += 2 * pad - 2;
    this.need(h);
    if (header) this.rect(M, this.y, W - M, this.y + h, COL.NAVY); else if (zebra) this.rect(M, this.y, W - M, this.y + h, '#F9FAFB');
    x = M;
    for (i = 0; i < cells.length; i++) {
      this.textAt(cells[i], x + pad, this.y + pad - 1, ws[i] - 2 * pad, size, header || bold, header ? COL.WHITE : COL.INK, right && right[i] ? 'o' : 'n');
      x += ws[i];
    }
    if (!header) this.line(M, this.y + h, W - M, this.y + h, COL.LINE, 0.6);
    this.y += h;
  };
  /* Ligne « libellé ……… valeur » (pour les totaux), alignée à droite sur la largeur donnée */
  P.total = function (label, value, size, bold, color, fromX) {
    var h = size + 8; this.need(h);
    this.textAt(label, fromX, this.y, (W - M - fromX) * 0.55, size, bold, COL.INK, 'n');
    this.textAt(value, fromX, this.y, W - M - fromX, size, bold, color, 'o');
    this.y += h;
  };
  /* Petites cartes de chiffres clés côte à côte */
  P.kpis = function (labels, values, colors) {
    var gap = 8, w = (W - 2 * M - gap * (labels.length - 1)) / labels.length, h = 46, i, x;
    this.need(h + 6);
    for (i = 0; i < labels.length; i++) {
      x = M + i * (w + gap);
      this.roundRect(x, this.y, x + w, this.y + h, 6, COL.LIGHT);
      this.textAt(labels[i], x + 8, this.y + 7, w - 16, 8.5, false, COL.GREY, 'n');
      this.textAt(values[i], x + 8, this.y + 21, w - 16, 13, true, colors[i], 'n');
    }
    this.y += h + 8;
  };
  /* Image tenue dans maxW × maxH, sans la déformer. Rend [largeur, hauteur] dessinées. */
  P.image = function (img, x, top, maxW, maxH) {
    if (!img) return [0, 0];
    var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    if (!iw || !ih) return [0, 0];
    var s = Math.min(maxW / iw, maxH / ih);
    this.c.imageSmoothingEnabled = true; this.c.imageSmoothingQuality = 'high';
    this.c.drawImage(img, x, top, iw * s, ih * s);
    return [iw * s, ih * s];
  };

  /* ---------- Le fichier PDF, écrit à la main : une image JPEG par page ---------- */
  function bytes(s) { var a = new Uint8Array(s.length), i; for (i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) & 255; return a; }
  function hex16(s) { var o = 'FEFF', i, h; for (i = 0; i < s.length; i++) { h = s.charCodeAt(i).toString(16).toUpperCase(); o += ('0000' + h).slice(-4); } return o; }
  P.save = function () {
    this.finishPage(); this.c = null;
    var parts = [], off = 0, offs = [], n = this.pages.length, i;
    var shots = [];
    function put(x) { var b = typeof x === 'string' ? bytes(x) : x; parts.push(b); off += b.length; }
    function obj(num, body) { offs[num] = off; put(num + ' 0 obj\n' + body + '\nendobj\n'); }
    put('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n');
    var kids = [];
    for (i = 0; i < n; i++) kids.push((4 + i * 3) + ' 0 R');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + n + ' >>');
    obj(3, '<< /Title <' + hex16(this.title) + '> /Producer <' + hex16('Gestion Transport Pro') + '> >>');
    for (i = 0; i < n; i++) {
      var cv = this.pages[i], jpg = bytes(atob(cv.toDataURL('image/jpeg', 0.92).replace(/^data:[^,]*,/, ''))), p = 4 + i * 3;
      var content = 'q ' + W + ' 0 0 ' + H + ' 0 0 cm /Im0 Do Q';
      obj(p, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /XObject << /Im0 ' + (p + 2) + ' 0 R >> /ProcSet [/PDF /ImageC] >> /Contents ' + (p + 1) + ' 0 R >>');
      obj(p + 1, '<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream');
      offs[p + 2] = off;
      put((p + 2) + ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + cv.width + ' /Height ' + cv.height + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpg.length + ' >>\nstream\n');
      put(jpg); put('\nendstream\nendobj\n');
      try { shots.push(cv.toDataURL('image/jpeg', 0.85)); } catch (e0) { /* pas d'image : la visionneuse ouvrira le PDF */ }
      cv.width = cv.height = 1;                /* rend la mémoire du canevas */
    }
    var count = 4 + n * 3, xref = off, x = 'xref\n0 ' + count + '\n0000000000 65535 f \n';
    for (i = 1; i < count; i++) x += ('0000000000' + offs[i]).slice(-10) + ' 00000 n \n';
    put(x + 'trailer\n<< /Size ' + count + ' /Root 1 0 R /Info 3 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    this.pages = [];
    var out = new Blob(parts, { type: 'application/pdf' });
    out.shots = shots;                         /* une image de chaque page, pour la visionneuse du logiciel (G.viewPdf) */
    return out;
  };

  /* Le logo en décor des PDF : gardé prêt dès que l'entreprise est lue ou que son logo change */
  Pdf.MARK = null;
  var markSrc = null;
  function markSync() {
    var src = G.S && G.S.company ? String(G.S.company.logo || '') : '';
    if (src === markSrc) return;
    markSrc = src; Pdf.MARK = null;
    if (src !== '') G.logoImg().then(function (im) { if (markSrc === src) Pdf.MARK = im; });
  }
  G.on('session', markSync); G.on('refresh', markSync);

  /* Image à partir d'un texte base64 (logo, QR de paiement, photo d'un reçu) : null si elle ne s'ouvre pas (Photos.decode) */
  Pdf.img = function (b64) {
    return new Promise(function (ok) {
      b64 = String(b64 || '').trim();
      if (b64 === '') { ok(null); return; }
      var im = new Image();
      im.onload = function () { ok(im); }; im.onerror = function () { ok(null); };
      im.src = /^data:/.test(b64) ? b64 : 'data:image/jpeg;base64,' + b64;
    });
  };
  G.Pdf = Pdf;

  /* ---------- Envoyer un PDF (sendFileWhatsApp, sharePdf) ---------- */
  var ui = G.ui, P2 = window.GTP_PAYS;
  function fileOf(blob, name) { try { return new File([blob], name, { type: blob.type || 'application/pdf' }); } catch (e) { return null; } }
  function canShare(f) { try { return !!f && !!navigator.canShare && navigator.canShare({ files: [f] }); } catch (e) { return false; } }
  function download(blob, name) {
    var u = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
  }
  function copy(text) { try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).catch(function () { }); } catch (e) { } }
  /* Fenêtre « Facture-….pdf est prêt. » : avec un numéro, « Envoyer au client » ; toujours « Envoyer », « Ouvrir », « Télécharger ».
     onSent() : appelé quand le fichier est parti vers le client (pour l'historique). */
  G.sharePdf = function (blob, name, msg, title, phone, onSent) {
    var f = fileOf(blob, name), wa = phone ? P2.waNumber(phone, G.country()) : '', pdf = !blob.type || blob.type === 'application/pdf';
    var h = '<p data-notr>' + U.esc(name) + ' ' + U.esc(I.t('est prêt.')) + '</p>' +
      (wa ? '<button type="button" class="btn full vert" data-client>Envoyer au client</button>' : '') +
      '<div class="row2"><button type="button" class="btn' + (wa ? ' ghost' : '') + '" data-send>' + (wa ? 'Autre' : 'Envoyer') + '</button><button type="button" class="btn ghost" data-open>Ouvrir</button></div>' +
      '<div class="row2"><button type="button" class="btn ghost" data-dl>Télécharger</button><button type="button" class="btn ghost" data-close>Fermer</button></div>';
    var sh = ui.sheet(title, h);
    /* « to » : le numéro du client ; seule l'application Android sait s'en servir (js/appli.js), un navigateur l'ignore */
    function share(to) {
      if (!canShare(f)) return false;
      /* WhatsApp ne prend pas de texte avec un document : le message est copié pour la légende */
      copy(msg); ui.toast('Message copié : appuyez sur « Ajouter une légende » puis Coller.');
      navigator.share({ files: [f], text: msg, to: to || '' }).catch(function () { });
      return true;
    }
    var bc = sh.body.querySelector('[data-client]');
    if (bc) bc.onclick = function () {
      if (!share(wa)) { download(blob, name); ui.toast('Le PDF est téléchargé : joignez-le dans WhatsApp.'); window.open('https://wa.me/' + wa + '?text=' + encodeURIComponent(msg), '_blank', 'noopener'); }
      if (onSent) onSent();
      sh.close();
    };
    sh.body.querySelector('[data-send]').onclick = function () { if (!share()) { download(blob, name); ui.toast(pdf ? 'Le PDF est téléchargé.' : 'Le fichier est téléchargé.'); } sh.close(); };
    sh.body.querySelector('[data-open]').onclick = function () {
      if (blob.shots && blob.shots.length) { sh.after = function () { G.viewPdf(blob, name, msg, title, phone, onSent); }; sh.close(); return; }
      var u = URL.createObjectURL(blob); window.open(u, '_blank'); setTimeout(function () { URL.revokeObjectURL(u); }, 120000);
    };
    sh.body.querySelector('[data-dl]').onclick = function () { download(blob, name); sh.close(); };
    return sh;
  };
  /* Les petites touches d'un document, comme dans Gestion SU : Voir, Imprimer, WhatsApp, Partager, et Annuler (rouge).
     o : { cancel: nom de la touche d'annulation, share: nom de la touche Partager, wa: faux = pas de touche WhatsApp } */
  G.ui.docBar = function (o) {
    o = o || {};
    function b(act, arg, ic, lb, cls) { return '<button type="button" class="doc-b' + (cls ? ' ' + cls : '') + '" data-act="' + act + '"' + (arg ? ' data-arg="' + arg + '"' : '') + '>' + GTP_IC(ic, 20) + '<span>' + U.esc(lb) + '</span></button>'; }
    return '<div class="docbar">' + b('doc', 'voir', 'eye', 'Voir') + b('doc', 'imprimer', 'print', 'Imprimer') + (o.wa === false ? '' : b('doc', 'wa', 'send', 'WhatsApp', 'doc-w')) +
      b(o.share || 'pdf', '', 'share', 'Partager') + (o.cancel ? b(o.cancel, '', 'close', 'Annuler', 'doc-x') : '') + '</div>';
  };
  /* Voir ou imprimer un document ; mk() rend une promesse { blob, name }. « wa » passe par la fenêtre de partage (send). */
  G.docDo = function (kind, mk, send, info) {
    if (kind === 'wa') { send(); return; }
    ui.toast('Préparation du document…');
    mk().then(function (r) {
      G.pdfLast = r;
      if (kind === 'voir') { var o = info ? info(r) : {}; G.viewPdf(r.blob, r.name, o.msg || '', o.title || r.name, o.phone || '', o.sent); return; }
      printBlob(r.blob);
    }, function (err) { ui.alert('Document impossible', String(err && err.message || err)); });
  };
  /* Imprimer un PDF : la fenêtre d'impression, sur ordinateur comme sur téléphone */
  function printPages(shots) {
    var old = document.getElementById('impression'); if (old) old.remove();
    var d = document.createElement('div'); d.id = 'impression'; if (G.install && G.install.ios) d.className = 'ios'; document.body.appendChild(d);
    return Promise.all(shots.map(function (u) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { if (i.decode) i.decode().then(ok, ok); else ok(); }; i.onerror = ok; i.src = u; d.appendChild(i); }); })).then(function () { window.print(); });
  }
  function printBlob(blob) {
    /* sur téléphone et dans le programme Windows : les pages s'impriment depuis le logiciel, sans ouvrir une autre application pour les lire */
    if ((window.GTP_WIN || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches)) && blob.shots && blob.shots.length && window.print) { printPages(blob.shots); return; }
    var u = URL.createObjectURL(blob);
    setTimeout(function () { URL.revokeObjectURL(u); }, 300000);
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) { window.open(u, '_blank'); return; }
    var f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;width:0;height:0;border:0;inset-inline-start:-9999px';
    f.onload = function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { window.open(u, '_blank'); } setTimeout(function () { f.remove(); }, 120000); };
    f.src = u; document.body.appendChild(f);
  }
  /* La visionneuse du logiciel, comme dans Gestion SU : le document s'ouvre dans une fenêtre, avec Envoyer, Partager, Imprimer et Télécharger
     au-dessus des pages (le propriétaire, 27/12/2026 : « quand on ouvre la facture, ça doit s'afficher comme Gestion SU, bouton envoyer ou partager »). */
  G.viewPdf = function (blob, name, msg, title, phone, onSent) {
    var f = fileOf(blob, name), wa = phone ? P2.waNumber(phone, G.country()) : '';
    function b(k, ic, lb, cls) { return '<button type="button" class="doc-b' + (cls ? ' ' + cls : '') + '" data-v="' + k + '">' + GTP_IC(ic, 20) + '<span>' + U.esc(lb) + '</span></button>'; }
    var h = '<div class="docbar pv-bar">' + (wa ? b('client', 'send', 'Envoyer au client', 'doc-w') : '') + b('share', 'share', 'Partager') + b('print', 'print', 'Imprimer') + b('dl', 'download', 'Télécharger') + '</div>' +
      '<div class="pv-pages">' + (blob.shots || []).map(function (u) { return '<img alt="" src="' + u + '">'; }).join('') + '</div>';
    var sh = ui.sheet(title || name, h); sh.el.classList.add('pv');
    /* « to » : le numéro du client ; seule l'application Android sait s'en servir (js/appli.js), un navigateur l'ignore */
    function share(to) {
      if (!canShare(f)) return false;
      if (msg) { copy(msg); ui.toast('Message copié : appuyez sur « Ajouter une légende » puis Coller.'); }
      navigator.share(msg ? { files: [f], text: msg, to: to || '' } : { files: [f] }).catch(function () { });
      return true;
    }
    sh.body.addEventListener('click', function (e) {
      var x = e.target.closest ? e.target.closest('[data-v]') : null; if (!x) return;
      var k = x.getAttribute('data-v');
      if (k === 'client') {
        if (!share(wa)) { download(blob, name); ui.toast('Le PDF est téléchargé : joignez-le dans WhatsApp.'); window.open('https://wa.me/' + wa + '?text=' + encodeURIComponent(msg || ''), '_blank', 'noopener'); }
        if (onSent) onSent();
      } else if (k === 'share') { if (!share()) { download(blob, name); ui.toast('Le PDF est téléchargé.'); } }
      else if (k === 'print') printBlob(blob);
      else download(blob, name);
    });
    return sh;
  };
  G.pdfLast = null;                     /* dernier PDF fabriqué (pour les essais) */
})();
