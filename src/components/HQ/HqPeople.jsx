import { useEffect, useState } from "react";
import { Alert, Box, Button, ButtonBase, CircularProgress, IconButton, MenuItem, TextField, Typography } from "@mui/material";
import { FiPhone } from "react-icons/fi";
import api from "./hqApi";
import { IOS } from "../../theme/ios";
import { ClickBadge, Empty, RolePill, Section } from "./HqBits";
import { ROLE_LABELS, errorText, n } from "./hqFormat";
import FacilityDrawer from "./FacilityDrawer";
import AddPerson from "./AddPerson";

const ROLES = ["champions", "don", "scheduler", "dietary", "housekeeping", "dept_head", "leadership", "executive_director", "assistant_ed", "administrator", "regional", "owner", "other"];
const GROUPS = { champions: "All department heads, our champions (DON, scheduler, dietary, housekeeping)", leadership: "All who sign off (ED, assistant ED, administrator, regional, owner)" };

/** The people at those facilities, executives first; real email clicks next to each. */
export default function HqPeople({ reloadKey, onChanged }) {
  const [role, setRole] = useState("champions");
  const [engaged, setEngaged] = useState(false);
  const [level, setLevel] = useState("");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(null);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      setQuery(q);
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    let off = false;
    const params = { page, limit: 100, ...(role ? { role } : {}), ...(level ? { level } : {}), ...(engaged ? { engaged: 1 } : {}), ...(query ? { q: query } : {}) };
    api
      .get("/hq/contacts", { params })
      .then((res) => {
        if (off) return;
        setError("");
        setData((prev) => (page > 1 && prev ? { ...res.data, contacts: [...prev.contacts, ...res.data.contacts] } : res.data));
      })
      .catch((err) => !off && setError(errorText(err, "Couldn't load people")));
    return () => {
      off = true;
    };
  }, [role, level, engaged, query, page, reloadKey, added]);

  return (
    <Section
      title={data ? `${n(data.total)} people` : "People"}
      note="Executives at the facilities on our list. Schedulers we mostly reach with content, so they're here only when we have them."
      right={
        <Button size="small" variant="outlined" onClick={() => setAdding((a) => !a)} sx={{ borderRadius: IOS.radius.round, textTransform: "none", flexShrink: 0 }}>
          {adding ? "Close" : "Add person"}
        </Button>
      }
    >
      {adding && (
        <AddPerson
          onAdded={() => {
            setPage(1);
            setAdded((k) => k + 1);
            onChanged?.();
          }}
          onCancel={() => setAdding(false)}
        />
      )}
      <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mb: 2 }}>
        <TextField size="small" placeholder="Search name, email, title, group…" value={q} onChange={(e) => setQ(e.target.value)} sx={{ flex: "1 1 260px", bgcolor: IOS.surface }} />
        <TextField
          size="small"
          select
          label="Role"
          value={role}
          onChange={(e) => {
            setPage(1);
            setRole(e.target.value);
          }}
          sx={{ minWidth: 200, bgcolor: IOS.surface }}
        >
          <MenuItem value="">Everyone</MenuItem>
          {ROLES.map((r) => (
            <MenuItem key={r} value={r}>{GROUPS[r] || ROLE_LABELS[r]}</MenuItem>
          ))}
        </TextField>
        <TextField
          size="small"
          select
          label="Works at"
          value={level}
          onChange={(e) => {
            setPage(1);
            setLevel(e.target.value);
          }}
          sx={{ minWidth: 170, bgcolor: IOS.surface }}
        >
          <MenuItem value="">Any level</MenuItem>
          <MenuItem value="building">A building</MenuItem>
          <MenuItem value="group">The group level</MenuItem>
        </TextField>
        <Button
          variant={engaged ? "contained" : "outlined"}
          disableElevation
          onClick={() => {
            setPage(1);
            setEngaged((e) => !e);
          }}
          sx={{ borderRadius: IOS.radius.round, textTransform: "none" }}
        >
          Clicked our emails
        </Button>
      </Box>
      {error && <Alert severity="error">{error}</Alert>}
      {!data && !error && <CircularProgress size={22} />}
      {data && !data.contacts.length && <Empty>No one matches. Import the Lead Bank under Connections.</Empty>}
      {data?.contacts.map((c) => (
        <ButtonBase
          key={c._id}
          component="div"
          role="button"
          onClick={() => c.facilityId && setOpen(c.facilityId)}
          sx={{ display: "flex", width: "100%", textAlign: "left", gap: { xs: 1, md: 2 }, py: 1.1, px: 1, borderBottom: `1px solid ${IOS.hairline}`, alignItems: "center", "&:hover": { bgcolor: IOS.canvas }, flexWrap: { xs: "wrap", md: "nowrap" } }}
        >
          <Box sx={{ flex: "1 1 260px", minWidth: 0 }}>
            <Box sx={{ display: "flex", gap: 0.75, alignItems: "center" }}>
              <Typography sx={{ fontWeight: 700, fontSize: 14.5 }} noWrap>{c.name || c.email}</Typography>
              <RolePill role={c.role} />
            </Box>
            <Typography sx={{ fontSize: 12.5, color: IOS.secondary }} noWrap>
              {c.title || "–"}
              {/* Phones: where they work goes on this line instead of its own column */}
              <Box component="span" sx={{ display: { md: "none" } }}>{c.level === "group" ? " · Group level" : c.facilityName ? ` · ${c.facilityName}` : ""}</Box>
            </Typography>
          </Box>
          {c.phone && (
            <IconButton
              component="a"
              href={`tel:${c.phone}`}
              onClick={(e) => e.stopPropagation()}
              aria-label={`Call ${c.name || ""} ${c.phone}`}
              sx={{ display: { md: "none" }, color: "#fff", bgcolor: IOS.blue, width: 40, height: 40, flexShrink: 0, "&:hover": { bgcolor: IOS.blue } }}
            >
              <FiPhone size={17} />
            </IconButton>
          )}
          <Box sx={{ flex: "1 1 220px", minWidth: 0, display: { xs: "none", md: "block" } }}>
            <Typography sx={{ fontSize: 13.5 }} noWrap>{c.level === "group" ? <Box component="span" sx={{ color: "#FF2D55", fontWeight: 650 }}>Group level</Box> : c.facilityName || "–"}</Typography>
            <Typography sx={{ fontSize: 12.5, color: IOS.secondary }} noWrap>{c.group || ""}</Typography>
          </Box>
          <Box sx={{ flex: "1 1 220px", minWidth: 0, display: { xs: "none", md: "block" } }}>
            <Typography sx={{ fontSize: 13 }} noWrap>{c.email || c.phone || "–"}</Typography>
            {c.email && <ClickBadge signal={c.signal} />}
          </Box>
        </ButtonBase>
      ))}
      {data && data.contacts.length < data.total && (
        <Button onClick={() => setPage((p) => p + 1)} sx={{ mt: 1.5 }}>
          Show more ({n(data.total - data.contacts.length)} left)
        </Button>
      )}
      <FacilityDrawer id={open} onClose={() => setOpen(null)} onChanged={onChanged} />
    </Section>
  );
}
