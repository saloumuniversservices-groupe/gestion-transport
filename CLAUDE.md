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
- **Fait et en ligne** : 1) la base (connexion, menu, accueil), vérifiée avec le vrai compte du PDG ; 3) Carburant et reçus (v4) :
  `js/depenses.js` (« Reçus et saisies » : une carte par mission, « Tout valider » ; la page d'une dépense : photo du reçu, points à vérifier,
  photo de la pompe, compte station, valider, modifier, annuler avec un motif, « Envoyer à la station » ; `GTP.pickCategory`, `GTP.editExpense`),
  `js/carburant.js` (« Comptes station » : liste, page d'une station, « + Station », « + Dépôt » avec la photo du reçu, page d'un dépôt, annuler un
  dépôt, relevé pour la station ; « Bons de carburant » : filtres, approuver avec le prix du litre, le montant et « Payé avec », refuser avec un
  motif, « Prévenir la station » ; une seule décision par bon, lue et écrite d'un seul geste : `GTP.tx()`). 2) Voyages et suivi (v3) :
  `js/voyages.js` (liste à 4 onglets avec recherche, fiche d'un voyage, « Nouveau voyage » et « Modifier », terminer et verrouiller, rouvrir avec
  un motif, archiver, annuler avec un motif et rétablir pendant 30 jours, « Tout valider », régler les frais de voyage du chauffeur),
  `js/carte.js` (Leaflet, tuiles Esri), `js/suivi.js` (« Suivi en direct », « À surveiller »).
- **Pas encore comme l'application, à faire avec les PDF de la partie 4** : le relevé d'une station part en message écrit (l'application l'envoie
  en PDF avec les photos des reçus) ; « Envoyer en PDF » d'un dépôt et « PDF avec les photos » d'un plein ne sont pas encore là.
  Une station prend sa position par celle de l'appareil (`navigator.geolocation`).
- **Laissé pour les parties suivantes, avec leur branchement déjà prêt** : « + Dépense » de la Comptabilité (`GTP.common.expenseNew` : partie 6),
  « + Vidange » de la fiche d'un véhicule (`GTP.editExpense(null, null, 'Vidange', id du véhicule)` : partie 5) ; « + Paiement », « Aperçu facture », « Valider la facture », « Relancer
  par WhatsApp » (`G.tripPayActions(t, reste, client)` : partie 4) ; « + Nouveau client » dans la fiche d'un voyage (`G.editClient(null, suite)` :
  partie 4) ; fiches `client`, `truck`, `driverView` (parties 4 et 5). Les phrases propres au logiciel sont à ajouter aux 4 dictionnaires (partie 6).
- Une modification de voyage ou de dépense n'envoie que les cases changées (`GTP.changes(avant, après)`, pour ne pas écraser ce que le chauffeur
  envoie au même moment) ; une création écrit la fiche entière, comme `save()` de l'application.
- Essais : `outils/essai/essai.js` a maintenant les pages de la partie 3 ; `file` choisit une photo (`outils/essai/recu.jpg`, un faux reçu),
  `wa: 1` lit le message préparé pour WhatsApp au lieu de l'ouvrir ; la fausse base sait faire `runTransaction`.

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
