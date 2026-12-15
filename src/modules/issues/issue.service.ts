
import pool from "../../config/database";

import type {
  CreateIssueInput,
  Issue
} from "./issue.types";

export const createIssue = async (
  input: CreateIssueInput
): Promise<Issue | null> => {

  //  Verify reporter exists
  const reporterResult = await pool.query<{ id: number }>(
    `SELECT id
     FROM users
     WHERE id = $1
     LIMIT 1`,
    [input.reporterId]
  );

  const reporter = reporterResult.rows[0];

  if (!reporter) {
    return null;
  }

  //  Insert new issue
  const result = await pool.query<Issue>(
    `INSERT INTO issues
      (title, description, type, reporter_id)
     VALUES ($1, $2, $3, $4)
     RETURNING
      id,
      title,
      description,
      type,
      status,
      reporter_id,
      created_at,
      updated_at`,
    [
      input.title,
      input.description,
      input.type,
      input.reporterId
    ]
  );

  const issue = result.rows[0];

  if (!issue) {
    throw new Error("Issue creation failed");
  }

  return issue;
};
