import http from 'http';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { initSockets } from './sockets/index.js';

await connectDB();
const app = createApp();
const server = http.createServer(app);
initSockets(server);
server.listen(env.PORT, () => console.log(`SignBridge server listening on :${env.PORT}`));

const shutdown = () => server.close(() => process.exit(0));
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
