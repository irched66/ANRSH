import assert from "node:assert/strict";
import fs from "node:fs";

const worker = fs.readFileSync("ANRSH-worker-counter.js", "utf8");

assert.ok(
  worker.includes("const token=randomHex(32), tokenHash=await sha256(token)"),
  "invitation token must be generated randomly and hashed before persistence"
);
assert.ok(
  worker.includes("token_hash,expires_at,used_at"),
  "invitation persistence must use token_hash and one-time state columns"
);
assert.ok(
  !worker.includes("INSERT INTO admin_invitations (id,email,role,bureau,token,"),
  "plaintext invitation token must not be persisted"
);
assert.ok(
  worker.includes("UPDATE admin_invitations SET used_at=? WHERE id=? AND used_at IS NULL"),
  "failed delivery must invalidate the invitation"
);
assert.ok(
  worker.includes("authAcceptInvitation") &&
  worker.includes("const tokenHash=await sha256(token)"),
  "acceptance must verify the presented token by hash"
);
assert.ok(
  worker.includes("invite.used_at||Number(invite.expires_at)<Date.now()"),
  "acceptance must reject used or expired invitations"
);

console.log("PASS invitation token secrecy and delivery-failure invalidation contract");
