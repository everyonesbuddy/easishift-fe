import { useEffect, useState } from "react";
import { Alert, Box, Button, ButtonBase, Checkbox, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton, Menu, MenuItem, Popover, TextField, Tooltip, Typography } from "@mui/material";
import { FiBarChart2, FiCheck, FiChevronDown, FiChevronRight, FiCopy, FiEye, FiExternalLink, FiFileText, FiMail, FiPhone, FiPlus, FiRefreshCw, FiX } from "react-icons/fi";
import HqGrowthReport from "./HqGrowthReport";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import HqHistory from "./HqHistory";
import api from "./hqApi";
import { IOS, tint } from "../../theme/ios";
import { Empty, Section, Tag } from "./HqBits";
import { errorText, localToday, n, num } from "./hqFormat";
import { AUDIENCES } from "./usePlaybookPlays";
import { copyText } from "./playFormat";
import FacilityDrawer from "./FacilityDrawer";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
// The week's sections, in the order you'd work them.
const GROUPS = [
  { motion: "outbound", key: "calls", label: "Calls", test: (p) => p.channel === "calls" },
  { motion: "outbound", key: "email", label: "Warm emails (after a call)", test: (p) => p.channel === "email" },
  { motion: "outbound", key: "linkedin-out", label: "LinkedIn outreach", test: (p) => p.channel === "linkedin" && p.list === "people" },
  { motion: "inbound", key: "checks", label: "This week's checks: LinkedIn, Klaviyo, Google Ads", test: (p) => p.list === "check" },
  { motion: "inbound", key: "content", label: "Content to publish", test: (p) => p.list === "content" },
];
const VERB = { calls: "Call", email: "Email", linkedin: "Message" };

// Content: what kind of piece it is and where it goes.
const KIND = (t) =>
  ({
    video: t.channel === "linkedin" ? "LinkedIn video" : t.channel === "facebook" ? "Facebook video" : "YouTube video",
    short_video: "YouTube Short",
    linkedin_post: "LinkedIn post",
    blog_post: "Blog post",
    newsletter: "Klaviyo email",
    email: "Email",
    template: "Template",
    facebook_post: "Facebook Page post",
  })[t.format] || { youtube: "YouTube", linkedin: "LinkedIn post", blog: "Blog post", newsletter: "Klaviyo email", facebook: "Facebook Page post", website: "Website" }[t.channel] || "Content";
const PUBLISH = (t) =>
  ({
    video: t.channel === "linkedin" ? "upload it to LinkedIn" : t.channel === "facebook" ? "post it on the Facebook Page" : "film it and upload it to YouTube",
    short_video: "post it as a YouTube Short (and a Facebook Reel)",
    linkedin_post: "post it on LinkedIn from your profile",
    blog_post: "publish it on the blog at wisershifts.com",
    newsletter: "send it in Klaviyo",
    email: "send it",
    template: "put it on the website's free templates",
    facebook_post: "post it on the WiserShifts Facebook Page",
  })[t.format] || "publish it";
const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
/** The one thing to do next with a piece, by where it is. */
function contentStep(t) {
  const go = PUBLISH(t);
  if (t.status === "idea") return t.format === "video" || t.format === "short_video" ? `Not started. Script it, then ${go}.` : `Not started. Write it, then ${go}.`;
  if (t.status === "drafting") return `In progress. Finish it, then ${go}.`;
  if (t.status === "ready") return `Ready. ${cap(go)}.`;
  if (t.status === "scheduled") return "Scheduled. Tick it once it's out.";
  return "";
}
// A new piece for a play: the format and channel it usually is.
/** A mailto: link with the play's email script filled in. */
// Links the email scripts can drop in with {calculator link}, {template link}, {directors page}.
const LINKS = {
  "calculator link": "https://wisershifts.com/savings",
  "savings calculator": "https://wisershifts.com/savings",
  "hprd calculator": "https://wisershifts.com/savings",
  "call-out calculator": "https://wisershifts.com/savings",
  "template link": "https://wisershifts.com/templates/weekly-cna-schedule-template.pdf",
  "directors page": "https://wisershifts.com/for/directors",
  "signup link": "https://wisershifts.com/signup",
  "operators link": "https://wisershifts.com/for/operators",
  "demo link": "https://calendly.com/wisershifts-info/30min",
  "pricing link": "https://wisershifts.com/pricing",
};
/** Fill a script's placeholders, written as {First name} or [first name]. */
function fillScript(text, { firstName, facility, sender, role }) {
  const tag = (words) => new RegExp(`[\\[{]\\s*(?:${words})\\s*[\\]}]`, "gi");
  let out = String(text || "");
  // No name yet (they left and you're calling for whoever has the job): ask for the role instead.
  if (!firstName && role) out = out.replace(new RegExp(`(reach|speak (?:to|with)|for|calling) ${tag("first ?name|firstname|name").source}`, "gi"), `$1 your ${role}`);
  out = out
    .replace(tag("first ?name|firstname|name"), firstName || "there")
    .replace(tag("group|group name|company"), facility || "your group")
    .replace(tag("building|facility|community|building name|facility name|community name"), facility || "your building")
    .replace(tag("your name|my name|sender"), sender || "");
  for (const [k, url] of Object.entries(LINKS)) out = out.replace(tag(k.replace(/[-]/g, "\\-")), url);
  return out;
}
/** For someone with no name on file, their job title, so the script asks for the role. */
const roleOf = (t) => (t.kind === "contact" && !t.firstName ? t.title || "" : "");

/**
 * Fill what HQ knows into the "you spoke with their scheduler" script: the
 * scheduler's name, when, and the booked setup. Only when that call is on file.
 */
