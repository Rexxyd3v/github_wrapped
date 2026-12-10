export type DataSource = 'public' | 'oauth';
export type Metric = number | null;
export interface WrappedReport {
  id: string;
  version: 1;
  username: string;
  name: string;
  avatarUrl: string;
  year: number;
  generatedAt: string;
  source: DataSource;
  commits: Metric;
  pullRequests: Metric;
  issues: Metric;
  activeDays: Metric;
  stars: Metric;
  forks: Metric;
  repositories: Metric;
  languages: { name: string; bytes: number; percentage: number }[];
  languageBasis: 'bytes' | 'repository-count';
  mostActiveRepo: { name: string; contributions: number } | null;
  calendar: { date: string; count: number }[];
  months: { month: string; count: number }[];
  personality: { title: string; reason: string } | null;
  notes: string[];
}
export interface ReportEnvelope {
  report: WrappedReport;
  receipt: string;
}
export interface ListedReport {
  share_id: string;
  github_username: string;
  year: number;
  source: DataSource;
  preview?: {
    avatarUrl: string;
    commits: Metric;
    activeDays: Metric;
    topLanguage: string | null;
  };
}
export interface SavedReport {
  id: string;
  github_username: string;
  year: number;
  visibility: 'private' | 'public';
  listed: boolean;
  share_id: string | null;
  created_at: string;
  updated_at: string;
  payload: WrappedReport;
}
export interface SessionUser {
  id: string;
  username: string;
  avatarUrl: string;
  name: string;
  deletionPending?: boolean;
}
