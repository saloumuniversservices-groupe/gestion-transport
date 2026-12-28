/* Les images de la page du Store, prises dans le programme installé (1920 x 1080), avec l'entreprise inventée */
const http = require('http'), fs = require('fs');
function liste() { return new Promise((ok, no) => http.get('http://127.0.0.1:9333/json', r => { let s = ''; r.on('data', d => s += d); r.on('end', () => ok(JSON.parse(s))); }).on('error', no)); }
(async () => {
  const c = (await liste()).find(p => p.type === 'page' && /localhost/.test(p.url)), w = new WebSocket(c.webSocketDebuggerUrl); await new Promise(ok => w.onopen = ok);
  let id = 0; const att = {}; w.onmessage = e => { const m = JSON.parse(e.data); if (att[m.id]) att[m.id](m); };
  const cdp = (method, params) => new Promise(ok => { att[++id] = m => ok(m.result || m); w.send(JSON.stringify({ id, method, params: params || {} })); });
  const ev = x => cdp('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }).then(m => m.result && m.result.value), dors = t => new Promise(ok => setTimeout(ok, t));
  await cdp('Page.enable'); await cdp('Emulation.setDeviceMetricsOverride', { width: 1536, height: 864, deviceScaleFactor: 1.25, mobile: false });
  await ev("localStorage.setItem('gtp_lang','fr');1"); await cdp('Page.reload'); await dors(5000);
  const voir = async (nom, page, apres, t) => { await ev("GTP.go('" + page + "');1"); await dors(t || 1500); if (apres) { await ev(apres); await dors(3500); } const s = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync('vue-' + nom + '.png', Buffer.from(s.data, 'base64')); console.log('PRISE', nom, await ev('location.hash + " " + innerWidth')); };
  await voir('1-accueil.png'.slice(0, -4), 'home'); await voir('2-suivi', 'live', '', 7000); await voir('3-voyage', 'trip/c0', '', 7000); await voir('4-bons', 'bons');
  await voir('5-facture', 'invoice/v80', "document.querySelector('.docbar [data-arg=voir]').click();1"); await ev('history.back();1'); await dors(800);
  await voir('6-performance', 'compta/0'); await voir('7-comptes', 'comptes'); await voir('8-depenses', 'activity');
  await cdp('Emulation.clearDeviceMetricsOverride'); process.exit(0);
})().catch(e => { console.log('ERREUR VUES', e.message); process.exit(0); });
