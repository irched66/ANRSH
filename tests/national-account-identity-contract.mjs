import assert from "node:assert/strict";
import fs from "node:fs";

const worker = fs.readFileSync("ANRSH-worker-counter.js", "utf8");

assert.ok(
  worker.includes('const NATIONAL_EMAILS = new Set(["irched2521@gmail.com", "anrsh1994@gmail.com"]);'),
  "the two approved national mailbox identities must be explicit and exact"
);

assert.ok(
  worker.includes("NATIONAL_EMAILS.has(email)") || worker.includes("NATIONAL_EMAILS.has(normalizedEmail)"),
  "national account allow-list must be enforced during bootstrap/authentication"
);

assert.ok(
  worker.includes("admin_users") && worker.includes("admin_credentials"),
  "identity and password records must remain separate"
);

assert.ok(
  worker.includes("account_key") || worker.includes("email"),
  "bootstrap must persist an independent account identity key"
);

console.log("PASS national account identity contract");
