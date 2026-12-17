import assert from "node:assert/strict";
import fs from "node:fs";

const worker = fs.readFileSync("ANRSH-worker-counter.js", "utf8");
const start = worker.indexOf("async function handleOfficeWilayas");
const end = worker.indexOf("async function handleOfficeProfile", start);
assert.ok(start >= 0 && end > start, "office wilaya handler must exist");
const handler = worker.slice(start, end);

assert.match(handler, /actor\.role==="national"\s*\?\s*await env\.DB\.prepare\([\s\S]*?WHERE bureau=\?/, "regional GET must be scoped to actor bureau");
assert.match(handler, /actor\.role==="national"\?cleanText\(body\.bureau,80\):actor\.bureau/, "regional POST must ignore client-supplied bureau");
assert.match(handler, /WHERE NOT EXISTS \(SELECT 1 FROM office_wilayas WHERE wilaya_code=\?\)/, "assignment must reject a wilaya already assigned to any bureau");
assert.match(handler, /INSERT INTO audit[\s\S]*?WHERE changes\(\)=1/, "successful assignment must be audited conditionally");
assert.match(handler, /results\[0\]\.meta\.changes!==1/, "conflicting assignment must not be reported as success");
assert.match(handler, /wilaya_already_assigned/, "duplicate assignment must return conflict");

console.log("PASS wilaya assignment authorization and duplicate guard contract");
