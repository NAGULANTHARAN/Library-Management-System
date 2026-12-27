const dns = require("dns");
const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
      throw new Error("MONGODB_URI is missing");
    }

    // Node's c-ares resolver can time out on SRV lookups with some local Windows DNS servers.
    if (process.platform === "win32" && uri.startsWith("mongodb+srv://")) {
      dns.setServers(["8.8.8.8", "1.1.1.1"]);
    }

    const usesAtlasTls = uri.startsWith("mongodb+srv://") || uri.includes(".mongodb.net");
    const connection = await mongoose.connect(uri, {
      dbName: "library_management",
      serverSelectionTimeoutMS: 15000,
      family: 4,
      ...(usesAtlasTls ? { tls: true } : {}),
      autoIndex: true
    });

    mongoose.connection.on("error", (err) => {
      console.error("MongoDB Runtime Error:", err.message);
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
