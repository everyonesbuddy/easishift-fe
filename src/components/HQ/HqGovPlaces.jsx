// HQ government contracts, the hand-checked half: Euna, the Georgia
// Procurement Registry, Sourcewell, city bid pages… SAM.gov pulls itself;
// these don't, so each place says what to search for and how often, and
// This week says when a check is due. A check is: open it, search each
// term, add anything that fits as a listing, mark it checked.
import { useEffect, useState } from "react";
import { Box, Button, ButtonBase, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, TextField, Typography } from "@mui/material";
import { FiCheck, FiCopy, FiExternalLink, FiPlus } from "react-icons/fi";
import { toast } from "react-toastify";
import api from "./hqApi";
import { IOS } from "../../theme/ios";
import { Empty, Section, Tag } from "./HqBits";
import { errorText } from "./hqFormat";

const PORTAL_LEVELS = [
  ["federal", "Federal"],
  ["state", "State"],
  ["county", "County"],
  ["city", "City"],
  ["cooperative", "Cooperative (Sourcewell, OMNIA…)"],
  ["other", "Other"],
];
const REG_COLOR = { not_started: IOS.orangeText, pending: IOS.secondary, registered: IOS.greenText, blocked: IOS.redText };
const day = (d) => new Date(d).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });

function DueLine({ p }) {
  if (p.active === false) return <Tag>Paused</Tag>;
  if (p.due) return <Tag color={IOS.blue}>{p.lastCheckedAt ? `Check due · last ${day(p.lastCheckedAt)}` : "Never checked"}</Tag>;
  return <Tag>Next check {day(p.dueAt)}</Tag>;
}

function PortalRow({ p, onCheck, onEdit }) {
  return (
    <Box sx={{ py: 1.5, borderBottom: `1px solid ${IOS.hairline}`, display: "grid", gap: 0.5 }}>
      <Box sx={{ display: "flex", gap: 1, alignItems: "baseline", flexWrap: "wrap" }}>
        <ButtonBase onClick={() => onEdit(p)} sx={{ textAlign: "left", justifyContent: "flex-start" }}>
          <Typography sx={{ fontWeight: 650, fontSize: 15, color: IOS.ink }}>{p.name}</Typography>
        </ButtonBase>
        <DueLine p={p} />
        <Tag color={REG_COLOR[p.registration]}>{p.registrationLabel}</Tag>
      </Box>
      <Typography sx={{ fontSize: 13, color: IOS.secondary }}>
        {[PORTAL_LEVELS.find(([k]) => k === p.level)?.[1], p.state, `every ${p.everyDays} day${p.everyDays === 1 ? "" : "s"}`, p.checks?.[0] ? `last time: ${p.checks[0].found ? `${p.checks[0].found} added` : "nothing new"}` : ""].filter(Boolean).join(" · ")}
      </Typography>
      {p.registration === "blocked" && p.blocker && <Typography sx={{ fontSize: 13, color: IOS.redText }}>Stuck on: {p.blocker}</Typography>}
      {p.terms?.length > 0 && <Typography sx={{ fontSize: 12.5, color: IOS.tertiary }}>Search: {p.terms.join(" · ")}</Typography>}
      <Box sx={{ display: "flex", gap: 0.75, flexWrap: "wrap", mt: 0.25 }}>
        <Button size="small" variant={p.due ? "contained" : "text"} disableElevation onClick={() => onCheck(p)} sx={{ textTransform: "none", borderRadius: IOS.radius.round }}>
          Check it now
        </Button>
        <Button size="small" onClick={() => onEdit(p)} sx={{ textTransform: "none" }}>
          Edit
        </Button>
        {p.url && (
          <Button size="small" component="a" href={p.url} target="_blank" rel="noreferrer" endIcon={<FiExternalLink size={12} />} sx={{ textTransform: "none" }}>
            Open site
          </Button>
        )}
      </Box>
    </Box>
  );
}

const BLANK = { name: "", url: "", level: "state", state: "", terms: "", how: "", everyDays: 7, registration: "not_started", blocker: "", active: true, notes: "" };

