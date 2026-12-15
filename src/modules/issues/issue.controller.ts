
import type { RequestHandler } from "express";
import { deleteIssue as deleteIssueService } from "./issue.service";
import {
  createIssue as createIssueService,
  getAllIssues as getAllIssuesService,
  getIssueById as getIssueByIdService,
  getIssueForUpdate as getIssueForUpdateService,
  updateIssue as updateIssueService,
} from "./issue.service";

import type {
  CreateIssueRequestBody,
  GetIssuesFilters,
  IssueSort,
  IssueStatus,
  IssueType,
  UpdateIssueInput,
  UpdateIssueRequestBody,
} from "./issue.types";

const isIssueType = (value: unknown): value is IssueType => {
  return value === "bug" || value === "feature_request";
};

const readQueryString = (
  value: unknown
): string | undefined | null => {
  if (value === undefined) return undefined;

  return typeof value === "string" ? value : null;
};

const isIssueSort = (value: string): value is IssueSort => {
  return value === "newest" || value === "oldest";
};

const isIssueStatus = (value: string): value is IssueStatus => {
  return (
    value === "open" ||
    value === "in_progress" ||
    value === "resolved"
  );
};

const parsePositiveInteger = (
  value: string | undefined | null,
  defaultValue: number
): number | null => {
  if (value === undefined) return defaultValue;

  if (value === null || !/^[1-9]\d*$/.test(value)) {
    return null;
  }

  const parsed = Number(value);

  return Number.isSafeInteger(parsed) ? parsed : null;
};

export const createIssue: RequestHandler<
  Record<string, string>,
  unknown,
  CreateIssueRequestBody
> = async (req, res): Promise<void> => {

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

  const issueType: IssueType | null =
    isIssueType(body.type) ? body.type : null;

  const errors: Record<string, string> = {};

  if (!title) {
    errors.title = "Title is required";
  } else if (title.length > 150) {
    errors.title = "Title cannot exceed 150 characters";
  }

  if (!description) {
    errors.description = "Description is required";
  } else if (description.length < 20) {
    errors.description =
      "Description must be at least 20 characters";
  }

  if (issueType === null) {
    errors.type = "Type must be bug or feature_request";
  }

  if (Object.keys(errors).length > 0) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors
    });
    return;
  }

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

    if (!issue) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
        errors: "Authenticated user no longer exists"
      });
      return;
    }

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

export const getAllIssues: RequestHandler = async (
  req,
  res
): Promise<void> => {

  try {
    const errors: Record<string, string> = {};

    const sortRaw = readQueryString(req.query.sort);
    const typeRaw = readQueryString(req.query.type);
    const statusRaw = readQueryString(req.query.status);
    const pageRaw = readQueryString(req.query.page);
    const limitRaw = readQueryString(req.query.limit);

    let sort: IssueSort = "newest";

    if (sortRaw === null) {
      errors.sort = "Sort must be a single value";
    } else if (sortRaw !== undefined) {
      if (isIssueSort(sortRaw)) {
        sort = sortRaw;
      } else {
        errors.sort = "Sort must be newest or oldest";
      }
    }

    let type: IssueType | undefined;

    if (typeRaw === null) {
      errors.type = "Type must be a single value";
    } else if (typeRaw !== undefined) {
      if (isIssueType(typeRaw)) {
        type = typeRaw;
      } else {
        errors.type = "Type must be bug or feature_request";
      }
    }

    let status: IssueStatus | undefined;

    if (statusRaw === null) {
      errors.status = "Status must be a single value";
    } else if (statusRaw !== undefined) {
      if (isIssueStatus(statusRaw)) {
        status = statusRaw;
      } else {
        errors.status =
          "Status must be open, in_progress, or resolved";
      }
    }

    const page = parsePositiveInteger(pageRaw, 1);
    const limit = parsePositiveInteger(limitRaw, 10);

    if (page === null) {
      errors.page = "Page must be a positive integer";
    }

    if (limit === null) {
      errors.limit = "Limit must be a positive integer";
    } else if (limit > 100) {
      errors.limit = "Limit cannot exceed 100";
    }

    if (Object.keys(errors).length > 0) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors
      });
      return;
    }

    if (page === null || limit === null) {
      return;
    }

    const offset = (page - 1) * limit;

    if (!Number.isSafeInteger(offset)) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: {
          page: "Page value is too large"
        }
      });
      return;
    }

    const filters: GetIssuesFilters = {
      sort,
      type,
      status,
      limit,
      offset
    };

    const result = await getAllIssuesService(filters);

    const totalPages = Math.ceil(result.totalCount / limit);

    res.setHeader("X-Total-Count", result.totalCount);
    res.setHeader("X-Page", page);
    res.setHeader("X-Page-Size", limit);
    res.setHeader("X-Total-Pages", totalPages);

    res.status(200).json({
      success: true,
      message: "Issues retrived successfully",
      data: result.issues
    });

  } catch (error) {
    console.error("Get all issues error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
      errors: "Failed to retrieve issues"
    });
  }
};

