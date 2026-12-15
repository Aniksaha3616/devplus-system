
import pool from "../../config/database";

import type {
  CreateIssueInput,
  GetIssuesFilters,
  GetIssuesResult,
  Issue,
  IssueListItem,
  IssueReporter,
} from "./issue.types";

// ==========================================
// CREATE ISSUE
// ==========================================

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


// ==========================================
// GET ALL ISSUES
// Filtering, Sorting, Pagination, Total Count
// ==========================================

export const getAllIssues = async (
  filters: GetIssuesFilters
): Promise<GetIssuesResult> => {

  // Step 1: Build dynamic WHERE conditions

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


  // Step 2: Get total count before pagination

  const countResult = await pool.query<{ total_count: number }>(
    `
      SELECT COUNT(*)::int AS total_count
      FROM issues
      ${whereClause}
    `,
    filterValues
  );

  const totalCount = countResult.rows[0]?.total_count ?? 0;


  // Step 3: Determine sorting direction

  const sortDirection =
    filters.sort === "oldest" ? "ASC" : "DESC";


  // Step 4: Prepare pagination values

  const issueValues: Array<string | number> = [
    ...filterValues,
    filters.limit,
    filters.offset,
  ];

  const limitPosition = filterValues.length + 1;
  const offsetPosition = filterValues.length + 2;


  // Step 5: Fetch issues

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


  // Step 6: Handle empty results

  if (issueRows.length === 0) {
    return {
      issues: [],
      totalCount,
    };
  }


  // Step 7: Collect unique reporter IDs

  const reporterIds = [
    ...new Set(issueRows.map((issue) => issue.reporter_id)),
  ];


  // Step 8: Fetch reporter information separately

  const reporterResult = await pool.query<IssueReporter>(
    `
      SELECT id, name, role
      FROM users
      WHERE id = ANY($1::int[])
    `,
    [reporterIds]
  );


  // Step 9: Create reporter lookup map

  const reporterMap = new Map<number, IssueReporter>(
    reporterResult.rows.map((reporter) => [
      reporter.id,
      reporter,
    ])
  );


  // Step 10: Combine issue and reporter information

  const issues: IssueListItem[] = issueRows.map((issue) => {
    const { reporter_id, ...issueData } = issue;

    return {
      ...issueData,
      reporter: reporterMap.get(reporter_id) ?? null,
    };
  });


  // Step 11: Return results

  return {
    issues,
    totalCount,
  };
};


// ==========================================
// GET SINGLE ISSUE BY ID
// ==========================================

export const getIssueById = async (
  id: number
): Promise<IssueListItem | null> => {

  // Step 1: Fetch issue by ID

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


  // Step 2: Check if issue exists

  if (!issue) {
    return null;
  }


  // Step 3: Fetch reporter information separately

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


  // Step 4: Return formatted issue with reporter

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
