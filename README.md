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

## Bulk product editor (v0.5)

Open [Products](https://market.treemeliority.org/ads/admin/products). Edit the grid, paste rows from a spreadsheet, select an existing CSV/TSV file, or paste a single listing using Quick Paste.

Spreadsheet columns (headers optional): Title, Description, Affiliate link, Image URL, Price, Shop, Category. Optional headers ID, Active and Visible support exports and updates. Products are staged until you choose Review changes and Save changes. New rows are paused by default; activate them and show them in Market as needed. A save is automatically split into batches of up to 20 products. Each batch is atomic; if a later batch fails, already saved products are retained and unsaved changes remain staged.

Quick Paste uses local parsing, not a paid AI service. Review the proposed title, description, links and category before saving. The actual affiliate link and approved image URL must be supplied if missing.

Deploy only cloudflare/worker.js. The associated bulk-client.js and bulk-server.js files are source references; the complete client and server are already embedded in worker.js. No new Cloudflare binding or database migration is necessary beyond the v0.4 automatic table setup.

## Quick Paste and publishing (v0.6)

Quick Paste accepts Markdown tables copied from chat, including linked URLs and separator rows, as well as ordinary product listings. The shop selector offers Temu, AliExpress, and Other (type any shop name). Shop detection from known affiliate URL hostnames is optional; check the actual merchant before publishing.

Click Publish in the row or Publish selected to save and enable the product both in Market and in ad rotation. Unpublish disables both, while saving other edits remains available via Review changes. The public price dropdown filters only explicit USD prices; unknown prices and other currencies are excluded from dollar thresholds. No currency conversion or live price checking is performed.
