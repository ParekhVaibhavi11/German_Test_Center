const clients = new Map();

const HEARTBEAT_MS = 25_000;

function matchesAudience(client, { targetUserId = null, targetRoles = null } = {}) {
  if (targetUserId != null) {
    return Number(client.userId) === Number(targetUserId);
  }
  if (Array.isArray(targetRoles) && targetRoles.length > 0) {
    return targetRoles.includes(client.role);
  }
  return true;
}

export function subscribeNotificationStream(res, { userId, role }) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  res.write(': connected\n\n');

  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      cleanup();
    }
  }, HEARTBEAT_MS);
  heartbeat.unref?.();

  const cleanup = () => {
    clearInterval(heartbeat);
    clients.delete(res);
  };

  clients.set(res, { userId, role, cleanup });
  return cleanup;
}

export function publishNotificationEvent({
  event = 'notifications_changed',
  targetUserId = null,
  targetRoles = null,
} = {}) {
  const payload = `event: ${event}\ndata: {}\n\n`;
  for (const [res, client] of clients.entries()) {
    if (!matchesAudience(client, { targetUserId, targetRoles })) continue;
    try {
      res.write(payload);
    } catch {
      client.cleanup();
    }
  }
}

export function getConnectedStreamCount() {
  return clients.size;
}
