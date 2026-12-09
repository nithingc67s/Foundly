import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from './logger.js';

let memoryServerInstance = null;

export async function connectDatabase(customUri) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  let uri = customUri || env.mongodbUri;

  if (!uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const usePersistentPath = !env.isTest && !env.isProduction;

    if (usePersistentPath) {
      const dbPath = path.resolve(process.cwd(), '.mongodb-data');
      fs.mkdirSync(dbPath, { recursive: true });
      try {
        memoryServerInstance = await MongoMemoryServer.create({
          instance: {
            dbPath,
            storageEngine: 'wiredTiger',
          },
        });
      } catch (err) {
        logger.warn('Persistent MongoMemoryServer path failed, falling back to ephemeral', {
          error: err.message,
        });
        memoryServerInstance = await MongoMemoryServer.create();
      }
    } else {
      memoryServerInstance = await MongoMemoryServer.create();
    }

    uri = memoryServerInstance.getUri();
    logger.info('Started embedded MongoDB runtime for local development/testing');
  }

  await mongoose.connect(uri, {
    maxPoolSize: 20,
    minPoolSize: 2,
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  });

  logger.info('Connected to MongoDB', {
    dbName: mongoose.connection.name,
  });

  return mongoose.connection;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServerInstance) {
    await memoryServerInstance.stop();
    memoryServerInstance = null;
  }
}

export function getDatabaseHealth() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return {
    status: states[mongoose.connection.readyState] || 'unknown',
    readyState: mongoose.connection.readyState,
  };
}
