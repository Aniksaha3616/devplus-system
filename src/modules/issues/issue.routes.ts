
import { Router } from "express";

import { authenticate } from "../../middleware/auth.middleware";

import {
  createIssue,
  getAllIssues,
  getSingleIssue
} from "./issue.controller";


const router = Router();


router.get("/", getAllIssues);

router.get("/:id", getSingleIssue);


router.post("/", authenticate, createIssue);


export default router;
