
import { Router } from "express";

import { authenticate } from "../../middleware/auth.middleware";

import { createIssue } from "./issue.controller";

const router = Router();

// Create Issue
router.post("/", authenticate, createIssue);

export default router;
