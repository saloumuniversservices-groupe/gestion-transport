/* Essai du programme de paiement : faux Wave, fausse base, vraies signatures. Rien ne part sur Internet.
   Lancer : node outils/paiement/essai.mjs   (doit finir par « TOUT VA BIEN ») */
import { readFileSync } from 'node:fs';
import { webcrypto as C } from 'node:crypto';
import W, { PLANS, YEAR, avecFrais, plusMois, debut, jusqua, ronde } from './worker.js';

let faux = 0; const ok = (nom, x) => { if (!x) faux++; console.log((x ? 'ok   ' : 'NON  ') + nom); };
const J = 86400000, H = 3600000, b64u = (b) => Buffer.from(b).toString('base64url');
const enc = (s) => new TextEncoder().encode(s);
const RSA = { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };
const kG = await C.subtle.generateKey(RSA, true, ['sign', 'verify']), kS = await C.subtle.generateKey(RSA, true, ['sign', 'verify']), kM = await C.subtle.generateKey(RSA, true, ['sign', 'verify']);
const jwk = Object.assign(await C.subtle.exportKey('jwk', kG.publicKey), { kid: 'k1' });
const pem = '-----BEGIN PRIVATE KEY-----\n' + Buffer.from(await C.subtle.exportKey('pkcs8', kS.privateKey)).toString('base64') + '\n-----END PRIVATE KEY-----\n';
async function jeton(uid, o = {}, cle = kG.privateKey) {
  const s = Math.floor(Date.now() / 1000), t = b64u(JSON.stringify({ alg: 'RS256', kid: 'k1' })) + '.' + b64u(JSON.stringify(Object.assign({ aud: 'transport-manager-pro', iss: 'https://securetoken.google.com/transport-manager-pro', sub: uid, iat: s - 5, exp: s + 3600 }, o)));
  return t + '.' + b64u(await C.subtle.sign('RSASSA-PKCS1-v1_5', cle, enc(t)));
}
const hmac = async (k, s) => Buffer.from(await C.subtle.sign('HMAC', await C.subtle.importKey('raw', enc(k), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), enc(s))).toString('hex');

