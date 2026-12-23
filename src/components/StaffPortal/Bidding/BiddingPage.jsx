import { useEffect, useMemo, useState } from "react";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { FiPlus, FiTrash2 } from "react-icons/fi";
import { toast } from "react-toastify";
import api from "../../../config/api";
import { useAuth } from "../../../context/AuthContext";
import { IOS } from "../../../theme/ios";
import { RULE_LABELS, STATUS_STYLE, card } from "./bidStyles";

const blankSlot = (kind) =>
  kind === "vacation"
    ? { name: "", detail: "", capacity: 2, startDate: "", endDate: "" }
    : { name: "", detail: "", capacity: 1, shiftType: "", shiftTag: "", daysOfWeek: [1, 2, 3, 4], role: "" };

const DAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const errorText = (err, fallback) => err?.response?.data?.message || fallback;

/** Create (or edit a draft) bid. */
export function BidFormDialog({ open, onClose, onSaved, bid = null, initialKind = "shift" }) {
  const { facilityPreferences } = useAuth();
  // Watches / shifts from Facility Preferences: "day|watch_1" -> label.
  const watches = (facilityPreferences?.shiftTypeDefinitions || []).flatMap((def) =>
    (def.timeSlots || []).map((t) => ({ value: `${def.key}|${t.tag}`, label: t.label || def.label })),
  );
  const roleOptions = facilityPreferences?.roleFamilies || [];
  const [rosterStart, setRosterStart] = useState(bid?.rosterStart || "");
  const [rosterEnd, setRosterEnd] = useState(bid?.rosterEnd || "");
  const [kind, setKind] = useState(bid?.kind || initialKind);
  const [name, setName] = useState(bid?.name || "");
  const [description, setDescription] = useState(bid?.description || "");
  const [slots, setSlots] = useState(bid?.slots?.length ? bid.slots.map((s) => ({ ...s })) : [blankSlot(initialKind)]);
  const [ruleOrder, setRuleOrder] = useState(bid?.rule?.order || ["seniority", "badge"]);
  const [manual, setManual] = useState(Boolean(bid?.rule?.manual));
  const [turnHours, setTurnHours] = useState(bid ? (bid.turnMinutes || 240) / 60 : 4);
  const [picksPerPerson, setPicksPerPerson] = useState(bid?.picksPerPerson || 1);
  const [closesAt, setClosesAt] = useState(bid?.closesAt ? String(bid.closesAt).slice(0, 16) : "");
  const [staff, setStaff] = useState([]);
  const [roleFilter, setRoleFilter] = useState("");
  const [picked, setPicked] = useState(() => new Set((bid?.participants || []).map((p) => String(p.staffId))));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    api
      .get("/staff", { params: { status: "active" } })
      .then((res) => setStaff(res.data || []))
      .catch(() => setStaff([]));
  }, [open]);

  const roles = useMemo(() => [...new Set(staff.flatMap((s) => s.roles || []))].sort(), [staff]);
  const shown = staff.filter((s) => !roleFilter || (s.roles || []).includes(roleFilter));

  const toggleRule = (key) =>
    setRuleOrder((cur) => (cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key]));

  const setSlot = (i, patch) => setSlots((cur) => cur.map((s, j) => (j === i ? { ...s, ...patch } : s)));

  const save = async () => {
    setSaving(true);
    try {
      // Keep the staff list order for manual mode: as shown (seniority-sorted).
      const staffIds = staff.filter((s) => picked.has(String(s._id))).map((s) => s._id);
      const body = {
        kind,
        name,
        description,
        slots: slots.map((s) => ({ ...s, capacity: Number(s.capacity) })),
        rule: { order: ruleOrder, manual },
        turnMinutes: Math.round(Number(turnHours) * 60),
        picksPerPerson: kind === "vacation" ? Number(picksPerPerson) : 1,
        closesAt: closesAt ? new Date(closesAt).toISOString() : null,
        ...(kind === "shift" ? { rosterStart: rosterStart || null, rosterEnd: rosterEnd || null } : {}),
        staffIds,
      };
      const res = bid ? await api.patch(`/bids/${bid._id}`, body) : await api.post("/bids", body);
      toast.success(bid ? "Bid saved" : "Bid created");
      onSaved?.(res.data);
    } catch (err) {
      toast.error(errorText(err, "Couldn't save the bid"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle sx={{ fontWeight: 800 }}>{bid ? "Edit bid" : "New bid"}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2.5}>
          {!bid && (
            <ToggleButtonGroup
              exclusive
              value={kind}
              onChange={(_, v) => {
                if (!v) return;
                setKind(v);
                setSlots([blankSlot(v)]);
              }}
              size="small"
            >
              <ToggleButton value="shift">Shift bid</ToggleButton>
              <ToggleButton value="vacation">Vacation bid</ToggleButton>
            </ToggleButtonGroup>
          )}
          <TextField
            label="Bid name"
            placeholder={kind === "vacation" ? "Summer 2027 vacation" : "Patrol: Spring 2027 rotation"}
            value={name}
            onChange={(e) => setName(e.target.value)}
            fullWidth
          />
          <TextField
            label="Note for staff (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            fullWidth
            multiline
            minRows={2}
          />

          <Box>
            <Typography sx={{ fontWeight: 700, mb: 1 }}>
              {kind === "vacation" ? "Vacation periods" : "Slots to pick from"}
            </Typography>
            <Stack spacing={1.5}>
              {slots.map((s, i) => (
                <Stack key={i} spacing={1}>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ sm: "center" }}>
                  <TextField
                    size="small"
                    label="Name"
                    placeholder={kind === "vacation" ? "Week of Jul 6" : "Watch I · days"}
                    value={s.name}
                    onChange={(e) => setSlot(i, { name: e.target.value })}
                    sx={{ flex: 2 }}
                  />
                  {kind === "vacation" ? (
                    <>
                      <TextField size="small" type="date" label="First day off" InputLabelProps={{ shrink: true }} value={s.startDate || ""} onChange={(e) => setSlot(i, { startDate: e.target.value })} />
                      <TextField size="small" type="date" label="Last day off" InputLabelProps={{ shrink: true }} value={s.endDate || ""} onChange={(e) => setSlot(i, { endDate: e.target.value })} />
                    </>
                  ) : (
                    <>
                      <TextField
                        size="small"
                        select
                        label="Watch"
                        value={s.shiftType ? `${s.shiftType}|${s.shiftTag}` : ""}
                        onChange={(e) => {
                          const [shiftType, shiftTag] = e.target.value ? e.target.value.split("|") : ["", ""];
                          const w = watches.find((x) => x.value === e.target.value);
                          setSlot(i, { shiftType, shiftTag, detail: s.detail || w?.label || "" });
                        }}
                        sx={{ minWidth: 170 }}
                      >
                        <MenuItem value="">No roster (results only)</MenuItem>
                        {watches.map((w) => (
                          <MenuItem key={w.value} value={w.value}>
                            {w.label}
                          </MenuItem>
                        ))}
                      </TextField>
                      <TextField size="small" label="Hours / details" placeholder="6:00 AM – 4:00 PM, 4x10" value={s.detail || ""} onChange={(e) => setSlot(i, { detail: e.target.value })} sx={{ flex: 2 }} />
                    </>
                  )}
                  <TextField
                    size="small"
                    type="number"
                    label={kind === "vacation" ? "People off" : "Spots"}
                    value={s.capacity}
                    onChange={(e) => setSlot(i, { capacity: e.target.value })}
                    sx={{ width: 110 }}
                  />
                  <IconButton aria-label="Remove slot" onClick={() => setSlots((cur) => cur.filter((_, j) => j !== i))} disabled={slots.length === 1}>
                    <FiTrash2 />
                  </IconButton>
                </Stack>
                {kind === "shift" && s.shiftType && (
                  <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap sx={{ pl: { sm: 1 }, mt: -0.5 }}>
                    <Typography sx={{ fontSize: 13, color: IOS.secondary, mr: 0.5 }}>Works</Typography>
                    {DAY_LETTERS.map((letter, d) => {
                      const on = (s.daysOfWeek || []).includes(d);
                      return (
                        <Chip
                          key={d}
                          size="small"
                          label={letter}
                          aria-label={DAY_NAMES[d]}
                          color={on ? "primary" : "default"}
                          variant={on ? "filled" : "outlined"}
                          onClick={() => setSlot(i, { daysOfWeek: on ? s.daysOfWeek.filter((x) => x !== d) : [...(s.daysOfWeek || []), d].sort() })}
                          sx={{ width: 32 }}
                        />
                      );
                    })}
                    <TextField select size="small" label="Role" value={s.role || ""} onChange={(e) => setSlot(i, { role: e.target.value })} SelectProps={{ displayEmpty: true }} InputLabelProps={{ shrink: true }} sx={{ minWidth: 150, ml: 1 }}>
                      <MenuItem value="">Their own role</MenuItem>
                      {roleOptions.map((r) => (
                        <MenuItem key={r} value={r}>
                          {r}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Stack>
                )}
                </Stack>
              ))}
              <Button startIcon={<FiPlus />} onClick={() => setSlots((cur) => [...cur, blankSlot(kind)])} sx={{ alignSelf: "flex-start" }}>
                Add {kind === "vacation" ? "period" : "slot"}
              </Button>
            </Stack>
          </Box>

          {kind === "shift" && (
            <Box>
              <Typography sx={{ fontWeight: 700 }}>Roster period</Typography>
              <Typography variant="body2" sx={{ color: IOS.secondary, mb: 1 }}>
                When you publish, everyone goes on their watch's days for this period. Leave blank to publish results only.
              </Typography>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField type="date" size="small" label="First day" InputLabelProps={{ shrink: true }} value={rosterStart} onChange={(e) => setRosterStart(e.target.value)} />
                <TextField type="date" size="small" label="Last day" InputLabelProps={{ shrink: true }} value={rosterEnd} onChange={(e) => setRosterEnd(e.target.value)} />
              </Stack>
            </Box>
          )}

          <Box>
            <Typography sx={{ fontWeight: 700 }}>Who picks first</Typography>
            <Typography variant="body2" sx={{ color: IOS.secondary, mb: 1 }}>
              Tap in the order to apply. Ties go to the next one; name is the final tie-break.
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              {Object.keys(RULE_LABELS).map((key) => {
                const at = ruleOrder.indexOf(key);
                return (
                  <Chip
                    key={key}
                    label={at >= 0 ? `${at + 1}. ${RULE_LABELS[key]}` : RULE_LABELS[key]}
                    color={at >= 0 ? "primary" : "default"}
                    variant={at >= 0 ? "filled" : "outlined"}
                    onClick={() => toggleRule(key)}
                    disabled={manual}
                  />
                );
              })}
            </Stack>
            <FormControlLabel
              sx={{ mt: 1 }}
              control={<Checkbox checked={manual} onChange={(e) => setManual(e.target.checked)} />}
              label="Use the order below instead (set by hand)"
            />
          </Box>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <TextField
              type="number"
              label="Hours each person has to pick"
              value={turnHours}
              onChange={(e) => setTurnHours(e.target.value)}
              helperText="Then they're skipped and texted; a supervisor can still pick for them"
              fullWidth
            />
            {kind === "vacation" && (
              <TextField
                type="number"
                label="Periods each person can take"
                value={picksPerPerson}
                onChange={(e) => setPicksPerPerson(e.target.value)}
                helperText="One per turn, round by round"
                fullWidth
              />
            )}
            <TextField
              type="datetime-local"
              label="Closes (optional)"
              InputLabelProps={{ shrink: true }}
              value={closesAt}
              onChange={(e) => setClosesAt(e.target.value)}
              fullWidth
            />
          </Stack>

          <Box>
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
              <Typography sx={{ fontWeight: 700, flex: 1 }}>
                Who's in ({picked.size})
              </Typography>
              <TextField select size="small" label="Role" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} sx={{ minWidth: 150 }}>
                <MenuItem value="">All roles</MenuItem>
                {roles.map((r) => (
                  <MenuItem key={r} value={r}>
                    {r}
                  </MenuItem>
                ))}
              </TextField>
              <Button size="small" onClick={() => setPicked((cur) => new Set([...cur, ...shown.map((s) => String(s._id))]))}>
                Add all shown
              </Button>
              <Button size="small" onClick={() => setPicked(new Set())}>
                Clear
              </Button>
            </Stack>
            <Box sx={{ maxHeight: 260, overflowY: "auto", border: `1px solid ${IOS.separator}`, borderRadius: IOS.radius.cell }}>
              {shown.map((s) => {
                const id = String(s._id);
                return (
                  <FormControlLabel
                    key={id}
                    sx={{ display: "flex", m: 0, px: 1.5, py: 0.25, borderBottom: `1px solid ${IOS.hairline}` }}
                    control={
                      <Checkbox
                        checked={picked.has(id)}
                        onChange={(e) =>
                          setPicked((cur) => {
                            const next = new Set(cur);
                            if (e.target.checked) next.add(id);
                            else next.delete(id);
                            return next;
                          })
                        }
                      />
                    }
                    label={
                      <span>
                        <strong>{s.name}</strong>
                        <span style={{ color: IOS.secondary }}>
                          {s.rank ? ` · ${s.rank}` : ""}
                          {s.seniorityDate ? ` · since ${String(s.seniorityDate).slice(0, 10)}` : " · no seniority date"}
                        </span>
                      </span>
                    }
                  />
                );
              })}
              {!shown.length && (
                <Typography sx={{ p: 2, color: IOS.secondary }}>No staff yet.</Typography>
              )}
            </Box>
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={save} disabled={saving || !name.trim()}>
          {saving ? "Saving…" : bid ? "Save" : "Create draft"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function BiddingPage() {
  const { can } = useAuth();
  const navigate = useNavigate();
  const [bids, setBids] = useState(null);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(null); // "shift" | "vacation" | null
  const canManage = can("schedule.manage");

  const load = () =>
    api
      .get("/bids")
      .then((res) => setBids(res.data || []))
      .catch((err) => setError(errorText(err, "Couldn't load bids")));

  useEffect(() => {
    load();
  }, []);

  return (
    <Box sx={{ bgcolor: IOS.canvas, minHeight: "100vh", p: { xs: 2, md: 4 }, fontFamily: IOS.font }}>
      <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ sm: "flex-end" }} spacing={2} sx={{ mb: 3 }}>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>
            Bidding
          </Typography>
          <Typography sx={{ color: IOS.secondary, mt: 0.5 }}>
            Staff pick their shifts or vacation one at a time, in seniority or rank order. Each person gets a text when it's their turn.
          </Typography>
        </Box>
        {canManage && (
          <Stack direction="row" spacing={1}>
            <Button variant="outlined" onClick={() => setCreating("vacation")}>
              New vacation bid
            </Button>
            <Button variant="contained" onClick={() => setCreating("shift")}>
              New shift bid
            </Button>
          </Stack>
        )}
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {!bids && !error && <CircularProgress />}
      {bids && !bids.length && (
        <Box sx={{ ...card, p: 4, textAlign: "center" }}>
          <Typography sx={{ fontWeight: 700 }}>No bids yet</Typography>
          <Typography sx={{ color: IOS.secondary, mt: 0.5 }}>
            Create a shift bid for a new rotation, or a vacation bid for the year's time off.
          </Typography>
        </Box>
      )}
      <Stack spacing={1.5}>
        {(bids || []).map((b) => {
          const st = STATUS_STYLE[b.status] || STATUS_STYLE.draft;
          return (
            <Box
              key={b._id}
              component={RouterLink}
              to={`/bidding/${b._id}`}
              sx={{ ...card, p: 2.25, display: "flex", alignItems: "center", gap: 2, textDecoration: "none", color: IOS.ink }}
            >
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontSize: 13, color: IOS.secondary }}>
                  {b.kind === "vacation" ? "Vacation bid" : "Shift bid"}
                </Typography>
                <Typography sx={{ fontWeight: 700, fontSize: 17 }}>{b.name}</Typography>
                <Typography sx={{ fontSize: 13, color: IOS.secondary }}>
                  {b.picked} of {b.people} picked · {b.slots} {b.kind === "vacation" ? "periods" : "slots"}
                  {b.closesAt ? ` · closes ${new Date(b.closesAt).toLocaleString()}` : ""}
                </Typography>
              </Box>
              <Chip label={st.label} sx={{ bgcolor: st.bg, color: st.fg, fontWeight: 700 }} />
            </Box>
          );
        })}
      </Stack>

      {creating && (
        <BidFormDialog
          open
          initialKind={creating}
          onClose={() => setCreating(null)}
          onSaved={(bid) => {
            setCreating(null);
            navigate(`/bidding/${bid._id}`);
          }}
        />
      )}
    </Box>
  );
}
