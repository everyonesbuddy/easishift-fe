import { Box, Button, Typography } from "@mui/material";
import { IOS } from "../../../theme/ios";

const num = { fontVariantNumeric: "tabular-nums" };

function Tile({ label, value }) {
  return (
    <Box sx={{ bgcolor: IOS.surface, borderRadius: IOS.radius.cell, p: 1.5, minWidth: 0 }}>
      <Typography sx={{ fontSize: 12, color: IOS.secondary }}>{label}</Typography>
      <Typography sx={{ fontSize: 22, fontWeight: 800, ...num }}>{value}</Typography>
    </Box>
  );
}

/**
 * Float pool across communities: who'll float, shifts filled by floating
 * this week, and people whose hours across communities run into overtime.
 */
export default function FloatPoolCard({ float, crossOvertime = [], onManage }) {
  return (
    <Box sx={{ p: { xs: 2, md: 2.5 }, borderRadius: IOS.radius.card, border: "1px solid #BFDBFE", bgcolor: "#EFF6FF", display: "grid", gap: 1.25, alignContent: "start" }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 1, flexWrap: "wrap" }}>
        <Typography sx={{ fontWeight: 700, fontSize: 17 }}>Float pool across communities</Typography>
        {onManage && (
          <Button size="small" onClick={onManage} sx={{ fontWeight: 600 }}>
            Who floats
          </Button>
        )}
      </Box>
      <Typography sx={{ fontSize: 14, lineHeight: 1.5 }}>
        When a community can't cover a spot with its own staff, its scheduler can offer it to people at your other communities who said they'll float. Open the spot and choose “Ask sister communities”.
      </Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 1 }}>
        <Tile label="Will float" value={float ? `${float.willing}` : "–"} />
        <Tile label="Float shifts this week" value={float ? float.floatShifts : "–"} />
        <Tile label="Float hours" value={float ? `${float.floatHours} h` : "–"} />
      </Box>
      {crossOvertime.length > 0 ? (
        <Box>
          <Typography sx={{ fontSize: 14, fontWeight: 600, color: IOS.orangeText }}>Overtime across communities</Typography>
          {crossOvertime.slice(0, 4).map((p) => (
            <Typography key={p.name} sx={{ fontSize: 13, color: IOS.ink, ...num }}>
              {p.name}: {p.totalHours} h ({p.buildings.map((b) => `${b.hours} h ${b.name}`).join(" + ")})
            </Typography>
          ))}
        </Box>
      ) : (
        <Typography sx={{ fontSize: 13, color: "#1E3A8A" }}>Hours add up across communities, so a float shift never quietly pushes someone over 40.</Typography>
      )}
    </Box>
  );
}
