/**
 * The signed-in user id, cached at module scope.
 *
 * Chat rendering reads this synchronously so a thread's bubbles are aligned on
 * the very first frame instead of flashing on the wrong side while the auth
 * call resolves. It is cleared on sign-out so a second account can never start
 * from the previous account's id.
 */
let cachedUserId: string | null = null;

export function getCachedUserId(): string | null {
  return cachedUserId;
}

export function setCachedUserId(id: string | null) {
  cachedUserId = id;
}
