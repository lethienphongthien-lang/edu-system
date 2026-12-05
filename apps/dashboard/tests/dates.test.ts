import test from "node:test";
import assert from "node:assert/strict";
import { addDays, vnDay, vnStart } from "../src/lib/dates.ts";

test("vnDay tính theo giờ Việt Nam, không theo UTC", () => {
  assert.equal(vnDay(new Date("2026-12-05T18:30:00Z")), "2026-12-06"); // 01:30 sáng 6/12 giờ VN
  assert.equal(vnDay(new Date("2026-12-05T16:59:00Z")), "2026-12-05");
});
test("vnStart là 00:00 giờ VN", () => {
  assert.equal(vnStart("2026-12-06").toISOString(), "2026-12-05T17:00:00.000Z");
});
test("addDays qua cuối tháng và cuối năm", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2026-03-01", -1), "2026-02-28");
});
