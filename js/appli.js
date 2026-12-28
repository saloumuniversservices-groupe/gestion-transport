/* Gestion Transport Pro — le logiciel ouvert dans l'application Android (choix « A » du propriétaire, 27/12/2026 : le PDG et les gestionnaires
   voient dans l'application le logiciel lui-même). L'application donne `window.GTPApp` (Logiciel.java) ; dans un navigateur ordinaire, ce fichier ne fait rien.
   Une page dans une application ne sait ni partager un fichier, ni télécharger, ni imprimer : on passe par l'application, sans rien changer aux autres pages. */
(function () {
  'use strict';
  var A = window.GTPApp; if (!A) return;
  function put(o, k, f) { try { Object.defineProperty(o, k, { value: f, configurable: true, writable: true }); } catch (e) { o[k] = f; } }
  function b64(blob) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(String(r.result).replace(/^data:[^,]*,/, '')); }; r.onerror = no; r.readAsDataURL(blob); }); }
  function save(url, name) { return fetch(url).then(function (r) { return r.blob(); }).then(function (b) { return b64(b).then(function (s) { A.save(name || 'document.pdf', b.type || 'application/octet-stream', s); }); }).catch(function () { }); }
  document.documentElement.classList.add('dans-appli');
  /* La langue choisie dans l'application */
  try { if (!localStorage.getItem('gtp_lang') && A.lang()) localStorage.setItem('gtp_lang', A.lang()); } catch (e) { }

  put(navigator, 'canShare', function () { return true; });
  put(navigator, 'share', function (d) {
    d = d || {}; var f = d.files && d.files[0], t = [d.text, d.url].filter(Boolean).join('\n');
    if (!f) { A.shareText(t); return Promise.resolve(); }
    return b64(f).then(function (s) { A.share(f.name, f.type || 'application/octet-stream', s, t, d.to || ''); });
  });
  put(window, 'print', function () { A.print(document.title); });
  put(window, 'open', function (u) { u = String(u || ''); if (/^blob:/.test(u)) save(u, ''); else if (u) A.open(new URL(u, location.href).href); return null; });
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href]'); if (!a) return;
    var u = a.href;
    if (a.hasAttribute('download') && /^(blob|data):/.test(u)) { e.preventDefault(); save(u, a.download); }
    else if (!/^https?:/.test(u) || new URL(u).host !== location.host) { if (/^(https?|tel|mailto|sms|geo):/.test(u)) { e.preventDefault(); A.open(u); } }
  }, true);

  /* Une seule connexion : l'application donne une fois l'identifiant qu'on vient d'écrire dans sa page (jamais gardé ici) */
  document.addEventListener('DOMContentLoaded', function () {
    var G = window.GTP, out = G.logout, given = false;
    G.on('login', function () {
      var j = null; try { j = JSON.parse(A.login() || 'null'); } catch (e) { }
      if (!j || !j.id || !j.pw) { A.ready(); return; }   /* rien à donner : la page de connexion du logiciel se montre */
      given = true; G.emit('busy', 'Connexion…');
      G.signIn(j.id, j.pw, true).then(null, function () { G.emit('login'); });
    });
    /* Un autre compte était resté ouvert dans le logiciel : on prend celui de l'application */
    G.on('session', function () { if (A.uid() && A.uid() !== G.S.uid) { if (given) A.logout(); out(); } else A.ready(); });
    /* « Mon compte » : ce que seule l'application sait faire */
    G.appli = {
      account: function () {
        return '<label class="check"><input type="checkbox" data-x="lock"' + (A.lock() ? ' checked' : '') + "> <span>Demander l'empreinte ou le code du téléphone à l'ouverture de l'application</span></label>" +
          '<p class="small muted">Application ' + window.GTP_U.esc(A.version()) + '</p><button type="button" class="link" style="color:#B91C1C" data-x="del">Supprimer mon compte</button>';
      },
      wire: function (sh) {
        var l = sh.body.querySelector('[data-x=lock]');
        l.onchange = function () { A.setLock(l.checked); setTimeout(function () { l.checked = A.lock(); }, 400); };
        sh.body.querySelector('[data-x=del]').onclick = function () { sh.close(); A.deleteAccount(); };
      }
    };
    /* La page de connexion de l'application parle la même langue */
    var I = window.GTP_I18N, set = I.set;
    I.set = function (l) { return set(l).then(function (r) { A.setLang(I.lang); return r; }); };
    G.logout = function () { return Promise.resolve(out()).then(function () { A.logout(); }, function () { A.logout(); }); };
  });
})();

/* Le programme Windows (outils/windows, v60 ; le propriétaire, 28/12/2026 : « sur ordinateur, ça doit marcher sans Chrome ») : le logiciel dans sa propre
   fenêtre. Un document à envoyer est copié par le programme : on n'a qu'à le coller (Ctrl + V) dans WhatsApp ou un e-mail ; il est aussi dans Téléchargements. */
(function () {
  'use strict';
  var v = /GestionTransportPro-Windows\/([\d.]+)/.exec(navigator.userAgent), H = window.chrome && window.chrome.webview;
  if (!v || !H) return;
  window.GTP_WIN = v[1];
  function put(o, k, f) { try { Object.defineProperty(o, k, { value: f, configurable: true, writable: true }); } catch (e) { o[k] = f; } }
  function wa(d) { window.open('https://wa.me/' + (d.to || '') + '?text=' + encodeURIComponent(d.text || ''), '_blank', 'noopener'); }
  put(navigator, 'canShare', function (d) { var f = d && d.files; return !f || (f.length === 1 && /\.(pdf|jpe?g|png|csv)$/i.test(f[0].name)); });
  put(navigator, 'share', function (d) {
    d = d || {}; var f = d.files && d.files[0];
    if (!f) { wa({ text: [d.text, d.url].filter(Boolean).join('\n') }); return Promise.resolve(); }
    return new Promise(function (ok, no) {
      var r = new FileReader(); r.onerror = no;
      r.onload = function () {
        H.addEventListener('message', function fini(e) {
          if (!e.data || e.data.t !== 'copie') return;
          H.removeEventListener('message', fini);
          var T = window.GTP.ui.toast;
          if (!e.data.ok) { T('Le fichier ne se copie pas : touchez « Télécharger ».'); no(); return; }
          var w = !!(d.to || d.text); if (w) wa(d);
          T(w ? 'WhatsApp s\'ouvre : faites Ctrl + V pour joindre le fichier.' : 'Fichier copié : faites Ctrl + V dans WhatsApp ou un e-mail.');
          ok();
        });
        H.postMessage({ t: 'copier', nom: f.name, b64: String(r.result).replace(/^data:[^,]*,/, '') });
      };
      r.readAsDataURL(f);
    });
  });
})();
