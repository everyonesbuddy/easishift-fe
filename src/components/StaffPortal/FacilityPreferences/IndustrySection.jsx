import { useState } from "react";
import {
  Box,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Select,
  Stack,
  Typography,
} from "@mui/material";
import { Row, Section, TagEditor, Toggle } from "./PrefsUi";
import { IOS } from "../../../theme/ios";
import { toLabel } from "../../../utils/labels";
import {
  DEFAULT_OVERTIME_CODES,
  FEATURES,
  INDUSTRIES,
  SCHEDULE_MODES,
  featureOn,
  industryOf,
  scheduleModeOf,
} from "../../../config/industries";

const slug = (v) => String(v || "").trim().toLowerCase().replace(/[\s-]+/g, "_").replace(/[^a-z0-9_]/g, "");

// What each industry turns on when you switch to it (and agree to its usual features).
const USUAL = {
  care: { bidding: false, overtimeCodes: false, specialAssignments: false },
  public_safety: { bidding: true, overtimeCodes: true, specialAssignments: true },
};

/** Apply one feature switch to the preferences object. */
const withFeature = (prefs, key, on) => {
  if (key === "bidding") return { ...prefs, bidding: { ...(prefs.bidding || {}), enabled: on } };
  if (key === "overtimeCodes") {
    const codes = prefs.overtime?.codes?.length ? prefs.overtime.codes : DEFAULT_OVERTIME_CODES;
    return { ...prefs, overtime: { ...(prefs.overtime || {}), codesEnabled: on, codes: on ? codes : prefs.overtime?.codes || [] } };
  }
  if (key === "pickupApproval") {
    const roles = prefs.roleFamilies || [];
    const pick = roles.includes("dispatcher") ? ["dispatcher"] : roles.slice(0, 1);
    return { ...prefs, overtime: { ...(prefs.overtime || {}), approvalRoles: on ? pick : [] } };
  }
  if (key === "specialAssignments") return { ...prefs, specialAssignments: { ...(prefs.specialAssignments || {}), enabled: on } };
  return prefs;
};

/**
 * Facility Preferences → Industry and features. Picking the industry changes
 * the words and menu; each optional feature has its own switch, and turning
 * on one that isn't made for this industry explains what changes first.
 */
