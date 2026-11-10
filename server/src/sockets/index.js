import { Server } from 'socket.io';
import cookie from 'cookie';
import { env } from '../config/env.js';
import { authenticateToken } from '../middleware/auth.js';
import { ACCESS_COOKIE } from '../utils/tokens.js';
import { setIO } from './io.js';
import { userConnected, userDisconnected } from './presence.js';
import { registerHandlers } from './handlers.js';

export function initSockets(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: env.CLIENT_URL, credentials: true },
    maxHttpBufferSize: 100_000,
  });
  setIO(io);

  // Identity comes from the signed access-token cookie, never from client-sent ids.
  io.use(async (socket, next) => {
    try {
      const cookies = cookie.parse(socket.handshake.headers.cookie || '');
      socket.data.user = await authenticateToken(cookies[ACCESS_COOKIE]);
      next();
    } catch (err) {
      const e = new Error(err.message);
      e.data = { code: err.code || 'UNAUTHENTICATED' };
      next(e);
    }
  });

  io.on('connection', async (socket) => {
    const userId = String(socket.data.user._id);
    socket.join(`user:${userId}`);
    registerHandlers(socket);
    await userConnected(userId, socket.id).catch((e) => console.error('presence error', e));
    socket.on('disconnect', () => userDisconnected(userId, socket.id).catch((e) => console.error('presence error', e)));
  });
  return io;
}
