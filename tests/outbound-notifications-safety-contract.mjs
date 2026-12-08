import assert from "node:assert/strict";
import fs from "node:fs";

const worker = fs.readFileSync("ANRSH-worker-counter.js", "utf8");
const emailStart = worker.indexOf("async function sendEmail(");
const smsStart = worker.indexOf("async function sendTextbeeSMS(");
assert.ok(emailStart >= 0 && smsStart >= 0, "outbound provider functions must exist");

const emailBody = worker.slice(emailStart, worker.indexOf("\n}", emailStart) + 2);
const smsBody = worker.slice(smsStart, worker.indexOf("\n}", smsStart) + 2);
for (const [name, body] of [["email", emailBody], ["SMS", smsBody]]) {
  assert.ok(
    body.includes('env.ANRSH_OUTBOUND_NOTIFICATIONS !== "true"'),
    name + " must fail closed unless outbound notifications are explicitly enabled"
  );
  assert.ok(
    body.indexOf('env.ANRSH_OUTBOUND_NOTIFICATIONS !== "true"') < body.indexOf("fetch("),
    name + " must check the safety switch before network access"
  );
}
console.log("PASS outbound notifications fail-closed contract");