/* ---------- La fausse base ---------- */
const B = 'projects/transport-manager-pro/databases/(default)/documents'; let DB = {}, ver = {}, conflits = 0, ecrits = 0;
const v = (x) => x === null ? { nullValue: null } : typeof x === 'boolean' ? { booleanValue: x } : typeof x === 'number' ? { integerValue: String(x) } : typeof x === 'object' ? { mapValue: { fields: f(x) } } : { stringValue: x };
const f = (o) => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, v(x)]));
const dv = (x) => 'integerValue' in x ? +x.integerValue : 'booleanValue' in x ? x.booleanValue : 'stringValue' in x ? x.stringValue : 'mapValue' in x ? df(x.mapValue.fields || {}) : null;
const df = (o) => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, dv(x)]));
/* ---------- Le faux Wave ---------- */
let S = {}, nS = 0, panne = false; const vu = [];
globalThis.fetch = async (u, o = {}) => {
  u = String(u); const h = o.headers || {}, R = (j, st = 200) => new Response(JSON.stringify(j), { status: st });
  if (u.includes('/jwk/')) return R({ keys: [jwk] });
  if (u.startsWith('https://oauth2.googleapis.com/token')) { const a = new URLSearchParams(o.body).get('assertion').split('.'); return await C.subtle.verify('RSASSA-PKCS1-v1_5', kS.publicKey, Buffer.from(a[2], 'base64url'), enc(a[0] + '.' + a[1])) ? R({ access_token: 'SA', expires_in: 3600 }) : R({}, 401); }
  if (u.startsWith('https://api.wave.com')) {
    if (panne) return R({}, 500); if (h.Authorization !== 'Bearer CLE') return R({}, 401);
    const sg = /t=(\d+),v1=(\w+)/.exec(h['Wave-Signature'] || ''); vu.push(!!sg && await hmac('SIGNE', sg[1] + (o.body || '')) === sg[2]);
    const p = u.slice(20);
    if (o.method === 'POST' && p === '/v1/checkout/sessions') { const b = JSON.parse(o.body), id = 'cos-' + (++nS); S[id] = Object.assign({ id, checkout_status: 'open', payment_status: 'processing', wave_launch_url: 'https://pay.wave.com/c/' + id }, b); return R(S[id]); }
    const s = S[p.split('/').pop()]; return s ? R(s) : R({}, 404);
  }
  if (u.startsWith('https://firestore.googleapis.com/v1/' + B)) {
    const p = u.slice(('https://firestore.googleapis.com/v1/' + B).length), b = o.body ? JSON.parse(o.body) : null, sa = h.Authorization === 'Bearer SA';
    if (!sa) { const uid = JSON.parse(Buffer.from(h.Authorization.split('.')[1], 'base64url')).sub; return p === '/aboReglages/compteur' && uid === 'edi' ? R({ fields: {} }) : R({}, 403); }
    if (p === ':beginTransaction') return R({ transaction: JSON.stringify(ver) });
    if (p === ':batchGet') return R(b.documents.map((d) => { const n = d.slice(B.length + 1); return DB[n] ? { found: { name: d, fields: f(DB[n]) } } : { missing: d }; }));
    if (p === ':commit') {
      if (b.transaction && conflits > 0) { conflits--; return R({}, 409); }
      if (b.transaction) { const a = JSON.parse(b.transaction); if (JSON.stringify(a) !== JSON.stringify(ver)) return R({}, 409); }
      b.writes.forEach((w) => { const n = w.update.name.slice(B.length + 1); DB[n] = w.updateMask ? Object.assign({}, DB[n], df(w.update.fields)) : df(w.update.fields); ver[n] = (ver[n] || 0) + 1; ecrits++; }); return R({});
    }
    if (p.endsWith(':runQuery')) {
      const par = p.slice(1, -9), q = b.structuredQuery, pre = (par ? par + '/' : '') + q.from[0].collectionId + '/', w = q.where && q.where.fieldFilter;
      return R(Object.keys(DB).filter((k) => k.startsWith(pre) && !k.slice(pre.length).includes('/') && (!w || DB[k][w.field.fieldPath] === dv(w.value))).map((k) => ({ document: { name: B + '/' + k, fields: f(DB[k]) } })));
    }
    const n = p.slice(1); return DB[n] ? R({ fields: f(DB[n]) }) : R({}, 404);
  }
  throw new Error('Internet : ' + u);
};
const env = { WAVE_API_KEY: 'CLE', WAVE_SIGNING_SECRET: 'SIGNE', WAVE_HOOK_SECRET: 'CROCHET', GTP_SA: JSON.stringify({ project_id: 'transport-manager-pro', client_email: 'x@y', private_key: pem }) };
const now = Date.now(), an = new Date(now).getUTCFullYear();
function neuf() {
  S = {}; ver = {}; DB = { 'aboReglages/public': { wave: { on: true, fee: 1 } }, 'aboReglages/compteur': { ['n' + an]: 6 },
    'users/u1': { role: 'patron', companyId: 'c1', name: 'Mamadou' }, 'companies/c1': { name: 'Sahel', ownerUid: 'u1', plan: 'essai', createdAt: now - 90 * J, trialEnds: now + 3 * J, phone: '77', country: 'Sénégal' },
    'users/u2': { role: 'gestionnaire', companyId: 'c1' }, 'companies/c1/trucks/a': { plate: 'A' }, 'companies/c1/trucks/b': { plate: 'B' }, 'companies/c1/trucks/z': { plate: 'Z', deleted: true } };
}
const SITE = 'https://transport.saloumuniversservices-groupe.com';
async function app(uid, m, ch, corps, o = {}) { const r = await W.fetch(new Request('https://p' + ch, { method: m, headers: Object.assign({ Origin: SITE }, uid ? { Authorization: 'Bearer ' + (o.jeton || await jeton(uid)) } : {}), body: corps ? JSON.stringify(corps) : undefined }), o.env || env); return Object.assign(await r.json(), { st: r.status }); }
async function dit(session, o = {}) { const brut = JSON.stringify({ id: 'EV', type: o.type || 'checkout.session.completed', data: session }), t = o.t || Math.floor(Date.now() / 1000), r = await W.fetch(new Request('https://p/wave', { method: 'POST', headers: { 'Wave-Signature': 't=' + t + ',v1=' + await hmac(o.k || 'CROCHET', t + brut) }, body: brut }), env); return r.status; }
const paye = (id, o) => Object.assign(S[id], { payment_status: 'succeeded', checkout_status: 'complete', transaction_id: 'T_' + id }, o);
const abos = () => Object.keys(DB).filter((k) => k.startsWith('abos/'));

