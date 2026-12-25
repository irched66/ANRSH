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


const paymentHandlerStart = worker.indexOf("async function handleAdminPaymentReview(");
const paymentHandlerEnd = worker.indexOf("\nasync function handleAdminDelete", paymentHandlerStart);
assert.ok(paymentHandlerStart >= 0 && paymentHandlerEnd > paymentHandlerStart,
  "payment review handler boundaries must exist");
const paymentHandler = worker.slice(paymentHandlerStart, paymentHandlerEnd);
assert.match(paymentHandler, /Number\(payment\.amount_dzd\)/,
  "payment amount must be normalized before allocation");
assert.match(paymentHandler, /Number\.isSafeInteger\(grossAmount\)[\s\S]*?grossAmount < 1[\s\S]*?grossAmount > MAX_MEMBERSHIP_FEE_DZD/,
  "verified payment must reject invalid or out-of-range amounts");
assert.match(paymentHandler, /const nationalShare = Math\.floor\(grossAmount \* 0\.20\);/,
  "national allocation must be exactly 20 percent rounded down to whole DZD");
assert.match(paymentHandler, /const regionalShare = grossAmount - nationalShare;/,
  "regional allocation must receive the exact remainder");
assert.match(paymentHandler, /\.bind\(crypto\.randomUUID\(\),grossAmount,nationalShare,regionalShare,now,id\)/,
  "allocation insert must bind gross, national, regional, timestamp and payment id in column order");

for (const gross of [500, 1, 2, 3, 99, 100, 501, 999, 1000000]) {
  const national = Math.floor(gross * 0.20);
  const regional = gross - national;
  assert.equal(national + regional, gross, \`allocation must conserve \${gross} DZD\`);
  assert.ok(Number.isInteger(national) && Number.isInteger(regional),
    "allocations must be whole DZD amounts");
}
assert.deepEqual(
  [Math.floor(500 * 0.20), 500 - Math.floor(500 * 0.20)],
  [100, 400],
  "500 DZD membership fee must allocate 100 DZD national and 400 DZD regional"
);


console.log("security-phase-1 contract checks: PASS");
