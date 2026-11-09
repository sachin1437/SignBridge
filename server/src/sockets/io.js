let io;
export const setIO = (instance) => { io = instance; };
export const getIO = () => io;
export const emitToUser = (userId, event, payload) => io?.to(`user:${userId}`).emit(event, payload);
export const emitToSocket = (socketId, event, payload) => io?.to(socketId).emit(event, payload);
