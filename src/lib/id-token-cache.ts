export type CachedIdToken = { at: number; token: string; uid: string }

/** A cached Firebase ID token is only valid for the user it was minted for. */
export function freshIdToken(
  cached: CachedIdToken | null,
  uid: string,
  now: number,
  ttlMs: number,
): string | null {
  if (!cached) return null
  if (!uid || cached.uid !== uid) return null
  if (now - cached.at >= ttlMs) return null
  if (!cached.token) return null
  return cached.token
}
