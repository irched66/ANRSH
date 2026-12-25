import assert from "node:assert/strict";
import fs from "node:fs";

const worker = fs.readFileSync("ANRSH-worker-counter.js", "utf8");

const required = [
  "async function requireAdmin",
  "actor.role",
  "actor.bureau",
  "WHERE bureau=?",
  "WHERE bureau = ?",
  "role='regional'",
  'role === "national"',
  "/api/admin/requests",
  "/api/admin/payments/",
  "/api/admin/requests/"
];

for (const marker of required) {
  assert.ok(worker.includes(marker), "missing role/bureau isolation marker: " + marker);
}

assert.ok(
  worker.includes('if(actor.role!=="national") return json({error:"forbidden"},403);') ||
  worker.includes('if (actor.role !== "national") return json({ error: "forbidden" }, 403);'),
  "national-only guard marker missing"
);

assert.ok(
  worker.includes("actor.bureau"),
  "regional actor bureau binding marker missing"
);

assert.ok(
  worker.includes("member.bureau") || worker.includes("m.bureau"),
  "member bureau scoping marker missing"
);

assert.ok(
  worker.includes("paymentReviewMatch") && worker.includes("approveMatch"),
  "protected admin mutation routes missing"
);

console.log("PASS role/bureau isolation static contract");
