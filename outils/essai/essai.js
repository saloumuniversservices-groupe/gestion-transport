/* Essai du logiciel dans un vrai navigateur, avec une fausse base. node essai.js <dossier du logiciel> */
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.argv[2] || path.join(__dirname, '..', '..'), OUT = process.env.VUES || '/tmp/gtp-vues';
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end('non'); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
(async () => {
  await new Promise(ok => srv.listen(8123, ok));
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const faux = fs.readFileSync(__dirname + '/faux-firebase.js', 'utf8'), don = fs.readFileSync(__dirname + '/donnees.js', 'utf8');
  const IMG = 'window.FAUX_IMG="' + fs.readFileSync(__dirname + '/recu.jpg').toString('base64') + '";window.FAUX_LOGO="' + fs.readFileSync(__dirname + '/logo.jpg').toString('base64') + '";';
  const U1 = 'window.FAUX_USER={uid:"u1",email:"sarr@exemple.com"};';
  const LEAF = process.env.LEAFLET || '/home/claude/outils-tmp/leaflet/package/dist';
  const GEST = 'window.FAUX_ROLE="gestionnaire";window.FAUX_PERMS={voyages:true};', OBS = 'window.FAUX_ROLE="lecteur";', EDI = 'window.FAUX_ABO=1;window.FAUX_EDITEUR=1;';
  const TEL = { w: 390, h: 800, init: U1, full: 1 }, CPT = { w: 390, h: 800, init: U1 + 'window.FAUX_COMPTES=1;', full: 1 }, VER = { w: 390, h: 800, init: U1 + 'window.FAUX_COMPTES=1;window.FAUX_VERSE=1;', full: 1 };
  /* Début de ce mois et du mois d'avant, à l'heure de Dakar (comme le navigateur des essais) */
  const NOW = new Date(), MS0 = Date.UTC(NOW.getUTCFullYear(), NOW.getUTCMonth(), 1), MSP = Date.UTC(NOW.getUTCFullYear(), NOW.getUTCMonth() - 1, 1);
  /* Les chiffres écrits en haut du rapport PDF, comparés à ceux de la page du mois (v70) */
  const RAP0 = { eval: "var k0=GTP.Pdf.prototype.kpis;GTP.Pdf.prototype.kpis=function(n,v){window.RAP=v.slice();return k0.apply(this,arguments);}" };
  const RAPV = { eval: "var a=" + MS0 + ",f=GTP.calc.periodFigures(a,GTP.calc.nextMonth(a)),m=GTP_U.money,w=[m(f[0]),m(f[1]),m(f[2]),m(f[0]-f[2])].join('|');if(!window.RAP||RAP.join('|')!==w)throw new Error('rapport '+(window.RAP||[]).join('|')+' au lieu de '+w)" };
  /* Le chauffeur (v62) : Ibou Fall, sa mission Dakar – Tambacounda, sa position à Dakar ; BON = un bon approuvé de 90 000 F à 755 F le litre */
  const CH = { w: 390, h: 800, init: 'window.FAUX_USER={uid:"u3",email:"221771234567@tel.transportmanager.app"};localStorage.setItem("gtp_intro_u3","1");', gps: [14.69, -17.44] };
  const BON = "localStorage.setItem('gtp_bon_c1_u3',JSON.stringify({bid:'bx',st:'approuve',nst:'approuve',sid:'s1',sname:'Total Kaolack',max:161,trip:'v1',req:Date.now()-900000,code:'482113',at:Date.now()-600000,amax:90000,price:755,by:'Awa Diop',pay:'station'}));";
  const IPH = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1', AND = 'Mozilla/5.0 (Linux; Android 14; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';
  const COMPTA = 'window.FAUX_ROLE="gestionnaire";window.FAUX_PERMS={compta:true,supprimer:true};', CLOS = 'window.FAUX_CLOS=1;';
  const tous = [{ name: 'connexion-tel', w: 390, h: 800 }, { name: 'accueil-tel', w: 390, h: 800, init: U1, full: 1 }, { name: 'accueil-ordi', w: 1366, h: 768, init: U1, full: 1 }, { name: 'accueil-bas', w: 1366, h: 1750, init: U1, full: 1 }, { name: 'accueil-bas-tel', w: 390, h: 3300, init: U1, full: 1 },
    { ...TEL, name: 'voyages-en-cours', hash: '#/trips/0' }, { ...TEL, name: 'voyages-termines', hash: '#/trips/1' }, { ...TEL, name: 'voyages-annules', hash: '#/trips/2' },
    { ...TEL, name: 'voyage-tel', hash: '#/trip/v1', wait: 1200 }, { name: 'voyage-ordi', w: 1366, h: 768, init: U1, full: 1, hash: '#/trip/v1', wait: 1200 },
    { ...TEL, name: 'voyage-termine', hash: '#/trip/v2' }, { ...TEL, name: 'suivi', hash: '#/live', wait: 1200 }, { ...TEL, name: 'a-surveiller', hash: '#/alerts' },
    { ...TEL, name: 'voyage-gestionnaire', init: U1 + GEST, hash: '#/trip/v1' }, { ...TEL, name: 'voyage-observateur', init: U1 + OBS, hash: '#/trip/v1' },
    { ...TEL, name: 'nouveau-voyage', hash: '#/trips/0', full: 0, steps: [{ click: '#top [data-act=tripNew]' }] },
    { ...TEL, name: 'nouveau-voyage-enregistre', hash: '#/trips/0', writes: 1, txt: 1, steps: [{ click: '#top [data-act=tripNew]' }, { fill: ['input[name=from]', 'Dakar'] }, { fill: ['input[name=to]', 'Touba'] },
      { select: ['select[name=client]', 'k1'] }, { select: ['select[name=truck]', 't1'] }, { fill: ['input[name=load_what]', 'Riz'] }, { fill: ['input[name=load_qty]', '25'] }, { type: ['input[name=price]', '350000'] },
      { type: ['input[name=deposit]', '100000'] }, { select: ['select[name=depMethod]', 'Wave'] }, { type: ['input[name=advance]', '40000'] }, { click: '.sheet button[type=submit]', wait: 600 }] },
    { ...TEL, name: 'voyage-passagers', hash: '#/trips/0', writes: 1, steps: [{ click: '#top [data-act=tripNew]' }, { fill: ['input[name=from]', 'Dakar'] }, { fill: ['input[name=to]', 'Thiès'] }, { select: ['select[name=truck]', 't3'] },
      { type: ['input[name=load_pax]', '30'] }, { type: ['input[name=load_seat]', '2500'] }, { click: '.sheet button[type=submit]', wait: 600 }] },
    { ...TEL, name: 'voyage-modifie', hash: '#/trip/v4', writes: 1, steps: [{ click: '.fiche>summary', wait: 200 }, { click: '.fiche [data-act=edit]' }, { type: ['input[name=price]', '650000'] }, { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'terminer-bloque', hash: '#/trip/v1', full: 0, steps: [{ click: '[data-act=finish]' }] },
    { ...TEL, name: 'terminer', hash: '#/trip/v4', writes: 1, steps: [{ click: '[data-act=finish]' }, { click: '.sheet [data-ok]', wait: 500 }] },
    { ...TEL, name: 'annuler', hash: '#/trip/v4', writes: 1, txt: 1, steps: [{ click: '[data-act=cancel]' }, { click: 'input[name=motif][value="Saisie de test"]' }, { click: '.sheet button[type=submit]', wait: 600 }] },
    { ...TEL, name: 'retablir', hash: '#/trips/2', writes: 1, steps: [{ click: '[data-act=restore]' }, { click: '.sheet [data-ok]', wait: 500 }] },
    { ...TEL, name: 'archiver', hash: '#/trips/1', full: 0, steps: [{ click: '[data-act=archive]' }] },
    { ...TEL, name: 'recherche-liste', hash: '#/trips/1', txt: 1, steps: [{ fill: ['[data-filter]', 'kaol'] }] },
    /* Comptes de l'entreprise (v42) : soldes calculés à la main : Caisse 300 000 − 100 000 + 50 000 − 2 000 − 50 000 − 100 000 − 150 000 = − 52 000 ; Wave 130 000 ; CBAO 1 980 000 = 2 058 000 ; paiements des clients pas encore versés (v44) : Wave 100 000 ; en tout 2 158 000 */
    { ...TEL, name: 'cpt-vide', hash: '#/comptes', txt: 1 },
    /* 2e ouverture, toujours aucun compte (v67) : la page et la ligne du menu restent là */
    { ...TEL, name: 'cpt-vide-2e-fois', init: U1 + 'window.FAUX_VIDE=["accounts","cashMoves"];', hash: '#/comptes', dit: ['Compter mon argent et créer mes comptes'], pasdit: ['Seuls le PDG'] },
    { w: 1366, h: 768, name: 'cpt-vide-2e-fois-ordi', init: U1 + 'window.FAUX_VIDE=["accounts","cashMoves"];', hash: '#/stations', dit: ["Comptes de l'entreprise"] },
    { ...TEL, name: 'cpt-premiers', hash: '#/comptes', full: 0, writes: 1, steps: [{ click: '[data-act=cptFirst]' }, { type: ['input[name=a0]', '300000'] }, { select: ['select[name=b3]', 'CBAO'] }, { type: ['input[name=a3]', '1000000'] }, { click: '[data-plus]' },
      { select: ['select[name=b4]', '+'] }, { fill: ['input[name=n4]', 'Ma banque à moi'] }, { type: ['input[name=a4]', '0'] }, { click: '.sheet button[type=submit]', wait: 600 }] },
    { ...CPT, name: 'cpt-page', hash: '#/comptes', txt: 1, dit: ['− 52 000', '130 000', '100 000', '1 980 000', '2 058 000', '2 158 000', 'Total des 5 comptes'], pasdit: ['ne tombe pas juste'] }, { ...CPT, w: 1366, h: 768, name: 'cpt-page-ordi', hash: '#/comptes' },
    { ...CPT, name: 'cpt-compte', hash: '#/compte/a1', txt: 1, dit: ['− 52 000', '402 000'] }, { ...CPT, name: 'cpt-solde', hash: '#/compte/a3', full: 0, steps: [{ click: '[data-act=stat][data-arg=s]', wait: 400 }], dit: ['1 980 000', '+980 000'] },
    { ...CPT, name: 'cpt-entre', hash: '#/comptes', full: 0, txt: 1, steps: [{ click: '[data-act=stat][data-arg=in]', wait: 400 }], dit: ['1 030 000'] }, { ...CPT, name: 'cpt-chauffeurs', hash: '#/comptes', full: 0, steps: [{ click: '[data-act=stat][data-arg=ail]', wait: 400 }], dit: ['47 000'] },
    { ...CPT, name: 'cpt-ranger', hash: '#/comptes/ranger', full: 0, writes: 1, steps: [{ click: '[data-act=mv]', wait: 400 }, { click: '.sheet [data-b=acc]', wait: 500 }, { click: '.sheet [data-i="1"]', wait: 700 }], dit: ['Tout est rangé'] },
    { ...CPT, name: 'cpt-nouveau-banque', hash: '#/comptes', full: 0, writes: 1, steps: [{ click: '#top [data-act=cptNew]', wait: 400 }, { select: ['select[name=kind]', 'banque'] }, { select: ['select[name=bank]', 'Banque Atlantique'] }, { click: '.sheet button[type=submit]', wait: 700 }], dit: ['Banque Atlantique', '2 158 000'], pasdit: ["Argent dedans aujourd'hui"] },
    { ...CPT, name: 'cpt-nouveau-nom-a-moi', hash: '#/comptes', full: 0, steps: [{ click: '#top [data-act=cptNew]', wait: 400 }, { select: ['select[name=kind]', 'banque'] }, { select: ['select[name=bank]', 'Ecobank'] }, { fill: ['input[name=name]', 'Ecobank Thiès'] }, { select: ['select[name=bank]', 'UBA'] }] },
    { ...CPT, name: 'cpt-meme-nom', hash: '#/comptes', full: 0, steps: [{ click: '#top [data-act=cptNew]', wait: 400 }, { select: ['select[name=kind]', 'banque'] }, { select: ['select[name=bank]', 'CBAO'] }, { click: '.sheet button[type=submit]', wait: 400 }], dit: ['Un autre compte a déjà ce nom'] },
    { ...CPT, name: 'cpt-transfert', hash: '#/comptes', full: 0, writes: 1, steps: [{ click: '[data-act=cptDep]', wait: 400 }, { select: ['select[name=from]', 'a3'] }, { select: ['select[name=to]', 'a1'] }, { type: ['input[name=amount]', '200000'] }, { click: '.sheet button[type=submit]', wait: 700 }], dit: ['148 000', '1 780 000', '2 158 000'] },
    { ...CPT, name: 'cpt-transfert-trop', hash: '#/compte/a2', full: 0, steps: [{ click: '[data-act=cptDep]', wait: 400 }, { select: ['select[name=to]', 'a1'] }, { type: ['input[name=amount]', '900000'] }, { click: '.sheet button[type=submit]', wait: 500 }], dit: ["Pas assez d'argent"] },
    { ...CPT, name: 'cpt-ajouter', hash: '#/compte/a4', full: 0, writes: 1, steps: [{ click: '[data-act=cptDep]', wait: 400 }, { select: ['select[name=from]', 'pdg'] }, { type: ['input[name=amount]', '60000'] }, { fill: ['input[name=note]', 'Prêt du PDG'] }, { click: '.sheet button[type=submit]', wait: 700 }], dit: ['60 000', 'Argent mis par le PDG'] },
    { ...CPT, name: 'cpt-retirer', hash: '#/compte/a3', full: 0, writes: 1, steps: [{ click: '[data-act=cptOut]', wait: 400 }, { type: ['input[name=amount]', '80000'] }, { fill: ['input[name=note]', 'Pris par le PDG'] }, { click: '.sheet button[type=submit]', wait: 700 }], dit: ['1 900 000'] },
    /* « Paiements des clients », le compte de départ (v44) : espèces 150 000, Wave 130 000, Orange Money 70 000, chèques 250 000 = 600 000 ; comptes 2 117 400 ; en tout 2 717 400 */
    { ...VER, name: 'ver-page', hash: '#/comptes', txt: 1, dit: ['600 000', '150 000', '130 000', '70 000', '250 000', '2 117 400', '2 717 400'], pasdit: ['ne tombe pas juste'] }, { ...VER, w: 1366, h: 768, name: 'ver-page-ordi', hash: '#/comptes' },
    { ...VER, name: 'ver-clients', hash: '#/comptes/clients', txt: 1, dit: ['600 000', 'En partie'] }, { ...VER, w: 1366, h: 768, name: 'ver-clients-ordi', hash: '#/comptes/clients', steps: [{ click: '[data-act=cptE][data-arg="2"]', wait: 400 }] },
    { ...VER, name: 'ver-wave', hash: '#/comptes/clients/Wave', full: 0, dit: ['130 000', '40 000', '90 000'] },
    { ...VER, name: 'ver-trace', hash: '#/comptes/clients/Wave', full: 0, steps: [{ click: '[data-act=mv][data-arg=payments_p1]', wait: 500 }], dit: ['Versé : CBAO', 'Payé par le client : Wave'] },
    { ...VER, name: 'ver-fiche', hash: '#/comptes/clients', full: 0, steps: [{ click: '#top [data-act=cptVers]', wait: 500 }, { select: ['select[name=mode]', 'Wave'] }, { select: ['select[name=to]', 'a3'] }, { type: ['input[name=fee]', '1300'] }], dit: ['130 000 →'] },
    { ...VER, h: 1500, name: 'ver-fiche-entiere', hash: '#/comptes/clients', full: 0, steps: [{ click: '#top [data-act=cptVers]', wait: 500 }, { select: ['select[name=mode]', 'Wave'] }, { click: '.vers input[value=q4]' }, { select: ['select[name=to]', 'a3'] }, { type: ['input[name=fee]', '400'] }], dit: ['130 000 → 90 000'] },
    { ...VER, h: 1500, name: 'ver-depot', hash: '#/compte/a3', full: 0, steps: [{ click: '[data-act=cptDep]', wait: 500 }, { select: ['select[name=from]', 'a2'] }, { type: ['input[name=amount]', '50000'] }] },
    { ...VER, name: 'ver-enregistre', hash: '#/comptes', full: 0, writes: 1, steps: [{ click: '[data-act=cptVers]', wait: 500 }, { select: ['select[name=mode]', 'Wave'] }, { type: ['input[name=amount]', '100000'] }, { select: ['select[name=to]', 'a3'] }, { type: ['input[name=fee]', '1000'] }, { click: '.sheet button[type=submit]', wait: 800 }], dit: ['500 000', '30 000', '2 138 400', '2 716 400'], pasdit: ['ne tombe pas juste'] },
    { ...VER, name: 'ver-trop', hash: '#/comptes', full: 0, steps: [{ click: '[data-act=cptVers]', wait: 500 }, { select: ['select[name=mode]', 'Espèces'] }, { type: ['input[name=amount]', '200000'] }, { select: ['select[name=to]', 'a3'] }, { click: '.sheet button[type=submit]', wait: 500 }], dit: ['On ne peut pas verser plus'] },
    { ...VER, name: 'ver-cheque-entier', hash: '#/comptes', full: 0, steps: [{ click: '[data-act=cptVers]', wait: 500 }, { select: ['select[name=mode]', 'Chèques'] }, { type: ['input[name=amount]', '100000'] }, { select: ['select[name=to]', 'a3'] }, { click: '.sheet button[type=submit]', wait: 500 }], dit: ['Un chèque se dépose en entier'] },
    { ...VER, name: 'ver-annule', hash: '#/comptes', full: 0, writes: 1, steps: [{ click: '[data-arg=cash_w1_a]', wait: 500 }, { click: '.sheet [data-b=no]', wait: 600 }, { click: 'input[name=motif][value="Saisie de test"]' }, { click: '.sheet button[type=submit]', wait: 700 }], dit: ['660 000', '2 058 000', '2 718 000'], pasdit: ['ne tombe pas juste'] },
    { ...VER, name: 'ver-paiement-verse', hash: '#/trip/v2', full: 0, steps: [{ eval: "GTP.editPayment(GTP.S.payments.filter(function(p){return p.id==='p1'})[0],'','k2')", wait: 500 }, { click: '.sheet [data-extra]', wait: 600 }], dit: ['Paiement déjà versé', '60 000'] },
    { ...VER, name: 'ver-compter-wave', hash: '#/compte/a2', full: 0, steps: [{ click: '.fiche>summary', wait: 200 }, { click: '.fiche [data-act=cptEdit]', wait: 400 }, { click: '.sheet [data-corr]', wait: 600 }], dit: ['Vous devez trouver en tout', '260 000'] },
    { ...VER, name: 'ver-paiement-attend', hash: '#/trip/v4', full: 0, steps: [{ click: '[data-act=payAdd]', wait: 500 }, { select: ['.sheet select[name=method]', 'Chèque'] }], dit: ['Cet argent attend dans'] },
    { ...VER, name: 'ver-depot-clients', hash: '#/comptes', full: 0, steps: [{ click: '[data-act=cptDep]', wait: 500 }, { select: ['select[name=from]', 'cli'], wait: 700 }], dit: ['Quel argent ?'] },
    /* Chaque pays (v45) : sa monnaie, ses moyens de paiement, ses banques ; les centimes arrondis ; un virement EFT ou InstaPay est déjà à la banque */
    /* Le logiciel dans l'application Android (application 3.1) : une fausse application note ce que le logiciel lui demande */
    { ...TEL, name: 'appli-connexion', init: '', appli: { id: 'sarr@exemple.com', pw: 'bon' }, full: 0, wait: 1500, dit: ['Mamadou'], app: ['ready'] },
    { ...TEL, name: 'appli-deja-ouvert', appli: {}, full: 0, wait: 1200, app: ['ready'] },
    { ...TEL, name: 'appli-mauvais-code', init: '', appli: { id: 'sarr@exemple.com', pw: 'faux' }, full: 0, wait: 1500, dit: ['Se connecter'], app: ['ready'] },
    { ...TEL, name: 'appli-autre-compte', init: 'window.FAUX_USER={uid:"u9",email:"autre@exemple.com"};', appli: { id: 'sarr@exemple.com', pw: 'bon' }, full: 0, wait: 1800, dit: ['Mamadou'], app: ['ready'] },
    { ...TEL, name: 'appli-compte', appli: {}, full: 0, wait: 1200, steps: [{ eval: "GTP.common.account()", wait: 500 }, { click: '[data-x=lock]', wait: 600 }], dit: ['Application 3.1', 'Supprimer mon compte'], app: ['setLock true'] },
    { ...TEL, name: 'appli-deconnexion', appli: {}, full: 0, wait: 1200, steps: [{ eval: "GTP.logout()", wait: 500 }], app: ['logout'] },
    { ...TEL, name: 'appli-client', appli: {}, hash: '#/trip/v1', full: 0, wait: 1200, steps: [{ click: '[data-act=invPreview]', wait: 1800 }, { click: '[data-v=client]', wait: 700 }], app: ['share ', 'application/pdf', '221338001122'] },
    { ...TEL, name: 'appli-telecharger', appli: {}, hash: '#/invoice/v2', full: 0, wait: 1200, steps: [{ click: '[data-act=doc][data-arg=voir]', wait: 1800 }, { click: '[data-v=dl]', wait: 700 }], app: ['save Facture', 'application/pdf'] },
    { ...TEL, name: 'appli-imprimer', appli: {}, doigt: 1, hash: '#/invoice/v2', full: 0, wait: 1200, steps: [{ click: '[data-act=doc][data-arg=voir]', wait: 1800 }, { click: '[data-v=print]', wait: 700 }], app: ['print'] },
    { ...TEL, name: 'appli-langue', appli: {}, full: 0, wait: 1200, steps: [{ eval: "GTP_I18N.set('en')", wait: 600 }], app: ['setLang en'] },
    /* Accueil (v49) : Alertes et À faire, les périodes, puis les cases avec « Nouveau voyage » et « Encaisser » ; le nom long de l'entreprise sur un petit téléphone */
    { ...TEL, w: 360, name: 'accueil-nom-long', hash: '#/home', full: 1, steps: [{ eval: "GTP.S.companyName='Saloum univers Services groupe';GTP.S.company.name=GTP.S.companyName;GTP.homeHead()", wait: 300 }], dit: ['Nouveau voyage', 'Encaisser'] },
    { ...TEL, name: 'accueil-sans-logo', init: U1 + 'window.FAUX_LOGO="";', hash: '#/home', full: 0, dit: ['Ajoutez votre logo'], steps: [] },
    { ...TEL, name: 'accueil-ajouter-logo', init: U1 + 'window.FAUX_LOGO="";', hash: '#/home', full: 0, dit: ['Pas encore de logo.', 'Choisir le logo'], steps: [{ click: '.h-logo.vide', wait: 500 }] },
    { ...TEL, name: 'accueil-nouveau-voyage', hash: '#/home', full: 0, steps: [{ click: '.tuile[data-act=tripNew]', wait: 500 }], dit: ['Départ', 'Client'] },
    { ...TEL, name: 'accueil-encaisser', hash: '#/home', full: 0, steps: [{ click: '.tuile[data-go="clients/1"]', wait: 500 }], dit: ['Créances'] },
    { ...TEL, name: 'accueil-gestionnaire', init: U1 + GEST, hash: '#/home', full: 0 }, { ...TEL, name: 'accueil-observateur', init: U1 + OBS, hash: '#/home', full: 0, pasdit: ['Nouveau voyage'] },
    { ...TEL, w: 1100, h: 800, name: 'accueil-moyen', hash: '#/home', full: 0 },
    /* « Qui a payé ? » (application 3.0, logiciel v46) */
    { ...CPT, name: 'qui-entreprise', init: CPT.init + 'window.FAUX_QUI=1;', hash: '#/expense/q1', full: 0, writes: 1, steps: [{ click: '[data-act=verify]', wait: 600 }], dit: ['Quel compte a payé ?', 'Caisse Dakar'] },
    { ...CPT, name: 'qui-chauffeur', init: CPT.init + 'window.FAUX_QUI=1;', hash: '#/expense/q2', full: 0, writes: 1, steps: [{ click: '[data-act=verify]', wait: 600 }], dit: ['la poche du chauffeur : à rembourser', 'Quel compte le rembourse ?'] },
    { ...TEL, name: 'qui-sans-comptes', init: U1 + 'window.FAUX_QUI=1;', hash: '#/expense/q1', full: 0, writes: 1, steps: [{ click: '[data-act=verify]', wait: 600 }], dit: ["l'argent de l'entreprise"], pasdit: ['Quel compte a payé ?'] },
    { ...CPT, name: 'qui-ranger', init: CPT.init + 'window.FAUX_QUI=1;', hash: '#/comptes/ranger', full: 0, dit: ['à rembourser au chauffeur'] },
    { ...TEL, name: 'qui-liste', init: U1 + 'window.FAUX_QUI=1;', hash: '#/trip/v1', full: 1, dit: [] },
    { ...TEL, name: 'pays-maroc', init: U1 + 'window.FAUX_PAYS="Maroc";', hash: '#/comptes', full: 0, steps: [{ click: '[data-act=cptFirst]', wait: 500 }], dit: ['CashPlus', 'Wafacash', 'MAD'], pasdit: ['FCFA'] },
    { ...CPT, name: 'pays-centimes', init: CPT.init + 'window.FAUX_PAYS="Maroc";', hash: '#/comptes', full: 0, steps: [{ click: '[data-act=cptOut]', wait: 400 }, { type: ['input[name=amount]', '1350,75'] }, { click: 'input[name=note]', wait: 400 }], dit: ['Les centimes ne sont pas gardés : 1 351 MAD'] },
    { ...CPT, name: 'pays-afrique-du-sud', init: CPT.init + 'window.FAUX_PAYS="Afrique du Sud";', hash: '#/trip/v4', full: 0, steps: [{ click: '[data-act=payAdd]', wait: 500 }, { select: ['.sheet select[name=method]', 'EFT'], wait: 300 }], dit: ['Ecobank', 'ZAR'], pasdit: ['Cet argent attend dans'] },
    { ...CPT, name: 'pays-sans-telephone', init: CPT.init + 'window.FAUX_PAYS="Érythrée";', hash: '#/comptes', full: 0, steps: [{ click: '#top [data-act=cptNew]', wait: 500 }], dit: ['ERN'], pasdit: ['Téléphone ('] },
    { ...TEL, name: 'pays-depot-maroc', init: U1 + 'window.FAUX_PAYS="Maroc";', hash: '#/station/s1', full: 0, steps: [{ click: '[data-act=deposit]' }, { select: ['select[name=method]', 'CashPlus'] }], pasdit: ['Orange Money'] },
    { ...TEL, name: 'pays-facture-egypte', init: U1 + 'window.FAUX_PAYS="Égypte";', hash: '#/invoice/v2', full: 0, pdf: 'facture-egypte', steps: [{ click: '[data-act=doc][data-arg=voir]', wait: 1800 }] },
    { ...VER, name: 'ver-comptable', init: VER.init + COMPTA, hash: '#/comptes', txt: 1, dit: ['600 000'] },
    /* « Modifier … » est dans la case de la fiche ; on la voit une fois la case touchée (v69) */
    { ...CPT, name: 'fiche-compte-fermee', hash: '#/compte/a3', full: 0, dit: ['Fiche du compte', 'Voir ou modifier', 'Faire un dépôt', "Retirer de l'argent"], pasdit: ['Modifier le compte', "Compter l'argent"] }, { ...CPT, name: 'fiche-compte', hash: '#/compte/a3', full: 0, steps: [{ click: '.fiche>summary', wait: 300 }], dit: ['Modifier le compte', 'Compte habituel', 'Argent de départ'] },
    { ...CPT, w: 1366, h: 768, name: 'fiche-compte-ordi', hash: '#/compte/a3', full: 0, steps: [{ click: '.fiche>summary', wait: 300 }], dit: ['Modifier le compte'] }, { ...CPT, w: 1366, h: 768, name: 'fiche-comptes-ordi', hash: '#/comptes', full: 0, dit: ['+ Nouveau compte', 'Voir ou modifier'] },
    { ...CPT, w: 360, h: 740, name: 'fiche-comptes-360', hash: '#/comptes', full: 0, dit: ['+ Nouveau compte', 'Voir ou modifier'] }, { ...CPT, w: 360, h: 740, name: 'fiche-compte-360', hash: '#/compte/a3', full: 0, steps: [{ click: '.fiche>summary', wait: 300 }], dit: ['Modifier le compte'] },
    { ...CPT, w: 360, h: 740, name: 'fiche-voyage', hash: '#/trip/v1', full: 0, steps: [{ click: '.fiche>summary', wait: 300 }], dit: ['Modifier le voyage', 'Prix du transport'] }, { ...CPT, w: 360, h: 740, name: 'fiche-chauffeur', hash: '#/driverView/d1', full: 0, steps: [{ click: '.fiche>summary', wait: 300 }], dit: ['Modifier le chauffeur', 'Fin de validité du permis'] },
    { ...CPT, w: 360, h: 740, name: 'fiche-vehicule', hash: '#/truck/t1', full: 0, steps: [{ click: '.fiche>summary', wait: 300 }], dit: ['Modifier le véhicule', 'Vidange tous les'] }, { ...CPT, w: 360, h: 740, name: 'fiche-client', hash: '#/client/k1', full: 0, steps: [{ click: '.fiche>summary', wait: 300 }], dit: ['Modifier le client', 'Langue du client'] },
    { ...CPT, w: 360, h: 740, name: 'fiche-station', hash: '#/station/s1', full: 0, steps: [{ click: '.fiche>summary', wait: 300 }], dit: ['Modifier la station'] }, { ...CPT, w: 360, h: 740, name: 'fiche-salaire', hash: '#/salary/d_d1', full: 0, steps: [{ click: '.fiche>summary', wait: 300 }], dit: ['Modifier le salaire'] },
    { ...CPT, w: 360, h: 740, name: 'fiche-infos', hash: '#/settings', dit: ['Modifier les infos'] }, { ...CPT, w: 1366, h: 768, name: 'fiche-voyage-ordi', hash: '#/trip/v1', full: 0, steps: [{ click: '.fiche>summary', wait: 300 }], dit: ['Modifier le voyage'] },
    { ...CPT, w: 1366, h: 768, name: 'fiche-vehicule-ordi', hash: '#/truck/t1', full: 0, steps: [{ click: '.fiche>summary', wait: 300 }], dit: ['Modifier le véhicule'] }, { ...CPT, w: 1000, h: 700, name: 'fiche-voyages-1000', hash: '#/trips', full: 0, dit: ['+ Nouveau voyage'] },
    { ...CPT, name: 'fiche-compte-corriger', hash: '#/compte/a3', full: 0, steps: [{ click: '.fiche>summary', wait: 200 }, { click: '.fiche [data-act=cptEdit]', wait: 500 }], dit: ["Le montant n'est pas juste", 'Fermer ce compte'] },
    /* le Retour, puis revenir : la fiche est comme on l'a laissée ; elle reste ouverte quand la page se redessine */
    { ...CPT, name: 'fiche-redessinee', hash: '#/compte/a3', full: 0, steps: [{ click: '.fiche>summary', wait: 300 }, { eval: 'GTP.refresh()', wait: 400 }], dit: ['Modifier le compte'] },
    { ...CPT, name: 'cpt-compter', hash: '#/compte/a2', full: 0, writes: 1, steps: [{ click: '.fiche>summary', wait: 200 }, { click: '.fiche [data-act=cptEdit]', wait: 400 }, { click: '.sheet [data-corr]', wait: 600 }, { type: ['input[name=amount]', '225000'] }, { fill: ['input[name=note]', 'Frais Wave oubliés'] }, { click: '.sheet button[type=submit]', wait: 700 }], dit: ['125 000', '− 5 000'] },
    { ...CPT, name: 'cpt-compter-fiche', hash: '#/compte/a2', full: 0, steps: [{ click: '.fiche>summary', wait: 200 }, { click: '.fiche [data-act=cptEdit]', wait: 400 }, { click: '.sheet [data-corr]', wait: 600 }, { type: ['input[name=amount]', '225000'] }] },
    { ...CPT, name: 'cpt-fermer-pas-vide', hash: '#/compte/a2', full: 0, steps: [{ click: '.fiche>summary', wait: 200 }, { click: '.fiche [data-act=cptEdit]', wait: 400 }, { click: '.sheet [data-x]', wait: 600 }], dit: ["n'est pas vide"] },
    { ...CPT, name: 'cpt-fermer', hash: '#/compte/a4', full: 0, writes: 1, steps: [{ click: '.fiche>summary', wait: 200 }, { click: '.fiche [data-act=cptEdit]', wait: 400 }, { click: '.sheet [data-x]', wait: 600 }, { click: '.sheet [data-ok]', wait: 600 }], dit: ['fermé'] },
    { ...CPT, name: 'cpt-habituel', hash: '#/compte/a4', full: 0, writes: 1, steps: [{ click: '.fiche>summary', wait: 200 }, { click: '.fiche [data-act=cptEdit]', wait: 400 }, { click: '.sheet input[name=hab]' }, { click: '.sheet button[type=submit]', wait: 600 }], dit: ['compte habituel'] },
    { ...CPT, name: 'cpt-annuler-mouvement', hash: '#/compte/a2', full: 0, writes: 1, steps: [{ click: '[data-arg=cash_m3]', wait: 400 }, { click: '.sheet [data-b=no]', wait: 600 }, { click: 'input[name=motif][value="Saisie de test"]' }, { click: '.sheet button[type=submit]', wait: 700 }], dit: ['150 000'] },
    { ...CPT, name: 'cpt-paiement-banque', hash: '#/trip/v4', full: 0, writes: 1, steps: [{ click: '[data-act=payAdd]', wait: 500 }, { type: ['.sheet input[name=amount]', '120000'] }, { select: ['.sheet select[name=method]', 'Virement bancaire'] }, { select: ['.sheet select[name=account]', 'a4'] }, { click: '.sheet button[type=submit]', wait: 700 }] },
    { ...CPT, name: 'cpt-depense', hash: '#/trip/v1', full: 0, writes: 1, steps: [{ click: '[data-act=addExpense]' }, { click: '.cats [data-i="1"]', wait: 500 }, { type: ['input[name=amount]', '45000'] }, { click: '.sheet input[name=fromAdv]' }, { select: ['.sheet select[name=account]', 'a2'] }, { click: '.sheet button[type=submit]', wait: 700 }] },
    { ...CPT, name: 'cpt-depense-fiche', hash: '#/trip/v1', full: 0, steps: [{ click: '[data-act=addExpense]' }, { click: '.cats [data-i="1"]', wait: 500 }] },
    { ...CPT, name: 'cpt-voyage-frais', hash: '#/trips/0', full: 0, writes: 1, steps: [{ click: '#top [data-act=tripNew]' }, { fill: ['input[name=from]', 'Dakar'] }, { fill: ['input[name=to]', 'Touba'] }, { select: ['select[name=client]', 'k1'] }, { select: ['select[name=truck]', 't1'] }, { fill: ['input[name=load_what]', 'Riz'] },
      { fill: ['input[name=load_qty]', '25'] }, { type: ['input[name=price]', '350000'] }, { type: ['input[name=advance]', '40000'] }, { select: ['select[name=advAcc]', 'a2'] }, { click: '.sheet button[type=submit]', wait: 700 }] },
    { ...CPT, name: 'cpt-salaire', hash: '#/salary/m_u2', full: 0, writes: 1, steps: [{ click: '[data-act=pay]', wait: 500 }, { click: '.sheet button[type=submit]', wait: 700 }] },
    { ...CPT, name: 'cpt-pas-encore-publie', init: CPT.init + 'window.FAUX_REFUS=["accounts","cashMoves"];', hash: '#/trip/v1', txt: 1, steps: [{ click: '[data-act=addExpense]' }, { click: '.cats [data-i="1"]', wait: 500 }], pasdit: ['Payé avec quel compte', "Comptes de l'entreprise"] },
    { ...CPT, name: 'cpt-observateur', init: CPT.init + OBS, hash: '#/comptes', txt: 1 }, { ...CPT, name: 'cpt-gestionnaire', init: CPT.init + GEST, hash: '#/comptes', txt: 1, dit: ['Seuls le PDG'] }, { ...CPT, name: 'cpt-comptable', init: CPT.init + COMPTA, hash: '#/comptes', dit: ['2 158 000'] },
    /* Tout s'ouvre dans le logiciel (v43) : listes de choix et calendrier, avec le doigt puis à la souris */
    { ...CPT, name: 'choix-banque-doigt', doigt: 1, hash: '#/comptes', full: 0, writes: 1, steps: [{ tap: '#top [data-act=cptNew]', wait: 500 }, { tap: 'select[name=kind]', wait: 500 }, { tap: '.sheet-bg:last-of-type .opt[data-i="2"]', wait: 600 }, { tap: 'select[name=bank]', wait: 500 }], dit: ['Banque Atlantique', 'Coris Bank', 'Une autre banque'] },
    { ...CPT, name: 'choix-banque-choisie', doigt: 1, hash: '#/comptes', full: 0, writes: 1, steps: [{ tap: '#top [data-act=cptNew]', wait: 500 }, { tap: 'select[name=kind]', wait: 500 }, { tap: '.sheet-bg:last-of-type .opt[data-i="2"]', wait: 600 }, { tap: 'select[name=bank]', wait: 500 }, { fill: ['.sheet-bg:last-of-type [data-q]', 'atlan'] },
      { tap: '.sheet-bg:last-of-type .opt', wait: 600 }, { tap: '.sheet button[type=submit]', wait: 700 }], dit: ['Banque Atlantique', '2 158 000'] },
    { ...CPT, name: 'choix-retour', doigt: 1, hash: '#/comptes', full: 0, steps: [{ tap: '#top [data-act=cptNew]', wait: 500 }, { tap: 'select[name=kind]', wait: 500 }, { eval: 'history.back()', wait: 500 }], dit: ['Nouveau compte', 'Nom du compte'], pasdit: ['Aucun résultat'] },
    { ...CPT, name: 'calendrier-doigt', doigt: 1, hash: '#/comptes', full: 0, steps: [{ tap: '[data-act=cptDep]', wait: 500 }, { tap: 'input[name=date]', wait: 500 }], dit: ["Année d'avant"] },
    { ...CPT, name: 'calendrier-choisi', doigt: 1, hash: '#/truck/t1', full: 0, writes: 1, steps: [{ tap: '#top [data-act=edit]', wait: 500 }, { tap: 'input[name=ins]', wait: 500 }, { tap: '.sheet-bg:last-of-type [data-n="12"]' }, { tap: '.sheet-bg:last-of-type .cal-g button:nth-of-type(15)', wait: 600 }, { tap: '.sheet button[type=submit]', wait: 700 }] },
    { ...CPT, name: 'calendrier-souris', w: 1366, h: 768, loc: 'en-US', hash: '#/comptes', full: 0, steps: [{ click: '[data-act=cptDep]', wait: 500 }, { click: 'input[name=date]', wait: 500 }], dit: ['December 2026'] },
    { ...CPT, name: 'date-anglais', doigt: 1, loc: 'en-US', hash: '#/comptes', full: 0, steps: [{ tap: '[data-act=cptOut]', wait: 500 }] },
    /* Partie 3 : reçus, dépenses, comptes station, bons */
    { ...TEL, name: 'recus-a-verifier', hash: '#/activity', txt: 1, steps: [{ click: '.a-verif', wait: 400 }] }, { ...TEL, name: 'depenses-retour', hash: '#/activity', txt: 1, steps: [{ click: '.a-verif', wait: 400 }, { click: '[data-act=back]', wait: 500 }] }, { name: 'depenses-menu-ordi', w: 1536, h: 1150, init: U1, hash: '#/activity', full: 0 }, { ...TEL, name: 'recus-toutes', hash: '#/activity/1' }, { name: 'recus-ordi', w: 1366, h: 768, init: U1, full: 1, hash: '#/activity' },
    { ...TEL, name: 'recus-par-type', hash: '#/activity/1', txt: 1, steps: [{ click: '[data-act=actGroup][data-arg="3"]', wait: 400 }] }, { ...TEL, name: 'recus-par-chauffeur', hash: '#/activity/1', steps: [{ click: '[data-act=actGroup][data-arg="1"]', wait: 400 }] },
    { ...TEL, name: 'recus-mois', hash: '#/activity/1', txt: 1, steps: [{ click: '[data-act=actPeriod][data-arg="2"]', wait: 400 }] }, { ...TEL, name: 'recus-detail-voyages', hash: '#/activity/1', txt: 1, steps: [{ click: '[data-act=stat][data-arg="m"]', wait: 400 }] },
    { ...TEL, name: 'recus-recherche', hash: '#/activity/1', txt: 1, steps: [{ fill: ['[data-area=act]', 'péage'] }] },
    { ...TEL, name: 'recus-ligne-mission', hash: '#/activity/1', txt: 1, steps: [{ click: '[data-act=actGroup][data-arg="0"]', wait: 400 }, { click: '[data-act=grp]', wait: 400 }] }, { name: 'recus-ligne-ordi', w: 1366, h: 900, init: U1, hash: '#/activity/1', steps: [{ click: '[data-act=grp]', wait: 400 }] },
    { ...TEL, name: 'recus-categorie', hash: '#/activity/1', txt: 1, steps: [{ click: '[data-act=actFam][data-arg=ent]', wait: 400 }] },
    { ...TEL, name: 'recus-frais-chauffeur', init: U1 + 'window.FAUX_FRAIS=1;', hash: '#/activity/1', full: 0, txt: 1, steps: [{ click: '[data-act=actFam][data-arg=chauf]', wait: 400 }, { click: '.sheet details.dt-dr summary', wait: 300 }, { click: '.sheet details.dt-dr[open] details.dt-ca summary', wait: 300 }] },
    { ...TEL, name: 'recus-frais-chauffeur-mois', init: U1 + 'window.FAUX_FRAIS=1;', hash: '#/activity/1', full: 0, txt: 1, steps: [{ click: '[data-act=actFam][data-arg=chauf]', wait: 400 }, { click: '.sheet [data-fp="0"]', wait: 300 }, { click: '.sheet [data-fp="2"]', wait: 300 }] },
    { name: 'recus-frais-chauffeur-ordi', w: 1366, h: 768, init: U1 + 'window.FAUX_FRAIS=1;', hash: '#/activity/1', full: 0, steps: [{ click: '[data-act=actFam][data-arg=chauf]', wait: 400 }, { click: '.sheet details.dt-dr summary', wait: 300 }] },
    { name: 'recus-entretien-grand-ecran', w: 1536, h: 695, init: U1, hash: '#/activity/1', full: 0, steps: [{ click: '[data-act=actFam][data-arg=ent]', wait: 400 }, { click: '.sheet details.dt-ca summary', wait: 300 }] },
    { ...TEL, name: 'recus-prime-chauffeur', hash: '#/activity/1', full: 0, txt: 1, steps: [{ click: '[data-act=actFam][data-arg=chauf]', wait: 400 }, { click: '.sheet .cats [data-i="1"]', wait: 600 }] },
    { ...TEL, name: 'clients-detail-facture-client', hash: '#/clients/0', full: 0, txt: 1, steps: [{ click: '[data-act=stat][data-arg=f]', wait: 400 }, { click: '.sheet details.dt-g summary', wait: 300 }] },
    { name: 'clients-detail-reste-ordi', w: 1536, h: 695, init: U1, hash: '#/clients/0', full: 0, steps: [{ click: '[data-act=stat][data-arg=r]', wait: 400 }, { click: '.sheet details.dt-g summary', wait: 300 }] },
    { ...TEL, name: 'clients-detail-paye-mois', hash: '#/clients/0', full: 0, txt: 1, steps: [{ click: '[data-act=stat][data-arg=p]', wait: 400 }, { click: '.sheet [data-fp="2"]', wait: 300 }] },
    { ...TEL, name: 'recus-detail-total-famille', hash: '#/activity/1', full: 0, txt: 1, steps: [{ click: '[data-act=stat][data-arg=t]', wait: 400 }, { click: '.sheet details.dt-g summary', wait: 300 }] },
    { ...TEL, name: 'accueil-detail-ca-client', hash: '#/home', full: 0, txt: 1, steps: [{ click: '[data-act=hPer][data-arg="3"]', wait: 400 }, { click: '[data-act=stat][data-arg=ca]', wait: 400 }, { click: '.sheet details.dt-g summary', wait: 300 }] },
    { ...TEL, name: 'recus-categorie-vide', hash: '#/activity/1', txt: 1, steps: [{ click: '[data-act=actFam].vide', wait: 500 }] },
    { ...TEL, name: 'recus-tout-valider', hash: '#/activity/0', writes: 1, steps: [{ click: '[data-act=actGroup][data-arg="0"]', wait: 400 }, { click: '[data-act=grp]', wait: 400 }, { click: '.sheet [data-vg]', wait: 500 }, { click: '.sheet [data-ok]', wait: 500 }] },
    { ...TEL, name: 'depense-recu', hash: '#/expense/e1', wait: 900 }, { ...TEL, name: 'depense-station', hash: '#/expense/e6', wait: 900, txt: 1 }, { ...TEL, name: 'depense-annulee', hash: '#/expense/e8' },
    { ...TEL, name: 'depense-observateur', init: U1 + OBS, hash: '#/expense/e6', txt: 1 }, { ...TEL, name: 'depense-gestionnaire', init: U1 + GEST, hash: '#/expense/e1', txt: 1 },
    { ...TEL, name: 'depense-valider', hash: '#/expense/e1', writes: 1, steps: [{ click: '[data-act=verify]', wait: 400 }] },
    { ...TEL, name: 'depense-annuler', hash: '#/expense/e2', writes: 1, steps: [{ click: '[data-act=cancel]' }, { click: 'input[name=motif][value="Erreur de montant"]' }, { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'depense-modifier', hash: '#/expense/e2', writes: 1, steps: [{ click: '[data-act=edit]' }, { type: ['input[name=amount]', '3500'] }, { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'frais-categories', hash: '#/trip/v1', full: 0, steps: [{ click: '[data-act=addExpense]' }] },
    { ...TEL, name: 'frais-fiche', hash: '#/trip/v1', full: 0, steps: [{ click: '[data-act=addExpense]' }, { click: '.cats [data-i="0"]', wait: 500 }] },
    { ...TEL, name: 'frais-enregistre', hash: '#/trip/v1', writes: 1, steps: [{ click: '[data-act=addExpense]' }, { click: '.cats [data-i="0"]', wait: 500 }, { type: ['input[name=amount]', '45000'] }, { fill: ['input[name=liters]', '59,6'] },
      { type: ['input[name=km]', '121900'] }, { fill: ['input[name=note]', 'Station Total Mbour'] }, { file: ['.sheet input[data-photo-in]:not([capture])', __dirname + '/recu.jpg'], wait: 900 }, { click: '.sheet button[type=submit]', wait: 600 }] },
    { ...TEL, name: 'stations', hash: '#/stations', txt: 1 }, { name: 'stations-ordi', w: 1366, h: 768, init: U1, full: 1, hash: '#/stations' },
    { ...TEL, name: 'station', hash: '#/station/s1', wait: 900, txt: 1 }, { ...TEL, name: 'station-vide', hash: '#/station/s3' }, { ...TEL, name: 'station-observateur', init: U1 + OBS, hash: '#/station/s1', txt: 1 },
    { ...TEL, name: 'station-recherche', hash: '#/station/s1', txt: 1, steps: [{ fill: ['[data-area=st_fills]', '330'] }] },
    { ...TEL, name: 'station-nouvelle', hash: '#/stations', writes: 1, steps: [{ click: '#top [data-act=stationNew]' }, { fill: ['input[name=name]', 'Oilibya Thiès'] }, { fill: ['input[name=city]', 'Thiès'] }, { fill: ['input[name=phone]', '775550011'] }, { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'station-retirer', hash: '#/station/s3', writes: 1, steps: [{ click: '.fiche>summary', wait: 200 }, { click: '.fiche [data-act=edit]' }, { click: '.sheet [data-retire]', wait: 500 }, { click: '.sheet [data-ok]', wait: 500 }] },
    { ...TEL, name: 'depot-fiche', hash: '#/station/s1', full: 0, steps: [{ click: '[data-act=deposit]' }] },
    { ...TEL, name: 'depot-enregistre', hash: '#/station/s1', writes: 1, steps: [{ click: '[data-act=deposit]' }, { type: ['input[name=amount]', '1000000'] }, { select: ['select[name=method]', 'Virement'] }, { fill: ['input[name=note]', 'reçu n° 2001'] },
      { file: ['.sheet input[data-photo-in]:not([capture])', __dirname + '/recu.jpg'], wait: 900 }, { click: '.sheet button[type=submit]', wait: 600 }] },
    { ...TEL, name: 'depot', hash: '#/deposit/dp1', wait: 900, txt: 1 }, { ...TEL, name: 'depot-annule', hash: '#/deposit/dp3' },
    { ...TEL, name: 'depot-annuler', hash: '#/deposit/dp2', writes: 1, steps: [{ click: '[data-act=cancel]' }, { click: 'input[name=motif][value="Saisie de test"]' }, { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'bons', hash: '#/bons', txt: 1 }, { name: 'bons-ordi', w: 1366, h: 768, init: U1, full: 1, hash: '#/bons' }, { ...TEL, name: 'bons-observateur', init: U1 + OBS, hash: '#/bons' },
    { ...TEL, name: 'bons-filtre', hash: '#/bons', txt: 1, steps: [{ click: '[data-act=bonFilter][data-arg="2"]' }] }, { ...TEL, name: 'bons-recherche', hash: '#/bons', txt: 1, steps: [{ fill: ['[data-area=bons]', '482103'] }] },
    { ...TEL, name: 'bon-fenetre', hash: '#/bons', full: 0, steps: [{ click: '[data-act=bonApprove][data-arg=b1]' }, { type: ['input[name=amount]', '120000'] }] },
    { ...TEL, name: 'bon-approuve', hash: '#/bons', writes: 1, full: 0, steps: [{ click: '[data-act=bonApprove][data-arg=b1]' }, { type: ['input[name=amount]', '120000'] }, { click: '.sheet button[type=submit]', wait: 700 }] },
    { ...TEL, name: 'bon-urgence-frais', hash: '#/bons', writes: 1, full: 0, steps: [{ click: '[data-act=bonApprove][data-arg=b2]' }, { type: ['input[name=amount]', '60000'] }, { click: '.sheet button[type=submit]', wait: 700 }] },
    { ...TEL, name: 'bon-refuse', hash: '#/bons', writes: 1, full: 0, steps: [{ click: '[data-act=bonApprove][data-arg=b1]' }, { click: '.sheet [data-refuse]', wait: 500 }, { fill: ['input[name=why]', 'Plein déjà fait ce matin'] }, { click: '.sheet button[type=submit]', wait: 700 }] },
    { ...TEL, name: 'bon-en-cours', hash: '#/bons', full: 0, steps: [{ click: '[data-act=bonShow][data-arg=b4]' }] },
    { ...TEL, name: 'accueil-hier', hash: '#/home', txt: 1, steps: [{ click: '[data-act=hPer][data-arg="1"]', wait: 400 }] }, { ...TEL, name: 'accueil-detail-depenses', hash: '#/home', txt: 1, steps: [{ click: '[data-act=stat][data-arg="dep"]', wait: 400 }] },
    { ...TEL, name: 'accueil-autres-dates', hash: '#/home', txt: 1, steps: [{ click: '[data-act=hPer][data-arg="4"]', wait: 400 }, { fill: ['.sheet input[name=from]', '2026-11-01'] }, { fill: ['.sheet input[name=to]', '2026-11-30'] }, { click: '.sheet [type=submit]', wait: 700 }] },
    { ...TEL, name: 'accueil-bons', hash: '', full: 0, steps: [{ click: '[data-act=todo]', wait: 400 }, { click: '.sheet [data-td="0"]', wait: 600 }] },
    /* Messages préparés pour WhatsApp (wa : le message est lu au lieu d'être ouvert) */
    { ...TEL, name: 'msg-plein', hash: '#/expense/e6', wa: 1, writes: 1, full: 0, steps: [{ click: '[data-act=sendFill]' }, { click: '.sheet [data-i="0"]', wait: 900 }] },
    { ...TEL, name: 'msg-depot', hash: '#/deposit/dp2', wa: 1, writes: 1, full: 0, steps: [{ click: '[data-act=send]', wait: 600 }] },
    { ...TEL, name: 'msg-bon', hash: '#/bons', wa: 1, full: 0, steps: [{ click: '[data-act=bonShow][data-arg=b4]' }, { click: '.sheet [data-ok]', wait: 600 }] },
    /* Partie 4 : clients, créances, paiements, factures ; pdf : le PDF fabriqué est gardé dans le dossier des captures */
    { ...TEL, name: 'clients-liste', hash: '#/clients/0', txt: 1 }, { ...TEL, name: 'clients-liste-detail', hash: '#/clients/0', txt: 1, steps: [{ click: '[data-act=stat][data-arg="r"]', wait: 400 }] }, { ...TEL, name: 'voyages-detail-prix', hash: '#/trips/0', txt: 1, steps: [{ click: '[data-act=stat][data-arg="ca"]', wait: 400 }] }, { ...TEL, name: 'clients-creances', hash: '#/clients/1', txt: 1 }, { ...TEL, name: 'clients-factures', hash: '#/clients/2', txt: 1 },
    { name: 'clients-ordi', w: 1366, h: 768, init: U1, full: 1, hash: '#/clients/1' }, { ...TEL, name: 'clients-observateur', init: U1 + OBS, hash: '#/clients/1' },
    { ...TEL, name: 'factures-tout', hash: '#/clients/2', txt: 1, steps: [{ click: '[data-act=invPeriod][data-arg="4"]' }] },
    { ...TEL, name: 'factures-recherche', hash: '#/clients/2', txt: 1, steps: [{ click: '[data-act=invPeriod][data-arg="4"]' }, { fill: ['[data-area=inv]', 'senico'] }] },
    { ...TEL, name: 'client-detail-reste', hash: '#/client/k1', full: 0, txt: 1, steps: [{ click: '[data-act=stat][data-arg=r]', wait: 400 }] },
    { name: 'client-detail-ordi', w: 1366, h: 768, init: U1, full: 0, hash: '#/client/k1', steps: [{ click: '[data-act=stat][data-arg=p]', wait: 400 }] },
    { ...TEL, name: 'chauffeur-detail-depenses', hash: '#/driverView/d1', full: 0, txt: 1, steps: [{ click: '[data-act=stat][data-arg=dep]', wait: 400 }] },
    { ...TEL, name: 'voyage-detail-benefice', hash: '#/trip/v1', full: 0, txt: 1, steps: [{ click: '[data-act=stat][data-arg=ben]', wait: 400 }] },
    { ...TEL, name: 'stations-detail', hash: '#/stations', full: 0, txt: 1, steps: [{ click: '[data-act=stat]', wait: 400 }] },
    { ...TEL, name: 'salaire-voir', hash: '#/salary/d_d1', full: 0, pdf: 'recu-voir', steps: [{ click: '[data-act=doc][data-arg=voir]', wait: 1800 }] },
    { ...TEL, name: 'client-detail-ligne', hash: '#/client/k1', full: 0, txt: 1, steps: [{ click: '[data-act=stat][data-arg=r]', wait: 400 }, { click: '.sheet [data-dgo]', wait: 700 }] },
    { ...TEL, name: 'mois-detail-depenses', hash: '#/month/' + MS0, full: 0, txt: 1, steps: [{ click: '[data-act=stat][data-arg=dep]', wait: 400 }] },
    { name: 'mois-detail-recettes-ordi', w: 1366, h: 768, init: U1, full: 0, hash: '#/month/' + MS0, steps: [{ click: '[data-act=stat][data-arg=rec]', wait: 400 }] },
    /* v41 : les cases de chiffres de chaque page, dans le même ordre partout */
    { ...TEL, name: 'factures-detail-reste', hash: '#/invoices', full: 0, txt: 1, steps: [{ click: '[data-act=stat][data-arg=r]', wait: 400 }] },
    { ...TEL, name: 'creances-detail-total', hash: '#/clients/1', full: 0, txt: 1, steps: [{ click: '[data-act=stat]', wait: 400 }] },
    { ...TEL, name: 'suivi-detail-libres', hash: '#/live', full: 0, txt: 1, steps: [{ click: '.tete .stats > :nth-child(2)', wait: 400 }] },
    { ...TEL, name: 'bons-detail-en-cours', hash: '#/bons', full: 0, txt: 1, steps: [{ click: '[data-act=stat][data-arg="1"]', wait: 400 }] },
    { ...TEL, name: 'bons-detail-utilises', hash: '#/bons', full: 0, txt: 1, steps: [{ click: '[data-act=stat][data-arg="2"]', wait: 400 }] },
    { ...TEL, name: 'conso-detail-montant', hash: '#/conso', full: 0, txt: 1, steps: [{ click: '[data-act=stat][data-arg=am]', wait: 400 }] },
    { ...TEL, name: 'conso-detail-litres', hash: '#/conso', full: 0, txt: 1, steps: [{ click: '[data-act=stat][data-arg=li]', wait: 400 }] },
    { ...TEL, name: 'conso-detail-prix', hash: '#/conso', full: 0, txt: 1, steps: [{ click: '[data-act=stat][data-arg=px]', wait: 400 }] },
    { ...TEL, name: 'stations-detail-depose', hash: '#/stations', full: 0, txt: 1, steps: [{ click: '[data-act=stat][data-arg=d]', wait: 400 }] },
    { ...TEL, name: 'station-detail-solde', hash: '#/station/s1', full: 0, txt: 1, steps: [{ click: '[data-act=stat][data-arg=sol]', wait: 400 }] },
    { ...TEL, name: 'vehicule-detail-depenses', hash: '#/truck/t1', full: 0, txt: 1, steps: [{ click: '[data-act=stat][data-arg=dep]', wait: 400 }] },
    { ...TEL, name: 'vehicule-detail-recettes', hash: '#/truck/t1', full: 0, txt: 1, steps: [{ click: '[data-act=stat][data-arg=rec]', wait: 400 }] },
    { ...TEL, name: 'compta-detail-mois', hash: '#/compta/0', full: 0, txt: 1, steps: [{ click: '[data-act=stat][data-arg=ben]', wait: 400 }] },
    { ...TEL, name: 'compta-detail-chauffeurs', hash: '#/compta/2', full: 0, txt: 1, steps: [{ click: '[data-act=stat][data-arg=rec]', wait: 400 }] },
    { ...TEL, name: 'compta-detail-vehicules', hash: '#/compta/3', full: 0, txt: 1, steps: [{ click: '[data-act=stat][data-arg=dep]', wait: 400 }] },
    { ...TEL, name: 'salaires-detail-reste', hash: '#/compta/5', full: 0, txt: 1, steps: [{ click: '[data-act=stat][data-arg=r]', wait: 400 }] },
    { ...TEL, name: 'surveiller-urgents', hash: '#/alerts', full: 0, txt: 1, steps: [{ click: '[data-act=alFilter][data-arg="1"]', wait: 400 }] },
    { name: 'factures-ordi', w: 1536, h: 695, init: U1, full: 1, hash: '#/invoices' }, { name: 'bons-ordi', w: 1536, h: 695, init: U1, full: 1, hash: '#/bons' }, { name: 'vehicule-ordi', w: 1536, h: 695, init: U1, full: 1, hash: '#/truck/t1' },
    { ...TEL, name: 'station-detail-servi', hash: '#/station/s3', full: 0, txt: 1, steps: [{ click: '[data-act=stat][data-arg=srv]', wait: 400 }] },
    { ...TEL, name: 'factures-rubrique', hash: '#/invoices', txt: 1 }, { ...TEL, name: 'consommation', hash: '#/conso', txt: 1 },
    /* Le menu, une seule rubrique dépliée à la fois (v39) */
    { name: 'menu-une-seule', w: 1536, h: 695, init: U1, hash: '#/home', menu: 'clients', steps: [{ click: '[data-grp=trips]', wait: 400 }, { click: '[data-grp=clients]', wait: 500 }] },
    { name: 'menu-referme', w: 1536, h: 695, init: U1, hash: '#/home', menu: '', steps: [{ click: '[data-grp=clients]', wait: 400 }, { click: '[data-grp=clients]', wait: 500 }] },
    { name: 'menu-suit-la-page', w: 1536, h: 695, init: U1, hash: '#/trips/0', menu: 'money', steps: [{ click: '[data-grp=clients]', wait: 400 }, { click: '[data-grp=money]', wait: 500 }, { click: '#menu [data-go="activity"]', wait: 500 }] },
    { name: 'menu-retour', w: 1536, h: 695, init: U1, hash: '#/trips/0', menu: 'trips', steps: [{ click: '[data-grp=clients]', wait: 400 }, { click: '#menu [data-go="clients/1"]', wait: 500 }, { click: '[data-act=back]', wait: 500 }] },
    { name: 'menu-remonte', w: 1536, h: 695, init: U1, hash: '#/trips/0', menu: 'money', steps: [{ click: '[data-grp=money]', wait: 700 }] },
    { name: 'menu-page-du-bas', w: 1536, h: 695, init: U1, hash: '#/guide', menu: 'params' },
    { name: 'menu-tout-en-bas', w: 1536, h: 695, init: U1, hash: '#/home', menu: 'params', steps: [{ click: '[data-grp=params]', wait: 1100 }] },
    { ...TEL, name: 'menu-tel-une-seule', hash: '#/bons', full: 0, menu: 'money', steps: [{ click: '[data-act=menu]', wait: 400 }, { click: '[data-grp=trips]', wait: 500 }, { click: '[data-grp=money]', wait: 900 }] },
    { name: 'menu-ordi', w: 1366, h: 1100, init: U1, full: 1, hash: '#/invoices' }, { ...TEL, name: 'menu-tel', hash: '#/bons', full: 0, steps: [{ click: '[data-act=menu]', wait: 400 }] },
    { ...TEL, name: 'client', hash: '#/client/k1', txt: 1 }, { ...TEL, name: 'client-etranger', hash: '#/client/k3', txt: 1 }, { ...TEL, name: 'client-observateur', init: U1 + OBS, hash: '#/client/k1', txt: 1 },
    { ...TEL, name: 'client-fiche', hash: '#/clients/0', full: 0, steps: [{ click: '#top [data-act=clientNew]' }, { fill: ['input[name=name]', 'Abidjan Négoce'] }, { type: ['input[name=phone]', '+2250708091011'] }] },
    { ...TEL, name: 'client-nouveau', hash: '#/clients/0', writes: 1, steps: [{ click: '#top [data-act=clientNew]' }, { fill: ['input[name=name]', 'Abidjan Négoce'] }, { type: ['input[name=phone]', '+2250708091011'] },
      { fill: ['input[name=address]', 'Plateau, Abidjan'] }, { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'client-pays', hash: '#/clients/0', full: 0, steps: [{ click: '#top [data-act=clientNew]' }, { click: '.sheet [data-pays]', wait: 400 }, { fill: ['.sheet [data-q]', 'maro'] }] },
    { ...TEL, name: 'client-modifier', hash: '#/client/k2', writes: 1, steps: [{ click: '.fiche>summary', wait: 200 }, { click: '.fiche [data-act=edit]' }, { fill: ['input[name=phone]', '775001122'] }, { click: '.sheet [data-langue]', wait: 400 }, { click: '.sheet [data-i="1"]', wait: 500 },
      { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'client-supprimer', hash: '#/client/k2', writes: 1, steps: [{ click: '.fiche>summary', wait: 200 }, { click: '.fiche [data-act=edit]' }, { click: '.sheet [data-extra]', wait: 500 }, { click: '.sheet [data-ok]', wait: 500 }] },
    { ...TEL, name: 'relancer-tous', hash: '#/clients/1', txt: 1, steps: [{ click: '[data-act=remindAll]', wait: 500 }] },
    { ...TEL, name: 'relancer-tous-suivant', hash: '#/clients/1', wa: 1, txt: 1, steps: [{ click: '[data-act=remindAll]', wait: 500 }, { click: '.sheet .btn[data-rel]', wait: 900 }] },
    { ...TEL, name: 'rattacher', hash: '#/clients/1', writes: 1, steps: [{ click: '[data-act=attach]' }, { click: '.sheet [data-i="1"]', wait: 500 }] },
    { ...TEL, name: 'paiement-fiche', hash: '#/trip/v1', full: 0, steps: [{ click: '[data-act=payAdd]' }] },
    { ...TEL, name: 'paiement', hash: '#/trip/v1', writes: 1, steps: [{ click: '[data-act=payAdd]' }, { type: ['input[name=amount]', '200000'] }, { select: ['select[name=method]', 'Wave'] }, { fill: ['input[name=note]', 'TRX 4471'] }, { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'paiement-plusieurs', hash: '#/trip/v1', writes: 1, txt: 1, steps: [{ click: '[data-act=payAdd]' }, { type: ['input[name=amount]', '100000'] }, { select: ['select[name=method]', 'Wave'] }, { click: '.sheet [data-plus]' }, { type: ['input[name=amount2]', '50000'] }, { click: '.sheet button[type=submit]', wait: 600 }] },
    { name: 'facture-voir-ordi', w: 1366, h: 768, init: U1, hash: '#/invoice/v2', steps: [{ click: '[data-act=doc][data-arg=voir]', wait: 1800 }] },
    { ...TEL, name: 'paiement-trop', hash: '#/trip/v1', full: 0, txt: 1, writes: 1, steps: [{ click: '[data-act=payAdd]' }, { type: ['input[name=amount]', '900000'] }, { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'paiement-client', hash: '#/client/k1', writes: 1, steps: [{ click: '[data-act=pay]' }, { type: ['input[name=amount]', '100000'] }, { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'paiement-modifier', hash: '#/trip/v2', writes: 1, steps: [{ click: '[data-act=payEdit]' }, { type: ['input[name=amount]', '120000'] }, { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'paiement-annuler', hash: '#/trip/v2', writes: 1, steps: [{ click: '[data-act=payEdit]' }, { click: '.sheet [data-extra]', wait: 500 }, { click: 'input[name=motif][value="Erreur de montant"]' }, { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'voyage-paiement', hash: '#/trip/v1' }, { ...TEL, name: 'voyage-paiement-observateur', init: U1 + OBS, hash: '#/trip/v1', txt: 1 },
    { ...TEL, name: 'facture', hash: '#/invoice/v2', txt: 1 }, { ...TEL, name: 'facture-fermee', hash: '#/invoice/v6', txt: 1 },
    { ...TEL, name: 'facture-apercu', hash: '#/trip/v1', full: 0, pdf: 'brouillon', steps: [{ click: '[data-act=invPreview]', wait: 1500 }] },
    { ...TEL, name: 'facture-valider', hash: '#/trip/v1', full: 0, writes: 1, pdf: 'facture', steps: [{ click: '[data-act=invValidate]' }, { click: '.sheet [data-ok]', wait: 1800 }] },
    { ...TEL, name: 'facture-anglais', hash: '#/trip/v8', full: 0, pdf: 'facture-en', steps: [{ click: '[data-act=invPreview]', wait: 1800 }] },
    { ...TEL, name: 'facture-arabe', init: U1 + 'window.FAUX_LANGUE="ar";', hash: '#/trip/v8', full: 0, pdf: 'facture-ar', steps: [{ click: '[data-act=invPreview]', wait: 2200 }] },
    { ...TEL, name: 'msg-relance-arabe', init: U1 + 'window.FAUX_LANGUE="ar";', hash: '#/client/k3', wa: 1, full: 0, steps: [{ click: '[data-act=remind]', wait: 900 }] },
    { ...TEL, name: 'facture-soldee', hash: '#/invoice/v6', full: 0, pdf: 'facture-payee', steps: [{ click: '[data-act=pdf]', wait: 1500 }] },
    { ...TEL, name: 'avoir', hash: '#/invoice/v2', writes: 1, steps: [{ click: '[data-act=avoir]' }, { click: 'input[name=motif][value="Erreur de montant"]' }, { click: '.sheet button[type=submit]', wait: 900 }] },
    { ...TEL, name: 'msg-relance', hash: '#/client/k1', wa: 1, full: 0, steps: [{ click: '[data-act=remind]', wait: 500 }] },
    { ...TEL, name: 'msg-demande', hash: '#/invoice/v2', wa: 1, full: 0, steps: [{ click: '[data-act=ask]', wait: 500 }] },
    { ...TEL, name: 'msg-relance-anglais', hash: '#/client/k3', wa: 1, full: 0, steps: [{ click: '[data-act=remind]', wait: 900 }] },
    { ...TEL, name: 'pdf-releve', hash: '#/station/s1', full: 0, pdf: 'releve', steps: [{ click: '[data-act=statement]' }, { click: '.sheet [data-i="2"]', wait: 1800 }] },
    { ...TEL, name: 'pdf-depot', hash: '#/deposit/dp1', full: 0, pdf: 'depot', steps: [{ click: '[data-act=pdf]', wait: 1800 }] },
    { ...TEL, name: 'pdf-plein', hash: '#/expense/e6', full: 0, pdf: 'plein', steps: [{ click: '[data-act=sendFill]' }, { click: '.sheet [data-i="1"]', wait: 1800 }] },
    /* Partie 5 : véhicules, chauffeurs et codes d'accès, équipe, historique, infos de l'entreprise, créer une entreprise, entrer avec un code */
    { ...TEL, name: 'vehicules', hash: '#/trucks', txt: 1 }, { name: 'vehicules-ordi', w: 1366, h: 768, init: U1, full: 1, hash: '#/trucks' }, { ...TEL, name: 'vehicules-observateur', init: U1 + OBS, hash: '#/trucks', txt: 1 },
    { ...TEL, name: 'vehicules-filtre', hash: '#/trucks', txt: 1, steps: [{ click: '[data-act=truckFilter][data-arg="2"]' }] },
    { ...TEL, name: 'vehicule', hash: '#/truck/t1', txt: 1 }, { ...TEL, name: 'vehicule-libre', hash: '#/truck/t3', txt: 1 }, { ...TEL, name: 'vehicule-observateur', init: U1 + OBS, hash: '#/truck/t1', txt: 1 },
    { name: 'vehicule-ordi', w: 1366, h: 768, init: U1, full: 1, hash: '#/truck/t1' },
    { ...TEL, name: 'vehicule-fiche', hash: '#/truck/t2', full: 0, steps: [{ click: '.fiche>summary', wait: 200 }, { click: '.fiche [data-act=edit]' }] },
    { ...TEL, name: 'vehicule-nouveau', hash: '#/trucks', writes: 1, steps: [{ click: '#top [data-act=truckNew]' }, { fill: ['input[name=plate]', 'dk-4455-gh'] }, { select: ['select[name=vtype]', 'minibus'] }, { fill: ['input[name=type]', 'Toyota Coaster'] },
      { type: ['input[name=km]', '45000'] }, { type: ['input[name=oil]', '8000'] }, { fill: ['input[name=ins]', '2027-06-30'] }, { select: ['select[name=driver]', 'd2'] }, { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'vehicule-doublon', hash: '#/trucks', full: 0, txt: 1, writes: 1, steps: [{ click: '#top [data-act=truckNew]' }, { fill: ['input[name=plate]', 'DK 1234 AB'] }, { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'vehicule-modifier', hash: '#/truck/t2', writes: 1, steps: [{ click: '.fiche>summary', wait: 200 }, { click: '.fiche [data-act=edit]' }, { type: ['input[name=tank]', '380'] }, { click: 'input[name=garage]' }, { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'vehicule-supprimer', hash: '#/truck/t3', writes: 1, steps: [{ click: '.fiche>summary', wait: 200 }, { click: '.fiche [data-act=edit]' }, { click: '.sheet [data-extra]', wait: 500 }, { click: '.sheet [data-ok]', wait: 500 }] },
    { ...TEL, name: 'vehicule-vidange', hash: '#/truck/t2', full: 0, txt: 1, steps: [{ click: '[data-act=oil]', wait: 500 }] },
    { ...TEL, name: 'chauffeurs', hash: '#/drivers', txt: 1, steps: [{ eval: 'window.GTP.checkResets(true)', wait: 500 }] }, { ...TEL, name: 'chauffeurs-filtre', hash: '#/drivers', txt: 1, steps: [{ click: '[data-act=driverFilter][data-arg="1"]' }] },
    { ...TEL, name: 'chauffeur', hash: '#/driverView/d1', txt: 1 }, { ...TEL, name: 'chauffeur-code', hash: '#/driverView/d2', txt: 1 }, { ...TEL, name: 'chauffeur-retire', hash: '#/driverView/d3', txt: 1 },
    { ...TEL, name: 'chauffeur-gestionnaire', init: U1 + GEST, hash: '#/driverView/d1', txt: 1 }, { ...TEL, name: 'chauffeur-observateur', init: U1 + OBS, hash: '#/driverView/d1', txt: 1 },
    { name: 'chauffeur-ordi', w: 1366, h: 768, init: U1, full: 1, hash: '#/driverView/d1' },
    { ...TEL, name: 'chauffeur-periode', hash: '#/driverView/d1', txt: 1, steps: [{ click: '[data-act=period][data-arg="3"]' }] },
    { ...TEL, name: 'chauffeur-nouveau', hash: '#/drivers', writes: 1, steps: [{ click: '#top [data-act=driverNew]' }, { fill: ['input[name=name]', 'Lamine Diouf'] }, { fill: ['input[name=phone]', '77 888 99 00'] },
      { fill: ['input[name=end]', '2028-01-15'] }, { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'chauffeur-modifier', hash: '#/driverView/d4', writes: 1, steps: [{ click: '.fiche>summary', wait: 200 }, { click: '.fiche [data-act=edit]' }, { fill: ['input[name=lic]', 'c-445566'] }, { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'chauffeur-supprimer', hash: '#/driverView/d4', writes: 1, steps: [{ click: '.fiche>summary', wait: 200 }, { click: '.fiche [data-act=edit]' }, { click: '.sheet [data-extra]', wait: 500 }, { click: '.sheet [data-ok]', wait: 500 }] },
    { ...TEL, name: 'code-donner', hash: '#/driverView/d4', full: 0, txt: 1, writes: 1, steps: [{ click: '[data-act=accNew]', wait: 600 }] },
    { ...TEL, name: 'code-revoir', hash: '#/driverView/d2', full: 0, txt: 1, writes: 1, steps: [{ click: '[data-act=accShow]', wait: 600 }] },
    { ...TEL, name: 'msg-code', hash: '#/driverView/d2', wa: 1, full: 0, steps: [{ click: '[data-act=accShow]', wait: 500 }, { click: '.sheet [data-wa]', wait: 600 }] },
    { name: 'inst-ordi', w: 1366, h: 768, txt: 1, steps: [{ click: '[data-act=install]', wait: 500 }] },
    { name: 'inst-ordi-touche', w: 1366, h: 768, dit: ['Logiciel installé'], pasdit: ['Installer le logiciel'], steps: [{ click: '[data-act=install]', wait: 400 }, { eval: "var E=new Event('beforeinstallprompt');E.prompt=function(){window.__demande=1};E.userChoice=Promise.resolve({outcome:'accepted'});window.dispatchEvent(E)", wait: 300 }, { click: '[data-inst]', wait: 700 }, { eval: "window.dispatchEvent(new Event('appinstalled')); if(!window.__demande) throw new Error('pas demandé')", wait: 100 }, { eval: 'window.GTP.ui.toast("Logiciel installé."); document.querySelectorAll("[data-act=install]").forEach(function(b){b.remove()})', wait: 200 }] },
    { ...TEL, name: 'inst-iphone', ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1', hash: '?installer=1', full: 0, dit: ['Ouvrez cette page dans Safari'], wait: 1200 },
    { ...TEL, name: 'inst-android', ua: 'Mozilla/5.0 (Linux; Android 14; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36', hash: '?installer=1', full: 0, dit: ["Télécharger l'application"], wait: 1200 },
    { ...TEL, name: 'inst-iphone-arabe', ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1', init: "localStorage.setItem('gtp_lang','ar');", hash: '?installer=1', full: 0, txt: 1, wait: 1200 },
    { name: 'inst-windows', w: 1366, h: 768, ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', hash: '?installer=1', dit: ['Télécharger pour Windows', 'Exécuter quand même'], pasdit: ['Avec Google Chrome'], wait: 1200 },
    { name: 'inst-windows-arabe', w: 1366, h: 768, ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', init: "localStorage.setItem('gtp_lang','ar');", hash: '?installer=1', txt: 1, dit: ['تنزيل لويندوز'], wait: 1200 },
    /* Le programme Windows (v60) : un faux programme répond « copie » ; le document part par lui, puis WhatsApp s'ouvre */
    { name: 'win-envoyer', w: 1366, h: 768, wa: 1, ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 GestionTransportPro-Windows/1.0', init: U1 + "window.chrome=window.chrome||{};window.chrome.webview={l:[],addEventListener:function(t,f){this.l.push(f)},removeEventListener:function(t,f){this.l=this.l.filter(function(x){return x!==f})},postMessage:function(m){window.__copie=m;var l=this.l;setTimeout(function(){l.forEach(function(f){f({data:{t:'copie',ok:true}})})},50)}};",
      hash: '#/invoice/v2', dit: ["WhatsApp s'ouvre"], steps: [{ eval: "if(GTP.install.can()) throw new Error('installer proposé')" }, { click: '.docbar [data-arg=voir]', wait: 1500 }, { click: '.sheet [data-v=client], .sheet [data-v=share]', wait: 900 }, { eval: "var m=window.__copie;if(!m||m.t!=='copier'||!/\\.pdf$/.test(m.nom)||m.b64.length<5000) throw new Error('pas copié')" }] },
    { name: 'inst-compte', w: 1366, h: 768, init: U1, hash: '#/home', dit: ['Avec Google Chrome'], steps: [{ eval: 'window.GTP.common.account()', wait: 500 }, { click: '.sheet [data-x=inst]', wait: 700 }] },
    { ...TEL, name: 'lien-chauffeur', hash: '#/driverView/d2', full: 0, wa: 1, steps: [{ click: '[data-act=accShow]', wait: 600 }, { click: '.sheet [data-wa]', wait: 900 }] },
    { ...TEL, name: 'lien-chauffeur-anglais', init: "localStorage.setItem('gtp_lang','en');" + U1, hash: '#/driverView/d2', full: 0, wa: 1, steps: [{ click: '[data-act=accShow]', wait: 600 }, { click: '.sheet [data-wa]', wait: 900 }] },
    { ...TEL, name: 'lien-chauffeur-arabe', init: "localStorage.setItem('gtp_lang','ar');" + U1, hash: '#/driverView/d2', full: 0, wa: 1, steps: [{ click: '[data-act=accShow]', wait: 600 }, { click: '.sheet [data-wa]', wait: 900 }] },
    { ...TEL, name: 'code-annuler', hash: '#/driverView/d2', writes: 1, steps: [{ click: '[data-act=accCancel]', wait: 500 }, { click: '.sheet [data-ok]', wait: 500 }] },
    { ...TEL, name: 'acces-retirer', hash: '#/driverView/d1', writes: 1, steps: [{ click: '.fiche>summary', wait: 200 }, { click: '.fiche [data-act=edit]', wait: 400 }, { click: '.sheet [data-i="1"]', wait: 500 }, { click: '.sheet [data-ok]', wait: 500 }] },
    { ...TEL, name: 'code-nouveau-apres-retrait', hash: '#/driverView/d3', full: 0, writes: 1, steps: [{ click: '[data-act=accNew]', wait: 600 }] },
    { ...TEL, name: 'code-oublie', hash: '#/home', full: 0, txt: 1, steps: [{ eval: 'window.GTP.checkResets(true)', wait: 600 }, { click: '[data-act=todo]', wait: 400 }, { click: '.sheet [data-td="0"]', wait: 700 }] },
    { ...TEL, name: 'code-oublie-envoyer', hash: '#/drivers', full: 0, writes: 1, steps: [{ eval: 'window.GTP.checkResets(true)', wait: 600 }, { click: '[data-act=resets]', wait: 500 }, { click: '.sheet [data-x=ok]', wait: 900 }] },
    { ...TEL, name: 'code-oublie-refuser', hash: '#/drivers', writes: 1, steps: [{ eval: 'window.GTP.checkResets(true)', wait: 600 }, { click: '[data-act=resets]', wait: 500 }, { click: '.sheet [data-x=no]', wait: 600 }] },
    { ...TEL, name: 'equipe', hash: '#/access', txt: 1 }, { name: 'equipe-ordi', w: 1366, h: 768, init: U1, full: 1, hash: '#/access' },
    { ...TEL, name: 'equipe-gestionnaire', init: U1 + GEST, hash: '#/access', txt: 1 }, { ...TEL, name: 'equipe-observateur', init: U1 + OBS, hash: '#/access', txt: 1 },
    { ...TEL, name: 'equipe-recherche', hash: '#/access', txt: 1, steps: [{ fill: ['[data-filter]', 'retire'] }] },
    { ...TEL, name: 'inviter-gestionnaire', hash: '#/access', full: 0, txt: 1, writes: 1, steps: [{ click: '[data-act=invMgr]' }, { click: 'input[name=p_voyages]' }, { click: 'input[name=p_compta]' }, { click: '.sheet button[type=submit]', wait: 700 }] },
    { ...TEL, name: 'msg-code-gestionnaire', hash: '#/access', wa: 1, full: 0, steps: [{ click: '[data-act=codeShow][data-arg=GEST2345]', wait: 500 }, { click: '.sheet [data-wa]', wait: 600 }] },
    { ...TEL, name: 'inviter-observateur', hash: '#/access', full: 0, writes: 1, steps: [{ click: '[data-act=invObs]', wait: 700 }] },
    { ...TEL, name: 'inviter-chauffeur', hash: '#/access', full: 0, steps: [{ click: '[data-act=invDrv]', wait: 500 }] },
    { ...TEL, name: 'membre', hash: '#/access', full: 0, txt: 1, steps: [{ click: '[data-act=member][data-arg=u2]', wait: 500 }] },
    { ...TEL, name: 'membre-retirer', hash: '#/access', writes: 1, steps: [{ click: '[data-act=member][data-arg=u2]', wait: 500 }, { click: '.sheet [data-x=rev]', wait: 500 }, { click: '.sheet [data-ok]', wait: 500 }] },
    { ...TEL, name: 'membre-retablir', hash: '#/access', writes: 1, steps: [{ click: '[data-act=member][data-arg=u4]', wait: 500 }, { click: '.sheet [data-x=rev]', wait: 500 }, { click: '.sheet [data-ok]', wait: 500 }] },
    { ...TEL, name: 'membre-taches', hash: '#/access', writes: 1, steps: [{ click: '[data-act=member][data-arg=u2]', wait: 500 }, { click: '.sheet [data-x=perms]', wait: 500 }, { click: 'input[name=p_clients]' }, { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'code-attente-annuler', hash: '#/access', writes: 1, steps: [{ click: '[data-act=codeCancel][data-arg=GEST2345]', wait: 500 }, { click: '.sheet [data-ok]', wait: 500 }] },
    { ...TEL, name: 'historique', hash: '#/audit', txt: 1, wait: 1200 }, { ...TEL, name: 'historique-7', hash: '#/audit', txt: 1, wait: 1200, steps: [{ click: '[data-act=auditDays][data-arg="0"]' }] },
    { ...TEL, name: 'historique-tout', hash: '#/audit', txt: 1, wait: 1200, steps: [{ click: '[data-act=auditDays][data-arg="2"]' }, { fill: ['[data-filter]', 'awa'] }] },
    { ...TEL, name: 'historique-gestionnaire', init: U1 + GEST, hash: '#/audit', txt: 1 },
    { ...TEL, name: 'infos', hash: '#/settings', txt: 1 }, { name: 'infos-ordi', w: 1366, h: 768, init: U1, full: 1, hash: '#/settings' }, { ...TEL, name: 'infos-gestionnaire', init: U1 + GEST, hash: '#/settings', txt: 1 },
    { ...TEL, name: 'infos-fiche', hash: '#/settings', steps: [{ click: '.card>.amber[data-act=edit]' }] },
    { ...TEL, name: 'infos-modifier', hash: '#/settings', writes: 1, steps: [{ click: '.card>.amber[data-act=edit]' }, { fill: ['input[name=note]', 'Paiement à 30 jours.'] }, { type: ['input[name=fuel]', '775,5'] }, { select: ['select[name=activity]', 'marchandises'] },
      { file: ['.sheet input[data-img=logo]', __dirname + '/logo.jpg'], wait: 700 }, { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'infos-pays', hash: '#/settings', full: 0, writes: 1, steps: [{ click: '.card>.amber[data-act=edit]' }, { click: '.sheet [data-pays]', wait: 400 }, { fill: ['.sheet [data-q]', 'mali'] }, { click: '.sheet [data-l] .opt', wait: 500 },
      { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'moyens-fiche', hash: '#/settings', steps: [{ click: '[data-act=pay]' }] },
    { ...TEL, name: 'moyens-modifier', hash: '#/settings', writes: 1, steps: [{ click: '[data-act=pay]' }, { click: 'input[name=on0]' }, { fill: ['input[name=v0]', 'sarr.transport'] }, { fill: ['input[name=other]', 'Kpay'] }, { fill: ['input[name=otherV]', '77 000 11 22'] },
      { file: ['.sheet input[data-img=qr]', __dirname + '/logo.jpg'], wait: 700 }, { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'mon-compte', hash: '#/home', full: 0, txt: 1, steps: [{ click: '#top [data-act=account]', wait: 400 }] },
    { name: 'creer-entreprise', w: 390, h: 800, full: 1, txt: 1, steps: [{ click: '[data-act=signup]' }] },
    { name: 'creer-entreprise-ok', w: 390, h: 800, full: 1, txt: 1, writes: 1, steps: [{ click: '[data-act=signup]' }, { fill: ['#sCo', 'Kébé Transport'] }, { fill: ['#sName', 'Ousmane Kébé'] }, { fill: ['#sTel', '77 111 22 33'] },
      { fill: ['#sMail', 'kebe@exemple.com'] }, { fill: ['#sPw', 'essai-2026'] }, { click: '#fSign button[type=submit]', wait: 1500 }] },
    { name: 'creer-entreprise-court', w: 390, h: 800, txt: 1, writes: 1, steps: [{ click: '[data-act=signup]' }, { fill: ['#sCo', 'Kébé Transport'] }, { fill: ['#sName', 'Ousmane Kébé'] }, { fill: ['#sMail', 'kebe@exemple.com'] }, { fill: ['#sPw', 'court'] },
      { click: '#fSign button[type=submit]', wait: 500 }] },
    { name: 'creer-entreprise-pris', w: 390, h: 800, txt: 1, writes: 1, steps: [{ click: '[data-act=signup]' }, { fill: ['#sCo', 'Kébé Transport'] }, { fill: ['#sName', 'Ousmane Kébé'] }, { fill: ['#sMail', 'pris@exemple.com'] }, { fill: ['#sPw', 'essai-2026'] },
      { click: '#fSign button[type=submit]', wait: 900 }] },
    { name: 'code-acces', w: 390, h: 800, txt: 1, steps: [{ click: '[data-act=join]' }] },
    { name: 'code-acces-faux', w: 390, h: 800, txt: 1, writes: 1, steps: [{ click: '[data-act=join]' }, { fill: ['#jCode', 'ABCD-EFGH'] }, { click: '#fJoin button[type=submit]', wait: 700 }] },
    { name: 'code-acces-message', w: 390, h: 800, txt: 1, steps: [{ click: '[data-act=join]' }, { fill: ['#jCode', 'Bonjour, voici votre accès. 3. Écrivez ce code : *GEST-2345* Ce code est valable 7 jours.'] }, { eval: 'document.getElementById("jCode").oninput()' },
      { click: '#fJoin button[type=submit]', wait: 700 }] },
    /* L'espace du chauffeur (v62) : ce que l'application Android écrit, le logiciel l'écrit pareil */
    { name: 'code-acces-chauffeur', w: 390, h: 800, dit: ['Accès chauffeur pour', 'Code secret'], steps: [{ click: '[data-act=join]' }, { fill: ['#jCode', 'K7PM-3XQA'] }, { click: '#fJoin button[type=submit]', wait: 700 }] },
    { name: 'ch-entre', w: 390, h: 800, steps: [{ click: '[data-act=join]' }, { fill: ['#jCode', 'K7PM-3XQA'] }, { click: '#fJoin button[type=submit]', wait: 700 }, { fill: ['#aPw', '123456'] }, { click: '#fAcc button[type=submit]', wait: 2200 }], writes: 1, dit: ['Bienvenue'],
      ecrit: ['users/unew', '"role":"chauffeur"', '"driverId":"d2"', '"contact":"781112233"', 'logins/221781112233', '"email":"221781112233@tel.transportmanager.app"'] },
    { name: 'ch-entre-court', w: 390, h: 800, steps: [{ click: '[data-act=join]' }, { fill: ['#jCode', 'K7PM-3XQA'] }, { click: '#fJoin button[type=submit]', wait: 700 }, { fill: ['#aPw', '1234'] }, { click: '#fAcc button[type=submit]', wait: 500 }], dit: ['Le code secret doit avoir 6 chiffres.'] },
    { name: 'ch-oublie', w: 390, h: 800, steps: [{ fill: ['#lId', '77 555 44 33'] }, { click: '[data-act=forgot]', wait: 600 }, { click: '.sheet [data-ok]', wait: 600 }], dit: ['Demande envoyée'], ecrit: ['resets/221775554433', '"status":"demande"'] },
    { ...CH, name: 'ch-prete', init: CH.init + 'window.FAUX_MISSION="prete";', full: 1, dit: ['Ibou', 'Ma mission', 'Démarrer le trajet', 'Tout est envoyé', 'Mes dernières saisies'], pasdit: ['Suivi GPS actif'] },
    { ...CH, name: 'ch-depart', init: CH.init + 'window.FAUX_MISSION="prete";', wait: 900, steps: [{ click: '[data-act=cGo]', wait: 400 }].concat(['pneus', 'freins', 'feux', 'huile', 'papiers'].map(k => ({ click: '.sheet input[name=ck_' + k + '][value=' + (k === 'feux' ? 'probleme' : 'ok') + ']' })), [{ click: '.sheet button[type=submit]', wait: 600 }, { click: '.sheet [data-ok]', wait: 1500 }]),
      writes: 1, dit: ['Bonne route, Ibou !', 'Gardez ce téléphone allumé'], ecrit: ['"driverStartedAt":', '"problems":1', '"feux":"probleme"', 'trips/v1/track/', '"tracking":true', '"lastLat":14.69'] },
    { ...CH, name: 'ch-depart-incomplet', init: CH.init + 'window.FAUX_MISSION="prete";', steps: [{ click: '[data-act=cGo]', wait: 400 }, { click: '.sheet input[name=ck_pneus][value=ok]' }, { click: '.sheet button[type=submit]', wait: 400 }], dit: ['Répondez pour : Freins'] },
    { ...CH, name: 'ch-suivi', init: CH.init + "localStorage.setItem('gtp_suivi_c1','v1');", full: 1, wait: 1200, steps: [{ gps: [14.75, -17.2], wait: 900 }], writes: 1, dit: ['Suivi GPS actif · dernière position'], ecrit: ['"lastLat":14.69', '"lastLat":14.75'] },
    { ...CH, name: 'ch-suivi-reprendre', wait: 900, steps: [{ click: '[data-act=gpsStart]', wait: 900 }], dit: ['Suivi GPS actif'], ecrit: ['trips/v1/track/'] },
    { ...CH, name: 'ch-suivi-refuse', init: CH.init + "navigator.geolocation.watchPosition=function(a,b){setTimeout(function(){b({code:1})},50);return 1};localStorage.setItem('gtp_suivi_c1','v1');", wait: 1200, dit: ["Votre position n'est pas autorisée", 'Autoriser la position'], pasecrit: ['"tracking":true'], steps: [] },
    { ...CH, name: 'ch-suivi-coupe', init: CH.init + "localStorage.setItem('gtp_suivi_c1','v1');", wait: 1200, ecrit: ['"tracking":false'], dit: ["Le suivi s'est arrêté de"], steps: [{ eval: "Object.defineProperty(document,'hidden',{get:function(){return window.__h},configurable:true});window.__h=true;document.dispatchEvent(new Event('visibilitychange'));window.__n=Date.now;var d=6*60000;Date.now=function(){return window.__n()+d}", wait: 300 }, { eval: "window.__h=false;document.dispatchEvent(new Event('visibilitychange'))", wait: 900 }] },
    { ...CH, name: 'ch-arrivee', init: CH.init + "localStorage.setItem('gtp_suivi_c1','v1');", wait: 1200, h: 1300, steps: [{ click: '[data-act=cArr]', wait: 500 }, { fill: ['.sheet input[name=who]', 'Awa Ba'] }, { signe: '.signe' }, { click: '.sheet button[type=submit]', wait: 700 }], writes: 1, dit: ['Je suis de retour'], ecrit: ['receipts/v1_sign', '"kind":"signature"', '"receiver":"Awa Ba"', '"driverArrivedAt":'] },
    { ...CH, name: 'ch-arrivee-fiche', h: 1300, steps: [{ click: '[data-act=cArr]', wait: 500 }, { fill: ['.sheet input[name=who]', 'Awa Ba'] }, { signe: '.signe' }] },
    { ...CH, name: 'ch-arrivee-sans-preuve', steps: [{ click: '[data-act=cArr]', wait: 500 }, { fill: ['.sheet input[name=who]', 'Awa Ba'] }, { click: '.sheet button[type=submit]', wait: 500 }], dit: ['Ajoutez la photo du bon ou la signature.'] },
    { ...CH, name: 'ch-retour', init: CH.init + "window.FAUX_MISSION='arrivee';localStorage.setItem('gtp_suivi_c1','v1');", wait: 1200, steps: [{ click: '[data-act=cBack]', wait: 500 }, { click: '.sheet [data-ok]', wait: 700 }], writes: 1, dit: ['Mission terminée', 'Retour signalé'], ecrit: ['"driverReturnedAt":', '"tracking":false'] },
    { ...CH, name: 'ch-sans-mission', init: CH.init + 'window.FAUX_MISSION="aucune";', full: 1, dit: ['Aucune mission en cours', 'Vous pouvez quand même saisir vos dépenses.'], pasdit: ['Étapes de la mission'] },
    { ...CH, name: 'ch-depense', steps: [{ click: '[data-act=cExp]', wait: 400 }, { click: '.cats [data-i="1"]', wait: 500 }, { type: ['input[name=amount]', '3000'] }, { file: ['.sheet input[data-photo-in]', __dirname + '/recu.jpg'], wait: 900 }, { click: '.sheet button[type=submit]', wait: 700 }], writes: 1, dit: ['Péage', '3 000'],
      ecrit: ['"paidBy":"chauffeur"', '"fromAdvance":true', '"byRole":"chauffeur"', '"driverId":"d1"', '"verified":false', '"truckPlate":"DK-1234-AB"', 'receipts/'] },
    { ...CH, name: 'ch-depense-fiche', h: 1100, steps: [{ click: '[data-act=cExp]', wait: 400 }, { click: '.cats [data-i="1"]', wait: 500 }], dit: ['Qui a payé ?', 'Moi'], pasdit: ['Date', 'compte station'] },
    { ...CH, name: 'ch-depense-hors-mission', init: CH.init + 'window.FAUX_MISSION="aucune";', steps: [{ click: '[data-act=cExp]', wait: 400 }, { click: '.cats [data-i="2"]', wait: 500 }, { type: ['input[name=amount]', '35000'] }, { click: '.sheet button[type=submit]', wait: 500 }], dit: ['Touchez « Moi » ou « L'], pasecrit: ['"category"'] },
    { ...CH, name: 'ch-saisie', hash: '#/expense/e6', full: 1, dit: ["Compléter l'explication", 'Annuler'], pasdit: ['Valider cette dépense', 'Solde de la station'] },
    { ...CH, name: 'ch-saisie-explique', hash: '#/expense/e6', steps: [{ click: '[data-act=edit]', wait: 400 }, { fill: ['.sheet input[name=note]', 'Pompe en panne'] }, { click: '.sheet button[type=submit]', wait: 500 }], ecrit: ['["update","companies/c1/expenses/e6",{"note":"Pompe en panne"'] },
    { ...CH, name: 'ch-saisie-annule', hash: '#/expense/e1', steps: [{ click: '[data-act=cancel]', wait: 400 }, { click: 'input[name=motif][value="Saisie de test"]' }, { click: '.sheet button[type=submit]', wait: 600 }], ecrit: ['"cancelled":true', '"cancelReason":"Saisie de test"'] },
    { ...CH, name: 'ch-pas-les-pages-du-pdg', hash: '#/clients/0', dit: ['Ma mission'], pasdit: ['Ciments du Sahel'] },
    { ...CH, name: 'ch-bon-demande', init: CH.init + 'window.FAUX_LITRES=600;', gps: [14.15, -16.08], steps: [{ click: '[data-act=cFuel]', wait: 900 }, { click: '.sheet button[type=submit]', wait: 700 }], writes: 1, dit: ["En attente d'approbation", 'Total Kaolack'], ecrit: ['"status":"demande"', '"stationId":"s1"', '"byUid":"u3"', '"maxL":', '"route":"Dakar – Tambacounda"'] },
    { ...CH, name: 'ch-bon-atteint', steps: [{ click: '[data-act=cFuel]', wait: 700 }], dit: ['Carburant autorisé atteint'] },
    { ...CH, name: 'ch-bon-autre-station', init: CH.init + 'window.FAUX_LITRES=600;', steps: [{ click: '[data-act=cFuel]', wait: 900 }, { select: ['.sheet select[name=station]', '_autre'] }, { click: '.sheet button[type=submit]', wait: 400 }], dit: ['Écrivez le nom de la station.'] },
    { ...CH, name: 'ch-bon-approuve', init: CH.init + 'window.FAUX_LITRES=600;', steps: [{ click: '[data-act=cFuel]', wait: 900 }, { select: ['.sheet select[name=station]', 's1'] }, { click: '.sheet button[type=submit]', wait: 600 }, { eval: "GTP.col('bons').doc(JSON.parse(localStorage.getItem('gtp_bon_c1_u3')).bid).update({status:'approuve',code:'482113',amount:90000,price:755,payMode:'station',decidedByName:'Awa Diop',decidedAt:Date.now()})", wait: 700 }], full: 1, dit: ['482 113', 'Montant autorisé', '119,21 L', 'Approuvé par Awa Diop'] },
    { ...CH, name: 'ch-bon-refuse', init: CH.init + 'window.FAUX_LITRES=600;', steps: [{ click: '[data-act=cFuel]', wait: 900 }, { select: ['.sheet select[name=station]', 's1'] }, { click: '.sheet button[type=submit]', wait: 600 }, { eval: "GTP.col('bons').doc(JSON.parse(localStorage.getItem('gtp_bon_c1_u3')).bid).update({status:'refuse',reason:'Plein déjà fait'})", wait: 700 }], dit: ['Bon refusé', 'Plein déjà fait', 'Demander un bon'] },
    { ...CH, name: 'ch-plein', gps: [14.15, -16.071], init: CH.init + BON, h: 1500, steps: [{ click: '[data-act=bFill]', wait: 500 }, { type: ['.sheet input[name=km]', '121900'] }, { file: ['[data-pompe] input[data-photo-in]', __dirname + '/recu.jpg'], wait: 900 }, { file: ['[data-recu] input[data-photo-in]', __dirname + '/recu.jpg'], wait: 900 }, { click: '.sheet button[type=submit]', wait: 800 }], writes: 1,
      dit: ['90 000'], pasdit: ['Faire le plein'], ecrit: ['"category":"Carburant"', '"liters":119.21', '"odometer":121900', '"stationId":"s1"', '"paidWith":"station"', '"bonCode":"482113"', '"bonId":"bx"', '"hasPump":true', '"unitPrice":755', '"checkFlags":[]', '"status":"utilise"', '_p"'] },
    { ...CH, name: 'ch-plein-fiche', init: CH.init + BON, h: 1500, steps: [{ click: '[data-act=bFill]', wait: 500 }, { type: ['.sheet input[name=km]', '99000'] }], dit: ['Dernier compteur connu'] },
    { ...CH, name: 'ch-plein-moins', gps: [14.15, -16.071], init: CH.init + BON, h: 1500, steps: [{ click: '[data-act=bFill]', wait: 500 }, { type: ['.sheet input[name=km]', '121900'] }, { click: '.sheet input[name=less]' }, { type: ['.sheet input[name=amount]', '60000'] }, { file: ['[data-pompe] input[data-photo-in]', __dirname + '/recu.jpg'], wait: 900 }, { file: ['[data-recu] input[data-photo-in]', __dirname + '/recu.jpg'], wait: 900 },
      { click: '.sheet button[type=submit]', wait: 600 }, { click: '.sheet-bg:last-of-type [data-ok]', wait: 900 }], writes: 1, ecrit: ['"amount":60000', '"checkFlags":["Servi moins que le bon'], pasdit: ['Saisir le plein'] },
    { ...CH, name: 'ch-plein-sans-photo', init: CH.init + BON, h: 1500, steps: [{ click: '[data-act=bFill]', wait: 500 }, { type: ['.sheet input[name=km]', '121900'] }, { click: '.sheet button[type=submit]', wait: 500 }], dit: ['Prenez la photo du compteur de la pompe.'] },
    { ...CH, name: 'ch-compte', steps: [{ click: '.t-acc', wait: 400 }], dit: ['Ibou Fall', "Guide d'utilisation", 'Se déconnecter'] }, { ...CH, name: 'ch-guide', hash: '#/guide', dit: ['Guide du chauffeur', 'Sans réseau'], pasdit: ['Clients et factures'] },
    { ...CH, name: 'ch-fini', init: CH.init + 'window.FAUX_FIN=-9;', dit: ["L'essai de votre entreprise est terminé"], pasdit: ['Démarrer le trajet', 'Carburant'] }, { ...CH, w: 1366, h: 900, name: 'ch-ordi' }, { ...CH, w: 800, h: 370, name: 'ch-couche' },
    { ...CH, name: 'ch-attente', init: CH.init + "window.FAUX_LENT=['trips'];", wait: 1000, dit: ['Chargement…'], pasdit: ['Aucune mission en cours'] },
    { ...CH, name: 'ch-iphone-introuvable', ua: IPH, init: CH.init + "navigator.geolocation.watchPosition=function(a,b){setTimeout(function(){b({code:2})},50);return 1};localStorage.setItem('gtp_suivi_c1','v1');", wait: 1200, full: 1, dit: ["Position introuvable pour l'instant"], pasdit: ['Le GPS du téléphone est éteint'], pasecrit: ['"tracking":true'], steps: [] },
    { ...CH, name: 'ch-iphone-retrouve', ua: IPH, init: CH.init + "(function(){var N=0,st=window.setTimeout;window.setTimeout=function(f,t){return st(f,t===20000?200:t)};navigator.geolocation.watchPosition=function(a,b){N++;var n=N;st(function(){n<3?b({code:2}):a({coords:{latitude:14.7,longitude:-17.4,accuracy:5,speed:10}})},50);return N}})();localStorage.setItem('gtp_suivi_c1','v1');", wait: 1600, writes: 1, dit: ['Suivi GPS actif · dernière position'], pasdit: ["Position introuvable pour l'instant"], ecrit: ['trips/v1/track/'], steps: [] },
    { ...CH, name: 'ch-iphone', ua: IPH, init: CH.init + "localStorage.setItem('gtp_suivi_c1','v1');", wait: 1200, full: 1, dit: ["Mettez l'icône sur votre écran d'accueil"] }, { ...CH, name: 'ch-android', ua: AND, full: 1, dit: ["Sur Android, l'application suit le trajet"] },
    { ...CH, name: 'ch-anglais', init: "localStorage.setItem('gtp_lang','en');" + CH.init + "localStorage.setItem('gtp_suivi_c1','v1');", wait: 1200, full: 1 }, { ...CH, name: 'ch-arabe', init: "localStorage.setItem('gtp_lang','ar');" + CH.init + "localStorage.setItem('gtp_suivi_c1','v1');", wait: 1200, full: 1 },
    { name: 'code-acces-ok', w: 390, h: 800, full: 1, txt: 1, writes: 1, steps: [{ click: '[data-act=join]' }, { fill: ['#jCode', 'gest2345'] }, { click: '#fJoin button[type=submit]', wait: 700 }, { fill: ['#aName', 'Khady Fall'] },
      { fill: ['#aMail', 'khady@exemple.com'] }, { fill: ['#aPw', 'essai-2026'] }, { click: '#fAcc button[type=submit]', wait: 1500 }] },
    /* Partie 6 : comptabilité, salaires, clôture, saisies annulées, recherche, guide, à propos */
    { ...TEL, name: 'compta-performance', hash: '#/compta/0', txt: 1 }, { name: 'compta-ordi', w: 1366, h: 768, init: U1, full: 1, hash: '#/compta/0' },
    { ...TEL, name: 'compta-factures', hash: '#/compta/1', txt: 1 }, { ...TEL, name: 'compta-chauffeurs', hash: '#/compta/2', txt: 1 }, { ...TEL, name: 'compta-vehicules', hash: '#/compta/3', txt: 1 },
    { ...TEL, name: 'compta-carburant', hash: '#/compta/6', txt: 1 }, { ...TEL, name: 'compta-periode', hash: '#/compta/2', txt: 1, steps: [{ click: '[data-act=period][data-arg="3"]' }] },
    { ...TEL, name: 'compta-pas-ma-tache', init: U1 + GEST, hash: '#/compta/0', txt: 1 }, { ...TEL, name: 'compta-observateur', init: U1 + OBS, hash: '#/compta/0', txt: 1 },
    { ...TEL, name: 'compta-gestionnaire', init: U1 + COMPTA, hash: '#/compta/5', txt: 1 },
    { ...TEL, name: 'mois', hash: '#/month/' + MS0, txt: 1 }, { name: 'mois-ordi', w: 1366, h: 768, init: U1, full: 1, hash: '#/month/' + MS0 }, { ...TEL, name: 'mois-avant', hash: '#/month/' + MSP, txt: 1 },
    { ...TEL, name: 'mois-observateur', init: U1 + OBS, hash: '#/month/' + MSP, txt: 1 },
    { ...TEL, name: 'mois-cloturer', hash: '#/month/' + MSP, writes: 1, steps: [{ click: '[data-act=close]' }, { click: '.sheet [data-ok]', wait: 500 }] },
    { ...TEL, name: 'mois-clos', init: U1 + CLOS, hash: '#/month/' + MSP, txt: 1 },
    { ...TEL, name: 'mois-rouvrir', init: U1 + CLOS, hash: '#/month/' + MSP, writes: 1, steps: [{ click: '[data-act=reopen]' }, { click: '.sheet [data-ok]', wait: 500 }] },
    /* le rapport PDF donne les mêmes chiffres que la page du mois, salaires et avances compris (v70) */
    { ...TEL, name: 'mois-rapport', hash: '#/month/' + MS0, full: 0, pdf: 'rapport', steps: [RAP0, { click: '[data-act=report]', wait: 2200 }, RAPV] },
    { ...TEL, name: 'mois-rapport-arabe', init: "localStorage.setItem('gtp_lang','ar');" + U1, hash: '#/month/' + MS0, full: 0, pdf: 'rapport-ar', steps: [{ click: '[data-act=report]', wait: 2600 }] },
    { ...TEL, name: 'mois-rapport-sans-salaires', init: U1 + OBS, hash: '#/month/' + MS0, full: 0, pdf: 'rapport-obs', steps: [RAP0, { click: '[data-act=report]', wait: 2200 }, RAPV] },
    { ...TEL, name: 'mois-export', hash: '#/month/' + MS0, full: 0, pdf: 'export', steps: [{ click: '[data-act=csv]', wait: 900 }] },
    { ...TEL, name: 'mois-salaires', hash: '#/month/' + MSP, txt: 1, steps: [{ click: '[data-act=salaries]', wait: 500 }] },
    { ...TEL, name: 'detail-missions', hash: '#/sum/mis', txt: 1 }, { ...TEL, name: 'detail-entretien', hash: '#/sum/ent', txt: 1 }, { ...TEL, name: 'detail-generaux', hash: '#/sum/gen', txt: 1 },
    { ...TEL, name: 'detail-categories', hash: '#/sum/cat', txt: 1 }, { ...TEL, name: 'detail-toutes', hash: '#/sum/all/' + MSP, txt: 1 }, { ...TEL, name: 'detail-creances', hash: '#/sum/due', txt: 1 },
    { ...TEL, name: 'salaires', hash: '#/compta/5', txt: 1 }, { name: 'salaires-ordi', w: 1366, h: 768, init: U1, full: 1, hash: '#/compta/5' },
    { ...TEL, name: 'salaires-a-payer', hash: '#/compta/5', txt: 1, steps: [{ click: '[data-act=salFilter][data-arg="1"]' }] },
    { ...TEL, name: 'salaires-recherche', hash: '#/compta/5', txt: 1, steps: [{ fill: ['[data-filter]', 'mécan'] }] },
    { ...TEL, name: 'salaires-mois-avant', hash: '#/compta/5', txt: 1, steps: [{ click: '[data-act=payPrev]' }] },
    { ...TEL, name: 'salaire', hash: '#/salary/d_d1', txt: 1 }, { ...TEL, name: 'salaire-paye', hash: '#/salary/s1', txt: 1 }, { ...TEL, name: 'salaire-non-fixe', hash: '#/salary/d_d2', txt: 1 },
    { ...TEL, name: 'salaire-pas-le-droit', init: U1 + GEST, hash: '#/salary/d_d1', txt: 1 },
    { ...TEL, name: 'salaire-fixer', hash: '#/salary/d_d2', writes: 1, steps: [{ click: '[data-act=fix]' }, { type: ['input[name=amount]', '120000'] }, { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'salaire-payer', hash: '#/salary/d_d1', writes: 1, txt: 1, steps: [{ click: '[data-act=pay]' }, { select: ['select[name=method]', 'Wave'] }, { fill: ['input[name=note]', 'Salaire du mois'] }, { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'salaire-avance', hash: '#/salary/d_d1', writes: 1, steps: [{ click: '[data-act=avance]' }, { type: ['input[name=amount]', '20000'] }, { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'salaire-prime', hash: '#/salary/d_d1', writes: 1, steps: [{ click: '[data-act=prime]' }, { type: ['input[name=amount]', '15000'] }, { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'salaire-retenue-vide', hash: '#/salary/d_d1', writes: 1, full: 0, steps: [{ click: '[data-act=retenue]' }, { click: '.sheet button[type=submit]', wait: 400 }] },
    { ...TEL, name: 'salaire-annuler-ligne', hash: '#/salary/d_d1', writes: 1, steps: [{ click: '[data-act=lineCancel][data-arg=y1]' }, { click: 'input[name=motif][value="Erreur de montant"]' }, { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'salaire-recu', hash: '#/salary/d_d1', full: 0, pdf: 'recu-salaire', steps: [{ click: '[data-act=slip]', wait: 1800 }] },
    { ...TEL, name: 'salaire-gestionnaire', init: U1 + COMPTA, hash: '#/salary/s1', txt: 1 },
    { ...TEL, name: 'employe-nouveau', hash: '#/compta/5', writes: 1, steps: [{ click: '[data-act=staffNew]' }, { fill: ['input[name=name]', 'Samba Diallo'] }, { fill: ['input[name=job]', 'Gardien'] }, { type: ['input[name=salary]', '75000'] },
      { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'employe-modifier', hash: '#/salary/s1', writes: 1, steps: [{ click: '.fiche>summary', wait: 200 }, { click: '.fiche [data-act=salEdit]' }, { click: '.sheet [data-i="1"]', wait: 400 }, { fill: ['input[name=job]', 'Chef mécanicien'] }, { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'salaire-mois-clos', init: U1 + CLOS, hash: '#/compta/5', txt: 1, steps: [{ click: '[data-act=payPrev]' }, { click: '[data-go="salary/d_d1"]', wait: 400 }] },
    { ...TEL, name: 'chauffeur-salaire', hash: '#/driverView/d1', txt: 1 },
    { ...TEL, name: 'annulees', hash: '#/trash', txt: 1 }, { name: 'annulees-ordi', w: 1366, h: 768, init: U1, full: 1, hash: '#/trash' }, { ...TEL, name: 'annulees-observateur', init: U1 + OBS, hash: '#/trash', txt: 1 },
    { ...TEL, name: 'annulees-recherche', hash: '#/trash', txt: 1, steps: [{ fill: ['[data-filter]', 'doublon'] }] },
    { ...TEL, name: 'annulee-fenetre', hash: '#/trash', full: 0, txt: 1, steps: [{ click: '[data-act=trashOpen][data-arg="expenses/e8"]', wait: 400 }] },
    { ...TEL, name: 'annulee-retablir', hash: '#/trash', writes: 1, steps: [{ click: '[data-act=trashOpen][data-arg="expenses/e8"]', wait: 400 }, { click: '.sheet [data-act=restore]', wait: 500 }, { click: '.sheet [data-ok]', wait: 500 }] },
    { ...TEL, name: 'supprime-retablir', hash: '#/trash', writes: 1, steps: [{ click: '[data-act=undelete][data-arg="trucks/t9"]' }, { click: '.sheet [data-ok]', wait: 500 }] },
    { ...TEL, name: 'recherche', hash: '#/search', txt: 1 }, { ...TEL, name: 'recherche-dakar', hash: '#/search', txt: 1, steps: [{ fill: ['[data-area=global]', 'dakar'] }] },
    { name: 'recherche-ordi', w: 1366, h: 768, init: U1, full: 1, hash: '#/search', steps: [{ fill: ['[data-area=global]', 'fall'] }] },
    { ...TEL, name: 'recherche-rien', hash: '#/search', txt: 1, steps: [{ fill: ['[data-area=global]', 'zzzz'] }] },
    { ...TEL, name: 'recherche-gestionnaire', init: U1 + GEST, hash: '#/search', txt: 1, steps: [{ fill: ['[data-area=global]', 'ci'] }] },
    /* L'abonnement (v51) : FAUX_ABO 1 = rien envoyé, 2 = numéros pas encore écrits, 3 = paiement envoyé, 4 = paiement refusé, 5 = abonnée */
    { ...TEL, name: 'abo-pas-publie', full: 0, init: U1 + 'window.FAUX_FIN=3;', pasdit: ["S'abonner"] },
    { ...TEL, name: 'abo-accueil-7j', full: 0, init: U1 + 'window.FAUX_ABO=1;window.FAUX_FIN=3;', dit: ["S'abonner", 'encore 4 jours'] },
    /* 2e ouverture, « Mes numéros » pas encore écrits (v67) */
    { ...TEL, name: 'abo-2e-fois', full: 0, init: U1 + 'window.FAUX_ABO=1;window.FAUX_FIN=3;window.FAUX_VIDE=["aboReglages/public"];', dit: ["S'abonner", 'encore 4 jours'] },
    { ...TEL, name: 'abo-accueil-20j', full: 0, init: U1 + 'window.FAUX_ABO=1;window.FAUX_FIN=20;', pasdit: ["S'abonner"] },
    { ...TEL, name: 'abo-accueil-grace', full: 0, init: U1 + 'window.FAUX_ABO=1;window.FAUX_FIN=-2;', dit: ['Votre essai est fini.', 'pour payer', 'Nouveau voyage'] },
    { ...TEL, name: 'abo-accueil-fini', full: 0, init: U1 + 'window.FAUX_ABO=1;window.FAUX_FIN=-9;', dit: ['Votre essai est terminé', "S'abonner"], pasdit: ['Nouveau voyage'] },
    { ...TEL, name: 'abo-page', init: U1 + 'window.FAUX_ABO=1;window.FAUX_FIN=3;', hash: '#/abo', dit: ['15 000 FCFA', '2 288 FCFA', '12 712 FCFA', 'Pour vos 3 véhicules', '77 000 00 00', "J'ai payé 15 000 FCFA"] },
    { name: 'abo-page-ordi', w: 1366, h: 768, init: U1 + 'window.FAUX_ABO=1;window.FAUX_FIN=3;', full: 1, hash: '#/abo' },
    { ...TEL, name: 'abo-an-route', init: U1 + 'window.FAUX_ABO=1;window.FAUX_FIN=3;', hash: '#/abo', steps: [{ click: '[data-arg=route]' }, { click: '[data-act=months][data-arg="1"]' }], dit: ['350 000 FCFA', '53 390 FCFA', '296 610 FCFA'] },
    { ...TEL, name: 'abo-sans-numero', init: U1 + 'window.FAUX_ABO=2;window.FAUX_FIN=3;', hash: '#/abo', dit: ['Écrire sur WhatsApp'], pasdit: ["J'ai payé"] },
    { ...TEL, name: 'abo-payer-vide', full: 0, init: U1 + 'window.FAUX_ABO=1;window.FAUX_FIN=-9;', hash: '#/abo', steps: [{ click: '[data-act=paid]' }, { select: ['[name=mode]', 'Wave'] }, { click: '.sheet [type=submit]' }], dit: ['Écrivez le numéro du reçu ou joignez sa photo.'] },
    { ...TEL, name: 'abo-payer', full: 0, writes: 1, init: U1 + 'window.FAUX_ABO=1;window.FAUX_FIN=-9;', hash: '#/abo', steps: [{ click: '[data-act=paid]' }, { select: ['[name=mode]', 'Wave'] }, { fill: ['[name=ref]', 'T_9'] }, { file: ['.sheet [data-photo-in]:not([capture])', __dirname + '/recu.jpg'], wait: 900 }, { click: '.sheet [type=submit]', wait: 600 }], dit: ['Paiement envoyé', 'Prévenir sur WhatsApp'] },
    { ...TEL, name: 'abo-attente-wa', wa: 1, init: U1 + 'window.FAUX_ABO=3;window.FAUX_FIN=3;', hash: '#/abo', steps: [{ click: '[data-act=tell]' }], dit: ['T_ESSAI123'] },
    { ...TEL, name: 'abo-attente-annuler', writes: 1, init: U1 + 'window.FAUX_ABO=3;window.FAUX_FIN=3;', hash: '#/abo', steps: [{ click: '[data-act=undo]' }, { click: '.sheet [data-ok]', wait: 500 }], dit: ['Annulé', 'VOTRE FORMULE'] },
    { ...TEL, name: 'abo-refuse', init: U1 + 'window.FAUX_ABO=4;window.FAUX_FIN=3;', hash: '#/abo', dit: ["n'a pas été trouvé", "n'est pas sur notre compte Wave"] },
    { ...TEL, name: 'abo-abonnee', init: U1 + 'window.FAUX_ABO=5;', hash: '#/abo', dit: ['Départ', 'ABO-2026-0006'] },
    { ...TEL, name: 'abo-facture', init: U1 + 'window.FAUX_ABO=5;', hash: '#/aboPay/ab1', steps: [{ click: '[data-act=doc][data-arg=voir]', wait: 1500 }], pdf: 'abo-facture', dit: ['Facture ABO-2026-0006'] },
    { ...TEL, name: 'abo-fini-saisir', full: 0, init: U1 + 'window.FAUX_ABO=1;window.FAUX_FIN=-9;', hash: '#/clients/0', steps: [{ eval: 'window.GTP.lockedAlert()' }, { click: '.sheet [data-ok]', wait: 500 }], dit: ['VOTRE FORMULE'] },
    { ...TEL, name: 'abo-gestionnaire', full: 0, init: U1 + GEST + 'window.FAUX_ABO=1;window.FAUX_FIN=3;', pasdit: ["S'abonner"] },
    { ...TEL, name: 'abo-anglais', init: "localStorage.setItem('gtp_lang','en');" + U1 + 'window.FAUX_ABO=1;window.FAUX_FIN=-2;', hash: '#/abo', dit: ['For your 3 vehicles', 'I have paid 15 000 FCFA', 'days left to pay'] },
    { ...TEL, name: 'abo-arabe', init: "localStorage.setItem('gtp_lang','ar');" + U1 + 'window.FAUX_ABO=1;window.FAUX_FIN=3;', hash: '#/abo' },
    /* Payer avec Wave, tout seul (v57) */
    { ...TEL, name: 'wave-eteint', init: U1 + 'window.FAUX_ABO=1;window.FAUX_FIN=3;', hash: '#/abo', dit: ['Où payer'], pasdit: ['avec Wave', 'Frais de paiement'] },
    { ...TEL, name: 'wave-page', init: U1 + 'window.FAUX_ABO=1;window.FAUX_FIN=3;window.FAUX_WAVE_FRAIS=1;window.FAUX_WAVE=1;', hash: '#/abo', dit: ['15 152 FCFA', '152 FCFA', 'Payer 15 152 FCFA avec Wave', "J'ai payé 15 000 FCFA"] },
    { name: 'wave-page-ordi', w: 1366, h: 768, init: U1 + 'window.FAUX_ABO=1;window.FAUX_FIN=3;window.FAUX_WAVE_FRAIS=1;window.FAUX_WAVE=1;', full: 1, hash: '#/abo' },
    { ...TEL, name: 'wave-un-et-demi', init: U1 + 'window.FAUX_ABO=1;window.FAUX_FIN=3;window.FAUX_WAVE_FRAIS=1.5;', hash: '#/abo', dit: ['Payer 15 229 FCFA avec Wave', '229 FCFA'] },
    { ...TEL, name: 'wave-sans-frais', init: U1 + 'window.FAUX_ABO=1;window.FAUX_FIN=3;window.FAUX_WAVE_FRAIS=0;', hash: '#/abo', dit: ['Payer 15 000 FCFA avec Wave'], pasdit: ['Frais de paiement'] },
    { ...TEL, name: 'wave-autre-pays', init: U1 + 'window.FAUX_PAYS="Maroc";window.FAUX_ABO=1;window.FAUX_FIN=3;window.FAUX_WAVE_FRAIS=1;', hash: '#/abo', pasdit: ['avec Wave'] },
    { ...TEL, name: 'wave-fenetre', full: 0, writes: 1, init: U1 + 'window.FAUX_ABO=1;window.FAUX_FIN=3;window.FAUX_WAVE_FRAIS=1;window.FAUX_WAVE=1;', hash: '#/abo', steps: [{ click: '[data-act=wave]', wait: 700 }], dit: ['Ouvrir Wave', '15 152 FCFA'] },
    { ...TEL, name: 'wave-paye', init: U1 + 'window.FAUX_ABO=1;window.FAUX_FIN=3;window.FAUX_WAVE_FRAIS=1;window.FAUX_WAVE=1;', hash: '#/abo', steps: [{ click: '[data-act=wave]', wait: 11000 }], dit: ['ABO-2026-0007', 'Confirmé', '15 152 FCFA', 'Frais de paiement Wave', 'T_WAVE9'] },
    { ...TEL, name: 'wave-facture', init: U1 + 'window.FAUX_ABO=1;window.FAUX_FIN=3;window.FAUX_WAVE_FRAIS=1;window.FAUX_WAVE=1;', hash: '#/abo', steps: [{ click: '[data-act=wave]', wait: 11000 }, { click: '[data-act=doc][data-arg=voir]', wait: 1500 }], pdf: 'wave-facture', dit: ['Facture ABO-2026-0007'] },
    { ...TEL, name: 'wave-panne', full: 0, init: U1 + 'window.FAUX_ABO=1;window.FAUX_FIN=-9;window.FAUX_WAVE_FRAIS=1;window.FAUX_WAVE="non";', hash: '#/abo', steps: [{ click: '[data-act=wave]', wait: 700 }], dit: ['Wave ne répond pas', 'Réessayer'] },
    { ...TEL, name: 'wave-trop-vehicules', full: 0, init: U1 + 'window.FAUX_ABO=1;window.FAUX_FIN=3;window.FAUX_WAVE_FRAIS=1;window.FAUX_WAVE="veh";', hash: '#/abo', steps: [{ click: '[data-act=wave]', wait: 700 }], dit: ['trop de véhicules'] },
    { ...TEL, name: 'wave-ferme', full: 0, init: U1 + 'window.FAUX_ABO=1;window.FAUX_FIN=3;window.FAUX_WAVE_FRAIS=1;window.FAUX_WAVE="ferme";', hash: '#/abo', steps: [{ click: '[data-act=wave]', wait: 6500 }], dit: ['Cette demande est fermée'] },
    { ...TEL, name: 'wave-anglais', init: "localStorage.setItem('gtp_lang','en');" + U1 + 'window.FAUX_ABO=1;window.FAUX_FIN=3;window.FAUX_WAVE_FRAIS=1;window.FAUX_WAVE=1;', hash: '#/abo', dit: ['Pay 15 152 FCFA with Wave', 'Wave payment fee', 'Pay another way'] },
    { ...TEL, name: 'wave-arabe', full: 0, init: "localStorage.setItem('gtp_lang','ar');" + U1 + 'window.FAUX_ABO=1;window.FAUX_FIN=3;window.FAUX_WAVE_FRAIS=1;window.FAUX_WAVE=1;', hash: '#/abo', steps: [{ click: '[data-act=wave]', wait: 700 }] },
    { ...TEL, name: 'edi-wave-allumer', full: 0, writes: 1, init: U1 + EDI + 'window.FAUX_WAVE=1;', hash: '#/abos', steps: [{ click: '[data-act=waveSet]', wait: 400 }, { select: ['[name=on]', '1'] }, { fill: ['[name=fee]', '1,5'] }, { click: '.sheet [type=submit]', wait: 800 }], dit: ['Allumé · frais 1,5 %'] },
    { ...TEL, name: 'edi-wave-pas-pret', full: 0, init: U1 + EDI + 'window.FAUX_WAVE="pasPret";', hash: '#/abos', steps: [{ click: '[data-act=waveSet]', wait: 400 }, { select: ['[name=on]', '1'] }, { click: '.sheet [type=submit]', wait: 800 }], dit: ['Pas encore prêt'] },
    { ...TEL, name: 'edi-wave-essai', full: 0, init: U1 + EDI + 'window.FAUX_WAVE=1;', hash: '#/abos', steps: [{ click: '[data-act=waveSet]', wait: 400 }, { click: '.sheet [data-x=test]', wait: 1200 }], dit: ['Essayer Wave', '102 FCFA'] },
    { ...TEL, name: 'edi-pas-editeur', init: U1 + 'window.FAUX_ABO=1;', hash: '#/abos', dit: ['réservée'] },
    { ...TEL, name: 'edi-accueil', full: 0, init: U1 + EDI, dit: ["2 paiements d'abonnement à confirmer"] },
    { ...TEL, name: 'edi-liste', init: U1 + EDI, hash: '#/abos', dit: ['Teranga Transport', 'Baol Bus', 'Encore 4 jours', 'Le prix de cette formule est 750 000 FCFA'] },
    { name: 'edi-liste-ordi', w: 1366, h: 768, init: U1 + EDI, full: 1, hash: '#/abos', menu: 'abos' }, { name: 'edi-paiements-ordi', w: 1366, h: 768, init: U1 + EDI, full: 1, hash: '#/abos/1', dit: ['ABO-2026-0005'] },
    { ...TEL, name: 'edi-detail', full: 0, init: U1 + EDI, hash: '#/abos', steps: [{ click: '[data-act=stat][data-arg=m]' }], dit: ['35 000 FCFA', '5 339 FCFA'] },
    { ...TEL, name: 'edi-confirmer', writes: 1, init: U1 + EDI, hash: '#/abos', steps: [{ click: '[data-act=ok][data-arg=w1]' }, { click: '.sheet [data-ok]', wait: 900 }], dit: ['Confirmé', 'ABO-2026-0007', 'Facture'] },
    { ...TEL, name: 'edi-pas-recu', writes: 1, init: U1 + EDI, hash: '#/abos', steps: [{ click: '[data-act=no][data-arg=w2]' }, { fill: ['[name=why]', 'Rien sur Wave'] }, { click: '.sheet [type=submit]', wait: 600 }], pasdit: ['Le prix de cette formule'] },
    { ...TEL, name: 'edi-entreprise', init: U1 + EDI, hash: '#/aboCo/c3', dit: ['Baol Bus', 'Offrir des jours', 'ABO-2026-0005'] },
    { ...TEL, name: 'edi-offrir', writes: 1, init: U1 + EDI, hash: '#/aboCo/c2', steps: [{ click: '[data-act=gift]' }, { fill: ['[name=days]', '15'] }, { click: '.sheet [type=submit]', wait: 700 }], dit: ['15 jours offerts'] },
    { ...TEL, name: 'edi-noter', writes: 1, init: U1 + EDI, hash: '#/aboCo/c5', steps: [{ click: '[data-act=note]' }, { type: ['[name=amount]', '35000'] }, { select: ['[name=plan]', 'route'] }, { select: ['[name=mode]', 'Espèces'] }, { click: '.sheet [type=submit]', wait: 700 }], dit: ['Abonnée', 'ABO-2026-0007'] },
    { ...TEL, name: 'edi-gratuit', writes: 1, init: U1 + EDI, hash: '#/aboCo/c6', steps: [{ click: '[data-act=free]' }, { click: '.sheet [data-ok]', wait: 700 }], dit: ['Sans fin'] },
    { ...TEL, name: 'edi-annuler', writes: 1, init: U1 + EDI, hash: '#/aboPay/o1', steps: [{ click: '[data-act=cancel]' }, { fill: ['[name=why]', 'Erreur de client'] }, { click: '.sheet [type=submit]', wait: 700 }], dit: ['Annulé'] },
    { ...TEL, name: 'edi-numeros', full: 0, writes: 1, init: U1 + EDI, hash: '#/abos', steps: [{ click: '[data-act=nums]' }, { fill: ['[name=vir]', 'CBAO 0000'] }, { click: '.sheet [type=submit]', wait: 500 }] },
    /* Contrôler les entreprises (v65) : utilisation en nombres, compte de démo */
    { ...TEL, name: 'edi-usage-liste', init: U1 + EDI + 'window.FAUX_DEMO=1;', hash: '#/abos', dit: ["Ouvert aujourd'hui · 4 véhicules · 12 voyages en 30 jours", 'Pas ouvert depuis 23 jours', 'Démo 1', 'Abonnées 2', 'En essai 1', 'Finies 2'], pasdit: ['compte de démo ?'] },
    { name: 'edi-usage-liste-ordi', w: 1366, h: 768, init: U1 + EDI, full: 1, hash: '#/abos', dit: ["c'est votre compte de démo ?"] },
    { ...TEL, name: 'edi-usage-page', init: U1 + EDI, hash: '#/aboCo/c3', dit: ['UTILISATION', 'Chauffeurs', '88', 'trop pour la formule Route', 'Seulement des nombres'] },
    { ...TEL, name: 'edi-usage-rien', init: U1 + EDI, hash: '#/aboCo/c6', dit: ['Pas encore de nombres'] },
    { name: 'edi-usage-page-ordi', w: 1366, h: 768, init: U1 + EDI, full: 1, hash: '#/aboCo/c6', dit: ['Rendre gratuit, sans date de fin', 'Marquer comme compte de démo'] },
    { ...TEL, name: 'edi-usage-pas-publie', init: U1 + EDI + 'window.FAUX_SANS_USAGES=1;', hash: '#/aboCo/c3', dit: ['Baol Bus', 'Offrir des jours'], pasdit: ['Dernière ouverture'] },
    { ...TEL, name: 'edi-demo-marquer', full: 0, writes: 1, init: U1 + EDI, hash: '#/abos', steps: [{ click: '[data-act=demo]' }, { click: '.sheet [data-ok]', wait: 900 }], dit: ['Démo 1'], pasdit: ['compte de démo ?'], ecrit: ['aboReglages/demo', '"ids":["c1"]'], pasecrit: ['"plan":"offert"'] },
    { ...TEL, name: 'edi-demo-essai', writes: 1, init: U1 + EDI, hash: '#/aboCo/c6', steps: [{ click: '[data-act=demo]' }, { click: '.sheet [data-ok]', wait: 1200 }], dit: ['Démo', 'Sans fin', "Ce n'est plus un compte de démo"], ecrit: ['"plan":"offert"', '"ids":["c6"]', 'Compte de démo'] },
    { ...TEL, name: 'edi-demo-retirer', writes: 1, init: U1 + EDI + 'window.FAUX_DEMO=1;', hash: '#/aboCo/c1', steps: [{ click: '[data-act=demo]' }, { click: '.sheet [data-ok]', wait: 900 }], dit: ['Marquer comme compte de démo'], ecrit: ['"ids":[]'] },
    { ...TEL, name: 'usage-envoi', full: 0, writes: 1, init: U1, steps: [{ eval: 'window.GTP.usageSend();window.GTP.usageSend()', wait: 300 }, { eval: "if (window.FAUX_WRITES.filter(function (w) { return w[1] === 'usages/c1'; }).length !== 1) throw new Error('envoyé ' + window.FAUX_WRITES.length + ' fois')" }], ecrit: ['usages/c1', '"vehicles":3'] },
    { ...TEL, name: 'usage-chauffeur', full: 0, writes: 1, init: 'window.FAUX_ROLE="chauffeur";' + U1, steps: [{ eval: 'window.GTP.usageSend()', wait: 300 }], pasecrit: ['usages/'] },
    { ...TEL, name: 'inscription-30j', init: '', dit: ['Essayer gratuitement 30 jours'] },
    /* La barre du haut comme Gestion SU (v50) : recherche avec résultats dessous, menu qui se plie, plein écran */
    ...[1000, 1100, 1200, 1280, 1366, 1536, 1920].map(w => ({ name: 'barre-' + w, w, h: 760, init: U1, pasdit: ['Rechercher : voyage, client'] })),
    ...[1000, 1200, 1366, 1536].map(w => ({ name: 'barre-page-' + w, w, h: 760, init: U1, hash: '#/activity' })),
    { name: 'barre-cherche', w: 1366, h: 768, init: U1, steps: [{ type: ['.gs input', 'fall'], wait: 500 }], dit: ['CHAUFFEURS (', 'VOYAGES ('] },
    { name: 'barre-cherche-ouvre', w: 1366, h: 768, init: U1, steps: [{ type: ['.gs input', 'dakar'], wait: 500 }, { click: '.gs-res .item' }, { eval: "if (document.querySelector('.gs input').value !== '' || !document.querySelector('.gs-res').hidden) throw new Error('la recherche ne s\\'est pas vidée')" }], dit: ['Voyages'] },
    { name: 'barre-cherche-retour', w: 1366, h: 768, init: U1, steps: [{ type: ['.gs input', 'dakar'], wait: 500 }, { click: '.gs-res .item' }, { click: '.t-back' }], dit: ['Alertes', 'À faire'] },
    { name: 'barre-cherche-filtre', w: 1536, h: 768, init: U1, hash: '#/trucks', steps: [{ click: '.gs-flt' }] },
    { name: 'barre-cherche-clients', w: 1536, h: 768, init: U1, hash: '#/trucks', steps: [{ click: '.gs-flt' }, { click: '.gs-menu [data-k0=clients]' }, { type: ['.gs input', 'sa'], wait: 500 }], dit: ['CLIENTS ('] },
    { name: 'barre-cherche-rien', w: 1366, h: 768, init: U1, steps: [{ type: ['.gs input', 'zzzz'], wait: 500 }], dit: ['Aucun résultat pour « zzzz »'] },
    { name: 'barre-cherche-tient', w: 1366, h: 768, init: U1, steps: [{ type: ['.gs input', 'dakar'], wait: 500 }, { eval: 'window.GTP.refresh()', wait: 400 }, { eval: "if (document.querySelector('.gs input').value !== 'dakar' || document.querySelector('.gs-res').hidden) throw new Error('le mot est perdu quand la page se refait')" }] },
    { name: 'barre-plie', w: 1366, h: 768, init: U1, steps: [{ click: '.t-fold' }] },
    { name: 'barre-plie-page', w: 1366, h: 768, init: U1 + "localStorage.setItem('plie','1');localStorage.setItem('gtp_plie','1');", hash: '#/activity', steps: [{ eval: "if (!document.body.classList.contains('menu-plie')) document.querySelector('.t-fold').click()" }] },
    { name: 'barre-plie-deplie', w: 1366, h: 768, init: U1, menu: 'clients', steps: [{ click: '.t-fold' }, { click: '#menu [data-grp=clients]', wait: 600 }] },
    { name: 'barre-plein', w: 1366, h: 768, init: U1, steps: [{ click: '.t-full', wait: 700 }, { eval: "if (!document.fullscreenElement) throw new Error('pas en plein écran'); if (document.querySelector('.t-full').title !== 'Quitter le plein écran') throw new Error('la touche ne dit pas Quitter')" }] },
    { name: 'barre-plein-sort', w: 1366, h: 768, init: U1, steps: [{ click: '.t-full', wait: 700 }, { click: '#menu [data-go=invoices]' }, { eval: "if (!document.fullscreenElement) throw new Error('le plein écran est perdu en changeant de page')" }, { click: '.t-full', wait: 700 }, { eval: "if (document.fullscreenElement) throw new Error('toujours en plein écran')" }] },
    { name: 'barre-gestionnaire', w: 1366, h: 768, init: U1 + GEST, steps: [{ type: ['.gs input', 'sa'], wait: 500 }], pasdit: ['CLIENTS (', 'FACTURES ('] },
    { name: 'barre-anglais', w: 1366, h: 768, init: "localStorage.setItem('gtp_lang','en');" + U1, steps: [{ type: ['.gs input', 'dakar'], wait: 500 }], dit: ['All'] },
    { name: 'barre-arabe', w: 1366, h: 768, init: "localStorage.setItem('gtp_lang','ar');" + U1, steps: [{ type: ['.gs input', 'dakar'], wait: 500 }] },
    { name: 'barre-tel', w: 390, h: 800, init: U1, steps: [{ click: '#top .t-find' }], dit: ['Tapez au moins 2 lettres.'] },
    { name: 'barre-tel-petit', w: 360, h: 700, init: U1 }, { name: 'barre-tel-menu', w: 390, h: 800, init: U1, steps: [{ click: '.t-menu' }, { eval: "if (document.querySelector('#menu').textContent.indexOf('Rechercher') >= 0) throw new Error('la recherche est encore dans le menu')" }] },
    { name: 'barre-tel-page', w: 360, h: 700, init: U1, hash: '#/trucks' }, { name: 'barre-tel-fiche', w: 360, h: 700, init: U1, hash: '#/alerts' },
    { ...TEL, name: 'barre-tel-filtre', hash: '#/search', steps: [{ type: ['[data-area=global]', 'sa'] }, { click: '.tab:has-text("Clients")', wait: 500 }], dit: ['CLIENTS ('], pasdit: ['VOYAGES ('] },
    { ...TEL, name: 'barre-tel-compte', full: 0, steps: [{ click: '.t-acc' }], dit: ['Plein écran'] },
    { ...TEL, name: 'guide', hash: '#/guide', txt: 1, dit: ["Comptes de l'entreprise", 'Paiements des clients', 'Voir ou modifier une fiche'], pasdit: ['Flotte'] },
    { ...TEL, name: 'guide-ouvert', hash: '#/guide', txt: 1, steps: Array.from({ length: 13 }, (_, i) => ({ click: '[data-act=gPart][data-arg="' + i + '"]', wait: 60 })) },
    { ...TEL, name: 'guide-ouvert-arabe', init: "localStorage.setItem('gtp_lang','ar');" + U1, hash: '#/guide', txt: 1, steps: Array.from({ length: 13 }, (_, i) => ({ click: '[data-act=gPart][data-arg="' + i + '"]', wait: 60 })) },
    ...['en', 'es', 'pt'].map((l) => ({ ...TEL, name: 'guide-ouvert-' + l, init: "localStorage.setItem('gtp_lang','" + l + "');" + U1, hash: '#/guide', txt: 1, steps: Array.from({ length: 13 }, (_, i) => ({ click: '[data-act=gPart][data-arg="' + i + '"]', wait: 60 })) })),
    { ...TEL, name: 'guide-comptes', hash: '#/guide', full: 0, steps: [{ click: '[data-act=gPart][data-arg="6"]' }, { click: '.guide [data-go]', wait: 600 }], dit: ["Comptes de l'entreprise", 'Compter mon argent'] },
    { ...TEL, name: 'guide-paiements', init: U1 + 'window.FAUX_COMPTES=1;', hash: '#/guide', full: 0, steps: [{ click: '[data-act=gPart][data-arg="7"]' }, { click: '.guide [data-go]', wait: 600 }], dit: ['Paiements des clients', 'Verser à la banque'] },
    { ...TEL, name: 'guide-page', hash: '#/guide', txt: 1, steps: [{ click: '[data-act=gPart][data-arg="8"]' }, { click: '.guide [data-go]', wait: 500 }], dit: ['Par mois'] },
    { ...TEL, name: 'guide-bienvenue', hash: '#/guide', full: 0, txt: 1, steps: [{ click: '[data-act=gIntro]' }, { click: '.sheet [data-next]', wait: 500 }], dit: ['Votre flotte', 'donnez un code'] },
    { ...TEL, name: 'guide-gestionnaire', init: U1 + GEST, hash: '#/guide', steps: [{ click: '[data-act=gPart][data-arg="0"]' }, { click: '[data-act=gPart][data-arg="6"]' }] },
    { ...TEL, name: 'guide-observateur', init: U1 + OBS, hash: '#/guide', pasdit: ['Paiements des clients'] },
    { name: 'guide-ordi', w: 1366, h: 768, init: U1, full: 1, hash: '#/guide', steps: [{ click: '[data-act=gPart][data-arg="1"]' }] },
    { ...TEL, name: 'maj-rapide', hash: '#/trips', full: 0, up: '999', wait: 7000 },
    { ...TEL, name: 'maj-fenetre-ouverte', hash: '#/activity/1', full: 0, up: '999', upTard: 1, upNon: 1, steps: [{ click: '[data-act=actFam][data-arg=ent]', wait: 15500 }, { upOn: 1, eval: "window.dispatchEvent(new Event('online'))", wait: 3500 }] },
    { ...TEL, name: 'maj-fenetre-fermee', hash: '#/activity/1', full: 0, up: '999', upTard: 1, steps: [{ click: '[data-act=actFam][data-arg=ent]', wait: 15500 }, { upOn: 1, eval: "window.dispatchEvent(new Event('online'))", wait: 3000 }, { click: '.sheet [data-close]', wait: 3000 }] },
    { ...TEL, name: 'a-propos', hash: '#/about', txt: 1 }, { name: 'a-propos-ordi', w: 1366, h: 768, init: U1, full: 1, hash: '#/about' }, { ...TEL, name: 'confidentialite', hash: '#/privacy', txt: 1 }];
  const only = process.argv[3] && process.argv[3][0] !== '[' ? process.argv[3].split(',') : null;
  const cas = process.argv[3] && process.argv[3][0] === '[' ? JSON.parse(process.argv[3]) : only ? tous.filter(c => only.some(o => o.endsWith('*') ? c.name.startsWith(o.slice(0, -1)) : o === c.name)) : tous;
  let bad = 0;
  for (const c of cas) {
    const ctx = await br.newContext({ viewport: { width: c.w, height: c.h }, deviceScaleFactor: 1, locale: c.loc || 'fr-FR', userAgent: c.ua, timezoneId: 'Africa/Dakar', hasTouch: !!c.doigt, isMobile: !!c.doigt, ...(c.gps ? { geolocation: { latitude: c.gps[0], longitude: c.gps[1], accuracy: 12 }, permissions: ['geolocation'] } : {}) });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push('ERREUR ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
    await page.route('**/firebasejs/**', rt => rt.fulfill({ contentType: 'application/javascript', body: rt.request().url().includes('firebase-app-compat') ? IMG + (c.init || '') + don + faux : '' }));
    await page.route('**/leaflet@1.9.4/dist/**', rt => { const f = path.join(LEAF, rt.request().url().split('/').pop()); fs.existsSync(f) ? rt.fulfill({ contentType: f.endsWith('.css') ? 'text/css' : 'application/javascript', body: fs.readFileSync(f) }) : rt.abort(); });
    await page.route('**/server.arcgisonline.com/**', rt => rt.abort());
    /* up: 'N' : le serveur annonce une nouvelle version N (version.json et index.html), pour essayer la mise à jour toute seule */
    let upOn = !c.upTard;   /* upTard : la nouvelle version n'est annoncée qu'à l'étape { upOn: 1 } */
    if (c.up) {
      await page.route('**/version.json*', rt => upOn ? rt.fulfill({ contentType: 'application/json', body: '{"v":"' + c.up + '"}' }) : rt.continue());
      await page.route('**/index.html?v=' + c.up + '*', rt => rt.fulfill({ contentType: 'text/html', body: fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace(/\?v=\d+"/g, '?v=' + c.up + '"') }));
    }
    if (c.appli) await page.addInitScript(o => {
      const j = window.__app = []; let lk = false, l = o.id ? JSON.stringify(o) : '';
      const n = (k, r) => (...a) => { j.push(k + ' ' + a.map(x => String(x).slice(0, 60)).join(' | ')); return r; };
      window.GTPApp = { login: () => { const x = l; l = ''; return x; }, uid: () => 'u1', lang: () => 'fr', version: () => '3.1', ready: n('ready'), logout: n('logout'), open: n('open'), shareText: n('shareText'), share: n('share'), save: n('save'), print: n('print'),
        setLang: n('setLang'), lock: () => lk, setLock: b => { lk = b; j.push('setLock ' + b); }, deleteAccount: n('deleteAccount') };
    }, c.appli);
    if (c.wa) await page.addInitScript(() => { window.__wa = []; window.open = u => { window.__wa.push(decodeURIComponent(u)); return null; }; });
    await page.goto('http://localhost:8123/' + (c.hash || ''));
    await page.waitForTimeout(c.wait || 700);
    page.setDefaultTimeout(6000);
    try { for (const st of (c.steps || [])) {
      if (st.click) await page.click(st.click);
      if (st.tap) await page.tap(st.tap);
      if (st.fill) await page.fill(st.fill[0], st.fill[1]);
      if (st.type) { await page.fill(st.type[0], ''); await page.type(st.type[0], st.type[1]); }
      if (st.select) await page.selectOption(st.select[0], st.select[1]);
      if (st.upOn) upOn = true;
      if (st.eval) await page.evaluate(st.eval);
      if (st.gps) await ctx.setGeolocation({ latitude: st.gps[0], longitude: st.gps[1], accuracy: 12 });
      if (st.signe) { const b = await page.locator(st.signe).boundingBox(); await page.mouse.move(b.x + 40, b.y + 90); await page.mouse.down(); for (let i = 1; i < 30; i++) await page.mouse.move(b.x + 40 + i * 7, b.y + 90 + Math.sin(i / 2) * 40); await page.mouse.up(); }
      if (st.file) await page.setInputFiles(st.file[0], st.file[1]);
      await page.waitForTimeout(st.wait || 300);
    } } catch (e) { bad++; console.log('   PAS TROUVÉ (' + c.name + ') : ' + String(e.message).split('\n').slice(0, 3).join(' ')); }
    await page.screenshot({ path: OUT + '/' + c.name + '.png', fullPage: !!c.full });
    const info = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - window.innerWidth, txt: (m => document.body.innerText.replace(m ? m.innerText : '', '').slice(0, 1800))(document.getElementById('menu')), bad: /undefined|NaN|\[object/.test(document.body.innerText),
      /* deux touches écrites en texte (.link) collées l'une à l'autre sur la même ligne : on se trompe de touche */
      colle: [].filter.call(document.querySelectorAll('.link + .link'), x => { const b = x.getBoundingClientRect(), a = x.previousElementSibling.getBoundingClientRect(); return a.width && b.width && b.top < a.bottom - 4 && b.bottom > a.top + 4 && b.left - a.right < 10 && a.left - b.right < 10; }).map(x => x.previousElementSibling.textContent + ' / ' + x.textContent) }));
    const err2 = errs.filter(e => !/ERR_FAILED|net::/.test(e));
    console.log('== ' + c.name + ' | déborde: ' + info.over + ' | mots suspects: ' + info.bad + (err2.length ? ' | ' + err2.join(' ; ') : ''));
    if (info.colle.length) { bad++; console.log('   TOUCHES COLLÉES : ' + info.colle.join(' ; ')); }
    /* menu: 'clients' : la seule rubrique du menu qui doit être dépliée ('' = aucune) */
    if (c.menu != null) {
      const ouv = await page.evaluate(() => [].map.call(document.querySelectorAll('#menu [data-grp][aria-expanded=true]'), x => x.getAttribute('data-grp')).join(',') + '/' + document.querySelectorAll('#menu .m-kids').length);
      /* la rubrique dépliée en entier à l'écran : place de son nom sous la recherche, et ce qui dépasse en bas (0 = rien) */
      const pl = await page.evaluate(() => { const g = document.querySelector('#menu .m-grp.open'), l = document.querySelector('#menu .m-list'); if (!g) return null; const a = g.getBoundingClientRect(), r = l.getBoundingClientRect(); return { haut: Math.round(a.top - r.top), depasse: Math.max(0, Math.round(a.bottom - r.bottom)) }; });
      if (pl) { console.log('   place : ' + JSON.stringify(pl)); if (pl.haut < 0 || pl.depasse > 0) bad++; }
      const ok = ouv === c.menu + '/' + (c.menu ? 1 : 0);
      console.log('   menu déplié : ' + ouv + (ok ? '' : ' (attendu : ' + c.menu + ')')); if (!ok) bad++;
    }
    if (c.writes) console.log('   écrit : ' + (await page.evaluate(() => JSON.stringify(window.FAUX_WRITES))).replace(/"(img|logo|payQr)":"[^"]{40,}"/g, '"$1":"…image…"').slice(0, 2600));
    /* ecrit: ['…'] : ces morceaux doivent être dans ce qui part vers la base ; pasecrit : ceux qui ne doivent pas y être */
    if (c.ecrit || c.pasecrit) { const w = await page.evaluate(() => JSON.stringify(window.FAUX_WRITES)), no = (c.ecrit || []).filter(x => !w.includes(x)), tp = (c.pasecrit || []).filter(x => w.includes(x)); console.log('   base : ' + (no.length || tp.length ? 'MANQUE ' + no.join(' | ') + ' EN TROP ' + tp.join(' | ') : 'tout y est')); if (no.length || tp.length) bad++; }
    if (c.up) {
      const up = await page.evaluate(() => { try { return sessionStorage.getItem('gtp_up') || ''; } catch (e) { return ''; } }), fait = up.split(':')[0] === c.up, veut = c.upNon ? false : true;
      console.log('   mise à jour : ' + (fait ? 'rechargé pour la version ' + c.up : 'pas rechargé') + ' · adresse ' + (await page.evaluate(() => location.search + location.hash)));
      if (fait !== veut) bad++;
    }
    if (c.wa) { const wa = await page.evaluate(() => window.__wa); console.log('   message : ' + (wa.length ? wa.join('\n   ---\n') : 'AUCUN')); if (!wa.length) bad++; }
    if (c.app) { const ap = await page.evaluate(() => window.__app.join('\n')), no = c.app.filter(x => !ap.includes(x)); console.log('   application : ' + ap.replace(/\n/g, ' ; ').slice(0, 600) + (no.length ? '  MANQUE : ' + no.join(', ') : '')); if (no.length) bad++; }
    if (c.pdf) {
      const b64 = await page.evaluate(() => new Promise(ok => { const r = window.GTP.pdfLast; if (!r) { ok(''); return; } const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(',')[1] + '|' + r.name); fr.readAsDataURL(r.blob); }));
      if (!b64) { console.log('   PDF : AUCUN'); bad++; }
      else {
        const buf = Buffer.from(b64.split('|')[0], 'base64'), nm = b64.split('|')[1], csv = /\.csv$/.test(nm);
        fs.writeFileSync(OUT + '/' + c.pdf + (csv ? '.csv' : '.pdf'), buf);
        console.log('   ' + (csv ? 'Fichier' : 'PDF') + ' : ' + nm + ' · ' + Math.round(buf.length / 1024) + ' Ko');
        if (csv) console.log(buf.toString('utf8').split('\n').slice(0, 14).join('\n   | '));
      }
    }
    /* dit: ['…'] : ces mots doivent être à l'écran */
    if (c.dit) { const tout = (await page.evaluate(() => document.body.innerText)).replace(/[\u00a0\u202f]/g, ' '); const pas = c.dit.filter(x => tout.indexOf(x) < 0); console.log('   dit : ' + (pas.length ? 'MANQUE ' + pas.join(' | ') : 'tout y est')); if (pas.length) bad++; }
    if (c.pasdit) { const t2 = (await page.evaluate(() => document.body.innerText)); const trop = c.pasdit.filter(x => t2.indexOf(x) >= 0); if (trop.length) { bad++; console.log('   EN TROP : ' + trop.join(' | ')); } }
    if (c.txt) console.log(info.txt.replace(/\n+/g, ' ⏎ '));
    /* LANGUES=1 : les phrases de l'écran que le dictionnaire anglais ne connaît pas (à ajouter aux 4 fichiers de lang/) */
    if (process.env.LANGUES) {
      const miss = await page.evaluate(async () => {
        const I = window.GTP_I18N; await I.need('en');
        const out = [], seen = {};
        const add = s => { s = (s || '').trim(); if (!s || seen[s] || !/[A-Za-zÀ-ÿ]{3}/.test(s)) return; seen[s] = 1; const r = I.tr(s, 'en'); if (r === s || /[éèêàùçôîûâœ]|\b(le|la|les|des|une|pour|avec|dans|sur|est|sont|vous|votre|vos|ce|cette|du|au|aux)\b/i.test(r)) out.push(s + '  ==>  ' + r); };
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let n; while ((n = w.nextNode())) { const p = n.parentNode; if (!p || /SCRIPT|STYLE/.test(p.nodeName) || (p.closest && p.closest('[data-notr]'))) continue; add(n.nodeValue); }
        document.querySelectorAll('[placeholder]').forEach(e => add(e.getAttribute('placeholder')));
        return out;
      });
      miss.forEach(m => console.log('   LANGUE ' + m));
    }
    if (err2.length || info.bad || info.over > 0) bad++;
    await ctx.close();
  }
  await br.close(); srv.close();
  console.log(bad ? 'DÉFAUTS : ' + bad : 'TOUT VA BIEN');
})();
