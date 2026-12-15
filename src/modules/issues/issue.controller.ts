
import type { RequestHandler } from "express";

import { createIssue as createIssueService } from "./issue.service";

import type {
  CreateIssueRequestBody,
  IssueType
} from "./issue.types";

const isIssueType = (value: unknown): value is IssueType => {
  return value === "bug" || value === "feature_request";
};

export const createIssue: RequestHandler<
  Record<string, string>,
  unknown,
  CreateIssueRequestBody
> = async (req, res): Promise<void> => {

  // Authentication check
  if (!req.user) {
    res.status(401).json({
      success: false,
      message: "Authentication required",
      errors: "Please log in first"
    });
    return;
  }

  const body = req.body ?? {};

  const title =
    typeof body.title === "string"
      ? body.title.trim()
      : "";

  const description =
    typeof body.description === "string"
      ? body.description.trim()
      : "";

  // Validate issue type
  const issueType: IssueType | null =
    isIssueType(body.type) ? body.type : null;

  const errors: Record<string, string> = {};

  // Title validation
  if (!title) {
    errors.title = "Title is required";
  } else if (title.length > 150) {
    errors.title = "Title cannot exceed 150 characters";
  }

  // Description validation
  if (!description) {
    errors.description = "Description is required";
  } else if (description.length < 20) {
    errors.description =
      "Description must be at least 20 characters";
  }

  // Type validation
  if (issueType === null) {
    errors.type = "Type must be bug or feature_request";
  }

  // Return validation errors
  if (Object.keys(errors).length > 0) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors
    });
    return;
  }

  // TypeScript type guard
  if (issueType === null) {
    return;
  }

  try {

    const issue = await createIssueService({
      title,
      description,
      type: issueType,
      reporterId: req.user.id
    });

    // User no longer exists
    if (!issue) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
        errors: "Authenticated user no longer exists"
      });
      return;
    }

    // Successful creation
    res.status(201).json({
      success: true,
      message: "Issue created successfully",
      data: issue
    });

  } catch (error) {

    console.error("Create issue error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
      errors: "Issue creation failed"
    });
  }
};
