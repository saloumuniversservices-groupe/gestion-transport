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
  const cas = process.argv[3] ? JSON.parse(process.argv[3]) : [{ name: 'connexion-tel', w: 390, h: 800 }, { name: 'accueil-tel', w: 390, h: 800, init: U1, full: 1 }, { name: 'accueil-ordi', w: 1366, h: 768, init: U1, full: 1 }];
  let bad = 0;
  for (const c of cas) {
    const ctx = await br.newContext({ viewport: { width: c.w, height: c.h }, deviceScaleFactor: 1, locale: 'fr-FR', timezoneId: 'Africa/Dakar' });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push('ERREUR ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
    await page.route('**/firebasejs/**', rt => rt.fulfill({ contentType: 'application/javascript', body: rt.request().url().includes('firebase-app-compat') ? (c.init || '') + don + faux : '' }));
    await page.goto('http://localhost:8123/' + (c.hash || ''));
    await page.waitForTimeout(700);
    for (const st of (c.steps || [])) { if (st.click) await page.click(st.click); if (st.eval) await page.evaluate(st.eval); await page.waitForTimeout(st.wait || 300); }
    await page.screenshot({ path: OUT + '/' + c.name + '.png', fullPage: !!c.full });
    const info = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - window.innerWidth, txt: document.body.innerText.slice(0, 1500), bad: /undefined|NaN|\[object/.test(document.body.innerText) }));
    console.log('== ' + c.name + ' | déborde: ' + info.over + ' | mots suspects: ' + info.bad + (errs.length ? ' | ' + errs.join(' ; ') : ''));
    if (c.txt) console.log(info.txt.replace(/\n+/g, ' ⏎ '));
    if (errs.length || info.bad || info.over > 0) bad++;
    await ctx.close();
  }
  await br.close(); srv.close();
  console.log(bad ? 'DÉFAUTS : ' + bad : 'TOUT VA BIEN');
})();