function fillKnown(text, k) {
  if (!text || !k?.spokeWithScheduler) return text;
  let out = text.replace(/^\[(?:Only use this if|Use this when) HQ shows[^\]]*\]\s*/m, "");
  if (k.schedulerName) out = out.replace(/\[(?:scheduler's|Department head's) name\]/g, k.schedulerName);
  if (k.spokeOn) out = out.replace(/\[when\]/g, `on ${k.spokeOn}`);
  out = out.replace(/\[, and we're setting up next week together\]/g, k.setupBooked ? ", and we're setting up next week together" : "");
  return out;
}

/**
 * Which script fits this person, from what HQ knows: the right email in a
 * sequence, the assisted living version for an assisted living building,
 * the voicemail for another try, and "you spoke with their scheduler" only
 * when that call is on file.
 */
function pickVersion(versions, t) {
  const al = (x) => /assisted living/i.test(x.label || "");
  const spoke = (x) => /spoken with their scheduler|department head sent you/i.test(x.label || "");
  const fits = (x) => (t.known?.assisted ? true : !al(x)) && (t.known?.spokeWithScheduler || !spoke(x));
  const first = (test) => {
    const pref = versions.findIndex((x) => test(x) && (t.known?.assisted ? al(x) : true) && fits(x));
    return pref >= 0 ? pref : versions.findIndex((x) => test(x) && fits(x));
  };
  // A recap after a call: the one for who it is and what happened.
  if (/^Recap/.test(t.reason || "")) {
    const want = t.stage === "executive" ? /executive director/i : /Booked/.test(t.reason) ? /setup is booked/i : /department head/i;
    const k = versions.findIndex((x) => /^Recap/.test(x.label || "") && want.test(x.label || ""));
    if (k >= 0) return k;
  }
  if (t.step) return first((x) => new RegExp(`Email ${t.step}\\b`).test(x.label || ""));
  if (/^Try again/.test(t.reason || "")) return first((x) => /voicemail/i.test(x.label || ""));
  if (t.known?.spokeWithScheduler) {
    const k = versions.findIndex(spoke);
    if (k >= 0) return k;
  }
  // Growing inside a group: the front desk, or the department head when we have their name.
  if (t.stage === "next") {
    const k = versions.findIndex((x) => (t.firstName ? /Department head/i : /Front desk/i).test(x.label || ""));
    if (k >= 0) return k;
  }
  // Step 4, the group: the script for what got us here (a facility pays, or department heads are in).
  if (t.stage === "group") {
    const want = /^Group ·/i;
    const pick = t.proofKind === "paying" ? /already uses it/i : /department heads/i;
    const k = versions.findIndex((x) => want.test(x.label || "") && pick.test(x.label || ""));
    if (k >= 0) return k;
    const any = versions.findIndex((x) => want.test(x.label || ""));
    if (any >= 0) return any;
  }
  // On the calls list, the step picks the script: the executive director's for step 3.
  if (t.stage === "executive") {
    const ed = (x) => /^Executive director ·/.test(x.label || "");
    const warm = versions.findIndex((x) => ed(x) && /department head sent you/i.test(x.label || ""));
    const cold = versions.findIndex((x) => ed(x));
    if (warm >= 0 || cold >= 0) return warm >= 0 ? warm : cold;
  }
  // A department head we already have a name for: skip the front desk.
  if (t.kind === "contact" && !t.email) {
    const k = versions.findIndex((x) => /^\d+\. Department head: open/i.test(x.label || ""));
    if (k >= 0) return k;
  }
  if (!t.email) return Math.max(0, versions.findIndex(fits));
  return first((x) => /^Email 1\b/.test(x.label || "") || /· Email 1 ·/.test(x.label || ""));
}

function mailto(t, script, sender) {
  if (!script) return `mailto:${t.email}`;
  const facility = (t.detail || "").split(" · ")[0];
  const fill = (x) => fillScript(x, { firstName: t.firstName, facility, sender, role: roleOf(t) });
  return `mailto:${t.email}?subject=${encodeURIComponent(fill(script.subject))}&body=${encodeURIComponent(fill(script.body))}`;
}

/**
 * The email for one person, filled in: pick a version of the play's script,
 * copy the subject and body, or open it in your email.
 */
function EmailPreview({ t, scripts, sender, onClose }) {
  const versions = scripts.filter((x) => x.body);
  const isCall = !t.email;
  // Start on the version that fits: the right email in a sequence, the voicemail for another try.
  const [i, setI] = useState(() => Math.max(0, pickVersion(versions, t)));
  const facility = (t.detail || "").split(" · ")[0];
  const v = versions[i] || { label: "", subject: "", body: "" };
  const subject = fillScript(v.subject, { firstName: t.firstName, facility, sender, role: roleOf(t) });
  const body = fillKnown(fillScript(v.body, { firstName: t.firstName, facility, sender, role: roleOf(t) }), t.known);
  const box = { bgcolor: IOS.canvas, borderRadius: "10px", p: 1.5, position: "relative" };
  const copyBtn = (text, label) => (
    <Button size="small" startIcon={<FiCopy size={13} />} onClick={() => copyText(text)} sx={{ position: { sm: "absolute" }, top: 6, right: 6 }}>
      {label}
    </Button>
  );
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle sx={{ pb: 0.5 }}>
        {STAGE[t.stage] && (
          <Typography sx={{ fontSize: 13, fontWeight: 700, color: STAGE[t.stage].color, mb: 0.25 }}>
            {STAGE[t.stage].label}
            {t.known?.status ? ` · ${t.known.status}` : ""}
            {t.reason ? ` · ${t.reason}` : ""}
          </Typography>
        )}
        {isCall ? "Call" : "Email to"} {t.title}
        <Typography sx={{ fontSize: 13.5, color: IOS.secondary }}>
          {t.detail}
          {t.reason ? ` · ${t.reason}` : ""}
        </Typography>
      </DialogTitle>
      <DialogContent sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 1.5, pt: "12px !important" }}>
        {versions.length > 1 && (
          <TextField select size="small" label={STAGE[t.stage] ? `Script (${STAGE[t.stage].label.toLowerCase()})` : "Version"} value={i} onChange={(e) => setI(Number(e.target.value))}>
            {versions.map((x, k) => (
              <MenuItem key={k} value={k}>
                {x.label || `Version ${k + 1}`}
              </MenuItem>
            ))}
          </TextField>
        )}
        {isCall && !t.phone && t.needsPhone && (
          <Box sx={{ ...box, bgcolor: "rgba(255,149,0,0.08)" }}>
            <Typography sx={{ fontSize: 13.5 }}>No front-desk number yet. Look it up on their website or Google, save it on the to-do, then call.</Typography>
          </Box>
        )}
        {isCall ? (
          t.phone && (
            <Box sx={box}>
              <Typography sx={{ fontSize: 12, fontWeight: 700, color: IOS.secondary, textTransform: "uppercase", letterSpacing: "0.06em" }}>Phone</Typography>
              <Typography sx={{ fontSize: 14.5, pr: { sm: 14 } }}>{t.phone}</Typography>
              {copyBtn(t.phone, "Copy number")}
            </Box>
          )
        ) : (
          <Box sx={box}>
            <Typography sx={{ fontSize: 12, fontWeight: 700, color: IOS.secondary, textTransform: "uppercase", letterSpacing: "0.06em" }}>To</Typography>
            <Typography sx={{ fontSize: 14.5, pr: { sm: 14 } }}>{t.email}</Typography>
            {copyBtn(t.email, "Copy address")}
          </Box>
        )}
        {t.known && (t.known.facts.length > 0 || t.known.history.length > 0) && (
          <Box sx={{ ...box, bgcolor: "rgba(0,122,255,0.06)" }}>
            <Typography sx={{ fontSize: 12, fontWeight: 700, color: IOS.secondary, textTransform: "uppercase", letterSpacing: "0.06em" }}>What HQ knows</Typography>
            {t.known.facts.map((f) => (
              <Typography key={f} sx={{ fontSize: 13.5, mt: 0.25 }}>{f}</Typography>
            ))}
            {t.known.history.length > 0 && (
              <>
                <Typography sx={{ fontSize: 12.5, color: IOS.secondary, mt: 0.75 }}>Last touches</Typography>
                {t.known.history.map((h) => (
                  <Typography key={h} sx={{ fontSize: 13.5 }}>{h}</Typography>
                ))}
              </>
            )}
            {t.known.spokeWithScheduler && <Typography sx={{ fontSize: 12.5, color: IOS.greenText, mt: 0.5, fontWeight: 600 }}>A department head at this building is in, so the script below leads with them.</Typography>}
          </Box>
        )}
        {subject && (
          <Box sx={box}>
            <Typography sx={{ fontSize: 12, fontWeight: 700, color: IOS.secondary, textTransform: "uppercase", letterSpacing: "0.06em" }}>Subject</Typography>
            <Typography sx={{ fontSize: 14.5, fontWeight: 600, pr: { sm: 14 } }}>{subject}</Typography>
            {copyBtn(subject, "Copy subject")}
          </Box>
        )}
        <Box sx={box}>
          <Typography sx={{ fontSize: 12, fontWeight: 700, color: IOS.secondary, textTransform: "uppercase", letterSpacing: "0.06em" }}>{isCall && !v.subject ? "What to say" : "Email"}</Typography>
          <Typography sx={{ fontSize: 14.5, whiteSpace: "pre-wrap", lineHeight: 1.55, mt: 0.5, pr: { sm: 14 } }}>{body}</Typography>
          {copyBtn(body, isCall && !v.subject ? "Copy" : "Copy email")}
        </Box>
        {!isCall && !t.firstName && <Typography sx={{ fontSize: 12.5, color: IOS.orangeText }}>No first name on file, so it says "Hi there". Change it if you know their name.</Typography>}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose}>Close</Button>
        {isCall ? (
          t.phone && (
            <Button variant="contained" disableElevation startIcon={<FiPhone />} href={`tel:${t.phone}`} sx={{ borderRadius: IOS.radius.round }}>
              Call {t.phone}
            </Button>
          )
        ) : (
          <Button variant="contained" disableElevation startIcon={<FiMail />} href={mailto(t, v, sender)} sx={{ borderRadius: IOS.radius.round }}>
            Open in email
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}

// What happened on a call. "Call back" asks for the day; the rest are one tap.
const CALL_OUTCOMES = [
  ["booked", "Booked the setup", "Off the cold list; it's a setup now."],
  ["callback", "Reached: call back…", "Pick the day; it shows up then."],
  ["reached", "Talked, no next step", ""],
  ["voicemail", "Left a voicemail", "Tried again in 2 days, up to 3 times."],
  ["no_answer", "No answer", "Tried again in 2 days, up to 3 times."],
  ["not_interested", "Not interested", "Off the list."],
  ["wrong_number", "Wrong number", "Off the list. Fix the number on Facilities."],
  ["left", "No longer works there", "Off your lists for good. Add who replaced them, if you know."],
];
/** Two working days from today, as "2026-11-06". */
function inTwoWorkdays() {
  const d = new Date();
  let left = 2;
  while (left > 0) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) left -= 1;
  }
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** "Call back": the day, and what they said. */
function CallbackDialog({ t, onClose, onSave }) {
  const [date, setDate] = useState(inTwoWorkdays);
  const [notes, setNotes] = useState("");
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Call {t.title} back</DialogTitle>
      <DialogContent sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 1.5, pt: "8px !important" }}>
        <TextField id={`cb-date-${t._id}`} type="date" size="small" label="When" value={date} onChange={(e) => setDate(e.target.value)} InputLabelProps={{ shrink: true }} inputProps={{ min: localToday() }} />
        <TextField id={`cb-notes-${t._id}`} size="small" label="What they said (optional)" placeholder="Ask for Kim after 2 p.m." value={notes} onChange={(e) => setNotes(e.target.value)} />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" disableElevation disabled={!date} onClick={() => onSave({ outcome: "callback", nextDate: date, notes })} sx={{ borderRadius: IOS.radius.round }}>
          Save call-back
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/**
 * "No longer works there": who replaced them, if they told you. For a person,
 * that's a new contact at the same building; for the front desk call, the
 * building's new scheduler. Everything is optional.
 */
function LeftDialog({ t, onClose, onSave }) {
  const building = (t.detail || "").split(" · ")[0];
  const isBuilding = t.kind === "facility";
  // The number you called usually still works (front desk), so it carries over.
  const [r, setR] = useState({ name: "", title: "", phone: t.phone || "", email: "" });
  const [keepCalling, setKeepCalling] = useState(true);
  const role = (t.title || "").split(",").slice(1).join(",").trim() || (t.firstName ? "" : t.title) || "";
  const [notes, setNotes] = useState("");
  const set = (k) => (e) => setR((x) => ({ ...x, [k]: e.target.value }));
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle sx={{ pb: 0.5 }}>{isBuilding ? `The scheduler at ${t.title} left` : `${t.title.split(",")[0]} no longer works there`}</DialogTitle>
      <DialogContent sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 1.5, pt: "8px !important" }}>
        <Typography sx={{ fontSize: 13.5, color: IOS.secondary }}>
          {isBuilding
            ? "The scheduler you had saved is cleared, and the building stays on your list. If they told you who does the schedule now, add them:"
            : `They come off every list, and their follow-up emails stop. ${building || "The building"} stays on your lists. If they told you who replaced them, add them and they'll show up as a new contact:`}
        </Typography>
        <TextField size="small" label={isBuilding ? "New scheduler's name" : "Who replaced them"} placeholder="Dana Lee" value={r.name} onChange={set("name")} autoFocus />
        {r.name.trim() ? (
          <>
            <TextField size="small" label="Their title" placeholder={role || (isBuilding ? "Staffing coordinator" : "Director of Nursing")} value={r.title} onChange={set("title")} helperText={!isBuilding && role && !r.title ? `Left empty, it stays ${role}.` : " "} />
            <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.5 }}>
              <TextField size="small" label="Phone" value={r.phone} onChange={set("phone")} helperText={t.phone && r.phone === t.phone ? "The number you called" : " "} />
              <TextField size="small" label="Email" value={r.email} onChange={set("email")} />
            </Box>
          </>
        ) : (
          !isBuilding && (
            <FormControlLabel
              sx={{ alignItems: "flex-start", ml: -0.5 }}
              control={<Checkbox size="small" checked={keepCalling} onChange={(e) => setKeepCalling(e.target.checked)} sx={{ pt: 0.25 }} />}
              label={
                <Typography sx={{ fontSize: 13.5 }}>
                  Don't know their name? Keep calling {t.phone || "this number"} for whoever is {role ? `the ${role}` : "in this job"} now.
                  <Box component="span" sx={{ display: "block", color: IOS.secondary, fontSize: 12.5 }}>They're added without a name; the script asks the front desk for {role ? `your ${role}` : "them by role"}.</Box>
                </Typography>
              }
            />
          )
        )}
        <TextField size="small" label="What they said (optional)" placeholder="She left in September; ask for Dana" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" disableElevation onClick={() => onSave({ outcome: "left", notes, ...(r.name.trim() ? { replacement: r } : isBuilding ? { keepCalling: false } : { keepCalling, replacement: { title: role, phone: r.phone } }) })} sx={{ borderRadius: IOS.radius.round }}>
          {r.name.trim() ? `Save and add ${r.name.trim().split(" ")[0]}` : !isBuilding && keepCalling ? "Save and keep calling" : "Save"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

const REASON_COLOR = (r) => (/^Call back/.test(r) ? IOS.blue : /^Try again/.test(r) ? IOS.orange : "#5856D6");
const shortDay = (d) => (d ? new Date(d).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }) : "");

