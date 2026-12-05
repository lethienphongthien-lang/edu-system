import test from "node:test";
import assert from "node:assert/strict";
import { signSso, verifySso, renewSso, ssoMatchesPassword, safeNext, ssoEnabled } from "./sso.ts";

process.env.EDU_SSO_SECRET = "x".repeat(40);

test("ký rồi xác thực được, sai chữ ký thì từ chối", () => {
  const t = signSso("acc1", "hash1")!;
  assert.equal(verifySso(t)?.accountId, "acc1");
  assert.equal(verifySso(t.slice(0, -2) + "AA"), null);
  assert.equal(verifySso("rac.roi"), null);
  assert.equal(verifySso(undefined), null);
});
test("đổi mật khẩu thì dấu vết không còn khớp", () => {
  const p = verifySso(signSso("acc1", "hash1"))!;
  assert.equal(ssoMatchesPassword(p, "hash1"), true);
  assert.equal(ssoMatchesPassword(p, "hash2"), false);
});
test("gia hạn giữ nguyên iat", () => {
  const old = signSso("acc1", "h", Math.floor(Date.now() / 1000) - 3600)!;
  const p = verifySso(renewSso(old))!;
  assert.equal(p.iat, verifySso(old)!.iat);
});
test("hết hạn thì từ chối", () => {
  const old = signSso("acc1", "h", Math.floor(Date.now() / 1000) - 31 * 86400)!;
  assert.equal(verifySso(old), null);
});
test("không có khóa thì SSO tắt", () => {
  const k = process.env.EDU_SSO_SECRET;
  delete process.env.EDU_SSO_SECRET;
  assert.equal(ssoEnabled(), false);
  assert.equal(signSso("a", "h"), null);
  process.env.EDU_SSO_SECRET = k;
});
test("safeNext chặn chuyển hướng ra ngoài và vòng lặp /login", () => {
  assert.equal(safeNext("/dashboard?x=1"), "/dashboard?x=1");
  assert.equal(safeNext("//evil.com"), "/");
  assert.equal(safeNext("https://evil.com"), "/");
  assert.equal(safeNext("/\\evil.com"), "/");
  assert.equal(safeNext("/login?next=/a"), "/");
  assert.equal(safeNext(null), "/");
});
