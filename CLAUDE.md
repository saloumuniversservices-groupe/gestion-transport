# Gestion Transport Pro — le logiciel (PDG, gestionnaires, observateurs)

Logiciel web de **Gestion Transport Pro** : il s'ouvre sur téléphone, iPhone et ordinateur, à l'adresse
https://transport.saloumuniversservices-groupe.com (GitHub Pages, fichier `CNAME` ; chez Cloudflare : `transport` en CNAME vers
`saloumuniversservices-groupe.github.io`, « DNS only », comme `gestion`).

Décision du propriétaire (26/12/2026) : « le faire comme le logiciel Saloum Univers Services Groupe, un logiciel qui s'adapte à tous
les types d'appareil, au lieu d'une application publiée seulement sur le Play Store » ; et « suivi durant tout le trajet ». Donc **les deux
ensemble** :
- **le logiciel** (ce dépôt) pour le PDG, les gestionnaires et les observateurs ;
- **l'application Android** (dépôt privé `transport-manager-pro`, sources dans `transport_manager-X.Y.Z.zip`) reste pour les chauffeurs :
  elle seule peut suivre le trajet même écran éteint. Un chauffeur qui se connecte au logiciel voit une page qui le renvoie à l'application.
- **Même base, mêmes comptes** : projet Firebase `transport-manager-pro` (Auth e-mail + mot de passe, Firestore). Ce que le chauffeur fait
  dans l'application se voit tout de suite dans le logiciel, et l'inverse.

## Règles permanentes
- **Montrer le plan avant de coder** une nouvelle partie (règle du propriétaire pour ce projet). Le 26/12/2026 il a choisi de tout faire
  d'un trait, dans cet ordre : 1) la base (fait), 2) Voyages et suivi, 3) Carburant (bons, comptes station, reçus à vérifier),
  4) Clients, créances, factures PDF, 5) Flotte et équipe (véhicules, chauffeurs et codes, équipe et accès, historique, infos de l'entreprise,
  créer une entreprise), 6) Comptabilité, saisies annulées, guide, langues. Chaque partie est mise en ligne dès qu'elle est prête.
- **Le logiciel et l'application disent toujours la même chose.** Chaque règle, calcul ou fiche est repris de `MainActivity.java`
  (version 2.9.46 au départ), avec **les mêmes noms de fonctions** (`revenueSince`, `clientBalance`, `alerts`, `fuelChecks`…) et **les mêmes
  cases dans les fiches** : une fiche écrite par le logiciel doit pouvoir être lue par l'application, et l'inverse. Toute règle changée d'un
  côté se change de l'autre. Toute écriture pose `updatedAt` (millisecondes) : la synchronisation économe en dépend.
- **Rien ne s'efface** : on annule avec une trace (`cancelled`, `cancelledAt`, motif), jamais de suppression, pour que les calculs restent justes.
- **Toutes les listes en lignes courtes** ; on touche une ligne pour ouvrir sa fiche (état + petit bouton Modifier). **Toujours une recherche**
  dans les listes. La date la plus récente en haut.
- **Règle du Retour** : le Retour (flèche, « Fermer », touche du téléphone, Échap) ramène toujours là où l'on était, à la même hauteur.
  Une fenêtre (`ui.sheet`) est un pas d'historique ; les pages passent par `GTP.go()` ; la hauteur de chaque page est gardée (`scrolls`).
- **Aucun contenu religieux** dans le logiciel. Messages doux pour l'équipe (lundi, départ en mission).
- **Langues** : le texte est écrit en français dans le code et traduit à l'affichage (`js/i18n.js`, mêmes dictionnaires que l'application :
  `lang/en.json`, `es.json`, `pt.json`, `ar.json`, clé = phrase française exacte ; l'arabe s'affiche de droite à gauche). Reprendre **mot pour
  mot les phrases de l'application** quand elles existent : elles sont déjà traduites. Une phrase nouvelle s'ajoute dans les 4 fichiers.
- Exemples des cases selon le pays et l'activité de l'entreprise (`js/pays.js`, `exRow()`), monnaie de l'entreprise (`GTP.cur()`).
- Répondre au propriétaire en français simple ; textes de l'interface, commentaires et messages de commit en français simple.

## Pas de build, pas de dépendances
HTML, CSS et JavaScript à la main (ES5 : `var`, `function`), sans framework ni npm. Ce qui est sur `main` est en ligne.
Firebase (compat 10.12.2) est chargé depuis gstatic dans `index.html`. Tout texte venant des données passe par `esc()`.

## Version : à changer à chaque modification publiée
Le numéro (un entier) est à **trois** endroits, toujours identiques : `version.json` (`{"v":"N"}`), `js/ecran.js` (`APP_V = 'N'`),
`index.html` (tous les `?v=N`). Le logiciel relit `version.json` et se recharge tout seul à un moment calme. `sw.js` garde les fichiers
appelés avec `?v=`. Message de commit : `Zone : ce qui change, en mots simples — vN`.

Avant chaque commit :
```bash
for f in js/*.js sw.js outils/essai/*.js; do node --check "$f" || exit 1; done
node outils/essai/essai.js      # vrai navigateur, fausse base (rien de vrai n'est touché) : doit finir par « TOUT VA BIEN »
```
(`outils/essai/essai.js` cherche Playwright dans `/opt/npm-tools/node_modules/playwright` et Chrome dans `/usr/bin/google-chrome` ;
les captures vont dans `/tmp/gtp-vues`. `faux-firebase.js` imite Firebase, `donnees.js` est une fausse entreprise.)

## Organisation du code
- `js/config.js` : réglages Firebase de l'application « Web » du projet (clé publique par nature ; ce sont les règles de la base qui protègent).
- `js/outils.js` (`GTP_U`) : montants, dates, « il y a 5 min », `esc()`… comme `Ui.java`.
- `js/icones.js` (`GTP_IC(nom, taille)`) : les icônes de l'application (res/drawable/ic_*.xml) en SVG.
- `js/i18n.js` (`GTP_I18N`) : traduction à l'affichage (`t()`, `tree()`, `watch()`), comme `I18n.java`.
- `js/pays.js` (`GTP_PAYS`) : pays, indicatifs, monnaies, exemples (`Countries.java`, `Afrique.java`).
- `js/base.js` (`GTP`) : Firebase, connexion, session (`GTP.S`), droits (`GTP.has('voyages')`, `GTP.is.owner()`…), listes en direct
  (`listen`, `listenDelta`). Signaux : `GTP.on('refresh' | 'session' | 'login' | 'sync' | 'toast' | 'alert', f)`.
- `js/calc.js` (`GTP.calc`) : tous les calculs partagés, les droits sur un voyage (`canEditTrip`, `canCancelTrip`, `canReopen`), les types de
  véhicule, `cargoText`, les moyens de paiement par pays (`payMethods`) et les exemples des cases (`ex`, `exMoney`, tableau `EX`).
- Écrire dans la base : `GTP.save(liste, id, fiche)` (fiche entière), `GTP.update(liste, id, cases)`, `GTP.batch()`, `GTP.audit(action, détail)`
  (historique des actions), `GTP.cancelFields(motif, groupe)` / `GTP.restoreFields()`, `GTP.photo(id)` (reçu ou preuve), `GTP.watchTrack(id, f)`.
  Abonnement ou essai terminé : `GTP.lockedAlert()`, rien ne s'écrit.
