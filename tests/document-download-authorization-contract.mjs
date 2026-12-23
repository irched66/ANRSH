import assert from "node:assert/strict";
import fs from "node:fs";

const worker = fs.readFileSync("ANRSH-worker-counter.js", "utf8");
const start = worker.indexOf("async function handleAdminFile(");
const end = worker.indexOf("\nasync function handleAdminApprove", start);
assert.ok(start >= 0 && end > start, "private document handler boundaries must exist");
const handler = worker.slice(start, end);

const positions = {
  authenticate: handler.indexOf("await requireAdmin(request, env)"),
  rejectUnauthenticated: handler.indexOf('json({ error: "unauthorized" }, 401)'),
  validateType: handler.indexOf("FILE_KEYS.includes(type)"),
  loadMember: handler.indexOf('SELECT bureau, files FROM members WHERE id = ?'),
  rejectCrossBureau: handler.indexOf('json({ error: "forbidden" }, 403)'),
  rejectMissingMember: handler.indexOf('json({ error: "member_not_found" }, 404)'),
  decrypt: handler.indexOf("decryptFileData(file.data,env)"),
  audit: handler.indexOf('INSERT INTO audit (at,actor,action,target) VALUES (?,?,?,?)'),
  rejectAuditFailure: handler.indexOf('json({ error: "document_access_audit_unavailable" }, 503)'),
  response: handler.indexOf("return new Response(bytes,")
};

for (const [name, position] of Object.entries(positions)) {
  assert.ok(position >= 0, "document download must include " + name);
}
assert.ok(positions.authenticate < positions.rejectUnauthenticated);
assert.ok(positions.rejectUnauthenticated < positions.validateType);
assert.ok(positions.validateType < positions.loadMember);
assert.ok(positions.loadMember < positions.rejectCrossBureau);
assert.ok(positions.rejectCrossBureau < positions.rejectMissingMember);
assert.ok(positions.rejectMissingMember < positions.decrypt);
assert.ok(positions.decrypt < positions.audit);
assert.ok(positions.audit < positions.rejectAuditFailure);
assert.ok(positions.rejectAuditFailure < positions.response,
  "no document response may be returned before the access audit succeeds");

assert.match(handler, /cache-control": "private, no-store"/,
  "private downloads must not be cached");
assert.match(handler, /content-disposition": `attachment;/,
  "private documents must be downloaded as attachments");
assert.match(handler, /x-content-type-options": "nosniff"/,
  "download response must prevent MIME sniffing");

console.log("PASS private document download authorization and audit order");