const dayDate = (weekKey, i) => {
  const d = new Date(`${weekKey}T12:00:00`);
  d.setDate(d.getDate() + i);
  return d;
};
const md = (d) => d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
const when = (d) => (d ? new Date(d).toLocaleDateString(undefined, { weekday: "short" }) : "");
// A target as a whole number of to-dos ("1 every 2 weeks" is 1 when it's due).
// A weekly check counts what was ticked; everything else counts what was logged.
const doneOf = (p) => (p.list === "check" ? p.todos.filter((t) => t.done).length : p.count);
const goal = (p) => (p.weeklyTarget >= 1 ? Math.ceil(p.weeklyTarget) : 1);

function Bar({ done, target, height = 8 }) {
  const pct = Math.min(100, Math.round((done / Math.max(target, 1)) * 100));
  return (
    <Box sx={{ flex: 1, height, borderRadius: height, bgcolor: IOS.fill, overflow: "hidden" }}>
      <Box sx={{ width: `${pct}%`, height: "100%", borderRadius: height, bgcolor: pct >= 100 ? IOS.green : IOS.blue, transition: "width .3s" }} />
    </Box>
  );
}

function Tick({ done, busy, onClick, label }) {
  return (
    <ButtonBase
      onClick={onClick}
      disabled={busy}
      aria-label={label}
      sx={{ width: 26, height: 26, borderRadius: "50%", flexShrink: 0, border: done ? "none" : `2px solid ${IOS.tertiary}`, bgcolor: done ? IOS.green : "transparent", color: "#fff", "&:hover": { borderColor: IOS.green, bgcolor: done ? IOS.green : tint(IOS.green, 0.08) } }}
    >
      {busy ? <CircularProgress size={14} /> : done ? <FiCheck size={15} /> : null}
    </ButtonBase>
  );
}

/** One to-do: tick, what it is, how to reach them, take it off the list. */
// Where each row on the calls list is: the front desk, a department head, or the executive director.
const STAGE = {
  front_desk: { label: "Step 1: front desk", color: IOS.secondary },
  department_head: { label: "Step 2: department head", color: "#34C759" },
  executive: { label: "Step 3: executive director", color: "#AF52DE" },
  group: { label: "Grow: talk to the group", color: "#FF2D55" },
  next: { label: "Grow: the next facility", color: "#FF9500" },
};

/**
 * A building on the call list with no number yet: look it up (their
 * website, Google), save it here, then call. Saving puts it on the facility.
 */
