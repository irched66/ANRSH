import assert from "node:assert/strict";
import fs from "node:fs";

const worker = fs.readFileSync("ANRSH-worker-counter.js", "utf8");
const start = worker.indexOf("async function handleCreateRequest(");
const end = worker.indexOf("\nasync function handleVerify(", start);
assert.ok(start >= 0 && end > start, "member upload handler must exist");
const handler = worker.slice(start, end);

assert.match(handler, /multipart_form_required/, "uploads must require multipart form data");
assert.match(handler, /request_too_large[\s\S]*?413/, "request body must have an upper bound");
assert.match(handler, /document_encryption_not_configured[\s\S]*?503/, "uploads must fail closed without encryption key");
assert.match(handler, /ALLOWED_FILE_TYPES\.has\(item\.type\)/, "MIME allow-list required");
assert.match(handler, /item\.size > MAX_FILE_BYTES/, "per-file size limit required");
assert.match(handler, /total > MAX_TOTAL_BYTES/, "aggregate size limit required");
assert.match(handler, /fileSignatureMatches\(bytes, item\.type\)/, "actual file signature must match declared MIME");
assert.match(handler, /data: await encryptFileData\(bytes,env\), encrypted: true/, "stored upload must be AES-GCM encrypted");
assert.match(handler, /required_document_missing/, "all required member documents must be present");

const signatureStart = worker.indexOf("function fileSignatureMatches(");
const signatureEnd = worker.indexOf("\nasync function fileEncryptionKey(", signatureStart);
assert.ok(signatureStart >= 0 && signatureEnd > signatureStart, "file signature validator must exist");
const signature = worker.slice(signatureStart, signatureEnd);
for (const marker of ['"image/jpeg"', '"image/png"', '"image/webp"', '"application/pdf"']) {
  assert.ok(signature.includes(marker), `signature validation missing for ${marker}`);
}

const encryptionStart = worker.indexOf("async function encryptFileData(");
const encryptionEnd = worker.indexOf("\nasync function decryptFileData(", encryptionStart);
assert.ok(encryptionStart >= 0 && encryptionEnd > encryptionStart, "document encryption function must exist");
const encryption = worker.slice(encryptionStart, encryptionEnd);
assert.match(encryption, /crypto\.getRandomValues\(new Uint8Array\(12\)\)/, "AES-GCM must use a fresh 96-bit IV");
assert.match(encryption, /name:"AES-GCM"/, "AES-GCM encryption required");
assert.match(encryption, /"enc:v1:"/, "encrypted records must carry a version marker");

console.log("PASS private document upload hardening contract");
