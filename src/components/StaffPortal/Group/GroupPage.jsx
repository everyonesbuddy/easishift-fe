import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  MenuItem,
  Switch,
  Tab,
  Tabs,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { FiAlertTriangle, FiCheckCircle, FiEdit2, FiTrash2 } from "react-icons/fi";
import { toast } from "react-toastify";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../../../config/api";
import { useAuth } from "../../../context/AuthContext";
import { IOS } from "../../../theme/ios";
import { FACILITY_TYPE_OPTIONS, GROUP_ROLE_OPTIONS, clearGroupCache, switchBuilding, useGroup } from "../../../utils/group";
import FloatPoolCard from "./FloatPoolCard";

const surface = { bgcolor: IOS.surface, borderRadius: IOS.radius.card, boxShadow: IOS.shadow, border: `1px solid ${IOS.hairline}` };
const num = { fontVariantNumeric: "tabular-nums" };
const money = (n) => (n === null || n === undefined ? "–" : `$${Math.round(n).toLocaleString()}`);
const errText = (err, fallback) => err?.response?.data?.message || fallback;
const typeLabel = (v) => FACILITY_TYPE_OPTIONS.find((o) => o.value === v)?.label || "";
const SEV_COLOR = { high: IOS.redText, medium: IOS.orangeText, low: IOS.secondary };
// Where each kind of problem gets fixed, inside that community.
const FIX_PATH = {
  short_today: "/dashboard",
  open_soon: "/dashboard",
  under_budget: "/labor",
  over_budget: "/labor",
  overtime: "/labor",
  credentials: "/labor",
  next_week: "/schedule",
  setup: "/setup",
  cross_overtime: "/schedule",
};
const FIX_LABEL = {
  short_today: "Fill today",
  open_soon: "See open spots",
  under_budget: "See labor",
  over_budget: "See labor",
  overtime: "Fix overtime",
  credentials: "See who",
  next_week: "Open the schedule",
  setup: "Finish setup",
  cross_overtime: "Open the schedule",
};

function Section({ title, note, children, sx, action }) {
  return (
    <Box sx={{ ...surface, p: { xs: 2, md: 2.5 }, minWidth: 0, ...sx }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 1, flexWrap: "wrap" }}>
        <Typography sx={{ fontWeight: 700, fontSize: 17, letterSpacing: "-0.01em" }}>{title}</Typography>
        {action}
      </Box>
      {note && <Typography sx={{ color: IOS.secondary, fontSize: 13.5, mt: 0.25 }}>{note}</Typography>}
      <Box sx={{ mt: 1.5 }}>{children}</Box>
    </Box>
  );
}

function Stat({ label, value, note, tone }) {
  return (
    <Box sx={{ ...surface, p: 2, minWidth: 0 }}>
      <Typography sx={{ fontSize: 13, color: IOS.secondary }}>{label}</Typography>
      <Typography sx={{ fontSize: 28, fontWeight: 800, letterSpacing: "-0.02em", mt: 0.25, ...num }}>{value}</Typography>
      {note && <Typography sx={{ fontSize: 13, color: tone || IOS.secondary, mt: 0.25 }}>{note}</Typography>}
    </Box>
  );
}

// ---------- overview ----------

