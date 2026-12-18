(() => {
  const grid = document.getElementById('product-grid');
  if (!grid) return;
  const cards = Array.from(grid.querySelectorAll('.product-card'));
  const tabs = Array.from(document.querySelectorAll('[data-filter]'));
  const input = document.getElementById('product-search');
  const noResults = document.getElementById('no-results');
  const clear = document.getElementById('clear-filters');
  const category = () => {
    const hash = location.hash.slice(1);
    if (hash === 'useful' || hash === 'essentials') return 'useful';
    if (hash === 'fun' || hash === 'curiosities') return 'fun';
    return 'all';
  };
  function update() {
    const filter = category();
    const query = (input?.value || '').trim().toLocaleLowerCase();
    let matches = 0;
    for (const card of cards) {
      const show = (filter === 'all' || card.dataset.category === filter) &&
        (!query || card.textContent.toLocaleLowerCase().includes(query));
      card.hidden = !show;
      if (show) matches++;
    }
    for (const tab of tabs) {
      if (tab.dataset.filter === filter) tab.setAttribute('aria-current', 'true');
      else tab.removeAttribute('aria-current');
    }
    if (noResults) noResults.hidden = !cards.length || matches > 0;
  }
  input?.addEventListener('input', update);
  clear?.addEventListener('click', () => {
    if (input) input.value = '';
    location.hash = 'products';
    update();
  });
  window.addEventListener('hashchange', update);
  update();
})();
