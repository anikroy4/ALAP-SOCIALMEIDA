import mongoose from 'mongoose';

let memoryServer = null;

export async function connectDB() {
  const mongoUri = process.env.MONGO_URI;
  const memoryMode = (process.env.USE_IN_MEMORY_DB || 'auto').toLowerCase();

  mongoose.set('strictQuery', true);

  if (memoryMode === 'true') {
    return connectInMemoryDB();
  }

  if (mongoUri) {
    try {
      const conn = await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: process.env.NODE_ENV === 'production' ? 10000 : 3500,
        maxPoolSize: Number(process.env.MONGO_MAX_POOL_SIZE) || 50,
        minPoolSize: 5,
      });
      console.log(`[DB] Connected to MongoDB: ${conn.connection.host}/${conn.connection.name}`);
      return { mode: 'external', uri: mongoUri };
    } catch (err) {
      if (memoryMode !== 'auto' || process.env.NODE_ENV === 'production') {
        console.error('[DB] MongoDB connection failed:', err.message);
        throw err;
      }
      console.warn(
        `[DB] External MongoDB unreachable (${err.message}). Falling back to local in-memory MongoDB for development...`
      );
    }
  } else if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'MONGO_URI environment variable is required when running in production mode.'
    );
  }

  return connectInMemoryDB();
}

async function connectInMemoryDB() {
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  memoryServer = await MongoMemoryServer.create();
  const uri = memoryServer.getUri('alap_social');
  await mongoose.connect(uri);
  console.log('[DB] Connected to in-memory MongoDB (development mode)');
  return { mode: 'memory', uri };
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
