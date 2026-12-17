import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

const files = [
  "ANRSH-worker-counter.js",
  "tests/verify-security-phase-1.mjs",
  "tests/national-bootstrap-contract.mjs",
  "tests/role-bureau-isolation-contract.mjs",
  "tests/documents-payment-card-report-contract.mjs",
  "tests/invitation-approval-contract.mjs",
  "tests/invitation-token-safety-contract.mjs",
  "tests/wilaya-assignment-guard-contract.mjs",
  "tests/outbound-notifications-safety-contract.mjs",
  "tests/no-public-document-links-contract.mjs",
  "tests/auth-hardening-regression.mjs",
  "tests/run-static-contracts.mjs"
];

for (const file of files) {
  const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  assert.equal(result.status, 0, `syntax check failed: ${file}\n${result.stderr}`);
  process.stdout.write(`PASS syntax ${file}\n`);
}

console.log(`PASS syntax suite (${files.length} files)`);