- `js/ecran.js` : connexion, menu (même rangement que `buildDrawer()`), barre du haut, pages (`GTP.go('trips/1')`, adresse `#/trips/1`),
  fenêtres et briques (`GTP.ui` : `row`, `list`, `listHeader`, `sheet`, `alert`, `confirm`, `choose`, `toast`, `pill`, `badge`, `tabs`, `section`,
  `kv`, `note`, `link`, `field`, `moneyField`, `select`, `form`, `askReason`, `search`, `photoView`). `ui.form(titre, cases, touche, onOk)` : `onOk`
  rend `false` pour rester, ou une fonction à faire une fois la fenêtre fermée. **Ce qui suit la fermeture d'une fenêtre se fait toujours juste
  après le Retour** (`onClose`, `sh.after`), jamais pendant : sinon la fenêtre suivante se referme toute seule. `ctx.after(f)` : à faire après
  l'affichage (carte) ; `GTP.common.<nom>` : une touche connue de toutes les pages (`tripNew`, `restore`, `photo`) ; `GTP.back()` ; signal `page`.
  Une recherche de liste : `ui.search(texte, nombre)` + `data-k` sur chaque ligne (rien sous 3 lignes, comme l'application).
  Une recherche qui refait seulement la zone du dessous (`searchArea` de l'application) : `ui.searchArea(nom, texte, function (q) { return html; })`,
  `ui.areaRefresh(nom)` ; petits filtres en rangée : `ui.chips(noms, choisi, act)` ; `ui.stat(nom, valeur, couleur)`.
  Photo d'un reçu dans une fiche : `ui.photoPicker(titre)` puis `ui.photoWire(fenêtre)` ; la photo choisie est dans `fenêtre.photo`, déjà réduite
  comme `Photos.encode()` de l'application (1280 px au plus, JPEG de 380 Ko au plus, en base64). Elle s'écrit dans `receipts/{id de la fiche}`
  (`{ img, byUid, createdAt }`), dans le même lot que la fiche (`GTP.batch()`).
  WhatsApp : `GTP.waText(numéro, message)` (wa.me), `GTP.shareText(message)`, `GTP.sharePhoto(id photo, nom du fichier, message, message sans photo, numéro)` :
  la photo part par le partage de l'appareil quand il sait joindre un fichier ; sinon le message part seul et on le dit.
  Une phrase d'écran s'écrit **entière, en français**, et l'écran la traduit (comme `I18n.t` de l'application) : ne pas traduire des morceaux à la main ;
  `data-notr` seulement sur une note écrite par une personne. Un message WhatsApp se traduit avec `I.tr(phrase, I.lang)`.
- Une page = un fichier (`js/accueil.js`…) qui pose `GTP.views.<écran> = function (ctx) { ctx.head({ title, sub, action }); ctx.on('nom', f); return html; }`.
  Les touches : `data-go="écran/argument"` ouvre une page, `data-act="nom"` appelle `ctx.on('nom', …)`. Une page pas encore faite montre
  « Cette page arrive bientôt » (`GTP.views._soon`). Les noms d'écran sont ceux de l'application (`home`, `trips`, `trip`, `clients`,
  `client`, `activity`, `trucks`, `truck`, `drivers`, `driverView`, `live`, `alerts`, `stations`, `station`, `bons`, `compta`, `trash`,
  `access`, `audit`, `settings`, `guide`, `about`, `search`).
- `css/app.css` : un seul fichier ; bleu marine `#13213F`, bleu `#1E3A8A`, orange `#F59E0B` (couleurs de l'application). Téléphone d'abord ;
  à partir de 1000 px le menu reste ouvert à gauche et l'accueil passe sur deux colonnes.

## Où en est le travail (26/12/2026)
- **Fait et en ligne** : 1) la base (connexion, menu, accueil), vérifiée avec le vrai compte du PDG ; 2) Voyages et suivi (v3) : `js/voyages.js`
  (liste à 4 onglets avec recherche, fiche d'un voyage, « Nouveau voyage » et « Modifier », terminer et verrouiller, rouvrir avec un motif, archiver,
  annuler avec un motif et rétablir pendant 30 jours, « Tout valider », régler les frais de voyage du chauffeur), `js/carte.js` (Leaflet, tuiles Esri),
  `js/suivi.js` (« Suivi en direct », « À surveiller ») ; 3) Carburant et reçus (v4) : `js/depenses.js` (« Reçus et saisies » : une carte par mission,
  « Tout valider » ; la page d'une dépense : photo du reçu, points à vérifier, photo de la pompe, compte station, valider, modifier, annuler avec un motif,
  « Envoyer à la station » ; `GTP.pickCategory`, `GTP.editExpense`), `js/carburant.js` (« Comptes station » : liste, page d'une station, « + Station »,
  « + Dépôt » avec la photo du reçu, page d'un dépôt, annuler un dépôt, relevé pour la station ; « Bons de carburant » : filtres, approuver avec le prix du
  litre, le montant et « Payé avec », refuser avec un motif, « Prévenir la station » ; une seule décision par bon, lue et écrite d'un seul geste : `GTP.tx()`).
- **4) Clients, créances, factures et PDF (v5)** :
  - `js/clients.js` : écran `clients` (onglets Liste, Créances, Factures : `clients/0`, `/1`, `/2` ; « Voyages sans client » et « Rattacher » ; les factures
    avec leurs filtres de période et d'état, les factures annulées par un avoir restent visibles, barrées), écran `client` (facturé, payé, reste, Appeler,
    Relancer, « + Paiement », ses voyages, ses paiements), écran `invoice` (la page d'une facture). `GTP.editClient(client, suite)` (pays deviné d'après le
    numéro, langue du client ; `suite(id, nom)` après l'enregistrement ; « Supprimer ce client » = `deleted`), `GTP.editPayment(paiement, voyage, client)`
    (jamais plus que le reste sans une 2e touche ; « Annuler ce paiement » avec un motif), `GTP.remindClient(client)`, `GTP.makeInvoice(voyage)`,
    `GTP.tripPayActions(voyage, reste, client)` (les touches de la carte « Paiement du client » d'un voyage) ; touches connues de toutes les pages :
    `GTP.common.invPreview`, `invValidate`, `payAdd`, `payEdit`, `clientRemind`.
  - **Valider une facture** : un seul geste lu et écrit ensemble (`GTP.tx`) : le voyage est relu (pas déjà facturé), `counters/FAC-<année>.n` monte de 1,
    le voyage reçoit `invoiceNo` (`FAC-<année>-0001`) et `invoiceAt` ; il faut Internet. **Annuler par un avoir** : `counters/AV-<année>`, la facture va dans
    `avoirs` du voyage (`invoiceNo, invoiceAt, avoirNo, amount, reason, at, by`), `invoiceNo` redevient vide. Comme l'application.
  - `js/mots.js` (`GTP_MOTS.of(n, langue)`) : un montant en toutes lettres en français, anglais, espagnol, portugais, arabe (`Words.java` ; comparé à
    l'application sur 15 180 nombres : aucune différence).
  - `js/pdf.js` (`GTP.Pdf`) : les PDF sans aucune bibliothèque. Chaque page A4 (595 × 842 points, marge 40) est dessinée sur un `canvas` (le navigateur écrit
    toutes les langues, l'arabe aussi), gardée en image JPEG dans un fichier PDF écrit à la main. Mêmes briques que `Pdf.java` : `need`, `text`, `textAt`,
    `section`, `row`, `total`, `kpis`, `image`, `save()` (rend un `Blob`), `Pdf.img(photo en base64)`. Le texte d'un PDF ne se sélectionne donc pas : c'est voulu.
    `GTP.sharePdf(fichier, nom, message, titre, numéro, après)` : la fenêtre « … est prêt » avec « Envoyer au client », « Autre », « Ouvrir », « Télécharger » ;
    le PDF part par le partage de l'appareil quand il sait joindre un fichier (le message est copié, à coller en légende) ; sinon le PDF est téléchargé et
    WhatsApp s'ouvre avec le message.
  - `js/documents.js` (`GTP.docs`) : `buildInvoice(voyage, numéro, date)` (facture ou « BROUILLON », dans la langue du client, tampon « PAYÉE », « Comment
    payer » avec le QR `payQr`, « Paiements reçus »), `invoiceMessage`, `statementPdf` (relevé d'une station, avec les photos des reçus de dépôt),
    `depositPdf`, `fillPdf` (plein : reçu et pompe côte à côte), `howToPayText`, `clientLang`, `clientCountry`, `invoiceDate`, `avoirsOf`.
    Branchés : relevé pour la station en PDF, « Envoyer en PDF » d'un dépôt, « Envoyer à la station » d'un plein (« Photo + message » ou « PDF avec les photos »).
  - Un message à un client part dans sa langue : `I.withLang(langue, f)` (la langue est chargée à l'ouverture de la page, pour que WhatsApp s'ouvre pendant le geste).
  - **Trois petites différences voulues avec l'application, à reprendre dans `Pdf.java` / `MainActivity.java`** : le tampon « PAYÉE » est 10 points plus bas
    (son coin penché touchait la ligne du montant en lettres) ; dans le relevé, le titre « Reçus des dépôts » passe à la page suivante avec sa première photo ;
    l'en-tête d'un PDF garde l'entreprise à gauche et le titre à droite dans toutes les langues (`textAt` avec `'l'` / `'r'` : en arabe, les deux se croisaient).
    Le reste d'un PDF en arabe est comme l'application : chaque ligne arabe part de la droite de sa case, la page n'est pas retournée.
- **5) Flotte et équipe (v6)** :
  - `js/flotte.js` : écrans `trucks` (filtres Tous / Disponibles / En route / Au garage, premier problème du véhicule : `calc.truckProblem`), `truck`
    (état, papiers, vidange, « + Vidange », « + Pneus / réparation », bilan du mois, derniers voyages et entretiens), `drivers`, `driverView` (chiffres de
    la période `GTP.tabs.period`, permis, accès, missions, saisies hors mission). `GTP.editTruck`, `GTP.editDriver` (« Supprimer » = `GTP.softDelete` :
    `deleted`, rien n'est effacé). **Accès d'un chauffeur, un seul code à la fois** : `GTP.accessState(chauffeur)` (« actif », « code », « retire », « »),
    `GTP.createInvite(rôle, chauffeur, tâches, durée)` (écrit `invites/{code}` et, pour un chauffeur, `accessState: 'code'`, `accessCode`, `accessAt` dans le
    même lot ; **ces écritures-là n'ont pas `updatedAt`**, comme l'application : les règles n'acceptent que ces cases), `GTP.showCodeDialog`, retirer un accès
    (`members.revoked` + `drivers.accessState: 'retire'`), `GTP.cancelCode` (le seul vrai effacement : `invites/{code}`), code secret oublié
    (`GTP.openResets` : nouveau code de 24 heures, ou refus). Le code d'un chauffeur s'utilise dans l'application Android.
  - `js/equipe.js` : écrans `access` (Équipe et accès : « + Gestionnaire » avec ses tâches, « + Chauffeur », « + Observateur », fiche d'un membre, retirer ou
    rétablir un accès, changer les tâches, codes en attente), `audit` (les 300 dernières actions, relues au plus une fois par minute : le plan gratuit de
    Firebase compte les lectures), `settings` (Infos de l'entreprise : une page, « Modifier » ouvre la fiche ; dans l'application c'est seulement une fenêtre),
    `GTP.editSettings` (logo réduit à 400 px et 90 Ko), `GTP.editPayMethods(pays)` (QR réduit à 600 px et 120 Ko), `GTP.pickAfricaCountry`.
    Ces deux fiches écrivent seulement les cases que les règles permettent au PDG.
  - **Page de connexion** (`js/ecran.js`, `js/base.js`) : « Essayer gratuitement 60 jours » = créer une entreprise (`GTP.signUp` : compte, puis `companies`
    et `users` dans un lot, `plan: 'essai'`) ; « J'ai un code d'accès » = un gestionnaire ou un observateur crée son accès (`GTP.inviteGet`,
    `GTP.joinWithCode` : `users`, `invites` marqué `used`, `members`) ; un code de chauffeur est renvoyé vers l'application. Pendant qu'un compte se crée,
    `holdProfile` empêche de charger une fiche pas encore écrite. Le message d'un code pour un gestionnaire ou un observateur a une ligne de plus : l'adresse du logiciel.
  - `GTP.changes()` ne compte plus une case absente devenue vide (« », 0, non) comme un changement.
  - **Pas repris, voulu** : le verrouillage par empreinte (un navigateur ne sait pas), `migrateDriverAccess()` et la remise à « retire » d'une demande de code
    oublié d'un chauffeur déjà retiré (écritures faites toutes seules en ouvrant une page : laissées à l'application), « Supprimer mon compte » (dans l'application).
    Le salaire du mois sur la fiche d'un chauffeur arrive avec la partie 6.
  - **À corriger aussi dans l'application** : la pastille « Permis expirée » (le logiciel écrit « Permis expiré ») ; « Bonjour , » dans le message d'un code
    sans chauffeur (le logiciel écrit « Bonjour, »).
- **6) Comptabilité, salaires, saisies annulées, recherche, guide, à propos, langues (v7) : le logiciel est complet.**
  - `js/calc.js` : `natureOf` (0 missions, 1 entretien, 2 frais généraux), `natureTotals`, `monthStart`, `nextMonth`, `monthName`, `monthKey` (« 2026-12 »),
    `periodFigures` (chiffre d'affaires, encaissé, dépenses avec les salaires versés et les avances), `monthState` (`cours`, `clos`, `aclore`),
    `people` ([id, nom, rôle, téléphone] : `d_<chauffeur>`, `m_<membre>`, ou l'id d'un autre employé), `personOf`, `salaryOf`, `payState`, `kindLabel`.
  - `js/compta.js` : écran `compta` (onglets par adresse : `compta/0` Performance = une ligne par mois, `/1` Factures = `GTP.invoicesArea(ctx)` de `clients.js`,
    `/2` Par chauffeur, `/3` Par véhicule, `/6` Carburant, `/5` Salaires pour ceux qui paient : `GTP.canPay()`), écran `month` (`month/<début du mois en ms>` :
    chiffres, détail, « Rapport PDF », « Export Excel », contrôle, clôture), écran `sum` (`sum/mis|ent|gen|cat|all|due`, et `sum/<genre>/<début du mois>` ;
    l'application écrit « genre|mois », le logiciel une adresse), écran `salary` (`salary/<id>` : payer, avance, prime, retenue, reçu PDF, annuler une ligne avec un motif).
    Clôture : `companies.closedUntil` + `updatedAt`, le PDG seulement ; rouvrir = seulement le dernier mois clôturé. Écritures : `staff/{id}` avec `set(…, { merge: true })`
    (name, kind, salary, updatedAt ; un autre employé : job, phone, active), `payroll` par `add()` **sans `updatedAt`**, comme l'application (staffId, name, role, month, kind,
    amount, method, note, date, byUid = soi, byName, createdAt, cancelled). Le mois choisi dans Salaires (`payMonthOffset`) sert aussi à la fiche d'une personne.
    Un compte sans accès aux salaires (observateur, gestionnaire sans la comptabilité) lit un bénéfice sans les salaires : la page le dit.
  - `js/documents.js` : `reportPdf(début, fin, nom du mois)`, `exportCsv` (un fichier `.csv` avec « ; », lu par Excel : voyages, dépenses, paiements), `payslipPdf(personne, mois, nom du mois)`.
    `GTP.sharePdf` partage aussi un fichier qui n'est pas un PDF.
  - `js/divers.js` : écrans `trash` (Saisies annulées : la ligne ouvre une fenêtre avec « Rétablir (encore N j) » ; véhicules, chauffeurs et clients supprimés : `deleted: false`),
    `search` (recherche du haut : voyages, clients, véhicules, chauffeurs ; au moins 2 lettres), `guide` (les 9 rubriques de l'application, « Ouvrir cette page », plus une 10e
    propre au logiciel ; « Revoir le résumé de bienvenue »), `about`, `privacy`. Coordonnées de l'éditeur : `config/app` (`phone`, `whatsapp`, `email`, `privacyUrl`).
  - Fiche d'un chauffeur : « Salaire du mois » (touche → sa fiche de salaire).
  - **Langues** : 49 phrases propres au logiciel ajoutées aux 4 dictionnaires (à la fin de chaque fichier ; l'ordre des autres clés n'a pas bougé). Pour chercher une phrase
    pas traduite : `LANGUES=1 node outils/essai/essai.js .` écrit « LANGUE … » sous chaque essai (beaucoup de noms et de montants : à trier à l'œil).
    **Ces 49 phrases sont à recopier dans `assets/lang/*.json` de l'application** si elle les affiche un jour.
  - **Pas repris, voulu** : le résumé de bienvenue ne s'ouvre pas tout seul à la première connexion (il est dans le Guide) ; « Supprimer mon compte » reste dans l'application.
  - **Différences voulues avec l'application** : dans le rapport PDF du mois, les colonnes Date et Véhicule sont un peu plus larges (elles passaient sur deux lignes) ;
    À propos dit « sur téléphone, iPhone et ordinateur » ; Confidentialité et la rubrique 9 du guide disent que les rapports de plantage et la suppression du compte sont dans l'application Android.
  - **À décider par le propriétaire, pareil dans les deux** : le rapport PDF du mois ne compte pas les salaires dans « Dépenses » et « Bénéfice » (`buildReport`), alors que la fiche du mois
    les compte (`periodFigures`) : les deux chiffres ne sont donc pas les mêmes dès qu'un salaire est versé. Repris tel quel de l'application ; à corriger des deux côtés ensemble.
- **7) Affichage comme Gestion SU (décision du propriétaire, 26/12/2026 : « on doit copier le système d'affichage du logiciel Saloum Univers Services Groupe : les factures, les clients, les ouvriers » ; couleurs : choix « A », on garde le bleu marine et l'orange)**. Ordre : a) listes et barre du haut (v8, fait), b) clients et factures, c) chauffeurs et employés, d) cases de chiffres qui ouvrent leur détail.
  - v8 : barre du haut avec l'heure (`clockHTML()`, `#tClock`), la recherche (`findBtn`) et le nom du compte (`whoHTML()`) ; sur téléphone l'heure seulement à l'accueil.
    `rowFix()` de `js/ecran.js` (comme Gestion SU) : sous 700 px, une liste dont le texte est serré à côté du montant passe sur deux étages (`.list.it-w` : texte sur toute la largeur, montant et état dessous, à droite) ; `data-hz` sert seulement à cela.
    À partir de 1000 px : une liste se lit comme un tableau (nom, détail, état, montant, chacun dans sa colonne ; `span.grow` en grille) et les pages de listes prennent 1280 px.
  - v9, clients et factures : `invRow(t)` / `G.invRow` de `js/clients.js` (ligne d'une facture : date et numéro, client et trajet, « Dû … » en rouge, total, état) pour l'onglet Factures et la carte **« Factures »** de la fiche d'un client ; fiche d'un client : petits liens `.puces` (numéro, voyages, factures, paiements, adresse), cartes Factures, Voyages, « Paiements et reçus ».
    Page d'une facture : les petites touches des documents `ui.docBar({ cancel })` (`js/pdf.js`) : Voir, Imprimer (`G.docDo(genre, mk, envoyer)`), WhatsApp et Partager (la fenêtre `G.sharePdf`), Annuler en rouge (= l'avoir, avec son motif). Toute nouvelle page d'un document les reprend. 11 phrases ajoutées aux 4 dictionnaires (à recopier aussi dans l'application si elle les affiche).
  - v10, chauffeurs, employés et cases de chiffres : liste des chauffeurs (numéro ou mission, puis l'accès : `ACCL`), fiche d'un chauffeur avec ses petits liens `.puces` ; reçu de salaire avec `ui.docBar({ share: 'slip' })`.
    **Cases de chiffres qui se touchent** : `ui.kpi(nom, valeur, couleur, arg)` (touche `data-act="stat"`, « Voir le détail › ») et `ui.detail(titre, valeur, couleur, lignes, note)` (fenêtre `side` : à droite sur toute la hauteur à partir de 1000 px) ; branché sur la fiche d'un client (Facturé, Payé, Reste), d'un chauffeur (Recettes, Dépenses, Bénéfice), d'un voyage (Prix, Dépenses, Bénéfice) et Comptes station (Solde total). Les lignes d'un détail ne sont pas des touches (une page ouverte depuis une fenêtre resterait dessous). Pas encore : les cases de la Comptabilité (`keyStat`) et de la page d'une station. « Imprimer » : fenêtre d'impression sur ordinateur ; sur téléphone le document s'ouvre (son lecteur imprime).
  - v11 : les cases de la fiche d'un mois (`keyStat` → `ui.stat(…, arg)` : Recettes, Dépenses, Bénéfice, Encaissé) et de la page d'une station (Déposé, Servi) ouvrent aussi leur détail. **Une ligne d'un détail se touche** : 4e case d'une ligne de `ui.detail` = la page à ouvrir (`data-dgo`) ; la fenêtre se ferme d'abord (`sh.after`), puis la page s'ouvre : le Retour ramène à la page d'avant, à la même hauteur.
  - v12 (le propriétaire, 26/12/2026, photo d'un voyage terminé qui montrait encore la carte : « une fois la mission terminée, ça ne doit plus s'afficher ») : `trackingCard()` de `js/voyages.js` ne montre plus la carte, la dernière position, la distance ni « Ouvrir dans Google Maps » quand le voyage n'est plus en cours ou que le chauffeur est revenu ; il reste les trois étapes (Départ, Arrivée, Retour) et « Mission terminée : le suivi sur la carte est fermé. ». Les positions ne sont plus lues pour ce voyage. **À reprendre dans l'application** (`addTrackingCard`). Ne pas remettre la carte sur un voyage terminé.
  - **v13, le menu rangé** (le propriétaire, 26/12/2026 : « il faut séparer les factures, les bons de carburant et les dépenses des chauffeurs ; revoir les rubriques et les ranger », plan montré, « oui ») : `buildMenu()` de `js/ecran.js` : Accueil ; **Activité** : Voyages (+ Nouveau voyage, En cours, Terminés, Annulés, Archivés, Suivi en direct), Clients (Liste des clients, Créances), **Factures** (rubrique à part, écran `invoices`) ; **Carburant et dépenses** : Carburant (Bons de carburant, Comptes station, Consommation = écran `conso`), **Dépenses des chauffeurs** (À vérifier, Toutes les dépenses = l'écran `activity`, avant « Reçus à vérifier ») ; **Flotte** : Véhicules, Chauffeurs, À surveiller ; **Comptabilité** : Performance, Par chauffeur, Par véhicule, Salaires ; **Entreprise** : Équipe et accès, Historique, Infos, Saisies annulées, Mon compte, Langue, Guide, À propos. Les factures ne sont plus un onglet de Clients ni de la Comptabilité, le carburant n'est plus un onglet de la Comptabilité ; les anciennes adresses `clients/2`, `compta/1` et `compta/6` ouvrent toujours la bonne page. Ce rangement n'est plus celui de `buildDrawer()` de l'application : à reprendre dans l'application si le propriétaire le veut. Ne pas remettre les factures dans Clients.
  - **v14, accueil encadré et menu dessiné comme Gestion SU** (le propriétaire, 26/12/2026, photo de l'accueil sur l'ordinateur : « il faut encadrer l'accueil et dessiner les rubriques comme Gestion SU ») : bloc « Accueil encadré… (v14) » à la fin de `css/app.css`, toujours en bleu et orange. Menu : chaque rubrique est une case blanche à bord arrondi avec son icône dans un carré, la rubrique ouverte a un bord bleu et un filet orange, les sous-rubriques ont un trait orange à gauche, chaque titre de groupe a un filet orange. Accueil (`js/accueil.js`) : tout est dans `.accueil` ; le bloc bleu a un bord orange ; rangée de cases `.tuiles` (`tuile()` : Voyages en cours, À encaisser, Dépenses à vérifier, À surveiller ; coin orange, filet bleu et orange, chacune ouvre sa page) ; « À faire aujourd'hui », « Bénéfices » et « Voyages en cours » sont des cadres (`cadre()`, `.cadre`) avec leur titre sur une bande bleu pâle ; sur ordinateur l'accueil prend 1280 px.
  - **v15, le logo de l'entreprise en décor** (le propriétaire, 26/12/2026 : « quand l'entreprise importe son logo, le logiciel le prend comme décoration en arrière-plan, et les factures aussi, comme Gestion SU ») : `decoLogo()` de `js/ecran.js` pose le logo (`companies.logo`) très pâle derrière toutes les pages (`body.a-logo #main::after`, opacité 0,07, mélange « multiply » : le fond blanc du logo ne se voit pas ; il ne gêne aucune touche) et dans l'en-tête du menu (`.m-logo`) ; il suit tout de suite un logo changé dans Infos de l'entreprise. PDF : `Pdf.MARK` de `js/pdf.js` (gardé prêt par `markSync()`) est dessiné très pâle au milieu de chaque page de chaque PDF (facture, relevé, reçus, rapport), en plus du logo de l'en-tête. Sans logo, rien ne change. **À reprendre dans `Pdf.java`** si le propriétaire le veut.
  - **v16, la facture présentée comme celle de Gestion SU** (le propriétaire, 26/12/2026, dessin montré avant, « oui ») : `D.buildInvoice` de `js/documents.js` : bande bleue et orange en haut (`P.band()`), logo et entreprise à gauche, « FACTURE » et le numéro à droite, la date et l'heure dans un petit cadre bleu et la pastille d'état dessous (`P.pillAt()` de `js/pdf.js` : PAYÉE, Partiel, Impayé ; « BROUILLON » et « Sans valeur comptable »), deux cases côte à côte (« FACTURÉ À » : client, adresse, téléphone, NINEA ; « Transport » : plaque encadrée, trajet, date du voyage, chauffeur), totaux dans un cadre, bande rouge « Reste à payer » seulement s'il reste quelque chose. Montants, montant en lettres, « Comment payer », QR, « Paiements reçus », tampon et langues : pas changés. **À reprendre dans `Pdf.java`** si le propriétaire le veut. À faire ensuite (accord du propriétaire, « oui », dessin montré) : la page « Dépenses des chauffeurs » avec 4 cases en haut (total, à vérifier, carburant, sans reçu), période, « Ranger par » (mission, chauffeur, véhicule, type), heure et reçu sur chaque ligne, et en bas de la mission « remis au chauffeur, dépensé, il doit rendre ».
  - **v17, « Relancer tous », un client après l'autre** (le propriétaire, 26/12/2026 : « un numéro de relance pour chaque entreprise », « envoyer par groupe », choix « A ») : Clients › Créances › « Relancer tous les clients qui doivent » (`remindAll()` / `G.remindAll` de `js/clients.js`) : la fenêtre range les clients qui doivent et qui ont un numéro (le plus gros d'abord), la grande touche « Commencer / Suivant : <client> » ouvre WhatsApp avec son propre message (`remindClient()`), la liste coche ceux qui sont faits (gardé sur l'appareil pour la journée, `gtp_relances`), « Renvoyer » reste possible ; les clients sans numéro sont comptés à part. WhatsApp n'envoie pas à plusieurs d'un coup depuis un numéro ordinaire : ne pas promettre un envoi groupé sans numéro inscrit chez Meta. Le message de relance dit maintenant « Pour toute question, appelez-nous : <Téléphone d'Infos de l'entreprise> » (`companies.phone` ; une case « numéro de relance » à part demanderait de changer les règles de la base, qui n'acceptent pas de nouvelle case sur `companies`). 11 phrases ajoutées aux 4 dictionnaires. **À reprendre dans l'application** si le propriétaire le veut.
  - **v18, le logo bien visible et trois numéros** (le propriétaire, 26/12/2026 : « l'entreprise peut avoir 3 numéros, je ne vois pas où mettre le logo ») : Infos de l'entreprise a une carte « Logo de l'entreprise » tout en haut (`.logo-carte`) avec la touche « Choisir le logo » / « Changer le logo » ; dans la fiche (`editSettings()` de `js/equipe.js`) le logo est la première case (avant : la dernière). Téléphone : trois cases (« Téléphone », « 2e numéro », « 3e numéro »), gardées dans la même case `companies.phone` séparées par « / » (pas de nouvelle case : les règles de la base ne l'acceptent pas, et l'application lit la même case) ; les trois sont donc sur les factures et dans le message de relance. Ne pas se servir de `companies.phone` comme d'un seul numéro à appeler.
  - **v19, pages plus claires et plus détaillées** (le propriétaire, 26-27/12/2026 : « propose-moi quelque chose de plus clair et détaillé », dessin et liste de 13 points montrés, « oui », « tout »). **Dépenses des chauffeurs** (`G.views.activity` de `js/depenses.js`) : 4 cases qui se touchent (Total dépensé, À vérifier, Carburant, Sans reçu), « Période » (`actPeriod` : aujourd'hui, 7 jours, ce mois, tout) et « Ranger par » (`actGroup` : mission, chauffeur, véhicule, type ; `missionGroups(liste, qui, complet)`, `otherGroups()`), la part de chaque type en barre (`shareBar()`), et en bas d'une mission « remis au chauffeur, dépensé, il doit rendre / on lui doit » (`advanceLines()`, même calcul que la fiche du voyage) ; `G.expenseRow(e, qui, complet)` de `js/voyages.js` : avec `complet`, la plaque, la date et l'heure, le prix du litre, « Reçu joint » / « Pas de reçu », la station, « Payé avec les frais de voyage », « Vérifié par … ». **Voyages** : le client et « Payé / Partiel / Impayé » sur chaque ligne, 3 cases en haut (prix des voyages, encaissé, reste). **Clients** : 3 cases (facturé, payé, reste), dernier voyage, dernier paiement, « Doit depuis N jour(s) ». **Factures** : la page s'ouvre sur « Tout ». **Bons** : explication quand il n'y a encore aucun bon. **Comptes station** : « Déposé … · servi … » sur la ligne. **Consommation** : chaque véhicule sur la période (pleins, litres, km, coût par km) ; la moyenne dit « depuis le début ». **Véhicules** : kilométrage, vidange, assurance et visite sur la ligne, le problème en plus (avant : à la place). **Chauffeurs** : « Ce mois : N voyage(s) · … de dépenses » (`monthOf()`). **À surveiller** : « dans N jour(s) » / « en retard de N jour(s) » (`addDocAlert()` de `js/calc.js`). **Comptabilité** : recettes, dépenses, bénéfice et une petite barre sur chaque mois. **Salaires** : « salaire non fixé : touchez pour le fixer ». **Infos de l'entreprise** : « Fiche remplie à N % » et ce qui manque. **Accueil** : la carte « Votre entreprise est prête à N % » tient en une ligne qui s'ouvre (`details.pret`). Une plaque déjà enregistrée était déjà refusée dans le logiciel (`C.plateKey`). 25 phrases ajoutées aux 4 dictionnaires ; les phrases avec un nombre au milieu ne sont pas encore toutes traduites. Pas fait : la touche « Renouvelé » dans À surveiller (on ouvre la fiche du véhicule ou du chauffeur). **À reprendre dans l'application** si le propriétaire le veut.
  - **v20, l'accueil rangé comme le tableau de bord de Gestion SU** (le propriétaire, 27/12/2026, photo de l'accueil : « il faut qu'on le range comme Gestion SU », dessin montré, « oui ») : `G.views.home` de `js/accueil.js` : plus de grand bloc bleu (`hero()` n'est plus appelée) ; une ligne `.salut` (bonjour, date, essai gratuit, « Nouveau voyage », « Encaisser ») ; les périodes (`hPer` : aujourd'hui, hier, 7 jours, ce mois, « Autres dates » avec deux dates : `hFrom`, `hTo`, `range()`) ; deux boîtes côte à côte `.deux-b` : « Alertes » (ouvre À surveiller) et « À faire » (fenêtre : codes oubliés, bons à approuver, reçus à vérifier, clients à relancer ; la fenêtre se ferme d'abord, puis la page ou la fenêtre suivante s'ouvre) ; la grille des cases `tuile()` sur la période choisie (Voyages, Chiffre d'affaires, Encaissé, À encaisser, Dépenses, Carburant, Bénéfice, Dépenses à vérifier ; `C.periodFigures`), chacune ouvre son détail (`ui.detail`) ; puis la carte « prête à N % », « Voyages en cours » et « Bénéfice de chaque mois » (4 derniers mois). Un compte sans la comptabilité ne voit pas les cases d'argent. Ce n'est plus le rangement de `renderHome()` de l'application : à reprendre si le propriétaire le veut. Ne pas remettre le grand bloc bleu.
  - **v21, le système de Gestion SU repris, sauf les messages automatiques** (le propriétaire, 27/12/2026, photos de la facture et d'un détail : « la facture doit être comme celle de Gestion SU, toutes les pages doivent avoir le bouton Retour, les différents moyens de paiement quand on encaisse, et quand on ouvre la facture ça doit s'afficher comme Gestion SU, bouton envoyer ou partager », puis « on doit copier le système de Gestion SU sauf les messages automatiques pour l'instant ») : 1) **Facture** (`D.buildInvoice`) : en-tête sombre arrondi « DÉSIGNATION, QTÉ × PRIX, MONTANT », le titre « TRANSPORT » souligné, la ligne sur fond pâle, « Sous-total transport », le cadre « Total » à droite, **chaque paiement sur sa ligne** (« Payé (moyen) · date », « Total payé » s'il y en a plusieurs), la bande rouge « Reste à payer » seulement s'il reste quelque chose, « Merci de votre confiance ! » et le montant en lettres à gauche ; **plus de tampon penché « PAYÉE »** ni de tableau « Paiements reçus » (ne pas les remettre). 2) **Retour partout** : `setHead()` de `js/ecran.js` met la flèche Retour sur toutes les pages (les pages du menu gardent aussi les trois traits). 3) **Plusieurs moyens de paiement** : « Paiement reçu » (`editPayment()` de `js/clients.js`) a « + Un autre moyen de paiement » (2e et 3e montant avec leur moyen, « Total encaissé ») : un paiement `payments` est écrit par moyen, même jour, même note ; le total ne dépasse pas le reste sans une 2e touche. 4) **La visionneuse du logiciel** : `G.viewPdf(fichier, nom, message, titre, numéro, après)` de `js/pdf.js` ouvre le document dans une fenêtre (les pages en images : `P.save()` pose `blob.shots`), avec « Envoyer au client » (si le client a un numéro), « Partager », « Imprimer », « Télécharger » ; « Voir » d'un document (`G.docDo(genre, mk, envoyer, infos)`), « Aperçu facture » et « Ouvrir » de `G.sharePdf` passent par elle ; plus d'onglet du navigateur. **Pas de message automatique** : tout envoi passe par le WhatsApp de la personne ; ne pas ajouter d'envoi tout seul sans l'accord du propriétaire. **À reprendre dans l'application** si le propriétaire le veut.
  - **v22, le bas des cartes et le bas de l'accueil comme Gestion SU** (le propriétaire, 27/12/2026, 5 photos du tableau de bord de Gestion SU : « en bas des cartes on doit le décorer comme Gestion SU », « je parle d'en bas de l'écran ») : 1) chaque carte (`#content .card`, `.cadre`, `.tuile`, cases de chiffres) a un bord pâle et, en bas, le filet bleu (74 %) et orange (26 %) de Gestion SU ; les cases de chiffres ont le coin orange. 2) Sous « Voyages en cours » et « Bénéfice de chaque mois », `G.views.home` de `js/accueil.js` montre, comme Gestion SU : « Recettes et dépenses » (barres, 6 derniers mois : `bars()`), « Meilleurs clients » (anneau, période choisie : `donut()`), « Encaissé et dépensé » (courbes, 6 mois : `lines()`), « Dépenses par type » (anneau), « Argent reçu par moyen de paiement » (`modes()` : une barre et un pourcentage par moyen), « Voyages récents » (les 5 derniers). Graphiques dessinés à la main en SVG, sans bibliothèque, en bleu et orange (`PAL`) ; `bloc()` fait le cadre. Un compte sans la comptabilité voit seulement les voyages récents (et les moyens de paiement s'il a les clients). Sur l'accueil d'ordinateur, les lignes des listes ne sont plus en colonnes (`.accueil .cols`). 9 phrases ajoutées aux 4 dictionnaires. Ce n'est pas dans l'application.
  - **v23, « Police / route » s'affiche « Amendes et contrôles routiers »** (le propriétaire, 27/12/2026 : « comment les règles l'appellent au Sénégal », « oui ») : la fiche d'une dépense garde le mot `Police / route` (le même que l'application, `C.CATS`), seul l'affichage change : `FR` et `frFix()` de `js/i18n.js` (petit dictionnaire du français, pour l'écran et les PDF) ; les 4 dictionnaires disent la même chose dans leur langue. Ne pas changer le mot écrit dans la base. **À reprendre dans l'application** (même nom affiché).
  - **v24, une rubrique = une activité** (le propriétaire, 27/12/2026 : « organiser les rubriques pour ne pas mélanger les activités, comme Gestion SU », plan montré, puis « Performance doit être sa propre rubrique, Argent doit regrouper comptes, dépenses, salaires ») : `buildMenu()` de `js/ecran.js`, plus de grands titres (`.m-title`) : Accueil ; **Voyages** ; **Clients** (liste, créances) ; **Factures** ; **Carburant** (bons, consommation) ; **Véhicules** (liste, à surveiller) ; **Chauffeurs** ; **Performance** (par mois, par chauffeur, par véhicule) ; **Argent** (comptes station, dépenses à vérifier, toutes les dépenses, salaires) ; **Équipe** (équipe et accès, historique) ; **Paramètres** (infos de l'entreprise, saisies annulées, mon compte, langue, guide, à propos) ; Se déconnecter. Le fil au-dessus du titre (`crumbFor()`) suit. Aucune page retirée, les adresses ne changent pas. Remplace le rangement de la v13. Ne pas remettre Performance et Salaires dans la même rubrique.
  - **v25, les dépenses rangées par catégorie** (le propriétaire, 27/12/2026, photo de « Dépenses des chauffeurs » : « il faut bien ranger les dépenses et séparer les catégories ») : `G.views.activity` de `js/depenses.js` : sous la période, « Par catégorie » : une case par catégorie (`.tuiles.cats` : icône et couleur de la catégorie, total, nombre de saisies, part en %), la plus grosse d'abord ; on touche une case pour ne voir que cette catégorie (`actCat`, case entourée de bleu ; la retoucher ou « Toutes les catégories » remet tout) ; les 4 cases du haut et la liste suivent la catégorie choisie. La liste s'ouvre rangée par **Type** (`actGroup = 3` : une carte par catégorie avec son total), on peut toujours ranger par mission, chauffeur ou véhicule. Ne pas remettre « Mission » au départ.
  - **v26, toutes les cases de chiffres se touchent** (le propriétaire, 27/12/2026 : « les touches doivent être cliquables comme Gestion SU ») : les cases de catégorie de la page des dépenses ouvrent leur détail (`ui.detail` : chaque dépense de la catégorie, la plus récente en haut, chaque ligne ouvre la dépense) au lieu de filtrer la liste (`actCat` ne sert plus) ; les 3 cases de la liste des voyages (prix, encaissé, reste : voyage par voyage) et de la liste des clients (facturé, payé, reste : client par client) ouvrent aussi leur détail. **Toute nouvelle case de chiffre doit s'ouvrir** (`ui.stat(…, arg)` ou `ui.kpi` + `ctx.on('stat')`).
  - **v27, les fenêtres comme celles de Gestion SU** (le propriétaire, 27/12/2026 : « une fois appuyé, ça doit s'afficher comme les fenêtres de Gestion SU ») : toute fenêtre (`ui.sheet`) a la flèche « Retour » à gauche du titre (`.sheet-back`) et « Fermer » à droite dans une petite touche (`.sheet-x`), l'en-tête reste collé en haut. Le détail d'une case (`ui.detail`, fenêtre `side`) : plein écran sur téléphone, panneau à droite sur toute la hauteur sur ordinateur (bord orange, coins arrondis à gauche), en-tête en dégradé bleu avec un filet orange et le titre en blanc, le chiffre dans une case décorée (`.dt-top`), une recherche au-dessus de 5 lignes (`.dt-q`), les lignes dans un cadre (`.dt-list`) et leur nombre. Bloc « Fenêtres comme Gestion SU (v27) » à la fin de `css/app.css`.
  - **v28, les dépenses ligne par ligne** (le propriétaire, 27/12/2026, photos de la page rangée par mission, chauffeur, véhicule et type : « il faut qu'il soit ligne par ligne ; une fois touchée, qu'elle donne les détails de cette mission, etc. ») : sous « Ranger par », la page des dépenses montre **une ligne courte par groupe** (`groupRows()` de `js/depenses.js` : mission, chauffeur, véhicule ou type ; nom, détail, nombre de saisies, « N à vérifier », total) au lieu de grandes cartes ouvertes ; une ligne touchée (`data-act="grp"`) ouvre son détail dans la fenêtre de droite (`groupDetail()` → `ui.detail` avec la carte d'avant : part de chaque type, chaque saisie avec son reçu, frais de voyage du chauffeur, « Tout valider ») ; dans la fenêtre, une saisie ou le voyage se touche (`data-dgo` : la fenêtre se ferme, puis la page s'ouvre) et « Tout valider » ferme la fenêtre puis demande la confirmation. Ne pas remettre les cartes ouvertes dans la page.
  - **v29, « Dépenses » tout court, et la catégorie « Dépannage »** (le propriétaire, 27/12/2026, photo de la page : « ce n'est pas seulement les dépenses des chauffeurs, mais Dépenses tout court ; ça doit aussi avoir Dépannage ») : la page `activity` s'appelle « Dépenses » et montre **toutes les dépenses de l'entreprise** (`C.allEntries()` de `js/calc.js` : chauffeurs, PDG, gestionnaires ; vidange, réparation, hors mission…), avec la touche « + Dépense » en haut (`G.common.expenseNew`) ; « À vérifier » reste les saisies des chauffeurs pas encore validées (`C.toCheck`). Nouvelle catégorie **« Dépannage »** (`C.CATS`, rangée avec l'entretien du véhicule : `C.ENTRETIEN` ; icône camion, rouge foncé), dans les 4 dictionnaires. **À reprendre dans l'application** : `Cats.java` n'a pas encore « Dépannage » (le chauffeur ne peut pas la choisir, et l'application la montre avec l'icône par défaut et ne la range pas dans l'entretien).
  - **v30, les 4 cases du haut de « Dépenses » refaites** (le propriétaire, 27/12/2026, photo : « ces 4 cartes, comment les refaire ; Carburant a déjà sa carte ») : Total dépensé, **Pour les voyages** (dépenses avec `tripId`), **Hors voyage** (sans voyage : entretien, dépannage, frais généraux), Sans reçu ; chacune ouvre son détail. Plus de case « Carburant » en haut (elle est dans « Par catégorie ») ni « À vérifier » (l'onglet « À vérifier (N) » le dit déjà). Ne pas remettre en haut une case qui répète une catégorie.
  - **v31, toutes les catégories ont leur case** (le propriétaire, 27/12/2026, photos du choix « Type de dépense » et de « Par catégorie » : « toutes ces cartes doivent s'afficher ici ») : « Par catégorie » de la page Dépenses montre une case pour **chaque catégorie de `C.CATS`**, même à zéro : celles qui ont des dépenses d'abord (la plus grosse en premier), puis les autres dans l'ordre du choix, plus pâles (`.tuile.vide` : « 0 », « Aucune dépense », « + Ajouter › ») ; une case à zéro touchée ouvre « Nouvelle dépense » de cette catégorie (`editExpense(null, null, c)`) ; un observateur voit le détail vide. Une nouvelle catégorie ajoutée à `C.CATS` a donc sa case toute seule. Ne pas cacher les catégories à zéro.
- **À reprendre dans l'application Android (liste complète)** : 1) le tampon « PAYÉE » 10 points plus bas ; 2) le titre « Reçus des dépôts » du relevé qui passe à la page suivante
  avec sa première photo ; 3) l'en-tête des PDF qui garde l'entreprise à gauche et le titre à droite en arabe ; 4) « Permis expiré » (pas « expirée ») ; 5) « Bonjour, » (pas « Bonjour , »)
  dans le message d'un code sans chauffeur ; 6) les colonnes Date et Véhicule du rapport du mois ; 7) les salaires dans le rapport PDF du mois (à décider) ; 8) les 49 phrases des dictionnaires.
- Une modification de voyage, de dépense, de client ou de paiement n'envoie que les cases changées (`GTP.changes(avant, après)`, pour ne pas écraser ce que
  le chauffeur envoie au même moment) ; une création écrit la fiche entière, comme `save()` de l'application.
- Essais : `outils/essai/essai.js` : `file` choisit une photo (`outils/essai/recu.jpg`, un faux reçu), `wa: 1` lit le message préparé pour WhatsApp au lieu
  de l'ouvrir, `pdf: 'nom'` garde le PDF fabriqué dans `/tmp/gtp-vues/nom.pdf` (à regarder avec `pdftoppm -png`) ; la fausse base sait faire `runTransaction`.
  Toute la suite (244 essais) prend environ 7 minutes. `LANGUES=1` relève les phrases pas traduites.

## La base (Firestore), comme l'application l'utilise
- `users/{uid}` : `companyId`, `role` (`patron` = PDG, `gestionnaire`, `lecteur` = observateur, `chauffeur`), `name`, `driverId`.
- `companies/{cid}` : `name`, `country` (nom français), `plan` (`essai` ou payant), `createdAt`, `trialEnds`, `paidUntil`, `fuelPrice`, `logo`…
  Essai gratuit : 60 jours ; terminé = lecture seule (`GTP.is.locked()`).
- `companies/{cid}/members/{uid}` : `role`, `perms` { voyages, depenses, clients, flotte, inviter, compta, supprimer }, `revoked`.
- Sous `companies/{cid}/` : `trucks`, `drivers`, `stations`, `trips` (+ `trips/{id}/track` : positions GPS), `expenses`, `clients`,
  `payments`, `staff`, `payroll`, `deposits`, `bons`, `receipts`, `counters`, `audit`.
- À la racine : `invites/{code}`, `logins/{numéro}` (e-mail du compte d'un chauffeur), `resets/{numéro}` (code oublié), `config/app`,
  `deletionRequests/{uid}`.
- Connexion : un e-mail, ou un numéro de téléphone changé en `<indicatif+numéro>@tel.transportmanager.app` (`GTP.toEmail()`).
- Voyage : `from`, `to`, `status` (`en_cours`…), `departAt`, `price`, `truckId`, `truckPlate`, `driverId`, `driverName`, `clientId`,
  `driverStartedAt`, `driverReturnedAt`, `lastAt`, `lastLat`, `lastLng`, `tracking`, `checklist`. Dépense : `category`, `amount`, `date`,
  `truckId`, `tripId`, `liters`, `odometer`, `byRole`, `byName`, `byUid`, `verified`, `stationId`, `createdAt`.
- **Les règles de sécurité** se modifient dans Google Cloud › Firestore › Security (le propriétaire a donné son accord le 26/12/2026 pour
  accepter les conditions de Google Cloud ; les e-mails de publicité ne sont pas cochés). **Jeu actif : 23/11/2026, relu en entier le
  26/12/2026** (350 lignes). Ce qu'il faut savoir avant d'écrire une page qui enregistre :
  - Outils : `isMember(cid)`, `isStaff`, `isDriver`, `seesAll` (patron, gestionnaire, lecteur), `isOwner`, `can(cid, tâche)` (le patron a tout ;
    le gestionnaire selon `members/{uid}.perms`), `canDel` = tâche + `supprimer`, `isClosedDate` (`companies.closedUntil`), `tripLocked`
    (`trips.locked`), `cancelChanged`, `deletedChanged`. **Rien ne s'efface** (`delete: false` presque partout).
  - `companies/{cid}` : le patron change seulement name, phone, email, address, ninea, rccm, logo, invoiceNote, closedUntil, country, activity,
    fuelPrice, emergencyMax, payMethods, payQr, updatedAt. Création : `ownerUid` = soi, `plan: 'essai'`.
  - `members` : création par la personne elle-même (role et driverId de sa fiche `users`, `revoked: false`, `perms` = ceux de son invitation) ;
    le patron change revoked, revokedAt, revokedBy, perms (pas sa propre fiche) ; `inviter` retire un chauffeur.
  - `trips` : création `can('voyages')`, date pas clôturée, pas annulé. Modification `can('voyages')` : annuler ou rétablir demande aussi
    `supprimer` + `depenses` ; un voyage verrouillé n'accepte que l'archivage (archived, archivedAt, archivedBy) ou la réouverture (locked: false,
    reopens) ; `invoiceNo` et `avoirs` ne changent pas ici ; avec une facture, plus de changement de price, clientId, client, from, to, cargo, load,
    loadType ; mois clôturé : plus de price, advance, departAt, cancelled, clientId. `can('clients')` : seulement invoiceNo, invoiceAt, avoirs
    (valider une facture, ou l'annuler par un avoir de plus). Chauffeur : seulement ses positions, étapes, checklist, delivery.
    `trips/{id}/track` : lu par `seesAll`, écrit par le chauffeur du voyage.
  - `trucks` : `can('flotte')` ; `can('voyages')` change seulement status + updatedAt. `drivers` : `can('flotte')` ; `inviter` change accessState,
    accessCode, accessAt. `stations` : flotte, depenses ou compta. `clients` : `can('clients')` (mettre de côté = + `supprimer`).
  - `expenses` : création `can('depenses')`, date pas clôturée, voyage pas verrouillé. Modification : une dépense vérifiée = le patron seulement ;
    annuler = `supprimer` ou patron ; `compta` peut valider (verified, verifiedBy, verifiedAt) ; `stationSentAt` par depenses ou compta.
  - `payments` : `can('clients')`, montant > 0 à la création, voyage pas verrouillé pour une modification, annuler = + `supprimer`.
    `counters` (numéros de facture) : `can('clients')`, `n` entier qui ne fait que monter.
  - `staff`, `payroll` : `can('compta')` (payroll : `byUid` = soi). `deposits` : lus par depenses, compta ou l'observateur ; créés par `compta`
    (amount entier > 0) ; ensuite seulement l'annulation (compta + supprimer) ou `sentAt`.
  - `bons` : lus par `seesAll` ; créés par le chauffeur ; `can('depenses')` passe demande / urgence → approuve / refuse avec seulement status,
    amount, code, price, payMode, reason, decidedBy, decidedByName, decidedAt, updatedAt.
  - `receipts` (photos) : lus par `seesAll` ; écrits par depenses ou compta. `audit` : lu par le patron et l'observateur ; créé avec `byUid` = soi.
  - À la racine : `invites` (créés par le patron pour gestionnaire / lecteur, par `inviter` pour un chauffeur avec `drivers.accessState: 'code'` et
    `accessCode` = le code), `logins/{numéro}` (e-mail du compte), `resets/{numéro}` (staff : status envoye / refuse / retire + decidedAt),
    `config/app` (lecture seule), `deletionRequests/{uid}`.

## Réglages faits le 26/12/2026 (compte Google du propriétaire)
Dépôt public créé ; GitHub Pages sur `main` avec le domaine ; CNAME `transport` chez Cloudflare ; dans Firebase : application Web
« Gestion Transport Pro (logiciel) » ajoutée au projet et domaine `transport.saloumuniversservices-groupe.com` autorisé (Authentication).

## Sécurité
Le dépôt est public : aucun mot de passe ni clé secrète ici. La clé de signature de l'application Android reste dans son dépôt privé :
ne jamais la recopier. Le plan gratuit « Spark » de Firebase limite les lectures : garder la synchronisation économe (`listenDelta`).
