// Minimal cookieless metrics by default. Optional analytics storage requires affirmative consent.
(() => {
  const id = window.SMOL_ANALYTICS?.measurementId || '';
  const controls = document.querySelector('#analytics-controls');
  const button = document.querySelector('#analytics-settings');
  const panel = document.querySelector('#analytics-panel');
  const accept = document.querySelector('#analytics-accept');
  const decline = document.querySelector('#analytics-decline');
  const status = document.querySelector('#analytics-status');
  const siteUrl = window.SMOL_ANALYTICS?.siteUrl || '';
  if (!/^G-[A-Z0-9]+$/.test(id) || !siteUrl ||
      location.origin + location.pathname !== siteUrl) return;
  controls.hidden = false;
  const key = 'smolbrain-analytics-consent-v1';
  const cookiePath = new URL('./', location.href).pathname;
  const privacySignal = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
  let choice = 'basic', started = false, scriptLoaded = false, lastPage = '';
  try { choice = localStorage.getItem(key) || 'basic'; } catch {}
  if (!['basic','granted','denied'].includes(choice)) choice = 'basic';
  if (privacySignal) choice = 'denied';
  const allowed = () => choice !== 'denied' && !privacySignal;
  const consent = () => ({analytics_storage:choice === 'granted' ? 'granted' : 'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
  const render = () => {
    status.textContent = !allowed() ? 'Analytics off' : choice === 'granted' ? 'Analytics cookies enabled' : 'Basic metrics · no analytics cookies';
    accept.disabled = privacySignal;
  };
  const save = value => { try { localStorage.setItem(key,value); } catch {} };
  const currentPage = () => {
    const part = location.hash.slice(1).split('/');
    const route = part[0] === 'skill' ? 'skill-'+part[1] : part[0];
    const page = document.getElementById(route);
    return page?.classList.contains('detail') ?
      {route:page.id,title:page.querySelector('h1')?.textContent.trim() || page.id} :
      {route:'home',title:'SmolBrain'};
  };
  const send = (name, params) => {
    if (!allowed() || !started || !scriptLoaded || !navigator.onLine) return;
    const page=currentPage();
    window.gtag('event',name,{page_title:page.title,page_location:location.origin+location.pathname+'#'+page.route,...params});
  };
  const pageView = () => {
    if (!allowed() || !started || !scriptLoaded || !navigator.onLine) return;
    const page = currentPage();
    const base = location.origin+location.pathname;
    const url = base+'#'+page.route;
    if (lastPage === url) return;
    send('page_view',{page_title:page.title,page_location:url,page_referrer:lastPage || ''});
    lastPage = url;
  };
  const start = () => {
    if (!allowed() || !navigator.onLine) return;
    window['ga-disable-'+id] = false;
    if (started) {
      window.gtag('consent','update',consent());
      pageView(); return;
    }
    started = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function(){window.dataLayer.push(arguments);};
    window.gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    if (choice === 'granted') window.gtag('consent','update',consent());
    window.gtag('set','ads_data_redaction',true);
    window.gtag('js',new Date());
    window.gtag('config',id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,cookie_prefix:'smolbrain',cookie_path:cookiePath,page_location:location.origin+location.pathname+'#'+currentPage().route,page_referrer:''});
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(id);
    script.addEventListener('load',() => {
      scriptLoaded=true;
      if (allowed()) pageView();
    });
    script.addEventListener('error',() => { started=false;scriptLoaded=false;script.remove(); });
    document.head.append(script);
  };
  button.addEventListener('click',() => {panel.hidden=!panel.hidden;button.setAttribute('aria-expanded',String(!panel.hidden));});
  accept.addEventListener('click',() => {
    if (privacySignal) return;
    choice='granted';save('granted');render();panel.hidden=true;button.setAttribute('aria-expanded','false');start();
  });
  decline.addEventListener('click',() => {
    choice='denied';save('denied');lastPage='';window['ga-disable-'+id]=true;
    if (started) window.gtag('consent','update',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    // Remove first-party Analytics cookies from this public site when possible.
    // GitHub Pages apps share an origin, so delete only this stream's cookie.
    const cookies = ['smolbrain_ga','smolbrain_ga_'+id.slice(2)];
    for (const cookie of cookies) document.cookie=cookie+'=; Max-Age=0; Path='+cookiePath+'; SameSite=Lax';
    render();panel.hidden=true;button.setAttribute('aria-expanded','false');
  });
  const basic = document.querySelector('#analytics-basic');
  basic.disabled = privacySignal;
  basic.addEventListener('click',() => {
    if (privacySignal) return;
    // Reload after deleting prior first-party cookies so storage is denied from the next page load.
    choice='basic';save('basic');
    window['ga-disable-'+id]=true;
    const cookies = ['smolbrain_ga','smolbrain_ga_'+id.slice(2)];
    for (const cookie of cookies) document.cookie=cookie+'=; Max-Age=0; Path='+cookiePath+'; SameSite=Lax';
    location.reload();
  });
  window.addEventListener('hashchange',pageView);
  window.addEventListener('online',start);
  window.addEventListener('appinstalled',() => send('pwa_install',{platform:'supported_browser'}));
  window.addEventListener('smol:search-result',event => send('knowledge_search',{result_count:Math.min(100,Math.max(0,Number(event.detail.resultCount)||0))}));
  render();
  if (allowed()) start();
})();
