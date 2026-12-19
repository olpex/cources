import { test } from "node:test";
import assert from "node:assert/strict";
import { hasSelfCheck, isValidSelfCheck, scoreSelfCheck, type SelfCheckQuestion } from "./self-check";

const questions: SelfCheckQuestion[] = [
  { q: "A?", options: ["1", "2", "3", "4"], correct: 1, explanation: "тому що" },
  { q: "B?", options: ["1", "2", "3", "4"], correct: 0 },
  { q: "C?", options: ["1", "2"], correct: 1, explanation: "так" },
];

test("scoreSelfCheck counts correct answers and percent", () => {
  assert.deepEqual(scoreSelfCheck(questions, [1, 3, 1]), { total: 3, correct: 2, percent: 67 });
});

test("scoreSelfCheck ignores unanswered questions", () => {
  assert.deepEqual(scoreSelfCheck(questions, [1, null, null]), { total: 3, correct: 1, percent: 33 });
});

test("scoreSelfCheck handles an empty test", () => {
  assert.deepEqual(scoreSelfCheck([], []), { total: 0, correct: 0, percent: 0 });
});

test("isValidSelfCheck rejects malformed questions", () => {
  assert.equal(isValidSelfCheck({ q: "?", options: ["a", "b"], correct: 2 }), false);
  assert.equal(isValidSelfCheck({ q: "", options: ["a", "b"], correct: 0 }), false);
  assert.equal(isValidSelfCheck({ q: "?", options: ["a"], correct: 0 }), false);
  assert.equal(isValidSelfCheck(null), false);
  assert.equal(isValidSelfCheck({ q: "?", options: ["a", "b"], correct: 1 }), true);
});

test("hasSelfCheck requires at least one valid question", () => {
  assert.equal(hasSelfCheck(undefined), false);
  assert.equal(hasSelfCheck({ questions: [] }), false);
  assert.equal(hasSelfCheck({ questions: [{ q: "?", options: ["a"], correct: 0 }] }), false);
  assert.equal(hasSelfCheck({ questions }), true);
});
