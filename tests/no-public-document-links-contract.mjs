import assert from "node:assert/strict";
import fs from "node:fs";

const worker = fs.readFileSync("ANRSH-worker-counter.js", "utf8");

assert.match(worker, /async function handleAdminFile\s*\(/,
  "private document handler missing");

assert.doesNotMatch(worker, /public_file_url|r2\.dev|https?:\/\/[^\s"]*\/files\//i,
  "public document URL pattern must not be present");

assert.match(worker, /no-store/,
  "responses must use no-store cache policy");

assert.match(worker, /authorization|x-admin-session|admin_session/i,
  "document access must be authenticated");

assert.match(worker, /decryptFileData\(/,
  "document download must decrypt stored content before delivery");

console.log("PASS private-document delivery contract");