function NeedsPhone({ t, onSaved, onOpenFacility }) {
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const search = `https://www.google.com/search?q=${encodeURIComponent(t.placeholder ? `${t.group} locations` : [t.title, t.place, "phone"].filter(Boolean).join(" "))}`;
  const site = t.website ? (/^https?:\/\//i.test(t.website) ? t.website : `https://${t.website}`) : "";
  const save = async () => {
    if (!phone.trim()) return;
    setSaving(true);
    try {
      await api.patch(`/hq/facilities/${t.facilityId || t.refId}`, { frontDeskPhone: phone.trim() });
      toast.success("Number saved. Call away.");
      onSaved?.();
    } catch (err) {
      toast.error(errorText(err, "Couldn't save the number"));
    } finally {
      setSaving(false);
    }
  };
  return (
    <Box sx={{ mt: 0.5, display: "flex", gap: 1, alignItems: "center", flexWrap: "wrap" }}>
      <Typography component="span" sx={{ fontSize: 12.5, color: IOS.orangeText, fontWeight: 600 }}>{t.placeholder ? "Find this building first:" : "No number yet:"}</Typography>
      {t.placeholder && onOpenFacility && (
        <ButtonBase onClick={() => onOpenFacility(t.facilityId || t.refId)} sx={{ fontSize: 12.5, color: IOS.blue, fontWeight: 600 }}>
          rename it
        </ButtonBase>
      )}
      {site && (
        <ButtonBase component="a" href={site} target="_blank" rel="noreferrer" sx={{ fontSize: 12.5, color: IOS.blue }}>
          their website
        </ButtonBase>
      )}
      <ButtonBase component="a" href={search} target="_blank" rel="noreferrer" sx={{ fontSize: 12.5, color: IOS.blue }}>
        {t.placeholder ? `look up ${t.group}'s locations` : "look it up on Google"}
      </ButtonBase>
      {open ? (
        <Box component="span" sx={{ display: "inline-flex", gap: 0.75, alignItems: "center" }}>
          <TextField size="small" autoFocus placeholder="Front desk number" value={phone} onChange={(e) => setPhone(e.target.value)} onKeyDown={(e) => e.key === "Enter" && save()} sx={{ width: 170, "& input": { py: 0.6, fontSize: 13.5 } }} />
          <Button size="small" variant="contained" disableElevation disabled={saving || !phone.trim()} onClick={save} sx={{ textTransform: "none", borderRadius: IOS.radius.round, minWidth: 0 }}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </Box>
      ) : (
        <ButtonBase onClick={() => setOpen(true)} sx={{ fontSize: 12.5, color: IOS.blue, fontWeight: 600 }}>
          add the number
        </ButtonBase>
      )}
    </Box>
  );
}

/** On the right of a call with no number yet: "No number", which opens how to find it and where to save it. */
function FindNumber({ t, onSaved, onOpenFacility }) {
  const [at, setAt] = useState(null);
  return (
    <>
      <Button size="small" startIcon={<FiPhone size={13} />} onClick={(e) => setAt(e.currentTarget)} sx={{ borderRadius: IOS.radius.round, whiteSpace: "nowrap", flexShrink: 0, color: IOS.orangeText, textTransform: "none" }}>
        {t.placeholder ? "Find this facility" : "No number: find it"}
      </Button>
      <Popover open={Boolean(at)} anchorEl={at} onClose={() => setAt(null)} anchorOrigin={{ vertical: "bottom", horizontal: "right" }} transformOrigin={{ vertical: "top", horizontal: "right" }}>
        <Box sx={{ p: 1.5, maxWidth: 420 }}>
          <NeedsPhone
            t={t}
            onSaved={() => {
              setAt(null);
              onSaved?.();
            }}
            onOpenFacility={onOpenFacility}
          />
        </Box>
      </Popover>
    </>
  );
}

function TodoRow({ t, channel, busy, onTick, onRemove, onOpenFacility, onOpenItem, onOutcome, onReload, script, scripts = [], sender = "", more = false }) {
  // The email that fits this person (their step, their building's type), else the campaign's first.
  const withSubject = scripts.filter((x) => x.body && x.subject);
  const rowScript = t.email && withSubject.length ? withSubject[Math.max(0, pickVersion(withSubject, t))] : script;
  const verb = VERB[channel];
  const [preview, setPreview] = useState(false);
  const [menuAt, setMenuAt] = useState(null);
  const [callback, setCallback] = useState(false);
  const [left, setLeft] = useState(false);
  const isCall = channel === "calls" && (t.kind === "facility" || t.kind === "contact");
  // A call asks what happened; everything else ticks straight away.
  const clickTick = (e) => (isCall && !t.done && !more ? setMenuAt(e.currentTarget) : onTick(t, !t.done));
  const doneText = t.kind === "content" ? "Published" : channel === "email" ? "Sent" : t.outcome === "callback" && t.nextDate ? `Call back ${shortDay(t.nextDate)}` : t.outcomeLabel || "Done";
  return (
    <Box sx={{ display: "flex", alignItems: "center", columnGap: 1.25, rowGap: 0.75, flexWrap: { xs: "wrap", sm: "nowrap" }, py: 0.9, px: 1, minWidth: 0, borderRadius: "10px", "&:hover": { bgcolor: IOS.canvas }, "&:hover .rm": { opacity: 1 } }}>
      <Tick done={t.done} busy={busy} onClick={clickTick} label={t.done ? "Untick" : isCall ? "What happened?" : "Tick"} />
      {menuAt && (
        <Menu anchorEl={menuAt} open onClose={() => setMenuAt(null)}>
          <MenuItem disabled sx={{ fontSize: 12, opacity: "1 !important", color: IOS.secondary }}>What happened?</MenuItem>
          {CALL_OUTCOMES.map(([k, label, hint]) => (
            <MenuItem
              key={k}
              onClick={() => {
                setMenuAt(null);
                if (k === "callback") setCallback(true);
                else if (k === "left") setLeft(true);
                else onTick(t, true, { outcome: k });
              }}
              sx={{ display: "block", py: 0.75 }}
            >
              <Typography sx={{ fontSize: 14.5, fontWeight: 600 }}>{label}</Typography>
              {hint && <Typography sx={{ fontSize: 12, color: IOS.secondary }}>{hint}</Typography>}
            </MenuItem>
          ))}
        </Menu>
      )}
      {left && (
        <LeftDialog
          t={t}
          onClose={() => setLeft(false)}
          onSave={(extra) => {
            setLeft(false);
            // A call logs it with the tick; after an email, it's the email's outcome.
            if (channel === "email") onOutcome(t, "left", extra);
            else onTick(t, true, extra);
          }}
        />
      )}
      {callback && (
        <CallbackDialog
          t={t}
          onClose={() => setCallback(false)}
          onSave={(extra) => {
            setCallback(false);
            onTick(t, true, extra);
          }}
        />
      )}
      <Box sx={{ flex: "1 1 0", minWidth: 0 }}>
        <Box sx={{ display: "flex", alignItems: "baseline", gap: 0.75, flexWrap: "wrap" }}>
          {t.facilityId ? (
            <ButtonBase onClick={() => onOpenFacility(t.facilityId)} sx={{ fontSize: 14.5, fontWeight: 600, textAlign: "left", color: t.done ? IOS.secondary : IOS.ink, textDecoration: t.done ? "line-through" : "none", "&:hover": { color: IOS.blue } }}>
              {verb && !t.done && t.kind !== "check" ? `${verb} ` : ""}
              {t.title}
            </ButtonBase>
          ) : t.kind === "content" && onOpenItem ? (
            <ButtonBase onClick={() => onOpenItem(t)} sx={{ fontSize: 14.5, fontWeight: 600, textAlign: "left", color: t.done ? IOS.secondary : IOS.ink, textDecoration: t.done ? "line-through" : "none", "&:hover": { color: IOS.blue } }}>
              {t.title}
            </ButtonBase>
          ) : (
            <Typography sx={{ fontSize: 14.5, fontWeight: 600, color: t.done ? IOS.secondary : IOS.ink, textDecoration: t.done ? "line-through" : "none" }}>
              {verb && !t.done && t.kind !== "content" && t.kind !== "check" ? `${verb} ` : ""}
              {t.title}
            </Typography>
          )}
          {t.kind === "content" && <Tag color={IOS.blue}>{KIND(t)}</Tag>}
          {t.kind === "content" && !t.done && t.status && <Tag color={t.status === "ready" || t.status === "scheduled" ? IOS.green : IOS.secondary}>{cap(t.status)}</Tag>}
          {t.reason && !t.done && <Tag color={REASON_COLOR(t.reason)}>{t.reason.split(":")[0]}</Tag>}
          {t.done && t.doneAt && (
            <Typography sx={{ fontSize: 12.5, color: ["not_interested", "wrong_number", "left"].includes(t.outcome) ? IOS.secondary : IOS.greenText, fontWeight: 600 }}>
              {doneText}
              {t.outcome === "callback" ? "" : ` ${when(t.doneAt)}`}
            </Typography>
          )}
          {channel === "email" && t.done && t.canUndo && onOutcome && (
            t.outcome ? (
              <Typography component="span" sx={{ fontSize: 12.5, color: IOS.secondary }}>
                · {t.outcomeLabel}{" "}
                <ButtonBase onClick={() => onOutcome(t, "")} sx={{ fontSize: 12.5, color: IOS.blue, verticalAlign: "baseline" }}>
                  undo
                </ButtonBase>
              </Typography>
            ) : (
              <Box component="span" sx={{ display: "inline-flex", gap: 1 }}>
                <ButtonBase onClick={() => onOutcome(t, "replied")} sx={{ fontSize: 12.5, color: IOS.blue, fontWeight: 600 }}>
                  They replied
                </ButtonBase>
                <ButtonBase onClick={() => onOutcome(t, "not_interested")} sx={{ fontSize: 12.5, color: IOS.secondary }}>
                  Not interested
                </ButtonBase>
                <ButtonBase onClick={() => setLeft(true)} sx={{ fontSize: 12.5, color: IOS.secondary }}>
                  No longer there
                </ButtonBase>
              </Box>
            )
          )}
        </Box>
        {t.kind === "content" && !t.done && (
          <Typography sx={{ fontSize: 12.5, color: IOS.secondary }}>
            {contentStep(t)}
            {t.owner ? ` · ${t.owner}` : ""}
          </Typography>
        )}
        {t.detail && (
          <Typography sx={{ fontSize: 12.5, color: IOS.secondary, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: { xs: "normal", sm: "nowrap" } }}>
            {STAGE[t.stage] && <Box component="span" sx={{ color: STAGE[t.stage].color, fontWeight: 700 }}>{STAGE[t.stage].label} · </Box>}
            {t.known?.status && !t.done && <Box component="span" sx={{ color: t.known.firstContact ? IOS.secondary : IOS.ink, fontWeight: 600 }}>{t.known.status} · </Box>}
            {t.detail}
          </Typography>
        )}
        {t.reason && t.reason.includes(":") && !t.done && <Typography sx={{ fontSize: 12.5, color: IOS.blue }}>They said: {t.reason.split(": ").slice(1).join(": ")}</Typography>}
        {channel === "email" && t.outcome === "replied" && <Typography sx={{ fontSize: 12.5, color: IOS.greenText }}>Answer from your inbox today. Their follow-ups are stopped.</Typography>}
      </Box>
      {/* Phones: the buttons go on their own line under the name. */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, flexWrap: "nowrap", flexShrink: 0, width: { xs: "100%", sm: "auto" }, pl: { xs: "38px", sm: 0 }, "&:empty": { display: "none" }, "& .rm": { ml: { xs: "auto", sm: 0 } } }}>
        {t.needsPhone && !t.phone && !t.done && <FindNumber t={t} onSaved={onReload} onOpenFacility={onOpenFacility} />}
        {t.phone && !t.done && (
          <Button
            size="small"
            href={`tel:${t.phone}`}
            variant={isCall ? "contained" : "text"}
            disableElevation
            startIcon={<FiPhone size={13} />}
            aria-label={`Call ${t.phone}`}
            sx={{ borderRadius: IOS.radius.round, whiteSpace: "nowrap", flexShrink: 0, ...(isCall ? { "@media (min-width:600px)": { bgcolor: "transparent", color: IOS.blue, boxShadow: "none", "&:hover": { bgcolor: IOS.fill } } } : {}) }}
          >
            {t.phone}
          </Button>
        )}
        {t.url && (
          <IconButton size="small" href={/^https?:\/\//i.test(t.url) ? t.url : `https://${t.url}`} target="_blank" rel="noreferrer" aria-label={t.kind === "content" ? "Open it" : "Open on Facebook"} title={t.kind === "content" ? "Open it" : "Open on Facebook"} sx={{ color: IOS.blue }}>
            <FiExternalLink size={15} />
          </IconButton>
        )}
        {(t.email || isCall) && !t.done && scripts.some((x) => x.body) && (
          <Button size="small" startIcon={t.email ? <FiEye size={13} /> : <FiFileText size={13} />} onClick={() => setPreview(true)} sx={{ borderRadius: IOS.radius.round, whiteSpace: "nowrap", flexShrink: 0 }}>
            {t.email ? "See the email" : "See the script"}
          </Button>
        )}
        {preview && <EmailPreview t={t} scripts={scripts} sender={sender} onClose={() => setPreview(false)} />}
        {t.email && !t.done && (
          <Button size="small" href={mailto(t, rowScript, sender)} startIcon={<FiMail size={13} />} title={rowScript ? `Opens your email with "${rowScript.label}" filled in` : t.email} sx={{ borderRadius: IOS.radius.round, whiteSpace: "nowrap", flexShrink: 0 }}>
            {rowScript ? "Open in email" : "Email"}
          </Button>
        )}
        {!more && onRemove && (
          <Tooltip title="Take it off this week's list">
            <IconButton className="rm" size="small" onClick={() => onRemove(t)} sx={{ opacity: { xs: 1, md: 0 }, color: IOS.tertiary }}>
              <FiX size={15} />
            </IconButton>
          </Tooltip>
        )}
      </Box>
    </Box>
  );
}

function DayHead({ label, done, total, open, onClick, today }) {
  return (
    <ButtonBase onClick={onClick} sx={{ width: "100%", justifyContent: "flex-start", gap: 0.75, py: 0.6, px: 0.5, mt: 0.5 }}>
      {open ? <FiChevronDown size={15} /> : <FiChevronRight size={15} />}
      <Typography sx={{ fontSize: 13, fontWeight: 700, color: today ? IOS.blue : IOS.ink }}>{label}</Typography>
      <Typography sx={{ fontSize: 12.5, color: done === total ? IOS.greenText : IOS.secondary, ...num }}>
        {done} of {total}
      </Typography>
    </ButtonBase>
  );
}

/** One play's week: progress, the list (by day for calls and emails), scripts, and more you can tick. */
function PlayWeek({ p, data, view, busyId, onTick, onRemove, onOpenFacility, onOutcome, onReload, sender }) {
  const target = goal(p);
  const ticked = p.todos.filter((t) => t.done).length;
  const count = doneOf(p);
  const byDay = p.list === "people" || p.list === "content";
  // The email script with a subject line: "Write it" opens your email with it filled in.
  const script = p.channel === "email" ? p.scripts.find((s) => s.subject) || null : null;
  const [openDays, setOpenDays] = useState(() => new Set([data.today]));
  const [showMore, setShowMore] = useState(false);
  const [showScripts, setShowScripts] = useState(false);
  const navigate = useNavigate();
  const toggleDay = (d) =>
    setOpenDays((s) => {
      const n = new Set(s);
      if (n.has(d)) n.delete(d);
      else n.add(d);
      return n;
    });
  const unit = p.weeklyTarget < 1 ? (p.targetUnit || "").replace(/s$/, "") : p.targetUnit;
  const rows = (list) => list.map((t) => <TodoRow key={t._id} t={t} channel={p.channel} busy={busyId === t._id} onTick={onTick} onRemove={onRemove} onOpenFacility={onOpenFacility} script={script} scripts={p.channel === "email" || p.channel === "calls" ? (p.scripts || []).filter((x) => !/^(Group|Next facility) ·/.test(x.label || "")) : []} sender={sender} onOutcome={onOutcome} onReload={onReload} />);

  // Today view: today's, plus anything left from earlier days; whole week: every day.
  const days = byDay ? [0, 1, 2, 3, 4, 5, 6].map((d) => [d, p.todos.filter((t) => (t.day ?? data.today) === d)]).filter(([, l]) => l.length) : [];
  const earlier = byDay ? p.todos.filter((t) => (t.day ?? data.today) < data.today && !t.done) : [];
  const todayList = byDay ? p.todos.filter((t) => (t.day ?? data.today) === data.today) : [];
  const allDone = count >= target;
  const nextUp = byDay ? p.todos.filter((t) => !t.done && (t.day ?? 0) > data.today).sort((a, b) => a.day - b.day)[0] : null;

  return (
    <Box sx={{ bgcolor: IOS.surface, border: `1px solid ${IOS.hairline}`, borderRadius: IOS.radius.cell, p: { xs: 1.5, md: 2 } }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
        <Typography sx={{ fontWeight: 700, fontSize: 16, flex: "1 1 auto" }}>{p.title}</Typography>
        {p.list !== "check" && (p.audience || []).map((a) => (AUDIENCES[a] ? <Tag key={a} color={AUDIENCES[a].color}>{AUDIENCES[a].short}</Tag> : null))}
      </Box>
      {p.weeklyTarget > 0 && <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, mt: 1, maxWidth: 520 }}>
        <Bar done={count} target={target} />
        <Typography sx={{ fontSize: 13, fontWeight: 700, whiteSpace: "nowrap", color: allDone ? IOS.greenText : IOS.ink, ...num }}>
          {allDone && <FiCheck size={13} style={{ marginRight: 4, verticalAlign: -1 }} />}
          {count} of {target} {unit}
          {p.span > 1 ? ` every ${p.span} weeks` : ""}
        </Typography>
      </Box>}
      {p.span > 1 && <Typography sx={{ fontSize: 12, color: IOS.secondary, mt: 0.5 }}>Counts the last {p.span} weeks, so one done last week covers this week too.</Typography>}
      {p.list !== "check" && p.count - ticked - (p.published || []).length > 0 && <Typography sx={{ fontSize: 12, color: IOS.secondary, mt: 0.5 }}>{p.count - ticked - (p.published || []).length} logged another way (a batch or the history) count too.</Typography>}

      <Box sx={{ mt: 1 }}>
        {p.short && (
          <Box sx={{ bgcolor: tint(IOS.orange, 0.08), border: `1px solid ${tint(IOS.orange, 0.25)}`, borderRadius: "10px", p: 1.25, my: 0.5 }}>
            <Typography sx={{ fontSize: 13.5, fontWeight: 700, color: IOS.orangeText }}>
              {p.short.onList ? `Only ${p.short.onList} of ${p.short.target} on this week's list.` : `Nobody to ${(VERB[p.channel] || "reach").toLowerCase()} this week (target ${p.short.target}).`}
            </Typography>
            <Typography sx={{ fontSize: 13, mt: 0.25 }}>
              {n(p.short.total)} {p.short.of} on file
              {p.short.reasons.length ? `: ${p.short.reasons.map(([k, why]) => `${n(k)} ${why}`).join(", ")}.` : "."} {p.short.fix}
            </Typography>
            <Button size="small" onClick={() => navigate(`/hq/${p.short.page}`)} sx={{ mt: 0.5, px: 0, minWidth: 0 }}>
              {p.short.page === "facilities" ? "Go to Facilities" : "Go to Leaders & contacts"}
            </Button>
          </Box>
        )}
        {(p.published || []).map((x) => (
          <Box key={x.url || x.title} sx={{ display: "flex", alignItems: "center", gap: 1.25, py: 0.9, px: 1 }}>
            <Box sx={{ width: 26, height: 26, borderRadius: "50%", bgcolor: IOS.green, color: "#fff", display: "grid", placeItems: "center", flexShrink: 0 }}>
              <FiCheck size={15} />
            </Box>
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography sx={{ fontSize: 14.5, fontWeight: 600, color: IOS.secondary }}>{x.title}</Typography>
              <Typography sx={{ fontSize: 12.5, color: IOS.greenText, fontWeight: 600 }}>
                {x.where || "On the blog"} {md(new Date(x.date))}
                {x.url && (
                  <Box component="a" href={x.url} target="_blank" rel="noreferrer" sx={{ ml: 1, color: IOS.blue, fontWeight: 500, textDecoration: "none" }}>
                    Open <FiExternalLink size={11} />
                  </Box>
                )}
              </Typography>
            </Box>
          </Box>
        ))}
        {!p.todos.length && !p.short && !(p.published || []).length && (
          <Typography sx={{ fontSize: 13.5, color: IOS.secondary, py: 1 }}>
            {p.list === "content" ? (p.span > 1 ? `Nothing scheduled yet, and one is due every ${p.span} weeks. Pick one below, or pause the campaign in Strategy.` : "Nothing planned for this campaign this week. Add a piece below.") : p.weeklyTarget ? "Nobody left to reach for this play. Add facilities or people, then top up the list." : "No warm emails due. They come up here after you log a real conversation on a call."}
          </Typography>
        )}
        {!byDay && rows(p.todos)}
        {byDay && view === "today" && (
          <>
            {earlier.length > 0 && (
              <>
                <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: IOS.orangeText, mt: 0.5, px: 0.5 }}>Left from earlier this week ({earlier.length})</Typography>
                {rows(earlier)}
              </>
            )}
            {todayList.length > 0 && (
              <>
                <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: IOS.blue, mt: 0.5, px: 0.5 }}>
                  {DAYS[data.today]} ({todayList.filter((t) => t.done).length} of {todayList.length})
                </Typography>
                {rows(todayList)}
              </>
            )}
            {!earlier.length && !todayList.length && p.todos.length > 0 && (
              <Typography sx={{ fontSize: 13.5, color: IOS.secondary, py: 1 }}>
                Nothing for today.
                {nextUp ? ` Next up ${DAYS[nextUp.day]}: ${p.list === "content" ? `${nextUp.title} (${KIND(nextUp)})` : nextUp.title}.` : " All done for the week."}
              </Typography>
            )}
          </>
        )}
        {byDay &&
          view === "week" &&
          days.map(([d, list]) => (
            <Box key={d}>
              <DayHead label={`${DAYS[d]} ${md(dayDate(data.weekKey, d))}`} done={list.filter((t) => t.done).length} total={list.length} open={openDays.has(d)} onClick={() => toggleDay(d)} today={d === data.today} />
              {openDays.has(d) && rows(list)}
            </Box>
          ))}
      </Box>

      <Box sx={{ display: "flex", gap: 0.5, mt: 1, flexWrap: "wrap" }}>
        {p.more.length > 0 && (
          <Button size="small" startIcon={showMore ? <FiChevronDown /> : <FiChevronRight />} onClick={() => setShowMore(!showMore)} sx={{ color: IOS.secondary }}>
            {p.list === "content" ? `Coming up later (${p.more.length})` : `More to ${(VERB[p.channel] || "reach").toLowerCase()} (${p.more.length})`}
          </Button>
        )}
        {p.scripts.length > 0 && (
          <Button size="small" startIcon={showScripts ? <FiChevronDown /> : <FiChevronRight />} onClick={() => setShowScripts(!showScripts)} sx={{ color: IOS.secondary }}>
            Scripts ({p.scripts.length})
          </Button>
        )}
      </Box>
      {showMore && (
        <Box sx={{ mt: 0.5, p: 1, bgcolor: IOS.canvas, borderRadius: "10px" }}>
          <Typography sx={{ fontSize: 12.5, color: IOS.secondary, px: 1, mb: 0.5 }}>
            {p.list === "content" ? "Published one early? Tick it and it counts the day you do it." : p.list === "facebook" ? "Did something in another group? Tick it and it counts." : "Did one that isn't on the list, or getting ahead? Tick it and it joins this week."}
          </Typography>
          {p.more.map((m) => (
            <TodoRow key={`${m.refId}:${m.action || ""}`} t={{ ...m, _id: `more-${m.refId}`, done: false }} channel={p.channel} more busy={busyId === `more-${m.refId}`} onTick={() => onTick({ ...m, _id: `more-${m.refId}`, isMore: true }, true)} onOpenFacility={onOpenFacility} />
          ))}
        </Box>
      )}
      {showScripts &&
        p.scripts.map((s, i) => (
          <Box key={i} sx={{ bgcolor: IOS.canvas, borderRadius: "10px", p: 1.5, mt: 1 }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1 }}>
              <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
                {s.label}
                {s.subject && <Box component="span" sx={{ fontWeight: 400, color: IOS.secondary }}> · Subject: {s.subject}</Box>}
              </Typography>
              <IconButton size="small" aria-label="Copy" onClick={() => copyText(s.subject ? `Subject: ${s.subject}\n\n${s.body}` : s.body)}>
                <FiCopy size={14} />
              </IconButton>
            </Box>
            <Typography sx={{ fontSize: 14, whiteSpace: "pre-wrap", mt: 0.5 }}>{s.body}</Typography>
          </Box>
        ))}
    </Box>
  );
}

