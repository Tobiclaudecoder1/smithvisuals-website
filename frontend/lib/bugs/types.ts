export type BugPriority = "low" | "medium" | "high" | "critical";
export type BugStatus = "open" | "in_progress" | "resolved" | "closed" | "wont_fix";

export type BugRow = {
  id: number;
  title: string;
  description: string | null;
  screenshot_url: string | null;
  goal: string | null;
  priority: BugPriority;
  status: BugStatus;
  page_url: string | null;
  browser: string | null;
  reported_by: string | null;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
};

export type BugCommentRow = {
  id: number;
  bug_id: number;
  user_id: string | null;
  content: string;
  created_at: string;
};

export const BUG_PRIORITY_LABELS: Record<BugPriority, string> = {
  low: "Niedrig",
  medium: "Mittel",
  high: "Hoch",
  critical: "Kritisch",
};

export const BUG_STATUS_LABELS: Record<BugStatus, string> = {
  open: "Offen",
  in_progress: "In Arbeit",
  resolved: "Behoben",
  closed: "Geschlossen",
  wont_fix: "Wird nicht behoben",
};

export const BUG_PRIORITY_COLORS: Record<BugPriority, string> = {
  low: "bg-muted text-muted-foreground",
  medium: "bg-yellow-500/20 text-yellow-400",
  high: "bg-orange-500/20 text-orange-400",
  critical: "bg-red-500/20 text-red-400",
};

export const BUG_STATUS_COLORS: Record<BugStatus, string> = {
  open: "bg-blue-500/20 text-blue-400",
  in_progress: "bg-yellow-500/20 text-yellow-400",
  resolved: "bg-green-500/20 text-green-400",
  closed: "bg-muted text-muted-foreground",
  wont_fix: "bg-muted text-muted-foreground",
};
