import { useCallback, useEffect, useState } from "react";
import { Alert, Box, ButtonBase, MenuItem, TextField, Typography } from "@mui/material";
import { useNavigate, useParams } from "react-router-dom";
import { FiChevronDown, FiChevronRight } from "react-icons/fi";
import api from "./hqApi";
import { IOS } from "../../theme/ios";
import { Stat, SubTabs } from "./HqBits";
import { n } from "./hqFormat";
import HqFacilities from "./HqFacilities";
import HqPeople from "./HqPeople";
import HqSignups from "./HqSignups";
import HqWeb from "./HqWeb";
import HqConnections from "./HqConnections";
import HqNumbers from "./HqNumbers";
import HqPlaybookRead from "./HqPlaybookRead";
import HqPlaybook from "./HqPlaybook";
import HqWeek from "./HqWeek";
import HqPlays from "./HqPlays";
import HqMoney from "./HqMoney";
import HqCustomerMessages from "./HqCustomerMessages";
import HqSuccess from "./HqSuccess";
import HqTeam from "./HqTeam";
import HqPipeline from "./HqPipeline";

const ScoreboardPage = (props) => <HqPlaybook {...props} />;

/** Home: this week's checklist, and the people to get back to. */
function HomePage({ reloadKey, onChanged, overview: o }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState("week");
  return (
    <Box>
      {/* Phones: one swipeable row instead of a tall block, so the checklist starts on the first screen */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { sm: "repeat(2, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))" },
          gridAutoFlow: { xs: "column", sm: "row" },
          gridAutoColumns: { xs: "minmax(150px, 44%)", sm: "auto" },
          overflowX: { xs: "auto", sm: "visible" },
          scrollSnapType: { xs: "x mandatory", sm: "none" },
          "& > *": { scrollSnapAlign: "start" },
          mx: { xs: -1.5, sm: 0 },
          px: { xs: 1.5, sm: 0 },
          scrollbarWidth: "none",
          "&::-webkit-scrollbar": { display: "none" },
          gap: 1,
          mb: 2.5,
        }}
      >
        <Stat label="People to get back to" value={o ? n(o.plays.today) : "…"} detail={o ? `${n(o.plays.total)} open in all` : ""} tone={o?.plays.today ? IOS.blue : undefined} onClick={() => setTab("now")} />
        <Stat label="Signups" value={o ? n(o.signups.total) : "…"} detail={o ? `${o.signups.last7} this week · ${o.signups.active} active` : ""} onClick={() => navigate("/hq/signups")} />
        <Stat label="Paying" value={o ? n(o.signups.paid) : "…"} detail={o ? `${o.signups.trialing} on trial` : ""} onClick={() => navigate("/hq/numbers")} />
        <Stat label="Facilities" value={o ? n(o.facilities) : "…"} detail="on our list" onClick={() => navigate("/hq/facilities")} />
      </Box>
      <SubTabs
        tabs={[
          ["week", "This week's checklist"],
          ["now", "People to get back to"],
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "week" && <HqWeek reloadKey={reloadKey} onChanged={onChanged} />}
      {tab === "now" && <HqPlays reloadKey={reloadKey} onChanged={onChanged} title="Get back to them" note="Replies, email clicks, website leads, new signups and call-backs, plus content that's due. Most urgent first." />}
    </Box>
  );
}

