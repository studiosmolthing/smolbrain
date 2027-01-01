(() => {
  const install = document.querySelector('#install-app');
  const guide = document.querySelector('#install-guide');
  const status = document.querySelector('#offline-status');
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let promptEvent, registration, ready = false;
  const render = () => {
    install.hidden = standalone();
    status.textContent = ready ? (navigator.onLine ? 'Offline ready' : 'Offline · saved copy') :
      (navigator.onLine ? 'Preparing offline access…' : 'Offline copy unavailable');
  };
  const theme = document.querySelector('meta[name="theme-color"]');
  const refreshTheme = () => { theme.content = document.documentElement.dataset.theme === 'dark' ? '#0f1115' : '#ffffff'; };
  new MutationObserver(refreshTheme).observe(document.documentElement, {attributes:true,attributeFilter:['data-theme']});
  refreshTheme();

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    promptEvent = event;
    render();
  });
  window.addEventListener('appinstalled', () => { promptEvent = null; guide.hidden = true; render(); });
  install.addEventListener('click', async () => {
    if (promptEvent) {
      const event = promptEvent;
      promptEvent = null;
      await event.prompt();
      await event.userChoice;
      render();
    } else {
      guide.hidden = !guide.hidden;
      install.setAttribute('aria-expanded', String(!guide.hidden));
    }
  });
  let pendingCheck, lastCheck = 0, checkAgain = false;
  const checkForUpdate = (force = false) => {
    if (!registration || !navigator.onLine) return;
    if (pendingCheck) { checkAgain ||= force; return; }
    if (!force && Date.now() - lastCheck < 30_000) return;
    lastCheck = Date.now();
    pendingCheck = registration.update().catch(() => {}).finally(() => {
      pendingCheck = null;
      if (checkAgain) { checkAgain = false; checkForUpdate(true); }
    });
  };
  window.addEventListener('online', () => { render(); checkForUpdate(true); });
  window.addEventListener('offline', render);
  if (!('serviceWorker' in navigator) || !window.isSecureContext) {
    status.textContent = 'Offline access requires a supported browser and HTTPS';
    return;
  }
  render();
  let controller = navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    const next = navigator.serviceWorker.controller;
    // First install doesn't need a reload. A changed controller reloads each open tab once.
    if (controller && next && controller !== next && !reloading) {
      reloading = true;
      location.reload();
      return;
    }
    controller = next;
    ready = Boolean(next);
    render();
  });
  navigator.serviceWorker.register('./sw.js', {scope: './', updateViaCache: 'none'}).then(async reg => {
    registration = reg;
    const watchInstall = () => {
      const installing = reg.installing;
      installing?.addEventListener('statechange', () => {
        if (installing.state === 'redundant' && !navigator.serviceWorker.controller)
          status.textContent = 'Offline setup failed; try again online';
      });
    };
    reg.addEventListener('updatefound', watchInstall);
    watchInstall();
    // Resume checks also cover installed PWAs and tabs left open during a deployment.
    const checkVisible = () => { if (!document.hidden) checkForUpdate(); };
    window.addEventListener('focus', checkVisible);
    window.addEventListener('pageshow', checkVisible);
    document.addEventListener('visibilitychange', checkVisible);
    setInterval(checkVisible, 60_000);
    checkForUpdate(true);
    await navigator.serviceWorker.ready;
    ready = Boolean(navigator.serviceWorker.controller);
    render();
  }).catch(() => { status.textContent = 'Offline setup unavailable; try again online'; });
})();
