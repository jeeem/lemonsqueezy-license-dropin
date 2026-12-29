ALTER TABLE tenants ADD COLUMN buyer_email TEXT;
ALTER TABLE tenants ADD COLUMN checkout_session_id TEXT;
ALTER TABLE tenants ADD COLUMN recovery_code_hash TEXT;

CREATE TABLE IF NOT EXISTS pending_imports (
  tenant_id TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  key_count INTEGER NOT NULL,
  byte_size INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
