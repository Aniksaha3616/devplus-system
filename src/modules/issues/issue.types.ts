
import type { UserRole } from "../auth/auth.types";


export type IssueType = "bug" | "feature_request";

export type IssueStatus =
  | "open"
  | "in_progress"
  | "resolved";

export type IssueSort = "newest" | "oldest";



export interface CreateIssueRequestBody {
  title?: unknown;
  description?: unknown;
  type?: unknown;
}

export interface CreateIssueInput {
  title: string;
  description: string;
  type: IssueType;
  reporterId: number;
}


export interface Issue {
  id: number;
  title: string;
  description: string;
  type: IssueType;
  status: IssueStatus;
  reporter_id: number;
  created_at: Date;
  updated_at: Date;
}


export interface IssueReporter {
  id: number;
  name: string;
  role: UserRole;
}

export type IssueListItem = Omit<Issue, "reporter_id"> & {
  reporter: IssueReporter | null;
};


export interface GetIssuesFilters {
  sort: IssueSort;
  type?: IssueType;
  status?: IssueStatus;
  limit: number;
  offset: number;
}

export interface GetIssuesResult {
  issues: IssueListItem[];
  totalCount: number;
}

export interface UpdateIssueRequestBody {
  title?: unknown;
  description?: unknown;
  type?: unknown;
}

export interface UpdateIssueInput {
  title?: string;
  description?: string;
  type?: IssueType;
}