function Overview({ data, includeCosts, onFloat }) {
  const t = data.totals;
  const go = (id, path) => switchBuilding(id, path).catch((err) => toast.error(errText(err, "Couldn't open that community")));
  const maxOt = Math.max(1, ...data.buildings.map((b) => b.overtime.hours));
  const hprdTone = t.hprd?.target ? (t.hprd.actual < t.hprd.target * 0.97 ? IOS.orangeText : t.hprd.actual > t.hprd.target * 1.05 ? IOS.orangeText : IOS.greenText) : undefined;

  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", md: `repeat(${includeCosts ? 5 : 4}, minmax(0, 1fr))` }, gap: 1.5 }}>
        <Stat
          label="Spots filled today"
          value={`${t.today.filled} / ${t.today.required}`}
          note={t.today.open ? `${t.today.open} still open` : "All covered"}
          tone={t.today.open ? IOS.redText : IOS.greenText}
        />
        <Stat label="Call-outs today" value={t.today.callOuts} note={t.openNext48 ? `${t.openNext48} open in the next 2 days` : "Next 2 days covered"} tone={t.openNext48 ? IOS.orangeText : IOS.greenText} />
        <Stat
          label="Overtime coming"
          value={`${t.overtime.hours} h`}
          note={`${t.overtime.people} ${t.overtime.people === 1 ? "person" : "people"}${includeCosts && t.overtime.premium ? `, about ${money(t.overtime.premium)} extra` : ""}`}
          tone={t.overtime.hours ? IOS.orangeText : undefined}
        />
        <Stat
          label="Hours per resident day"
          value={t.hprd ? t.hprd.actual : "–"}
          note={t.hprd ? (t.hprd.target ? `Target ${t.hprd.target}` : "No target set") : "Set residents in Labor"}
          tone={hprdTone}
        />
        {includeCosts && <Stat label="Labor cost this week" value={t.laborCost === null ? "–" : `$${Math.round(t.laborCost / 1000)}k`} note={t.laborCost === null ? "Set pay rates in Labor" : "Scheduled, incl. overtime"} />}
      </Box>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 5fr) minmax(280px, 2fr)" }, gap: 2, alignItems: "start" }}>
        <Section title="Every community, this week" note="Worst first. Click one to open it. HPRD: hours per resident day / target.">
          <Box sx={{ overflowX: "auto", mx: -1 }}>
            <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", fontSize: 14, "& th": { textAlign: "left", fontSize: 12, fontWeight: 600, color: IOS.secondary, p: "8px 8px", whiteSpace: "nowrap", borderBottom: `1px solid ${IOS.separator}` }, "& td": { p: "10px 8px", whiteSpace: "nowrap", borderBottom: `1px solid ${IOS.hairline}`, ...num } }}>
              <thead>
                <tr>
                  <th>Community</th>
                  <th>Today</th>
                  <th>Next 2 days</th>
                  <th>Call-outs</th>
                  <th>Overtime</th>
                  <th title="Hours per resident day against target">HPRD</th>
                  <th>Next week</th>
                </tr>
              </thead>
              <tbody>
                {data.buildings.map((b) => (
                  <Box component="tr" key={b._id} onClick={() => go(b._id, "/dashboard")} sx={{ cursor: "pointer", "&:hover": { bgcolor: IOS.canvas } }}>
                    <td>
                      <Typography sx={{ fontWeight: 650, fontSize: 14 }}>{b.name}</Typography>
                      <Typography sx={{ fontSize: 12, color: IOS.secondary }}>{b.setupDone ? typeLabel(b.facilityType) : "Setting up"}</Typography>
                    </td>
                    <Box component="td" sx={{ color: b.today.open ? IOS.redText : IOS.greenText, fontWeight: 600 }}>
                      {!b.today.required ? "–" : b.today.open ? `${b.today.open} open` : "Covered"}
                    </Box>
                    <Box component="td" sx={{ color: b.openNext48 ? IOS.orangeText : undefined }}>{b.openNext48 ? `${b.openNext48} open` : "0"}</Box>
                    <td>{b.today.callOuts}</td>
                    <td>{b.overtime.hours} h</td>
                    <Box component="td" sx={{ color: !b.hprd?.target ? undefined : b.hprd.actual < b.hprd.target * 0.97 ? IOS.redText : b.hprd.actual > b.hprd.target * 1.05 ? IOS.orangeText : IOS.greenText }}>
                      {b.hprd ? `${b.hprd.actual}${b.hprd.target ? ` / ${b.hprd.target}` : ""}` : "–"}
                    </Box>
                    <Box component="td" sx={{ color: b.nextWeek === "published" ? IOS.greenText : IOS.orangeText }}>
                      {b.nextWeek === "published" ? "Sent" : b.nextWeek === "draft" ? "Draft" : "Not started"}
                    </Box>
                  </Box>
                ))}
              </tbody>
            </Box>
          </Box>
        </Section>

        <Section title="Needs your attention">
          {!data.attention.length ? (
            <Box sx={{ display: "flex", gap: 1, alignItems: "center", color: IOS.secondary, fontSize: 14 }}>
              <FiCheckCircle color={IOS.green} /> Every community looks on track.
            </Box>
          ) : (
            <Box sx={{ display: "grid", gap: 1.5 }}>
              {data.attention.slice(0, 8).map((i, idx) => (
                <Box key={`${i.buildingId}-${i.kind}-${idx}`} sx={{ pb: 1.5, borderBottom: idx < Math.min(8, data.attention.length) - 1 ? `1px solid ${IOS.hairline}` : "none" }}>
                  <Box sx={{ display: "flex", gap: 1, alignItems: "flex-start" }}>
                    <Box sx={{ color: SEV_COLOR[i.severity], mt: "2px", flexShrink: 0 }}>
                      <FiAlertTriangle size={14} />
                    </Box>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontSize: 14, fontWeight: 600 }}>{i.text}</Typography>
                      <Typography sx={{ fontSize: 13, color: IOS.secondary }}>{i.detail}</Typography>
                      <Button size="small" onClick={() => go(i.buildingId, FIX_PATH[i.kind] || "/dashboard")} sx={{ px: 0, minWidth: 0, fontWeight: 600 }}>
                        {FIX_LABEL[i.kind] || "Open"}
                      </Button>
                    </Box>
                  </Box>
                </Box>
              ))}
              {data.attention.length > 8 && <Typography sx={{ fontSize: 13, color: IOS.secondary }}>And {data.attention.length - 8} more.</Typography>}
            </Box>
          )}
        </Section>
      </Box>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2, alignItems: "stretch" }}>
        <Section title="Overtime coming, by community" note="Hours already worked plus shifts still scheduled this week.">
          <Box sx={{ display: "grid", gridTemplateColumns: "minmax(90px, 150px) minmax(0, 1fr) 52px", gap: "10px 12px", alignItems: "center", fontSize: 14 }}>
            {[...data.buildings].sort((a, b) => b.overtime.hours - a.overtime.hours).map((b) => (
              <Box key={b._id} sx={{ display: "contents" }}>
                <Typography sx={{ fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.name}</Typography>
                <Box sx={{ height: 12, borderRadius: 6, bgcolor: IOS.fill }}>
                  <Box sx={{ width: `${(b.overtime.hours / maxOt) * 100}%`, height: 12, borderRadius: 6, bgcolor: IOS.orange }} />
                </Box>
                <Typography sx={{ textAlign: "right", fontWeight: 600, fontSize: 14, ...num }}>{b.overtime.hours} h</Typography>
              </Box>
            ))}
          </Box>
        </Section>
        <FloatPoolCard float={data.float} crossOvertime={data.crossOvertime || []} onManage={onFloat} />
      </Box>
    </Box>
  );
}

