// Search the public pages already present in the offline app shell.
(() => {
  const button = document.querySelector('#search-open');
  const dialog = document.querySelector('#site-search');
  const input = document.querySelector('#search-input');
  const results = document.querySelector('#search-results');
  const status = document.querySelector('#search-status');
  const normalize = value => value.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
  const index = [...document.querySelectorAll('.detail[id]')].map(page => {
    const title = page.querySelector('h1')?.textContent.trim() || page.id;
    const summary = page.querySelector('p:not(.post-meta)')?.textContent.trim() || '';
    return {id:page.id, title, summary, text:normalize(page.textContent), titleKey:normalize(title)};
  });
  let previousFocus;
  const render = () => {
    const query = normalize(input.value);
    const words = query.split(' ').filter(Boolean);
    results.replaceChildren();
    if (!words.length) { status.textContent = 'Search learning notes, articles, templates and tools.'; return; }
    const matches = index.filter(item => words.every(word => item.text.includes(word) || item.titleKey.includes(word)))
      .map(item => ({...item, score:words.reduce((sum, word) => sum + (item.titleKey.includes(word) ? 10 : 1), 0)}))
      .sort((a,b) => b.score-a.score || a.title.localeCompare(b.title));
    status.textContent = matches.length ? `${matches.length} result${matches.length === 1 ? '' : 's'}` : 'No matching pages. Try a different keyword.';
    for (const item of matches.slice(0,15)) {
      const link = document.createElement('a');
      link.href = '#' + item.id;
      link.className = 'search-result';
      const name = document.createElement('strong');
      name.textContent = item.title;
      const summary = document.createElement('span');
      summary.textContent = item.summary.slice(0,150);
      link.append(name,summary);
      link.addEventListener('click', () => {
        // Record only aggregate search usage, never the typed text.
        window.dispatchEvent(new CustomEvent('smol:search-result',{detail:{resultCount:matches.length}}));
        dialog.close();
      });
      results.append(link);
    }
  };
  const open = () => {
    previousFocus = document.activeElement;
    if (!dialog.open) dialog.showModal();
    input.value = ''; render(); input.focus();
  };
  button.addEventListener('click', open);
  dialog.querySelector('[data-search-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => previousFocus?.focus());
  dialog.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault();dialog.close(); } });
  input.addEventListener('input', render);
  input.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown') { event.preventDefault(); results.querySelector('a')?.focus(); }
    if (event.key === 'Enter') { event.preventDefault(); results.querySelector('a')?.click(); }
  });
  document.addEventListener('keydown', event => {
    const editing = /INPUT|TEXTAREA|SELECT/.test(event.target.tagName) || event.target.isContentEditable;
    if ((event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) || (!editing && event.key === '/')) {
      event.preventDefault(); open();
    }
  });
})();
