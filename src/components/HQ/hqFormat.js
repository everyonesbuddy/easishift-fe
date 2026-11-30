// Small helpers shared by the HQ screens.
import { IOS } from "../../theme/ios";

export const surface = {
  bgcolor: IOS.surface,
  borderRadius: IOS.radius.card,
  boxShadow: IOS.shadow,
  border: `1px solid ${IOS.hairline}`,
};
export const num = { fontVariantNumeric: "tabular-nums" };

// Department heads build the schedule and are our champions; the executive
// director or administrator signs off. The labels say which is which.
export const ROLE_LABELS = {
  don: "Director of Nursing (department head)",
  scheduler: "Scheduler / staffing coordinator (department head)",
  dietary: "Dietary manager (department head)",
  housekeeping: "Housekeeping / EVS (department head)",
  dept_head: "Other department head",
  executive_director: "Executive Director",
  assistant_ed: "Assistant Executive Director",
  administrator: "Administrator",
  regional: "Regional / C-suite",
  owner: "Owner",
  other: "Other",
};
export const ROLE_SHORT = {
  executive_director: "ED",
  assistant_ed: "Asst. ED",
  administrator: "Admin",
  don: "DON",
  regional: "Regional",
  owner: "Owner",
  scheduler: "Scheduler",
  dietary: "Dietary",
  housekeeping: "Housekeeping",
  dept_head: "Dept head",
  other: "Other",
};
export const ROLE_COLORS = {
  executive_director: "#5856D6",
  assistant_ed: "#5856D6",
  administrator: "#007AFF",
  don: "#AF52DE",
  regional: "#FF2D55",
  owner: "#A2845E",
  scheduler: "#34C759",
  dietary: "#FF9500",
  housekeeping: "#30B0C7",
  dept_head: "#FFCC00",
  other: "#8E8E93",
};

export const PLAY_KINDS = {
  help: { label: "Help finish setup", color: IOS.orange },
  expand: { label: "Reach out to leadership", color: "#5856D6" },
  upgrade: { label: "Upgrade ask", color: IOS.green },
  rescue: { label: "Check in", color: IOS.orange },
  personal: { label: "Clicked our email", color: IOS.blue },
  reply: { label: "Replied", color: IOS.red },
  lead: { label: "Website lead", color: "#30B0C7" },
  operator: { label: "Group pitch", color: "#FF2D55" },
  call: { label: "Call-back due", color: "#30B0C7" },
  overdue: { label: "Content overdue", color: IOS.red },
  content: { label: "Content due", color: IOS.orange },
  cadence: { label: "Weekly target", color: "#5856D6" },
  didwell: { label: "Did well", color: IOS.green },
};

export const n = (v, digits = 0) =>
  v === null || v === undefined || Number.isNaN(Number(v)) ? "–" : Number(v).toLocaleString(undefined, { maximumFractionDigits: digits });

export const pct = (v, digits = 1) => (v === null || v === undefined ? "–" : `${(Number(v) * 100).toFixed(digits)}%`);

export const shortDate = (d) =>
  d ? new Date(d).toLocaleDateString(undefined, { month: "short", day: "numeric", ...(new Date(d).getFullYear() !== new Date().getFullYear() ? { year: "numeric" } : {}) }) : "–";

export const ago = (d) => {
  if (!d) return "never";
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  if (s < 0) {
    const days = Math.ceil(-s / 86400);
    return days <= 1 ? "tomorrow" : `in ${days} days`;
  }
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  const days = Math.round(s / 86400);
  if (days < 45) return `${days} day${days === 1 ? "" : "s"} ago`;
  return shortDate(d);
};

export const errorText = (err, fallback) => err?.response?.data?.message || fallback;

/** "2026-11-03" for <input type="date"> from a Date/ISO string. */
/** Today as "2026-11-03" on this computer (toISOString would be tomorrow after 7 p.m. in New York). */
export const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const dateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : "");

export const KINDS = [
  ["call", "Call"],
  ["email", "Cold email (own inbox)"],
  ["linkedin", "LinkedIn"],
  ["meeting", "Meeting"],
  ["note", "Note"],
];

/** Monday of this week, local time, as an ISO string (for "this week's log"). */
export function weekStartIso() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.toISOString();
}
