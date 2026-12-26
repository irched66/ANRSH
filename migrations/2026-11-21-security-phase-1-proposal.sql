-- ANRSH DIGITAL — additive security phase 1 schema proposal
-- REVIEW ONLY. Do NOT execute against production D1 until reviewed and separately approved.
-- No existing tables or records are altered or deleted by this migration.

-- Individual administrator identity, credentials, sessions and one-time codes.
-- These tables are required by the Worker authentication and invitation routes.
CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL COLLATE NOCASE UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('national', 'regional')),
  bureau TEXT,
  active INTEGER NOT NULL DEFAULT 0 CHECK (active IN (0, 1)),
  created_at INTEGER NOT NULL,
  CHECK ((role = 'national' AND bureau IS NULL) OR (role = 'regional' AND bureau IS NOT NULL))
);

CREATE TABLE IF NOT EXISTS admin_credentials (
  admin_id TEXT PRIMARY KEY,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  password_changed_at INTEGER NOT NULL,
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER,
  FOREIGN KEY (admin_id) REFERENCES admin_users(id)
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  id TEXT PRIMARY KEY,
  admin_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at INTEGER NOT NULL,
  revoked_at INTEGER,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  FOREIGN KEY (admin_id) REFERENCES admin_users(id)
);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_admin_expiry
  ON admin_sessions(admin_id, expires_at);

CREATE TABLE IF NOT EXISTS admin_otps (
  id TEXT PRIMARY KEY,
  admin_id TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK (purpose IN ('login')),
  expires_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 5),
  used_at INTEGER,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (admin_id) REFERENCES admin_users(id)
);
CREATE INDEX IF NOT EXISTS idx_admin_otps_admin_purpose_created
  ON admin_otps(admin_id, purpose, created_at);

CREATE TABLE IF NOT EXISTS admin_invitations (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL COLLATE NOCASE,
  role TEXT NOT NULL CHECK (role = 'regional'),
  bureau TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at INTEGER NOT NULL,
  used_at INTEGER,
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (created_by) REFERENCES admin_users(id)
);
CREATE INDEX IF NOT EXISTS idx_admin_invitations_email_expiry
  ON admin_invitations(email, expires_at);

CREATE TABLE IF NOT EXISTS audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at INTEGER NOT NULL,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_audit_target_time ON audit(target, at);

-- National-to-regional office transfer ledger used by the finance API.
CREATE TABLE IF NOT EXISTS anrsh_regional_transfers (
  id TEXT PRIMARY KEY,
  bureau TEXT NOT NULL,
  amount_dzd INTEGER NOT NULL CHECK (amount_dzd > 0),
  period_start TEXT NOT NULL,
  period_end TEXT NOT NULL CHECK (period_end >= period_start),
  transfer_date TEXT NOT NULL,
  bank_reference TEXT NOT NULL,
  note TEXT,
  created_at INTEGER NOT NULL,
  created_by TEXT NOT NULL,
  UNIQUE (bureau, bank_reference)
);
CREATE INDEX IF NOT EXISTS idx_anrsh_regional_transfers_period
  ON anrsh_regional_transfers (bureau, period_start, period_end);
CREATE INDEX IF NOT EXISTS idx_anrsh_regional_transfers_date
  ON anrsh_regional_transfers (bureau, transfer_date);

CREATE TABLE IF NOT EXISTS member_payments (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL,
  member_ref TEXT NOT NULL,
  bureau TEXT NOT NULL,
  membership_year INTEGER NOT NULL,
  amount_dzd INTEGER NOT NULL CHECK (amount_dzd = 500),
  currency TEXT NOT NULL DEFAULT 'DZD' CHECK (currency = 'DZD'),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('bank_transfer', 'ccp', 'other')),
  receipt_ref TEXT,
  status TEXT NOT NULL DEFAULT 'pending_review'
    CHECK (status IN ('pending_review', 'verified', 'rejected', 'cancelled')),
  reviewed_by TEXT,
  reviewed_at INTEGER,
  rejection_reason TEXT,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (member_id) REFERENCES members(id),
  FOREIGN KEY (reviewed_by) REFERENCES admin_users(id)
);

CREATE INDEX IF NOT EXISTS idx_member_payments_bureau_year
  ON member_payments(bureau, membership_year);
CREATE INDEX IF NOT EXISTS idx_member_payments_member
  ON member_payments(member_id, membership_year);