/** Your own to-dos for the week. */
function Tasks({ tasks, today, busyId, onTick, onRemove, onAdd }) {
  const [title, setTitle] = useState("");
  const [day, setDay] = useState("");
  const add = async () => {
    if (!title.trim()) return;
    if (await onAdd(title.trim(), day === "" ? null : Number(day))) {
      setTitle("");
      setDay("");
    }
  };
  return (
    <Section title="Your own to-dos" note="Anything else this week: a follow-up, a favor to ask, a post to fix.">
      {tasks.map((t) => (
        <TodoRow key={t._id} t={{ ...t, detail: t.day !== null && t.day !== undefined ? (t.day === today ? "Today" : DAYS[t.day]) : "" }} busy={busyId === t._id} onTick={onTick} onRemove={onRemove} onOpenFacility={() => {}} />
      ))}
      <Box component="form" onSubmit={(e) => { e.preventDefault(); add(); }} sx={{ display: "flex", gap: 1, mt: tasks.length ? 1 : 0, flexWrap: "wrap" }}>
        <TextField size="small" placeholder="Add a to-do" value={title} onChange={(e) => setTitle(e.target.value)} sx={{ flex: "1 1 260px", bgcolor: IOS.surface }} />
        <TextField size="small" select value={day} onChange={(e) => setDay(e.target.value)} sx={{ width: 150, bgcolor: IOS.surface }} SelectProps={{ displayEmpty: true }}>
          <MenuItem value="">Any day</MenuItem>
          {DAYS.map((d, i) => (
            <MenuItem key={d} value={String(i)}>{i === today ? `${d} (today)` : d}</MenuItem>
          ))}
        </TextField>
        <Button type="submit" variant="outlined" startIcon={<FiPlus />} disabled={!title.trim()} sx={{ borderRadius: IOS.radius.round }}>Add</Button>
      </Box>
    </Section>
  );
}

/**
 * This week: every running play's weekly target as a specific checklist
 * (the facilities to call, the people to email, the pieces to publish).
 * Ticking logs it or marks it published; the bars only move forward as you
 * go. `audiences` limits it to one buyer's plays.
 */
/** A big divider on This week: the first facility, then growing inside a group. */
function PartHead({ n, title, note }) {
  return (
    <Box sx={{ mt: n === 1 ? 0 : 2 }}>
      <Box sx={{ display: "flex", alignItems: "baseline", gap: 1 }}>
        {n ? <Typography sx={{ fontSize: 13, fontWeight: 800, color: IOS.blue, ...num }}>{n}</Typography> : null}
        <Typography sx={{ fontSize: 21, fontWeight: 800, letterSpacing: "-0.01em" }}>{title}</Typography>
      </Box>
      {note && <Typography sx={{ fontSize: 13.5, color: IOS.secondary, mt: 0.25, maxWidth: 760 }}>{note}</Typography>}
    </Box>
  );
}

const day = (d) => new Date(d).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
const STEP_COLOR = { called: IOS.blue, department_head: IOS.greenText, trial: IOS.greenText, new: IOS.secondary };

/** One of a group's plays: a number, a name, a line on what to do, then the work. */
function GrowPlay({ n, title, note, done, children }) {
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "26px minmax(0, 1fr)", gap: 1, py: 1.25, borderTop: `1px solid ${IOS.hairline}` }}>
      <Box sx={{ width: 22, height: 22, borderRadius: "50%", display: "grid", placeItems: "center", fontSize: 12, fontWeight: 800, bgcolor: done ? "rgba(52,199,89,0.15)" : IOS.fill, color: done ? IOS.greenText : IOS.ink }}>{done ? <FiCheck size={12} /> : n}</Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontSize: 14.5, fontWeight: 700 }}>{title}</Typography>
        {note && <Typography sx={{ fontSize: 13, color: IOS.secondary, mb: 0.75 }}>{note}</Typography>}
        {children}
      </Box>
    </Box>
  );
}

