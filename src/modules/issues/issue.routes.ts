
import { Router } from "express";

import { authenticate } from "../../middleware/auth.middleware";

import {
  createIssue,
  getAllIssues
} from "./issue.controller";
const router = Router();


router.post("/", authenticate, createIssue);

export default router;
router.get("/", getAllIssues);

router.post("/", authenticate, createIssue);