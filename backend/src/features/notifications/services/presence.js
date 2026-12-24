// Lightweight in-memory presence tracker (zero DB writes, single backend instance).
// Signed-in portals poll notifications every 20s, so 60s gives a reliable live signal.
export const ONLINE_WINDOW_MS = 60_000;

export function createPresence(windowMs = ONLINE_WINDOW_MS) {
  const lastSeen = new Map(); // userId -> epoch ms

  function prune(now = Date.now()) {
    for (const [id, seenAt] of lastSeen) {
      if (now - seenAt >= windowMs) lastSeen.delete(id);
    }
  }

  return {
    touch(userId, now = Date.now()) {
      if (userId == null) return;
      lastSeen.set(Number(userId), now);
    },
    clear(userId) {
      if (userId == null) return;
      lastSeen.delete(Number(userId));
    },
    isOnline(userId, now = Date.now()) {
      const seenAt = lastSeen.get(Number(userId));
      if (!seenAt) return false;
      if (now - seenAt >= windowMs) {
        lastSeen.delete(Number(userId));
        return false;
      }
      return true;
    },
    onlineIds(now = Date.now()) {
      prune(now);
      return [...lastSeen.keys()];
    },
  };
}

export const presence = createPresence();