/**
 * A group we're already in (a facility pays, or department heads are in at
 * two): find its other facilities, call each one leading with the one
 * that's in, and talk to the group about the rest.
 */
function GrowGroup({ g, onOpenFacility, onScript }) {
  const [report, setReport] = useState(false);
  const lead = g.proofNames?.[0] || "the facility that's in";
  const talkDue = g.kind === "plan" ? null : `${g.kind === "late" ? "Overdue" : g.kind === "due" ? "Due" : "Next"} ${day(g.at)}`;
  const findNote = g.find?.countUnknown
    ? `We don't know how many facilities ${g.name} has. Look it up (their website, Google, the state's licensing list), then add each one on the group with its front-desk number.`
    : g.find?.placeholders?.length
      ? `${g.find.placeholders.length} of their ${g.total} facilities ${g.find.placeholders.length === 1 ? "has" : "have"} no name yet. Look them up and rename each, with its front-desk number.`
      : null;
  return (
    <Box sx={{ bgcolor: IOS.surface, border: `1px solid ${IOS.hairline}`, borderRadius: IOS.radius.card, p: { xs: 2, md: 2.5 } }}>
      <Box sx={{ display: "flex", alignItems: "baseline", gap: 1, flexWrap: "wrap", mb: 0.5 }}>
        <ButtonBase onClick={() => onOpenFacility(g.refId)} sx={{ fontSize: 17, fontWeight: 800, textAlign: "left" }}>
          {g.name}
        </ButtonBase>
        <Typography sx={{ fontSize: 13, color: IOS.secondary, ...num }}>
          {g.find?.countUnknown ? `${g.inFacilities.length} in · how many in all?` : `${g.inFacilities.length} of ${g.total} facilities in`}
        </Typography>
        <Box sx={{ flex: 1 }} />
        <Button size="small" variant="contained" disableElevation startIcon={<FiBarChart2 size={14} />} onClick={() => setReport(true)} sx={{ borderRadius: IOS.radius.round, textTransform: "none", fontWeight: 700 }}>
          Growth report: their numbers
        </Button>
      </Box>
      {report && <HqGrowthReport groupId={g.refId} name={g.name} onClose={() => setReport(false)} onOpenFacility={onOpenFacility} />}
      <Box sx={{ display: "flex", gap: 0.75, flexWrap: "wrap", mb: 1 }}>
        {(g.inFacilities || []).map((f) => (
          <ButtonBase key={f.id} onClick={() => onOpenFacility(f.id)} sx={{ fontSize: 12.5, px: 1, py: 0.25, borderRadius: IOS.radius.round, bgcolor: f.how === "Paying" ? "rgba(52,199,89,0.14)" : IOS.fill }}>
            {f.name} · {f.how}
          </ButtonBase>
        ))}
      </Box>

      <GrowPlay n={1} title="Find their other facilities" note={findNote || `All ${g.total} are in HQ.`} done={!findNote}>
        {findNote && (
          <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", alignItems: "center" }}>
            {(g.find?.placeholders || []).map((f) => (
              <ButtonBase key={f.id} onClick={() => onOpenFacility(f.id)} sx={{ fontSize: 12.5, px: 1, py: 0.25, borderRadius: IOS.radius.round, border: `1px dashed ${IOS.tertiary}`, color: IOS.secondary }}>
                {f.name.replace(/^.* · /, "")}: rename
              </ButtonBase>
            ))}
            {g.website && (
              <Button size="small" href={/^https?:/i.test(g.website) ? g.website : `https://${g.website}`} target="_blank" rel="noreferrer" startIcon={<FiExternalLink size={13} />} sx={{ textTransform: "none" }}>
                Their website
              </Button>
            )}
            <Button size="small" startIcon={<FiPlus size={13} />} onClick={() => onOpenFacility(g.refId)} sx={{ textTransform: "none" }}>
              Add a facility to {g.name}
            </Button>
          </Box>
        )}
      </GrowPlay>

      <GrowPlay
        n={2}
        title="Call each facility, leading with the one that's in"
        note={g.reach?.length ? `Ask for the department head who builds the schedule, and mention ${lead}. Log each call on the facility.` : "Once their facilities are in HQ, each one shows up here to call."}
      >
        <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 0.5 }}>
          {(g.reach || []).map((r) => {
            const who = r.contact ? [r.contact.name, r.contact.title].filter(Boolean).join(", ") : "Front desk: ask for the DON or whoever builds the schedule";
            const t = { stage: "next", kind: "contact", title: r.contact?.name || `the front desk at ${r.name}`, detail: `${r.name} · ${g.name}`, phone: r.phone, firstName: r.contact?.firstName || "", email: "" };
            return (
              <Box key={r.id} sx={{ display: "flex", gap: 1, alignItems: "center", flexWrap: "wrap", py: 0.5 }}>
                <Box sx={{ flex: "1 1 260px", minWidth: 0 }}>
                  <ButtonBase onClick={() => onOpenFacility(r.id)} sx={{ fontSize: 14, fontWeight: 650, textAlign: "left" }}>
                    {r.name}
                  </ButtonBase>
                  <Box component="span" sx={{ fontSize: 12.5, fontWeight: 600, color: STEP_COLOR[r.step?.key] || IOS.secondary, ml: 1 }}>{r.step?.label}</Box>
                  <Typography sx={{ fontSize: 12.5, color: IOS.secondary }}>{who}</Typography>
                </Box>
                {r.phone ? (
                  <Button size="small" variant="outlined" href={`tel:${r.phone}`} startIcon={<FiPhone size={13} />} sx={{ textTransform: "none", borderRadius: IOS.radius.round }}>
                    {r.phone}
                  </Button>
                ) : (
                  <Button size="small" onClick={() => onOpenFacility(r.id)} sx={{ textTransform: "none", color: IOS.orangeText }}>
                    No number: find it
                  </Button>
                )}
                <Button size="small" startIcon={<FiFileText size={13} />} onClick={() => onScript({ t, match: /^Next facility ·/, proofNames: g.proofNames })} sx={{ textTransform: "none" }}>
                  Script
                </Button>
                <Button size="small" onClick={() => onOpenFacility(r.id)} sx={{ textTransform: "none" }}>
                  Log it
                </Button>
              </Box>
            );
          })}
        </Box>
      </GrowPlay>

      <GrowPlay n={3} title={g.person ? `Talk to the group: ${g.person}` : "Talk to the group"} note={g.person ? `About the rest of ${g.name}'s facilities, with ${lead} as the proof. Log it on the group with a next step.` : `No one at the group level yet: find who runs operations (a regional or operations manager) and add them on the group.`}>
        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", alignItems: "center" }}>
          {talkDue && <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: g.kind === "late" ? IOS.redText : g.kind === "due" ? IOS.orangeText : IOS.secondary }}>{talkDue}{g.nextStep ? `: ${g.nextStep}` : ""}</Typography>}
          {g.phone && (
            <Button size="small" variant="outlined" href={`tel:${g.phone}`} startIcon={<FiPhone size={13} />} sx={{ textTransform: "none", borderRadius: IOS.radius.round }}>
              {g.phone}
            </Button>
          )}
          {g.email && (
            <Button size="small" href={`mailto:${g.email}`} startIcon={<FiMail size={13} />} sx={{ textTransform: "none" }}>
              Email
            </Button>
          )}
          {g.person && (
            <Button
              size="small"
              startIcon={<FiFileText size={13} />}
              onClick={() => onScript({ t: { ...g, stage: "group", kind: "contact", title: g.person, detail: `${g.name} · ${g.proof}`, email: "" }, match: /^Group ·/, proofNames: g.proofNames })}
              sx={{ textTransform: "none" }}
            >
              Script
            </Button>
          )}
          <Button size="small" onClick={() => onOpenFacility(g.refId)} sx={{ textTransform: "none" }}>
            {g.person ? "Log it" : "Open the group"}
          </Button>
        </Box>
      </GrowPlay>
    </Box>
  );
}

/**
 * Department heads at buildings using WiserShifts who are due a referral
 * ask (every 30 days). "Asked" logs it on the referral play, which takes
 * them off for a month; the script is the play's own.
 */
/** Savings snapshots someone opened: the warmest leads. Call within a day. */
function SnapshotsOpened({ list, onOpenFacility }) {
  const when = (d) => (d ? new Date(d).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "");
  return (
    <Box sx={{ bgcolor: IOS.surface, border: `1px solid ${tint(IOS.green, 0.35)}`, borderRadius: IOS.radius.card, p: { xs: 2, md: 2.5 } }}>
      <Typography sx={{ fontWeight: 700, fontSize: 15.5 }}>Hot right now: call within a day</Typography>
      <Typography sx={{ fontSize: 13, color: IOS.secondary, mb: 0.75 }}>New calculator leads and savings snapshots opened in the last two weeks. Opening your own link counts too, so check the time.</Typography>
      {list.map((s) => (
        <Box key={s.code} sx={{ display: "flex", gap: 1, alignItems: "baseline", flexWrap: "wrap", py: 0.6, borderTop: `1px solid ${IOS.hairline}` }}>
          <Box component="span" sx={{ fontSize: 12.5, fontWeight: 700, color: IOS.greenText, whiteSpace: "nowrap" }}>
            {s.kind === "lead" ? `New calculator lead · ${when(s.createdAt)}` : `Opened ${s.opens}× · last ${when(s.lastOpenedAt)}`}
          </Box>
          {s.facilityId ? (
            <ButtonBase onClick={() => onOpenFacility(s.facilityId)} sx={{ fontSize: 14, fontWeight: 650, color: IOS.blue }}>
              {s.facilityName}
            </ButtonBase>
          ) : (
            <Box component="span" sx={{ fontSize: 14, fontWeight: 650 }}>{s.company || s.email || "No name on it"}</Box>
          )}
          <Box component="span" sx={{ fontSize: 13, color: IOS.secondary }}>
            {[s.contactName, s.company && s.facilityName && s.company !== s.facilityName ? s.company : "", s.people ? `${s.people} people` : ""].filter(Boolean).join(" · ")}
          </Box>
          {s.phone && (
            <Box component="a" href={`tel:${s.phone}`} sx={{ fontSize: 13, fontWeight: 650, color: IOS.blue, textDecoration: "none" }}>
              {s.phone}
            </Box>
          )}
          <Box component="a" href={`${s.link}`} target="_blank" rel="noreferrer" sx={{ fontSize: 13, color: IOS.secondary, ml: "auto" }}>
            Their snapshot <FiExternalLink size={11} />
          </Box>
        </Box>
      ))}
    </Box>
  );
}

