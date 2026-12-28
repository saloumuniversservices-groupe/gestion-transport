/* Sans Playwright (il change les téléchargements) : on lit la page, et la vraie souris de Windows touche */
const http = require('http'), { execFileSync } = require('child_process'), quoi = process.argv[2];
function liste() { return new Promise((ok, no) => http.get('http://127.0.0.1:9333/json', r => { let s = ''; r.on('data', d => s += d); r.on('end', () => ok(JSON.parse(s))); }).on('error', no)); }
(async () => {
  const c = (await liste()).find(p => p.type === 'page' && /localhost/.test(p.url)), w = new WebSocket(c.webSocketDebuggerUrl); await new Promise(ok => w.onopen = ok);
  let id = 0; const att = {}; w.onmessage = e => { const m = JSON.parse(e.data); if (att[m.id]) att[m.id](m); };
  const ev = x => new Promise(ok => { att[++id] = m => ok(m.result && m.result.result ? m.result.result.value : JSON.stringify(m)); w.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: x, awaitPromise: true, returnByValue: true } })); });
  const dors = t => new Promise(ok => setTimeout(ok, t));
  const touche = async s => { const r = JSON.parse(await ev(`(function(){var l=[].filter.call(document.querySelectorAll(${JSON.stringify(s)}),function(x){return x.offsetWidth}),b=l[0].getBoundingClientRect();return JSON.stringify([b.left+b.width/2,b.top+b.height/2,innerHeight])})()`)); const y = Math.round(r[1] + (r[2] > 760 ? 0 : 720 - r[2]));
    execFileSync('powershell', ['-Command', `Add-Type -MemberDefinition '[DllImport("user32.dll")] public static extern bool SetCursorPos(int x,int y); [DllImport("user32.dll")] public static extern void mouse_event(int f,int x,int y,int d,int e);' -Name M -Namespace W; [W.M]::SetCursorPos(${Math.round(r[0])},${y}); Start-Sleep -m 200; [W.M]::mouse_event(2,0,0,0,0); [W.M]::mouse_event(4,0,0,0,0)`]); await dors(1500); };
  if (quoi === 'plein') { await touche('.t-full'); console.log('PLEIN', await ev('!!document.fullscreenElement + " " + innerWidth + "x" + innerHeight')); }
  if (quoi === 'normal') { await touche('.t-full'); console.log('NORMAL', await ev('!!document.fullscreenElement + " " + innerWidth + "x" + innerHeight')); }
  if (quoi === 'facture') { await ev('GTP.go("clients");1'); await dors(1000); await ev('GTP.go("invoices");1'); await dors(1200); await touche('#content [data-go^="invoice/"]'); await touche('.docbar [data-arg=voir]'); await dors(2500); await touche('.sheet [data-v=dl]'); await dors(1500); }
  if (quoi === 'appel') { console.log('TEL', await ev('var a=document.createElement("a");a.href="https://pay.wave.com/m/essai";a.target="_blank";a.rel="noopener";document.body.appendChild(a);a.click();var b=document.createElement("a");b.href="https://saloumuniversservices-groupe.com/transport";document.body.appendChild(b);b.click();1')); await dors(1500); console.log('TOUJOURS', await ev('location.href')); }
  process.exit(0);
})().catch(e => { console.log('ERREUR PAS2', quoi, e.message); process.exit(0); });
