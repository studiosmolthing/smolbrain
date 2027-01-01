const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {readFileSync} = require('node:fs');
const {createServer} = require('node:http');
const path = require('node:path');

const docs = path.join(__dirname, '../docs');
const worker = readFileSync(path.join(docs, 'sw.js'), 'utf8');
const index = readFileSync(path.join(docs, 'index.html'), 'utf8');
const currentPwa = readFileSync(path.join(docs, 'pwa.js'), 'utf8');
const atlas = 'assets/tiny-ceo/motion-studio/sprites/v12/lulu.webp';
const sha = value => 'sha256-' + createHash('sha256').update(value).digest('base64');
// The previous client never activates a waiting worker itself; it reloads on controllerchange.
const legacyPwa = `
let ready = false;
navigator.serviceWorker.addEventListener('controllerchange', () => {
  if (ready) location.reload();
  ready = Boolean(navigator.serviceWorker.controller);
});
navigator.serviceWorker.register('./sw.js', {scope:'./', updateViaCache:'none'})
  .then(() => navigator.serviceWorker.ready).then(() => {
    ready = Boolean(navigator.serviceWorker.controller);
    document.querySelector('#offline-status').textContent = 'Offline ready';
  });
`;
function release(version, legacy = false) {
  const html = index.replace('<html lang="en">', `<html lang="en" data-release="${version}">`);
  const pwa = legacy ? legacyPwa : currentPwa;
  let sw = worker.replace(/const VERSION = "[^"]+";/, `const VERSION = "${version}";`)
    .replace(/"index.html": "sha256-[^"]+"/, `"index.html": "${sha(html)}"`)
    .replace(/"pwa.js": "sha256-[^"]+"/, `"pwa.js": "${sha(pwa)}"`);
  if (legacy) sw = sw.replace('await self.skipWaiting();', '');
  return {'index.html': html, 'sw.js': sw, 'pwa.js': pwa};
}

(async () => {
  let deployed = release('old', true), inconsistent = false, checks = 0;
  const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css',
    '.webp':'image/webp','.png':'image/png','.gif':'image/gif','.json':'application/json',
    '.webmanifest':'application/manifest+json'};
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (!url.pathname.startsWith('/smolbrain/')) { res.writeHead(404).end(); return; }
    const file = url.pathname.slice('/smolbrain/'.length) || 'index.html';
    if (file === 'sw.js') checks++;
    try {
      const body = inconsistent && file === 'index.html'
        ? release('stale')['index.html']
        : deployed[file] ?? readFileSync(path.join(docs, file));
      res.writeHead(200, {'Content-Type':types[path.extname(file)] || 'application/octet-stream',
        'Cache-Control':'no-store'}).end(body);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${server.address().port}/smolbrain/`;
  const browser = await chromium.launch({headless:true, args:['--no-sandbox','--disable-dev-shm-usage']});
  try {
    const context = await browser.newContext({serviceWorkers:'allow'});
    const page = await context.newPage();
    await page.goto(url + '#post-java-versions');
    await page.waitForFunction(() => navigator.serviceWorker.controller &&
      document.querySelector('#offline-status').textContent === 'Offline ready');
    await page.locator('.toggle').click();
    await page.locator('#post-java-versions .bookmark').click();
    await page.evaluate(async file => {
      // Wait until the optional file has been saved in the legacy cache.
      await (await fetch(file)).arrayBuffer();
    }, atlas);
    await page.waitForFunction(async file => Boolean(await caches.match(file)), atlas);
    const other = await context.newPage();
    await other.goto(url + '#blog');
    await other.waitForFunction(() => navigator.serviceWorker.controller &&
      document.querySelector('#offline-status').textContent === 'Offline ready');
    let reloads = 0, otherReloads = 0;
    page.on('framenavigated', frame => { if (frame === page.mainFrame()) reloads++; });
    other.on('framenavigated', frame => { if (frame === other.mainFrame()) otherReloads++; });
    // A partial CDN deployment returns different bytes for index.html. Reject the new cache.
    deployed = release('new');
    inconsistent = true;
    const rejected = await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      return new Promise((resolve, reject) => {
        reg.addEventListener('updatefound', () => {
          const next = reg.installing;
          next.addEventListener('statechange', () => {
            if (next.state === 'redundant') resolve(true);
            if (next.state === 'activated') reject(new Error('Incomplete release activated'));
          });
        }, {once:true});
        reg.update().catch(reject);
      });
    });
    assert.equal(rejected,true);
    assert.equal(await page.locator('html').getAttribute('data-release'),'old');
    await context.setOffline(true);
    await page.reload();
    assert.equal(await page.locator('html').getAttribute('data-release'),'old');
    assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
    await context.setOffline(false);

    // Once a complete release exists, the old open app migrates without a click.
    inconsistent = false;
    reloads = 0;
    otherReloads = 0;
    await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      await reg.update();
    });
    await Promise.all([page,other].map(tab => tab.waitForFunction(() =>
      document.documentElement.dataset.release === 'new' &&
      document.querySelector('#offline-status').textContent === 'Offline ready')));
    assert.equal(reloads,1);
    assert.equal(otherReloads,1);
    assert.equal(new URL(page.url()).hash,'#post-java-versions');
    assert.equal(new URL(other.url()).hash,'#blog');
    assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
    assert.equal(await page.locator('#post-java-versions .bookmark').getAttribute('aria-pressed'),'true');
    assert.ok(await page.evaluate(async file => Boolean(await caches.match(file)),atlas),
      'previously downloaded atlas remains cached');
    assert.equal(await page.evaluate(async () => (await caches.keys()).filter(k=>k.startsWith('smolbrain-v1:')).length),1);

    // The new client checks again when the connection returns; no manual update click.
    deployed = release('next');
    const beforeCheck = checks;
    reloads = 0;
    await context.setOffline(true);
    await context.setOffline(false);
    await page.waitForFunction(() => document.documentElement.dataset.release === 'next' &&
      document.querySelector('#offline-status').textContent === 'Offline ready');
    assert.ok(checks > beforeCheck);
    assert.equal(reloads,1);
    assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
    await context.setOffline(true);
    await page.reload();
    assert.equal(await page.locator('html').getAttribute('data-release'),'next');
    assert.equal(await page.locator('#post-java-versions .bookmark').getAttribute('aria-pressed'),'true');
    await context.close();
    console.log('PASS: automatic legacy upgrade, partial-deploy rejection, two tabs, reconnect, offline, local preferences and cached artwork');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