function ReferralAsks({ r, sender, onOpenFacility, onLogged }) {
  const [busy, setBusy] = useState(null);
  const [script, setScript] = useState(null);
  const asked = async (t) => {
    if (!r.playId) return;
    setBusy(t.refId);
    try {
      await api.post("/hq/activities", { contactId: t.refId, facilityId: t.facilityId, kind: "call", outcome: "reached", playId: r.playId, notes: "Asked for referrals" });
      toast.success("Logged. Add any names they gave you as contacts, with \"Referred by\" in the notes.");
      onLogged?.();
    } catch (err) {
      toast.error(errorText(err, "Couldn't log it"));
    } finally {
      setBusy(null);
    }
  };
  return (
    <Box sx={{ bgcolor: IOS.surface, border: `1px solid ${IOS.hairline}`, borderRadius: IOS.radius.card, p: { xs: 2, md: 2.5 } }}>
      <Typography sx={{ fontWeight: 700, fontSize: 15.5 }}>Ask for referrals</Typography>
      <Typography sx={{ fontSize: 13, color: IOS.secondary, mb: 0.75 }}>
        Department heads at buildings using WiserShifts, once a month. Ask who builds schedules at other buildings, and if you can say they sent you.
      </Typography>
      {r.list.map((t) => (
        <Box key={`${t.kind}:${t.refId}`} sx={{ display: "flex", gap: 1, alignItems: "center", flexWrap: "wrap", py: 0.5 }}>
          <ButtonBase onClick={() => onOpenFacility(t.facilityId)} sx={{ display: "flex", gap: 1, alignItems: "baseline", flexWrap: "wrap", justifyContent: "flex-start", textAlign: "left", flex: "1 1 260px", minWidth: 0 }}>
            <Box component="span" sx={{ fontSize: 14, fontWeight: 650, color: t.kind === "add" ? IOS.orangeText : IOS.ink }}>{t.title}</Box>
            <Box component="span" sx={{ fontSize: 13, color: IOS.secondary }}>{t.detail}</Box>
          </ButtonBase>
          {t.kind === "ask" && (
            <Box sx={{ display: "flex", gap: 0.5, flexWrap: "wrap" }}>
              {t.phone && (
                <Button size="small" component="a" href={`tel:${t.phone}`} startIcon={<FiPhone size={13} />} sx={{ borderRadius: IOS.radius.round }}>
                  {t.phone}
                </Button>
              )}
              {r.scripts?.length > 0 && (
                <Button size="small" startIcon={<FiFileText size={13} />} onClick={() => setScript(t)} sx={{ borderRadius: IOS.radius.round }}>
                  Script
                </Button>
              )}
              <Button size="small" variant="outlined" disabled={busy === t.refId || !r.playId} startIcon={busy === t.refId ? <CircularProgress size={12} /> : <FiCheck size={13} />} onClick={() => asked(t)} sx={{ borderRadius: IOS.radius.round }}>
                Asked
              </Button>
            </Box>
          )}
        </Box>
      ))}
      {script && (
        <EmailPreview
          t={{ title: script.title.replace(/^Ask /, "").replace(/ for a referral$/, ""), detail: script.detail, firstName: script.title.replace(/^Ask /, "").replace(/ for a referral$/, ""), phone: script.phone }}
          scripts={r.scripts}
          sender={sender}
          onClose={() => setScript(null)}
        />
      )}
    </Box>
  );
}

