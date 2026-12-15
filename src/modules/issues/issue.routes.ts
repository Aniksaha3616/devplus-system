
import { Router } from "express";
import {
  deleteIssueController
} from "./issue.controller";
import { authenticate } from "../../middleware/auth.middleware";

import {
  createIssue,
  getAllIssues,
  getSingleIssue,
  updateIssueController
} from "./issue.controller";

const router = Router();

router.get("/", getAllIssues);

router.get("/:id", getSingleIssue);

router.post("/", authenticate, createIssue);

router.patch("/:id", authenticate, updateIssueController);


export default router;
router.delete(
  "/:id",
  authenticate,
  deleteIssueController
);