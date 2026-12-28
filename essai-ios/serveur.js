/* Sert le logiciel avec la fausse base, sans rien de vrai : 8443 = le chauffeur (Ibou Fall), 8444 = le PDG. https avec un certificat fait pour cet essai seulement. */
const https = require('https'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), E = R + '/outils/essai/';
const M = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const J = `
;(function(){var n=0;setInterval(function(){try{var T=window.GTP&&GTP.suivi||{},w=(window.FAUX_WRITES||[]).slice(n);n+=w.length;
var x=new XMLHttpRequest();x.open('POST','/journal');x.send(JSON.stringify({cache:document.hidden,seul:navigator.standalone===true,ecran:innerWidth+'x'+innerHeight,suivi:T.tid||'',vivant:!!T.live,eveil:T.awake,err:T.err||'',ecrit:w.map(function(a){return a[0]+' '+a[1].replace('companies/c1/','')+' '+JSON.stringify(a[2]||'').slice(0,170)})}))}catch(e){}},4000)})();`;
function sert(port, avant, nom) {
  let der = '';
  https.createServer({ key: fs.readFileSync(process.argv[2] + '/s.key'), cert: fs.readFileSync(process.argv[2] + '/s.pem') }, (q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
    if (p === '/journal') { let b = ''; q.on('data', x => b += x); q.on('end', () => { if (b !== der) console.log('JOURNAL ' + nom + ' ' + new Date().toISOString().slice(11, 19) + ' ' + b.slice(0, 900)); der = b; r.end('ok'); }); return; }
    if (p === '/sw.js') { r.writeHead(404); r.end(); return; }
    if (p === '/faux.js') { r.writeHead(200, { 'content-type': 'application/javascript' }); r.end(avant + 'window.FAUX_IMG="' + fs.readFileSync(E + 'recu.jpg').toString('base64') + '";window.FAUX_LOGO="' + fs.readFileSync(E + 'logo.jpg').toString('base64') + '";\n' + fs.readFileSync(E + 'donnees.js') + '\n' + fs.readFileSync(E + 'faux-firebase.js') + J); return; }
    fs.readFile(path.join(R, p), (e, b) => {
      if (e) { r.writeHead(404); r.end('non'); return; }
      if (p === '/index.html') { let n = 0; b = String(b).replace(/<script[^>]*gstatic[^>]*><\/script>/g, () => n++ ? '' : '<script src="faux.js"></script>'); }
      if (nom === 'PDG' && (p === '/index.html' || p === '/manifest.json')) b = String(b).replace(/"Transport Pro"/g, '"PDG Essai"');
      r.writeHead(200, { 'content-type': (M[path.extname(p)] || 'application/octet-stream') + (/html|js|css/.test(path.extname(p)) ? '; charset=utf-8' : '') }); r.end(b);
    });
  }).listen(port);
}
sert(8443, 'window.FAUX_USER={uid:"u3",email:"221771234567@tel.transportmanager.app"};window.FAUX_MISSION="prete";window.FAUX_LITRES=600;', 'Chauffeur');
sert(8444, 'window.FAUX_USER={uid:"u1",email:"sarr@exemple.com"};', 'PDG');
