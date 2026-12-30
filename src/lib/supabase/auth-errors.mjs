const expiredSessionCodes = new Set([
  "refresh_token_already_used",
  "refresh_token_not_found",
  "session_expired",
]);

export function isMissingAuthSession(error) {
  return (
    error?.name === "AuthSessionMissingError" ||
    expiredSessionCodes.has(error?.code)
  );
}