// ---------- communities ----------

function Communities({ group, canManage, onChanged }) {
  const { facilityPreferences } = useAuth();
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: "", facilityType: "assisted_living", timezone: "" });
  const [rename, setRename] = useState(null);
  const [busy, setBusy] = useState(false);
  const [copy, setCopy] = useState(null); // { from, to: [], parts: [] }
  const [invite, setInvite] = useState(null); // { building, name, email, role }

  const sendInvite = async () => {
    setBusy(true);
    try {
      const r = await api.post(`/groups/buildings/${invite.building._id}/invite`, { name: invite.name, email: invite.email, role: invite.role });
      toast.success(r.data.inviteSent ? `Invite sent to ${r.data.email}` : `${r.data.name} added to ${invite.building.name}`);
      setInvite(null);
      onChanged();
    } catch (err) {
      toast.error(errText(err, "Couldn't send the invite"), { autoClose: 8000 });
    } finally {
      setBusy(false);
    }
  };

  const add = async () => {
    setBusy(true);
    try {
      const res = await api.post("/groups/buildings", { ...form, timezone: form.timezone || facilityPreferences?.facilityTimezone });
      toast.success(`${res.data.building.name} added. Invite its administrator, or copy setup from another community.`);
      setAdding(false);
      setForm({ name: "", facilityType: "assisted_living", timezone: "" });
      onChanged();
    } catch (err) {
      toast.error(errText(err, "Couldn't add the community"));
    } finally {
      setBusy(false);
    }
  };
  const saveName = async () => {
    setBusy(true);
    try {
      await api.patch(`/groups/buildings/${rename._id}`, { name: rename.name });
      setRename(null);
      onChanged();
    } catch (err) {
      toast.error(errText(err, "Couldn't rename it"));
    } finally {
      setBusy(false);
    }
  };

  const runCopy = async () => {
    setBusy(true);
    try {
      const r = await api.post("/groups/copy-settings", { fromTenantId: copy.from, toTenantIds: copy.to, parts: copy.parts });
      const done = r.data.updated.map((u) => u.name).join(", ");
      toast.success(`Copied from ${r.data.from.name} to ${done}.${r.data.updated.some((u) => u.setupFinished) ? " New communities are ready for staff." : ""}`);
      setCopy(null);
      onChanged();
    } catch (err) {
      toast.error(errText(err, "Couldn't copy"));
    } finally {
      setBusy(false);
    }
  };
  const COPY_PARTS = [
    { value: "roles_shifts", label: "Roles, areas, shift times and rules", note: "Not the time zone or time clock location." },
    { value: "weekly_needs", label: "Weekly needs", note: "How many people each shift needs. Draft weeks update; sent weeks don't." },
    { value: "labor", label: "Pay rates and staffing target", note: "Not census or per-person rates." },
  ];

  return (
    <Section
      title={`${group.totalBuildings} communit${group.totalBuildings === 1 ? "y" : "ies"}`}
      note="Each community keeps its own schedule, staff and settings. Your group role opens all of them with one login."
      action={
        canManage && (
          <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
            {group.buildings.length > 1 && (
              <Button onClick={() => setCopy({ from: String(group.buildings.find((b) => b.setupDone)?._id || group.buildings[0]._id), to: [], parts: ["roles_shifts", "weekly_needs", "labor"] })}>
                Copy setup
              </Button>
            )}
            <Button variant="contained" onClick={() => setAdding(true)}>Add a community</Button>
          </Box>
        )
      }
    >
      <Box sx={{ display: "grid", gap: 1 }}>
        {group.buildings.map((b) => (
          <Box key={b._id} sx={{ display: "flex", alignItems: "center", gap: 1.5, p: 1.5, borderRadius: IOS.radius.cell, bgcolor: IOS.canvas, flexWrap: "wrap" }}>
            <Box sx={{ flex: "1 1 200px", minWidth: 0 }}>
              <Typography sx={{ fontWeight: 650 }}>{b.name}</Typography>
              <Typography sx={{ fontSize: 13, color: IOS.secondary }}>
                {[typeLabel(b.facilityType), b.setupDone ? null : "Setting up"].filter(Boolean).join(" · ") || "—"}
                {String(b._id) === String(group.currentTenantId) ? " · Open now" : ""}
              </Typography>
              <Typography sx={{ fontSize: 13, mt: 0.25, color: b.leaders?.length ? IOS.ink : IOS.orangeText }}>
                {b.leaders?.length
                  ? `Run by ${b.leaders.map((l) => `${l.name}${l.invitePending ? " (invited)" : ""}`).join(", ")}`
                  : "No administrator yet"}
              </Typography>
            </Box>
            {canManage && (
              <Button
                variant={b.leaders?.length ? "text" : "outlined"}
                onClick={() => setInvite({ building: b, name: "", email: "", role: "administrator" })}
              >
                {b.leaders?.length ? "Invite someone" : "Invite administrator"}
              </Button>
            )}
            {canManage && (
              <IconButton aria-label={`Rename ${b.name}`} onClick={() => setRename({ _id: b._id, name: b.name })}>
                <FiEdit2 size={16} />
              </IconButton>
            )}
            <Button onClick={() => switchBuilding(b._id, b.setupDone ? "/dashboard" : "/setup")}>{b.setupDone ? "Open" : "Set up"}</Button>
          </Box>
        ))}
      </Box>

      <Dialog open={Boolean(invite)} onClose={() => setInvite(null)} fullWidth maxWidth="xs">
        <DialogTitle>Invite to {invite?.building.name}</DialogTitle>
        {invite && (
          <DialogContent sx={{ display: "grid", gap: 2, pt: "8px !important" }}>
            <TextField label="Name" value={invite.name} onChange={(e) => setInvite({ ...invite, name: e.target.value })} autoFocus />
            <TextField label="Work email" type="email" value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} />
            <TextField
              select
              label="Role in this community"
              value={invite.role}
              onChange={(e) => setInvite({ ...invite, role: e.target.value })}
              helperText={
                invite.role === "administrator"
                  ? "Runs the community: adds staff, invites its schedulers and viewers, builds and sends the schedule. Usually the Executive Director or DON."
                  : invite.role === "scheduler"
                    ? "Builds and sends the schedule and manages staff. No billing or settings."
                    : "Looks only. Free; doesn't use a seat."
              }
            >
              <MenuItem value="administrator">Administrator</MenuItem>
              <MenuItem value="scheduler">Scheduler</MenuItem>
              <MenuItem value="viewer">Viewer</MenuItem>
            </TextField>
            <Typography sx={{ fontSize: 13, color: IOS.secondary }}>
              They sign in to {invite.building.name} only. For someone who works across communities, use Group people instead.
            </Typography>
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setInvite(null)}>Cancel</Button>
          <Button variant="contained" disabled={busy || !invite?.name.trim() || !invite?.email.trim()} onClick={sendInvite}>
            Send invite
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={adding} onClose={() => setAdding(false)} fullWidth maxWidth="xs">
        <DialogTitle>Add a community</DialogTitle>
        <DialogContent sx={{ display: "grid", gap: 2, pt: "8px !important" }}>
          <TextField label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus />
          <TextField select label="Type" value={form.facilityType} onChange={(e) => setForm({ ...form, facilityType: e.target.value })}>
            {FACILITY_TYPE_OPTIONS.map((o) => (
              <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>
            ))}
          </TextField>
          <TextField label="Time zone" value={form.timezone} placeholder={facilityPreferences?.facilityTimezone || "America/New_York"} helperText="Leave empty to use this community's." onChange={(e) => setForm({ ...form, timezone: e.target.value })} />
          <Typography sx={{ fontSize: 13, color: IOS.secondary }}>
            It starts empty. Open it next to add its shifts, weekly needs and staff, the same setup as your first community. If your group pays on one invoice, it's added to it.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAdding(false)}>Cancel</Button>
          <Button variant="contained" disabled={!form.name.trim() || busy} onClick={add}>Add</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(copy)} onClose={() => setCopy(null)} fullWidth maxWidth="sm">
        <DialogTitle>Copy one community's setup to others</DialogTitle>
        {copy && (
          <DialogContent sx={{ display: "grid", gap: 2, pt: "8px !important" }}>
            <TextField select label="Copy from" value={copy.from} onChange={(e) => setCopy({ ...copy, from: e.target.value, to: copy.to.filter((x) => x !== e.target.value) })}>
              {group.buildings.map((b) => (
                <MenuItem key={b._id} value={String(b._id)}>{b.name}</MenuItem>
              ))}
            </TextField>
            <Box>
              <Typography sx={{ fontSize: 14, fontWeight: 600 }}>To</Typography>
              {group.buildings.filter((b) => String(b._id) !== copy.from).map((b) => {
                const on = copy.to.includes(String(b._id));
                return (
                  <FormControlLabel
                    key={b._id}
                    sx={{ display: "flex" }}
                    control={<Checkbox checked={on} onChange={() => setCopy({ ...copy, to: on ? copy.to.filter((x) => x !== String(b._id)) : [...copy.to, String(b._id)] })} />}
                    label={`${b.name}${b.setupDone ? "" : " (not set up yet)"}`}
                  />
                );
              })}
            </Box>
            <Box>
              <Typography sx={{ fontSize: 14, fontWeight: 600 }}>What to copy</Typography>
              {COPY_PARTS.map((p) => {
                const on = copy.parts.includes(p.value);
                return (
                  <FormControlLabel
                    key={p.value}
                    sx={{ display: "flex", alignItems: "flex-start", mt: 0.5 }}
                    control={<Checkbox checked={on} onChange={() => setCopy({ ...copy, parts: on ? copy.parts.filter((x) => x !== p.value) : [...copy.parts, p.value] })} sx={{ pt: 0.25 }} />}
                    label={
                      <Box>
                        <Typography sx={{ fontSize: 14 }}>{p.label}</Typography>
                        <Typography sx={{ fontSize: 12.5, color: IOS.secondary }}>{p.note}</Typography>
                      </Box>
                    }
                  />
                );
              })}
            </Box>
            <Alert severity="warning">This replaces those settings in the communities you tick. Staff, schedules and sent weeks aren't touched.</Alert>
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setCopy(null)}>Cancel</Button>
          <Button variant="contained" disabled={busy || !copy?.to.length || !copy?.parts.length} onClick={runCopy}>Copy</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(rename)} onClose={() => setRename(null)} fullWidth maxWidth="xs">
        <DialogTitle>Rename community</DialogTitle>
        <DialogContent sx={{ pt: "8px !important" }}>
          <TextField fullWidth label="Name" value={rename?.name || ""} onChange={(e) => setRename({ ...rename, name: e.target.value })} autoFocus />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRename(null)}>Cancel</Button>
          <Button variant="contained" disabled={!rename?.name?.trim() || busy} onClick={saveName}>Save</Button>
        </DialogActions>
      </Dialog>
    </Section>
  );
}

