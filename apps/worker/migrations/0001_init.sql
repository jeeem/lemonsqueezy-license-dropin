CREATE TABLE IF NOT EXISTS tenants (
  id TEXT PRIMARY KEY,
  admin_token_hash TEXT NOT NULL,
  plan TEXT NOT NULL DEFAULT 'free',
  key_limit INTEGER NOT NULL DEFAULT 25,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS license_keys (
  id INTEGER NOT NULL,
  tenant_id TEXT NOT NULL,
  key TEXT NOT NULL,
  status TEXT NOT NULL,
  activation_limit INTEGER,
  expires_at TEXT,
  created_at TEXT NOT NULL,
  disabled INTEGER NOT NULL DEFAULT 0,
  subscription_active INTEGER NOT NULL DEFAULT 1,
  store_id INTEGER,
  order_id INTEGER,
  order_item_id INTEGER,
  product_id INTEGER,
  product_name TEXT,
  variant_id INTEGER,
  variant_name TEXT,
  customer_id INTEGER,
  customer_name TEXT,
  customer_email TEXT,
  PRIMARY KEY (tenant_id, key)
);

CREATE INDEX IF NOT EXISTS idx_license_keys_tenant ON license_keys (tenant_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_license_keys_tenant_id ON license_keys (tenant_id, id);

CREATE TABLE IF NOT EXISTS instances (
  id TEXT NOT NULL,
  tenant_id TEXT NOT NULL,
  license_key_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL,
  deactivated_at TEXT,
  PRIMARY KEY (tenant_id, id)
);

CREATE INDEX IF NOT EXISTS idx_instances_key ON instances (tenant_id, license_key_id);
