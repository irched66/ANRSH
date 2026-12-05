import assert from "node:assert/strict";
import fs from "node:fs";

const worker = fs.readFileSync("ANRSH-worker-counter.js", "utf8");

const required = [
  "FILE_ENCRYPTION_KEY",
  "encryptFileData",
  "decryptFileData",
  "enc:v1:",
  "handleAdminFile",
  "required_document_missing",
  "document_encryption_not_configured",
  "member_payments",
  "payment_allocations",
  "national_share_dzd",
  "regional_share_dzd",
  "status='verified'",
  "quarterly_reports",
  "membership_year",
  "/api/card/verify"
];

for (const marker of required) {
  assert.ok(worker.includes(marker), "missing document/payment/card/report marker: " + marker);
}

assert.ok(
  worker.includes("if(!/^[a-f0-9]{64}$/i.test(String(env.FILE_ENCRYPTION_KEY||\"\\")))") ||
  worker.includes("fileEncryptionKey(env)"),
  "document encryption configuration guard missing"
);

assert.ok(
  worker.includes("return handleAdminFile") && worker.includes("requireAdmin(request,env)"),
  "private admin document access guard missing"
);

assert.ok(
  worker.includes("Math.floor(gross*0.2)") || worker.includes("gross*0.2"),
  "20% national allocation rule marker missing"
);

assert.ok(
  worker.includes("gross-national") || worker.includes("regionalShareDzd"),
  "80% regional allocation rule marker missing"
);

console.log("PASS documents/payment/card/report static contract");
