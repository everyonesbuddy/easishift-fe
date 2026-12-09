import { useState } from "react";
import { Box, MenuItem, Select, Typography } from "@mui/material";
import { useAuth } from "../../context/AuthContext";
import { switchBuilding } from "../../utils/group";

/**
 * Sidebar picker for people with a group role: which community the app is
 * showing. Changing it reopens the app on that community.
 */
export default function BuildingSwitcher({ group, textColor, label }) {
  const { tenant } = useAuth();
  const [busy, setBusy] = useState(false);
  if (!group?.group || !group.buildings?.length) return null;
  const current = String(tenant?._id || group.currentTenantId || "");
  const known = group.buildings.some((b) => String(b._id) === current);

  return (
    <Box sx={{ px: 2, pt: 1.25 }}>
      <Typography component="label" htmlFor="building-switcher" sx={{ fontSize: 10.5, fontWeight: 600, letterSpacing: "0.06em", opacity: 0.6, color: textColor }}>
        {label || group.group.name.toUpperCase()}
      </Typography>
      <Select
        id="building-switcher"
        size="small"
        fullWidth
        disabled={busy}
        value={known ? current : ""}
        displayEmpty
        onChange={async (e) => {
          setBusy(true);
          try {
            await switchBuilding(e.target.value, window.location.pathname === "/group" ? "/group" : "/dashboard");
          } catch {
            setBusy(false);
          }
        }}
        sx={{
          mt: 0.25,
          color: textColor,
          fontSize: 13,
          ".MuiSelect-select": { py: 0.75 },
          fontWeight: 600,
          bgcolor: "rgba(255,255,255,0.06)",
          ".MuiOutlinedInput-notchedOutline": { borderColor: "rgba(255,255,255,0.18)" },
          "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "rgba(255,255,255,0.35)" },
          ".MuiSvgIcon-root": { color: textColor },
        }}
      >
        {!known && <MenuItem value="">{tenant?.name || "Choose a community"}</MenuItem>}
        {group.buildings.map((b) => (
          <MenuItem key={b._id} value={String(b._id)}>
            {b.name}
            {!b.setupDone && (
              <Typography component="span" sx={{ ml: 1, fontSize: 12, color: "text.secondary" }}>
                (setting up)
              </Typography>
            )}
          </MenuItem>
        ))}
      </Select>
    </Box>
  );
}
