export const DAY_NAMES = [
  "Dimanche",
  "Lundi",
  "Mardi",
  "Mercredi",
  "Jeudi",
  "Vendredi",
  "Samedi",
];

export const DAY_SHORT = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];

export function todayISO(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate(),
  ).padStart(2, "0")}`;
}

export function addDaysISO(iso: string, days: number): string {
  const date = new Date(`${iso}T12:00:00`);
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

export function startOfWeekISO(iso: string, firstDay = 1): string {
  const date = new Date(`${iso}T12:00:00`);
  const day = date.getDay();
  const diff = (day - firstDay + 7) % 7;
  return addDaysISO(iso, -diff);
}

export function formatDate(iso: string | null, long = false): string {
  if (!iso) return "Sans date";
  const date = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(date.getTime())) return iso;

  return date.toLocaleDateString("fr-FR", {
    weekday: long ? "long" : "short",
    day: "numeric",
    month: long ? "long" : "short",
    year: long ? "numeric" : undefined,
  });
}

export function formatDateTime(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function minutesToHours(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined) return "—";
  const total = Math.round(minutes);
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  if (hours === 0) return `${rest} min`;
  if (rest === 0) return `${hours} h`;
  return `${hours} h ${String(rest).padStart(2, "0")}`;
}

export function durationLabel(task: {
  duration: number | null;
  time: string | null;
  all_day: boolean;
}): string {
  if (task.all_day) return "Journée";
  if (task.duration) return minutesToHours(task.duration);
  if (task.time) return task.time;
  return "Non planifié";
}

export function isSameDay(iso: string | null, other: string): boolean {
  return iso === other;
}

export function monthLabel(iso: string): string {
  const date = new Date(`${iso}T12:00:00`);
  return date.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
}

export function capitalize(value: string): string {
  return value.length ? value[0].toUpperCase() + value.slice(1) : value;
}

export function startOfMonthISO(iso: string): string {
  const date = new Date(`${iso}T12:00:00`);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-01`;
}

export function endOfMonthISO(iso: string): string {
  const date = new Date(`${iso}T12:00:00`);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0, 12);
  return `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, "0")}-${String(
    end.getDate(),
  ).padStart(2, "0")}`;
}

export function addMonthsISO(iso: string, months: number): string {
  const date = new Date(`${iso}T12:00:00`);
  const day = date.getDate();
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1, 12);
  const lastDay = new Date(
    target.getFullYear(),
    target.getMonth() + 1,
    0,
    12,
  ).getDate();
  target.setDate(Math.min(day, lastDay));
  return `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, "0")}-${String(
    target.getDate(),
  ).padStart(2, "0")}`;
}

/** Grille de 6 semaines (42 jours) couvrant le mois de `anchor`. */
export function monthGridISO(anchor: string, firstDay = 1): string[] {
  const start = startOfWeekISO(startOfMonthISO(anchor), firstDay);
  return Array.from({ length: 42 }, (_, index) => addDaysISO(start, index));
}

export function isSameMonth(iso: string, anchor: string): boolean {
  return iso.slice(0, 7) === anchor.slice(0, 7);
}

export function formatMonth(iso: string): string {
  return capitalize(monthLabel(iso));
}

export function formatDayNumber(iso: string): string {
  return String(new Date(`${iso}T12:00:00`).getDate());
}

export function weekdayShort(iso: string): string {
  return DAY_SHORT[new Date(`${iso}T12:00:00`).getDay()];
}

export function weekdayLong(iso: string): string {
  return DAY_NAMES[new Date(`${iso}T12:00:00`).getDay()];
}

export function isWeekend(iso: string): boolean {
  const day = new Date(`${iso}T12:00:00`).getDay();
  return day === 0 || day === 6;
}

export function timeToMinutes(time: string | null): number | null {
  if (!time) return null;
  const [hours, minutes] = time.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  return hours * 60 + minutes;
}

export function minutesToTime(minutes: number): string {
  const safe = Math.max(0, Math.min(24 * 60, Math.round(minutes)));
  return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(
    safe % 60,
  ).padStart(2, "0")}`;
}

export function relativeDayLabel(iso: string, today = todayISO()): string {
  if (iso === today) return "Aujourd'hui";
  if (iso === addDaysISO(today, 1)) return "Demain";
  if (iso === addDaysISO(today, -1)) return "Hier";
  return capitalize(formatDate(iso, true));
}
