import { useEffect, useState } from "react";
import { Alert, Box, Button, CircularProgress, Dialog, DialogContent, GlobalStyles, IconButton, MenuItem, TextField, Typography } from "@mui/material";
import { FiCopy, FiPrinter, FiX } from "react-icons/fi";
import { toast } from "react-toastify";
import api from "./hqApi";
import { IOS, tint } from "../../theme/ios";
import { errorText } from "./hqFormat";

const usd = (n) => `$${(Math.round((Number(n) || 0) / 100) * 100).toLocaleString("en-US")}`;
const STAGE = (s) => String(s || "not started").replace(/_/g, " ");

function Stat({ label, value, note, tone }) {
  return (
    <Box sx={{ p: 1.75, borderRadius: "14px", bgcolor: IOS.surface, border: `1px solid ${IOS.hairline}`, breakInside: "avoid" }}>
      <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: IOS.secondary }}>{label}</Typography>
      <Typography sx={{ fontSize: 26, fontWeight: 800, letterSpacing: "-0.02em", color: tone || IOS.ink, fontVariantNumeric: "tabular-nums" }}>{value}</Typography>
      {note && <Typography sx={{ fontSize: 12.5, color: IOS.secondary }}>{note}</Typography>}
    </Box>
  );
}

/**
 * The group growth report: the group's buildings on WiserShifts in their own
 * numbers, what to say, and the rest of the group. Prints as a clean page to
 * take to the group's leadership.
 */
