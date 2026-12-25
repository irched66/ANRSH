import assert from "node:assert/strict";
import fs from "node:fs";

const worker = fs.readFileSync("ANRSH-worker-counter.js", "utf8");

const required = [
  "function authBootstrap",
  "function authLogin",
  "function authVerify",
  "function authLogout",
  "PBKDF2",
  "FILE_ENCRYPTION_KEY",
  "encryptFileData",
  "decryptFileData",
  "/api/admin/invitations",
  "/api/admin/officers/",
  "/api/admin/wilayas",
  "/api/admin/reports",
  "nationalShareDzd",
  "regionalShareDzd",
  "card/verify",
  "renewal_due"
];

for (const marker of required) {
  assert.ok(worker.includes(marker), "missing security marker: " + marker);
}

assert.ok(
  worker.includes("role===\"national\"") || worker.includes('role === "national"'),
  "national role scoping marker missing"
);
assert.ok(
  worker.includes("actor.bureau"),
  "bureau scoping marker missing"
);
assert.ok(
  worker.includes("WHERE NOT EXISTS (SELECT 1 FROM office_wilayas WHERE wilaya_code=?)"),
  "duplicate wilaya prevention marker missing"
);
assert.ok(
  worker.includes("document_encryption_not_configured"),
  "fail-closed document encryption marker missing"
);

console.log("PASS static security-phase-1 markers");
