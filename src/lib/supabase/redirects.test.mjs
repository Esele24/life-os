import assert from "node:assert/strict";
import test from "node:test";
import { isMissingAuthSession } from "./auth-errors.mjs";
import { getSafeRedirectPath } from "./redirects.mjs";

test("preserves an internal path", () => {
  assert.equal(
    getSafeRedirectPath("/dashboard?view=week"),
    "/dashboard?view=week",
  );
});

test("falls back for external and protocol-relative paths", () => {
  assert.equal(getSafeRedirectPath("https://example.com"), "/dashboard");
  assert.equal(getSafeRedirectPath("//example.com"), "/dashboard");
});

test("falls back for paths with backslashes", () => {
  assert.equal(getSafeRedirectPath("/\\example.com"), "/dashboard");
});

test("recognizes an absent session without classifying other errors as absent", () => {
  assert.equal(isMissingAuthSession({ name: "AuthSessionMissingError" }), true);
  assert.equal(isMissingAuthSession(new Error("network unavailable")), false);
});
