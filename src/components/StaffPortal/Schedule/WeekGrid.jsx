import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Dialog,
  GlobalStyles,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  Tooltip,
  Typography,
} from "@mui/material";
import { FiPlus, FiPrinter, FiZap } from "react-icons/fi";
import { toast } from "react-toastify";
import api from "../../../config/api";
import { useAuth } from "../../../context/AuthContext";
import { getRoleDisplayName } from "../../../constants/industryRoles";
import SlotDrawer from "./SlotDrawer";
import AddNeedDialog from "./AddNeedDialog";
import { GRID, slotLabel, titleCase } from "./weekGridUtils";
import { IOS, roleColor, tint } from "../../../theme/ios";
import SectionPicker from "./SectionPicker";
import {
  emptySection,
  filterActive,
  filterAsSection,
  inSection,
  sectionBody,
  sectionChosen,
  sectionLabel,
  sectionOptions,
  withFilterOptions,
} from "./sectionUtils";
import ViewFilter from "./ViewFilter";
import useIndustry from "../../../hooks/useIndustry";

/**
 * The week, as needs vs people. Rows are shift + role (+ area), columns are
 * days. Each cell shows a colored pill per person on the shift and a dashed
 * "Open" pill per empty spot. Click a cell to fill it, change that day's
 * count or handle a call-out. Print puts this same grid on paper (landscape,
 * every name, the day header on each page).
 */

/** Print just the week grid, landscape, then put the page back. */
function printWeek() {
  const page = document.createElement("style");
  page.textContent = "@page { size: landscape; margin: 8mm; }";
  document.head.appendChild(page);
  document.body.classList.add("printing-week");
  const done = () => {
    document.body.classList.remove("printing-week");
    page.remove();
    window.removeEventListener("afterprint", done);
  };
  window.addEventListener("afterprint", done);
  window.print();
}

// The printout is rendered straight into <body>, outside the app's
// scrolling frame, so every row prints (not just what fits on screen).
const PRINT_STYLES = {
  "#week-print-root": { display: "none" },
  "@media print": {
    "body.printing-week > *:not(#week-print-root)": { display: "none !important" },
    "html:has(body.printing-week), body.printing-week": {
      background: "#fff !important",
      height: "auto !important",
      minHeight: "0 !important",
      overflow: "visible !important",
    },
    "body.printing-week #week-print-root": { display: "block", fontFamily: "Helvetica, Arial, sans-serif", padding: "0 2px", boxSizing: "border-box" },
    "body.printing-week #week-print-root *": { printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" },
  },
};

const weekRange = (days) => {
  if (!days.length) return "";
  const first = keyToDate(days[0]);
  const last = keyToDate(days[days.length - 1]);
  const opts = { month: "short", day: "numeric" };
  return `${first.toLocaleDateString(undefined, opts)} – ${last.toLocaleDateString(undefined, { ...opts, year: "numeric" })}`;
};

const keyToDate = (key) => {
  const [y, m, d] = String(key).split("-").map(Number);
  return new Date(y, m - 1, d);
};

const todayKey = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const shortName = (name) => {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "Someone";
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0];
};

const pillBase = {
  display: "flex",
  alignItems: "center",
  gap: 0.75,
  minWidth: 0,
  height: 24,
  px: 0.75,
  borderRadius: IOS.radius.pill,
  fontSize: 12,
  fontWeight: 600,
  lineHeight: 1,
};

/** One person on the shift, as a calendar-style colored pill. */
function PersonPill({ schedule, color }) {
  const draft = schedule.state === "draft";
  // Didn't clock in: still shown on the shift, in red.
  const noShow = schedule.status === "no_show";
  const name = schedule.staffId?.name || "";
  return (
    <Box
      sx={{
        ...pillBase,
        bgcolor: noShow ? tint(IOS.red, 0.1) : tint(color, draft ? 0.08 : 0.15),
        color: noShow ? IOS.redText : IOS.ink,
        border: draft ? `1px dashed ${tint(color, 0.6)}` : "1px solid transparent",
      }}
      title={noShow ? `${name}: no-show (didn't clock in)` : draft ? `${name} (not sent yet)` : name}
    >
      <Box sx={{ width: 3, height: 14, borderRadius: 2, bgcolor: noShow ? IOS.red : color, flexShrink: 0 }} />
      <Box component="span" sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textDecoration: noShow ? "line-through" : "none" }}>
        {shortName(name)}
      </Box>
    </Box>
  );
}