export const getSingleIssue: RequestHandler<{
  id: string;
}> = async (req, res): Promise<void> => {

  const { id } = req.params;

  if (!/^[1-9]\d*$/.test(id)) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: "Issue ID must be a positive integer"
    });
    return;
  }

  const issueId = Number(id);

  if (!Number.isSafeInteger(issueId)) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: "Invalid issue ID"
    });
    return;
  }

  try {
    const issue = await getIssueByIdService(issueId);

    if (!issue) {
      res.status(404).json({
        success: false,
        message: "Issue not found",
        errors: `No issue found with ID ${issueId}`
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Issue retrived successfully",
      data: issue
    });

  } catch (error) {
    console.error("Get single issue error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
      errors: "Failed to retrieve issue"
    });
  }
};

export const updateIssueController: RequestHandler<
  { id: string },
  unknown,
  UpdateIssueRequestBody
> = async (req, res): Promise<void> => {

  if (!req.user) {
    res.status(401).json({
      success: false,
      message: "Authentication required",
      errors: "Please log in first"
    });
    return;
  }

  const { id } = req.params;

  if (!/^[1-9]\d*$/.test(id)) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: "Issue ID must be a positive integer"
    });
    return;
  }

  const issueId = Number(id);

  if (!Number.isSafeInteger(issueId)) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: "Invalid issue ID"
    });
    return;
  }

  const body = req.body ?? {};

  if (
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: "Request body must be a JSON object"
    });
    return;
  }

  const errors: Record<string, string> = {};

  const allowedFields = ["title", "description", "type"];

  const invalidFields = Object.keys(body).filter(
    (key) => !allowedFields.includes(key)
  );

  if (invalidFields.length > 0) {
    errors.body = "Only title, description and type can be updated";
  }

  if (
    body.title === undefined &&
    body.description === undefined &&
    body.type === undefined
  ) {
    errors.body = "At least one field is required for update";
  }

  let title: string | undefined;
  let description: string | undefined;
  let type: IssueType | undefined;

  if (body.title !== undefined) {
    if (typeof body.title !== "string") {
      errors.title = "Title must be a string";
    } else {
      title = body.title.trim();

      if (!title) {
        errors.title = "Title cannot be empty";
      } else if (title.length > 150) {
        errors.title = "Title cannot exceed 150 characters";
      }
    }
  }

  if (body.description !== undefined) {
    if (typeof body.description !== "string") {
      errors.description = "Description must be a string";
    } else {
      description = body.description.trim();

      if (!description) {
        errors.description = "Description cannot be empty";
      } else if (description.length < 20) {
        errors.description =
          "Description must be at least 20 characters";
      }
    }
  }

  if (body.type !== undefined) {
    if (!isIssueType(body.type)) {
      errors.type = "Type must be bug or feature_request";
    } else {
      type = body.type;
    }
  }

  if (Object.keys(errors).length > 0) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors
    });
    return;
  }

  const input: UpdateIssueInput = {
    ...(title !== undefined && { title }),
    ...(description !== undefined && { description }),
    ...(type !== undefined && { type })
  };

  try {
    const existingIssue = await getIssueForUpdateService(issueId);

    if (!existingIssue) {
      res.status(404).json({
        success: false,
        message: "Issue not found",
        errors: `No issue found with ID ${issueId}`
      });
      return;
    }

    if (req.user.role === "contributor") {

      if (existingIssue.reporter_id !== req.user.id) {
        res.status(403).json({
          success: false,
          message: "Forbidden",
          errors: "You can only update your own issues"
        });
        return;
      }

      if (existingIssue.status !== "open") {
        res.status(403).json({
          success: false,
          message: "Forbidden",
          errors: "You can only update open issues"
        });
        return;
      }

    } else if (req.user.role !== "maintainer") {

      res.status(403).json({
        success: false,
        message: "Forbidden",
        errors: "You do not have permission to update this issue"
      });
      return;
    }

    const updatedIssue = await updateIssueService(issueId, input);

    if (!updatedIssue) {
      res.status(404).json({
        success: false,
        message: "Issue not found",
        errors: `No issue found with ID ${issueId}`
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Issue updated successfully",
      data: updatedIssue
    });

  } catch (error) {
    console.error("Update issue error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
      errors: "Issue update failed"
    });
  }
};

export const deleteIssueController: RequestHandler<
  { id: string }
> = async (req, res): Promise<void> => {

  if (!req.user) {
    res.status(401).json({
      success: false,
      message: "Authentication required",
      errors: "Please log in first"
    });
    return;
  }

  if (req.user.role !== "maintainer") {
    res.status(403).json({
      success: false,
      message: "Forbidden",
      errors: "Only maintainers can delete issues"
    });
    return;
  }

  const idRaw = req.params.id;

  if (!/^[1-9]\d*$/.test(idRaw)) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: {
        id: "Issue ID must be a positive integer"
      }
    });
    return;
  }

  const id = Number(idRaw);

  if (!Number.isSafeInteger(id)) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: {
        id: "Issue ID is too large"
      }
    });
    return;
  }

  try {
    const deleted = await deleteIssueService(id);

    if (!deleted) {
      res.status(404).json({
        success: false,
        message: "Not found",
        errors: "Issue not found"
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Issue deleted successfully"
    });

  } catch (error) {
    console.error("Delete issue error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
      errors: "Failed to delete issue"
    });
  }
};