export default function HqGrowthReport({ groupId, name, onClose, onOpenFacility }) {
  const [weeks, setWeeks] = useState(8);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    api
      .get(`/hq/groups/${groupId}/growth-report`, { params: { weeks } })
      .then((res) => live && (setData(res.data), setError("")))
      .catch((err) => live && setError(errorText(err, "Couldn't build the report")));
    return () => {
      live = false;
    };
  }, [groupId, weeks]);

  const points = (data?.using || []).flatMap((b) => b.points);
  const copyPoints = async () => {
    try {
      await navigator.clipboard.writeText(points.map((p) => `• ${p}`).join("\n"));
      toast.success("Talking points copied");
    } catch {
      toast.error("Couldn't copy");
    }
  };

  return (
    <Dialog open fullScreen onClose={onClose} PaperProps={{ sx: { bgcolor: IOS.canvas } }}>
      <GlobalStyles
        styles={{
          "@media print": {
            "#root": { display: "none !important" },
            ".MuiDialog-container, .MuiDialog-paper": { position: "static !important", overflow: "visible !important", height: "auto !important" },
            ".MuiBackdrop-root, [data-report-chrome]": { display: "none !important" },
            body: { background: "#fff !important" },
          },
        }}
      />
      <DialogContent sx={{ maxWidth: 1000, mx: "auto", width: "100%", py: 3 }}>
        <Box data-report-chrome sx={{ display: "flex", gap: 1, alignItems: "center", mb: 2, flexWrap: "wrap" }}>
          <TextField select size="small" label="Period" value={weeks} onChange={(e) => {
              setData(null);
              setWeeks(Number(e.target.value));
            }} sx={{ width: 150, bgcolor: IOS.surface }}>
            {[4, 8, 12, 26].map((w) => (
              <MenuItem key={w} value={w}>
                Last {w} weeks
              </MenuItem>
            ))}
          </TextField>
          <Button variant="outlined" startIcon={<FiCopy />} disabled={!points.length} onClick={copyPoints} sx={{ borderRadius: IOS.radius.round }}>
            Copy talking points
          </Button>
          <Button variant="outlined" startIcon={<FiPrinter />} disabled={!data} onClick={() => window.print()} sx={{ borderRadius: IOS.radius.round }}>
            Print or save as PDF
          </Button>
          <Box sx={{ flex: 1 }} />
          <IconButton onClick={onClose} aria-label="Close">
            <FiX />
          </IconButton>
        </Box>

        <Typography sx={{ fontSize: 12, fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase", color: IOS.blue }}>Growth report</Typography>
        <Typography component="h1" sx={{ fontSize: { xs: 26, md: 34 }, fontWeight: 900, letterSpacing: "-0.03em" }}>
          {data?.group.name || name}: what WiserShifts has done so far
        </Typography>
        <Typography sx={{ color: IOS.secondary, mb: 2.5 }}>
          From WiserShifts' own records, last {weeks} weeks{data ? ` · as of ${new Date(data.generatedAt).toLocaleDateString()}` : ""}. Totals only, no staff names.
        </Typography>

        {error && <Alert severity="error">{error}</Alert>}
        {!data && !error && <CircularProgress size={22} />}
        {data && !data.using.length && (
          <Alert severity="info">None of {data.group.name}'s buildings in HQ is linked to a WiserShifts workspace yet, so there are no numbers to show. Link the building that uses it (open it in HQ) and come back.</Alert>
        )}

        {data?.using.map((b) => {
          const s = b.since;
          const better = (x, lowerIsBetter = true) => (x && x.first !== null && x.last !== null && (lowerIsBetter ? x.last < x.first : x.last > x.first) ? IOS.greenText : undefined);
          const absences = s ? { first: Math.round((s.callOuts.first + s.noShows.first) * 10) / 10, last: Math.round((s.callOuts.last + s.noShows.last) * 10) / 10 } : null;
          return (
            <Box key={b.facilityId} sx={{ mb: 3 }}>
              <Typography sx={{ fontWeight: 800, fontSize: 19, mb: 0.25 }}>
                {b.name}
                <Box component="span" sx={{ fontWeight: 500, fontSize: 14, color: IOS.secondary }}>
                  {" "}
                  {[b.city, b.weeksLive !== null ? `on WiserShifts ${b.weeksLive} weeks` : "", b.team?.people ? `${b.team.people} staff` : ""].filter(Boolean).join(" · ")}
                </Box>
              </Typography>

              {s && (
                <>
                  <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: IOS.secondary, mt: 1.25 }}>Since they started: their first month on WiserShifts vs the last month</Typography>
                  <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, 1fr)" }, gap: 1.25, mt: 0.75 }}>
                    <Stat label="Overtime a week" value={`${s.overtime.first} → ${s.overtime.last} h`} tone={better(s.overtime)} />
                    <Stat label="Shifts covered" value={s.coverage.first !== null ? `${s.coverage.first}% → ${s.coverage.last}%` : "–"} note={s.coverage.first === null ? "Staffing needs aren't set" : "of the hours they need"} tone={better(s.coverage, false)} />
                    <Stat label="Call-outs and no-shows a week" value={`${absences.first} → ${absences.last}`} tone={better(absences)} />
                    <Stat
                      label="Overtime premium saved (estimate)"
                      value={b.estimate.overtimePremiumYear ? `${usd(b.estimate.overtimePremiumYear)}/yr` : "–"}
                      note={b.estimate.overtimePremiumYear ? `${b.estimate.overtimeHoursDrop} fewer hours a week × the half-time premium at $${b.estimate.pay}/h${b.estimate.payFromWorkspace ? "" : " (assumed)"}` : "Overtime hasn't come down"}
                      tone={b.estimate.overtimePremiumYear ? IOS.greenText : undefined}
                    />
                  </Box>
                </>
              )}

              <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: IOS.secondary, mt: 1.5 }}>How they run it today (last {data.weeks} weeks)</Typography>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, 1fr)" }, gap: 1.25, mt: 0.75 }}>
                <Stat label="Schedules go out" value={b.scheduling.leadDays !== null ? `${b.scheduling.leadDays} days ahead` : "–"} note={b.scheduling.weeksPublished ? `${b.scheduling.weeksPublished} weeks published` : "No published weeks in this period"} />
                <Stat label="Hours scheduled a week" value={b.scheduling.hoursPerWeek !== null ? b.scheduling.hoursPerWeek.toLocaleString() : "–"} note={b.scheduling.coverage !== null ? `${b.scheduling.coverage}% of what they need` : ""} />
                {b.departmentsOn?.people ? (
                  <Stat label="Staff using it" value={`${b.departmentsOn.seenThisWeek} of ${b.departmentsOn.people}`} note="in the departments on it, opened it this week" />
                ) : (
                  <Stat label="Staff using it" value={b.team?.people ? `${b.team.seenThisWeek} of ${b.team.people}` : "–"} note="opened WiserShifts this week" />
                )}
                <Stat label="Handled in the app" value={b.handled.timeOff + b.handled.swaps} note={`${b.handled.timeOff} time-off requests · ${b.handled.swaps} swaps`} />
              </Box>

              {b.departments?.length > 0 && (
                <Box sx={{ mt: 1.25, p: 1.75, borderRadius: "14px", bgcolor: IOS.surface, border: `1px solid ${IOS.hairline}`, breakInside: "avoid" }}>
                  <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: IOS.secondary, mb: 0.75 }}>By department</Typography>
                  <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", "& td, & th": { py: 0.6, pr: 1.5, textAlign: "left", fontSize: 14, borderTop: `1px solid ${IOS.hairline}` }, "& th": { fontSize: 12, color: IOS.secondary, borderTop: 0 } }}>
                    <thead>
                      <tr>
                        <th>Department</th>
                        <th>On WiserShifts</th>
                        <th>People</th>
                        <th>Hours a week</th>
                        <th>Opened it this week</th>
                        <th data-report-chrome>Can't get texts</th>
                      </tr>
                    </thead>
                    <tbody>
                      {b.departments
                        .filter((d) => d.name !== "No role set")
                        .map((d) => (
                          <tr key={d.name}>
                            <td>
                              <b>{d.name}</b>
                              <Box component="span" sx={{ color: IOS.secondary, fontSize: 12.5 }}> {d.roles.slice(0, 3).join(", ")}</Box>
                            </td>
                            <td style={{ color: d.onWiserShifts ? IOS.greenText : IOS.secondary, fontWeight: 650 }}>{d.onWiserShifts ? "Scheduling" : "Not yet"}</td>
                            <td>{d.people}</td>
                            <td>{d.onWiserShifts ? d.hoursPerWeek.toLocaleString() : "–"}</td>
                            <td>{d.seenThisWeek ? `${d.seenThisWeek} of ${d.people}` : "–"}</td>
                            <td data-report-chrome style={{ color: d.cantText ? IOS.orangeText : IOS.secondary }}>{d.cantText || "–"}</td>
                          </tr>
                        ))}
                    </tbody>
                  </Box>
                </Box>
              )}

              {b.openShifts.ownTeamShifts > 0 && (
                <Box sx={{ mt: 1.25, p: 1.75, borderRadius: "14px", bgcolor: IOS.surface, border: `1px solid ${IOS.hairline}`, breakInside: "avoid" }}>
                  <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: IOS.secondary, mb: 0.5 }}>Open shifts their own staff took</Typography>
                  <Typography sx={{ fontSize: 14.5 }}>
                    <b>{b.openShifts.ownTeamShifts}</b> shifts ({b.openShifts.ownTeamHours} h)
                    {b.openShifts.medianMinutes !== null ? ` · call-outs refilled in a median of ${b.openShifts.medianMinutes} min` : ""}
                    {b.openShifts.byRole.length ? ` · ${b.openShifts.byRole.map((r) => `${r.role} ${r.shifts}`).join(", ")}` : ""}
                  </Typography>
                </Box>
              )}

              {b.nextWins?.length > 0 && (
                <Box data-report-chrome sx={{ mt: 1.25, p: 1.75, borderRadius: "14px", bgcolor: tint(IOS.orange, 0.08), border: `1px solid ${tint(IOS.orange, 0.3)}` }}>
                  <Typography sx={{ fontSize: 12.5, fontWeight: 800, color: IOS.orangeText, mb: 0.5 }}>For us: their next wins (doesn't print)</Typography>
                  {b.nextWins.map((w) => (
                    <Typography key={w} sx={{ fontSize: 13.5, lineHeight: 1.55 }}>
                      • {w}
                    </Typography>
                  ))}
                </Box>
              )}
            </Box>
          );
        })}

        {points.length > 0 && (
          <Box sx={{ p: 2.25, borderRadius: "16px", bgcolor: tint(IOS.green, 0.08), border: `1px solid ${tint(IOS.green, 0.3)}`, mb: 3, breakInside: "avoid" }}>
            <Typography sx={{ fontWeight: 800 }}>Highlights</Typography>
            <Typography data-report-chrome sx={{ fontSize: 13, color: IOS.secondary, mb: 0.75 }}>
              What to say on the call, or paste into the email (Copy talking points).
            </Typography>
            {points.map((p) => (
              <Typography key={p} sx={{ fontSize: 15, lineHeight: 1.6 }}>
                • {p}
              </Typography>
            ))}
          </Box>
        )}

        {data?.projection && (
          <Box sx={{ p: 2.25, borderRadius: "16px", bgcolor: "#0F172A", color: "#fff", mb: 3, breakInside: "avoid" }}>
            <Typography sx={{ fontSize: 12, fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase", color: "#93C5FD" }}>If the rest of the group saw the same overtime drop</Typography>
            <Typography sx={{ fontSize: 28, fontWeight: 900, letterSpacing: "-0.03em" }}>About {usd(data.projection.groupYear)} a year</Typography>
            <Typography sx={{ color: "rgba(255,255,255,0.75)", fontSize: 14 }}>
              {usd(data.projection.perBuildingYear)} a building in overtime premium × {data.projection.buildings} other buildings. A projection from the numbers above, not a promise: every building is different.
            </Typography>
          </Box>
        )}

        {data && data.rest.length > 0 && (
          <Box sx={{ mb: 3, breakInside: "avoid" }}>
            <Typography sx={{ fontWeight: 800, fontSize: 18, mb: 1 }}>The rest of {data.group.name} ({data.rest.length})</Typography>
            <Typography data-report-chrome sx={{ fontSize: 13, color: IOS.secondary, mb: 1 }}>
              Where we stand and the next step are for us: they don't print.
            </Typography>
            <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", bgcolor: IOS.surface, borderRadius: "14px", overflow: "hidden", "& td, & th": { p: 1.1, borderBottom: `1px solid ${IOS.hairline}`, textAlign: "left", fontSize: 14 }, "& th": { fontSize: 12.5, color: IOS.secondary } }}>
              <thead>
                <tr>
                  <th>Building</th>
                  <th data-report-chrome>Where we are</th>
                  <th data-report-chrome>Next step</th>
                </tr>
              </thead>
              <tbody>
                {data.rest.map((f) => (
                  <tr key={f.facilityId}>
                    <td>
                      <Box component="span" onClick={() => onOpenFacility?.(f.facilityId)} sx={{ fontWeight: 650, cursor: onOpenFacility ? "pointer" : "default", color: f.placeholder ? IOS.secondary : IOS.ink }}>
                        {f.placeholder ? `${f.name} (no name yet)` : f.name}
                      </Box>
                      {f.city && <Box component="span" sx={{ color: IOS.secondary }}> · {f.city}</Box>}
                    </td>
                    <td data-report-chrome style={{ textTransform: "capitalize" }}>{STAGE(f.stage)}</td>
                    <td data-report-chrome>
                      {f.nextStep || "–"}
                      {f.nextDate ? ` · ${new Date(f.nextDate).toLocaleDateString()}` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Box>
          </Box>
        )}

      </DialogContent>
    </Dialog>
  );
}
