// Plain-language copy for the general homepage and the industry pages.
// Rule of thumb: short words, short sentences. The homepage leads with the
// one message (cut agency and overtime spend, happier staff) for any shift
// team; each industry gets its own words on its own page.

export const BLUE = "#2563EB";
export const INK = "#111827";
export const MUTED = "#667085";
export const NAVBAR_HEIGHT = 80;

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
    q: "How does it cut agency and overtime spend?",
    a: "Open shifts go to your own people first, by text, starting with those who are free and won't go into overtime. You see who's close to 40 hours before you schedule them. A staffing agency only gets the shifts your team can't cover.",
  },
  {
    q: "What kinds of teams use WiserShifts?",
    a: "Any team that works in shifts. You set your own roles and shift times, and turn on only the tools you need.",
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
    a: "No. It's software for your own team. It helps you rely on staffing agencies less, and we don't supply workers.",
  },
  {
    q: "What does it cost?",
    a: "One location with up to 15 people is free. Paid plans are priced per location, and the price per location drops once you have 3 or more.",
  },
];

// The industries section: on the homepage, in the menu, one page each.
export const INDUSTRIES = [
  {
    key: "care",
    label: "Senior care & group homes",
    to: "/senior-living",
    title: "Senior living, nursing and group homes",
    text: "Call-outs go to your own aides and nurses first, not the agency. See staffing against target and overtime across every building.",
    examples: "Senior living · skilled nursing · group homes and IDD · behavioral health · hospice houses",
  },
  {
    key: "safety",
    label: "Police & public safety",
    to: "/public-safety",
    title: "Police and public safety",
    text: "Shift bids by seniority, a roster that builds itself, minimum staffing by watch, and overtime with your own codes.",
    examples: "Police departments · sheriff's offices · corrections · 911 and dispatch",
  },
  {
    key: "teams",
    label: "Security, warehouses & other shift teams",
    to: "/shift-teams",
    title: "Every other team that works in shifts",
    text: "Your roles, your shift times, the tools you need. Open shifts go to your own people first, so you lean on temps and overtime less.",
    examples: "Security · manufacturing and warehouses · hospitality and events · facilities and maintenance · home care",
  },
];

// The page for every other shift team (security, warehouses and the rest).
export const SHIFT_TEAMS = {
  eyebrow: "For any team that works in shifts",
  title: "Your shifts, covered by your own people.",
  subtitle:
    "Security, manufacturing, warehouses, hospitality, facilities: if your team works shifts, WiserShifts fits. Set your own roles and shift times, text open shifts to your own people first, and lean on temps and overtime less.",
  examples: ["Security officers", "Manufacturing", "Warehouses and distribution", "Hospitality and events", "Facilities and maintenance", "Home care"],
  points: [
    { title: "Your roles, your shifts", text: "Guards, leads, pickers, operators, techs: name your own roles and shift times. Days, nights, 12s or rotating." },
    { title: "Open shifts to your own team first", text: "When someone calls out, the shift is texted to people who are free and won't go into overtime. The first yes gets it." },
    { title: "Temps as the last call", text: "A staffing agency or temp only gets the shifts your own team can't cover." },
    { title: "Overtime you see coming", text: "See who's close to 40 hours before you schedule them, not on payday." },
    { title: "Every site on one screen", text: "Each site or client location keeps its own schedule. You see coverage across all of them and share people between sites." },
    { title: "A time clock and hours to payroll", text: "People clock in on their phone. Export hours to Gusto, QuickBooks or Rippling." },
  ],
};

export const PUBLIC_SAFETY = {
  eyebrow: "For police and public safety",
  title: "Bids, rosters and overtime in one place.",
  subtitle:
    "WiserShifts runs your shift bid by seniority, builds the roster from it, and handles the changes that come every day: overtime, trades, time off and special assignments. You see overtime spend coming before it's paid.",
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
