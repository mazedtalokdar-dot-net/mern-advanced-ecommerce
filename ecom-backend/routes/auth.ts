import express, { type Request, type Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const router = express.Router();

// @route   POST /api/auth/register
// @desc    Register a new user
router.post("/register", async (req: Request, res: Response): Promise<void> => {
  try {
    const { firstName, lastName, email, password, role, phone } = req.body;

    // Check if user already exists
    let user = await User.findOne({ email });
    if (user) {
      res.status(400).json({ message: "User already exists" });
      return;
    }

    // Hash the password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create new user
    user = new User({
      firstName,
      lastName,
      email,
      passwordHash,
      role: role || "customer", // Default to customer if no role is provided
      phone,
    });

    await user.save();

    // ==============================================================
    // 🔴 REAL-TIME MAGIC: শুধুমাত্র অ্যাডমিনদের রুমে নোটিফিকেশন পাঠানো
    // ==============================================================
    try {
      const io = req.app.get("io");
      if (io) {
        io.to("admin-room").emit("new-user-registered", {
          message: `👤 New user joined: ${user.firstName} ${user.lastName}`,
        });
      }
    } catch (socketError) {
      console.error("Socket error during registration:", socketError);
    }
    // ==============================================================

    // Create JWT payload
    const payload = {
      user: {
        id: user.id,
        role: user.role,
      },
    };

    // Sign the token
    jwt.sign(
      payload,
      process.env.JWT_SECRET as string,
      { expiresIn: "7d" }, // Token valid for 7 days
      (err, token) => {
        if (err) throw err;

        // UPDATED: Send the full user object formatted for React!
        res.status(201).json({
          token,
          user: {
            _id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            isAdmin: user.role === "admin", // Translates 'role' into the boolean React needs
          },
        });
      },
    );
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// @route   POST /api/auth/login
// @desc    Authenticate user & get token
router.post("/login", async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      res.status(400).json({ message: "Invalid credentials" });
      return;
    }

    // Validate password
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      res.status(400).json({ message: "Invalid credentials" });
      return;
    }

    // Create JWT payload
    const payload = {
      user: {
        id: user.id,
        role: user.role,
      },
    };

    // Sign the token
    jwt.sign(
      payload,
      process.env.JWT_SECRET as string,
      { expiresIn: "7d" },
      (err, token) => {
        if (err) throw err;

        // UPDATED: Send the full user object formatted for React!
        res.json({
          token,
          user: {
            _id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            isAdmin: user.role === "admin", // Translates 'role' into the boolean React needs
          },
        });
      },
    );
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
