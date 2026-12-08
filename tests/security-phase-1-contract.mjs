import fs from "node:fs";
import assert from "node:assert/strict";

const worker = fs.readFileSync("ANRSH-worker-counter.js", "utf8");

const checks = [
  ["two national accounts", /NATIONAL_EMAILS\s*=\s*new Set\(\["irched2521@gmail\.com",\s*"anrsh1994@gmail\.com"\]\)/],
  ["PBKDF2 password hashing", /PBKDF2/],
  ["per-account password salt", /password_salt/],
  ["OTP records and attempt limit", /admin_otps/],
  ["OTP five-attempt limit", /attempts<5/],
  ["OTP cooldown", /admin_otp_rate_limited/],
  ["session revocation", /revoked_at/],
  ["logout route", /\/api\/auth\/logout/],
  ["regional bureau binding", /actor\.bureau/],
  ["national-only invitation approval", /actor\.role!==["']national["']/],
  ["wilaya duplicate guard", /NOT EXISTS \(SELECT 1 FROM office_wilayas WHERE wilaya_code=\?/],
  ["AES-GCM document encryption", /AES-GCM/],
  ["encrypted document marker", /enc:v1:/],
  ["private document route", /handleAdminFile/],
  ["payment review", /handleAdminPaymentReview/],
  ["national and regional allocation", /nationalShareDzd/],
  ["card signature", /CARD_SIGNING_SECRET/],
  ["card verification", /\/api\/card\/verify/],
  ["quarterly reports", /quarterly_reports/],
  ["renewal reminders", /generateRenewalReminders/],
  ["Arabic renewal notification", /تذكير بتجديد الانخراط/],
  ["email outbound fail-closed switch", /async function sendEmail[\s\S]*?ANRSH_OUTBOUND_NOTIFICATIONS !== "true"/],
  ["SMS outbound fail-closed switch", /async function sendTextbeeSMS[\s\S]*?ANRSH_OUTBOUND_NOTIFICATIONS !== "true"/]
];

for (const [label, pattern] of checks) {
  assert.match(worker, pattern, label + " missing");
}

assert.doesNotMatch(worker, /public_file_url|r2\.dev|https?:\/\/[^\s"]*\/files\//i,
  "documents must not be exposed through public file URLs");
assert.match(worker, /function strongAdminPassword\(password\)/,
  "strong password validation helper missing");

console.log("security-phase-1 contract checks: PASS");
