(() => {
  const grid = document.getElementById('product-grid');
  if (!grid) return;
  const tabs = Array.from(document.querySelectorAll('[data-filter]'));
  const input = document.getElementById('product-search');
  const search = document.getElementById('search-box');
  const priceFilter = document.getElementById('price-filter');
  const disclosure = document.getElementById('affiliate-note');
  const noResults = document.getElementById('no-results');
  const failure = document.getElementById('catalogue-error');
  const clear = document.getElementById('clear-filters');

  function safeURL(value) {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
    } catch (_) { return null; }
  }
  function element(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content) node.textContent = content;
    return node;
  }
  function link(url, name) {
    const a = element('a', name);
    a.href = url;
    a.target = '_blank';
    a.rel = 'nofollow sponsored noopener';
    return a;
  }
  // Only exact, explicitly US-dollar prices qualify; no currency conversion or guessing.
  function usdPrice(value) {
    const s=String(value??'').trim();
    const number='(?:\\d{1,3}(?:,\\d{3})+(?:\\.\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?|\\.\\d{1,2})';
    const m=s.match(new RegExp('^(?:(?:US\\$|USD|\\$)\\s*('+number+')|('+number+')\\s*(?:USD|US\\$|\\$))$','i'));
    if(!m)return null;
    let raw=m[1]||m[2];
    if(/,\d{1,2}$/.test(raw)&&!raw.includes('.'))raw=raw.replace(',','.');
    else raw=raw.replace(/,/g,'');
    const n=Number(raw);return Number.isFinite(n)&&n>=0?n:null;
  }
  function productCard(p) {
    if (!p || typeof p.title !== 'string' || !p.title.trim()) return null;
    const url = safeURL(p.url);
    if (!url || !['useful','fun'].includes(p.category)) return null;
    const card = element('article', 'product-card');
    card.dataset.category = p.category;
    const image = safeURL(p.image_url);
    if (image) {
      const photo = link(url, 'product-photo');
      photo.setAttribute('aria-label', 'See ' + p.title);
      const img = element('img');
      img.alt = p.title;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      img.addEventListener('error', () => photo.remove(), { once: true });
      img.src = image;
      photo.append(img);
      card.append(photo);
    }
    const body = element('div', 'product-body');
    body.append(element('h2', '', p.title));
    if (typeof p.description === 'string' && p.description.trim()) body.append(element('p', 'product-description', p.description));
    if (typeof p.merchant === 'string' && p.merchant.trim()) body.append(element('p', 'merchant', p.merchant));
    const bottom = element('div', 'product-bottom');
    const price = typeof p.price === 'string' ? p.price.trim() : '';
    const usd=usdPrice(price);
    if(usd!==null)card.dataset.usd=String(usd);
    if (price) bottom.append(element('span', 'price', price));
    const shop = link(url, 'product-link');
    shop.textContent = price ? 'Shop now' : 'See price';
    const arrow = element('span', '', '↗');
    arrow.setAttribute('aria-hidden', 'true');
    shop.append(arrow);
    bottom.append(shop);
    body.append(bottom);
    card.append(body);
    return card;
  }
  const category = () => {
    const hash = location.hash.slice(1);
    if (hash === 'useful' || hash === 'essentials') return 'useful';
    if (hash === 'fun' || hash === 'curiosities') return 'fun';
    return 'all';
  };
  function update() {
    const filter = category();
    const query = (input?.value || '').trim().toLocaleLowerCase();
    const cards = Array.from(grid.querySelectorAll('.product-card'));
    const budget=priceFilter?.value||'all';
    let matches = 0;
    for (const card of cards) {
      const show = (filter === 'all' || card.dataset.category === filter) &&
        (!query || card.textContent.toLocaleLowerCase().includes(query)) &&
        (budget==='all'||(card.dataset.usd!==undefined&&Number(card.dataset.usd)<Number(budget)));
      card.hidden = !show;
      if (show) matches++;
    }
    for (const tab of tabs) {
      if (tab.dataset.filter === filter) tab.setAttribute('aria-current', 'true');
      else tab.removeAttribute('aria-current');
    }
    if (noResults) noResults.hidden = !cards.length || matches > 0;
  }
  async function load() {
    try {
      const r = await fetch('/ads/catalogue', {cache:'no-store', credentials:'omit'});
      // Before the new Worker is installed the route does not exist.
      if (r.status === 404) return;
      if (!r.ok) throw new Error('Catalogue request failed: ' + r.status);
      const data = await r.json();
      if (!Array.isArray(data.products)) throw new Error('Invalid catalogue');
      const cards = data.products.map(productCard).filter(Boolean);
      grid.replaceChildren(...cards);
      if (search) search.hidden = !cards.length;
      if (disclosure) disclosure.hidden = !cards.length;
      if (failure) failure.hidden = true;
      update();
    } catch (e) {
      console.warn(e);
      if (failure) failure.hidden = false;
    }
  }
  input?.addEventListener('input', update);
  priceFilter?.addEventListener('change', update);
  clear?.addEventListener('click', () => {
    if (input) input.value = '';
    if (priceFilter) priceFilter.value='all';
    location.hash = 'products';
    update();
  });
  window.addEventListener('hashchange', update);
  update();
  load();
})();
