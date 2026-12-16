import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { countModules, isSuspiciousShrink, mayWriteContent } from "./content-guard";

const course = (id: string, modules: number) => ({
  id,
  modules: Array.from({ length: modules }, (_, i) => ({ id: `${id}-${i}` })),
});

describe("shared content overwrite guard", () => {
  test("counts modules across all courses", () => {
    assert.equal(countModules([course("ai", 22), course("digital", 16), course("design", 11)]), 49);
    assert.equal(countModules([]), 0);
  });

  test("a fallback seed replacing real content is blocked", () => {
    // The incident: 49 modules in the shared row, a stale local copy of 9 replaced it.
    assert.equal(isSuspiciousShrink(49, 9), true);
    assert.equal(isSuspiciousShrink(49, 0), true);
  });

  test("normal editing is not blocked", () => {
    assert.equal(isSuspiciousShrink(49, 48), false);
    assert.equal(isSuspiciousShrink(49, 40), false);
    assert.equal(isSuspiciousShrink(49, 30), false);
  });

  test("small collections are never blocked", () => {
    assert.equal(isSuspiciousShrink(0, 0), false);
    assert.equal(isSuspiciousShrink(5, 0), false);
  });

  test("content loaded without teacher rights is never saved", () => {
    // A teacher who signs in on an open page still holds the guest copy with no modules.
    assert.equal(mayWriteContent({ readFailed: false, readAsEditor: false }), false);
    assert.equal(mayWriteContent({ readFailed: true, readAsEditor: true }), false);
    assert.equal(mayWriteContent({ readFailed: false, readAsEditor: true }), true);
  });
});
