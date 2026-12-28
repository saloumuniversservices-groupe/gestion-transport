const { chromium } = require('./node_modules/playwright-core'), quoi = process.argv[2] || 'facture';
(async () => {
  const b = await chromium.connectOverCDP('http://127.0.0.1:9333'), pg = b.contexts()[0].pages().find(p => /localhost/.test(p.url()));
  pg.on('pageerror', e => console.log('ERREUR PAGE', e.message));
  if (quoi === 'facture') {
    console.log('ETAT', await pg.evaluate(() => JSON.stringify({ win: window.GTP_WIN, inst: GTP.install.can(), ua: navigator.userAgent, taille: innerWidth + 'x' + innerHeight, zoom: devicePixelRatio })));
    await pg.evaluate(() => { GTP.go('invoices'); }); await pg.waitForTimeout(1200);
    await pg.locator('#content [data-go^="invoice/"]').first().click(); await pg.waitForTimeout(1200);
    await pg.locator('.docbar [data-arg=voir]').click(); await pg.waitForTimeout(3000);
    const c = pg.locator('.sheet [data-v=client]'), n = await c.count(); console.log('CLIENT', n);
    await (n ? c : pg.locator('.sheet [data-v=share]')).click(); await pg.waitForTimeout(1500);
    console.log('MESSAGE', await pg.evaluate(() => (document.querySelector('.toast') || {}).textContent));
  }
  if (quoi === 'imprimer') { pg.evaluate(() => document.querySelector('.sheet [data-v=print]').click()).catch(() => { }); await new Promise(ok => setTimeout(ok, 2500)); }
  if (quoi === 'telecharger') { await pg.locator('.sheet [data-v=dl]').click(); await pg.waitForTimeout(1500); }
  if (quoi === 'plein') { await pg.evaluate(() => { history.back(); }); await pg.waitForTimeout(800); console.log('TOUCHE', await pg.locator('.t-full').count()); await pg.locator('.t-full').first().click(); await pg.waitForTimeout(800); console.log('PLEIN', await pg.evaluate(() => !!document.fullscreenElement + ' ' + innerWidth + 'x' + innerHeight)); }
  if (quoi === 'normal') { await pg.locator('.t-full').first().click(); await pg.waitForTimeout(800); console.log('NORMAL', await pg.evaluate(() => !!document.fullscreenElement + ' ' + innerWidth + 'x' + innerHeight)); }
  process.exit(0);
})().catch(e => { console.log('ERREUR PAS', quoi, e.message.slice(0, 600)); process.exit(0); });
