import crypto from 'crypto';
import { env } from './env.js';

/** Builds the ICE server list for a user. TURN credentials are short-lived (coturn REST auth). */
export function buildIceServers(userId) {
  const servers = [];
  if (env.STUN_URLS.length) servers.push({ urls: env.STUN_URLS });
  if (env.TURN_URLS.length && env.TURN_SHARED_SECRET) {
    const expiry = Math.floor(Date.now() / 1000) + env.TURN_TTL_SECONDS;
    const username = `${expiry}:${userId}`;
    const credential = crypto.createHmac('sha1', env.TURN_SHARED_SECRET).update(username).digest('base64');
    servers.push({ urls: env.TURN_URLS, username, credential });
  }
  return servers;
}
