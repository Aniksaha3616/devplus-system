
import express from "express";
import cors from "cors";

import authRoutes from "./modules/auth/auth.routes";

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Root route
app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "DevPulse API is running",
    data: null
  });
});

// Authentication routes
app.use("/api/auth", authRoutes);

export default app;
