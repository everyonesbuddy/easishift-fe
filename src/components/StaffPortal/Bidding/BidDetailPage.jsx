import { useEffect, useState } from "react";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { toast } from "react-toastify";
import api from "../../../config/api";
import { useAuth } from "../../../context/AuthContext";
import { IOS } from "../../../theme/ios";
import { BidFormDialog } from "./BiddingPage";
import { RULE_LABELS, STATUS_STYLE, card } from "./bidStyles";

const PERSON_STATUS = {
  picking: { label: "Picking now", bg: "#1D4ED8", fg: "#fff", row: "#F3F7FF" },
  picked: { label: "Picked", bg: "#E3F5E8", fg: "#1F6F35" },
  done: { label: "Picked", bg: "#E3F5E8", fg: "#1F6F35" },
  skipped: { label: "Skipped", bg: "#FDECEC", fg: "#B42318" },
  waiting: { label: "Waiting", bg: IOS.fill, fg: "#3A3A3C" },
};

const SLOT_COLORS = ["#007AFF", "#AF52DE", "#5856D6", "#FF9500", "#A2845E", "#34C759", "#FF2D55", "#30B0C7"];

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "—");
// Seniority dates are calendar days (stored at UTC midnight): don't shift them.
const REASON = {
  time_off: "on approved time off",
  already_working: "already working then",
  no_shift_time: "watch has no shift time set",
};

const keyDay = (k) => fmtDay(`${k}T12:00:00Z`).replace(/, \d{4}$/, "");

/** Who was left off the roster or taken off shifts, grouped by person. */
function RosterNotes({ bid }) {
  const { facilityPreferences } = useAuth();
  const zone = facilityPreferences?.facilityTimezone || undefined;
  const nameOf = new Map((bid.participants || []).map((p) => [String(p.staffId), p.name]));
  const rows = [];
  const skipped = bid.roster?.skippedList || [];
  const groups = new Map();
  for (const x of skipped) {
    const k = `${x.staffId}|${x.reason}`;
    if (!groups.has(k)) groups.set(k, { staffId: x.staffId, reason: REASON[x.reason] || x.reason, days: [] });
    groups.get(k).days.push(keyDay(x.dateKey));
  }
  rows.push(...groups.values());
  const removed = new Map();
  for (const x of bid.removedShifts || []) {
    const k = String(x.staffId);
    if (!removed.has(k)) removed.set(k, { staffId: k, reason: "taken off for vacation", days: [] });
    removed.get(k).days.push(new Date(x.startTime).toLocaleDateString(undefined, { month: "short", day: "numeric", timeZone: zone }));
  }
  rows.push(...removed.values());
  if (!rows.length) return null;
  return (
    <Box component="details" sx={{ ...card, mb: 2.5, p: 2, "& summary": { cursor: "pointer", fontWeight: 700 } }}>
      <summary>
        {skipped.length ? "Left off the roster" : "Taken off the roster"} ({rows.length} {rows.length === 1 ? "person" : "people"})
      </summary>
      <Box component="table" sx={{ width: "100%", mt: 1.5, borderCollapse: "collapse", fontSize: 14, "& td": { py: 0.75, borderTop: `1px solid ${IOS.separator}`, verticalAlign: "top", pr: 2 } }}>
        <tbody>
          {rows.map((r) => (
            <tr key={`${r.staffId}-${r.reason}`}>
              <td style={{ whiteSpace: "nowrap", fontWeight: 600 }}>{nameOf.get(String(r.staffId)) || "(removed)"}</td>
              <td style={{ whiteSpace: "nowrap", color: IOS.secondary }}>{r.reason}</td>
              <td>{r.days.length > 8 ? `${r.days.slice(0, 8).join(", ")} and ${r.days.length - 8} more` : r.days.join(", ")}</td>
            </tr>
          ))}
        </tbody>
      </Box>
    </Box>
  );
}

const fmtDay = (d) => (d ? new Date(d).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) : "—");
const errorText = (err, fallback) => err?.response?.data?.message || fallback;

function Stat({ label, value, sub }) {
  return (
    <Box sx={{ ...card, p: 2 }}>
      <Typography sx={{ fontSize: 13, color: IOS.secondary }}>{label}</Typography>
      <Typography sx={{ fontSize: 26, fontWeight: 800, mt: 0.5 }}>{value}</Typography>
      {sub && <Typography sx={{ fontSize: 12, color: IOS.secondary }}>{sub}</Typography>}
    </Box>
  );
}

