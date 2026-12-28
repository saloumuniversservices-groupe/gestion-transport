/* Sert le logiciel avec la fausse base, sans rien de vrai */
const http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), E = R + '/outils/essai/';
const M = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  if (p === '/sw.js') { r.writeHead(404); r.end(); return; }
  if (p === '/faux.js' && process.argv[3] === 'vitrine') { r.writeHead(200, { 'content-type': 'application/javascript' }); r.end('window.FAUX_USER={uid:"u1",email:"demo@exemple.com"};\n' + fs.readFileSync(R + '/outils/windows/store/vitrine.js') + '\n' + fs.readFileSync(E + 'faux-firebase.js')); return; }
  if (p === '/faux.js') { r.writeHead(200, { 'content-type': 'application/javascript' }); r.end('window.FAUX_USER={uid:"u1",email:"sarr@exemple.com"};window.FAUX_IMG="' + fs.readFileSync(E + 'recu.jpg').toString('base64') + '";window.FAUX_LOGO="' + fs.readFileSync(E + 'logo.jpg').toString('base64') + '";\n' + fs.readFileSync(E + 'donnees.js') + '\n' + fs.readFileSync(E + 'faux-firebase.js')); return; }
  fs.readFile(path.join(R, p), (e, b) => {
    if (e) { r.writeHead(404); r.end('non'); return; }
    if (p === '/index.html') { let n = 0; b = String(b).replace(/<script[^>]*gstatic[^>]*><\/script>/g, () => n++ ? '' : '<script src="faux.js"></script>'); }
    r.writeHead(200, { 'content-type': (M[path.extname(p)] || 'application/octet-stream') + (/html|js|css/.test(path.extname(p)) ? '; charset=utf-8' : '') }); r.end(b);
  });
}).listen(+process.argv[2] || 8123);
