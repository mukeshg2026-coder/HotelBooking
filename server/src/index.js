import http from 'http';
import dotenv from 'dotenv';
import { Server as SocketIOServer } from 'socket.io';
import { connectDatabase } from './config/db.js';
import { createMongoStore, createLocalStore } from './store/index.js';
import { seedDatabase } from './seed.js';
import { createApp } from './app.js';

dotenv.config();

const PORT = Number(process.env.PORT || 5000);

async function start() {
  const dbConn = await connectDatabase();
  const store = dbConn.mode === 'mongo' ? createMongoStore() : createLocalStore();
  await seedDatabase(store);

  const server = http.createServer();
  const io = new SocketIOServer(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    },
  });

  const app = createApp(store, io);
  server.on('request', app);

  io.on('connection', (socket) => {
    console.log(`[Socket.IO] Client connected: ${socket.id}`);
    socket.on('disconnect', () => {
      console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
    });
  });

  server.listen(PORT, () => {
    console.log(`[Server] Aurelia API & Socket.IO listening on http://localhost:${PORT} (${store.mode} store)`);
  });
}

start().catch((err) => {
  console.error('[Fatal]', err);
  process.exit(1);
});
