import { useEffect, useState } from "react";
import { Alert, Box, ButtonBase, CircularProgress, Typography } from "@mui/material";
import api from "./hqApi";
import { IOS } from "../../theme/ios";
import { Empty } from "./HqBits";
import { errorText, n, num } from "./hqFormat";
import FacilityDrawer from "./FacilityDrawer";

const COLOR = { calling: IOS.secondary, reached: IOS.blue, booked: "#AF52DE", trial: IOS.orangeText, paying: IOS.greenText };
const day = (d) => new Date(d).toLocaleDateString(undefined, { month: "short", day: "numeric" });

/** One building: name, where it's at, what happened last and what's next. */
function Card({ c, onOpen }) {
  const next = c.nextDate || c.nextStep;
  return (
    <ButtonBase
      onClick={() => onOpen(c._id)}
      sx={{ display: "block", width: "100%", textAlign: "left", bgcolor: IOS.surface, border: `1px solid ${c.late ? IOS.red : IOS.hairline}`, borderRadius: "12px", p: 1.25 }}
    >
      <Typography sx={{ fontSize: 14, fontWeight: 650, lineHeight: 1.25 }}>{c.name}</Typography>
      {(c.group || c.place) && <Typography sx={{ fontSize: 12, color: IOS.secondary }}>{[c.group, c.place].filter(Boolean).join(" · ")}</Typography>}
      {c.lastAt && (
        <Typography sx={{ fontSize: 12, color: IOS.secondary, mt: 0.5 }}>
          {c.lastWhat} · {day(c.lastAt)}
          {c.touches > 1 ? ` · ${c.touches} touches` : ""}
        </Typography>
      )}
      {c.trialDaysLeft !== null && c.trialDaysLeft !== undefined && (
        <Typography sx={{ fontSize: 12, fontWeight: 600, color: c.trialDaysLeft <= 3 ? IOS.redText : IOS.orangeText, mt: 0.25 }}>
          {c.trialDaysLeft} day{c.trialDaysLeft === 1 ? "" : "s"} left in trial
        </Typography>
      )}
      {next ? (
        <Typography sx={{ fontSize: 12, fontWeight: 600, color: c.late ? IOS.redText : IOS.ink, mt: 0.5 }}>
          {c.late ? "Late: " : "Next: "}
          {c.nextStep || "Follow up"}
          {c.nextDate ? ` · ${day(c.nextDate)}` : ""}
        </Typography>
      ) : (
        c.noNext && <Typography sx={{ fontSize: 12, fontWeight: 600, color: IOS.orangeText, mt: 0.5 }}>No next step set</Typography>
      )}
    </ButtonBase>
  );
}

/** HQ Pipeline: every building we're working, by how far it's got. */
export default function HqPipeline({ reloadKey, onChanged }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(null);
  const [key, setKey] = useState(0);

  useEffect(() => {
    let off = false;
    api
      .get("/hq/pipeline")
      .then((res) => !off && setData(res.data))
      .catch((err) => !off && setError(errorText(err, "Couldn't load the pipeline")));
    return () => {
      off = true;
    };
  }, [reloadKey, key]);

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!data) return <CircularProgress size={22} />;
  const total = data.columns.reduce((a, c) => a + c.count, 0);
  const late = data.columns.reduce((a, c) => a + c.cards.filter((x) => x.late).length, 0);
  const loose = data.columns.reduce((a, c) => a + c.cards.filter((x) => x.noNext).length, 0);

  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 2 }}>
      <Typography sx={{ fontSize: 13.5, color: IOS.secondary, ...num }}>
        {n(total)} building{total === 1 ? "" : "s"} in play
        {late ? ` · ${n(late)} with a late next step` : ""}
        {loose ? ` · ${n(loose)} with no next step` : ""}
        {` · ${n(data.untouched)} not called yet (the call list)`}
        {data.setAside ? ` · ${n(data.setAside)} set aside (not interested or wrong number)` : ""}
      </Typography>
      {!total ? (
        <Empty>Nothing in play yet. Buildings show up here after the first call or email.</Empty>
      ) : (
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: `repeat(${data.columns.length}, minmax(170px, 1fr))` }, gap: 1.5, overflowX: { md: "auto" }, alignItems: "start" }}>
          {data.columns.map((col) => (
            <Box key={col.key} sx={{ bgcolor: IOS.canvas, borderRadius: IOS.radius.card, p: 1.25, minWidth: 0 }}>
              <Box sx={{ display: "flex", alignItems: "baseline", gap: 0.75, mb: 0.25 }}>
                <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: COLOR[col.key], flexShrink: 0, alignSelf: "center" }} />
                <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{col.label}</Typography>
                <Typography sx={{ fontSize: 13, color: IOS.secondary, ...num }}>{col.count}</Typography>
              </Box>
              <Typography sx={{ fontSize: 11.5, color: IOS.tertiary, mb: 1 }}>{col.note}</Typography>
              <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 0.75 }}>
                {col.cards.map((c) => (
                  <Card key={c._id} c={c} onOpen={setOpen} />
                ))}
                {!col.cards.length && <Typography sx={{ fontSize: 12.5, color: IOS.tertiary }}>None</Typography>}
              </Box>
            </Box>
          ))}
        </Box>
      )}
      <FacilityDrawer
        id={open}
        onClose={() => setOpen(null)}
        onChanged={() => {
          setKey((k) => k + 1);
          onChanged?.();
        }}
      />
    </Box>
  );
}
