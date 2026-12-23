import { useEffect, useState } from "react";
import { Alert, Box, Button, Chip, Stack, Typography } from "@mui/material";
import { IOS, tint } from "../../theme/ios";

const errorText = (err, fallback) => err?.response?.data?.message || fallback;

const timeLeft = (bid) => {
  if (!bid.me?.turnStartedAt) return null;
  const end = new Date(bid.me.turnStartedAt).getTime() + bid.turnMinutes * 60000;
  const mins = Math.max(0, Math.round((end - Date.now()) / 60000));
  if (mins >= 60) return `${Math.floor(mins / 60)} h ${mins % 60} min left`;
  return `${mins} min left`;
};

/**
 * Shift and vacation bids on the staff link: where I am in line, and the
 * slots to pick from when it's my turn.
 */
export default function StaffBidsCard({ client, card }) {
  const [bids, setBids] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = () =>
    client
      .get("/bids")
      .then((res) => setBids(res.data || []))
      .catch(() => setBids([]));

  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [client]);

  const act = async (bid, path, body) => {
    setBusy(true);
    setError("");
    try {
      const res = await client.post(`/bids/${bid._id}/${path}`, body || {});
      setBids((cur) => cur.map((b) => (b._id === bid._id ? res.data : b)));
    } catch (err) {
      setError(errorText(err, "That didn't work. Try again."));
      load();
    } finally {
      setBusy(false);
    }
  };

  const shown = bids.filter((b) => b.me && (b.status === "open" || b.status === "published"));
  if (!shown.length) return null;

  return (
    <Stack spacing={1.5} sx={{ mb: 2 }}>
      {error && <Alert severity="error" onClose={() => setError("")}>{error}</Alert>}
      {shown.map((bid) => {
        const me = bid.me;
        const myTurn = bid.status === "open" && me.status === "picking";
        const mine = bid.slots.filter((s) => me.picks.includes(String(s._id)));
        const what = bid.kind === "vacation" ? "vacation" : "shift";
        return (
          <Box key={bid._id} sx={{ ...card, border: myTurn ? `2px solid ${IOS.blue}` : card.border }}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <Typography sx={{ fontSize: 13, color: IOS.secondary, flex: 1 }}>
                {bid.kind === "vacation" ? "Vacation bid" : "Shift bid"}
              </Typography>
              {myTurn && <Chip size="small" label="Your turn" sx={{ bgcolor: IOS.blue, color: "#fff" }} />}
              {bid.status === "published" && <Chip size="small" label="Results out" sx={{ bgcolor: tint(IOS.green, 0.15), color: IOS.greenText }} />}
            </Stack>
            <Typography sx={{ fontSize: 18, fontWeight: 700, mt: 0.25 }}>{bid.name}</Typography>
            {bid.description && <Typography sx={{ fontSize: 14, color: IOS.secondary, mt: 0.5 }}>{bid.description}</Typography>}

            {mine.length > 0 && (
              <Typography sx={{ fontSize: 14, mt: 1 }}>
                {bid.status === "published" ? "You got: " : "Your pick: "}
                <strong>{mine.map((s) => s.name).join(", ")}</strong>
              </Typography>
            )}

            {bid.status === "open" && !myTurn && (
              <Typography sx={{ fontSize: 14, color: IOS.secondary, mt: 1 }}>
                {me.status === "waiting"
                  ? me.peopleAhead === 0
                    ? "You're next. We'll text you when it's your turn."
                    : `You're #${me.position} in line, ${me.peopleAhead} ${me.peopleAhead === 1 ? "person" : "people"} ahead of you. We'll text you when it's your turn.`
                  : me.status === "skipped"
                    ? "Your time to pick ran out. Ask your supervisor if you still want to pick."
                    : me.status === "picked" && bid.picksPerPerson > me.picks.length
                      ? `You'll get another turn next round (${me.picks.length} of ${bid.picksPerPerson} picked).`
                      : "You're all set. Results come out when the bid closes."}
              </Typography>
            )}

            {myTurn && (
              <Box sx={{ mt: 1.5 }}>
                <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
                  Pick your {what === "vacation" ? "vacation period" : "slot"}
                  {bid.picksPerPerson > 1 ? ` (${me.picks.length + 1} of ${bid.picksPerPerson})` : ""}
                </Typography>
                <Typography sx={{ fontSize: 13, color: IOS.orangeText, mb: 1 }}>{timeLeft(bid)}</Typography>
                <Stack spacing={1}>
                  {bid.slots.map((s) => {
                    const taken = me.picks.includes(String(s._id));
                    const full = s.remaining === 0;
                    return (
                      <Stack key={s._id} direction="row" alignItems="center" spacing={1.5} sx={{ p: "10px 12px", borderRadius: IOS.radius.cell, bgcolor: IOS.canvas, opacity: full || taken ? 0.5 : 1 }}>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography sx={{ fontSize: 15, fontWeight: 600 }}>{s.name}</Typography>
                          <Typography sx={{ fontSize: 12, color: IOS.secondary }}>
                            {bid.kind === "vacation" ? `${s.startDate} to ${s.endDate}` : s.detail}
                            {` · ${full ? "full" : `${s.remaining} left`}`}
                          </Typography>
                        </Box>
                        <Button
                          variant="contained"
                          size="small"
                          disabled={busy || full || taken}
                          onClick={() => window.confirm(`Pick ${s.name}? You can't change it after.`) && act(bid, "pick", { slotId: s._id })}
                        >
                          Pick
                        </Button>
                      </Stack>
                    );
                  })}
                </Stack>
                <Button size="small" color="inherit" sx={{ mt: 1 }} disabled={busy} onClick={() => window.confirm("Pass your turn? The next person goes.") && act(bid, "pass")}>
                  Pass my turn
                </Button>
              </Box>
            )}
          </Box>
        );
      })}
    </Stack>
  );
}
