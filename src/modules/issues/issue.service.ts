
import pool from "../../config/database";

import type {
  CreateIssueInput,
  GetIssuesFilters,
  GetIssuesResult,
  Issue,
  IssueListItem,
  IssueReporter,
  UpdateIssueInput,
} from "./issue.types";

export const createIssue = async (
  input: CreateIssueInput
): Promise<Issue | null> => {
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

export const getAllIssues = async (
  filters: GetIssuesFilters
): Promise<GetIssuesResult> => {
  const conditions: string[] = [];
  const filterValues: string[] = [];

  if (filters.type) {
    filterValues.push(filters.type);
    conditions.push(`type = $${filterValues.length}`);
  }

  if (filters.status) {
    filterValues.push(filters.status);
    conditions.push(`status = $${filterValues.length}`);
  }

  const whereClause =
    conditions.length > 0
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

  const countResult = await pool.query<{ total_count: number }>(
    `
      SELECT COUNT(*)::int AS total_count
      FROM issues
      ${whereClause}
    `,
    filterValues
  );

  const totalCount = countResult.rows[0]?.total_count ?? 0;

  const sortDirection =
    filters.sort === "oldest" ? "ASC" : "DESC";

  const issueValues: Array<string | number> = [
    ...filterValues,
    filters.limit,
    filters.offset,
  ];

  const limitPosition = filterValues.length + 1;
  const offsetPosition = filterValues.length + 2;

  const issueResult = await pool.query<Issue>(
    `
      SELECT
        id,
        title,
        description,
        type,
        status,
        reporter_id,
        created_at,
        updated_at
      FROM issues
      ${whereClause}
      ORDER BY created_at ${sortDirection}, id ${sortDirection}
      LIMIT $${limitPosition}
      OFFSET $${offsetPosition}
    `,
    issueValues
  );

  const issueRows = issueResult.rows;

  if (issueRows.length === 0) {
    return {
      issues: [],
      totalCount,
    };
  }

  const reporterIds = [
    ...new Set(issueRows.map((issue) => issue.reporter_id)),
  ];

  const reporterResult = await pool.query<IssueReporter>(
    `
      SELECT id, name, role
      FROM users
      WHERE id = ANY($1::int[])
    `,
    [reporterIds]
  );

  const reporterMap = new Map<number, IssueReporter>(
    reporterResult.rows.map((reporter) => [
      reporter.id,
      reporter,
    ])
  );

  const issues: IssueListItem[] = issueRows.map((issue) => {
    const { reporter_id, ...issueData } = issue;

    return {
      ...issueData,
      reporter: reporterMap.get(reporter_id) ?? null,
    };
  });

  return {
    issues,
    totalCount,
  };
};

export const getIssueById = async (
  id: number
): Promise<IssueListItem | null> => {
  const issueResult = await pool.query<Issue>(
    `
      SELECT
        id,
        title,
        description,
        type,
        status,
        reporter_id,
        created_at,
        updated_at
      FROM issues
      WHERE id = $1
      LIMIT 1
    `,
    [id]
  );

  const issue = issueResult.rows[0];

  if (!issue) {
    return null;
  }

  const reporterResult = await pool.query<IssueReporter>(
    `
      SELECT
        id,
        name,
        role
      FROM users
      WHERE id = $1
      LIMIT 1
    `,
    [issue.reporter_id]
  );

  const reporter = reporterResult.rows[0] ?? null;

  const issueData = {
    id: issue.id,
    title: issue.title,
    description: issue.description,
    type: issue.type,
    status: issue.status,
    created_at: issue.created_at,
    updated_at: issue.updated_at,
  };

  return {
    ...issueData,
    reporter,
  };
};

export const getIssueForUpdate = async (
  id: number
): Promise<Issue | null> => {
  const result = await pool.query<Issue>(
    `
      SELECT
        id,
        title,
        description,
        type,
        status,
        reporter_id,
        created_at,
        updated_at
      FROM issues
      WHERE id = $1
      LIMIT 1
    `,
    [id]
  );

  return result.rows[0] ?? null;
};

export const updateIssue = async (
  id: number,
  input: UpdateIssueInput
): Promise<Issue | null> => {
  const setClauses: string[] = [];
  const values: Array<string | number> = [];

  if (input.title !== undefined) {
    values.push(input.title);
    setClauses.push(`title = $${values.length}`);
  }

  if (input.description !== undefined) {
    values.push(input.description);
    setClauses.push(`description = $${values.length}`);
  }

  if (input.type !== undefined) {
    values.push(input.type);
    setClauses.push(`type = $${values.length}`);
  }

  if (setClauses.length === 0) {
    throw new Error("No fields provided for issue update");
  }

  values.push(id);

  const idPosition = values.length;

  const result = await pool.query<Issue>(
    `
      UPDATE issues
      SET ${setClauses.join(", ")}
      WHERE id = $${idPosition}
      RETURNING
        id,
        title,
        description,
        type,
        status,
        reporter_id,
        created_at,
        updated_at
    `,
    values
  );

  return result.rows[0] ?? null;
};


export const deleteIssue = async (
  id: number
): Promise<boolean> => {
  const result = await pool.query<{ id: number }>(
    `
      DELETE FROM issues
      WHERE id = $1
      RETURNING id
    `,
    [id]
  );

  return result.rows.length > 0;
};