export default function BidDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { can } = useAuth();
  const canManage = can("schedule.manage");
  const [bid, setBid] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [pickFor, setPickFor] = useState(null); // participant
  const [slotId, setSlotId] = useState("");

  const load = () =>
    api
      .get(`/bids/${id}`)
      .then((res) => setBid(res.data))
      .catch((err) => setError(errorText(err, "Couldn't load this bid")));

  useEffect(() => {
    load();
    const t = setInterval(load, 30000); // picks come in from staff phones
    return () => clearInterval(t);
  }, [id]);

  const run = async (path, body, success) => {
    setBusy(true);
    try {
      const res = await api.post(`/bids/${id}/${path}`, body || {});
      setBid(res.data);
      if (success) toast.success(success);
      return true;
    } catch (err) {
      toast.error(errorText(err, "That didn't work"));
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (error) return <Alert severity="error" sx={{ m: 4 }}>{error}</Alert>;
  if (!bid) return <CircularProgress sx={{ m: 4 }} />;

  const st = STATUS_STYLE[bid.status] || STATUS_STYLE.draft;
  const current = bid.participants.find((p) => p.status === "picking");
  const ruleText = bid.rule?.manual
    ? "Set by hand"
    : (bid.rule?.order || []).map((k) => RULE_LABELS[k]).join(", then ");
  const slotsOpen = bid.slots.filter((s) => s.remaining > 0);

  return (
    <Box sx={{ bgcolor: IOS.canvas, minHeight: "100vh", p: { xs: 2, md: 4 }, fontFamily: IOS.font }}>
      <Button component={RouterLink} to="/bidding" sx={{ mb: 1, px: 0 }}>
        ← All bids
      </Button>
      <Stack direction={{ xs: "column", md: "row" }} alignItems={{ md: "flex-end" }} spacing={2} sx={{ mb: 3 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography sx={{ fontSize: 13, color: IOS.secondary }}>
              {bid.kind === "vacation" ? "Vacation bidding" : "Shift bidding"}
            </Typography>
            <Chip size="small" label={st.label} sx={{ bgcolor: st.bg, color: st.fg, fontWeight: 700 }} />
          </Stack>
          <Typography variant="h4" sx={{ fontWeight: 800, mt: 0.5 }}>
            {bid.name}
          </Typography>
          <Typography sx={{ color: "#3A3A3C", mt: 0.75 }}>
            {bid.description ||
              (bid.kind === "vacation"
                ? `Staff pick vacation periods one at a time, ${bid.picksPerPerson} per person, round by round. Each gets a text when it's their turn.`
                : "Staff pick their slot one at a time, in priority order. Each gets a text when it's their turn.")}
          </Typography>
        </Box>
        {canManage && (
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {bid.status === "draft" && (
              <>
                <Button
                  color="error"
                  disabled={busy}
                  onClick={async () => {
                    if (!window.confirm("Delete this draft bid?")) return;
                    await api.delete(`/bids/${id}`);
                    navigate("/bidding");
                  }}
                >
                  Delete
                </Button>
                <Button variant="outlined" onClick={() => setEditing(true)}>
                  Edit
                </Button>
                <Button variant="contained" disabled={busy} onClick={() => run("open", null, "Bid opened. The first person has been texted.")}>
                  Open bid
                </Button>
              </>
            )}
            {bid.status === "open" && (
              <Button variant="outlined" color="warning" disabled={busy} onClick={() => window.confirm("Close this bid now? No one else can pick.") && run("close", null, "Bid closed")}>
                Close bid
              </Button>
            )}
            {bid.status === "closed" && (
              <Button
                variant="contained"
                disabled={busy}
                onClick={() =>
                  window.confirm(
                    bid.kind === "vacation"
                      ? "Publish results? Everyone gets their result, each vacation pick becomes approved time off, and people come off any shifts they already had on those days."
                      : bid.rosterStart
                        ? `Publish results? Everyone gets their result, and each person goes on the roster on their watch's days from ${bid.rosterStart} to ${bid.rosterEnd}.`
                        : "Publish results? Everyone gets a text or email with their result.",
                  ) && run("publish", null, bid.rosterStart ? "Results published and roster built" : "Results published")
                }
              >
                Publish results
              </Button>
            )}
          </Stack>
        )}
      </Stack>

      {bid.roster?.builtAt && (
        <Alert severity="success" sx={{ mb: 2, borderRadius: IOS.radius.cell }}>
          Roster built: {bid.roster.created} shift{bid.roster.created === 1 ? "" : "s"} from {bid.rosterStart} to {bid.rosterEnd}
          {bid.roster.skipped ? `. ${bid.roster.skipped} left off because the person was on time off or already working then (list below).` : "."}{" "}
          <RouterLink to="/schedule">Open the roster</RouterLink>
        </Alert>
      )}
      {bid.kind === "vacation" && bid.status === "published" && (bid.removedShifts || []).length > 0 && (
        <Alert severity="info" sx={{ mb: 2, borderRadius: IOS.radius.cell }}>
          {bid.removedShifts.length} shift{bid.removedShifts.length === 1 ? "" : "s"} came off the roster because people won those days off. Any watch that's now below Minimum Staffing shows as open on the roster.
        </Alert>
      )}
      <RosterNotes bid={bid} />

      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 1.5, mb: 2.5 }}>
        <Stat label="People in this bid" value={bid.stats.people} />
        <Stat label="Picked so far" value={`${bid.stats.picked} of ${bid.stats.people}`} sub={bid.openedAt ? `Started ${fmtDate(bid.openedAt)}` : "Not opened yet"} />
        <Stat label="Closes" value={bid.closesAt ? fmtDate(bid.closesAt) : "When done"} sub={bid.closesAt ? new Date(bid.closesAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : `${bid.turnMinutes / 60} h per turn`} />
        <Stat label="Pick order" value={bid.rule?.manual ? "Manual" : RULE_LABELS[bid.rule?.order?.[0]] || "—"} sub={ruleText} />
      </Box>

      <Stack direction={{ xs: "column", lg: "row" }} spacing={2.5} alignItems="flex-start">
        <Box sx={{ ...card, flex: 3, minWidth: 0, width: "100%", p: 1 }}>
          <Typography sx={{ fontWeight: 700, fontSize: 17, px: 1.5, pt: 1.5 }}>Pick order</Typography>
          <Typography sx={{ fontSize: 13, color: IOS.secondary, px: 1.5, pb: 1 }}>
            {bid.status === "draft" ? "Set when the bid opens. " : ""}Ranked by {ruleText.toLowerCase()}.
          </Typography>
          <Box sx={{ overflowX: "auto" }}>
            <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", minWidth: 760, "& th": { fontSize: 12, fontWeight: 600, color: "#636366", textAlign: "left", p: "10px 12px", borderBottom: `1px solid ${IOS.separator}` }, "& td": { fontSize: 14, p: "11px 12px", borderBottom: `1px solid ${IOS.hairline}` } }}>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Name</th>
                  <th>Rank</th>
                  <th>Seniority date</th>
                  <th>Pick</th>
                  <th>Status</th>
                  {canManage && bid.status === "open" && <th />}
                </tr>
              </thead>
              <tbody>
                {bid.participants.map((p, i) => {
                  const ps = PERSON_STATUS[p.status] || PERSON_STATUS.waiting;
                  const canAct = canManage && bid.status === "open" && (p.status === "picking" || p.status === "skipped") && slotsOpen.length > 0 && p.picks.length < bid.picksPerPerson;
                  return (
                    <tr key={String(p.staffId)} style={{ background: ps.row || "#fff" }}>
                      <td style={{ color: "#636366" }}>{bid.status === "draft" ? i + 1 : p.position}</td>
                      <td style={{ fontWeight: 600, whiteSpace: "nowrap" }}>{p.name}</td>
                      <td>{p.rank || "—"}</td>
                      <td style={{ whiteSpace: "nowrap" }}>{fmtDay(p.seniorityDate)}</td>
                      <td style={{ whiteSpace: "nowrap" }}>{p.pickNames.length ? p.pickNames.join(", ") : "—"}</td>
                      <td>
                        {bid.status !== "draft" && (
                          <Chip size="small" label={ps.label} sx={{ bgcolor: ps.bg, color: ps.fg, fontWeight: 600 }} />
                        )}
                      </td>
                      {canManage && bid.status === "open" && (
                        <td style={{ whiteSpace: "nowrap" }}>
                          {canAct && (
                            <Button size="small" onClick={() => { setPickFor(p); setSlotId(""); }}>
                              Pick for them
                            </Button>
                          )}
                          {p.status === "picking" && (
                            <Button size="small" color="inherit" disabled={busy} onClick={() => run("pass", { staffId: p.staffId }, `${p.name} passed`)}>
                              Pass
                            </Button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
                {!bid.participants.length && (
                  <tr>
                    <td colSpan={7} style={{ color: IOS.secondary }}>
                      No one is in this bid yet. Edit it to add people.
                    </td>
                  </tr>
                )}
              </tbody>
            </Box>
          </Box>
        </Box>

        <Box sx={{ ...card, flex: 2, minWidth: 0, width: "100%", p: 2.5 }}>
          <Typography sx={{ fontWeight: 700, fontSize: 17 }}>
            {bid.kind === "vacation" ? "Periods left to pick" : "Slots left to pick"}
          </Typography>
          <Typography sx={{ fontSize: 13, color: IOS.secondary }}>
            {bid.stats.slotsLeft} spot{bid.stats.slotsLeft === 1 ? "" : "s"} left
            {bid.kind === "vacation" && bid.status === "open" ? ` · round ${bid.round} of ${bid.picksPerPerson}` : ""}
          </Typography>
          <Stack spacing={1.25} sx={{ mt: 1.75 }}>
            {bid.slots.map((s, i) => (
              <Stack key={s._id} direction="row" spacing={1.5} alignItems="center" sx={{ p: "12px 14px", borderRadius: IOS.radius.cell, bgcolor: IOS.canvas }}>
                <Box sx={{ width: 10, height: 38, borderRadius: "4px", bgcolor: s.color || SLOT_COLORS[i % SLOT_COLORS.length] }} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography sx={{ fontSize: 14, fontWeight: 600 }}>{s.name}</Typography>
                  <Typography sx={{ fontSize: 12, color: IOS.secondary }}>
                    {bid.kind === "vacation" ? `${s.startDate} to ${s.endDate}` : [s.detail, (s.daysOfWeek || []).length ? (s.daysOfWeek || []).map((d) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].at(d)).join(", ") : ""].filter(Boolean).join(" · ")}
                  </Typography>
                </Box>
                <Typography sx={{ fontSize: 13, fontWeight: 700, color: s.remaining === 0 ? "#C30010" : s.remaining === 1 ? "#9A3B00" : "#1F6F35" }}>
                  {s.remaining === 0 ? "Full" : `${s.remaining} left`}
                </Typography>
              </Stack>
            ))}
          </Stack>
          <Box sx={{ mt: 2, p: "12px 14px", borderRadius: IOS.radius.cell, bgcolor: "#E8EFFF", fontSize: 13, color: "#1E3A8A" }}>
            If someone doesn't pick within {bid.turnMinutes / 60} hour{bid.turnMinutes === 60 ? "" : "s"}, they're skipped and texted. A supervisor can pick for them.
            {current ? ` Picking now: ${current.name}.` : ""}
          </Box>
        </Box>
      </Stack>

      {canManage && (bid.history || []).length > 0 && (
        <Box sx={{ ...card, p: 2.5, mt: 2.5 }}>
          <Typography sx={{ fontWeight: 700, fontSize: 17, mb: 1 }}>History</Typography>
          {[...bid.history].reverse().slice(0, 30).map((h, i) => {
            const who = bid.participants.find((p) => String(p.staffId) === String(h.staffId));
            return (
              <Typography key={i} sx={{ fontSize: 13, color: "#3A3A3C", py: 0.5, borderBottom: `1px solid ${IOS.hairline}` }}>
                {new Date(h.at).toLocaleString()} · {h.action}
                {who ? ` · ${who.name}` : ""}
                {h.note ? ` · ${h.note}` : ""}
                {h.byUserId && h.action === "picked" ? " (by a supervisor)" : ""}
              </Typography>
            );
          })}
        </Box>
      )}

      {editing && (
        <BidFormDialog
          open
          bid={bid}
          onClose={() => setEditing(false)}
          onSaved={(saved) => {
            setEditing(false);
            setBid(saved);
          }}
        />
      )}

      <Dialog open={Boolean(pickFor)} onClose={() => setPickFor(null)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ fontWeight: 800 }}>Pick for {pickFor?.name}</DialogTitle>
        <DialogContent>
          <TextField select fullWidth label={bid.kind === "vacation" ? "Period" : "Slot"} value={slotId} onChange={(e) => setSlotId(e.target.value)} sx={{ mt: 1 }}>
            {slotsOpen
              .filter((s) => !(pickFor?.picks || []).some((x) => String(x.slotId) === String(s._id)))
              .map((s) => (
                <MenuItem key={s._id} value={s._id}>
                  {s.name} ({s.remaining} left)
                </MenuItem>
              ))}
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPickFor(null)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!slotId || busy}
            onClick={async () => {
              const ok = await run("pick", { staffId: pickFor.staffId, slotId }, `Picked for ${pickFor.name}`);
              if (ok) setPickFor(null);
            }}
          >
            Save pick
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
