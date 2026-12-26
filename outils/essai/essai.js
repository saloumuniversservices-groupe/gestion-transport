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
  const GEST = 'window.FAUX_ROLE="gestionnaire";window.FAUX_PERMS={voyages:true};', OBS = 'window.FAUX_ROLE="lecteur";';
  const TEL = { w: 390, h: 800, init: U1, full: 1 };
  const tous = [{ name: 'connexion-tel', w: 390, h: 800 }, { name: 'accueil-tel', w: 390, h: 800, init: U1, full: 1 }, { name: 'accueil-ordi', w: 1366, h: 768, init: U1, full: 1 },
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
    { ...TEL, name: 'voyage-modifie', hash: '#/trip/v4', writes: 1, steps: [{ click: '#top [data-act=edit]' }, { type: ['input[name=price]', '650000'] }, { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'terminer-bloque', hash: '#/trip/v1', full: 0, steps: [{ click: '[data-act=finish]' }] },
    { ...TEL, name: 'terminer', hash: '#/trip/v4', writes: 1, steps: [{ click: '[data-act=finish]' }, { click: '.sheet [data-ok]', wait: 500 }] },
    { ...TEL, name: 'annuler', hash: '#/trip/v4', writes: 1, txt: 1, steps: [{ click: '[data-act=cancel]' }, { click: 'input[name=motif][value="Saisie de test"]' }, { click: '.sheet button[type=submit]', wait: 600 }] },
    { ...TEL, name: 'retablir', hash: '#/trips/2', writes: 1, steps: [{ click: '[data-act=restore]' }, { click: '.sheet [data-ok]', wait: 500 }] },
    { ...TEL, name: 'archiver', hash: '#/trips/1', full: 0, steps: [{ click: '[data-act=archive]' }] },
    { ...TEL, name: 'recherche-liste', hash: '#/trips/1', txt: 1, steps: [{ fill: ['[data-filter]', 'kaol'] }] },
    /* Partie 3 : reçus, dépenses, comptes station, bons */
    { ...TEL, name: 'recus-a-verifier', hash: '#/activity', txt: 1 }, { ...TEL, name: 'recus-toutes', hash: '#/activity/1' }, { name: 'recus-ordi', w: 1366, h: 768, init: U1, full: 1, hash: '#/activity' },
    { ...TEL, name: 'recus-recherche', hash: '#/activity/1', txt: 1, steps: [{ fill: ['[data-area=act]', 'péage'] }] },
    { ...TEL, name: 'recus-tout-valider', hash: '#/activity', writes: 1, steps: [{ click: '[data-act=verifyGroup]' }, { click: '.sheet [data-ok]', wait: 500 }] },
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
    { ...TEL, name: 'station-retirer', hash: '#/station/s3', writes: 1, steps: [{ click: '#top [data-act=edit]' }, { click: '.sheet [data-retire]', wait: 500 }, { click: '.sheet [data-ok]', wait: 500 }] },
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
    { ...TEL, name: 'accueil-bons', hash: '', full: 0, steps: [{ click: '[data-act=bonsPending]' }] },
    /* Messages préparés pour WhatsApp (wa : le message est lu au lieu d'être ouvert) */
    { ...TEL, name: 'msg-plein', hash: '#/expense/e6', wa: 1, writes: 1, full: 0, steps: [{ click: '[data-act=sendFill]' }, { click: '.sheet [data-i="0"]', wait: 900 }] },
    { ...TEL, name: 'msg-depot', hash: '#/deposit/dp2', wa: 1, writes: 1, full: 0, steps: [{ click: '[data-act=send]', wait: 600 }] },
    { ...TEL, name: 'msg-bon', hash: '#/bons', wa: 1, full: 0, steps: [{ click: '[data-act=bonShow][data-arg=b4]' }, { click: '.sheet [data-ok]', wait: 600 }] },
    /* Partie 4 : clients, créances, paiements, factures ; pdf : le PDF fabriqué est gardé dans le dossier des captures */
    { ...TEL, name: 'clients-liste', hash: '#/clients/0', txt: 1 }, { ...TEL, name: 'clients-creances', hash: '#/clients/1', txt: 1 }, { ...TEL, name: 'clients-factures', hash: '#/clients/2', txt: 1 },
    { name: 'clients-ordi', w: 1366, h: 768, init: U1, full: 1, hash: '#/clients/1' }, { ...TEL, name: 'clients-observateur', init: U1 + OBS, hash: '#/clients/1' },
    { ...TEL, name: 'factures-tout', hash: '#/clients/2', txt: 1, steps: [{ click: '[data-act=invPeriod][data-arg="4"]' }] },
    { ...TEL, name: 'factures-recherche', hash: '#/clients/2', txt: 1, steps: [{ click: '[data-act=invPeriod][data-arg="4"]' }, { fill: ['[data-area=inv]', 'senico'] }] },
    { ...TEL, name: 'client', hash: '#/client/k1', txt: 1 }, { ...TEL, name: 'client-etranger', hash: '#/client/k3', txt: 1 }, { ...TEL, name: 'client-observateur', init: U1 + OBS, hash: '#/client/k1', txt: 1 },
    { ...TEL, name: 'client-fiche', hash: '#/clients/0', full: 0, steps: [{ click: '#top [data-act=clientNew]' }, { fill: ['input[name=name]', 'Abidjan Négoce'] }, { type: ['input[name=phone]', '+2250708091011'] }] },
    { ...TEL, name: 'client-nouveau', hash: '#/clients/0', writes: 1, steps: [{ click: '#top [data-act=clientNew]' }, { fill: ['input[name=name]', 'Abidjan Négoce'] }, { type: ['input[name=phone]', '+2250708091011'] },
      { fill: ['input[name=address]', 'Plateau, Abidjan'] }, { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'client-pays', hash: '#/clients/0', full: 0, steps: [{ click: '#top [data-act=clientNew]' }, { click: '.sheet [data-pays]', wait: 400 }, { fill: ['.sheet [data-q]', 'maro'] }] },
    { ...TEL, name: 'client-modifier', hash: '#/client/k2', writes: 1, steps: [{ click: '#top [data-act=edit]' }, { fill: ['input[name=phone]', '775001122'] }, { click: '.sheet [data-langue]', wait: 400 }, { click: '.sheet [data-i="1"]', wait: 500 },
      { click: '.sheet button[type=submit]', wait: 500 }] },
    { ...TEL, name: 'client-supprimer', hash: '#/client/k2', writes: 1, steps: [{ click: '#top [data-act=edit]' }, { click: '.sheet [data-extra]', wait: 500 }, { click: '.sheet [data-ok]', wait: 500 }] },
    { ...TEL, name: 'rattacher', hash: '#/clients/1', writes: 1, steps: [{ click: '[data-act=attach]' }, { click: '.sheet [data-i="1"]', wait: 500 }] },
    { ...TEL, name: 'paiement-fiche', hash: '#/trip/v1', full: 0, steps: [{ click: '[data-act=payAdd]' }] },
    { ...TEL, name: 'paiement', hash: '#/trip/v1', writes: 1, steps: [{ click: '[data-act=payAdd]' }, { type: ['input[name=amount]', '200000'] }, { select: ['select[name=method]', 'Wave'] }, { fill: ['input[name=note]', 'TRX 4471'] }, { click: '.sheet button[type=submit]', wait: 500 }] },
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
    { ...TEL, name: 'pdf-plein', hash: '#/expense/e6', full: 0, pdf: 'plein', steps: [{ click: '[data-act=sendFill]' }, { click: '.sheet [data-i="1"]', wait: 1800 }] }];
  const only = process.argv[3] && process.argv[3][0] !== '[' ? process.argv[3].split(',') : null;
  const cas = process.argv[3] && process.argv[3][0] === '[' ? JSON.parse(process.argv[3]) : only ? tous.filter(c => only.includes(c.name)) : tous;
  let bad = 0;
  for (const c of cas) {
    const ctx = await br.newContext({ viewport: { width: c.w, height: c.h }, deviceScaleFactor: 1, locale: 'fr-FR', timezoneId: 'Africa/Dakar' });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push('ERREUR ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
    await page.route('**/firebasejs/**', rt => rt.fulfill({ contentType: 'application/javascript', body: rt.request().url().includes('firebase-app-compat') ? IMG + (c.init || '') + don + faux : '' }));
    await page.route('**/leaflet@1.9.4/dist/**', rt => { const f = path.join(LEAF, rt.request().url().split('/').pop()); fs.existsSync(f) ? rt.fulfill({ contentType: f.endsWith('.css') ? 'text/css' : 'application/javascript', body: fs.readFileSync(f) }) : rt.abort(); });
    await page.route('**/server.arcgisonline.com/**', rt => rt.abort());
    if (c.wa) await page.addInitScript(() => { window.__wa = []; window.open = u => { window.__wa.push(decodeURIComponent(u)); return null; }; });
    await page.goto('http://localhost:8123/' + (c.hash || ''));
    await page.waitForTimeout(c.wait || 700);
    for (const st of (c.steps || [])) {
      if (st.click) await page.click(st.click);
      if (st.fill) await page.fill(st.fill[0], st.fill[1]);
      if (st.type) { await page.fill(st.type[0], ''); await page.type(st.type[0], st.type[1]); }
      if (st.select) await page.selectOption(st.select[0], st.select[1]);
      if (st.eval) await page.evaluate(st.eval);
      if (st.file) await page.setInputFiles(st.file[0], st.file[1]);
      await page.waitForTimeout(st.wait || 300);
    }
    await page.screenshot({ path: OUT + '/' + c.name + '.png', fullPage: !!c.full });
    const info = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - window.innerWidth, txt: document.body.innerText.slice(0, 1500), bad: /undefined|NaN|\[object/.test(document.body.innerText) }));
    const err2 = errs.filter(e => !/ERR_FAILED|net::/.test(e));
    console.log('== ' + c.name + ' | déborde: ' + info.over + ' | mots suspects: ' + info.bad + (err2.length ? ' | ' + err2.join(' ; ') : ''));
    if (c.writes) console.log('   écrit : ' + (await page.evaluate(() => JSON.stringify(window.FAUX_WRITES))).replace(/"img":"[^"]{40,}"/g, '"img":"…photo…"').slice(0, 2600));
    if (c.wa) { const wa = await page.evaluate(() => window.__wa); console.log('   message : ' + (wa.length ? wa.join('\n   ---\n') : 'AUCUN')); if (!wa.length) bad++; }
    if (c.pdf) {
      const b64 = await page.evaluate(() => new Promise(ok => { const r = window.GTP.pdfLast; if (!r) { ok(''); return; } const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(',')[1] + '|' + r.name); fr.readAsDataURL(r.blob); }));
      if (!b64) { console.log('   PDF : AUCUN'); bad++; }
      else { const buf = Buffer.from(b64.split('|')[0], 'base64'); fs.writeFileSync(OUT + '/' + c.pdf + '.pdf', buf); console.log('   PDF : ' + b64.split('|')[1] + ' · ' + Math.round(buf.length / 1024) + ' Ko'); }
    }
    if (c.txt) console.log(info.txt.replace(/\n+/g, ' ⏎ '));
    if (err2.length || info.bad || info.over > 0) bad++;
    await ctx.close();
  }
  await br.close(); srv.close();
  console.log(bad ? 'DÉFAUTS : ' + bad : 'TOUT VA BIEN');
})();