export default function IndustrySection({ prefs, setPrefs, readOnly, selectSx }) {
  const industry = industryOf(prefs);
  const [confirm, setConfirm] = useState(null); // { title, body, onYes, yesLabel, extra }
  const [applyUsual, setApplyUsual] = useState(true);

  const changeIndustry = (next) => {
    if (next === industry) return;
    setApplyUsual(true);
    setConfirm({
      title: `Switch to ${INDUSTRIES[next].label}?`,
      body: (
        <>
          <Typography sx={{ mb: 1.5 }}>{INDUSTRIES[next].description}</Typography>
          <Typography sx={{ mb: 1.5 }}>
            The menu and some words change ({next === "public_safety" ? "Staff becomes Officers, Schedule Builder becomes Roster, Weekly Needs becomes Minimum Staffing" : "Officers becomes Staff, Roster becomes Schedule Builder, Minimum Staffing becomes Weekly Needs"}).
            Your roles, shift times, staff, schedules and history don't change.
          </Typography>
        </>
      ),
      extra: true,
      yesLabel: "Switch",
      onYes: (usual) => {
        let next2 = { ...prefs, industry: next };
        if (usual) for (const [key, on] of Object.entries(USUAL[next])) next2 = withFeature(next2, key, on);
        setPrefs(next2);
      },
    });
  };

  const mode = scheduleModeOf(prefs);
  const changeMode = (next) => {
    if (next === mode) return;
    const m = SCHEDULE_MODES[next];
    const fits = m.fits.includes(industry);
    setConfirm({
      title: `Build the schedule ${next === "bid" ? "by bid" : "week by week"}?`,
      body: (
        <>
          {!fits && <Typography sx={{ mb: 1.5, fontWeight: 600 }}>{m.caution}</Typography>}
          <Typography>{m.switchTo}</Typography>
        </>
      ),
      yesLabel: "Switch",
      onYes: () => setPrefs((p) => withFeature(p, "bidding", next === "bid")),
    });
  };

  const toggleFeature = (feature, on) => {
    const fits = feature.fits.includes(industry);
    if (on && !fits && feature.caution) {
      setConfirm({
        title: `Turn on ${feature.label.toLowerCase()}?`,
        body: <Typography>{feature.caution}</Typography>,
        yesLabel: "Turn it on",
        onYes: () => setPrefs((p) => withFeature(p, feature.key, true)),
      });
      return;
    }
    if (!on && feature.offCaution) {
      setConfirm({
        title: `Turn off ${feature.label.toLowerCase()}?`,
        body: <Typography>{feature.offCaution}</Typography>,
        yesLabel: "Turn it off",
        onYes: () => setPrefs((p) => withFeature(p, feature.key, false)),
      });
      return;
    }
    setPrefs((p) => withFeature(p, feature.key, on));
  };

  const codes = prefs.overtime?.codes || [];
  const approvalRoles = prefs.overtime?.approvalRoles || [];
  const roles = prefs.roleFamilies || [];

  return (
    <Section
      id="industry"
      title="Industry and features"
      description="The industry sets the words and menu everyone sees and which features start on. You can turn any feature on or off."
    >
      <Row first label="Industry" help={INDUSTRIES[industry].description}>
        <Select
          size="small"
          value={industry}
          onChange={(e) => changeIndustry(e.target.value)}
          disabled={readOnly}
          inputProps={{ "aria-label": "Industry" }}
          sx={{ ...selectSx, width: { xs: "100%", sm: 280 } }}
        >
          {Object.entries(INDUSTRIES).map(([key, ind]) => (
            <MenuItem key={key} value={key}>
              {ind.label}
            </MenuItem>
          ))}
        </Select>
      </Row>

      <Row
        label="How do you build the schedule?"
        help={`${SCHEDULE_MODES[mode].description} A workspace uses one way, so the two never mix.`}
      >
        <Select
          size="small"
          value={mode}
          onChange={(e) => changeMode(e.target.value)}
          disabled={readOnly}
          inputProps={{ "aria-label": "How do you build the schedule?" }}
          sx={{ ...selectSx, width: { xs: "100%", sm: 280 } }}
        >
          {Object.entries(SCHEDULE_MODES).map(([key, m]) => (
            <MenuItem key={key} value={key}>
              {m.label}
            </MenuItem>
          ))}
        </Select>
      </Row>

      {FEATURES.filter((f) => f.key !== "bidding").map((feature) => {
        const on = featureOn(prefs, feature.key);
        const fits = feature.fits.includes(industry);
        return (
          <Box key={feature.key}>
            <Row
              label={
                <Stack direction="row" spacing={1} alignItems="center" component="span">
                  <span>{feature.label}</span>
                  {!fits && <Chip component="span" size="small" label={`Usually for ${INDUSTRIES[feature.fits[0]].short.toLowerCase()}`} sx={{ height: 20, fontSize: 11, bgcolor: IOS.fill }} />}
                </Stack>
              }
              help={feature.description}
            >
              <Toggle checked={on} onChange={(v) => toggleFeature(feature, v)} disabled={readOnly} label={feature.label} />
            </Row>

            {feature.key === "overtimeCodes" && on && (
              <TagEditor
                items={codes}
                format={toLabel}
                disabled={readOnly}
                placeholder="Add a code, e.g. Court"
                emptyText="No codes yet."
                onAdd={(v) => {
                  const code = slug(v);
                  if (!code || codes.includes(code)) return false;
                  setPrefs((p) => ({ ...p, overtime: { ...(p.overtime || {}), codes: [...codes, code] } }));
                  return true;
                }}
                onRemove={(code) => setPrefs((p) => ({ ...p, overtime: { ...(p.overtime || {}), codes: codes.filter((c) => c !== code) } }))}
              />
            )}

            {feature.key === "pickupApproval" && on && (
              <Box sx={{ px: { xs: 2, md: 2.5 }, py: 1.5 }}>
                <Typography sx={{ fontSize: 13, color: IOS.secondary, mb: 1 }}>
                  Pickups by these roles wait for approval. Everyone else gets the shift right away.
                </Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  {roles.map((role) => {
                    const picked = approvalRoles.includes(role);
                    return (
                      <Chip
                        key={role}
                        label={toLabel(role)}
                        color={picked ? "primary" : "default"}
                        variant={picked ? "filled" : "outlined"}
                        disabled={readOnly}
                        onClick={() =>
                          setPrefs((p) => {
                            const cur = p.overtime?.approvalRoles || [];
                            const next = picked ? cur.filter((r) => r !== role) : [...cur, role];
                            return { ...p, overtime: { ...(p.overtime || {}), approvalRoles: next } };
                          })
                        }
                      />
                    );
                  })}
                </Stack>
              </Box>
            )}
          </Box>
        );
      })}

      <Dialog open={Boolean(confirm)} onClose={() => setConfirm(null)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>{confirm?.title}</DialogTitle>
        <DialogContent>
          {confirm?.body}
          {confirm?.extra && (
            <FormControlLabel
              control={<Checkbox checked={applyUsual} onChange={(e) => setApplyUsual(e.target.checked)} />}
              label="Also switch on or off the features this industry usually uses"
            />
          )}
          <Typography sx={{ mt: 1.5, fontSize: 13, color: IOS.secondary }}>Nothing changes until you save.</Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setConfirm(null)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={() => {
              confirm.onYes(applyUsual);
              setConfirm(null);
            }}
          >
            {confirm?.yesLabel || "OK"}
          </Button>
        </DialogActions>
      </Dialog>
    </Section>
  );
}