CREATE INDEX IF NOT EXISTS idx_member_payments_status
  ON member_payments(status, created_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_payment_per_member_year
  ON member_payments(member_id, membership_year);

CREATE TABLE IF NOT EXISTS payment_allocations (
  id TEXT PRIMARY KEY,
  payment_id TEXT NOT NULL UNIQUE,
  member_id TEXT NOT NULL,
  bureau TEXT NOT NULL,
  membership_year INTEGER NOT NULL,
  gross_amount_dzd INTEGER NOT NULL CHECK (gross_amount_dzd = 500),
  national_share_dzd INTEGER NOT NULL CHECK (national_share_dzd = 100),
  regional_share_dzd INTEGER NOT NULL CHECK (regional_share_dzd = 400),
  allocated_at INTEGER NOT NULL,
  FOREIGN KEY (payment_id) REFERENCES member_payments(id),
  FOREIGN KEY (member_id) REFERENCES members(id)
);

CREATE INDEX IF NOT EXISTS idx_payment_allocations_bureau_year
  ON payment_allocations(bureau, membership_year);

CREATE TABLE IF NOT EXISTS member_card_tokens (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  issued_by TEXT,
  issued_at INTEGER NOT NULL,
  revoked_at INTEGER,
  FOREIGN KEY (member_id) REFERENCES members(id),
  FOREIGN KEY (issued_by) REFERENCES admin_users(id)
);

CREATE INDEX IF NOT EXISTS idx_member_card_tokens_member
  ON member_card_tokens(member_id, active);

CREATE TABLE IF NOT EXISTS quarterly_reports (
  id TEXT PRIMARY KEY,
  bureau TEXT NOT NULL,
  report_year INTEGER NOT NULL,
  quarter INTEGER NOT NULL CHECK (quarter BETWEEN 1 AND 4),
  generated_by TEXT,
  generated_at INTEGER NOT NULL,
  period_start TEXT NOT NULL,
  period_end TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'generated'
    CHECK (status IN ('generated', 'reviewed', 'sent')),
  reviewed_by TEXT,
  reviewed_at INTEGER,
  sent_at INTEGER,
  UNIQUE (bureau, report_year, quarter),
  FOREIGN KEY (generated_by) REFERENCES admin_users(id),
  FOREIGN KEY (reviewed_by) REFERENCES admin_users(id)
);

CREATE INDEX IF NOT EXISTS idx_quarterly_reports_period
  ON quarterly_reports(report_year, quarter, bureau);

CREATE TABLE IF NOT EXISTS notification_log (
  id TEXT PRIMARY KEY,
  member_id TEXT,
  recipient TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('email', 'sms', 'whatsapp_manual')),
  event_type TEXT NOT NULL
    CHECK (event_type IN ('application_received', 'approved', 'rejected', 'renewal_due', 'payment_verified', 'quarterly_report')),
  provider_message_id TEXT,
  status TEXT NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'sent', 'failed')),
  error_code TEXT,
  created_at INTEGER NOT NULL,
  sent_at INTEGER,
  FOREIGN KEY (member_id) REFERENCES members(id)
);

CREATE INDEX IF NOT EXISTS idx_notification_log_member
  ON notification_log(member_id, created_at);
CREATE INDEX IF NOT EXISTS idx_notification_log_status
  ON notification_log(status, created_at);

-- Preflight before applying: inspect existing cross-office duplicates with
-- SELECT wilaya_code, COUNT(DISTINCT bureau) AS office_count
-- FROM office_wilayas GROUP BY wilaya_code HAVING COUNT(DISTINCT bureau) > 1;
-- Resolve any reported duplicates through an approved data correction before this index.
-- This database-level constraint closes the concurrent-assignment race.
CREATE UNIQUE INDEX IF NOT EXISTS idx_office_wilayas_global_unique
  ON office_wilayas(wilaya_code);

-- Security notes:
-- 1) The payment receipt remains in the existing private document store; receipt_ref is metadata only.
-- 2) The QR contains a random opaque token. Store only its hash here; public verification must also
--    check current member approval and verified payment status.
-- 3) Do not store OTP values, password values, or full message bodies in notification_log.
-- 4) Each verified 500 DZD payment is allocated as 100 DZD national (20%) and 400 DZD regional (80%).
--    payment_allocations is the auditable per-payment ledger; reconcile it before any remittance.