// The menu: what to do this week, who we're working, how we sell, whether
// it's working, our customers, and money.
const GROUPS = [
  { label: "", items: [{ id: "week", label: "This week", Comp: HomePage, title: "This week", sub: "Hot leads first, then what we start (calls, warm emails), where they raise their hand (LinkedIn, Klaviyo, Google Ads), and customers. Tick them off as you go." }] },
  {
    label: "Prospects",
    note: "Who we're working",
    color: "#007AFF",
    ink: "#0062CC", // the same color, dark enough for text
    items: [
      { id: "pipeline", label: "Pipeline", Comp: HqPipeline, title: "Pipeline", sub: "Every building we're working, by how far it's got: calling, reached someone, setup booked, trial, paying. Open one to log the next step." },
      { id: "facilities", label: "Groups & facilities", Comp: HqFacilities, title: "Groups and their facilities", sub: "Groups at the top, their facilities under them, and people at either level. A facility in a group moves up the call list: add the group name and how many buildings." },
      { id: "people", label: "Contacts", Comp: HqPeople, title: "Contacts", sub: "The people at those buildings who decide or schedule, group leaders first." },
    ],
  },
  {
    label: "Playbook",
    note: "How we sell",
    color: "#AF52DE",
    ink: "#8E3FC2", // the same color, dark enough for text
    items: [
      { id: "playbook", label: "The playbook", Comp: HqPlaybookRead, title: "The playbook", sub: "The message, how we sell, the plays running now and the ones ready to turn on, and the week." },
      { id: "scoreboard", label: "Plays & targets", Comp: ScoreboardPage, title: "Plays and targets", sub: "Each play's weekly target against the last four weeks. Edit a play's steps, scripts and target here." },
    ],
  },
  {
    label: "Results",
    note: "Is it working",
    color: "#FF9500",
    ink: "#B35900", // the same color, dark enough for text
    items: [
      { id: "numbers", label: "Funnel: visit to paying", Comp: HqNumbers, title: "Funnel", sub: "How people come in, how far they get from first visit to paying, and where they drop off." },
      { id: "web", label: "Website & search", Comp: HqWeb, title: "Website traffic and search", sub: "Visitors, pages and sources from Google Analytics (Google Ads clicks show as google / cpc), and searches from Search Console." },
      { id: "signups", label: "Signups & calculator", Comp: HqSignups, title: "Signups and calculator emails", sub: "Who signed up, who left an email on the savings calculator, and where they came from." },
    ],
  },
  {
    label: "Customers",
    note: "Keep them healthy, grow inside their group",
    color: "#34C759",
    ink: "#1E7F3A", // the same color, dark enough for text
    items: [
      { id: "success", label: "Customer health", Comp: HqSuccess, title: "Customer health", sub: "Every customer we look after: how healthy they are and why, who owns them, the checklist for their stage, and the next check-in." },
      { id: "team", label: "Team activity", Comp: HqTeam, title: "Team activity", sub: "Everyone in a workspace, managers and staff: when they last opened the app or their link, whether texts reach them, and what they do." },
      { id: "customer-messages", label: "App alerts & nudges", Comp: HqCustomerMessages, title: "App alerts and nudges", sub: "What WiserShifts sends customers on its own: send any of them to a workspace's managers to test, see who gets texts, and what texting costs this month." },
    ],
  },
  {
    label: "Money",
    note: "Revenue, costs and profit",
    color: "#30B0C7",
    ink: "#0E7385", // the same color, dark enough for text
    items: [{ id: "money", label: "Profit & loss", Comp: HqMoney, title: "Profit and loss", sub: "Profit and loss by month: Stripe income, what we pay for, who's subscribed, when they're billed and who pays late." }],
  },
  {
    label: "Settings",
    color: "#8E8E93",
    ink: "#6E6E73", // the same color, dark enough for text
    items: [{ id: "connections", label: "Connections & data", Comp: HqConnections, title: "Connections and data", sub: "Keys, imports, Google Sheets and backups." }],
  },
];
const ITEMS = GROUPS.flatMap((g) => g.items);
// Real pages we don't use day to day yet (no data in them, or not our main way to sell right now).
// They sit under "More" at the bottom of the menu; move one back by removing its `later`.
const LATER = GROUPS.flatMap((g) => g.items.filter((it) => it.later).map((it) => ({ it, g })));
const MORE_KEY = "hq.menu.more";
// Old links keep working.
// Old links keep working: removed pages land on the closest one.
const ALIASES = { plays: "week", overall: "week", content: "web", channels: "web", email: "signups", calendar: "playbook", "content-plan": "playbook", schedulers: "playbook", leadership: "playbook", partners: "playbook", facebook: "week", government: "pipeline" };

