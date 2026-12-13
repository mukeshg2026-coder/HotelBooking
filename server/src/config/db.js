import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let memoryServer = null;

function hasWindowsVCRuntime() {
  if (process.platform !== 'win32') return true;
  const sysRoot = process.env.WINDIR || 'C:\\Windows';
  return (
    fs.existsSync(path.join(sysRoot, 'System32', 'vcruntime140.dll')) &&
    fs.existsSync(path.join(sysRoot, 'System32', 'vcruntime140_1.dll'))
  );
}

/**
 * Connects to MongoDB via MONGODB_URI or MongoMemoryServer when supported.
 * Returns { mode: 'mongo' | 'local', uri?: string } so hosts without
 * MongoDB / Windows VC++ Runtime still run seamlessly.
 */
export async function connectDatabase() {
  const explicitUri = process.env.MONGODB_URI?.trim();

  if (explicitUri) {
    await mongoose.connect(explicitUri);
    console.log('[DB] Connected to external MongoDB');
    return { mode: 'mongo', uri: explicitUri };
  }

  if (process.env.FORCE_LOCAL_STORE === 'true' || !hasWindowsVCRuntime()) {
    console.warn(
      '[DB] MongoDB runtime (mongod / VC++ Redistributable) unavailable on host; using persistent local store (set MONGODB_URI to use external MongoDB).'
    );
    return { mode: 'local' };
  }

  try {
    memoryServer = await MongoMemoryServer.create({
      instance: { dbName: 'aurelia_restaurant' },
    });
    const uri = memoryServer.getUri();
    await mongoose.connect(uri);
    console.log('[DB] Connected to MongoMemoryServer:', uri);
    return { mode: 'mongo', uri };
  } catch (err) {
    console.warn('[DB] MongoMemoryServer failed to start, falling back to persistent local store:', err.message);
    return { mode: 'local' };
  }
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
