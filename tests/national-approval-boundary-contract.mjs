import assert from "node:assert/strict";
import fs from "node:fs";

const worker = fs.readFileSync("ANRSH-worker-counter.js", "utf8");

function block(startMarker, endMarker, label) {
  const start = worker.indexOf(startMarker);
  const end = worker.indexOf(endMarker, start);
  assert.ok(start >= 0 && end > start, label + " boundaries must exist");
  return worker.slice(start, end);
}

const activate = block(
  "async function authActivateOfficer(",
  "\nfunction validIsoDate(",
  "regional officer activation"
);

// Only an authenticated National Office administrator may approve an account.
assert.match(activate, /const actor=await requireAdmin\(request,env\)/);
assert.match(activate, /if\(!actor\) return json\(\{error:"unauthorized"\},401\)/);
assert.match(activate, /if\(actor\.role!=="national"\) return json\(\{error:"forbidden"\},403\)/);

// Approval must activate a pending regional account only; it cannot promote
// a national account or reactivate an already-active account.
assert.match(
  activate,
  /UPDATE admin_users SET active=1 WHERE id=\? AND role='regional' AND active=0/
);
assert.match(activate, /regional_account_not_pending/);

// The audit write must be conditional on the account state changing exactly once.
assert.match(
  activate,
  /INSERT INTO audit \(at,actor,action,target\) SELECT \?,\?,\?,\? WHERE changes\(\)=1/
);
assert.match(activate, /results\[0\]\.meta\.changes!==1/);
assert.match(activate, /results\[1\]\.meta\.changes!==1/);

// Route must be POST-only and use the path account id, not a client-supplied role.
assert.match(
  worker,
  /if\(request\.method==="POST"&&activateMatch\) return authActivateOfficer/
);
assert.doesNotMatch(activate, /body\.role|body\.bureau|request\.json/);

console.log("PASS national-only regional officer approval contract");
