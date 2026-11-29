import { useEffect, useState } from "react";
import { Alert, Box, Button, ButtonBase, CircularProgress, MenuItem, TextField, Typography } from "@mui/material";
import { toast } from "react-toastify";
import api from "./hqApi";
import { IOS } from "../../theme/ios";
import { Empty, Section, Tag } from "./HqBits";
import { ago, errorText, n, num, shortDate } from "./hqFormat";
import FacilityDrawer from "./FacilityDrawer";

const COLS = "minmax(220px, 2.2fr) 1fr 70px minmax(150px, 1.4fr) 110px 90px 90px";

/** Every facility we market to: call-list buildings, CRM entry points and signups. */
export default function HqFacilities({ reloadKey, onChanged }) {
  const [filters, setFilters] = useState({ q: "", kind: "", tier: "", stage: "", state: "", customers: "", sort: "tier" });
  const [q, setQ] = useState("");
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(null);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ name: "", accountType: "building", city: "", state: "", group: "" });
  const [startingUp, setStartingUp] = useState(false);

  // Search as you type, a beat after the last key.
  useEffect(() => {
    const t = setTimeout(() => setFilters((f) => (f.q === q ? f : { ...f, q })), 300);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    let off = false;
    const params = Object.fromEntries(Object.entries({ ...filters, page, limit: 100 }).filter(([, v]) => v !== ""));
    api
      .get("/hq/facilities", { params })
      .then((res) => {
        if (off) return;
        setError("");
        setData((prev) => (page > 1 && prev ? { ...res.data, facilities: [...prev.facilities, ...res.data.facilities] } : res.data));
      })
      .catch((err) => !off && setError(errorText(err, "Couldn't load facilities")));
    return () => {
      off = true;
    };
  }, [filters, page, reloadKey]);

  const set = (k) => (e) => {
    setPage(1);
    setFilters((f) => ({ ...f, [k]: e.target.value }));
  };

  const add = async () => {
    try {
      const res = await api.post("/hq/facilities", draft);
      setAdding(false);
      setDraft({ name: "", accountType: "building", city: "", state: "", group: "" });
      setOpen(res.data.facility._id);
      setPage(1);
      setFilters((f) => ({ ...f }));
    } catch (err) {
      toast.error(errorText(err, "Couldn't add"));
    }
  };

  // The contract dining and housekeeping firms from our research, as companies (only the ones not here yet).
  const addStarters = async () => {
    setStartingUp(true);
    try {
      const { data: r } = await api.post("/hq/facilities/starter-companies");
      toast.success(r.added ? `Added ${r.added} ${r.added === 1 ? "company" : "companies"}. Open one to find the right person and set a next step.` : "They're all here already.");
      setPage(1);
      setFilters((f) => ({ ...f, kind: "company" }));
    } catch (err) {
      toast.error(errorText(err, "Couldn't add them"));
    } finally {
      setStartingUp(false);
    }
  };

  // Groups of facilities from the counts we have: a group above its buildings, placeholders for the unknown ones.
  const setupGroups = async () => {
    setStartingUp(true);
    try {
      const { data: r } = await api.post("/hq/facilities/setup-groups");
      toast.success(r.groups || r.placeholders ? `Set up ${r.groups} group${r.groups === 1 ? "" : "s"} and ${r.placeholders} placeholder building${r.placeholders === 1 ? "" : "s"} to rename.` : "Every group is already set up.");
      setPage(1);
      setFilters((f) => ({ ...f }));
    } catch (err) {
      toast.error(errorText(err, "Couldn't set up the groups"));
    } finally {
      setStartingUp(false);
    }
  };

  const sel = { size: "small", select: true, sx: { minWidth: 130, bgcolor: IOS.surface } };
  const companies = filters.kind === "company";

  return (
    <Section
      title={data ? `${n(data.total)} ${companies ? (data.total === 1 ? "company" : "companies") : "facilities"}` : "Facilities"}
      note={filters.kind === "group" ? "A group is the owner or operator above its buildings. Its buildings are called one by one, each at its own step. Placeholders (\"… · Facility 2\") are buildings we only have a count for: open one, rename it and add its front-desk number." : companies ? "Firms that serve many buildings: contract dining and housekeeping, multi-building operators. One deal reaches every building they run. They stay off the building call lists; their next steps show in This week." : undefined}
      right={
        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", justifyContent: "flex-end" }}>
          {filters.kind === "group" && (
            <Button size="small" onClick={setupGroups} disabled={startingUp} sx={{ borderRadius: IOS.radius.round, textTransform: "none" }}>
              {startingUp ? "Setting up…" : "Set up groups from the counts"}
            </Button>
          )}
          {companies && (
            <Button size="small" onClick={addStarters} disabled={startingUp} sx={{ borderRadius: IOS.radius.round, textTransform: "none" }}>
              {startingUp ? "Adding…" : "Add the companies from our research"}
            </Button>
          )}
          <Button
            size="small"
            variant="outlined"
            onClick={() => {
              setDraft((d) => ({ ...d, accountType: companies ? "company" : "building" }));
              setAdding((a) => !a);
            }}
            sx={{ borderRadius: IOS.radius.round, textTransform: "none" }}
          >
            {adding ? "Cancel" : companies ? "Add company" : "Add facility"}
          </Button>
        </Box>
      }
    >
      {adding && (
        <Box sx={{ display: "flex", gap: 1, mb: 2, flexWrap: "wrap" }}>
          <TextField size="small" select label="Kind" value={draft.accountType} onChange={(e) => setDraft({ ...draft, accountType: e.target.value })} sx={{ minWidth: 140 }}>
            <MenuItem value="building">Building</MenuItem>
            <MenuItem value="company">Company</MenuItem>
          </TextField>
          {["name", "city", "state", "group"].map((k) => (
            <TextField key={k} size="small" label={k[0].toUpperCase() + k.slice(1)} value={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} />
          ))}
          <Button variant="contained" disableElevation disabled={!draft.name.trim()} onClick={add}>Add</Button>
        </Box>
      )}
      <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mb: 2 }}>
        <TextField size="small" placeholder="Search name, group, city, scheduler…" value={q} onChange={(e) => setQ(e.target.value)} sx={{ flex: "1 1 260px", bgcolor: IOS.surface }} />
        <TextField {...sel} label="Kind" value={filters.kind} onChange={set("kind")}>
          <MenuItem value="">Buildings & companies</MenuItem>
          <MenuItem value="building">Buildings</MenuItem>
          <MenuItem value="group">Groups of facilities</MenuItem>
          <MenuItem value="company">Companies</MenuItem>
        </TextField>
        <TextField {...sel} label="Tier" value={filters.tier} onChange={set("tier")}>
          <MenuItem value="">All tiers</MenuItem>
          {[1, 2, 3, 4].map((t) => <MenuItem key={t} value={t}>Tier {t}</MenuItem>)}
        </TextField>
        <TextField {...sel} label="Stage" value={filters.stage} onChange={set("stage")} sx={{ ...sel.sx, minWidth: 180 }}>
          <MenuItem value="">Any stage</MenuItem>
          {(data?.stages || []).map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
        </TextField>
        <TextField {...sel} label="State" value={filters.state} onChange={set("state")} sx={{ ...sel.sx, minWidth: 100 }}>
          <MenuItem value="">All</MenuItem>
          {(data?.states || []).map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
        </TextField>
        <TextField {...sel} label="Show" value={filters.customers} onChange={set("customers")}>
          <MenuItem value="">Everyone</MenuItem>
          <MenuItem value="1">Customers</MenuItem>
          <MenuItem value="0">Not yet</MenuItem>
        </TextField>
        <TextField {...sel} label="Sort" value={filters.sort} onChange={set("sort")}>
          <MenuItem value="tier">Tier, then score</MenuItem>
          <MenuItem value="next">Next date</MenuItem>
          <MenuItem value="recent">Recently changed</MenuItem>
          <MenuItem value="name">Name</MenuItem>
        </TextField>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}
      {!data && !error && <CircularProgress size={22} />}
      {data && !data.facilities.length && <Empty>{companies ? "No companies yet. Add the ones from our research, or add your own." : "No facilities yet. Import your call list under Connections."}</Empty>}
      {data && data.facilities.length > 0 && (
        <Box sx={{ overflowX: "auto" }}>
          <Box sx={{ minWidth: 900 }}>
            <Box sx={{ display: "grid", gridTemplateColumns: COLS, gap: 1.5, px: 1, pb: 0.75, borderBottom: `1px solid ${IOS.separator}`, fontSize: 12, fontWeight: 700, color: IOS.secondary }}>
              <span>Facility</span>
              <span>Where</span>
              <span>Tier</span>
              <span>Stage</span>
              <span>Next</span>
              <span>People</span>
              <span>Real clicks</span>
            </Box>
            {data.facilities.map((f) => (
              <ButtonBase
                key={f._id}
                onClick={() => setOpen(f._id)}
                sx={{ display: "grid", gridTemplateColumns: COLS, gap: 1.5, px: 1, py: 1.1, width: "100%", textAlign: "left", alignItems: "center", borderBottom: `1px solid ${IOS.hairline}`, "&:hover": { bgcolor: IOS.canvas } }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 600, fontSize: 14 }} noWrap>
                    {f.name} {f.customer && <Tag color={IOS.green}>Customer</Tag>}
                  </Typography>
                  <Typography sx={{ fontSize: 12.5, color: IOS.secondary }} noWrap>
                    {f.accountType === "group" ? (
                      <>
                        <Box component="span" sx={{ color: "#FF2D55", fontWeight: 650 }}>Group of facilities</Box>
                        {f.buildingsInGroup ? ` · ${f.buildingsInGroup} buildings` : ""}
                      </>
                    ) : f.placeholder ? (
                      <>
                        <Box component="span" sx={{ color: IOS.orangeText, fontWeight: 650 }}>Placeholder: rename it</Box>
                        {f.group ? ` · in ${f.group}` : ""}
                      </>
                    ) : f.accountType === "company" ? (
                      <>
                        <Box component="span" sx={{ color: IOS.purple, fontWeight: 650 }}>Company</Box>
                        {f.facilityType ? ` · ${f.facilityType}` : ""}
                      </>
                    ) : (
                      f.group || "Independent"
                    )}
                    {f.buildingsInGroup > 1 && f.accountType !== "group" && !f.placeholder ? ` · ${f.buildingsInGroup} buildings` : ""}
                  </Typography>
                </Box>
                <Typography sx={{ fontSize: 13 }} noWrap>{[f.city, f.state].filter(Boolean).join(", ") || "–"}</Typography>
                <Typography sx={{ fontSize: 13, ...num }}>{f.tier || "–"}</Typography>
                <Typography sx={{ fontSize: 13, color: IOS.secondary }} noWrap>{f.stage || "–"}</Typography>
                <Typography sx={{ fontSize: 13, color: f.nextDate && new Date(f.nextDate) < new Date() ? IOS.redText : IOS.ink }} noWrap>
                  {f.nextDate ? shortDate(f.nextDate) : f.lastCallDate ? `called ${ago(f.lastCallDate)}` : "–"}
                </Typography>
                <Typography sx={{ fontSize: 13, ...num }}>
                  {f.contacts}
                  {f.leaders ? <Box component="span" sx={{ color: IOS.secondary }}> ({f.leaders} lead.)</Box> : null}
                </Typography>
                <Typography sx={{ fontSize: 13, fontWeight: f.humanClicks ? 700 : 400, color: f.humanClicks ? IOS.blue : IOS.tertiary, ...num }}>{f.humanClicks || "–"}</Typography>
              </ButtonBase>
            ))}
          </Box>
          {data.facilities.length < data.total && (
            <Button onClick={() => setPage((p) => p + 1)} sx={{ mt: 1.5 }}>
              Show more ({n(data.total - data.facilities.length)} left)
            </Button>
          )}
        </Box>
      )}
      <FacilityDrawer id={open} onClose={() => setOpen(null)} onChanged={onChanged} />
    </Section>
  );
}
