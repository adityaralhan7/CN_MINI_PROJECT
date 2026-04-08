const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let memoryServer;

async function connectDB() {
  const mongoUri = process.env.MONGODB_URI;

  if (mongoUri) {
    try {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 3000 });
      console.log('MongoDB connected');
      return;
    } catch (error) {
      console.warn(`MongoDB URI unavailable (${error.message}). Falling back to in-memory MongoDB.`);
    }
  }

  memoryServer = await MongoMemoryServer.create();
  const inMemoryUri = memoryServer.getUri();
  await mongoose.connect(inMemoryUri);
  console.log('In-memory MongoDB connected');
}

module.exports = connectDB;
