-- Optional manual fallback; the Worker creates this table on the first authenticated admin visit.
CREATE TABLE IF NOT EXISTS market_products (
  campaign_id TEXT PRIMARY KEY REFERENCES ad_campaigns(id) ON DELETE CASCADE,
  category TEXT NOT NULL DEFAULT 'fun' CHECK (category IN ('useful','fun')),
  merchant TEXT NOT NULL DEFAULT '',
  price TEXT NOT NULL DEFAULT '',
  visible INTEGER NOT NULL DEFAULT 0 CHECK (visible IN (0,1))
);
