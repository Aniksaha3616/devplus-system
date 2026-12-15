
import express from "express";
import cors from "cors";

import authRoutes from "./modules/auth/auth.routes";
import issueRoutes from "./modules/issues/issue.routes";

const app = express();


app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "DevPulse API is running",
    data: null
  });
});


app.use("/api/auth", authRoutes);


app.use("/api/issues", issueRoutes);

export default app;
