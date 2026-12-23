// Industries: the scheduling core is shared; the industry changes the words,
// the menu order and which optional features start on. The server keeps the
// same list (config/industries.js).

export const INDUSTRIES = {
  care: {
    label: "Healthcare and senior care",
    short: "Healthcare",
    description: "The manager builds the schedule each week; staff pick up open shifts and call-outs get filled by text.",
  },
  public_safety: {
    label: "Police and public safety",
    short: "Public safety",
    description: "Seniority bids set each officer's watch and days off; sergeants manage daily minimum staffing and overtime.",
  },
};

// Words shown in the menu and on page headers.
const TERMS = {
  care: {
    staff: "Staff",
    staffOne: "staff member",
    schedule: "Schedule Builder",
    needs: "Weekly Needs",
    swaps: "Shift Swaps",
    timeOff: "Time Off Decisions",
    facility: "facility",
  },
  public_safety: {
    staff: "Officers",
    staffOne: "officer",
    schedule: "Roster",
    needs: "Minimum Staffing",
    swaps: "Shift Trades",
    timeOff: "Time Off",
    facility: "department",
  },
};

export const industryOf = (facilityPreferences) =>
  facilityPreferences?.industry === "public_safety" ? "public_safety" : "care";

export const termsFor = (industry) => TERMS[industry] || TERMS.care;

// Menu order (ids from the sidebar). Anything not listed keeps its place after these.
export const MENU_ORDER = {
  care: null, // as it has always been
  public_safety: ["today", "schedule-builder", "schedule", "bidding", "pickup-approvals", "special-assignments", "weekly-needs", "staff", "timeoff-decisions", "swap-requests", "labor", "attendance", "time-tracking", "payroll-exports", "members", "messages"],
};

// How a facility builds its schedule: one way or the other, never both.
// Stored as bidding.enabled ("bid" when on).
export const SCHEDULE_MODES = {
  weekly: {
    label: "Week by week",
    description: "You build each week from Weekly Needs, by hand or with auto-fill, then send it.",
    fits: ["care"],
    switchTo:
      "Bidding turns off. Any open bids stop where they are, and published bid results and the roster they built stay on the schedule. Auto-fill and building the week come back.",
    caution:
      "Police and public safety teams usually set the roster by bid. Switching to week by week means you, not seniority, decide who works which shift from now on.",
  },
  bid: {
    label: "By bid (seniority)",
    description: "People pick their shifts or vacation weeks in seniority order, and the bid builds the roster for the whole period.",
    fits: ["public_safety"],
    switchTo:
      "Bidding turns on, and auto-fill turns off, so the roster only comes from bids. You can still add a shift by hand, post overtime, approve trades and time off.",
    caution:
      "Bidding is how unionized police, fire and dispatch teams set schedules. In a healthcare building it changes how shifts are handed out: people pick by seniority instead of you building the week, and newer staff pick last. Choose it only if your contract or policy calls for bidding.",
  },
};

export const scheduleModeOf = (prefs) => (prefs?.bidding?.enabled ? "bid" : "weekly");

// Optional features, with what they do and what changes for people.
// `fits`: industries it's made for. Turning it on elsewhere asks first.
export const FEATURES = [
  {
    key: "bidding",
    label: "Shift and vacation bidding",
    description: "Staff pick their shift or vacation weeks one at a time, in seniority or rank order, from their personal link.",
    fits: ["public_safety"],
    caution:
      "Bidding is how unionized police, fire and dispatch teams set schedules. In a healthcare building it changes how shifts are handed out: people pick slots by seniority instead of you building the week, and newer staff pick last. Turn it on only if your contract or policy calls for bidding.",
    offCaution: "Any open bids stop where they are and staff can't pick until it's turned back on. Published results are kept.",
  },
  {
    key: "overtimeCodes",
    label: "Overtime codes",
    description: "Tag overtime shifts with a reason, such as Voluntary, Mandatory, Dedicated or Comp, for payroll and reports.",
    fits: ["public_safety"],
    caution:
      "Overtime codes are common where a contract pays overtime differently by type. Most healthcare buildings don't need them, and they add a step when assigning extra shifts.",
  },
  {
    key: "pickupApproval",
    label: "Approval for open-shift pickups",
    description: "Pickups by the roles you choose wait for a supervisor to approve. Everyone else's are assigned right away.",
    fits: ["public_safety", "care"],
    caution: null,
  },
  {
    key: "specialAssignments",
    label: "Special assignments",
    description: "Move someone to a temporary assignment (for example a week of day-shift detail) that replaces their regular shifts, then back.",
    fits: ["public_safety"],
    caution:
      "Special assignments are made for officers who rotate into details. In healthcare, a regular schedule change or a one-off shift usually works better.",
  },
];

/** Is an optional feature on in these preferences? */
export const featureOn = (prefs, key) => {
  if (!prefs) return false;
  if (key === "bidding") return Boolean(prefs.bidding?.enabled);
  if (key === "overtimeCodes") return Boolean(prefs.overtime?.codesEnabled);
  if (key === "pickupApproval") return Boolean(prefs.overtime?.approvalRoles?.length);
  if (key === "specialAssignments") return Boolean(prefs.specialAssignments?.enabled);
  return false;
};

export const DEFAULT_OVERTIME_CODES = ["voluntary", "mandatory", "dedicated", "comp"];
