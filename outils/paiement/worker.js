/* Gestion Transport Pro — le programme de paiement (Cloudflare Worker « gtp-paiement »).
   Il fait payer un abonnement avec Wave (API Checkout), puis active l'abonnement et fait la facture tout seul.
   Il est à part du relais de Gestion SU : ses clés ne servent qu'au transport.

   Le chemin : 1) le PDG touche « Payer avec Wave » → POST /commencer : le prix est lu ICI (jamais envoyé par le téléphone), les frais sont ajoutés,
   Wave donne une adresse à ouvrir ; 2) le client confirme dans Wave ; 3) Wave prévient (POST /wave, message signé) ; le logiciel demande aussi où ça en est
   (GET /etat) et une ronde passe toutes les 10 minutes : si un des trois manque, les autres suffisent ; 4) regler() relit le paiement CHEZ WAVE,
   vérifie la somme exacte, puis écrit d'un seul geste : l'entreprise (formule, date de fin), le paiement abos/w-<ref>, le numéro de facture.
   Le même paiement n'active jamais deux fois.

   Secrets (Cloudflare › gtp-paiement › Settings › Variables and Secrets ; jamais dans le code) :
     WAVE_API_KEY         la clé Wave, avec seulement le droit « Checkout » (jamais « Payout »)
     WAVE_SIGNING_SECRET  facultatif : la signature des demandes, si on l'a choisie en créant la clé
     WAVE_HOOK_SECRET     le secret du webhook (Wave Business › Developers › Webhooks, « Signing Secret »)
     GTP_SA               la clé (JSON) du compte de service qui écrit dans la base « transport-manager-pro »
   Sans WAVE_API_KEY ou GTP_SA, tout répond « pas prêt » et rien ne se passe.

   PLANS, YEAR, jusqua(), plusMois() et le début de la période sont les mêmes que dans js/abos.js et js/base.js : ils changent ensemble (l'essai le vérifie). */
const PROJET = 'transport-manager-pro', BASE = 'projects/' + PROJET + '/databases/(default)/documents', FS = 'https://firestore.googleapis.com/v1/';
const SITE = 'https://transport.saloumuniversservices-groupe.com', ORIGINES = [SITE, 'http://localhost:8123'];
export const PLANS = [{ id: 'depart', max: 5, price: 15000 }, { id: 'route', max: 15, price: 35000 }, { id: 'convoi', max: 40, price: 75000 }];
export const YEAR = 10;
const JOUR = 86400000, TRIAL_DAYS = 30, OLD_TRIAL = 60, OLD_BEFORE = Date.UTC(2026, 11, 28), GRACE_DAYS = 5;

/* ---------- Les calculs ---------- */
export function prixDe(p, mois) { return p.price * (mois === 12 ? YEAR : mois); }
/* Le total à demander pour que, les frais de Wave retirés, il reste le prix : 15 000 à 1 % → 15 152 */
export function avecFrais(prix, taux) { return taux > 0 ? Math.ceil(prix / (1 - taux / 100) - 1e-9) : prix; }
export function plusMois(ms, n) { const d = new Date(ms), j = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n); d.setUTCDate(Math.min(j, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate())); return d.getTime(); }
export function jusqua(c) {
  const plan = txt(c.plan);
  if (plan !== '' && plan !== 'essai') return nb(c.paidUntil) > 0 ? nb(c.paidUntil) : Infinity;
  const cr = nb(c.createdAt); if (cr <= 0) return Infinity;
  return Math.max(cr + (cr < OLD_BEFORE ? OLD_TRIAL : TRIAL_DAYS) * JOUR, nb(c.trialEnds));
}
export function debut(c, now) { const u = jusqua(c); return !isFinite(u) ? now : u >= now - GRACE_DAYS * JOUR ? u : now; }
function txt(v) { return v == null ? '' : String(v); }
function nb(v) { const n = Number(v); return isFinite(n) ? n : 0; }

