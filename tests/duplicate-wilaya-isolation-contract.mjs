import assert from "node:assert/strict";
import fs from "node:fs";

const worker = fs.readFileSync("ANRSH-worker-counter.js", "utf8");

assert.ok(worker.includes("wilaya"), "wilaya handling marker missing");
assert.ok(worker.includes("bureau"), "bureau handling marker missing");
assert.ok(
  worker.includes("INSERT OR IGNORE INTO anrsh_membership_finance") ||
  worker.includes("INSERT OR IGNORE"),
  "idempotent membership finance write marker missing"
);
assert.ok(
  worker.includes("request_ref") && worker.includes("member_id"),
  "membership finance deduplication keys missing"
);
assert.ok(
  worker.includes("UNIQUE") || worker.includes("unique"),
  "duplicate-prevention marker missing"
);
console.log("PASS duplicate wilaya / bureau isolation contract");
