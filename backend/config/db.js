import mongoose from 'mongoose';
import dns from 'node:dns';

// Fixes Windows Node.js SRV DNS resolution issues
dns.setDefaultResultOrder('ipv4first');
dns.setServers(['8.8.8.8', '8.8.4.4']);

export const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  if(!uri) {
    throw new Error('MONGODB_URI is not defined in environment variables');
  }
  try {
    mongoose.set("strictQuery", true);
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000
    });
    console.log('MongoDB connected');
    return conn;
  } catch (error) {
    console.error('Error connecting to MongoDB:', error);
    process.exit(1);
  }
};