function OpenPill({ count = 1 }) {
  return (
    <Box
      sx={{
        ...pillBase,
        color: IOS.orangeText,
        bgcolor: tint(IOS.orange, 0.06),
        border: `1px dashed ${tint(IOS.orange, 0.7)}`,
        justifyContent: "center",
      }}
    >
      {count > 1 ? `${count} open` : "Open"}
    </Box>
  );
}

function Cell({ row, people, callOuts, color, onOpen, onAdd, canEdit, isPast }) {
  if (!row) {
    return (
      <Box
        sx={{
          minHeight: 56,
          height: "100%",
          borderRadius: IOS.radius.cell,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          "& button": { opacity: 0 },
          "&:hover": { bgcolor: "rgba(0,0,0,0.02)" },
          "&:hover button, & button:focus-visible": { opacity: 1 },
        }}
      >
        {canEdit && !isPast && (
          <Tooltip title="Add a need on this day">
            <IconButton size="small" onClick={onAdd} sx={{ color: IOS.blue, bgcolor: tint(IOS.blue, 0.08) }} aria-label="Add a need on this day">
              <FiPlus size={14} />
            </IconButton>
          </Tooltip>
        )}
      </Box>
    );
  }
  const needed = row.requiredCount;
  const filled = row.assignedCount;
  // A spot that has ended can't be filled: show how short it was, not "Open".
  const ended = row.isPast ?? isPast;
  const noShows = people.filter((p) => p.status === "no_show").length;
  const short = Math.max(0, needed - filled);
  const open = ended ? 0 : short;
  const extra = Math.max(0, filled - needed);
  const MAX_PEOPLE = 4;
  const hidden = Math.max(0, people.length - MAX_PEOPLE);

  return (
    <Box
      component="button"
      type="button"
      onClick={onOpen}
      aria-label={`${filled} of ${needed} filled. Open to assign.`}
      sx={{
        all: "unset",
        boxSizing: "border-box",
        width: "100%",
        height: "100%",
        minHeight: 56,
        p: 0.75,
        borderRadius: IOS.radius.cell,
        cursor: "pointer",
        opacity: isPast ? 0.55 : 1,
        display: "flex",
        flexDirection: "column",
        gap: 0.5,
        transition: "background-color 120ms ease, box-shadow 120ms ease",
        "&:hover": { bgcolor: "rgba(0,0,0,0.03)" },
        "&:focus-visible": { boxShadow: `0 0 0 2px ${IOS.blue}` },
      }}
    >
      {people.slice(0, MAX_PEOPLE).map((s) => (
        <PersonPill key={s._id} schedule={s} color={color} />
      ))}
      {hidden > 0 && (
        <Typography sx={{ fontSize: 11, color: IOS.secondary, fontWeight: 600, pl: 0.5 }}>+{hidden} more</Typography>
      )}
      {open > 0 && (open <= 2 ? Array.from({ length: open }, (_, i) => <OpenPill key={`o${i}`} />) : <OpenPill count={open} />)}
      {(extra > 0 || callOuts > 0 || noShows > 0) && (
        <Box sx={{ display: "flex", gap: 0.5, flexWrap: "wrap" }}>
          {extra > 0 && (
            <Typography sx={{ fontSize: 11, fontWeight: 600, color: GRID.over, bgcolor: tint(IOS.purple, 0.1), px: 0.75, py: 0.25, borderRadius: "6px" }}>
              +{extra} extra
            </Typography>
          )}
          {noShows > 0 && (
            <Typography sx={{ fontSize: 11, fontWeight: 600, color: IOS.redText, bgcolor: tint(IOS.red, 0.1), px: 0.75, py: 0.25, borderRadius: "6px" }}>
              {noShows} no-show
            </Typography>
          )}
          {callOuts > 0 && (
            <Typography sx={{ fontSize: 11, fontWeight: 600, color: IOS.redText, bgcolor: tint(IOS.red, 0.1), px: 0.75, py: 0.25, borderRadius: "6px" }}>
              {callOuts} called out
            </Typography>
          )}
        </Box>
      )}
      {ended && short > 0 && (
        <Typography sx={{ fontSize: 11, color: IOS.secondary, fontWeight: 600, pl: 0.5 }}>{short} short</Typography>
      )}
      {needed === 0 && filled === 0 && (
        <Typography sx={{ fontSize: 11, color: IOS.tertiary, pl: 0.5 }}>None needed</Typography>
      )}
    </Box>
  );
}