// ---------- float pool ----------

function FloatPool() {
  const [list, setList] = useState(null);
  const [q, setQ] = useState("");
  useEffect(() => {
    api.get("/groups/float/pool").then((r) => setList(r.data)).catch((err) => toast.error(errText(err, "Couldn't load staff")));
  }, []);
  const toggle = async (p, willing) => {
    setList((l) => l.map((x) => (x._id === p._id ? { ...x, willing } : x)));
    try {
      await api.post("/groups/float/willing", { staffId: p._id, willing });
    } catch (err) {
      setList((l) => l.map((x) => (x._id === p._id ? { ...x, willing: !willing } : x)));
      toast.error(errText(err, "Couldn't save"));
    }
  };
  const byBuilding = useMemo(() => {
    const out = new Map();
    for (const p of list || []) {
      if (q && !`${p.name} ${p.roles.join(" ")}`.toLowerCase().includes(q.toLowerCase())) continue;
      if (!out.has(p.building)) out.set(p.building, []);
      out.get(p.building).push(p);
    }
    return [...out.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [list, q]);
  const willing = (list || []).filter((p) => p.willing).length;

  return (
    <Section
      title={`Float pool${list ? ` · ${willing} will float` : ""}`}
      note="Ask first, then switch on the people who'll pick up shifts at your other communities. Their schedulers can then offer them open spots; hours count across every community."
      action={<TextField size="small" placeholder="Search name or role" value={q} onChange={(e) => setQ(e.target.value)} />}
    >
      {!list ? (
        <CircularProgress size={22} />
      ) : !list.length ? (
        <Typography sx={{ color: IOS.secondary }}>No staff yet.</Typography>
      ) : (
        <Box sx={{ display: "grid", gap: 2 }}>
          {byBuilding.map(([building, people]) => (
            <Box key={building}>
              <Typography sx={{ fontSize: 12, fontWeight: 700, color: IOS.secondary, textTransform: "uppercase", letterSpacing: "0.05em", mb: 0.5 }}>
                {building} · {people.filter((p) => p.willing).length} of {people.length}
              </Typography>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr", xl: "1fr 1fr 1fr" }, gap: 0.5 }}>
                {people.map((p) => (
                  <FormControlLabel
                    key={p._id}
                    sx={{ m: 0, px: 1, py: 0.25, borderRadius: IOS.radius.cell, bgcolor: p.willing ? "#EFF6FF" : "transparent" }}
                    control={<Switch size="small" checked={p.willing} onChange={(e) => toggle(p, e.target.checked)} />}
                    label={
                      <Typography sx={{ fontSize: 14 }}>
                        {p.name}
                        <Typography component="span" sx={{ fontSize: 12.5, color: IOS.secondary }}>
                          {` · ${p.roles.map((r) => r.replace(/_/g, " ").toUpperCase()).join(", ") || "no role"}${p.reachable ? "" : " · no phone or email"}`}
                        </Typography>
                      </Typography>
                    }
                  />
                ))}
              </Box>
            </Box>
          ))}
        </Box>
      )}
    </Section>
  );
}

// ---------- people ----------

const EMPTY_PERSON = { name: "", email: "", title: "", role: "regional", tenantIds: [] };

function People({ group, canManage }) {
  const [list, setList] = useState(null);
  const [edit, setEdit] = useState(null); // { ...person, _id? }
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => {
    api.get("/groups/members").then((r) => setList(r.data)).catch((err) => toast.error(errText(err, "Couldn't load group people")));
  }, []);
  useEffect(load, [load]);
  const nameOf = (id) => group.buildings.find((b) => String(b._id) === String(id))?.name || "a community";
  const roleOptions = GROUP_ROLE_OPTIONS.filter((o) => o.value !== "group_admin" || group.role === "group_owner");

  const save = async () => {
    setBusy(true);
    try {
      const limited = edit.role === "regional" || edit.role === "group_viewer";
      const body = { role: edit.role, title: edit.title, tenantIds: limited ? edit.tenantIds : [] };
      if (edit._id) await api.patch(`/groups/members/${edit._id}`, body);
      else {
        const r = await api.post("/groups/members", { ...body, name: edit.name, email: edit.email });
        toast.success(r.data.inviteSent ? `Invite sent to ${r.data.email}` : `${r.data.name} added`);
      }
      setEdit(null);
      load();
    } catch (err) {
      toast.error(errText(err, "Couldn't save"));
    } finally {
      setBusy(false);
    }
  };
  const remove = async (p) => {
    if (!window.confirm(`Remove ${p.name}'s group access?`)) return;
    try {
      await api.delete(`/groups/members/${p._id}`);
      load();
    } catch (err) {
      toast.error(errText(err, "Couldn't remove"));
    }
  };

  return (
    <Section
      title="Group people"
      note="Leaders who work across communities: a COO, VP of operations, regional directors. Each community's own schedulers and viewers stay under that community's Team members."
      action={canManage && <Button variant="contained" onClick={() => setEdit({ ...EMPTY_PERSON })}>Add someone</Button>}
    >
      {!list ? (
        <CircularProgress size={22} />
      ) : (
        <Box sx={{ display: "grid", gap: 1 }}>
          {list.map((p) => (
            <Box key={p._id} sx={{ display: "flex", alignItems: "center", gap: 1.5, p: 1.5, borderRadius: IOS.radius.cell, bgcolor: IOS.canvas, flexWrap: "wrap" }}>
              <Box sx={{ flex: "1 1 220px", minWidth: 0 }}>
                <Typography sx={{ fontWeight: 650 }}>
                  {p.name}
                  {p.title ? <Typography component="span" sx={{ color: IOS.secondary, fontWeight: 400 }}>{` · ${p.title}`}</Typography> : null}
                </Typography>
                <Typography sx={{ fontSize: 13, color: IOS.secondary, overflowWrap: "anywhere" }}>
                  {p.roleLabel} · {p.tenantIds.length ? p.tenantIds.map(nameOf).join(", ") : "All communities"}
                  {p.invitePending ? " · Invite not accepted yet" : ""}
                </Typography>
              </Box>
              {canManage && p.role !== "group_owner" && (p.role !== "group_admin" || group.role === "group_owner") && (
                <>
                  <Button onClick={() => setEdit({ ...p })}>Edit</Button>
                  <IconButton aria-label={`Remove ${p.name}`} onClick={() => remove(p)}>
                    <FiTrash2 size={16} />
                  </IconButton>
                </>
              )}
            </Box>
          ))}
        </Box>
      )}

      <Dialog open={Boolean(edit)} onClose={() => setEdit(null)} fullWidth maxWidth="sm">
        <DialogTitle>{edit?._id ? `Edit ${edit.name}` : "Add someone to the group"}</DialogTitle>
        {edit && (
          <DialogContent sx={{ display: "grid", gap: 2, pt: "8px !important" }}>
            {!edit._id && (
              <>
                <TextField label="Name" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} autoFocus />
                <TextField label="Work email" type="email" value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} />
              </>
            )}
            <TextField label="Title (optional)" placeholder="Regional Director" value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} />
            <TextField select label="Group role" value={edit.role} onChange={(e) => setEdit({ ...edit, role: e.target.value })} helperText={roleOptions.find((o) => o.value === edit.role)?.note}>
              {roleOptions.map((o) => (
                <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>
              ))}
            </TextField>
            {(edit.role === "regional" || edit.role === "group_viewer") && (
              <Box>
                <Typography sx={{ fontSize: 14, fontWeight: 600 }}>Communities</Typography>
                <Typography sx={{ fontSize: 13, color: IOS.secondary, mb: 0.5 }}>Leave all unticked for every community, including ones you add later.</Typography>
                {group.buildings.map((b) => {
                  const on = edit.tenantIds.map(String).includes(String(b._id));
                  return (
                    <FormControlLabel
                      key={b._id}
                      sx={{ display: "flex" }}
                      control={<Checkbox checked={on} onChange={() => setEdit({ ...edit, tenantIds: on ? edit.tenantIds.filter((x) => String(x) !== String(b._id)) : [...edit.tenantIds, b._id] })} />}
                      label={b.name}
                    />
                  );
                })}
              </Box>
            )}
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setEdit(null)}>Cancel</Button>
          <Button variant="contained" disabled={busy || (!edit?._id && (!edit?.name?.trim() || !edit?.email?.trim()))} onClick={save}>
            {edit?._id ? "Save" : "Add and send invite"}
          </Button>
        </DialogActions>
      </Dialog>
    </Section>
  );
}

