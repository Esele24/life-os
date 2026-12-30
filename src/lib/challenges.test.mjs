import assert from "node:assert/strict";
import test from "node:test";
import { isChallengeDate } from "./challenges.mjs";

test("accepts dates inside an inclusive challenge window", () => {
  assert.equal(isChallengeDate("2027-01-01", "2027-01-01", "2027-01-31"), true);
  assert.equal(isChallengeDate("2027-01-31", "2027-01-01", "2027-01-31"), true);
  assert.equal(isChallengeDate("2027-01-15", "2027-01-01", "2027-01-31"), true);
});

test("rejects dates outside invalid or reversed challenge windows", () => {
  assert.equal(isChallengeDate("2027-02-01", "2027-01-01", "2027-01-31"), false);
  assert.equal(isChallengeDate("2027-01-15", "2027-02-01", "2027-01-31"), false);
  assert.equal(isChallengeDate("2027-02-30", "2027-02-01", "2027-02-28"), false);
});