export default function WeekGrid({ week, onChanged, onCallOut, filter, onFilterChange }) {
  const { facilityPreferences, can, tenant } = useAuth();
  const canEdit = can("schedule.manage");
  const [openRowId, setOpenRowId] = useState(null);
  const [addFor, setAddFor] = useState(null); // { date, shiftType, shiftTag, role, unitArea } | {}
  // Bid workspaces get their roster from bids, so there's no auto-fill.
  const { byBid } = useIndustry();
  const [autoFillOpen, setAutoFillOpen] = useState(false);
  const [autoFilling, setAutoFilling] = useState(false);
  // "Fill all" or "Fill a section", and keep last week's people (on by default).
  const [fillSection, setFillSection] = useState(emptySection);
  const [keepLastWeek, setKeepLastWeek] = useState(true);

  const data = week?.data;
  const weekStart = week?.weekStart;
  const days = data?.days || [];
  const today = todayKey();

  const { lines, byKey, peopleByCoverage, callOutsByCoverage, calledOutByCoverage } = useMemo(() => {
    const coverage = data?.coverage || [];
    const lineMap = new Map();
    const map = new Map();
    for (const row of coverage) {
      // Older coverage may lack shiftType/shiftTag; group those by their time.
      const timeKey = row.shiftType ? "" : `${new Date(row.startTime).getHours()}:${new Date(row.startTime).getMinutes()}`;
      const lineKey = [row.shiftType || "", row.shiftTag || timeKey, row.role || "", row.unitArea || ""].join("|");
      if (!lineMap.has(lineKey)) {
        const label = slotLabel(facilityPreferences, row.shiftType, row.shiftTag, row);
        lineMap.set(lineKey, {
          key: lineKey,
          shiftType: row.shiftType,
          shiftTag: row.shiftTag,
          role: row.role,
          unitArea: row.unitArea || null,
          certs: new Set(),
          label,
          sortStart: row.startTime ? new Date(row.startTime).getUTCHours() * 60 + new Date(row.startTime).getUTCMinutes() : 0,
        });
      }
      (row.requiredCertificationTags || []).forEach((c) => lineMap.get(lineKey).certs.add(c));
      map.set(`${lineKey}|${row.dateKey}`, row);
    }
    const people = new Map();
    const outs = new Map();
    const outPeople = new Map();
    for (const s of data?.schedules || []) {
      if (!s.coverageId) continue;
      const id = String(s.coverageId);
      if (s.status === "call_out") {
        outs.set(id, (outs.get(id) || 0) + 1);
        if (!outPeople.has(id)) outPeople.set(id, []);
        outPeople.get(id).push(s);
      } else {
        if (!people.has(id)) people.set(id, []);
        people.get(id).push(s);
      }
    }
    const sorted = [...lineMap.values()].sort(
      (a, b) =>
        String(a.label.start || "").localeCompare(String(b.label.start || "")) ||
        String(a.shiftType || "").localeCompare(String(b.shiftType || "")) ||
        String(a.role || "").localeCompare(String(b.role || "")) ||
        String(a.unitArea || "").localeCompare(String(b.unitArea || "")),
    );
    return { lines: sorted, byKey: map, peopleByCoverage: people, callOutsByCoverage: outs, calledOutByCoverage: outPeople };
  }, [data, facilityPreferences]);

  // Only the roles / areas this scheduler chose to see.
  const filtered = filterActive(filter);
  const shownLines = useMemo(() => {
    const section = filterAsSection(filter);
    return lines.filter((line) => inSection(line, section));
  }, [lines, filter]);

  const dayTotals = useMemo(
    () =>
      days.map((day) => {
        let needed = 0;
        let filled = 0;
        let open = 0;
        for (const line of shownLines) {
          const row = byKey.get(`${line.key}|${day}`);
          if (!row) continue;
          needed += row.requiredCount;
          filled += Math.min(row.assignedCount, row.requiredCount);
          // Only spots that haven't ended can still be filled.
          if (!(row.isPast ?? day < today)) open += Math.max(0, row.requiredCount - row.assignedCount);
        }
        return { needed, filled, open };
      }),
    [days, shownLines, byKey, today],
  );

  const openRow = openRowId ? (data?.coverage || []).find((c) => c._id === openRowId) : null;

  if (!data) {
    return (
      <Box sx={{ py: 8, textAlign: "center", color: GRID.muted }}>
        <Typography>Loading the week…</Typography>
      </Box>
    );
  }

  // Group lines under their shift for a quiet section header.
  const groups = [];
  for (const line of shownLines) {
    const groupKey = `${line.shiftType || ""}|${line.shiftType ? line.shiftTag : line.label.time}`;
    const last = groups[groups.length - 1];
    if (last && last.key === groupKey) last.lines.push(line);
    else groups.push({ key: groupKey, label: line.label, lines: [line] });
  }

  const columns = `minmax(180px, 1.15fr) repeat(${days.length || 7}, minmax(112px, 1fr))`;
  const roleList = facilityPreferences?.roleFamilies || [];
  const totalOpen = dayTotals.reduce((sum, t) => sum + t.open, 0);
  // Auto-fill can still fill everything, so count all open spots for it.
  const fillableOpen = (data?.coverage || [])
    .filter((row) => !(row.isPast ?? row.dateKey < today))
    .reduce((sum, row) => sum + Math.max(0, row.requiredCount - row.assignedCount), 0);
  const fillOptions = sectionOptions(data);
  const filterOptions = withFilterOptions(fillOptions, filter);
  // Open spots the chosen section would fill (today onward).
  const sectionOpen = (data?.coverage || [])
    .filter((row) => !(row.isPast ?? row.dateKey < today) && inSection(row, fillSection))
    .reduce((sum, row) => sum + Math.max(0, row.requiredCount - row.assignedCount), 0);
  const isPublished = data?.week?.status === "published";

  const runAutoFill = async () => {
    setAutoFilling(true);
    try {
      const res = await api.post(`/weeks/${weekStart}/auto-fill`, { ...sectionBody(fillSection), keepLastWeek });
      const { filled = 0, stillOpen = 0, keptFromLastWeek = 0 } = res.data || {};
      setFillSection(emptySection);
      setAutoFillOpen(false);
      if (!filled) {
        toast.info(stillOpen ? "Nobody available for the open slots. Try the slot panel to see why." : "Nothing open to fill.");
      } else {
        const parts = [`Filled ${filled} slot${filled === 1 ? "" : "s"}${keptFromLastWeek ? ` (${keptFromLastWeek} same as last week)` : ""}`];
        parts.push(isPublished ? "not sent yet (press Send changes)" : "not sent yet");
        if (stillOpen) parts.push(`${stillOpen} still open`);
        toast.success(`${parts.join(", ")}.`);
      }
      onChanged?.();
    } catch (err) {
      setAutoFillOpen(false);
      // 402 (plan) opens the upgrade dialog on its own.
      if (err?.response?.status !== 402) toast.error(err?.response?.data?.message || "Couldn't auto-fill");
    } finally {
      setAutoFilling(false);
    }
  };

  return (
    <Box sx={{ mt: 2 }}>
      <GlobalStyles styles={PRINT_STYLES} />
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1.5, gap: 2, flexWrap: "wrap" }}>
        <Box sx={{ display: "flex", gap: 2, alignItems: "center", flexWrap: "wrap" }}>
          {onFilterChange && (
            <ViewFilter
              value={filter || { roles: [], areas: [] }}
              onChange={onFilterChange}
              options={filterOptions}
              shownText={`${shownLines.length} of ${lines.length} rows`}
            />
          )}
          <Legend kind="person" label="On shift" />
          <Legend kind="draft" label="Not sent yet" />
          <Legend kind="open" label="Open" />
        </Box>
        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
          <Button
            size="small"
            startIcon={<FiPrinter />}
            disabled={!shownLines.length}
            onClick={printWeek}
            sx={{ borderRadius: "10px", px: 1.5, color: IOS.ink, bgcolor: IOS.fill, "&:hover": { bgcolor: tint(IOS.ink, 0.08) } }}
          >
            Print week
          </Button>
          {canEdit && (
          <>
          {!byBid && (
          <Button
            size="small"
            startIcon={<FiZap />}
            disabled={fillableOpen === 0}
            onClick={() => {
              // Start from what this scheduler is looking at.
              setFillSection(filterAsSection(filter));
              setAutoFillOpen(true);
            }}
            sx={{ borderRadius: "10px", px: 1.5, color: "#fff", bgcolor: IOS.blue, "&:hover": { bgcolor: "#0066DB" }, "&.Mui-disabled": { bgcolor: IOS.fill, color: IOS.tertiary } }}
          >
            Auto-fill open slots
          </Button>
          )}
          <Button
            size="small"
            startIcon={<FiPlus />}
            onClick={() => setAddFor({})}
            sx={{ borderRadius: "10px", px: 1.5, color: IOS.blue, bgcolor: tint(IOS.blue, 0.1), "&:hover": { bgcolor: tint(IOS.blue, 0.16) } }}
          >
            Add a one-off need
          </Button>
          </>
          )}
        </Box>
      </Box>

      <Box
                sx={{
          overflowX: "auto",
          borderRadius: IOS.radius.card,
          bgcolor: IOS.surface,
          boxShadow: IOS.shadow,
          border: `1px solid ${IOS.hairline}`,
        }}
      >
        <Box sx={{ minWidth: 960 }}>
          {/* Day header */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: columns,
              borderBottom: `1px solid ${IOS.separator}`,
              bgcolor: "rgba(255,255,255,0.92)",
              backdropFilter: "saturate(180%) blur(20px)",
              position: "sticky",
              top: 0,
              zIndex: 1,
            }}
          >
            <Box sx={{ px: 2, py: 1.5, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
              <Typography sx={{ fontSize: 12, color: IOS.secondary, fontWeight: 600 }}>{filtered ? "Shown" : "This week"}</Typography>
              <Typography sx={{ fontSize: 13, fontWeight: 600, color: totalOpen > 0 ? IOS.orangeText : IOS.greenText }}>
                {totalOpen > 0 ? `${totalOpen} open spot${totalOpen === 1 ? "" : "s"}` : "Everything filled"}
              </Typography>
            </Box>
            {days.map((day, i) => {
              const date = keyToDate(day);
              const isToday = day === today;
              const t = dayTotals[i];
              const open = t.open;
              const dayShort = t.needed - t.filled;
              return (
                <Box key={day} sx={{ px: 1.25, py: 1.25, textAlign: "left" }}>
                  <Typography
                    sx={{
                      fontSize: 11,
                      letterSpacing: "0.06em",
                      textTransform: "uppercase",
                      color: isToday ? IOS.red : IOS.secondary,
                      fontWeight: 600,
                    }}
                  >
                    {date.toLocaleDateString(undefined, { weekday: "short" })}
                  </Typography>
                  <Box
                    sx={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      minWidth: 32,
                      height: 32,
                      mt: 0.25,
                      ml: isToday ? -0.5 : 0,
                      px: isToday ? 0.5 : 0,
                      borderRadius: IOS.radius.round,
                      bgcolor: isToday ? IOS.red : "transparent",
                      color: isToday ? "#fff" : IOS.ink,
                      fontSize: 22,
                      fontWeight: isToday ? 700 : 400,
                      letterSpacing: "-0.02em",
                    }}
                  >
                    {date.getDate()}
                  </Box>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: 0.25 }}>
                    <Box
                      sx={{
                        width: 6,
                        height: 6,
                        borderRadius: "50%",
                        bgcolor: t.needed === 0 ? IOS.tertiary : open > 0 ? IOS.orange : dayShort > 0 ? IOS.tertiary : IOS.green,
                      }}
                    />
                    <Typography sx={{ fontSize: 11, color: t.needed === 0 ? IOS.tertiary : open > 0 ? IOS.orangeText : dayShort > 0 ? IOS.secondary : IOS.greenText, fontWeight: 600 }}>
                      {t.needed === 0 ? "No needs" : open > 0 ? `${open} open` : dayShort > 0 ? `${dayShort} short` : "Filled"}
                    </Typography>
                  </Box>
                </Box>
              );
            })}
          </Box>

          {lines.length > 0 && shownLines.length === 0 && (
            <Box sx={{ p: 5, textAlign: "center" }}>
              <Typography sx={{ color: IOS.ink, fontWeight: 600 }}>Nothing this week matches your filter.</Typography>
              <Button onClick={() => onFilterChange?.({ roles: [], areas: [] })} sx={{ mt: 1, borderRadius: "10px" }}>
                Show everything
              </Button>
            </Box>
          )}

          {lines.length === 0 && (
            <Box sx={{ p: 5, textAlign: "center" }}>
              <Typography sx={{ color: IOS.ink, fontWeight: 600 }}>No needs this week yet.</Typography>
              <Typography sx={{ color: IOS.secondary }}>
                Set up Weekly Needs and every new week fills in on its own, or add a one-off need.
              </Typography>
            </Box>
          )}

          {groups.map((group, gi) => (
            <Box key={group.key}>
              <Box
                sx={{
                  px: 2,
                  py: 0.75,
                  display: "flex",
                  gap: 1,
                  alignItems: "baseline",
                  bgcolor: IOS.canvas,
                  borderTop: gi === 0 ? "none" : `1px solid ${IOS.separator}`,
                  borderBottom: `1px solid ${IOS.hairline}`,
                }}
              >
                <Typography sx={{ fontWeight: 700, color: IOS.ink, fontSize: 13 }}>{group.label.name}</Typography>
                <Typography sx={{ color: IOS.secondary, fontSize: 12, fontVariantNumeric: "tabular-nums" }}>{group.label.time}</Typography>
              </Box>
              {group.lines.map((line, li) => {
                const color = roleColor(line.role, roleList);
                return (
                  <Box
                    key={line.key}
                    sx={{
                      display: "grid",
                      gridTemplateColumns: columns,
                      alignItems: "stretch",
                      borderTop: li === 0 ? "none" : `1px solid ${IOS.hairline}`,
                    }}
                  >
                    <Box sx={{ px: 2, py: 1.25, display: "flex", gap: 1.25, alignItems: "flex-start" }}>
                      <Box sx={{ width: 4, alignSelf: "stretch", minHeight: 20, borderRadius: 4, bgcolor: color, flexShrink: 0 }} />
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 600, color: IOS.ink, fontSize: 14, lineHeight: 1.3 }}>
                          {getRoleDisplayName(line.role)}
                        </Typography>
                        {(line.unitArea || line.certs.size > 0) && (
                          <Box sx={{ display: "flex", gap: 0.5, flexWrap: "wrap", mt: 0.5 }}>
                            {line.unitArea && <Tag color={IOS.blue}>{titleCase(line.unitArea)}</Tag>}
                            {[...line.certs].map((c) => (
                              <Tag key={c} color={IOS.purple}>
                                {titleCase(c)}
                              </Tag>
                            ))}
                          </Box>
                        )}
                      </Box>
                    </Box>
                    {days.map((day) => {
                      const row = byKey.get(`${line.key}|${day}`);
                      return (
                        <Box key={day} sx={{ p: 0.5, borderLeft: `1px solid ${IOS.hairline}` }}>
                          <Cell
                            row={row}
                            color={color}
                            people={row ? peopleByCoverage.get(String(row._id)) || [] : []}
                            callOuts={row ? callOutsByCoverage.get(String(row._id)) || 0 : 0}
                            canEdit={canEdit}
                            isPast={day < today}
                            onOpen={() => setOpenRowId(row._id)}
                            onAdd={() =>
                              setAddFor({
                                date: day,
                                shiftType: line.shiftType,
                                shiftTag: line.shiftTag,
                                role: line.role,
                                unitArea: line.unitArea,
                              })
                            }
                          />
                        </Box>
                      );
                    })}
                  </Box>
                );
              })}
            </Box>
          ))}
        </Box>
      </Box>

      {createPortal(
        <div id="week-print-root">
          <div style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 16, fontWeight: 700, color: IOS.ink }}>
              {tenant?.branding?.displayName || tenant?.name || "Schedule"} · Week of {weekRange(days)}
            </div>
            <div style={{ fontSize: 10, color: IOS.secondary }}>
              {isPublished ? "Published" : "Not published yet"}
              {filtered ? ` · Shown: ${shownLines.length} of ${lines.length} rows` : ""} · Dashed = not sent yet · Orange = open · Printed{" "}
              {new Date().toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
            </div>
          </div>
          <PrintTable
            days={days}
            groups={groups}
            byKey={byKey}
            dayTotals={dayTotals}
            peopleByCoverage={peopleByCoverage}
            callOutsByCoverage={callOutsByCoverage}
            roleList={roleList}
            today={today}
          />
        </div>,
        document.body,
      )}

      <SlotDrawer
        open={Boolean(openRow)}
        row={openRow}
        weekStart={weekStart}
        weekPublished={data?.week?.status === "published"}
        callOuts={openRow ? callOutsByCoverage.get(String(openRow._id)) || 0 : 0}
        people={openRow ? peopleByCoverage.get(String(openRow._id)) || [] : []}
        calledOut={openRow ? calledOutByCoverage.get(String(openRow._id)) || [] : []}
        canEdit={canEdit}
        onClose={() => setOpenRowId(null)}
        onChanged={onChanged}
        onCallOut={onCallOut}
      />

      <Dialog open={autoFillOpen} onClose={() => !autoFilling && setAutoFillOpen(false)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: "16px" } }}>
        <DialogTitle sx={{ fontWeight: 700 }}>
          {fillSection.mode === "section" && sectionChosen(fillSection)
            ? `Auto-fill ${sectionLabel(fillSection, fillOptions)}: ${sectionOpen} open slot${sectionOpen === 1 ? "" : "s"}?`
            : `Auto-fill ${fillableOpen} open slot${fillableOpen === 1 ? "" : "s"}?`}
        </DialogTitle>
        <DialogContent>
          {(fillOptions.roles.length > 1 || fillOptions.areas.length > 0) && (
            <Box sx={{ mb: 2 }}>
              <SectionPicker value={fillSection} onChange={setFillSection} options={fillOptions} allLabel="All open slots" />
            </Box>
          )}
          <FormControlLabel
            sx={{ mb: 1, alignItems: "flex-start", "& .MuiCheckbox-root": { pt: 0.25 } }}
            control={<Checkbox checked={keepLastWeek} onChange={(e) => setKeepLastWeek(e.target.checked)} />}
            label={
              <Box>
                <Typography sx={{ fontWeight: 600, color: IOS.ink }}>Keep last week's people</Typography>
                <Typography sx={{ fontSize: 13, color: IOS.secondary }}>
                  Whoever worked the same shift on the same day last week gets it again, if they still can (not on time off, no
                  overtime). Everything else is filled fairly.
                </Typography>
              </Box>
            }
          />
          <Typography sx={{ color: IOS.secondary, lineHeight: 1.6, fontSize: 14 }}>
            Right role, area and certifications, nobody on time off or double-booked.
          </Typography>
          <Typography sx={{ color: IOS.ink, lineHeight: 1.6, mt: 1, fontSize: 14 }}>
            {isPublished
              ? "This week is already published. They'll show as Not sent yet; press Send changes when you're ready and only the people affected get a message."
              : "They'll show as Not sent yet. Nobody is told until you publish the week, and you can change anyone first."}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setAutoFillOpen(false)} disabled={autoFilling} sx={{ borderRadius: "10px" }}>
            Cancel
          </Button>
          <Button
            onClick={runAutoFill}
            disabled={autoFilling || !sectionChosen(fillSection) || (fillSection.mode === "section" && sectionOpen === 0)}
            startIcon={autoFilling ? <CircularProgress size={14} color="inherit" /> : <FiZap />}
            sx={{ borderRadius: "10px", px: 2, color: "#fff", bgcolor: IOS.blue, "&:hover": { bgcolor: "#0066DB" } }}
          >
            {autoFilling ? "Filling…" : "Auto-fill"}
          </Button>
        </DialogActions>
      </Dialog>

      <AddNeedDialog
        open={Boolean(addFor)}
        initial={addFor || {}}
        weekStart={weekStart}
        days={days}
        onClose={() => setAddFor(null)}
        onAdded={() => {
          setAddFor(null);
          onChanged?.();
        }}
      />
    </Box>
  );
}

