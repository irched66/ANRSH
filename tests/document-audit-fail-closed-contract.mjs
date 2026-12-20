import assert from "node:assert/strict";
import fs from "node:fs";

const worker = fs.readFileSync("ANRSH-worker-counter.js", "utf8");
const start = worker.indexOf("async function handleAdminFile(");
const end = worker.indexOf("\nasync function handleAdminApprove(", start);
assert.ok(start >= 0 && end > start, "private document handler must exist");
const handler = worker.slice(start, end);

assert.match(handler, /const actor = await requireAdmin\(request, env\)/, "admin authentication required");
assert.match(handler, /actor\.role !== "national" && row\.bureau !== actor\.bureau/, "bureau isolation required");
assert.match(handler, /catch\s*\(e\)\s*\{[\s\S]*?document_decryption_failed[\s\S]*?\}/, "decryption failures must deny access");
assert.match(handler, /private_document_access/, "successful document access must be audited");
assert.match(handler, /document_access_audit_unavailable/, "audit failure must return a denial");
assert.match(handler, /return json\(\{ error: "document_access_audit_unavailable" \}, 503\)/, "audit failure must fail closed with 503");
assert.ok(handler.indexOf("private_document_access") < handler.indexOf("return new Response(bytes"), "audit must complete before document bytes are returned");
assert.match(handler, /content-disposition.*attachment/, "documents must be delivered as attachments");
assert.match(handler, /cache-control.*private, no-store/, "private document responses must not be cached");

console.log("PASS private document audit fail-closed contract");
