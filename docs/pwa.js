(() => {
  const install = document.querySelector('#install-app');
  const guide = document.querySelector('#install-guide');
  const status = document.querySelector('#offline-status');
  const update = document.querySelector('#app-update');
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let promptEvent, registration, ready = false, reloadOnChange = false;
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
  window.addEventListener('online', () => { render(); registration?.update().catch(() => {}); });
  window.addEventListener('offline', render);
  update.addEventListener('click', () => {
    if (!registration?.waiting) return;
    reloadOnChange = true;
    update.disabled = true;
    registration.waiting.postMessage({type: 'ACTIVATE_UPDATE'});
  });
  if (!('serviceWorker' in navigator) || !window.isSecureContext) {
    status.textContent = 'Offline access requires a supported browser and HTTPS';
    return;
  }
  render();
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloadOnChange || ready) { location.reload(); return; }
    ready = Boolean(navigator.serviceWorker.controller);
    render();
  });
  navigator.serviceWorker.register('./sw.js', {scope: './', updateViaCache: 'none'}).then(async reg => {
    registration = reg;
    const showUpdate = () => { if (reg.waiting && navigator.serviceWorker.controller) update.hidden = false; };
    showUpdate();
    reg.addEventListener('updatefound', () => {
      const installing = reg.installing;
      installing?.addEventListener('statechange', () => {
        showUpdate();
        if (installing.state === 'redundant' && !navigator.serviceWorker.controller)
          status.textContent = 'Offline setup failed; try again online';
      });
    });
    await navigator.serviceWorker.ready;
    ready = Boolean(navigator.serviceWorker.controller);
    render();
  }).catch(() => { status.textContent = 'Offline setup unavailable; try again online'; });
})();