/**
 * The same week as a plain table, for paper only: the day header repeats
 * on every page and a row never splits across pages.
 */
function PrintTable({ days, groups, byKey, dayTotals, peopleByCoverage, callOutsByCoverage, roleList, today }) {
  const border = `1px solid ${IOS.separator}`;
  const th = { border, padding: "4px 6px", textAlign: "left", verticalAlign: "bottom", fontWeight: 600, fontSize: 11, color: IOS.ink, background: IOS.canvas };
  const td = { border, padding: 3, verticalAlign: "top" };
  return (
    <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
      <colgroup>
        <col style={{ width: "13%" }} />
        {days.map((d) => (
          <col key={d} />
        ))}
      </colgroup>
      <thead style={{ display: "table-header-group" }}>
        <tr>
          <th style={th}>Shift / role</th>
          {days.map((day, i) => {
            const t = dayTotals[i];
            const open = t?.open || 0;
            return (
              <th key={day} style={th}>
                <div style={{ textTransform: "uppercase", letterSpacing: "0.05em", color: IOS.secondary, fontSize: 10 }}>
                  {keyToDate(day).toLocaleDateString(undefined, { weekday: "short" })}
                </div>
                <div style={{ fontSize: 15, fontWeight: 600 }}>{keyToDate(day).getDate()}</div>
                <div style={{ fontSize: 10, color: open ? IOS.orangeText : IOS.greenText }}>
                  {t?.needed ? (open ? `${open} open` : "Filled") : "No needs"}
                </div>
              </th>
            );
          })}
        </tr>
      </thead>
      {groups.map((group) => (
        <tbody key={group.key}>
          {group.lines.map((line, li) => {
            const color = roleColor(line.role, roleList);
            return (
              <tr key={line.key} style={{ breakInside: "avoid", pageBreakInside: "avoid" }}>
                <td style={{ ...td, padding: "4px 6px", borderLeft: `4px solid ${color}` }}>
                  {/* Every row names its shift, so a row at the top of a page still makes sense. */}
                  <div style={{ fontSize: 10, color: IOS.secondary, fontWeight: li === 0 ? 700 : 500, marginBottom: 2 }}>
                    {group.label.name} {group.label.time}
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: IOS.ink }}>{getRoleDisplayName(line.role)}</div>
                  {(line.unitArea || line.certs.size > 0) && (
                    <div style={{ fontSize: 10, color: IOS.secondary }}>
                      {[line.unitArea && titleCase(line.unitArea), ...[...line.certs].map(titleCase)].filter(Boolean).join(" · ")}
                    </div>
                  )}
                </td>
                {days.map((day) => {
                  const row = byKey.get(`${line.key}|${day}`);
                  return (
                    <td key={day} style={td}>
                      {row && (
                        <PrintCell
                          row={row}
                          color={color}
                          people={peopleByCoverage.get(String(row._id)) || []}
                          callOuts={callOutsByCoverage.get(String(row._id)) || 0}
                          isPast={day < today}
                        />
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      ))}
    </table>
  );
}

/** One cell on paper: every name in full (no "…"), open spots, call-outs. */
function PrintCell({ row, people, callOuts, color, isPast }) {
  const ended = row.isPast ?? isPast;
  const short = Math.max(0, row.requiredCount - row.assignedCount);
  const open = ended ? 0 : short;
  const extra = Math.max(0, row.assignedCount - row.requiredCount);
  const chip = { fontSize: 10, lineHeight: "13px", padding: "1px 4px", borderRadius: 4, marginBottom: 2, wordBreak: "break-word" };
  return (
    <div>
      {people.map((s) => {
        const draft = s.state === "draft";
        const noShow = s.status === "no_show";
        return (
          <div
            key={s._id}
            style={{
              ...chip,
              color: noShow ? IOS.redText : IOS.ink,
              background: noShow ? tint(IOS.red, 0.1) : tint(color, draft ? 0.06 : 0.14),
              borderLeft: `3px solid ${noShow ? IOS.red : color}`,
              outline: draft ? `1px dashed ${tint(color, 0.7)}` : "none",
              outlineOffset: -1,
              textDecoration: noShow ? "line-through" : "none",
            }}
          >
            {shortName(s.staffId?.name)}
          </div>
        );
      })}
      {open > 0 && (
        <div style={{ ...chip, color: IOS.orangeText, background: tint(IOS.orange, 0.06), border: `1px dashed ${tint(IOS.orange, 0.7)}`, textAlign: "center" }}>
          {open > 1 ? `${open} open` : "Open"}
        </div>
      )}
      {(ended && short > 0) || extra > 0 || callOuts > 0 ? (
        <div style={{ fontSize: 9, color: IOS.secondary }}>
          {[ended && short > 0 ? `${short} short` : "", extra > 0 ? `+${extra} extra` : "", callOuts > 0 ? `${callOuts} called out` : ""].filter(Boolean).join(" · ")}
        </div>
      ) : null}
      {row.requiredCount === 0 && people.length === 0 && <div style={{ fontSize: 9, color: IOS.tertiary }}>None needed</div>}
    </div>
  );
}

function Tag({ color, children }) {
  return (
    <Box
      component="span"
      sx={{
        fontSize: 11,
        fontWeight: 600,
        lineHeight: "18px",
        px: 0.75,
        borderRadius: "6px",
        bgcolor: tint(color, 0.1),
        color: color === IOS.purple ? "#8944AB" : "#0062CC",
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </Box>
  );
}

function Legend({ kind, label }) {
  const swatch =
    kind === "open"
      ? { border: `1px dashed ${tint(IOS.orange, 0.7)}`, bgcolor: tint(IOS.orange, 0.06) }
      : kind === "draft"
        ? { border: `1px dashed ${tint(IOS.blue, 0.6)}`, bgcolor: tint(IOS.blue, 0.08) }
        : { border: "1px solid transparent", bgcolor: tint(IOS.blue, 0.15) };
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
      <Box sx={{ width: 18, height: 12, borderRadius: "4px", ...swatch }} />
      <Typography sx={{ fontSize: 12, color: IOS.secondary }}>{label}</Typography>
    </Box>
  );
}
