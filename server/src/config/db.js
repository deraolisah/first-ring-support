import mongoose from "mongoose";

export async function connectDatabase(uri) {
  await mongoose.connect(uri);
}

connectDatabase.isReady = () => mongoose.connection.readyState === 1;