/* 1) Les calculs, et les mêmes chiffres que le logiciel */
ok('frais 1 % : 15 152, 35 354, 75 758', [15000, 35000, 75000].map((x) => avecFrais(x, 1)).join() === '15152,35354,75758');
ok('frais 1,5 % : 15 229 ; sans frais : 15 000 ; il reste toujours le prix', avecFrais(15000, 1.5) === 15229 && avecFrais(15000, 0) === 15000 && [1, 1.5, 2, 3.5].every((t) => PLANS.every((p) => [1, 12].every((m) => { const x = p.price * (m === 12 ? YEAR : 1), a = avecFrais(x, t); return a - a * t / 100 >= x - 1e-6 && (a - 1) - (a - 1) * t / 100 < x; }))));
const JA = readFileSync(new URL('../../js/abos.js', import.meta.url), 'utf8'), JB = readFileSync(new URL('../../js/base.js', import.meta.url), 'utf8');
ok('mêmes formules que js/abos.js', PLANS.every((p) => new RegExp("id: '" + p.id + "'[^}]*max: " + p.max + ', price: ' + p.price).test(JA)) && JA.includes('YEAR = ' + YEAR));
ok('même calcul des frais que js/abos.js', JA.includes('Math.ceil(x / (1 - f / 100) - 1e-9)'));
ok('mêmes jours que js/base.js', JB.includes('TRIAL_DAYS = 30, OLD_TRIAL = 60, OLD_BEFORE = Date.UTC(2026, 11, 28), GRACE_DAYS = 5'));
ok('un mois après le 31 janvier : le 28 février', new Date(plusMois(Date.UTC(2027, 0, 31, 10), 1)).toISOString().startsWith('2027-02-28T10'));
ok('début : après ce qui reste ; pendant les 5 jours : la date de fin ; après : aujourd\'hui', debut({ plan: 'route', paidUntil: now + J }, now) === now + J && debut({ plan: 'route', paidUntil: now - 2 * J }, now) === now - 2 * J && debut({ plan: 'route', paidUntil: now - 9 * J }, now) === now);
ok('entreprise gratuite : sans fin', jusqua({ plan: 'offert', paidUntil: 0 }) === Infinity);

/* 2) Un paiement de bout en bout */
neuf(); let r = await app('u1', 'POST', '/commencer', { plan: 'depart', months: 1, amount: 5, total: 5 });
ok('commencer : 15 152 F, adresse de Wave', r.st === 200 && r.total === 15152 && r.fee === 152 && r.url === 'https://pay.wave.com/c/cos-1' && S['cos-1'].amount === '15152' && S['cos-1'].currency === 'XOF');
ok('demandes à Wave signées', vu.length > 0 && vu.every(Boolean));
const r2 = await app('u1', 'POST', '/commencer', { plan: 'depart', months: 1 }); ok('touché deux fois : la même demande', r2.ref === r.ref && nS === 1);
let e = await app('u1', 'GET', '/etat?ref=' + r.ref); ok('pas encore payé : rien ne s\'active', e.status === 'ouvert' && !abos().length && DB['companies/c1'].plan === 'essai');
ok('message de Wave avant le paiement : rien', await dit(S['cos-1']) === 200 && !abos().length);
paye('cos-1'); conflits = 2; ok('Wave prévient : activé (même si la base était occupée)', await dit(S['cos-1']) === 200 && abos().length === 1);
const a = DB[abos()[0]], c = DB['companies/c1'];
ok('formule, date et facture justes', a.status === 'ok' && a.no === 'ABO-' + an + '-0007' && a.amount === 15152 && a.fee === 152 && a.price === 15000 && a.vehicles === 2 && a.ref === 'T_cos-1' && a.from === now + 3 * J && a.until === plusMois(now + 3 * J, 1) && c.plan === 'depart' && c.paidUntil === a.until && c.name === 'Sahel' && DB['aboReglages/compteur']['n' + an] === 7 && a.prev.plan === 'essai' && a.buyer.name === 'Sahel');
await dit(S['cos-1']); await app('u1', 'GET', '/etat?ref=' + r.ref); await ronde(env); ok('le même paiement 4 fois : une seule activation', abos().length === 1 && DB['companies/c1'].paidUntil === a.until && DB['aboReglages/compteur']['n' + an] === 7);
e = await app('u1', 'GET', '/etat?ref=' + r.ref); ok('le logiciel le sait', e.status === 'paye' && e.abo === 'w-' + r.ref);
/* En même temps */
neuf(); r = await app('u1', 'POST', '/commencer', { plan: 'route', months: 12 }); let id = 'cos-' + nS; paye(id);
await Promise.all([dit(S[id]), app('u1', 'GET', '/etat?ref=' + r.ref), dit(S[id])]); ok('trois en même temps : une seule activation, 1 an = 10 mois payés', abos().length === 1 && S[id].amount === String(avecFrais(350000, 1)) && DB['companies/c1'].paidUntil === plusMois(now + 3 * J, 12) && DB['aboReglages/compteur']['n' + an] === 7);
/* La ronde */
neuf(); r = await app('u1', 'POST', '/commencer', { plan: 'depart', months: 1 }); id = 'cos-' + nS; paye(id); DB['aboWave/' + r.ref].createdAt = now - H; ok('message de Wave perdu : la ronde active', await ronde(env) === 1 && abos().length === 1);
neuf(); r = await app('u1', 'POST', '/commencer', { plan: 'depart', months: 1 }); id = 'cos-' + nS; S[id].checkout_status = 'expired'; DB['aboWave/' + r.ref].createdAt = now - H; await ronde(env); ok('demande éteinte sans paiement : fermée, rien d\'activé', DB['aboWave/' + r.ref].status === 'ferme' && !abos().length);

