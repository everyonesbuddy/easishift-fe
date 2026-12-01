// HQ playbook: the flows, drawn. Champions first: the department head who
// builds the schedule (DON, staffing coordinator, dietary manager) is won
// first, and carries WiserShifts to the executive director who signs off.
// Each diagram is a plain SVG that scales to the page and prints.
import { Box, Typography } from "@mui/material";
import { IOS, tint } from "../../theme/ios";

const EDGE = IOS.tertiary;
const ACCENT = IOS.blue;
const INK = IOS.ink;
const QUIET = IOS.secondary;

/** A box: a name and up to two lines under it. `main` = the one strong box. */
function Node({ x, y, w, h, name, lines = [], main = false, danger = false, bold = true }) {
  const nameY = lines.length ? y - (lines.length === 2 ? 12 : 4) : y + 4;
  return (
    <g>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx="8" fill={main ? tint(ACCENT, 0.12) : "#fff"} stroke={main ? ACCENT : danger ? IOS.red : EDGE} strokeWidth={main ? 2 : 1.25} />
      <text x={x} y={nameY} textAnchor="middle" fontSize="13" fontWeight={bold && (lines.length || main) ? 600 : 400} fill={INK}>
        {name}
      </text>
      {lines.map((l, i) => (
        <text key={l} x={x} y={nameY + 20 + i * 16} textAnchor="middle" fontSize="11.5" fill={main ? INK : QUIET}>
          {l}
        </text>
      ))}
    </g>
  );
}