export default function HqWeek({ reloadKey, onChanged, audiences = null }) {
  const [data, setData] = useState(null);
  const [snapshots, setSnapshots] = useState([]); // savings snapshots opened lately (only the week load sends them)
  const [success, setSuccess] = useState([]); // customer check-ins and red customers (same)
  const [companies, setCompanies] = useState([]); // next steps with companies that serve many buildings (same)
  const [groups, setGroups] = useState([]); // groups with a paying building: talk about the rest (same)
  const [payments, setPayments] = useState([]); // failed payments and overdue invoices (same)
  const [referrals, setReferrals] = useState({ playId: null, list: [] }); // department heads due a referral ask (same)
  const [groupScript, setGroupScript] = useState(null); // a group conversation whose script is open
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [view, setView] = useState("today");
  const [busyId, setBusyId] = useState(null);
  const [openFacility, setOpenFacility] = useState(null);
  const [refilling, setRefilling] = useState(false);
  const [key, setKey] = useState(0);
  const [sender, setSender] = useState("");
  // Your name, to sign the cold emails.
  useEffect(() => {
    api
      .get("/hq/auth/me")
      .then((res) => setSender(res.data?.user?.name || ""))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let off = false;
    api
      .get("/hq/week")
      .then((res) => {
        if (off) return;
        setData(res.data);
        setSnapshots(res.data.snapshots || []);
        setSuccess(res.data.success || []);
        setCompanies(res.data.companies || []);
        setGroups(res.data.groups || []);
        setPayments(res.data.payments || []);
        setReferrals(res.data.referrals || { playId: null, list: [] });
      })
      .catch((err) => !off && setError(errorText(err, "Couldn't load this week")));
    return () => {
      off = true;
    };
  }, [reloadKey, key]);

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!data) return <CircularProgress size={22} />;

  const plays = audiences ? data.plays.filter((p) => (p.audience || []).some((a) => audiences.includes(a))) : data.plays;
  // Today: what's due today plus anything left from earlier; the week: everything on the list.
  const all = [...plays.flatMap((p) => p.todos), ...(audiences ? [] : data.tasks)];
  const dated = all.filter((t) => t.day !== null && t.day !== undefined);
  const todayDue = dated.filter((t) => t.day === data.today || (t.day < data.today && !t.done));
  const todayDone = todayDue.filter((t) => t.done).length;
  const weekDone = all.filter((t) => t.done).length;
  const anyDay = all.filter((t) => t.day === null || t.day === undefined).filter((t) => !t.done).length;
  const shortPlays = plays.filter((p) => p.short);

  const tick = async (t, done, extra = {}) => {
    setBusyId(t._id);
    try {
      const res = t.isMore
        ? await api.post(`/hq/week/items/new/check`, { done: true, playId: t.playId, kind: t.kind, refId: t.refId, action: t.action, ...extra })
        : await api.post(`/hq/week/items/${t._id}/check`, { done, ...extra });
      setData(res.data);
      if (extra.outcome === "left") toast.success(extra.replacement && !extra.replacement.name ? `Saved. You'll call the same number for the ${extra.replacement.title || "person in that job"} next.` : extra.replacement ? `Saved. ${extra.replacement.name} is added ${t.kind === "facility" ? "as the building's scheduler" : "as a contact at the same building"}.` : "Saved. They're off your lists.");
      onChanged?.();
    } catch (err) {
      toast.error(errorText(err, "Couldn't save"));
    } finally {
      setBusyId(null);
    }
  };
  // After an email: they replied or said no (ends their follow-ups); "" undoes it.
  const outcome = async (t, value, extra = {}) => {
    setBusyId(t._id);
    try {
      const res = await api.post(`/hq/week/items/${t._id}/outcome`, { outcome: value, ...extra });
      setData(res.data);
      if (value === "replied") toast.success("Marked as replied. Their follow-ups are stopped.");
      if (value === "left") toast.success(extra.replacement && !extra.replacement.name ? `Saved. They're off your lists; whoever is the ${extra.replacement.title || "person in that job"} now is added to call.` : extra.replacement ? `Saved. ${extra.replacement.name} is added as a contact at the same building.` : "Saved. They're off your lists and their follow-ups are stopped.");
    } catch (err) {
      toast.error(errorText(err, "Couldn't save"));
    } finally {
      setBusyId(null);
    }
  };
  const remove = async (t) => {
    setBusyId(t._id);
    try {
      const res = await api.delete(`/hq/week/items/${t._id}`);
      setData(res.data);
      toast.info(t.kind === "task" ? "Removed." : "Taken off this week's list.");
    } catch (err) {
      toast.error(errorText(err, "Couldn't remove"));
    } finally {
      setBusyId(null);
    }
  };
  const addTask = async (title, day) => {
    try {
      const res = await api.post("/hq/week/tasks", { title, day });
      setData(res.data);
      return true;
    } catch (err) {
      toast.error(errorText(err, "Couldn't add"));
      return false;
    }
  };
  const refill = async () => {
    setRefilling(true);
    try {
      const res = await api.post("/hq/week/refill");
      setData(res.data);
      toast.success(res.data.added ? `Added ${res.data.added} to the list.` : "Every list is already full.");
    } catch (err) {
      toast.error(errorText(err, "Couldn't top up"));
    } finally {
      setRefilling(false);
    }
  };

  const rowProps = { sender, data, view, busyId, onTick: tick, onRemove: remove, onOpenFacility: setOpenFacility, onOutcome: outcome, onReload: () => setKey((k) => k + 1) };

  // Today, the whole week, or a look back at any period.
  const toggle = (
    <Box sx={{ display: "flex", bgcolor: IOS.fill, borderRadius: IOS.radius.round, p: 0.4 }}>
      {[
        ["today", "Today"],
        ["week", "Whole week"],
        ["history", "History"],
      ].map(([k, label]) => (
        <ButtonBase key={k} onClick={() => setView(k)} sx={{ px: 1.75, py: 0.6, borderRadius: IOS.radius.round, fontSize: 13.5, fontWeight: 600, bgcolor: view === k ? IOS.surface : "transparent", boxShadow: view === k ? IOS.shadow : "none" }}>
          {label}
        </ButtonBase>
      ))}
    </Box>
  );
  if (view === "history") {
    return (
      <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 2 }}>
        <Box sx={{ display: "flex", justifyContent: "flex-end" }}>{toggle}</Box>
        <HqHistory />
      </Box>
    );
  }

  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 2 }}>
      {/* The week at a glance */}
      <Box sx={{ bgcolor: IOS.surface, border: `1px solid ${IOS.hairline}`, borderRadius: IOS.radius.card, p: { xs: 2, md: 2.5 } }}>
        <Box sx={{ display: "flex", alignItems: "flex-start", gap: 2, flexWrap: "wrap" }}>
          <Box sx={{ flex: "1 1 280px" }}>
            <Typography sx={{ fontSize: 13, fontWeight: 700, color: IOS.secondary }}>
              Week of {md(dayDate(data.weekKey, 0))} to {md(dayDate(data.weekKey, 6))} · today is {DAYS[data.today]}
            </Typography>
            <Typography sx={{ fontSize: 26, fontWeight: 800, letterSpacing: "-0.02em", mt: 0.25, ...num }}>
              Today: {todayDone} of {todayDue.length} done
            </Typography>
            <Box sx={{ display: "flex", mt: 1, maxWidth: 520 }}>
              <Bar done={todayDone} target={todayDue.length} height={10} />
            </Box>
            <Typography sx={{ fontSize: 13, color: IOS.secondary, mt: 0.75, ...num }}>
              This week: {weekDone} of {all.length} on the list
              {anyDay ? ` · ${anyDay} for any day (your own to-dos)` : ""}
              {shortPlays.length ? ` · ${shortPlays.length} ${shortPlays.length === 1 ? "list is" : "lists are"} short of target (see why below)` : ""}
            </Typography>
          </Box>
          <Box sx={{ display: "flex", gap: 1, alignItems: "center", flexWrap: "wrap" }}>
            {toggle}
            <Tooltip title="Adds new facilities, people or content until every list reaches its target. Nothing is taken away.">
              <span>
                <Button size="small" startIcon={refilling ? <CircularProgress size={13} /> : <FiRefreshCw />} disabled={refilling} onClick={refill} sx={{ borderRadius: IOS.radius.round }}>
                  Top up the lists
                </Button>
              </span>
            </Tooltip>
          </Box>
        </Box>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: `repeat(${Math.max(1, Math.min(plays.filter((p) => p.weeklyTarget > 0).length, 6))}, minmax(0, 1fr))` }, gap: 1, mt: 2 }}>
          {plays.filter((p) => p.weeklyTarget > 0).map((p) => (
            <ButtonBase key={p._id} onClick={() => document.getElementById(`week-${p._id}`)?.scrollIntoView({ behavior: "smooth", block: "start" })} sx={{ display: "block", minWidth: 0, textAlign: "left", p: 1, borderRadius: "10px", bgcolor: IOS.canvas }}>
              <Typography sx={{ fontSize: 12, fontWeight: 600, color: IOS.secondary, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.title}</Typography>
              <Typography sx={{ fontSize: 15, fontWeight: 700, color: doneOf(p) >= goal(p) ? IOS.greenText : IOS.ink, ...num }}>
                {doneOf(p)}/{goal(p)}
              </Typography>
              <Box sx={{ display: "flex", mt: 0.5 }}>
                <Bar done={doneOf(p)} target={goal(p)} height={4} />
              </Box>
            </ButtonBase>
          ))}
        </Box>
        <Typography sx={{ fontSize: 12.5, color: IOS.secondary, mt: 1.5 }}>
          Tick a call and say what happened (call-backs and retries come back on the right day). After a real conversation, send their savings snapshot: tick the email and its follow-ups come up on day 3, 7 and 14 unless they reply. Tick a weekly check when it's done. Untick to undo. The list stays the same all week.
        </Typography>
      </Box>

      {!audiences && snapshots.length > 0 && <SnapshotsOpened list={snapshots} onOpenFacility={setOpenFacility} />}
      {!audiences && <PartHead n={1} title="We start the conversation (outbound)" note="Group leaders first, then buildings in groups. After a real conversation, their snapshot the same day; warm emails follow on day 3, 7 and 14 unless they reply." />}
      {GROUPS.filter((g) => g.motion === "outbound").map((g) => [g, plays.filter(g.test)])
        .filter(([, list]) => list.length)
        .map(([g, list]) => (
          <Box key={g.key}>
            <Typography sx={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.06em", color: IOS.secondary, textTransform: "uppercase", mb: 0.75 }}>{g.label}</Typography>
            <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 1 }}>
              {list.map((p) => (
                <Box key={p._id} id={`week-${p._id}`} sx={{ scrollMarginTop: 80 }}>
                  <PlayWeek p={p} {...rowProps} />
                </Box>
              ))}
            </Box>
          </Box>
        ))}

      {/* Companies that serve many buildings: next steps due, and the ones without one */}
      {!audiences && companies.length > 0 && (
        <Box sx={{ bgcolor: IOS.surface, border: `1px solid ${IOS.hairline}`, borderRadius: IOS.radius.card, p: { xs: 2, md: 2.5 } }}>
          <Typography sx={{ fontWeight: 700, fontSize: 15.5 }}>Companies</Typography>
          <Typography sx={{ fontSize: 13, color: IOS.secondary, mb: 0.75 }}>Contract dining and housekeeping firms and multi-building operators. Open one to log what happened and set the next step.</Typography>
          {companies.map((t) => (
            <ButtonBase
              key={`${t.refId}:${t.kind}`}
              onClick={() => setOpenFacility(t.refId)}
              sx={{ display: "flex", gap: 1, alignItems: "baseline", flexWrap: "wrap", justifyContent: "flex-start", textAlign: "left", py: 0.5, width: "100%" }}
            >
              <Box component="span" sx={{ fontSize: 12.5, fontWeight: 700, color: t.kind === "late" ? IOS.redText : t.kind === "due" ? IOS.orangeText : IOS.secondary, whiteSpace: "nowrap" }}>
                {t.kind === "plan" ? t.title : `${t.title} · ${new Date(t.at).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}`}
              </Box>
              <Box component="span" sx={{ fontSize: 14, fontWeight: 600 }}>{t.name}</Box>
              <Box component="span" sx={{ fontSize: 13, color: IOS.secondary }}>{t.detail}</Box>
            </ButtonBase>
          ))}
        </Box>
      )}
      {!audiences && <PartHead n={2} title="They raise their hand (inbound)" note="This week's LinkedIn post, the Klaviyo check (or the monthly email) and the Google Ads checks. New calculator leads show up at the top, under Hot right now." />}
      {GROUPS.filter((g) => g.motion === "inbound").map((g) => [g, plays.filter(g.test)])
        .filter(([, list]) => list.length)
        .map(([g, list]) => (
          <Box key={g.key}>
            <Typography sx={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.06em", color: IOS.secondary, textTransform: "uppercase", mb: 0.75 }}>{g.label}</Typography>
            <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 1 }}>
              {list.map((p) => (
                <Box key={p._id} id={`week-${p._id}`} sx={{ scrollMarginTop: 80 }}>
                  <PlayWeek p={p} {...rowProps} />
                </Box>
              ))}
            </Box>
          </Box>
        ))}

      {!plays.length && <Empty>No running plays with a weekly target for this buyer.</Empty>}
      {!audiences && <PartHead n={3} title="Keep and grow customers (customer success and expansion)" note="Check-ins due, anyone paying late, referral asks, and the groups where one building is in and the rest are next." />}
      {/* Customer success: money owed, red customers and check-ins due */}
      {!audiences && (success.length > 0 || payments.length > 0) && (
        <Box sx={{ bgcolor: IOS.surface, border: `1px solid ${IOS.hairline}`, borderRadius: IOS.radius.card, p: { xs: 2, md: 2.5 } }}>
          <Typography sx={{ fontWeight: 700, fontSize: 15.5, mb: 0.75 }}>Customers</Typography>
          {payments.map((t) => (
            <ButtonBase
              key={`pay:${t.refId}`}
              onClick={() => navigate("/hq/money")}
              sx={{ display: "flex", gap: 1, alignItems: "baseline", flexWrap: "wrap", justifyContent: "flex-start", textAlign: "left", py: 0.5, width: "100%" }}
            >
              <Box component="span" sx={{ fontSize: 14, fontWeight: 650, color: IOS.redText }}>{t.title}</Box>
              <Box component="span" sx={{ fontSize: 13, color: IOS.secondary }}>{t.detail} · nudge them from Profit &amp; loss</Box>
            </ButtonBase>
          ))}
          {success.map((t) => (
            <ButtonBase
              key={`${t.refId}:${t.kind}`}
              onClick={() => navigate(`/hq/success?customer=${t.refId}`)}
              sx={{ display: "flex", gap: 1, alignItems: "baseline", flexWrap: "wrap", justifyContent: "flex-start", textAlign: "left", py: 0.5, width: "100%" }}
            >
              <Box component="span" sx={{ fontSize: 14, fontWeight: 650, color: t.kind === "checkin" ? IOS.ink : IOS.redText }}>{t.title}</Box>
              {t.detail && <Box component="span" sx={{ fontSize: 13, color: IOS.secondary }}>{t.detail}</Box>}
              {t.owner && <Box component="span" sx={{ fontSize: 12.5, color: IOS.tertiary }}>· {t.owner}</Box>}
            </ButtonBase>
          ))}
        </Box>
      )}
      {!audiences && referrals.list?.length > 0 && <ReferralAsks r={referrals} sender={sender} onOpenFacility={setOpenFacility} onLogged={() => setKey((k) => k + 1)} />}
      {!audiences && (
        <>
          <Typography sx={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.06em", color: IOS.secondary, textTransform: "uppercase", mt: 0.5 }}>Grow inside a group: we have one facility, now get the rest</Typography>
          {groups.length ? (
            groups.map((g) => <GrowGroup key={g.refId} g={g} onOpenFacility={setOpenFacility} onScript={setGroupScript} />)
          ) : (
            <Empty>No groups to grow yet. A group shows up here once one of its facilities pays, or department heads are in at two of them.</Empty>
          )}
      {!audiences && <Tasks tasks={data.tasks} today={data.today} busyId={busyId} onTick={tick} onRemove={remove} onAdd={addTask} />}
      {groupScript && (
        <EmailPreview
          t={groupScript.t}
          scripts={(data.plays.find((p) => p.seedKey === "calls-front-desk") || { scripts: [] }).scripts
            .filter((x) => groupScript.match.test(x.label || ""))
            .map((x) => {
              // [Facility] is the facility that got us in (the first, then the second), not the group.
              const names = groupScript.proofNames || [];
              const fill = (text) => {
                let n = 0;
                return String(text || "").replace(/\[Facility\]/g, () => names[Math.min(n++, Math.max(0, names.length - 1))] || "[Facility]");
              };
              return { ...x, subject: fill(x.subject), body: fill(x.body) };
            })}
          sender={sender}
          onClose={() => setGroupScript(null)}
        />
      )}

        </>
      )}



      <FacilityDrawer id={openFacility} onClose={() => setOpenFacility(null)} onChanged={onChanged} />
    </Box>
  );
}
