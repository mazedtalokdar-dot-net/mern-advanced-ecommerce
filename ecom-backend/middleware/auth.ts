import jwt from "jsonwebtoken";
import { type Request, type Response, type NextFunction } from "express";

// 1. We must extend the Express Request type so TypeScript
// knows we are attaching a 'user' object to it.
export interface AuthRequest extends Request {
  user?: {
    id: string;
    role: string;
  };
}

// 2. The Protect Middleware (Requires a valid token)
export const protect = (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): void => {
  let token;

  // Check if the header exists and starts with 'Bearer'
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    try {
      // Extract the token (Format: "Bearer eyJhbGciOiJIUz...")
      token = req.headers.authorization.split(" ")[1];

      // Verify the token
      const decoded = jwt.verify(
        token as string,
        process.env.JWT_SECRET as string,
      ) as any;

      // Attach the decoded user payload to the request object
      req.user = decoded.user;

      // Move on to the next function/route
      next();
    } catch (error) {
      res.status(401).json({ message: "Not authorized, token failed" });
    }
  }

  if (!token) {
    res.status(401).json({ message: "Not authorized, no token provided" });
  }
};

// 3. The Admin Middleware (Requires the user to be an admin)
export const admin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): void => {
  if (req.user && req.user.role === "admin") {
    next(); // They are an admin, let them through
  } else {
    res.status(403).json({ message: "Not authorized as an admin" });
  }
};
