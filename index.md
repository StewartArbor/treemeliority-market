---
title: TreeMeliority Market
description: Find useful things and fun little discoveries.
lang: en
permalink: /
market_home: true
---
{% assign products = site.data.products | where: "active", true %}
<div class="market shell" id="market">
  <section class="market-intro" aria-labelledby="market-title">
    <h1 id="market-title">Find something you <span>like.</span></h1>
    <p>Useful things and fun little discoveries.</p>
  </section>

  <div class="catalogue-toolbar" id="products">
    <nav class="category-filters" aria-label="Product categories">
      <a href="#products" data-filter="all" aria-current="true">All products</a>
      <a href="#useful" data-filter="useful">Useful Things</a>
      <a href="#fun" data-filter="fun">Fun Finds</a>
    </nav>
    {% if products.size > 0 %}
    <label class="search-box">
      <span class="visually-hidden">Search products</span>
      <input id="product-search" type="search" placeholder="Search products" autocomplete="off">
    </label>
    {% endif %}
  </div>
  {% if products.size > 0 %}
  <p class="affiliate-note">We may earn a commission when you shop through our links.</p>
  {% endif %}
  <div class="product-grid" id="product-grid">
    {% for product in products %}
      {% if product.affiliate_url and product.title %}
        {% include product-card.html product=product %}
      {% endif %}
    {% endfor %}
  </div>
  <div class="no-results" id="no-results" hidden role="status">
    <p>No products match your search.</p>
    <button type="button" id="clear-filters">Show all products</button>
  </div>
</div>
<script src="{{ '/assets/js/market.js' | relative_url }}" defer></script>
