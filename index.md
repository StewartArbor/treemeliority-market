---
title: TreeMeliority Market
description: Find useful things and fun little discoveries.
lang: en
permalink: /
market_home: true
---
<div class="market shell" id="market">
  <section class="market-intro" aria-labelledby="market-title">
    <h1 id="market-title">Little things worth discovering.</h1>
    <button type="button" id="surprise-me" class="surprise-button" disabled><span aria-hidden="true">✦</span> Surprise me</button>
    <p>Here I share cool stuff I find in online shops — useful gadgets, fun finds and little treats.</p>
  </section>
  <div class="catalogue-toolbar" id="products">
    <nav class="category-filters" aria-label="Product categories">
      <a href="#products" data-filter="all" aria-current="true">All products</a>
      <a href="#useful" data-filter="useful">Useful Things</a>
      <a href="#fun" data-filter="fun">Fun Finds</a>
    </nav>
    <div class="catalogue-controls">
    <label class="price-filter">
      <span class="visually-hidden">Filter by price</span>
      <select id="price-filter">
        <option value="all">All prices</option>
        <option value="5">Under $5</option>
        <option value="10">Under $10</option>
        <option value="25">Under $25</option>
        <option value="50">Under $50</option>
      </select>
    </label>
    <label class="search-box" id="search-box" hidden>
      <span class="visually-hidden">Search products</span>
      <input id="product-search" type="search" placeholder="Search products" autocomplete="off">
    </label>
    </div>
  </div>
  <p class="affiliate-note" id="affiliate-note" hidden>Prices are approximate and can change. Check the shop for the current price. I may earn a commission when you shop through my links.</p>
  <div class="product-grid" id="product-grid"></div>
  <p class="affiliate-note" id="catalogue-error" role="status" hidden>Could not load products. Please refresh the page.</p>
  <div class="no-results" id="no-results" hidden role="status">
    <p>No products match your search.</p>
    <button type="button" id="clear-filters">Show all products</button>
  </div>
</div>
<script src="{{ '/assets/js/market.js?v=5' | relative_url }}" defer></script>
