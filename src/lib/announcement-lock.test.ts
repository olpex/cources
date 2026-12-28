import { test } from "node:test";
import assert from "node:assert/strict";
import { announcementSwitch } from "./announcement-lock";

test("a registered student's own course switch is locked on", () => {
  assert.deepEqual(announcementSwitch("ai", "ai", true), { checked: true, disabled: true });
});

test("the own course switch stays on even when the subscription row is missing", () => {
  assert.deepEqual(announcementSwitch("ai", "ai", false), { checked: true, disabled: true });
});

test("another course switch is locked off for a registered student", () => {
  assert.deepEqual(announcementSwitch("smm", "ai", true), { checked: false, disabled: true });
});

test("the teacher keeps every switch free", () => {
  assert.deepEqual(announcementSwitch("smm", null, false), { checked: false, disabled: false });
  assert.deepEqual(announcementSwitch("smm", null, true), { checked: true, disabled: false });
});

test("while the registration is unknown every switch is disabled", () => {
  assert.deepEqual(announcementSwitch("ai", "ai", true, false), { checked: true, disabled: true });
  assert.deepEqual(announcementSwitch("smm", null, false, false), { checked: false, disabled: true });
});
