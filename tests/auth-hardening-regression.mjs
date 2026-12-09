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

console.log("auth hardening regression checks: PASS");
