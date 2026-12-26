import fs from "node:fs";
import assert from "node:assert/strict";

const worker = fs.readFileSync("ANRSH-worker-counter.js", "utf8");

assert.match(worker, /const ADMIN_PASSWORD_ITERATIONS = (\d+);/, "PBKDF2 iteration constant missing");
const iterations = Number(worker.match(/const ADMIN_PASSWORD_ITERATIONS = (\d+);/)[1]);
assert.ok(iterations >= 310000, `PBKDF2 iterations too low: ${iterations}`);

assert.match(worker, /salt = randomHex\(16\)/, "per-account random salt generation missing");
assert.match(worker, /const tokenHash = await sha256\(token\)/, "session bearer must be hashed before lookup");
assert.match(worker, /revoked_at IS NULL/, "revoked sessions must be rejected");
assert.match(worker, /UPDATE admin_sessions SET revoked_at=/, "logout/session revocation write missing");
assert.match(worker, /attempts\) >= 5/, "OTP attempt ceiling missing");
assert.match(worker, /UPDATE admin_otps SET used_at=/, "OTP single-use invalidation missing");


assert.match(worker, /const NATIONAL_EMAILS = new Set\(\["irched2521@gmail\.com", "anrsh1994@gmail\.com"\]\)/, "national mailbox allow-list changed");
assert.match(worker, /value\.length >= 14 && value\.length <= 128/, "minimum password length/maximum input bound missing");
assert.match(worker, /\/\[A-Z\]\/\.test\(value\)/, "uppercase password requirement missing");
assert.match(worker, /\/\[a-z\]\/\.test\(value\)/, "lowercase password requirement missing");
assert.match(worker, /\/\\d\/\.test\(value\)/, "numeric password requirement missing");
assert.match(worker, /\/\[\^A-Za-z0-9\]\/\.test\(value\)/, "special-character password requirement missing");
assert.match(worker, /ADMIN_OTP_TTL_MS = 10 \* 60 \* 1000/, "admin OTP lifetime must remain short");
assert.match(worker, /ADMIN_SESSION_TTL_MS = 8 \* 60 \* 60 \* 1000/, "admin session lifetime must remain bounded");
assert.match(worker, /row\.id, Date\.now\(\) - 60 \* 1000/, "login OTP resend rate limit missing");
assert.match(worker, /failed_attempts,0\)\+1>=8/, "repeated password failure lockout missing");
assert.match(worker, /status:"pending_national_approval"/, "regional invitation must await national approval");
assert.match(worker, /UPDATE admin_sessions SET revoked_at=/, "logout must revoke the current session");
assert.match(worker, /expires_at > \?/, "session expiry must be enforced by the database query");

const printTokenStart = worker.indexOf("async function checkPrintToken(");
const printTokenEnd = worker.indexOf("\\nfunction algerianE164(", printTokenStart);
assert.ok(printTokenStart >= 0 && printTokenEnd > printTokenStart, "print-token verifier boundaries missing");
const printTokenVerifier = worker.slice(printTokenStart, printTokenEnd);
assert.match(printTokenVerifier, /typeof payload\\.ref === "string" && validRef\\(payload\\.ref\\)/,
  "print token must contain a valid member reference");
assert.match(printTokenVerifier, /Number\\.isSafeInteger\\(expiresAt\\)/,
  "print-token expiry must be an integer timestamp");
assert.match(printTokenVerifier, /expiresAt <= now \\+ PRINT_TTL_SECONDS/,
  "print-token expiry must not exceed the configured maximum lifetime");

console.log("auth hardening regression checks: PASS");
