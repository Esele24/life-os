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

test("recognizes absent or expired sessions without hiding other auth errors", () => {
  assert.equal(isMissingAuthSession({ name: "AuthSessionMissingError" }), true);
  assert.equal(isMissingAuthSession({ code: "refresh_token_already_used" }), true);
  assert.equal(isMissingAuthSession({ code: "refresh_token_not_found" }), true);
  assert.equal(isMissingAuthSession({ code: "session_expired" }), true);
  assert.equal(isMissingAuthSession(new Error("network unavailable")), false);
  assert.equal(isMissingAuthSession({ code: "unexpected_failure" }), false);
});
