export type Quadrant = "IU" | "IpU" | "pIU" | "pIpU";

export type TaskDecision = "execute" | "report" | "delegate" | "abandon";
export type TaskResult = "todo" | "progress" | "done" | "partial" | "notdone";

export interface User {
  id: number;
  name: string;
  email: string;
  avatar_url: string | null;
  timezone: string;
  google_linked: boolean;
}

export interface Settings {
  first_day: number;
  start_hour: number;
  end_hour: number;
  font: number;
  colors: string[];
  availability: (number | null)[];
  notifications: boolean;
  reminders: boolean;
  lead: number;
  default_delays: number[];
  morning: boolean;
  morning_time: string;
  morning_voice: boolean;
  thought: boolean;
  thought_time: string;
}

export interface Task {
  id: number;
  title: string;
  date: string | null;
  time: string | null;
  end_date: string | null;
  end_time: string | null;
  all_day: boolean;
  duration: number | null;
  margin: number;
  margin_mode: "minutes" | "percent";
  margin_value: number;
  travel: number;
  supervision: number;
  important: boolean | null;
  urgent: boolean | null;
  order: number;
  category: string | null;
  location: string | null;
  notes: string | null;
  decision: TaskDecision;
  result: TaskResult;
  comment: string | null;
  unplanned: boolean;
  fixed: boolean;
  deadline: string | null;
  delegate_to: string | null;
  goal_id: number | null;
  series_id: number | null;
  version: number;
  reminders?: number[];
  histories?: { id: number; type: string; before: Record<string, unknown>; created_at: string }[];
  created_at?: string;
  updated_at?: string;
}

export interface Goal {
  id: number;
  title: string;
  description: string | null;
  horizon: "short" | "medium" | "long";
  deadline: string | null;
  mode: "manual" | "linked";
  progress: number;
  computed_progress: number;
  done_count: number;
  total_count: number;
}

export interface AvailabilitySlot {
  id: number;
  day: number;
  start: string;
  end: string;
  label: string | null;
  type: "available" | "protected";
}

export interface Publication {
  id: number;
  title: string;
  url: string;
  kind: string;
  coverage: string;
  country: string | null;
  entity: string | null;
  summary: string | null;
  event_date: string | null;
  deadline: string | null;
  author: string | null;
  status: "submitted" | "published" | "revision" | "rejected";
  submitted_at: string | null;
  published_at: string | null;
  review_note: string | null;
}

export interface Alert {
  id: number;
  publication_id: number | null;
  text: string;
  read_at: string | null;
  created_at: string;
}

export interface ChargeResult {
  from: string;
  to: string;
  total: number;
  missing: number;
  unallocated: number;
  mismatches: number;
  capacity: number | null;
  excess: number | null;
}

export interface BilanResult {
  from: string;
  to: string;
  stats: { done: number; partial: number; other: number; total: number };
  tasks: Task[];
  past: { task_id: number; title: string; before: Record<string, unknown>; at: string }[];
  unplanned: Task[];
}

export interface AuthPayload {
  user: User;
  settings: Settings;
  token?: string;
}

export const QUADRANTS: { key: Quadrant; important: boolean; urgent: boolean; label: string; short: string; action: string; color: string }[] = [
  { key: "IU", important: true, urgent: true, label: "Important & urgent", short: "Faire", action: "Faire maintenant", color: "#c62828" },
  { key: "IpU", important: true, urgent: false, label: "Important, pas urgent", short: "Planifier", action: "Planifier", color: "#0a3a9a" },
  { key: "pIU", important: false, urgent: true, label: "Urgent, pas important", short: "Déléguer", action: "Déléguer", color: "#b87d00" },
  { key: "pIpU", important: false, urgent: false, label: "Ni important ni urgent", short: "Abandonner", action: "Abandonner", color: "#178a53" },
];

export function quadrantOf(task: Pick<Task, "important" | "urgent">): Quadrant {
  if (task.important && task.urgent) return "IU";
  if (task.important && !task.urgent) return "IpU";
  if (!task.important && task.urgent) return "pIU";
  return "pIpU";
}

export const DECISIONS: { value: TaskDecision; label: string }[] = [
  { value: "execute", label: "Exécuter" },
  { value: "report", label: "Reporter" },
  { value: "delegate", label: "Déléguer" },
  { value: "abandon", label: "Abandonner" },
];

export const RESULTS: { value: TaskResult; label: string }[] = [
  { value: "todo", label: "À faire" },
  { value: "progress", label: "En cours" },
  { value: "done", label: "Terminé" },
  { value: "partial", label: "Partiel" },
  { value: "notdone", label: "Non fait" },
];
