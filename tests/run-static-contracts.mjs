import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";

const files = [
  "tests/verify-security-phase-1.mjs",
  "tests/national-bootstrap-contract.mjs",
  "tests/national-account-identity-contract.mjs",
  "tests/role-bureau-isolation-contract.mjs",
  "tests/duplicate-wilaya-isolation-contract.mjs",
  "tests/wilaya-assignment-guard-contract.mjs",
  "tests/documents-payment-card-report-contract.mjs",
  "tests/invitation-approval-contract.mjs",
  "tests/invitation-token-safety-contract.mjs",
  "tests/outbound-notifications-safety-contract.mjs",
  "tests/no-public-document-links-contract.mjs",
  "tests/document-audit-fail-closed-contract.mjs",
  "tests/document-upload-hardening-contract.mjs",
  "tests/document-download-authorization-contract.mjs",
  "tests/auth-hardening-regression.mjs",
  "tests/document-audit-fail-closed-contract.mjs",
  "tests/document-upload-hardening-contract.mjs",
  "tests/document-download-authorization-contract.mjs",
  "tests/documents-payment-card-report-contract.mjs",
  "tests/invitation-token-safety-contract.mjs",
  "tests/national-account-identity-contract.mjs",
  "tests/duplicate-wilaya-isolation-contract.mjs",
  "tests/wilaya-assignment-guard-contract.mjs",
  "tests/security-phase-1-contract.mjs",
  "tests/security-phase-1-static.mjs",
  "tests/security-phase-1-boundary.mjs"
];

for (const file of files) {
  const result = spawnSync(process.execPath, [file], {
    encoding: "utf8",
    stdio: "pipe"
  });
  assert.equal(
    result.status,
    0,
    `static contract failed: ${file}\nstdout:\n${result.stdout}\nstderr:\n${result.stderr}`
  );
  process.stdout.write(result.stdout);
}

console.log(`PASS static contract suite (${files.length} files)`);
