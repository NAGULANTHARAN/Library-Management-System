const dns = require("dns");
const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing");
    }

    // Node's c-ares resolver can time out on SRV lookups with some local Windows DNS servers.
    if (process.env.MONGODB_URI.startsWith("mongodb+srv://")) {
      dns.setServers(["8.8.8.8", "1.1.1.1"]);
    }

    const connection = await mongoose.connect(process.env.MONGODB_URI, {
      dbName: "library_management",
      serverSelectionTimeoutMS: 10000,
      autoIndex: true
    });
    console.log(`MongoDB Connected: ${connection.connection.host}`);
    return connection;
  } catch (error) {
    console.error("MongoDB Connection Error:", error.message);
    process.exit(1);
  }
};

const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

connectDB.disconnectDB = disconnectDB;

module.exports = connectDB;
