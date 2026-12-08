import { useState } from "react";
import { Alert, Box, Button, CircularProgress, Stack, Typography } from "@mui/material";
import { toast } from "react-toastify";
import api from "../../../config/api";
import { IOS } from "../../../theme/ios";

const REASON = { role: "different role", certification: "missing certification", conflict: "working then", time_off: "off then" };
const phone = (p) => (p ? p.replace(/^\+1(\d{3})(\d{3})(\d{4})$/, "($1) $2-$3") : null);

/**
 * In an open spot's drawer, for a community in a group: staff at the other
 * communities who said they'll float and could take it. Hours count across
 * every community, so "would be overtime" is the real answer.
 */
export default function SisterCommunities({ coverageId, onChanged }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get("/groups/float/candidates", { params: { coverageId } });
      setData(res.data);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Couldn't check sister communities");
    } finally {
      setLoading(false);
    }
  };
  const assign = async (c) => {
    setBusy(c.staffId);
    try {
      const res = await api.post("/groups/float/assign", { coverageId, staffId: c.staffId });
      toast.success(`${c.name} added from ${res.data.from || "a sister community"}. Send the week to let them know${c.phone ? `, or call ${phone(c.phone)}` : ""}.`, { autoClose: 8000 });
      setData(null);
      onChanged?.();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Couldn't add them");
    } finally {
      setBusy(null);
    }
  };

  if (!data) {
    return (
      <Box sx={{ mt: 1, mb: 2, px: 1.5 }}>
        <Button variant="outlined" size="small" onClick={load} disabled={loading} sx={{ borderRadius: IOS.radius.round, fontWeight: 600 }}>
          {loading ? "Checking…" : "Ask sister communities"}
        </Button>
        <Typography sx={{ fontSize: 12, color: IOS.secondary, mt: 0.5 }}>Staff at your other communities who said they'll float.</Typography>
      </Box>
    );
  }
  const yes = data.candidates.filter((c) => c.eligible);
  const no = data.candidates.filter((c) => !c.eligible);
  return (
    <Box sx={{ mt: 1, mb: 2 }}>
      <Typography sx={{ fontWeight: 600, color: IOS.secondary, fontSize: 12, textTransform: "uppercase", letterSpacing: "0.05em", mb: 0.75, px: 1.5 }}>
        From sister communities ({yes.length})
      </Typography>
      {loading && <CircularProgress size={20} />}
      {!data.willingAtOtherBuildings ? (
        <Alert severity="info">Nobody at your other communities is in the float pool yet. Add people under Group overview → Float pool.</Alert>
      ) : !yes.length ? (
        <Alert severity="info">Nobody in the float pool can take this one{no.length ? ` (${no.map((c) => `${c.name}: ${c.reasons.map((r) => REASON[r] || r).join(", ")}`).join("; ")})` : ""}.</Alert>
      ) : (
        <Stack spacing={0.75}>
          {yes.map((c) => (
            <Box key={c.staffId} sx={{ px: 1.5, py: 1, borderRadius: IOS.radius.cell, bgcolor: IOS.surface, display: "flex", alignItems: "center", gap: 1 }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontWeight: 600 }}>{c.name}</Typography>
                <Typography sx={{ fontSize: 12, color: c.overtimeIfAssigned ? IOS.redText : IOS.secondary }}>
                  {c.home} · {c.weekHours}h this week across communities{c.overtimeIfAssigned ? ", would be overtime" : ""}
                </Typography>
              </Box>
              <Button size="small" variant="contained" disableElevation disabled={Boolean(busy)} onClick={() => assign(c)} sx={{ fontWeight: 600, borderRadius: IOS.radius.round, px: 2, flexShrink: 0 }}>
                {busy === c.staffId ? "Adding…" : "Assign"}
              </Button>
            </Box>
          ))}
        </Stack>
      )}
    </Box>
  );
}
