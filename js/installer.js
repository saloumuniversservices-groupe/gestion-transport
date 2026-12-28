/* Gestion Transport Pro — installer le logiciel sur l'appareil (le propriétaire, 28/12/2026 : « le logiciel doit être téléchargeable »).
   Windows (v60) : le programme à télécharger, qui marche sans Chrome (outils/windows). Mac : Safari, « Ajouter au Dock ». iPhone : « Sur l'écran d'accueil », pas à pas.
   Android : l'application du site, qui contient aussi le logiciel. Rien ne se montre quand il est déjà installé ni dans l'application Android. */
(function () {
  'use strict';
  var G = window.GTP, ui = G.ui, ask = null, done = false;
  var ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), android = /Android/.test(ua);
  function installed() { try { return done || !!window.GTP_WIN || navigator.standalone === true || matchMedia('(display-mode: standalone)').matches; } catch (e) { return done; } }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); ask = e; paint(); });
  window.addEventListener('appinstalled', function () { done = true; ask = null; ui.toast('Logiciel installé.'); });

  function steps(l) { return '<ol class="pas">' + l.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ol>'; }
  function p(t) { return '<p>' + window.GTP_U.esc(t) + '</p>'; }
  var box = null;
  /* Chrome donne sa touche d'installation un peu après l'ouverture de la page : la fenêtre se refait alors sur place. */
  function paint() { if (box && box.isConnected) box.innerHTML = body(); }
  function body() {
    if (installed()) return p('Le logiciel est déjà installé sur cet appareil.');
    if (ios) return p("Sur iPhone et iPad, l'installation se fait avec Safari :") + steps(['Ouvrez cette page dans Safari.', "Touchez les trois points en bas à droite, puis « Partager ». Sur un iPhone plus ancien, touchez directement le carré avec une flèche vers le haut.", "Touchez « En voir plus » (le rond avec une flèche vers le bas). Sur un iPhone plus ancien, faites glisser la liste vers le haut.", "Touchez « Sur l'écran d'accueil », puis « Ajouter »."]);
    if (android) return p("Sur Android, installez l'application : elle contient le logiciel du PDG et des gestionnaires, et le suivi des chauffeurs.") +
      '<a class="btn amber full" href="' + window.GTP_U.esc(G.appPage()) + '">Télécharger l\'application</a>';
    if (/Windows NT/.test(ua)) return p("Le logiciel aura son icône sur votre ordinateur et s'ouvrira dans sa propre fenêtre, sans Chrome.") +
      '<a class="btn amber full" href="' + G.winFile + '" download>Télécharger pour Windows</a>' +
      steps(["Ouvrez le fichier téléchargé. Si le navigateur hésite, touchez « Conserver ».", 'Si Windows affiche « Windows a protégé votre ordinateur », touchez « Informations complémentaires », puis « Exécuter quand même ».', "À la fin, touchez « Fermer » : le logiciel s'ouvre, et son icône reste sur le bureau."]) +
      (ask ? '<button type="button" class="link" data-inst>Ou l\'installer avec ce navigateur</button>' : '');
    if (ask) return p('Le logiciel aura son icône sur votre ordinateur et s\'ouvrira dans sa propre fenêtre.') + '<button type="button" class="btn full" data-inst>Installer le logiciel</button>';
    if (/Edg\//.test(ua)) return p('Avec Microsoft Edge :') + steps(['Touchez les trois points, en haut à droite.', 'Touchez « Applications », puis « Installer ce site en tant qu\'application ».', 'Touchez « Installer ».']);
    if (/Chrome\//.test(ua)) return p('Avec Google Chrome :') + steps(["Touchez l'icône d'installation à droite de l'adresse du site, ou les trois points, puis « Caster, enregistrer et partager ».", 'Touchez « Installer la page en tant qu\'application ».', 'Touchez « Installer ».']);
    if (/Safari\//.test(ua) && /Macintosh/.test(ua)) return p('Avec Safari sur Mac :') + steps(['Ouvrez le menu « Fichier ».', 'Touchez « Ajouter au Dock ».']);
    return p('Ouvrez cette page avec Google Chrome ou Microsoft Edge pour installer le logiciel.');
  }
  function open() {
    var sh = ui.sheet('Installer le logiciel', '<div data-installer></div>', { onClose: function () { box = null; } });
    box = sh.body.querySelector('[data-installer]'); paint();
    box.addEventListener('click', function (e) {
      if (!e.target.closest('[data-inst]') || !ask) return;
      var a = ask; ask = null; a.prompt();
      a.userChoice.then(function (r) { if (r && r.outcome === 'accepted') { done = true; sh.close(); } else paint(); }, paint);
    });
  }
  G.install = { ios: ios, android: android, can: function () { return !G.appli && !installed(); }, open: open };
  G.common.install = open;

  /* Venu du site (« Installer sur l'ordinateur ») : la fenêtre s'ouvre toute seule, une seule fois. */
  if (/[?&]installer=1/.test(location.search)) {
    var n = 0, t = setInterval(function () {
      if (++n > 60) { clearInterval(t); return; }
      if (!document.querySelector('.auth-in form, #content')) return;
      clearInterval(t); try { history.replaceState(history.state, '', location.pathname + location.hash); } catch (e) { }
      if (G.install.can()) open();
    }, 250);
  }
})();