/* ---------- Petits outils ---------- */
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const enc = (s) => new TextEncoder().encode(s);
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
async function hmac(secret, s) { const k = await crypto.subtle.importKey('raw', enc(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return hex(await crypto.subtle.sign('HMAC', k, enc(s))); }
function pareil(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
function rep(o, st, origin) {
  const h = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', Vary: 'Origin' };
  if (ORIGINES.includes(origin)) { h['Access-Control-Allow-Origin'] = origin; h['Access-Control-Allow-Headers'] = 'Authorization, Content-Type'; h['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS'; h['Access-Control-Max-Age'] = '86400'; }
  return new Response(st === 204 ? null : JSON.stringify(o), { status: st || 200, headers: h });
}
class Refus extends Error { constructor(mot, st) { super(mot); this.mot = mot; this.st = st || 400; } }
const pret = (env) => !!(env.WAVE_API_KEY && env.GTP_SA);

/* ---------- Qui parle ? L'identité Firebase du logiciel de transport ---------- */
let clesG = null, clesAt = 0;
async function qui(req) {
  const t = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, ''), p = t.split('.');
  if (p.length !== 3) throw new Refus('connexion', 401);
  let tete, corps; try { tete = JSON.parse(new TextDecoder().decode(deb64u(p[0]))); corps = JSON.parse(new TextDecoder().decode(deb64u(p[1]))); } catch (e) { throw new Refus('connexion', 401); }
  const lire = async () => { const r = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'); if (!r.ok) throw new Refus('réseau', 502); clesG = (await r.json()).keys; clesAt = Date.now(); };
  if (!clesG || Date.now() - clesAt > 3600000) await lire();
  let k = clesG.find((x) => x.kid === tete.kid); if (!k && Date.now() - clesAt > 60000) { await lire(); k = clesG.find((x) => x.kid === tete.kid); }
  const s = Date.now() / 1000;
  if (!k || tete.alg !== 'RS256' || corps.aud !== PROJET || corps.iss !== 'https://securetoken.google.com/' + PROJET || !(corps.exp > s) || !(corps.iat <= s + 300) || !corps.sub) throw new Refus('connexion', 401);
  const cle = await crypto.subtle.importKey('jwk', { kty: k.kty, n: k.n, e: k.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', cle, deb64u(p[2]), enc(p[0] + '.' + p[1]))) throw new Refus('connexion', 401);
  return { uid: corps.sub, jeton: t };
}

/* ---------- La base (Firestore, avec le compte de service) ---------- */
let jeton = '', jetonFin = 0, jetonDe = '';
async function acces(env) {
  if (jeton && jetonDe === env.GTP_SA && Date.now() < jetonFin) return jeton;
  const sa = JSON.parse(env.GTP_SA), s = Math.floor(Date.now() / 1000);
  if (sa.project_id !== PROJET) throw new Error('GTP_SA : mauvais projet');
  const t = b64u(enc(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))) + '.' + b64u(enc(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: s, exp: s + 3600 })));
  const der = deb64u(sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, ''));
  const cle = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + t + '.' + b64u(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', cle, enc(t))) });
  if (!r.ok) throw new Error('Google ' + r.status);
  const j = await r.json(); jeton = j.access_token; jetonFin = Date.now() + (nb(j.expires_in) - 120) * 1000; jetonDe = env.GTP_SA; return jeton;
}
function versV(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(versV) } };
  if (typeof v === 'object') return { mapValue: { fields: versF(v) } };
  return { stringValue: String(v) };
}
function versF(o) { const f = {}; Object.keys(o).forEach((k) => { if (o[k] !== undefined) f[k] = versV(o[k]); }); return f; }
function deV(v) {
  if ('integerValue' in v) return Number(v.integerValue); if ('doubleValue' in v) return v.doubleValue; if ('booleanValue' in v) return v.booleanValue; if ('stringValue' in v) return v.stringValue;
  if ('mapValue' in v) return deF(v.mapValue.fields || {}); if ('arrayValue' in v) return (v.arrayValue.values || []).map(deV); if ('timestampValue' in v) return Date.parse(v.timestampValue); return null;
}
function deF(f) { const o = {}; Object.keys(f || {}).forEach((k) => { o[k] = deV(f[k]); }); return o; }
async function base(env, chemin, corps, autre) {
  const r = await fetch(FS + chemin, { method: corps ? 'POST' : 'GET', headers: Object.assign({ Authorization: 'Bearer ' + (autre || await acces(env)) }, corps ? { 'Content-Type': 'application/json' } : {}), body: corps ? JSON.stringify(corps) : undefined });
  if (r.status === 404) return null;
  if (!r.ok) { const e = new Error('base ' + r.status); e.st = r.status; throw e; }
  return r.json();
}
async function lire(env, doc) { const j = await base(env, BASE + '/' + doc); return j ? deF(j.fields) : null; }
async function chercher(env, parent, coll, champ, valeur, max) {
  const j = await base(env, BASE + (parent ? '/' + parent : '') + ':runQuery', { structuredQuery: Object.assign({ from: [{ collectionId: coll }], limit: max || 100 }, champ ? { where: { fieldFilter: { field: { fieldPath: champ }, op: 'EQUAL', value: versV(valeur) } } } : {}) });
  return (j || []).filter((x) => x.document).map((x) => Object.assign(deF(x.document.fields), { _id: x.document.name.split('/').pop() }));
}
function ecrit(doc, o, seulement) { const w = { update: { name: BASE + '/' + doc, fields: versF(o) } }; if (seulement) w.updateMask = { fieldPaths: Object.keys(o).map((k) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(k) ? k : '`' + k + '`') }; return w; }
/* Tout est relu, puis écrit d'un seul geste ; si quelqu'un a écrit entre-temps, on recommence. */
async function dUnSeulGeste(env, docs, f) {
  for (let essai = 0; ; essai++) {
    const t = (await base(env, BASE + ':beginTransaction', { options: { readWrite: {} } })).transaction;
    const lus = {}; (await base(env, BASE + ':batchGet', { documents: docs.map((d) => BASE + '/' + d), transaction: t })).forEach((x) => { const n = (x.found ? x.found.name : x.missing || '').slice(BASE.length + 1); if (n) lus[n] = x.found ? deF(x.found.fields) : null; });
    const r = f(docs.map((d) => lus[d] || null));
    try { await base(env, BASE + ':commit', { writes: r.ecrire || [], transaction: t }); return r.rend; } catch (e) { if (essai >= 4 || (e.st !== 409 && e.st !== 503)) throw e; await new Promise((ok) => setTimeout(ok, 150 * (essai + 1))); }
  }
}

/* ---------- Wave ---------- */
async function wave(env, methode, chemin, corps) {
  const brut = corps ? JSON.stringify(corps) : '', h = { Authorization: 'Bearer ' + env.WAVE_API_KEY };
  if (corps) h['Content-Type'] = 'application/json';
  if (env.WAVE_SIGNING_SECRET) { const t = Math.floor(Date.now() / 1000); h['Wave-Signature'] = 't=' + t + ',v1=' + await hmac(env.WAVE_SIGNING_SECRET, t + brut); }
  const r = await fetch('https://api.wave.com' + chemin, { method: methode, headers: h, body: corps ? brut : undefined });
  if (!r.ok) { console.log('Wave ' + r.status + ' ' + methode + ' ' + chemin.split('/').slice(0, 4).join('/')); throw new Refus('wave', 502); }
  return r.json();
}
/* Le message de Wave est-il bien de Wave ? « Wave-Signature: t=…,v1=… », 5 minutes au plus */
async function signeParWave(env, req, brut) {
  if (!env.WAVE_HOOK_SECRET) return false;
  const p = (req.headers.get('Wave-Signature') || '').split(',').map((x) => x.trim().split('=')), t = (p.find((x) => x[0] === 't') || [])[1];
  if (!t || Math.abs(Date.now() / 1000 - Number(t)) > 300) return false;
  const bon = await hmac(env.WAVE_HOOK_SECRET, t + brut); return p.some((x) => x[0] === 'v1' && pareil(x[1] || '', bon));
}

/* ---------- 1) Commencer un paiement ---------- */
async function commencer(req, env) {
  const moi = await qui(req), b = await req.json().catch(() => ({})), now = Date.now();
  const regl = await lire(env, 'aboReglages/public') || {}, w = regl.wave || {}, taux = Math.min(10, Math.max(0, nb(w.fee)));
  let d;
  if (b.essai === true) {
    /* L'essai de l'éditeur : 100 F, sans abonnement. Seul lui peut lire « compteur » : ce sont les règles de la base qui le disent. */
    try { await base(env, BASE + '/aboReglages/compteur', null, moi.jeton); } catch (e) { throw new Refus('pas permis', 403); }
    d = { genre: 'essai', companyId: '', companyName: 'Essai de l\'éditeur', plan: '', months: 0, vehicles: 0, price: 100 };
  } else {
    if (w.on !== true) throw new Refus('éteint', 503);
    const p = PLANS.find((x) => x.id === b.plan), mois = b.months === 12 ? 12 : b.months === 1 ? 1 : 0; if (!p || !mois) throw new Refus('formule');
    const u = await lire(env, 'users/' + moi.uid); if (!u || u.role !== 'patron' || !txt(u.companyId)) throw new Refus('pas permis', 403);
    const co = await lire(env, 'companies/' + u.companyId); if (!co || co.ownerUid !== moi.uid) throw new Refus('pas permis', 403);
    if (!isFinite(jusqua(co))) throw new Refus('gratuit');
    const veh = (await chercher(env, 'companies/' + u.companyId, 'trucks', '', null, 300)).filter((x) => x.deleted !== true).length; if (veh > p.max) throw new Refus('trop de véhicules', 409);
    d = { genre: 'abo', companyId: u.companyId, companyName: txt(co.name), plan: p.id, months: mois, vehicles: veh, price: prixDe(p, mois), byName: txt(u.name), phone: txt(co.phone),
      buyer: { name: txt(co.name), address: txt(co.address), phone: txt(co.phone), email: txt(co.email), ninea: txt(co.ninea), rccm: txt(co.rccm), country: txt(co.country) } };
  }
  d.total = avecFrais(d.price, taux); d.fee = d.total - d.price; d.rate = taux; d.ownerUid = moi.uid;
  /* La même demande, encore ouverte depuis moins de 20 minutes : on rend la même adresse (jamais deux demandes pour un seul paiement) */
  const mes = await chercher(env, '', 'aboWave', 'ownerUid', moi.uid, 60);
  for (const x of mes.filter((x) => x.status === 'ouvert')) {
    if (x.genre === d.genre && x.plan === d.plan && x.months === d.months && x.total === d.total && now - x.createdAt < 20 * 60000 && x.url) return { ref: x._id, url: x.url, total: x.total, fee: x.fee, price: x.price };
  }
  if (mes.filter((x) => now - x.createdAt < 3600000).length >= 12) throw new Refus('trop de demandes', 429);
  const ref = 'g' + hex(crypto.getRandomValues(new Uint8Array(12)));
  const s = await wave(env, 'POST', '/v1/checkout/sessions', { amount: String(d.total), currency: 'XOF', client_reference: 'GTP-' + ref, success_url: SITE + '/merci.html', error_url: SITE + '/merci.html?non=1' });
  Object.assign(d, { status: 'ouvert', session: txt(s.id), url: txt(s.wave_launch_url), createdAt: now, updatedAt: now });
  await base(env, BASE + ':commit', { writes: [ecrit('aboWave/' + ref, d)] });
  return { ref, url: d.url, total: d.total, fee: d.fee, price: d.price };
}

/* ---------- 2) Régler : relu chez Wave, la somme exacte, une seule fois ---------- */
export async function regler(env, ref, d) {
  if (d.status === 'paye') return d;
  const s = await wave(env, 'GET', '/v1/checkout/sessions/' + encodeURIComponent(d.session)), now = Date.now();
  if (s.id !== d.session || s.client_reference !== 'GTP-' + ref) throw new Refus('autre paiement', 409);
  if (s.payment_status !== 'succeeded') {
    if (s.checkout_status === 'expired' && d.status === 'ouvert') { await base(env, BASE + ':commit', { writes: [ecrit('aboWave/' + ref, { status: 'ferme', updatedAt: now }, true)] }); d.status = 'ferme'; }
    return d;
  }
  const recu = nb(s.amount), juste = recu === d.total && s.currency === 'XOF', tid = txt(s.transaction_id);
  if (d.genre === 'essai') { await base(env, BASE + ':commit', { writes: [ecrit('aboWave/' + ref, { status: 'paye', got: recu, tid, paidAt: now, updatedAt: now }, true)] }); return Object.assign(d, { status: 'paye', got: recu }); }
  const abo = 'w-' + ref;
  return dUnSeulGeste(env, ['aboWave/' + ref, 'companies/' + d.companyId, 'aboReglages/compteur', 'abos/' + abo], ([x, co, cpt, deja]) => {
    if (!x || x.status === 'paye' || deja) return { rend: Object.assign({}, x || d, { status: 'paye', abo }) };
    const a = { kind: 'paie', companyId: d.companyId, companyName: d.companyName, ownerUid: d.ownerUid, byUid: d.ownerUid, byName: txt(d.byName), phone: txt(d.phone), plan: d.plan, months: d.months, vehicles: d.vehicles,
      amount: recu, price: d.price, fee: recu - d.price, mode: 'Wave', ref: tid, hasPhoto: false, buyer: d.buyer || {}, auto: true, createdAt: now, updatedAt: now };
    const fin = { status: 'paye', got: recu, tid, abo, paidAt: now, updatedAt: now };
    /* La somme n'est pas la bonne, ou l'entreprise n'est plus là : rien ne s'active tout seul, l'éditeur décide (« Paiements à confirmer ») */
    if (!juste || !co) { a.status = 'attente'; a.fee = 0; a.note = 'Wave a reçu ' + recu + ' ' + txt(s.currency) + ' au lieu de ' + d.total + ' XOF.'; return { ecrire: [ecrit('abos/' + abo, a), ecrit('aboWave/' + ref, fin, true)], rend: Object.assign({}, d, fin) }; }
    const y = new Date(now).getUTCFullYear(), n = nb((cpt || {})['n' + y]) + 1, de = debut(co, now), au = plusMois(de, d.months), k = { updatedAt: now }; k['n' + y] = n;
    Object.assign(a, { status: 'ok', okAt: now, okBy: 'Wave', from: de, until: au, no: 'ABO-' + y + '-' + ('000' + n).slice(-4), prev: { plan: txt(co.plan), paidUntil: nb(co.paidUntil), trialEnds: nb(co.trialEnds) } });
    return { ecrire: [ecrit('abos/' + abo, a), ecrit('companies/' + d.companyId, { plan: d.plan, paidUntil: au, updatedAt: now }, true), ecrit('aboReglages/compteur', k, true), ecrit('aboWave/' + ref, fin, true)], rend: Object.assign({}, d, fin, { until: au }) };
  });
}

/* ---------- 3) Où en est mon paiement ? ---------- */
async function etat(req, env, url) {
  const moi = await qui(req), ref = txt(url.searchParams.get('ref')); if (!/^g[0-9a-f]{24}$/.test(ref)) throw new Refus('ref');
  let d = await lire(env, 'aboWave/' + ref); if (!d || d.ownerUid !== moi.uid) throw new Refus('ref', 404);
  d = await regler(env, ref, d);
  return { status: d.status, abo: txt(d.abo), total: d.total };
}

/* ---------- 4) Wave nous prévient ---------- */
async function duWave(req, env) {
  const brut = await req.text(); if (!await signeParWave(env, req, brut)) throw new Refus('signature', 401);
  const e = JSON.parse(brut), s = e.data || {}, m = /^GTP-(g[0-9a-f]{24})$/.exec(txt(s.client_reference));
  if (!m || !/^checkout\.session\./.test(txt(e.type))) return { ok: true };   /* un autre paiement du même compte Wave : pas pour nous */
  const d = await lire(env, 'aboWave/' + m[1]); if (d) await regler(env, m[1], d);
  return { ok: true };
}
/* La ronde : un message de Wave perdu, un téléphone éteint… on demande nous-mêmes, pendant 3 jours */
export async function ronde(env) {
  if (!pret(env)) return 0;
  const now = Date.now(); let n = 0;
  for (const d of await chercher(env, '', 'aboWave', 'status', 'ouvert', 200)) {
    if (now - d.createdAt < 120000) continue;
    try { const r = await regler(env, d._id, d); if (r.status === 'paye') n++; else if (r.status === 'ouvert' && now - d.createdAt > 3 * JOUR) await base(env, BASE + ':commit', { writes: [ecrit('aboWave/' + d._id, { status: 'ferme', updatedAt: now }, true)] }); } catch (e) { console.log('ronde ' + e.message); }
  }
  return n;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), o = req.headers.get('Origin') || '', r = req.method + ' ' + url.pathname;
    if (req.method === 'OPTIONS') return rep(null, 204, o);
    try {
      if (r === 'GET /pret') return rep({ pret: pret(env), hook: !!env.WAVE_HOOK_SECRET }, 200, o);
      if (!pret(env)) return rep({ erreur: 'pas prêt' }, 503, o);
      if (r === 'POST /commencer') return rep(await commencer(req, env), 200, o);
      if (r === 'GET /etat') return rep(await etat(req, env, url), 200, o);
      if (r === 'POST /wave') return rep(await duWave(req, env), 200, o);
      return rep({ erreur: 'chemin' }, 404, o);
    } catch (e) { if (!(e instanceof Refus)) console.log('erreur ' + e.message); return rep({ erreur: e instanceof Refus ? e.mot : 'panne' }, e instanceof Refus ? e.st : 500, o); }
  },
  async scheduled(ev, env, ctx) { ctx.waitUntil(ronde(env)); }
};
