import { io } from 'socket.io-client';
import { API_URL } from './api.js';

let socket = null;

export function connectSocket() {
  if (socket) return socket;
  socket = io(API_URL || undefined, { withCredentials: true, autoConnect: true, reconnectionDelayMax: 5000 });
  return socket;
}
export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}
export const getSocket = () => socket;

/** emit with an ack and a timeout; rejects with an Error whose .code is the server's code. */
export function emitAsync(sock, event, payload, timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    if (!sock?.connected) return reject(Object.assign(new Error('You are offline. Reconnecting…'), { code: 'OFFLINE' }));
    const timer = setTimeout(() => reject(Object.assign(new Error('The server did not respond. Try again.'), { code: 'TIMEOUT' })), timeoutMs);
    sock.emit(event, payload, (res) => {
      clearTimeout(timer);
      if (res?.ok) resolve(res);
      else reject(Object.assign(new Error(res?.message || 'Request failed.'), { code: res?.code }));
    });
  });
}
