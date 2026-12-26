import sqlite3
from pathlib import Path

db = sqlite3.connect(":memory:")
db.execute("PRAGMA foreign_keys = ON")
db.executescript("""
CREATE TABLE members (id TEXT PRIMARY KEY);
CREATE TABLE office_wilayas (bureau TEXT NOT NULL, wilaya_code TEXT NOT NULL, wilaya_name TEXT, UNIQUE(bureau,wilaya_code));
""")
sql = Path("migrations/2026-11-21-security-phase-1-proposal.sql").read_text(encoding="utf-8")
db.executescript(sql)

# Authentication schema must be self-contained in the proposal.
required_tables = {"admin_users", "admin_credentials", "admin_sessions", "admin_otps", "admin_invitations", "audit", "anrsh_regional_transfers"}
actual_tables = {row[0] for row in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
assert required_tables <= actual_tables, f"Missing auth tables: {required_tables - actual_tables}"

db.execute("INSERT INTO admin_users(id,email,role,bureau,active,created_at) VALUES ('admin-test','admin@example.invalid','national',NULL,1,1790000000000)")
db.execute("INSERT INTO admin_credentials(admin_id,password_hash,password_salt,password_changed_at) VALUES ('admin-test','hash','salt',1790000000000)")
db.execute("INSERT INTO admin_sessions(id,admin_id,token_hash,expires_at,created_at,last_seen_at) VALUES ('session-test','admin-test','token-hash',1790001000000,1790000000000,1790000000000)")
db.execute("INSERT INTO admin_otps(id,admin_id,code_hash,purpose,expires_at,created_at) VALUES ('otp-test','admin-test','code-hash','login',1790001000000,1790000000000)")
db.execute("INSERT INTO admin_invitations(id,email,role,bureau,token_hash,expires_at,created_by,created_at) VALUES ('invite-test','regional@example.invalid','regional','office-test','invite-hash',1790001000000,'admin-test',1790000000000)")
db.execute("INSERT INTO audit(at,actor,action,target) VALUES (1790000000000,'admin@example.invalid','test','target-test')")
db.execute("""INSERT INTO anrsh_regional_transfers(id,bureau,amount_dzd,period_start,period_end,transfer_date,bank_reference,created_at,created_by)
VALUES ('transfer-test','bureau-test',400,'2026-01-01','2026-03-31','2026-04-01','bank-ref-test',1790000000000,'admin-test')""")

db.execute("INSERT INTO members(id) VALUES ('member-test')")
db.execute("""INSERT INTO member_payments
(id,member_id,member_ref,bureau,membership_year,amount_dzd,currency,payment_method,receipt_ref,status,reviewed_by,reviewed_at,created_at)
VALUES ('payment-test','member-test','ANR-TEST','bureau-test',2026,500,'DZD','other','receipt-test','verified','admin-test',1790000000000,1790000000000)""")
db.execute("""INSERT INTO payment_allocations
(id,payment_id,member_id,bureau,membership_year,gross_amount_dzd,national_share_dzd,regional_share_dzd,allocated_at)
VALUES ('allocation-test','payment-test','member-test','bureau-test',2026,500,100,400,1790000000000)""")
assert db.execute("SELECT national_share_dzd,regional_share_dzd FROM payment_allocations").fetchone() == (100,400)
db.execute("""INSERT INTO member_card_tokens(id,member_id,token_hash,active,issued_at)
VALUES ('card-test','member-test','hash-test',1,1790000000000)""")
db.execute("""INSERT INTO quarterly_reports
(id,bureau,report_year,quarter,generated_at,period_start,period_end,payload_json,status)
VALUES ('report-test','bureau-test',2026,1,1790000000000,'2026-01-01','2026-03-31','{}','generated')""")
db.execute("""INSERT INTO notification_log
(id,recipient,channel,event_type,status,created_at)
VALUES ('notice-test','admin@example.invalid','email','quarterly_report','sent',1790000000000)""")
db.execute("INSERT INTO office_wilayas(bureau,wilaya_code,wilaya_name) VALUES ('office-a','16','Alger')")
try:
    db.execute("INSERT INTO office_wilayas(bureau,wilaya_code,wilaya_name) VALUES ('office-b','16','Alger')")
    raise AssertionError("Global wilaya uniqueness constraint did not reject a duplicate")
except sqlite3.IntegrityError:
    pass
assert db.execute("PRAGMA foreign_key_check").fetchall() == []
print("D1 proposal migration passed auth and transfer schema, FK, payment allocation, card, report, notification and wilaya uniqueness checks.")
