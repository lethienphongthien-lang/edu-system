import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { verifyWebhook } from "../src/lib/payos.ts";

const key = "k3y";
const sign = (s: string) => crypto.createHmac("sha256", key).update(s).digest("hex");
test("webhook: chữ ký đúng/sai", () => {
  const data = { orderCode: 123, amount: 99000, description: "LN123", note: null };
  const sig = sign("amount=99000&description=LN123&note=&orderCode=123");
  assert.equal(verifyWebhook(data, sig, key), true);
  assert.equal(verifyWebhook({ ...data, amount: 1 }, sig, key), false);
  assert.equal(verifyWebhook(data, "abc", key), false);
  assert.equal(verifyWebhook(undefined, sig, key), false);
  assert.equal(verifyWebhook(data, sig, ""), false);
});
