# TreeMeliority Market

Public affiliate catalogue at https://market.treemeliority.org/

## One product entry

The public storefront reads active, published affiliate campaigns from the Cloudflare Worker's `/ads/catalogue` JSON route. The `_data/products.yml` file is retained for history, not used by the storefront.

In [the administration console](https://market.treemeliority.org/ads/admin), create or edit an affiliate campaign; supply its title, description, destination link, approved image URL, and select Useful Things or Fun Finds. Shop name and price are optional. Check Active and Show this product in Market. Saving a product publishes it to the catalogue and makes it eligible for ad rotation. Internal promotions are not listed.

Campaigns created before v0.4 will not appear until explicitly marked for the market.

## Deploy the Cloudflare Worker

Replace the existing Worker with `cloudflare/worker.js`. Keep your existing D1 binding named DB, ADMIN_PASSWORD secret, and /ads/* route. Visit the authenticated administration console once after deployment. It automatically creates the additional market_products table, preserving ad_campaigns and ad_events.

The updated Worker also preserves the existing click-tracking and admin form protection, including the same-origin referrer policy applied to admin pages.

Do not invent price data, availability or product details. Use approved affiliate destinations and permitted images.
