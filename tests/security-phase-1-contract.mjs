import fs from "node:fs";
import assert from "node:assert/strict";

const worker = fs.readFileSync("ANRSH-worker-counter.js", "utf8");
const frontend = fs.readFileSync("index.html", "utf8");
const migration = fs.readFileSync("migrations/2026-11-21-security-phase-1-proposal.sql", "utf8");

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
assert.match(paymentHandler, /decision === "verified" && grossAmount !== 500/,
  "verified payment must enforce the fixed 500 DZD membership fee");
assert.match(worker, /if \(amount !== 500\) throw new Error\("membership_settings_unavailable"\)/,
  "public membership fee configuration must reject values other than 500 DZD");
assert.match(worker, /function authAcceptInvitation\([\s\S]*?!strongAdminPassword\(password\)/,
  "regional invitation acceptance must enforce the same strong password policy as national accounts");
assert.match(paymentHandler, /const nationalShare = Math\.floor\(grossAmount \* 0\.20\);/,
  "national allocation must be exactly 20 percent rounded down to whole DZD");
assert.match(paymentHandler, /const regionalShare = grossAmount - nationalShare;/,
  "regional allocation must receive the exact remainder");
assert.match(paymentHandler, /\.bind\(crypto\.randomUUID\(\),grossAmount,nationalShare,regionalShare,now,id\)/,
  "allocation insert must bind gross, national, regional, timestamp and payment id in column order");

for (const gross of [500, 1, 2, 3, 99, 100, 501, 999, 1000000]) {
  const national = Math.floor(gross * 0.20);
  const regional = gross - national;
  assert.equal(national + regional, gross, `allocation must conserve ${gross} DZD`);
  assert.ok(Number.isInteger(national) && Number.isInteger(regional),
    "allocations must be whole DZD amounts");
}
assert.deepEqual(
  [Math.floor(500 * 0.20), 500 - Math.floor(500 * 0.20)],
  [100, 400],
  "500 DZD membership fee must allocate 100 DZD national and 400 DZD regional"
);


function sourceBlock(startMarker, endMarker, label) {
  const start = worker.indexOf(startMarker);
  const end = worker.indexOf(endMarker, start);
  assert.ok(start >= 0 && end > start, label + " boundaries must exist");
  return worker.slice(start, end);
}

const deleteHandler = sourceBlock(
  "async function handleAdminDelete(",
  "\n\nasync function handleAdminCardRevoke(",
  "member deletion handler"
);
assert.match(deleteHandler, /deletion_disabled_retention_policy/);
assert.doesNotMatch(deleteHandler, /\.run\(|\.batch\(|\bDELETE\s+FROM\b/i,
  "member deletion endpoint must not mutate or delete records");

const documentHandler = sourceBlock(
  "async function handleAdminFile(",
  "\nasync function handleAdminApprove(",
  "private document handler"
);
for (const [label, pattern] of [
  ["document request requires an administrator", /requireAdmin\(request, env\)/],
  ["document access is bureau-scoped", /row\.bureau !== actor\.bureau/],
  ["document payload is decrypted server-side", /decryptFileData\(file\.data,env\)/],
  ["document access is audited", /private_document_access/],
  ["document access fails closed when audit fails", /document_access_audit_unavailable/],
  ["document response is not cached", /private, no-store/],
  ["document response blocks MIME sniffing", /nosniff/]
]) assert.match(documentHandler, pattern, label);

const cardVerifyHandler = sourceBlock(
  "async function handleCardVerify(",
  "\nasync function handlePrintCheck(",
  "public QR verification handler"
);
for (const [label, pattern] of [
  ["QR token is hash-looked-up", /c\.token_hash=\?/],
  ["revoked cards are rejected", /c\.revoked_at IS NULL/],
  ["inactive cards are rejected", /c\.active=1/],
  ["locked members are rejected", /m\.status='unlocked'/],
  ["only verified payments qualify", /p\.status='verified'/],
  ["only current membership year qualifies", /membership_year=CAST\(strftime/]
]) assert.match(cardVerifyHandler, pattern, label);

const printCheckHandler = sourceBlock(
  "async function handlePrintCheck(",
  "\nasync function handleAdminList(",
  "card print authorization handler"
);
assert.match(printCheckHandler, /checkPrintToken\(token, env\)/);
assert.match(printCheckHandler, /status='unlocked'/);
assert.match(printCheckHandler, /p\.status='verified'/);
assert.match(printCheckHandler, /membership_year=CAST\(strftime/);
assert.match(printCheckHandler, /p\.amount_dzd=500/);
assert.match(cardVerifyHandler, /p\.amount_dzd=500/);
assert.match(worker, /p\.status='verified' AND p\.amount_dzd=500/,
  "member OTP verification must require the exact verified 500 DZD fee");

const cardRevokeHandler = sourceBlock(
  "async function handleAdminCardRevoke(",
  "\n\n// ===== ANRSH individual administrator authentication",
  "membership card revocation handler"
);
assert.match(cardRevokeHandler, /requireAdmin\(request, env\)/);
assert.match(cardRevokeHandler, /actor\.role !== "national" && member\.bureau !== actor\.bureau/);
assert.match(cardRevokeHandler, /SET active=0,revoked_at=\?/);
assert.match(cardRevokeHandler, /membership_card_revoked/);
assert.match(cardRevokeHandler, /WHERE changes\(\)>0/);
assert.ok(worker.includes("cardRevokeMatch") && worker.includes("handleAdminCardRevoke"), "card revoke route must be registered");
assert.match(worker, /active_card_count/);

assert.doesNotMatch(frontend, /https:\/\/anrsh-ap-dev\.irched2521\.workers\.dev/,
  "development frontend must not hardcode the Worker that is bound to the live D1 database");
assert.match(frontend, /window\.ANRSH_API_BASE_OVERRIDE/);
assert.match(frontend, /if\(!API_BASE\)throw new Error\("staging_api_not_configured"\)/);
assert.match(frontend, /adRevokeCard/);

assert.match(frontend, /if\(el\("rp_submit"\)\)el\("rp_submit"\)\.style\.display=""/,
  "report submission control must become available after successful D1 admin login");
assert.match(frontend, /await loadReports\(\)/,
  "saved reports must refresh after admin login");
assert.match(frontend, /reportOffice\.disabled=ADMIN_ME\.role!=="national"/,
  "regional admins must see their own bureau selected and locked in report UI");


for (const table of ["admin_users","admin_credentials","admin_sessions","admin_otps","admin_invitations","audit","anrsh_regional_transfers"]) {
  assert.match(migration, new RegExp("CREATE TABLE IF NOT EXISTS " + table + "\\b"),
    "security proposal must create Worker-required table: " + table);
}

console.log("security-phase-1 contract checks: PASS");