/** HQ: WiserShifts' own command center (inside HqApp, behind the HQ sign-in). */
export default function HqPage() {
  const { tab = "week" } = useParams();
  const navigate = useNavigate();
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const reload = useCallback(() => setReloadKey((k) => k + 1), []);
  const current = ITEMS.find((t) => t.id === (ALIASES[tab] || tab)) || ITEMS[0];
  const currentGroup = GROUPS.find((g) => g.items.includes(current));
  const [moreOpen, setMoreOpen] = useState(() => {
    try {
      return localStorage.getItem(MORE_KEY) === "1";
    } catch {
      return false;
    }
  });
  const showMore = moreOpen || Boolean(current.later);
  const toggleMore = () => {
    const next = !showMore;
    setMoreOpen(next);
    try {
      localStorage.setItem(MORE_KEY, next ? "1" : "0");
    } catch {
      // the menu still works without remembering
    }
  };

  useEffect(() => {
    if (current.id !== "week") return;
    api
      .get("/hq/overview")
      .then((res) => {
        setOverview(res.data);
        setError("");
      })
      .catch((err) => err?.response?.status !== 401 && setError("Couldn't load HQ."));
  }, [reloadKey, current.id]);

  
  return (
    <Box sx={{ display: "flex", minHeight: "calc(100vh - 56px)" }}>
      {/* Side menu (desktop) */}
      <Box
        component="nav"
        data-hq-chrome
        sx={{ display: { xs: "none", md: "block" }, width: 220, flexShrink: 0, borderRight: `1px solid ${IOS.separator}`, bgcolor: IOS.surface, py: 2, position: "sticky", top: 56, alignSelf: "flex-start", height: "calc(100vh - 56px)", overflowY: "auto" }}
      >
        {GROUPS.map((g) => (
          <Box key={g.label} sx={{ mb: 1.5 }}>
            {g.label && (
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, px: 2.5 }}>
                <Box sx={{ width: 8, height: 8, borderRadius: "2px", bgcolor: g.color || IOS.tertiary, flexShrink: 0 }} />
                <Typography sx={{ fontSize: 10.5, fontWeight: 750, letterSpacing: "0.04em", textTransform: "uppercase", whiteSpace: "nowrap", color: g.ink || IOS.tertiary }}>{g.label}</Typography>
              </Box>
            )}
            {g.note && <Typography sx={{ px: 2.5, pl: 4, fontSize: 11.5, color: IOS.tertiary, lineHeight: 1.3, mb: 0.5 }}>{g.note}</Typography>}
            {g.items.filter((it) => !it.later).map((it) => {
              const active = it.id === current.id;
              return (
                <ButtonBase
                  key={it.id}
                  onClick={() => navigate(`/hq/${it.id}`)}
                  sx={{
                    display: "block",
                    textAlign: "left",
                    width: "calc(100% - 16px)",
                    mx: 1,
                    px: 1.5,
                    py: 0.85,
                    borderRadius: "8px",
                    fontSize: 14.5,
                    fontWeight: active ? 700 : 500,
                    color: active ? IOS.ink : IOS.secondary,
                    bgcolor: active ? (g.color ? `${g.color}1F` : IOS.fill) : "transparent",
                    boxShadow: active && g.color ? `inset 3px 0 0 ${g.color}` : "none",
                    "&:hover": { bgcolor: g.color ? `${g.color}14` : IOS.fill },
                  }}
                >
                  {it.label}
                </ButtonBase>
              );
            })}
          </Box>
        ))}
        {/* Pages we're not using day to day yet: out of the way, one click to open */}
        {LATER.length > 0 && <Box sx={{ mt: 0.5, borderTop: `1px solid ${IOS.separator}`, pt: 1 }}>
          <ButtonBase onClick={toggleMore} aria-expanded={showMore} sx={{ display: "flex", alignItems: "center", gap: 0.5, width: "calc(100% - 16px)", mx: 1, px: 1.5, py: 0.75, borderRadius: "8px", fontSize: 13, fontWeight: 650, color: IOS.secondary, justifyContent: "flex-start" }}>
            {showMore ? <FiChevronDown size={14} /> : <FiChevronRight size={14} />} More ({LATER.length})
          </ButtonBase>
          {showMore &&
            LATER.map(({ it, g }) => {
              const active = it.id === current.id;
              return (
                <ButtonBase
                  key={it.id}
                  onClick={() => navigate(`/hq/${it.id}`)}
                  sx={{ display: "block", textAlign: "left", width: "calc(100% - 16px)", mx: 1, px: 1.5, py: 0.7, borderRadius: "8px", fontSize: 13.5, fontWeight: active ? 700 : 500, color: active ? IOS.ink : IOS.secondary, bgcolor: active ? `${g.color}1F` : "transparent", "&:hover": { bgcolor: `${g.color}14` } }}
                >
                  {it.label}
                  <Box component="span" sx={{ display: "block", fontSize: 11, color: g.ink, fontWeight: 600 }}>{g.label}</Box>
                </ButtonBase>
              );
            })}
        </Box>}
      </Box>

      <Box sx={{ flex: 1, minWidth: 0, px: { xs: 1.5, sm: 2, md: 3.5 }, pt: { xs: 0, md: 3 }, pb: 8, maxWidth: 1400 }}>
        {/* Menu (phone): stays under the top bar while you scroll */}
        <Box data-hq-chrome sx={{ display: { md: "none" }, position: "sticky", top: 56, zIndex: 5, bgcolor: IOS.canvas, py: 1.25, mb: 0.5 }}>
        <TextField select size="small" fullWidth value={current.id} onChange={(e) => navigate(`/hq/${e.target.value}`)} sx={{ bgcolor: IOS.surface }}>
          {GROUPS.flatMap((g) => [
            <MenuItem key={`h-${g.label || "top"}`} disabled sx={{ fontSize: 12, fontWeight: 700, opacity: "1 !important", color: g.ink || IOS.tertiary }}>
              {(g.label || "Home").toUpperCase()}
            </MenuItem>,
            ...g.items.filter((it) => !it.later).map((it) => (
              <MenuItem key={it.id} value={it.id}>
                {it.label}
              </MenuItem>
            )),
          ]).concat([
            <MenuItem key="h-more" disabled sx={{ fontSize: 12, fontWeight: 700, opacity: "1 !important", color: IOS.tertiary }}>
              MORE
            </MenuItem>,
            ...LATER.map(({ it }) => (
              <MenuItem key={it.id} value={it.id}>
                {it.label}
              </MenuItem>
            )),
          ])}
        </TextField>
        </Box>

        {currentGroup?.label && (
          <Typography sx={{ display: { xs: "none", md: "block" }, fontSize: 12, fontWeight: 750, letterSpacing: "0.06em", textTransform: "uppercase", color: currentGroup.ink || IOS.tertiary }}>
            {currentGroup.label}
            {currentGroup.note ? ` · ${currentGroup.note}` : ""}
          </Typography>
        )}
        <Typography sx={{ fontSize: { xs: 22, md: 28 }, fontWeight: 700, letterSpacing: "-0.025em", lineHeight: 1.2 }}>{current.title}</Typography>
        {/* Phones: the description is cut to two lines (the page itself says the rest) */}
        <Typography sx={{ color: IOS.secondary, fontSize: { xs: 13, md: 14.5 }, mb: { xs: 1.75, md: 2.5 }, display: { xs: "-webkit-box", md: "block" }, WebkitLineClamp: { xs: 2, md: "none" }, WebkitBoxOrient: "vertical", overflow: { xs: "hidden", md: "visible" } }}>{current.sub}</Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        <current.Comp reloadKey={reloadKey} onChanged={reload} overview={overview} />
      </Box>
    </Box>
  );
}