// ---------- billing ----------

const PLAN_LABEL = { starter: "Starter", growth: "Growth", premium: "Premium" };
const PLAN_STAFF = { starter: 50, growth: 100, premium: 150 };

function Billing({ group, onChanged }) {
  const b = group.billing;
  const [interval, setInterval] = useState("month");
  const [busy, setBusy] = useState(false);
  const paying = ["active", "trialing", "past_due"].includes(b.status);
  // How many communities to pay for: what they said they run, never fewer than they have.
  const min = Math.max(1, b.communities || group.totalBuildings || 1);
  const [count, setCount] = useState(Math.max(min, b.plannedCommunities || 0));
  const n = Math.max(min, Math.min(500, Number(count) || min));
  const off = b.tiers.reduce((o, t) => (n >= t.from ? t.off : o), 0);
  const priceFor = (q) => {
    const list = q[interval].listEach;
    const each = Math.round((list * (1 - off)) / 100) * 100;
    return { each, listEach: list, off, total: each * n, buildings: n };
  };
  const trial = b.trialDays?.[interval] || 0;

  const checkout = async (plan) => {
    setBusy(true);
    try {
      const r = await api.post("/groups/billing/checkout", { plan, interval, communities: n });
      window.location.assign(r.data.url);
    } catch (err) {
      toast.error(errText(err, "Couldn't start checkout"));
      setBusy(false);
    }
  };
  const portal = async () => {
    try {
      const r = await api.post("/groups/billing/portal");
      window.location.assign(r.data.url);
    } catch (err) {
      toast.error(errText(err, "Couldn't open billing"));
    }
  };
  const toggleReport = async (on) => {
    try {
      await api.patch("/groups", { mondayReport: on });
      onChanged();
    } catch (err) {
      toast.error(errText(err, "Couldn't save"));
    }
  };
  const sendNow = async () => {
    try {
      const r = await api.post("/groups/report/send");
      toast.success(r.data.sent ? "Sent to your email" : "Nothing to send yet");
    } catch (err) {
      toast.error(errText(err, "Couldn't send"));
    }
  };

  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      <Section
        title="One invoice for the group"
        note={`Each community is billed at its plan's price, less a volume discount: ${b.tiers.filter((t) => t.off).map((t) => `${Math.round(t.off * 100)}% off from ${t.from}`).join(", ")} communities.`}
        action={b.hasAccount && <Button onClick={portal}>Cards and invoices</Button>}
      >
        {paying ? (
          <Alert severity={b.status === "past_due" ? "warning" : "success"} sx={{ mb: 2 }}>
            {PLAN_LABEL[b.plan] || "Paid"} for {b.quantity || group.totalBuildings} communit{(b.quantity || group.totalBuildings) === 1 ? "y" : "ies"}, billed {b.interval === "year" ? "yearly" : "monthly"}
            {b.status === "past_due" ? ". The last payment failed: update the card." : b.status === "trialing" ? " (in trial)." : "."} New communities are added to the invoice automatically.
          </Alert>
        ) : (
          <Typography sx={{ fontSize: 14, color: IOS.secondary, mb: 2 }}>Not set up yet. Communities that pay on their own keep doing so until they're moved over.</Typography>
        )}
        <Box sx={{ display: "flex", gap: 2, alignItems: "center", flexWrap: "wrap", mb: 2 }}>
          {!paying && (
            <TextField
              label="Communities to pay for"
              type="number"
              size="small"
              value={count}
              onChange={(e) => setCount(e.target.value)}
              onBlur={() => setCount(n)}
              inputProps={{ min, max: 500 }}
              helperText={min > 1 ? `At least the ${min} in your group` : "Set up the rest whenever you're ready"}
              sx={{ width: 220 }}
            />
          )}
          <ToggleButtonGroup exclusive size="small" value={interval} onChange={(_, v) => v && setInterval(v)}>
            <ToggleButton value="month">Monthly</ToggleButton>
            <ToggleButton value="year">Yearly</ToggleButton>
          </ToggleButtonGroup>
        </Box>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(3, minmax(0, 1fr))" }, gap: 1.5 }}>
          {b.quotes.map((q) => {
            const quote = paying ? q[interval] : priceFor(q);
            const current = paying && b.plan === q.plan && b.interval === interval;
            return (
              <Box key={q.plan} sx={{ p: 2, borderRadius: IOS.radius.cell, border: `1px solid ${current ? IOS.blue : IOS.separator}` }}>
                <Typography sx={{ fontWeight: 700 }}>{PLAN_LABEL[q.plan]}</Typography>
                <Typography sx={{ fontSize: 13, color: IOS.secondary }}>Up to {PLAN_STAFF[q.plan]} staff per community</Typography>
                <Typography sx={{ fontSize: 26, fontWeight: 800, mt: 1, ...num }}>{money(quote.total / 100)}</Typography>
                <Typography sx={{ fontSize: 13, color: IOS.secondary, ...num }}>
                  per {interval === "year" ? "year" : "month"}: {quote.buildings} × {money(quote.each / 100)}
                  {quote.off ? ` (${Math.round(quote.off * 100)}% off ${money(quote.listEach / 100)})` : ""}
                </Typography>
                {!paying && (
                  <Button variant="contained" fullWidth sx={{ mt: 1.5 }} disabled={busy} onClick={() => checkout(q.plan)}>
                    {trial ? `Start ${trial}-day trial` : `Choose ${PLAN_LABEL[q.plan]}`}
                  </Button>
                )}
                {current && <Typography sx={{ mt: 1.5, fontSize: 13, fontWeight: 600, color: IOS.blue }}>Your plan</Typography>}
              </Box>
            );
          })}
        </Box>
        {paying ? (
          <Typography sx={{ fontSize: 13, color: IOS.secondary, mt: 1.5 }}>To change plans, use Cards and invoices or contact us.</Typography>
        ) : (
          <Typography sx={{ fontSize: 13, color: IOS.secondary, mt: 1.5 }}>
            {trial ? `Card on file, nothing charged for ${trial} days. ` : ""}Every community gets the plan right away; add the rest from Communities. Adding more than you pay for raises the invoice automatically.
          </Typography>
        )}
      </Section>

      <Section title="Monday group email" note="Every Monday at 7 a.m., group owners and admins get one email: every community's week, overtime coming, staffing against target and what needs attention.">
        <Box sx={{ display: "flex", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
          <FormControlLabel control={<Switch checked={group.group.mondayReport} onChange={(e) => toggleReport(e.target.checked)} />} label={group.group.mondayReport ? "On" : "Off"} />
          <Button onClick={sendNow}>Send it to me now</Button>
        </Box>
      </Section>
    </Box>
  );
}

// ---------- no group yet ----------

function StartGroup({ canCreate, onCreated }) {
  const { tenant } = useAuth();
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  if (!canCreate) {
    return <Alert severity="info">This community isn't part of a group. The owner or an admin can set one up.</Alert>;
  }
  const create = async () => {
    setBusy(true);
    try {
      await api.post("/groups", { name, title });
      toast.success("Group created");
      onCreated();
    } catch (err) {
      toast.error(errText(err, "Couldn't create the group"));
      setBusy(false);
    }
  };
  return (
    <Section title="Run more than one community?" note={`Make ${tenant?.name || "this community"} the first community of a group. You'll get one login for every community, a group dashboard, a Monday email across all of them, and one invoice.`}>
      <Box sx={{ display: "grid", gap: 2, maxWidth: 420 }}>
        <TextField label="Company or group name" placeholder="Magnolia Senior Living" value={name} onChange={(e) => setName(e.target.value)} />
        <TextField label="Your title (optional)" placeholder="COO" value={title} onChange={(e) => setTitle(e.target.value)} />
        <Box>
          <Button variant="contained" disabled={!name.trim() || busy} onClick={create}>Create the group</Button>
        </Box>
        <Typography sx={{ fontSize: 13, color: IOS.secondary }}>Nothing about this community changes. Its schedule, staff, settings and team stay as they are.</Typography>
      </Box>
    </Section>
  );
}

// ---------- page ----------

const TABS = ["overview", "communities", "float", "people", "billing"];

export default function GroupPage() {
  const { user, refreshSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { group, refresh } = useGroup(true);
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState("");
  const params = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const tab = TABS.includes(params.get("tab")) ? params.get("tab") : "overview";
  const setTab = (t) => navigate(t === "overview" ? "/group" : `/group?tab=${t}`, { replace: true });

  const inGroup = Boolean(group?.group);
  useEffect(() => {
    if (!inGroup) return;
    api
      .get("/groups/overview")
      .then((r) => setOverview(r.data))
      .catch((err) => setError(errText(err, "Couldn't load the group overview")));
  }, [inGroup, group?.totalBuildings]);

  useEffect(() => {
    const billing = params.get("billing");
    if (billing === "success") toast.success("Thanks! Your group is on one invoice now. It can take a minute to show.");
  }, [params]);

  if (!group) return <Container sx={{ py: 4 }}><CircularProgress size={24} /></Container>;

  const hour = new Date().getHours();
  const hello = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const first = String(user?.name || "").split(" ")[0];

  return (
    <Box sx={{ bgcolor: IOS.canvas, minHeight: "100vh" }}>
      <Container maxWidth="xl" sx={{ py: { xs: 2, md: 3 }, display: "grid", gap: 2 }}>
        <Box>
          <Typography sx={{ fontSize: 14, color: IOS.secondary }}>
            {new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
            {inGroup ? ` · ${group.group.name} · ${group.totalBuildings} communit${group.totalBuildings === 1 ? "y" : "ies"}` : ""}
          </Typography>
          <Typography component="h1" sx={{ fontSize: { xs: 26, md: 32 }, fontWeight: 800, letterSpacing: "-0.02em" }}>
            {inGroup ? `${hello}${first ? `, ${first}` : ""}` : "Group"}
          </Typography>
        </Box>

        {!inGroup ? (
          <StartGroup
            canCreate={group.canCreate}
            onCreated={async () => {
              clearGroupCache();
              await refreshSession();
              await refresh();
            }}
          />
        ) : (
          <>
            <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" allowScrollButtonsMobile sx={{ minHeight: 40, "& .MuiTab-root": { minHeight: 40, textTransform: "none", fontWeight: 600 } }}>
              <Tab value="overview" label="Overview" />
              <Tab value="communities" label="Communities" />
              {group.role !== "group_viewer" && <Tab value="float" label="Float pool" />}
              <Tab value="people" label="Group people" />
              {group.canManage && <Tab value="billing" label="Billing & email" />}
            </Tabs>
            {tab === "overview" &&
              (error ? <Alert severity="error">{error}</Alert> : !overview ? <CircularProgress size={24} /> : <Overview data={overview} includeCosts={overview.includeCosts} onFloat={group.role !== "group_viewer" ? () => setTab("float") : null} />)}
            {tab === "communities" && <Communities group={group} canManage={group.canManage} onChanged={refresh} />}
            {tab === "float" && group.role !== "group_viewer" && <FloatPool />}
            {tab === "people" && <People group={group} canManage={group.canManage} />}
            {tab === "billing" && group.canManage && <Billing group={group} onChanged={refresh} />}
          </>
        )}
      </Container>
    </Box>
  );
}

// Used by the Plan & Billing page for a community on the group's invoice.
export function GroupBilledNotice() {
  return (
    <Alert severity="info" action={<Button href="/group?tab=billing" size="small">Group billing</Button>}>
      This community is on your group's invoice. Billing is managed for the whole group.
    </Alert>
  );
}

