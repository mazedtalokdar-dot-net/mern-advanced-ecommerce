import express, { type Application } from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.js";
import productRoutes from "./routes/product.js";
import categoryRoutes from "./routes/category.js";
import orderRoutes from "./routes/order.js";
import path from "path";
import { fileURLToPath } from "url";

// 🔴 NEW IMPORTS FOR SOCKET.IO
import http from "http";
import { Server } from "socket.io";

// Load environment variables
dotenv.config();

const app: Application = express();

// Middleware
app.use(cors()); // Allows your React frontend to communicate with this API
app.use(express.json()); // Parses incoming JSON requests

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Images ফোল্ডারকে পাবলিক করার জন্য
app.use("/Images", express.static(path.join(__dirname, "Images")));

// Connect to MongoDB
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI as string);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Error connecting to MongoDB: ${error}`);
    process.exit(1);
  }
};

connectDB();

// ==========================================
// 🔴 SOCKET.IO SERVER CONFIGURATION
// ==========================================

// 1. Create HTTP Server using Express app
const server = http.createServer(app);

// 2. Initialize Socket.io
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173", // আপনার রিঅ্যাক্ট ফ্রন্টএন্ডের URL
    methods: ["GET", "POST", "PUT", "DELETE"],
  },
});

// 3. Make 'io' globally available to all Express Routes (like order.ts)
app.set("io", io);

// 4. Handle Client Connections
io.on("connection", (socket) => {
  console.log(`A user connected to Socket: ${socket.id}`);

  // কাস্টমার তার নিজের পার্সোনাল রুমে জয়েন করবে (তার User ID দিয়ে)
  socket.on("join-room", (userId) => {
    socket.join(userId);
    console.log(`User ${userId} joined their personal room`);
  });

  // অ্যাডমিনরা একটি স্পেশাল রুমে জয়েন করবে নতুন অর্ডারের এলার্ট পাওয়ার জন্য
  socket.on("join-admin-room", () => {
    socket.join("admin-room");
    console.log("An admin joined the admin-room");
  });

  socket.on("disconnect", () => {
    console.log(`User disconnected: ${socket.id}`);
  });
});
// ==========================================

// Define Routes
app.use("/api/auth", authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);

// Basic health check route
app.get("/", (req, res) => {
  res.send("E-commerce API is running...");
});

const PORT = process.env.PORT || 5000;

// 🔴 app.listen এর বদলে server.listen হবে
server.listen(PORT, () => {
  console.log(
    `Server running in development mode on port ${PORT} with Socket.io `,
  );
});
