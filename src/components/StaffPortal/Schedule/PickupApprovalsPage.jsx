import { useCallback, useEffect, useState } from "react";
import { Alert, Box, Button, Chip, CircularProgress, Stack, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import { toast } from "react-toastify";
import api from "../../../config/api";
import { useAuth } from "../../../context/AuthContext";
import { IOS } from "../../../theme/ios";
import { toLabel } from "../../../utils/labels";
import { formatInTimeZone, getDisplayTimeZone } from "../../../utils/timeZone";

const card = { bgcolor: IOS.surface, borderRadius: IOS.radius.card, boxShadow: IOS.shadow };

/**
 * Open-shift pickups that wait for a supervisor (roles chosen in Facility
 * Preferences → Industry and features → Approval for open-shift pickups).
 */
export default function PickupApprovalsPage() {
  const { can, facilityPreferences } = useAuth();
  const zone = getDisplayTimeZone(facilityPreferences);
  const [status, setStatus] = useState("pending");
  const [rows, setRows] = useState(null);
  const [busy, setBusy] = useState(null);
  const canManage = can("schedule.manage");

  const load = useCallback(
    () =>
      api
        .get("/pickup-requests", { params: { status } })
        .then((res) => setRows(res.data || []))
        .catch(() => setRows([])),
    [status],
  );
  useEffect(() => {
    load();
  }, [load]);

  const decide = async (row, approve) => {
    setBusy(row._id);
    try {
      await api.post(`/pickup-requests/${row._id}/${approve ? "approve" : "deny"}`);
      toast.success(approve ? "Approved. It's on their schedule." : "Declined. They've been told.");
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || "That didn't work");
    } finally {
      setBusy(null);
    }
  };

  const when = (c) =>
    c?.startTime
      ? `${formatInTimeZone(c.startTime, { weekday: "short", month: "short", day: "numeric" }, zone)} · ${formatInTimeZone(c.startTime, { hour: "numeric", minute: "2-digit" }, zone)}–${formatInTimeZone(c.endTime, { hour: "numeric", minute: "2-digit" }, zone)}`
      : "";

  return (
    <Box sx={{ bgcolor: IOS.canvas, minHeight: "100vh", p: { xs: 2, md: 4 }, fontFamily: IOS.font }}>
      <Typography variant="h4" sx={{ fontWeight: 800 }}>
        Pickup approvals
      </Typography>
      <Typography sx={{ color: IOS.secondary, mt: 0.5, mb: 2.5 }}>
        Open shifts picked up by {(facilityPreferences?.overtime?.approvalRoles || []).map(toLabel).join(", ") || "the roles you chose"} wait here. Everyone else's pickups are assigned right away.
      </Typography>
      <ToggleButtonGroup exclusive size="small" value={status} onChange={(_, v) => {
          if (!v) return;
          setRows(null);
          setStatus(v);
        }} sx={{ mb: 2 }}>
        <ToggleButton value="pending">Waiting</ToggleButton>
        <ToggleButton value="approved">Approved</ToggleButton>
        <ToggleButton value="denied">Declined</ToggleButton>
      </ToggleButtonGroup>

      {!rows && <CircularProgress />}
      {rows && !rows.length && <Alert severity="info">{status === "pending" ? "Nothing waiting for approval." : "None yet."}</Alert>}
      <Stack spacing={1.5}>
        {(rows || []).map((row) => {
          const c = row.coverageId || {};
          const p = row.staffId || {};
          return (
            <Box key={row._id} sx={{ ...card, p: 2.25, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 2 }}>
              <Box sx={{ flex: 1, minWidth: 220 }}>
                <Typography sx={{ fontWeight: 700, fontSize: 17 }}>{p.name || "Someone"}</Typography>
                <Typography sx={{ fontSize: 14, color: IOS.secondary }}>
                  {toLabel(c.role || "")} · {when(c)}
                  {p.rank ? ` · ${p.rank}` : ""}
                </Typography>
                <Typography sx={{ fontSize: 12, color: IOS.tertiary }}>Requested {new Date(row.createdAt).toLocaleString()}</Typography>
              </Box>
              {c.otCode && <Chip label={`Overtime: ${toLabel(c.otCode)}`} sx={{ bgcolor: "#FFF1DC", color: "#9A3B00", fontWeight: 600 }} />}
              {status === "pending" && canManage ? (
                <Stack direction="row" spacing={1}>
                  <Button variant="outlined" color="inherit" disabled={busy === row._id} onClick={() => decide(row, false)}>
                    Decline
                  </Button>
                  <Button variant="contained" disabled={busy === row._id} onClick={() => decide(row, true)}>
                    Approve
                  </Button>
                </Stack>
              ) : (
                <Chip label={row.status === "approved" ? "Approved" : row.status === "denied" ? "Declined" : "Waiting"} />
              )}
            </Box>
          );
        })}
      </Stack>
    </Box>
  );
}
