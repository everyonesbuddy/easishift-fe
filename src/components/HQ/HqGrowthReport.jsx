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
          <TextField select size="small" label="Recent period" value={weeks} onChange={(e) => {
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
          From WiserShifts' own records{data ? `, as of ${new Date(data.generatedAt).toLocaleDateString()}` : ""}. Totals only, no staff names.
        </Typography>

        {error && <Alert severity="error">{error}</Alert>}
        {!data && !error && <CircularProgress size={22} />}
        {data && !data.using.length && (
          <Alert severity="info">None of {data.group.name}'s buildings in HQ is linked to a WiserShifts workspace yet, so there are no numbers to show. Link the building that uses it (open it in HQ) and come back.</Alert>
        )}

        {data?.using.map((b) => (
          <Box key={b.facilityId} sx={{ mb: 3 }}>
            <Typography sx={{ fontWeight: 800, fontSize: 19, mb: 1 }}>
              {b.name}
              <Box component="span" sx={{ fontWeight: 500, fontSize: 14, color: IOS.secondary }}>
                {" "}
                {[b.city, b.weeksLive !== null ? `on WiserShifts ${b.weeksLive} weeks` : ""].filter(Boolean).join(" · ")}
              </Box>
            </Typography>

            {b.signals?.length > 0 ? (
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(3, 1fr)" }, gap: 1.25 }}>
                {b.signals.map((x) => (
                  <Stat key={x.key} label={x.label} value={x.value} note={x.note} tone={["overtime", "premium", "coverage", "absences"].includes(x.key) ? IOS.greenText : undefined} />
                ))}
              </Box>
            ) : (
              <Alert severity="info" data-report-chrome>
                Nothing here is strong enough to sell yet. See the watch-outs below: fix those first.
              </Alert>
            )}

            {b.departments?.some((d) => d.onWiserShifts) && (
              <Box sx={{ mt: 1.25, p: 1.75, borderRadius: "14px", bgcolor: IOS.surface, border: `1px solid ${IOS.hairline}`, breakInside: "avoid" }}>
                <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: IOS.secondary, mb: 0.75 }}>Departments on WiserShifts</Typography>
                <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", "& td, & th": { py: 0.6, pr: 1.5, textAlign: "left", fontSize: 14, borderTop: `1px solid ${IOS.hairline}` }, "& th": { fontSize: 12, color: IOS.secondary, borderTop: 0 } }}>
                  <thead>
                    <tr>
                      <th>Department</th>
                      <th>People</th>
                      <th data-report-chrome>Hours a week</th>
                      <th data-report-chrome>Opened it this week</th>
                      <th data-report-chrome>Can't get texts</th>
                    </tr>
                  </thead>
                  <tbody>
                    {b.departments
                      .filter((d) => d.name !== "No role set")
                      .map((d) => (
                        // Departments not on it yet are for us: they don't print.
                        <tr key={d.name} data-report-chrome={d.onWiserShifts ? undefined : true} style={{ color: d.onWiserShifts ? undefined : IOS.secondary }}>
                          <td>
                            <b>{d.name}</b>
                            <Box component="span" sx={{ color: IOS.secondary, fontSize: 12.5 }}>
                              {" "}
                              {d.roles.slice(0, 3).join(", ")}
                              {d.onWiserShifts ? "" : " · not on it yet"}
                            </Box>
                          </td>
                          <td>{d.people}</td>
                          <td data-report-chrome>{d.onWiserShifts ? d.hoursPerWeek.toLocaleString() : "–"}</td>
                          <td data-report-chrome>{d.seenThisWeek ? `${d.seenThisWeek} of ${d.people}` : "–"}</td>
                          <td data-report-chrome style={{ color: d.cantText ? IOS.orangeText : IOS.secondary }}>{d.cantText || "–"}</td>
                        </tr>
                      ))}
                  </tbody>
                </Box>
              </Box>
            )}

            {(b.watchOuts?.length > 0 || b.nextWins?.length > 0) && (
              <Box data-report-chrome sx={{ mt: 1.25, p: 1.75, borderRadius: "14px", bgcolor: tint(IOS.orange, 0.08), border: `1px solid ${tint(IOS.orange, 0.3)}` }}>
                <Typography sx={{ fontSize: 12.5, fontWeight: 800, color: IOS.orangeText }}>For us only (doesn't print)</Typography>
                {b.watchOuts?.length > 0 && (
                  <>
                    <Typography sx={{ fontSize: 13, fontWeight: 700, mt: 0.75 }}>Watch-outs: left out of the report, don't quote these</Typography>
                    {b.watchOuts.map((w) => (
                      <Typography key={w} sx={{ fontSize: 13.5, lineHeight: 1.55 }}>
                        • {w}
                      </Typography>
                    ))}
                  </>
                )}
                {b.nextWins?.length > 0 && (
                  <>
                    <Typography sx={{ fontSize: 13, fontWeight: 700, mt: 0.75 }}>Next wins at {b.name}</Typography>
                    {b.nextWins.map((w) => (
                      <Typography key={w} sx={{ fontSize: 13.5, lineHeight: 1.55 }}>
                        • {w}
                      </Typography>
                    ))}
                  </>
                )}
              </Box>
            )}
          </Box>
        ))}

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