function Frame({ id, height, title, sub, children }) {
  return (
    <Box sx={{ my: 2, p: { xs: 1, md: 2 }, bgcolor: IOS.surface, borderRadius: IOS.radius.card, border: `1px solid ${IOS.hairline}`, breakInside: "avoid", overflowX: "auto" }}>
      <svg viewBox={`0 0 760 ${height}`} role="img" aria-label={title} style={{ width: "100%", minWidth: 560, height: "auto", display: "block" }}>
        <defs>
          <marker id={`${id}-arrow`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill={EDGE} />
          </marker>
          <marker id={`${id}-accent`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill={ACCENT} />
          </marker>
        </defs>
        <text x="24" y="30" fontSize="15" fontWeight="600" fill={INK}>
          {title}
        </text>
        {sub && (
          <text x="24" y="50" fontSize="11.5" fill={QUIET}>
            {sub}
          </text>
        )}
        {children}
      </svg>
    </Box>
  );
}

const lines = (id, paths) => (
  <g fill="none" stroke={EDGE} strokeWidth="1.25">
    {paths.map(([d, arrow]) => (
      <path key={d} d={d} markerEnd={arrow ? `url(#${id}-arrow)` : undefined} />
    ))}
  </g>
);

/** The whole play: six steps, the executive director at step 5, and the referral loop. */
export function PlayAtAGlance() {
  const W = 208, H = 64, c1 = 128, c2 = 368, c3 = 608, a = 126, b = 246;
  return (
    <Frame id="glance" height={304} title="We win the department head first; the executive director comes at step 5" sub="Each step happens when the last one is logged in HQ, not all on one day">
      {lines("glance", [
        [`M${c1 + W / 2} ${a}H${c2 - W / 2}`, true],
        [`M${c2 + W / 2} ${a}H${c3 - W / 2}`, true],
        [`M${c3} ${a + H / 2}V${b - H / 2}`, true],
        [`M${c3 - W / 2} ${b}H${c2 + W / 2}`, true],
        [`M${c2 - W / 2} ${b}H${c1 + W / 2}`, true],
      ])}
      <path d={`M${c3 + W / 2} ${b}H740V74H${c2}V${a - H / 2}`} fill="none" stroke={ACCENT} strokeWidth="1.25" strokeDasharray="5 4" markerEnd="url(#glance-accent)" />
      <text x="560" y="68" textAnchor="middle" fontSize="11.5" fill={QUIET}>
        Referral: they name a peer at another building
      </text>
      <Node x={c1} y={a} w={W} h={H} name="1. Call the front desk" lines={["Ask who builds the schedule"]} />
      <Node x={c2} y={a} w={W} h={H} name="2. Department head" lines={["DON, dietary, scheduler"]} main />
      <Node x={c3} y={a} w={W} h={H} name="3. Free setup" lines={["Next week, built with them"]} />
      <Node x={c3} y={b} w={W} h={H} name="4. Two weeks of use" lines={["Ask who signs off"]} />
      <Node x={c2} y={b} w={W} h={H} name="5. Executive director" lines={["“[Name] is using WiserShifts”"]} />
      <Node x={c1} y={b} w={W} h={H} name="6. Paid" lines={["Flat price per building"]} />
    </Frame>
  );
}

/** Cold outreach: what each call outcome leads to. */
export function OutreachFlow() {
  const c1 = 100, w1 = 152, c2 = 300, w2 = 196, c3 = 552, w3 = 232, h = 40, rows = [100, 156, 212, 268, 324], rz = 412;
  const [ra, rb, rc, rd, re] = rows;
  return (
    <Frame id="out" height={464} title="What you log on each call decides the next step" sub="Tick the call in This week, pick what happened; HQ puts the next step on the right day">
      {lines("out", [
        [`M${c1 + w1 / 2} ${rc}H190`, false],
        [`M190 ${ra}V${re}`, false],
        ...rows.map((y) => [`M190 ${y}H${c2 - w2 / 2}`, true]),
        ...rows.map((y) => [`M${c2 + w2 / 2} ${y}H${c3 - w3 / 2}`, true]),
        [`M${c3 + w3 / 2} ${rc}H712V${rz}H${c3 + w3 / 2}`, true],
        [`M${c3 - w3 / 2} ${rz}H${c2 + w3 / 2}`, true],
      ])}
      <text x="690" y={rc - 8} textAnchor="middle" fontSize="11.5" fill={QUIET}>
        booked
      </text>
      <Node x={c1} y={rc} w={w1} h={56} name="Call the front desk" bold={false} />
      <Node x={c2} y={ra} w={w2} h={h} name="No number on file" />
      <Node x={c3} y={ra} w={w3} h={h} name="Look it up, save it, call" />
      <Node x={c2} y={rb} w={w2} h={h} name="ED or admin answers" />
      <Node x={c3} y={rb} w={w3} h={h} name="No pitch: ask to be transferred" />
      <Node x={c2} y={rc} w={w2} h={h} name="Department head reached" main />
      <Node x={c3} y={rc} w={w3} h={h} name="Offer the 30-day free trial" />
      <Node x={c2} y={rd} w={w2} h={h} name="Voicemail or no answer" />
      <Node x={c3} y={rd} w={w3} h={h} name="Again in 2 days, up to 3 tries" />
      <Node x={c2} y={re} w={w2} h={h} name="Not interested" />
      <Node x={c3} y={re} w={w3} h={h} name="Off cold lists for 180 days" danger />
      <Node x={c3} y={rz} w={w3} h={56} name="Setup with them" lines={["Ask who signs off; get their email"]} />
      <Node x={c2} y={rz} w={w3} h={56} name="Executive director unlocked" lines={["On This week: “[Name] is using WiserShifts”"]} />
    </Frame>
  );
}

/** The newsletter: one list tagged by role; department heads weekly, executives monthly. */
export function NewsletterFlow() {
  const sx = 122, sw = 196, lx = 350, lw = 168, ex = 592, ew = 264, s1 = 110, s2 = 172, s3 = 234, e1 = 130, e2 = 214, rz = 332;
  return (
    <Frame id="nl" height={386} title="Department heads hear from us every week; executives once a month" sub="Planned. Today one list alternates leaders and schedulers week by week">
      {lines("nl", [
        [`M${sx + sw / 2} ${s1}H243V${s3}`, false],
        [`M${sx + sw / 2} ${s2}H243`, false],
        [`M${sx + sw / 2} ${s3}H243`, false],
        [`M243 ${s2}H${lx - lw / 2}`, true],
        [`M${lx + lw / 2} ${s2}H447`, false],
        [`M447 ${e1}V${e2}`, false],
        [`M447 ${e1}H${ex - ew / 2}`, true],
        [`M447 ${e2}H${ex - ew / 2}`, true],
        [`M${ex} ${e2 + 28}V${rz - 28}`, true],
        [`M${ex + ew / 2} ${e1}H744V${rz}H${ex + ew / 2}`, true],
        [`M${ex - ew / 2} ${rz}H${lx + lw / 2}`, true],
        [`M${lx - lw / 2} ${rz}H${sx + sw / 2}`, true],
      ])}
      <Node x={sx} y={s1} w={sw} h={44} name="Calculator sign-ups" />
      <Node x={sx} y={s2} w={sw} h={44} name="Department heads we call" />
      <Node x={sx} y={s3} w={sw} h={44} name="Website sign-ups" />
      <Node x={lx} y={s2} w={lw} h={56} name="Klaviyo list" lines={["each person tagged by role"]} />
      <Node x={ex} y={e1} w={ew} h={56} name="Weekly: department heads" lines={["One task fixed fast; start free"]} main />
      <Node x={ex} y={e2} w={ew} h={56} name="Monthly: executive directors" lines={["One cost number for a building their size"]} />
      <Node x={ex} y={rz} w={ew} h={56} name="A real click or a reply" lines={["Klaviyo shows who; HQ lists them"]} />
      <Node x={lx} y={rz} w={lw} h={56} name="Personal follow-up" lines={["from To do now"]} />
      <Node x={sx} y={rz} w={sw} h={56} name="Free setup booked" lines={["back into the cold outreach flow"]} />
    </Frame>
  );
}

/** Content: one department-head problem a week, on every channel, pointing to a free setup. */
export function ContentFlow() {
  const ix = 112, iw = 176, cx = 352, cw = 200, dx = 604, dw = 216, rows = [100, 152, 204, 256, 308], d1 = 152, d2 = 256, rz = 376;
  const [r1, r2, r3, r4, r5] = rows;
  return (
    <Frame id="ct" height={428} title="One problem a week, posted everywhere, pointing to a free setup" sub="Written for department heads; kitchen pieces (dietary schedules, cook call-outs) are planned">
      {lines("ct", [
        [`M${ix + iw / 2} ${r3}H226`, false],
        [`M226 ${r1}V${r5}`, false],
        ...rows.map((y) => [`M226 ${y}H${cx - cw / 2}`, true]),
        ...rows.map((y) => [`M${cx + cw / 2} ${y}H474`, false]),
        [`M474 ${r1}V${r5}`, false],
        [`M474 ${d1}H${dx - dw / 2}`, true],
        [`M474 ${d2}H${dx - dw / 2}`, true],
        [`M${dx} ${d2 + 28}V${rz - 28}`, true],
        [`M${dx + dw / 2} ${d1}H738V${rz}H${dx + dw / 2}`, true],
      ])}
      <Node x={ix} y={r3} w={iw} h={88} name="One idea a week" lines={["a department head's problem,", "e.g. a 5 a.m. call-out"]} />
      <Node x={cx} y={r1} w={cw} h={44} name="LinkedIn: 3 posts" />
      <Node x={cx} y={r2} w={cw} h={44} name="Facebook groups: answers" />
      <Node x={cx} y={r3} w={cw} h={44} name="YouTube: 1 how-to video" />
      <Node x={cx} y={r4} w={cw} h={44} name="Blog post and template" />
      <Node x={cx} y={r5} w={cw} h={44} name="The weekly newsletter" />
      <Node x={dx} y={d1} w={dw} h={56} name="Template or calculator" lines={["free, with an email to get it"]} />
      <Node x={dx} y={d2} w={dw} h={56} name="Comment or reply" lines={["message them the same day"]} />
      <Node x={dx} y={rz} w={dw} h={56} name="Free setup booked" lines={["next week, built with them"]} main />
    </Frame>
  );
}

/** Referrals: every happy department head brings the next. */
export function ReferralLoop() {
  const W = 260, H = 56, lx = 200, rx = 560, a = 110, b = 254;
  return (
    <Frame id="ref" height={306} title="Every happy department head brings the next one">
      {lines("ref", [
        [`M${lx + W / 2} ${a}H${rx - W / 2}`, true],
        [`M${rx} ${a + H / 2}V${b - H / 2}`, true],
        [`M${rx - W / 2} ${b}H${lx + W / 2}`, true],
        [`M${lx} ${b - H / 2}V${a + H / 2}`, true],
      ])}
      <Node x={lx} y={a} w={W} h={H} name="1. Using it two weeks" lines={["a department head, happy with it"]} main />
      <Node x={rx} y={a} w={W} h={H} name="2. The ask" lines={["Who schedules at other buildings?"]} />
      <Node x={rx} y={b} w={W} h={H} name="3. Call the peer" lines={["“[Name] gave me your name”"]} />
      <Node x={lx} y={b} w={W} h={H} name="4. Their free setup" lines={["and they become step 1"]} />
      <text x="380" y="176" textAnchor="middle" fontSize="13" fontWeight="600" fill={INK}>
        Thank-you: a free month for their building
      </text>
      <text x="380" y="196" textAnchor="middle" fontSize="11.5" fill={QUIET}>
        or a small gift card, if their employer allows it
      </text>
    </Frame>
  );
}

const SCRIPTS = [
  ["Calling the main line", "Call the front desk", "1. Front desk: find the department heads"],
  ["The executive director or administrator picks up", "Call the front desk", "2. You got the executive director or administrator"],
  ["You reach a DON, dietary manager or scheduler", "Call the front desk", "3. Open with a question, then 4. The offer"],
  ["They say yes", "Call the front desk", "5. Book it, then After the call: email them"],
  ["“It's not my decision”", "Call the front desk", "If they say “it's not my decision”"],
  ["At the setup", "Call the front desk", "At the setup: who signs off"],
  ["A department head is in", "Executive director", "1. Their department head sent you"],
  ["The executive director wants it for themselves", "Executive director", "3. The one-page summary"],
  ["A department head past week two", "Department head referrals", "The ask, and the text they can forward"],
  ["Calling someone they referred", "Department head referrals", "Calling the person they referred"],
];

const STEPS = [
  ["1. Front desk reached", "Calls logged on the front-desk campaign", "Call times or the list: tier, phone numbers"],
  ["2. Department head reached", "“Talked” with a department head", "The front-desk ask: who builds the schedule"],
  ["3. Setup booked", "“Booked the setup”", "The offer, or the opening question"],
  ["4. Using it two weeks later", "Schedules sent in weeks 1 and 2", "Onboarding: the setup didn't stick"],
  ["5. Executive director reached", "Calls on the executive director campaign", "The handoff: no name, no page of numbers"],
  ["6. Paid", "Workspaces on a paid plan", "Price, or value to the executive director"],
  ["Referrals", "Names asked, names given, setups from referrals", "The ask's timing, or the thank-you"],
];

function Table({ head, rows }) {
  return (
    <Box sx={{ overflowX: "auto", my: 1.5 }}>
      <Box component="table" sx={{ width: "100%", minWidth: 560, borderCollapse: "collapse", "& td, & th": { borderBottom: `1px solid ${IOS.hairline}`, p: 1, textAlign: "left", verticalAlign: "top", fontSize: 14 }, "& th": { fontSize: 12.5, color: IOS.secondary } }}>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]}>
              {r.map((c, i) => (
                <td key={c} style={i === 0 ? { fontWeight: 600 } : undefined}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </Box>
    </Box>
  );
}

const Sub = ({ children }) => <Typography sx={{ fontSize: 18, fontWeight: 700, mt: 3.5 }}>{children}</Typography>;
const Say = ({ children }) => <Typography sx={{ fontSize: 15, lineHeight: 1.65, color: IOS.ink, maxWidth: 820, mt: 0.5 }}>{children}</Typography>;

/** The flows section of the playbook page. */
export default function PlaybookFlows() {
  return (
    <Box>
      <Sub>Cold outreach</Sub>
      <Say>Every building starts at the front desk. An executive director only reaches your list once a department head at their building has talked with you, booked a setup or replied.</Say>
      <OutreachFlow />
      <Typography sx={{ fontSize: 13, fontWeight: 700, color: IOS.secondary, textTransform: "uppercase", letterSpacing: "0.04em", mt: 1 }}>Which script for which situation</Typography>
      <Table head={["Situation", "Campaign", "Script"]} rows={SCRIPTS} />

      <Sub>Newsletter</Sub>
      <Say>One Klaviyo list, no separate executive list: each person is tagged by role. Content, never a product update; anyone who really clicks or replies gets a personal follow-up that day.</Say>
      <NewsletterFlow />

      <Sub>Content</Sub>
      <Say>Written about the department head's problem, in their words. Executives get about one piece in four, always a cost number. Facebook means groups where department heads are, not owner or investor groups.</Say>
      <ContentFlow />

      <Sub>Referrals</Sub>
      <Say>Ask after a department head's second good week, for people who do the same job at other buildings. Call each name within a week, leading with who sent you. Nurses and consultants who refer as a side business stay on the Referral partners deal ($250 per paying client).</Say>
      <ReferralLoop />

      <Sub>Where people stop, and what it means</Sub>
      <Say>Count each step in HQ. If people use it but don't pay, fix the handoff to the executive director, not the product.</Say>
      <Table head={["Step", "What to count", "If people stop here, the problem is"]} rows={STEPS} />
    </Box>
  );
}
