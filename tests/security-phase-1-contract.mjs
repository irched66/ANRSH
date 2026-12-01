import fs from "node:fs";
import assert from "node:assert/strict";

const worker = fs.readFileSync("ANRSH-worker-counter.js","utf8");

const required = [
  ["two national accounts", /NATIONAL_EMAILS\s*=\s*new Set\(\["irched2521@gmail\.com",\s*"anrsh1994@gmail\.com"\]\)/],
  ["PBKDF2", /PBKDF2/],
  ["salt", /password_salt/],
  ["admin OTP challenge", /admin_otps/],
  ["OTP attempt limit", /attempts<5/],
  ["OTP issuance cooldown", /admin_otp_rate_limited/],
  ["session revocation", /revoked_at/],
  ["logout route", /\/api\/auth\/logout/],
  ["national-only invitation", /actor\.role!==["']national["']/],
  ["regional bureau scoping", /actor\.role==["']regional["']\s*\?\s*actor\.bureau/],
  ["wilaya uniqueness guard", /NOT EXISTS \(SELECT 1 FROM office_wilayas WHERE wilaya_code=\?/],
  ["AES-GCM document encryption", /AES-GCM/],
  ["encrypted document marker", /enc:v1:/],
  ["private admin file route", /\/api\/admin\/requests\/\(\[\^\/\]\+\)\/files/],
  ["payment amount from settings", /currentMembershipFee\(env\)/],
  ["20/80 allocation", /nationalShareDzd|regionalShareDzd/],
  ["card signature", /CARD_SIGNING_SECRET/],
  ["card verification route", /\/api\/card\/verify/],
  ["quarterly reports", /quarterly_reports/],
  ["renewal reminders", /generateRenewalReminders/],
  ["Arabic/French notification text", /تذكير بتجديد الانخراط/]
];

for (const [label, rx] of required) assert.match(worker, rx, label);

assert.doesNotMatch(worker, /public_file_url|r2\.dev|https?:\/\/[^\s"]*\/files\//i, "no public document URL pattern");
assert.match(worker, /return json\(\{error:["']unauthorized["']\},401\)/, "unauthorized guard exists");
assert.match(worker, /return json\(\{error:["']forbidden["']\},403\)/, "forbidden guard exists");

assert.match(worker, /function strongAdminPassword\(password\)/, "strong password helper");
assert.match(worker, /\[A-Z\].*\[a-z\].*\\d.*\[\^A-Za-z0-9\]/s, "password complexity checks");
\nconsole.log("security-phase-1 contract checks: PASS");
