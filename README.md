# TreeMeliority Market

Public affiliate catalogue at https://market.treemeliority.org/

## Add merchandise

The current storefront uses `_data/products.yml`. Use `essentials` for Useful Things and `curiosities` for Fun Finds. Each product needs a real title and affiliate destination. Set `active: true` to publish it. Provide a merchant-approved photo URL, short friendly description, and current price if available; do not invent product details or pricing.

The Cloudflare Worker serving `/ads/*` is a separate deployment. Its D1 campaign registry and the public catalogue have not yet been synchronized. A future catalogue API can remove duplicate entry.

The privacy and contact pages should be updated when a private contact form, email address, or new data collection is introduced.
