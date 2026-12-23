import { useCallback, useEffect, useMemo, useState } from "react";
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
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { toast } from "react-toastify";
import api from "../../../config/api";
import { useAuth } from "../../../context/AuthContext";
import useIndustry from "../../../hooks/useIndustry";
import { IOS } from "../../../theme/ios";
import { toLabel } from "../../../utils/labels";

const card = { bgcolor: IOS.surface, borderRadius: IOS.radius.card, boxShadow: IOS.shadow };
const DAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const errorText = (err, fallback) => err?.response?.data?.message || fallback;

function NewAssignmentDialog({ open, onClose, onSaved }) {
  const { facilityPreferences } = useAuth();
  const { terms } = useIndustry();
  const shifts = useMemo(
    () =>
      (facilityPreferences?.shiftTypeDefinitions || []).flatMap((def) =>
        (def.timeSlots || []).map((t) => ({ value: `${def.key}|${t.tag}`, label: t.label || def.label })),
      ),
    [facilityPreferences],
  );
  const [people, setPeople] = useState([]);
  const [form, setForm] = useState({ staffId: "", name: "", startDate: "", endDate: "", shift: "", daysOfWeek: [1, 2, 3, 4, 5], role: "", note: "" });
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  useEffect(() => {
    if (!open) return;
    api.get("/staff", { params: { status: "active" } }).then((r) => setPeople(r.data || [])).catch(() => setPeople([]));
  }, [open]);

  const save = async () => {
    const [shiftType, shiftTag] = form.shift.split("|");
    setSaving(true);
    try {
      const res = await api.post("/special-assignments", { ...form, shiftType, shiftTag, role: form.role || null });
      const r = res.data.result || {};
      toast.success(`Assignment started: ${r.created || 0} shifts added${r.replaced ? `, ${r.replaced} regular shifts taken off (those spots are now open)` : ""}.`);
      onSaved();
    } catch (err) {
      toast.error(errorText(err, "Couldn't start the assignment"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ fontWeight: 800 }}>New special assignment</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          <Typography sx={{ fontSize: 14, color: IOS.secondary }}>
            Their regular shifts in this period come off the schedule (those spots open up for others) and the assignment's shifts go on. If you end it early or cancel it, their regular shifts go back.
          </Typography>
          <TextField select label={`Who (${terms.staffOne})`} value={form.staffId} onChange={set("staffId")} size="small">
            {people.map((p) => (
              <MenuItem key={p._id} value={p._id}>
                {p.name}
                {p.rank ? ` · ${p.rank}` : ""}
              </MenuItem>
            ))}
          </TextField>
          <TextField label="Assignment" placeholder="Beach team detail" value={form.name} onChange={set("name")} size="small" />
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <TextField type="date" label="First day" InputLabelProps={{ shrink: true }} value={form.startDate} onChange={set("startDate")} size="small" fullWidth />
            <TextField type="date" label="Last day" InputLabelProps={{ shrink: true }} value={form.endDate} onChange={set("endDate")} size="small" fullWidth />
          </Stack>
          <TextField select label="Shift they'll work" value={form.shift} onChange={set("shift")} size="small">
            {shifts.map((s) => (
              <MenuItem key={s.value} value={s.value}>
                {s.label}
              </MenuItem>
            ))}
          </TextField>
          <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography sx={{ fontSize: 13, color: IOS.secondary, mr: 0.5 }}>Works</Typography>
            {DAY_LETTERS.map((letter, d) => {
              const on = form.daysOfWeek.includes(d);
              return (
                <Chip
                  key={d}
                  size="small"
                  label={letter}
                  aria-label={DAY_NAMES[d]}
                  color={on ? "primary" : "default"}
                  variant={on ? "filled" : "outlined"}
                  onClick={() => setForm((f) => ({ ...f, daysOfWeek: on ? f.daysOfWeek.filter((x) => x !== d) : [...f.daysOfWeek, d].sort() }))}
                  sx={{ width: 32 }}
                />
              );
            })}
          </Stack>
          <TextField select label="Role on the assignment" value={form.role} onChange={set("role")} size="small" SelectProps={{ displayEmpty: true }} InputLabelProps={{ shrink: true }}>
            <MenuItem value="">Their own role</MenuItem>
            {(facilityPreferences?.roleFamilies || []).map((r) => (
              <MenuItem key={r} value={r}>
                {toLabel(r)}
              </MenuItem>
            ))}
          </TextField>
          <TextField label="Note (optional)" value={form.note} onChange={set("note")} size="small" multiline minRows={2} />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" disabled={saving || !form.staffId || !form.name.trim() || !form.startDate || !form.endDate || !form.shift} onClick={save}>
          {saving ? "Starting…" : "Start assignment"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/** Special assignments: temporary details that replace someone's regular shifts. */
export default function SpecialAssignmentsPage() {
  const { can, facilityPreferences } = useAuth();
  const canManage = can("schedule.manage");
  const [status, setStatus] = useState("active");
  const [rows, setRows] = useState(null);
  const [creating, setCreating] = useState(false);
  const [ending, setEnding] = useState(null); // assignment
  const [endDate, setEndDate] = useState("");
  const shiftLabel = (a) => {
    const def = (facilityPreferences?.shiftTypeDefinitions || []).find((d) => d.key === a.shiftType);
    return def?.timeSlots?.find((t) => t.tag === a.shiftTag)?.label || def?.label || a.shiftType;
  };

  const load = useCallback(
    () =>
      api
        .get("/special-assignments", { params: { status } })
        .then((r) => setRows(r.data || []))
        .catch(() => setRows([])),
    [status],
  );
  useEffect(() => {
    load();
  }, [load]);

  const finish = async (cancel) => {
    try {
      const res = await api.post(`/special-assignments/${ending._id}/end`, cancel ? { cancel: true } : { endDate });
      const r = res.data.result || {};
      toast.success(`${cancel ? "Cancelled" : "Ended"}: ${r.removed || 0} assignment shifts removed, ${r.restored || 0} regular shifts put back.`);
      setEnding(null);
      load();
    } catch (err) {
      toast.error(errorText(err, "That didn't work"));
    }
  };

  return (
    <Box sx={{ bgcolor: IOS.canvas, minHeight: "100vh", p: { xs: 2, md: 4 }, fontFamily: IOS.font }}>
      <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ sm: "flex-end" }} spacing={2} sx={{ mb: 2.5 }}>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>
            Special assignments
          </Typography>
          <Typography sx={{ color: IOS.secondary, mt: 0.5 }}>
            Move someone to a temporary detail for a set period. Their regular shifts come off and go back when it ends.
          </Typography>
        </Box>
        {canManage && (
          <Button variant="contained" onClick={() => setCreating(true)}>
            New assignment
          </Button>
        )}
      </Stack>
      <ToggleButtonGroup exclusive size="small" value={status} onChange={(_, v) => {
          if (!v) return;
          setRows(null);
          setStatus(v);
        }} sx={{ mb: 2 }}>
        <ToggleButton value="active">Active</ToggleButton>
        <ToggleButton value="ended">Ended</ToggleButton>
        <ToggleButton value="cancelled">Cancelled</ToggleButton>
      </ToggleButtonGroup>
      {!rows && <CircularProgress />}
      {rows && !rows.length && <Alert severity="info">None {status === "active" ? "active right now" : "yet"}.</Alert>}
      <Stack spacing={1.5}>
        {(rows || []).map((a) => (
          <Box key={a._id} sx={{ ...card, p: 2.25, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 2 }}>
            <Box sx={{ flex: 1, minWidth: 240 }}>
              <Typography sx={{ fontWeight: 700, fontSize: 17 }}>
                {a.person?.name || "Someone"} · {a.name}
              </Typography>
              <Typography sx={{ fontSize: 14, color: IOS.secondary }}>
                {a.startDate} to {a.endDate} · {shiftLabel(a)} · {a.daysOfWeek.map((d) => DAY_NAMES.at(d)).join(", ")}
                {a.role ? ` · as ${toLabel(a.role)}` : ""}
              </Typography>
              <Typography sx={{ fontSize: 12, color: IOS.tertiary }}>
                {a.created} assignment shifts · {a.replacedCount} regular shifts replaced
                {a.note ? ` · ${a.note}` : ""}
              </Typography>
            </Box>
            {a.status === "active" && canManage ? (
              <Button
                variant="outlined"
                onClick={() => {
                  setEnding(a);
                  setEndDate(a.endDate);
                }}
              >
                End or cancel
              </Button>
            ) : (
              <Chip label={toLabel(a.status)} />
            )}
          </Box>
        ))}
      </Stack>

      {creating && (
        <NewAssignmentDialog
          open
          onClose={() => setCreating(false)}
          onSaved={() => {
            setCreating(false);
            load();
          }}
        />
      )}

      <Dialog open={Boolean(ending)} onClose={() => setEnding(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>End {ending?.name}</DialogTitle>
        <DialogContent>
          <Typography sx={{ fontSize: 14, color: IOS.secondary, mb: 2 }}>
            End it early by picking the new last day. Their regular shifts after that day go back on the schedule (unless they're already working then).
          </Typography>
          <TextField type="date" label="New last day" InputLabelProps={{ shrink: true }} value={endDate} onChange={(e) => setEndDate(e.target.value)} size="small" fullWidth />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, justifyContent: "space-between" }}>
          <Button color="error" onClick={() => window.confirm("Cancel the whole assignment and put all their regular shifts back?") && finish(true)}>
            Cancel assignment
          </Button>
          <Box>
            <Button onClick={() => setEnding(null)}>Close</Button>
            <Button variant="contained" disabled={!endDate} onClick={() => finish(false)}>
              End early
            </Button>
          </Box>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
