import express from "express";
import cors from "cors";
import http from "http";
import connectDB from "./config/database.js";
import dotenv from "dotenv";
import rootRouter from "./routes/index.js";
import { initRealtime, isAllowedOrigin } from "./realtime/index.js";

dotenv.config();

const app = express();

app.use(express.json());

// Allow the configured client URLs plus local/LAN dev origins (Vite binds to
// localhost and to the machine's LAN IP with --host). Everything else is
// rejected instead of the previous wide-open `cors()`.
app.use(
  cors({
    origin(origin, callback) {
      if (isAllowedOrigin(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);

// routes
app.use("/api", rootRouter);

app.get("/", (req, res) => {
  res.send("Hello World!");
});

const port = process.env.PORT || 1234;

// Function to start the server
const startServer = async () => {
  try {
    // First, connect to the database
    await connectDB();

    // Socket.IO shares the same HTTP server so realtime events work in dev
    // through the Vite proxy/direct port setup without extra config.
    const server = http.createServer(app);
    initRealtime(server);

    // If database connection is successful, start the server
    server.listen(port, () => {
      console.log(`Server is running on port http://localhost:${port}`);
    });
  } catch (error) {
    console.error("Server failed to start:", error);
    process.exit(1);
  }
};

// Start the server
startServer();
