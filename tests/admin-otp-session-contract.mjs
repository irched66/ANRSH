import fs from "node:fs";
import assert from "node:assert/strict";

const worker = fs.readFileSync("ANRSH-worker-counter.js", "utf8");

function section(start, end) {
  const a = worker.indexOf(start);
  const b = worker.indexOf(end, a);
  assert.ok(a >= 0 && b > a, `missing Worker section: ${start}`);
  return worker.slice(a, b);
}

const verify = section("async function authVerify(", "\nasync function authMe(");
const guard = section("async function requireAdmin(", "\nasync function authBootstrap(");
const logout = section("async function authLogout(", "\n\nasync function authCreateInvitation(");

assert.match(verify, /SELECT id,admin_id,code_hash,expires_at,attempts,used_at FROM admin_otps WHERE id=\? AND purpose='login'/,
  "OTP lookup must be restricted to login challenges");
assert.match(verify, /!row \|\| row\.used_at \|\| Number\(row\.expires_at\) < Date\.now\(\)/,
  "used or expired OTPs must be rejected");
assert.match(verify, /Number\(row\.attempts\) >= 5/,
  "OTP verification must enforce the attempt ceiling");
assert.match(verify, /UPDATE admin_otps SET used_at=\? WHERE id=\? AND used_at IS NULL AND expires_at>\? AND attempts<5/,
  "OTP consumption must be conditional, single-use, unexpired and under the attempt ceiling");
assert.match(verify, /if \(!consumed\.meta \|\| consumed\.meta\.changes !== 1\) return json\(\{ error: "code_already_used" \}, 409\)/,
  "session creation must stop unless this request consumed the OTP");
assert.ok(verify.indexOf("consumed.meta.changes !== 1") < verify.indexOf("INSERT INTO admin_sessions"),
  "session insertion must occur only after successful OTP consumption");
assert.match(verify, /const candidate = await sha256\(row\.admin_id \+ ":login:" \+ code\)/,
  "OTP verification must bind the code to its administrator and purpose");
assert.match(verify, /const tokenHash = await sha256\(token\)/,
  "session bearer must be hashed before persistence");
assert.match(verify, /INSERT INTO admin_sessions \(id,admin_id,token_hash,expires_at,revoked_at,created_at,last_seen_at\)/,
  "session must persist only the token hash and bounded expiry");

assert.match(guard, /s\.revoked_at IS NULL AND s\.expires_at > \?/,
  "revoked or expired sessions must not authenticate");
assert.match(guard, /u\.active = 1/,
  "inactive administrators must not authenticate");
assert.match(logout, /UPDATE admin_sessions SET revoked_at=\? WHERE token_hash=\? AND revoked_at IS NULL/,
  "logout must revoke the current bearer session");

console.log("admin OTP single-use and session lifecycle contract: PASS");
