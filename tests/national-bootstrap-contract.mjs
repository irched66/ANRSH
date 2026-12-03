import assert from "node:assert/strict";
import fs from "node:fs";

const worker = fs.readFileSync("ANRSH-worker-counter.js", "utf8");

const required = [
  '"/api/auth/bootstrap"',
  '"ANRSH_BOOTSTRAP_SECRET"',
  "accounts.length",
  "PBKDF2",
  "authLogout",
  "FILE_ENCRYPTION_KEY"
];

for (const marker of required) {
  assert.ok(worker.includes(marker), "missing bootstrap/security marker: " + marker);
}

assert.ok(
  worker.includes("accounts.length !== 2") || worker.includes("accounts.length !== 2"),
  "bootstrap must enforce exactly two national accounts"
);

assert.ok(
  worker.includes("admin_credentials") && worker.includes("admin_users"),
  "bootstrap must persist account identity and credential records separately"
);

assert.ok(
  worker.includes("email_otp") || worker.includes("otp"),
  "OTP flow marker missing"
);

assert.ok(
  !worker.includes("password: \"") &&
  !worker.includes("password:'"),
  "possible hard-coded password literal found in worker"
);

console.log("PASS national bootstrap static contract");