/* 3) Ce qui doit être refusé */
neuf(); r = await app('u1', 'POST', '/commencer', { plan: 'depart', months: 1 }); id = 'cos-' + nS;
paye(id, { amount: '100' }); await dit(S[id]); ok('somme fausse : pas activé, à confirmer par l\'éditeur', abos().length === 1 && DB[abos()[0]].status === 'attente' && DB[abos()[0]].amount === 100 && DB['companies/c1'].plan === 'essai');
neuf(); r = await app('u1', 'POST', '/commencer', { plan: 'depart', months: 1 }); id = 'cos-' + nS;
ok('faux message : mauvais secret, vieux message, tous refusés', await dit(paye('cos-' + nS), { k: 'AUTRE' }) === 401 && await dit(S[id], { t: Math.floor(now / 1000) - 900 }) === 401 && !abos().length);
Object.assign(S[id], { payment_status: 'processing', checkout_status: 'open' }); ok('message signé mais Wave dit « pas payé » : rien', await dit(Object.assign({}, S[id], { payment_status: 'succeeded' })) === 200 && !abos().length);
ok('un autre paiement du même compte Wave : laissé tranquille', await dit({ id: 'x', client_reference: 'V2026-1' }) === 200 && !abos().length);
ok('sans connexion, faux jeton, autre projet, jeton fini : 401', (await app(null, 'POST', '/commencer', {})).st === 401 && (await app('u1', 'POST', '/commencer', {}, { jeton: await jeton('u1', {}, kM.privateKey) })).st === 401 && (await app('u1', 'POST', '/commencer', {}, { jeton: await jeton('u1', { aud: 'suns-boutique' }) })).st === 401 && (await app('u1', 'POST', '/commencer', {}, { jeton: await jeton('u1', { exp: 1 }) })).st === 401);
ok('un gestionnaire ne paie pas', (await app('u2', 'POST', '/commencer', { plan: 'depart', months: 1 })).st === 403);
ok('formule ou durée inconnue', (await app('u1', 'POST', '/commencer', { plan: 'x', months: 1 })).st === 400 && (await app('u1', 'POST', '/commencer', { plan: 'depart', months: 5 })).st === 400);
for (let i = 0; i < 5; i++) DB['companies/c1/trucks/t' + i] = { plate: 'T' + i }; ok('7 véhicules : pas la formule Départ', (await app('u1', 'POST', '/commencer', { plan: 'depart', months: 1 })).erreur === 'trop de véhicules' && (await app('u1', 'POST', '/commencer', { plan: 'route', months: 1 })).st === 200);
DB['companies/c1'].plan = 'offert'; ok('entreprise gratuite : rien à payer', (await app('u1', 'POST', '/commencer', { plan: 'route', months: 1 })).erreur === 'gratuit');
neuf(); r = await app('u1', 'POST', '/commencer', { plan: 'depart', months: 1 }); ok('le paiement d\'un autre ne se lit pas', (await app('u2', 'GET', '/etat?ref=' + r.ref)).st === 404);
DB['aboReglages/public'].wave.on = false; ok('éteint par l\'éditeur', (await app('u1', 'POST', '/commencer', { plan: 'route', months: 1 })).erreur === 'éteint');
r = await app('edi', 'POST', '/commencer', { essai: true }); id = 'cos-' + nS; paye(id); e = await app('edi', 'GET', '/etat?ref=' + r.ref); ok('essai de 100 F de l\'éditeur, sans abonnement', r.total === 102 && e.status === 'paye' && !abos().length && (await app('u1', 'POST', '/commencer', { essai: true })).st === 403);
neuf(); panne = true; r = await app('u1', 'POST', '/commencer', { plan: 'depart', months: 1 }); panne = false; ok('Wave en panne : dit, rien d\'écrit', r.st === 502 && !Object.keys(DB).some((k) => k.startsWith('aboWave/')));
ok('sans les clés : « pas prêt »', (await app(null, 'GET', '/pret', null, { env: {} })).pret === false && (await app('u1', 'POST', '/commencer', {}, { env: {} })).st === 503 && (await app(null, 'GET', '/pret')).pret === true);
const p0 = await W.fetch(new Request('https://p/pret', { headers: { Origin: 'https://ailleurs.com' } }), env); ok('un autre site ne peut pas l\'appeler', !p0.headers.get('Access-Control-Allow-Origin'));
console.log(faux ? faux + ' DÉFAUT(S)' : 'TOUT VA BIEN'); process.exit(faux ? 1 : 0);