/** Add or edit a place: where it is, what to search, how often, and where the sign-up stands. */
function PortalDialog({ open, portal, registration, defaultTerms, onClose, onSaved, onRemoved }) {
  const isNew = !portal;
  const [f, setF] = useState(BLANK);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!open) return;
    setF(portal ? { ...BLANK, ...portal, terms: (portal.terms || []).join(", ") } : { ...BLANK, terms: (defaultTerms || []).join(", ") });
  }, [open, portal, defaultTerms]);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const save = async () => {
    setSaving(true);
    try {
      const body = { ...f, everyDays: Number(f.everyDays) || 7, terms: f.terms };
      delete body._id;
      delete body.checks;
      const { data } = isNew ? await api.post("/hq/gov/portals", body) : await api.patch(`/hq/gov/portals/${portal._id}`, body);
      onSaved(data);
    } catch (e) {
      toast.error(errorText(e, "Couldn't save it."));
    } finally {
      setSaving(false);
    }
  };
  const remove = async () => {
    setSaving(true);
    try {
      await api.delete(`/hq/gov/portals/${portal._id}`);
      onRemoved(portal._id);
    } catch (e) {
      toast.error(errorText(e, "Couldn't remove it."));
    } finally {
      setSaving(false);
    }
  };
  const fieldSx = { size: "small", fullWidth: true };
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ pb: 1 }}>{isNew ? "Add a place to check" : portal.name}</DialogTitle>
      <DialogContent>
        {isNew && <Typography sx={{ fontSize: 13.5, color: IOS.secondary, mb: 1.5 }}>A portal, a state registry, a city's bid page: anywhere bids show up that SAM.gov doesn't cover.</Typography>}
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.5, pt: 0.5 }}>
          <TextField {...fieldSx} label="Name" value={f.name} onChange={set("name")} sx={{ gridColumn: "1 / -1" }} autoFocus={isNew} />
          <TextField {...fieldSx} label="Link" value={f.url} onChange={set("url")} sx={{ gridColumn: "1 / -1" }} />
          <TextField {...fieldSx} select label="Level" value={f.level} onChange={set("level")}>
            {PORTAL_LEVELS.map(([k, label]) => (
              <MenuItem key={k} value={k}>{label}</MenuItem>
            ))}
          </TextField>
          <TextField {...fieldSx} label="State" placeholder="GA" value={f.state} onChange={set("state")} />
          <TextField {...fieldSx} label="What to search for (commas between)" multiline minRows={2} value={f.terms} onChange={set("terms")} sx={{ gridColumn: "1 / -1" }} />
          <TextField {...fieldSx} label="How to search here" placeholder="Which page, which filter, which alert to turn on" multiline minRows={2} value={f.how} onChange={set("how")} sx={{ gridColumn: "1 / -1" }} />
          <TextField {...fieldSx} type="number" label="Check every (days)" value={f.everyDays} onChange={set("everyDays")} inputProps={{ min: 1, max: 90 }} />
          <TextField {...fieldSx} select label="Active" value={f.active ? "yes" : "no"} onChange={(e) => setF((x) => ({ ...x, active: e.target.value === "yes" }))}>
            <MenuItem value="yes">Remind me</MenuItem>
            <MenuItem value="no">Paused</MenuItem>
          </TextField>
          <TextField {...fieldSx} select label="Our sign-up there" value={f.registration} onChange={set("registration")}>
            {Object.entries(registration || {}).map(([k, label]) => (
              <MenuItem key={k} value={k}>{label}</MenuItem>
            ))}
          </TextField>
          <TextField {...fieldSx} label="Stuck on" placeholder="Certificate of insurance, W-9…" value={f.blocker} onChange={set("blocker")} disabled={f.registration !== "blocked"} />
          <TextField {...fieldSx} multiline minRows={2} label="Notes" placeholder="Login email, who to call, anything worth remembering (never a password)" value={f.notes} onChange={set("notes")} sx={{ gridColumn: "1 / -1" }} />
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        {!isNew && (
          <Button color="error" onClick={remove} disabled={saving} sx={{ mr: "auto", textTransform: "none" }}>
            Delete
          </Button>
        )}
        <Button onClick={onClose} sx={{ textTransform: "none" }}>Cancel</Button>
        <Button variant="contained" disableElevation onClick={save} disabled={saving || !f.name.trim()} sx={{ textTransform: "none" }}>
          {saving ? <CircularProgress size={18} /> : isNew ? "Add it" : "Save"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/**
 * One check, spelled out: open the site, search each term, add what fits,
 * then mark it checked (with how many you added) so the next one is set.
 */
function CheckDialog({ portal, added, onAddListing, onClose, onDone }) {
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (portal) setNote("");
  }, [portal]);
  if (!portal) return null;
  const copy = (t) => {
    navigator.clipboard?.writeText(t).then(
      () => toast.success(`Copied "${t}"`),
      () => {},
    );
  };
  const done = async () => {
    setSaving(true);
    try {
      const { data } = await api.post(`/hq/gov/portals/${portal._id}/checked`, { found: added, note });
      onDone(data);
    } catch (e) {
      toast.error(errorText(e, "Couldn't save the check."));
    } finally {
      setSaving(false);
    }
  };
  const step = (nr, children) => (
    <Box sx={{ display: "grid", gridTemplateColumns: "26px 1fr", gap: 1, py: 1, borderBottom: `1px solid ${IOS.hairline}` }}>
      <Box sx={{ width: 22, height: 22, borderRadius: "50%", bgcolor: IOS.fill, fontSize: 12.5, fontWeight: 700, display: "grid", placeItems: "center" }}>{nr}</Box>
      <Box sx={{ minWidth: 0 }}>{children}</Box>
    </Box>
  );
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ pb: 0.5 }}>Check {portal.name}</DialogTitle>
      <DialogContent>
        {portal.registration === "blocked" && portal.blocker && <Typography sx={{ fontSize: 13, color: IOS.redText, mb: 1 }}>Sign-up is stuck on: {portal.blocker}. You can still look; you may not be able to respond yet.</Typography>}
        {step(
          1,
          <>
            <Typography sx={{ fontSize: 14, fontWeight: 600 }}>Open the site</Typography>
            {portal.url ? (
              <Button size="small" component="a" href={portal.url} target="_blank" rel="noreferrer" endIcon={<FiExternalLink size={12} />} sx={{ textTransform: "none", px: 0 }}>
                {portal.url.replace(/^https?:\/\//, "").slice(0, 60)}
              </Button>
            ) : (
              <Typography sx={{ fontSize: 13, color: IOS.secondary }}>No link saved yet. Add one with Edit so it's one click next time.</Typography>
            )}
            {portal.how && <Typography sx={{ fontSize: 13, color: IOS.secondary, mt: 0.5, whiteSpace: "pre-wrap" }}>{portal.how}</Typography>}
          </>,
        )}
        {step(
          2,
          <>
            <Typography sx={{ fontSize: 14, fontWeight: 600 }}>Search each of these (tap to copy)</Typography>
            <Box sx={{ display: "flex", gap: 0.75, flexWrap: "wrap", mt: 0.5 }}>
              {(portal.terms || []).map((t) => (
                <Button key={t} size="small" variant="outlined" onClick={() => copy(t)} startIcon={<FiCopy size={12} />} sx={{ textTransform: "none", borderRadius: IOS.radius.round }}>
                  {t}
                </Button>
              ))}
              {!portal.terms?.length && <Typography sx={{ fontSize: 13, color: IOS.secondary }}>No search words saved; look through the open bids.</Typography>}
            </Box>
          </>,
        )}
        {step(
          3,
          <>
            <Typography sx={{ fontSize: 14, fontWeight: 600 }}>Add anything that fits as a listing</Typography>
            <Typography sx={{ fontSize: 13, color: IOS.secondary }}>Scheduling, staffing, workforce or timekeeping for people we could serve. Paste the link and the due date; deadlines then show in This week.</Typography>
            <Button size="small" startIcon={<FiPlus />} onClick={() => onAddListing(portal)} sx={{ textTransform: "none", px: 0, mt: 0.25 }}>
              Add a listing found here{added ? ` (${added} added)` : ""}
            </Button>
          </>,
        )}
        {step(
          4,
          <>
            <Typography sx={{ fontSize: 14, fontWeight: 600 }}>Mark it checked</Typography>
            <Typography sx={{ fontSize: 13, color: IOS.secondary, mb: 0.75 }}>The next check is due in {portal.everyDays} days.</Typography>
            <TextField size="small" fullWidth placeholder={added ? "Anything to remember (optional)" : "Nothing new? Note what you saw (optional)"} value={note} onChange={(e) => setNote(e.target.value)} />
          </>,
        )}
        {portal.checks?.length > 0 && (
          <Typography sx={{ fontSize: 12.5, color: IOS.tertiary, mt: 1.25 }}>
            Earlier: {portal.checks.slice(0, 3).map((c) => `${day(c.at)} ${c.found ? `${c.found} added` : "nothing"}${c.note ? ` (${c.note})` : ""}`).join(" · ")}
          </Typography>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} sx={{ textTransform: "none" }}>Not now</Button>
        <Button variant="contained" disableElevation startIcon={saving ? <CircularProgress size={14} /> : <FiCheck />} onClick={done} disabled={saving} sx={{ textTransform: "none" }}>
          {added ? `Checked · ${added} added` : "Checked · nothing new"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/**
 * The places section on the Government page. `checking` is the place being
 * checked (opened here or from This week); `added` counts listings added
 * from it during this check.
 */
export default function GovPlaces({ data, setData, checking, setChecking, added, onAddListing, onChanged }) {
  const [dialog, setDialog] = useState(null); // { portal } to edit, { portal: null } to add
  const [busy, setBusy] = useState(false);
  const portals = data.portals || [];
  const due = portals.filter((p) => p.due).length;
  const replace = (p) => setData((d) => ({ ...d, portals: d.portals.some((x) => x._id === p._id) ? d.portals.map((x) => (x._id === p._id ? p : x)) : [...d.portals, p] }));
  const addStarters = async () => {
    setBusy(true);
    try {
      const { data: r } = await api.post("/hq/gov/portals/starters");
      toast.success(r.added ? `Added ${r.added}. Fill in the links and your sign-up status as you go.` : "They're all here already.");
      onChanged(true);
    } catch (e) {
      toast.error(errorText(e, "Couldn't add them."));
    } finally {
      setBusy(false);
    }
  };
  // Due ones first, then by when they come due.
  const sorted = [...portals].sort((a, b) => Number(b.due) - Number(a.due) || new Date(a.dueAt || 0) - new Date(b.dueAt || 0) || a.name.localeCompare(b.name));

  return (
    <Section
      title={`Places we check by hand${due ? ` · ${due} due` : ""}`}
      note="SAM.gov is pulled every morning; these aren't. Each place says what to search and how often, and This week reminds you when a check is due. A check: open it, search each term, add what fits as a listing, mark it checked."
      right={
        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", justifyContent: "flex-end" }}>
          {data.startersMissing > 0 && (
            <Button size="small" onClick={addStarters} disabled={busy} sx={{ textTransform: "none", borderRadius: IOS.radius.round }}>
              {portals.length ? `Add the ${data.startersMissing} starter place${data.startersMissing === 1 ? "" : "s"}` : "Add Euna, GPR and Sourcewell"}
            </Button>
          )}
          <Button size="small" variant="outlined" startIcon={<FiPlus />} onClick={() => setDialog({ portal: null })} sx={{ textTransform: "none", borderRadius: IOS.radius.round }}>
            Add a place
          </Button>
        </Box>
      }
    >
      {!portals.length && <Empty>No places yet. Start with Euna, the Georgia Procurement Registry and Sourcewell, then add any city or county bid page you find.</Empty>}
      {sorted.map((p) => (
        <PortalRow key={p._id} p={p} onCheck={setChecking} onEdit={(x) => setDialog({ portal: x })} />
      ))}

      <PortalDialog
        open={Boolean(dialog)}
        portal={dialog?.portal || null}
        registration={data.registration}
        defaultTerms={data.terms}
        onClose={() => setDialog(null)}
        onSaved={(p) => {
          replace(p);
          setDialog(null);
          toast.success("Saved.");
          onChanged();
        }}
        onRemoved={(id) => {
          setData((d) => ({ ...d, portals: d.portals.filter((x) => x._id !== id) }));
          setDialog(null);
          onChanged();
        }}
      />
      <CheckDialog
        portal={checking}
        added={added}
        onAddListing={onAddListing}
        onClose={() => setChecking(null)}
        onDone={(p) => {
          replace(p);
          setChecking(null);
          toast.success(`Checked. Next one ${day(p.dueAt)}.`);
          onChanged();
        }}
      />
    </Section>
  );
}
