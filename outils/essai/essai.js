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
    { ...TEL, name: 'recherche-liste', hash: '#/trips/1', txt: 1, steps: [{ fill: ['[data-filter]', 'kaol'] }] }];
  const only = process.argv[3] && process.argv[3][0] !== '[' ? process.argv[3].split(',') : null;
  const cas = process.argv[3] && process.argv[3][0] === '[' ? JSON.parse(process.argv[3]) : only ? tous.filter(c => only.includes(c.name)) : tous;
  let bad = 0;
  for (const c of cas) {
    const ctx = await br.newContext({ viewport: { width: c.w, height: c.h }, deviceScaleFactor: 1, locale: 'fr-FR', timezoneId: 'Africa/Dakar' });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push('ERREUR ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
    await page.route('**/firebasejs/**', rt => rt.fulfill({ contentType: 'application/javascript', body: rt.request().url().includes('firebase-app-compat') ? (c.init || '') + don + faux : '' }));
    await page.route('**/leaflet@1.9.4/dist/**', rt => { const f = path.join(LEAF, rt.request().url().split('/').pop()); fs.existsSync(f) ? rt.fulfill({ contentType: f.endsWith('.css') ? 'text/css' : 'application/javascript', body: fs.readFileSync(f) }) : rt.abort(); });
    await page.route('**/server.arcgisonline.com/**', rt => rt.abort());
    await page.goto('http://localhost:8123/' + (c.hash || ''));
    await page.waitForTimeout(c.wait || 700);
    for (const st of (c.steps || [])) {
      if (st.click) await page.click(st.click);
      if (st.fill) await page.fill(st.fill[0], st.fill[1]);
      if (st.type) { await page.fill(st.type[0], ''); await page.type(st.type[0], st.type[1]); }
      if (st.select) await page.selectOption(st.select[0], st.select[1]);
      if (st.eval) await page.evaluate(st.eval);
      await page.waitForTimeout(st.wait || 300);
    }
    await page.screenshot({ path: OUT + '/' + c.name + '.png', fullPage: !!c.full });
    const info = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - window.innerWidth, txt: document.body.innerText.slice(0, 1500), bad: /undefined|NaN|\[object/.test(document.body.innerText) }));
    const err2 = errs.filter(e => !/ERR_FAILED|net::/.test(e));
    console.log('== ' + c.name + ' | déborde: ' + info.over + ' | mots suspects: ' + info.bad + (err2.length ? ' | ' + err2.join(' ; ') : ''));
    if (c.writes) console.log('   écrit : ' + (await page.evaluate(() => JSON.stringify(window.FAUX_WRITES))).slice(0, 2600));
    if (c.txt) console.log(info.txt.replace(/\n+/g, ' ⏎ '));
    if (err2.length || info.bad || info.over > 0) bad++;
    await ctx.close();
  }
  await br.close(); srv.close();
  console.log(bad ? 'DÉFAUTS : ' + bad : 'TOUT VA BIEN');
})();
