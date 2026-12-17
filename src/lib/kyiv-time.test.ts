import { test } from "node:test";
import assert from "node:assert/strict";
import { KYIV_TZ, kyivStamp } from "./kyiv-time";

test("kyivStamp renders winter time as UTC+2", () => {
  assert.equal(KYIV_TZ, "Europe/Kyiv");
  assert.equal(kyivStamp("2026-12-16T20:14:00Z"), "16.12.2026, 22:14");
});

test("kyivStamp renders summer time as UTC+3", () => {
  assert.equal(kyivStamp("2026-07-01T09:05:00Z"), "01.07.2026, 12:05");
});

test("kyivStamp never shows an empty cell", () => {
  assert.equal(kyivStamp(null), "—");
  assert.equal(kyivStamp("not a date"), "—");
});
