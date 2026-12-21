import mongoose from 'mongoose';

const connectDB = async (): Promise<void> => {
  try {
    const mongoURI = process.env.MONGODB_URI;

    if (!mongoURI) {
      throw new Error('MONGODB_URI is missing in environment variables');
    }

    if (mongoose.connection.readyState === 1) {
      console.log('MongoDB already connected!');
      return;
    }

    await mongoose.connect(mongoURI);

    console.log('MongoDB connected successfully!');
  } catch (error) {
    console.error('MongoDB connection failed:', error);
    throw error;
  }
};

export default connectDB;
