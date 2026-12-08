import assert from "node:assert/strict";
import fs from "node:fs";

const worker = fs.readFileSync("ANRSH-worker-counter.js", "utf8");

const required = [
  "async function authCreateInvitation",
  "admin_invitations",
  "/api/admin/invitations",
  "async function authAcceptInvitation",
  "/api/auth/invitation/accept",
  "pending_national_approval",
  "async function authActivateOfficer",
  "/api/admin/officers/",
  "regional_account_activated",
  "actor.role!==\"national\""
];

for (const marker of required) {
  assert.ok(worker.includes(marker), "missing invitation/approval marker: " + marker);
}

assert.ok(
  worker.includes("expires_at>") || worker.includes("expires_at <"),
  "invitation expiry enforcement marker missing"
);
assert.ok(
  worker.includes("used_at") && worker.includes("used_at IS NULL"),
  "single-use invitation marker missing"
);
assert.ok(
  worker.includes("passwordDigest(password,salt)"),
  "regional password hashing marker missing"
);
assert.ok(
  worker.includes("active=0") && worker.includes("active=1"),
  "pending-to-approved activation markers missing"
);

console.log("PASS invitation and national approval static contract");
