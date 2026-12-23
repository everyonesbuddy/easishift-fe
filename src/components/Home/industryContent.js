// Plain-language copy for the general homepage and the industry pages.
// Rule of thumb: short words, short sentences, no industry jargon on the
// homepage. Each industry's own words live on its own tab and page.

export const BLUE = "#2563EB";
export const INK = "#111827";
export const MUTED = "#667085";
export const NAVBAR_HEIGHT = 80;

export const INDUSTRY_TABS = [
  {
    key: "care",
    label: "Senior care & group homes",
    people: "aides, nurses and caregivers",
    points: [
      "Say how many aides and nurses each shift needs. Every new week starts from it.",
      "Someone calls out at 5 AM? Text the open shift to everyone who can take it.",
      "See staff hours per resident against your budget.",
    ],
    link: { label: "See WiserShifts for senior care", to: "/senior-living" },
  },
  {
    key: "police",
    label: "Police & public safety",
    people: "officers, sergeants and dispatchers",
    points: [
      "Run your shift bid in seniority order. When it's done, the roster builds itself.",
      "Post overtime with the right code, and have a supervisor approve who picks it up.",
      "Move an officer to a special assignment, and put their regular shifts back when it ends.",
    ],
    link: { label: "See WiserShifts for public safety", to: "/public-safety" },
  },
  {
    key: "other",
    label: "Other shift teams",
    people: "guards, dispatchers, front desk, warehouse and more",
    points: [
      "Name your own roles and shift times. Nothing is set up for someone else's job.",
      "Everyone sees their shifts on their phone.",
      "Swaps and time off come to you to approve in one tap.",
    ],
    note: "Pick \u201cOther\u201d when you set up, and make it fit your team.",
    link: { label: "Start free", to: "/signup-tenant" },
  },
];

export const HOW_IT_WORKS = [
  {
    title: "Say what you need",
    text: "Like 3 people on days and 2 on nights. Do it once. Every new week starts from it.",
  },
  {
    title: "Fill the shifts",
    text: "Put people in yourself, let auto-fill do it, or let your team pick by seniority.",
  },
  {
    title: "Everyone gets a text",
    text: "Each person gets their own link and sees just their shifts. No app. No password.",
  },
];

export const EVERYDAY = [
  {
    key: "callout",
    title: "When someone can't make it",
    text: "Text the open shift to people who are free and won't go into overtime. The first yes gets it.",
  },
  {
    key: "swap",
    title: "Swaps and time off",
    text: "Your team asks from their phone. You say yes or no in one tap.",
  },
  {
    key: "clock",
    title: "A time clock",
    text: "People clock in and out on their phone, so you pay for the hours really worked.",
  },
  {
    key: "overtime",
    title: "Overtime warnings",
    text: "See who's about to go over 40 hours before it happens, not on payday.",
  },
  {
    key: "messages",
    title: "Team messages",
    text: "Send a message to your whole team or just one person.",
  },
  {
    key: "payroll",
    title: "Hours to payroll",
    text: "Export hours for Gusto, QuickBooks or Rippling. Keep the payroll you use now.",
  },
];

export const LOCATIONS_POINTS = [
  "Each location runs its own schedule with its own manager.",
  "You see every location on one screen, with the ones that need help first.",
  "Share people between locations before you pay an agency.",
  "One login. One bill.",
];

export const TOGGLES = [
  { label: "Shift bidding by seniority", on: true },
  { label: "Overtime codes", on: true },
  { label: "Supervisor approves pickups", on: false },
  { label: "Special assignments", on: false },
  { label: "Share people between locations", on: true },
  { label: "Staff hours vs. budget", on: false },
];

export const HOME_FAQ = [
  {
    q: "Is WiserShifts just for healthcare?",
    a: "No. It's for any team that works in shifts. Senior care and police have their own setup. Everyone else picks \u201cOther\u201d and sets their own roles and shift times.",
  },
  {
    q: "Do my people need an app or a password?",
    a: "No. Each person gets their own link by text or email. If they have the app, the link opens it.",
  },
  {
    q: "We have more than one location. Does that work?",
    a: "Yes. Each location keeps its own schedule and manager. Leaders get one login that opens all of them, and one bill.",
  },
  {
    q: "Will turning on a feature mess up how we work?",
    a: "No surprises. Before a big change, WiserShifts tells you what will change. You can turn it back off.",
  },
  {
    q: "Is WiserShifts a staffing agency?",
    a: "No. It's software for your own team. We don't supply workers.",
  },
  {
    q: "What does it cost?",
    a: "One location with up to 15 people is free. Paid plans are priced per location, and the price per location drops once you have 3 or more.",
  },
];

export const PUBLIC_SAFETY = {
  eyebrow: "For police and public safety",
  title: "Bids, rosters and overtime in one place.",
  subtitle:
    "WiserShifts runs your shift bid by seniority, builds the roster from it, and handles the changes that come every day: overtime, trades, time off and special assignments.",
  features: [
    { title: "Shift bids by seniority", text: "Officers pick in order: by seniority date, rank or badge number. Each one gets a text when it's their turn." },
    { title: "A roster that builds itself", text: "Publish the bid and every officer's shifts are placed for the whole period, watch by watch." },
    { title: "Minimum staffing", text: "Set how many people each watch needs. See right away which watch is short." },
    { title: "Overtime with codes", text: "Post an open spot as voluntary, mandatory, dedicated or comp time. Use your own codes if you have them." },
    { title: "Supervisor approval", text: "Choose which jobs need a sergeant to say yes before someone picks up overtime." },
    { title: "Special assignments", text: "Move an officer for a set time. Their regular shifts come back when it ends." },
    { title: "Shift trades and time off", text: "Officers ask from their phone. Supervisors approve in one tap." },
    { title: "Out-of-class shifts", text: "Fill a spot with someone from a different rank when you need to, and keep a record of it." },
  ],
  comingSoon: [
    "A monthly view you can print",
    "Daily timecards for your payroll system",
    "Sign in with your city's login (single sign-on)",
  ],
};
