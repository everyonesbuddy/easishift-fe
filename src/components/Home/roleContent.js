import {
  FiAlertTriangle,
  FiAward,
  FiBarChart2,
  FiClock,
  FiCopy,
  FiCreditCard,
  FiFileText,
  FiGrid,
  FiShare2,
  FiHeart,
  FiLayers,
  FiLock,
  FiMail,
  FiSend,
  FiShuffle,
  FiTarget,
  FiTrendingDown,
} from "react-icons/fi";

/** Said once on every page, so nobody mistakes us for an agency. */
export const NOT_AN_AGENCY = "WiserShifts is software for your own team. We don't supply staff.";

export const DEMO_URL = "https://calendly.com/wisershifts-info/30min";

/**
 * The people we sell to, group leaders first. Used by the "Built for your role" tabs on the
 * home page and the /for/:role pages. `mocks` name drawings in ProductMocks.
 */
export const ROLES = [
  {
    slug: "operators",
    tab: "COOs and regional leaders",
    tabShort: "Group leaders",
    eyebrow: "For COOs, VPs of operations and regional directors",
    title: "Every community on one screen, before Monday's meeting.",
    subtitle:
      "Coverage, overtime coming, staff hours per resident per day against target and labor cost for every building you run, worst first. One login, one invoice, and your own staff shared across buildings before anyone calls an agency.",
    points: [
      { icon: FiGrid, title: "The group overview", text: "Every community's day, overtime coming, staffing against target and next week's schedule, with a short list of what needs you." },
      { icon: FiShare2, title: "A float pool across your buildings", text: "Open shifts go to staff at sister communities who said they'll float, with hours counted across every building so nobody tips into overtime." },
      { icon: FiClock, title: "Overtime no single building can see", text: "Someone at 32 hours in one building and 16 in another is flagged before payroll, not after." },
      { icon: FiMail, title: "One Monday email for the whole group", text: "Every community's week in one email to you and your leadership team. Each administrator still gets their own." },
      { icon: FiCopy, title: "Open a new building in an afternoon", text: "Copy roles, shift times, weekly needs and pay rates from a building that already runs well." },
      { icon: FiCreditCard, title: "One login, one invoice", text: "Open any community you cover without signing out. Priced per community, less the more you run." },
    ],
    mocks: ["group", "float"],
    calculator: { label: "Overtime cost calculator", to: "/calculators/overtime-cost-calculator" },
    primary: "demo",
    note: "Each community keeps its own schedule, staff and administrator. Book a demo and we'll set your group up with you.",
  },
  {
    slug: "schedulers",
    tab: "Schedulers",
    tabShort: "Schedulers",
    eyebrow: "For schedulers and staffing coordinators",
    title: "Get next week out tonight, and keep it covered.",
    subtitle:
      "Set your weekly needs once. Build the week by hand or with auto-fill, send everyone their own link, and fill call-outs from your phone.",
    points: [
      { icon: FiLayers, title: "Weekly Needs, reused every week", text: "How many aides, DSPs, techs and nurses each shift needs. Every new week starts from it." },
      { icon: FiSend, title: "Sent in one click", text: "Each person gets their own link by text or email and sees just their shifts. No app or password for your staff." },
      { icon: FiAlertTriangle, title: "Open spots and call-outs in one place", text: "Today shows what's still open for the next three days. Tap Fill to see who on your team is qualified and free." },
      { icon: FiShuffle, title: "Swaps without the group text", text: "Your staff ask to swap or pick up a shift from their link. You approve it in one tap." },
    ],
    mocks: ["week"],
    calculator: { label: "Call-out cost calculator", to: "/calculators/call-out-cost-calculator" },
    primary: "start",
  },
  {
    slug: "directors",
    tab: "Directors and administrators",
    tabShort: "Directors & admins",
    eyebrow: "For directors of nursing, program directors and administrators",
    title: "Catch overtime and open shifts before payroll does.",
    subtitle:
      "Your building's labor at a glance: staff hours per resident per day against budget, overtime coming, call-outs by shift, certifications about to expire, and who's showing signs of burning out.",
    points: [
      { icon: FiClock, title: "Overtime before payroll", text: "See who's heading past 40 hours and on which day. Fix moves a shift to someone on your team with room." },
      { icon: FiTarget, title: "Staff hours per resident per day vs budget", text: "Staffed hours against your target, with the math written out and how much of a gap is open shifts." },
      { icon: FiAward, title: "Certifications about to expire", text: "Expired, or expiring in the next 30 days, so nobody works a shift they're not cleared for." },
      { icon: FiHeart, title: "Who to check in with", text: "Repeated call-outs, overtime streaks and hours dropping off: the early signs someone may leave." },
    ],
    mocks: ["overtime", "budget"],
    calculator: { label: "Staff hours per resident per day calculator", to: "/calculators/hours-per-resident-day-calculator" },
    primary: "start",
  },
];

export const roleBySlug = (slug) => ROLES.find((r) => r.slug === slug) || null;

export const FAQ = [
  {
    q: "We run several communities. How does it work?",
    a: "Each community keeps its own schedule, staff, settings and administrator. Your leadership team gets one login that opens every community they cover, a group overview, one Monday email for the whole group and one invoice. Regional directors can be limited to their own buildings.",
  },
  {
    q: "Can staff pick up shifts at our other buildings?",
    a: "Yes, if they say they will. Mark who'll float, and any scheduler in the group can offer them an open spot. Their hours count across every building, so the offer shows when a shift would put them into overtime.",
  },
  {
    q: "Is WiserShifts a staffing agency?",
    a: "No. WiserShifts is software for scheduling and running your own team. The float pool shares your own staff between your own buildings. We don't supply staff, and we don't take a cut of anyone's hours.",
  },
  {
    q: "What does it cost?",
    a: "Paid plans are priced per community, and groups pay less per community from 3 buildings, on one invoice. A single community can start free with one scheduler and up to 15 staff, and try paid features free for 14 days.",
  },
  {
    q: "Is WiserShifts only for senior living?",
    a: "No. It's built for any team that covers shifts around the clock: senior living and nursing homes, group homes and IDD residences, behavioral health residential programs and hospice houses. Setup starts you with typical roles and shifts for your type of care, and you change them to match yours.",
  },
  {
    q: "Do our staff need an account or an app?",
    a: "No. Each person gets their own link by text or email and sees just their shifts. If they have the app, the link opens it.",
  },
];
