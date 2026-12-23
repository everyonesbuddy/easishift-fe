import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { API_BASE } from "../../config/api";
import { getPunchLocation } from "../../utils/geolocation";
import { toLabel } from "../../utils/labels";
import { IOS, tint } from "../../theme/ios";
import PinScreen from "./PinScreen";
import TextConsentCard from "./TextConsentCard";
import StaffBidsCard from "./StaffBidsCard";

// This device's PIN pass for this link (only used when the facility
// requires a PIN). Storage can be blocked; then they just enter the PIN.
const deviceKey = (token) => `wisershifts_device_${String(token).slice(0, 16)}`;
const readDevice = (token) => {
  try {
    return window.localStorage.getItem(deviceKey(token));
  } catch {
    return null;
  }
};
const writeDevice = (token, value) => {
  try {
    if (value) window.localStorage.setItem(deviceKey(token), value);
    else window.localStorage.removeItem(deviceKey(token));
  } catch {
    /* storage blocked */
  }
};

/**
 * What a staff member sees from their personal link (/s/:token).
 * No login: the token in the URL is the key. Everything here goes through
 * /api/v1/s/:token/... with its own axios instance (no account session).
 */

const pretty = toLabel;

// Plain-language answers for clock-in location checks.
const GEOFENCE_TEXT = {
  GEOFENCE_OUTSIDE: (d) =>
    `You're ${d.distanceMeters >= 1000 ? `${(d.distanceMeters / 1000).toFixed(1)} km` : `${Math.round(d.distanceMeters)} m`} from the facility. Clock in when you're there.`,
  GEOFENCE_UNAVAILABLE: () =>
    "We couldn't get your location. Allow location for this page in your browser settings, then try again.",
  GEOFENCE_INACCURATE: () =>
    "Your location isn't precise enough yet. Step outside or turn on Wi-Fi, wait a moment, then try again.",
  GEOFENCE_INVALID: () => "We couldn't read your location. Try again.",
};

const errorText = (err, fallback) => {
  const data = err?.response?.data || {};
  const geo = GEOFENCE_TEXT[data.errorCode];
  if (geo) return geo(data);
  return data.message || fallback;
};

const SWAP_STATUS = {
  pending_admin: "Waiting for scheduler",
  pending_receiver: "Waiting for coworker",
  approved: "Approved",
  accepted: "Swapped",
  denied: "Declined",
  rejected: "Declined",
  cancelled: "Cancelled",
};

const TIME_OFF_STATUS = {
  pending: { label: "Pending", color: "warning" },
  approved: { label: "Approved", color: "success" },
  denied: { label: "Denied", color: "error" },
  rejected: { label: "Denied", color: "error" },
};

const todayKey = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export default function StaffLinkPage() {
  const { token } = useParams();
  const deviceRef = useRef(readDevice(token));
  const relockRef = useRef(null);
  const client = useMemo(() => {
    const instance = axios.create({ baseURL: `${API_BASE}/api/v1/s/${token}` });
    instance.interceptors.request.use((config) => {
      if (deviceRef.current) config.headers["X-Staff-Device"] = deviceRef.current;
      return config;
    });
    instance.interceptors.response.use(
      (res) => res,
      (err) => {
        // This device's PIN pass was reset or signed out: ask again.
        if (err?.response?.status === 401 && err.response.data?.errorCode === "PIN_REQUIRED") {
          deviceRef.current = null;
          writeDevice(token, null);
          relockRef.current?.();
        }
        return Promise.reject(err);
      },
    );
    return instance;
  }, [token]);

  const [me, setMe] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [tab, setTab] = useState("shifts");
  const [notice, setNotice] = useState(null); // { severity, text }

  const [shifts, setShifts] = useState([]);
  const [shiftView, setShiftView] = useState("upcoming"); // "upcoming" | "past"
  const [pastShifts, setPastShifts] = useState(null);
  const [pastWeeks, setPastWeeks] = useState(0); // how far back is loaded
  const [pastLoading, setPastLoading] = useState(false);
  const [timezone, setTimezone] = useState(undefined);
  const [openShifts, setOpenShifts] = useState([]);
  const [swaps, setSwaps] = useState([]);
  const [timeOff, setTimeOff] = useState([]);
  const [entries, setEntries] = useState([]);
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);

  const [callOutShift, setCallOutShift] = useState(null);
  const [swapShift, setSwapShift] = useState(null);
  const [swapCandidates, setSwapCandidates] = useState([]);
  const [swapTo, setSwapTo] = useState("");
  const [swapNote, setSwapNote] = useState("");
  const [timeOffForm, setTimeOffForm] = useState({
    startDate: todayKey(),
    endDate: todayKey(),
    reason: "",
  });

  const features = me?.features || {};

  const fmtDay = useCallback(
    (iso) =>
      new Date(iso).toLocaleDateString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
        timeZone: timezone,
      }),
    [timezone],
  );
  const fmtTime = useCallback(
    (iso) =>
      new Date(iso).toLocaleTimeString(undefined, {
        hour: "numeric",
        minute: "2-digit",
        timeZone: timezone,
      }),
    [timezone],
  );
  const shiftLine = (s) =>
    `${fmtDay(s.startTime)} · ${fmtTime(s.startTime)}–${fmtTime(s.endTime)}`;

  const loadShifts = useCallback(async () => {
    const res = await client.get("/schedule");
    setShifts(res.data.shifts || []);
    setTimezone(res.data.timezone || undefined);
  }, [client]);

  // Past shifts, 4 weeks at a time going back.
  const PAST_STEP_WEEKS = 4;
  const loadMorePast = useCallback(async () => {
    setPastLoading(true);
    try {
      const DAY = 86400000;
      const to = pastWeeks === 0 ? new Date() : new Date(Date.now() - pastWeeks * 7 * DAY);
      const from = new Date(Date.now() - (pastWeeks + PAST_STEP_WEEKS) * 7 * DAY);
      const res = await client.get("/schedule", { params: { from: from.toISOString(), to: to.toISOString() } });
      const older = (res.data.shifts || []).filter((x) => new Date(x.endTime).getTime() <= Date.now());
      setPastShifts((prev) => {
        const seen = new Set((prev || []).map((x) => x._id));
        return [...(prev || []), ...older.filter((x) => !seen.has(x._id))];
      });
      setPastWeeks((w) => w + PAST_STEP_WEEKS);
      setTimezone(res.data.timezone || undefined);
    } catch (err) {
      setNotice({ severity: "error", text: errorText(err, "Couldn't load past shifts") });
    } finally {
      setPastLoading(false);
    }
  }, [client, pastWeeks]);

  useEffect(() => {
    if (me && !me.locked && tab === "shifts" && shiftView === "past" && pastShifts === null && !pastLoading) loadMorePast();
  }, [me, tab, shiftView, pastShifts, pastLoading, loadMorePast]);

  const loadTab = useCallback(
    async (which) => {
      try {
        if (which === "shifts") await loadShifts();
        if (which === "open") setOpenShifts((await client.get("/open-shifts")).data || []);
        if (which === "swaps") setSwaps((await client.get("/swaps")).data || []);
        if (which === "timeoff") setTimeOff((await client.get("/time-off")).data || []);
        if (which === "clock") {
          await loadShifts();
          setEntries((await client.get("/time-entries")).data || []);
        }
        if (which === "messages") setMessages((await client.get("/messages")).data || []);
      } catch (err) {
        setNotice({ severity: "error", text: errorText(err, "Couldn't load this") });
      }
    },
    [client, loadShifts],
  );

  const loadMe = useCallback(async () => {
    try {
      const res = await client.get("/me");
      setMe(res.data);
      if (res.data.facility?.timezone) setTimezone(res.data.facility.timezone);
    } catch (err) {
      setLoadError(
        err?.response?.status === 404
          ? "This link isn't active any more. Ask your scheduler to send you a new one."
          : "Couldn't load your schedule. Check your connection and try again.",
      );
    }
  }, [client]);

  useEffect(() => {
    relockRef.current = loadMe;
    loadMe();
  }, [loadMe]);

  const submitPin = async (mode, pin) => {
    try {
      const res = await client.post(`/pin/${mode}`, { pin });
      deviceRef.current = res.data.deviceToken;
      writeDevice(token, res.data.deviceToken);
      await loadMe();
      return null;
    } catch (err) {
      if (err?.response?.data?.errorCode === "PIN_ALREADY_SET" || err?.response?.data?.errorCode === "PIN_NOT_SET") {
        await loadMe();
      }
      const left = err?.response?.data?.attemptsLeft;
      return `${errorText(err, "Couldn't check your PIN. Try again.")}${left ? ` ${left} ${left === 1 ? "try" : "tries"} left.` : ""}`;
    }
  };

  const signOutDevice = async () => {
    try {
      await client.post("/pin/sign-out");
    } catch {
      /* already signed out */
    }
    deviceRef.current = null;
    writeDevice(token, null);
    setMe(null);
    await loadMe();
  };

  useEffect(() => {
    if (me && !me.locked) loadTab(tab);
  }, [me, tab, loadTab]);

  const run = async (fn, success) => {
    setBusy(true);
    setNotice(null);
    try {
      await fn();
      if (success) setNotice({ severity: "success", text: success });
      return true;
    } catch (err) {
      setNotice({ severity: "error", text: errorText(err, "Something went wrong") });
      return false;
    } finally {
      setBusy(false);
    }
  };

  // --- actions ---
  const confirmCallOut = async () => {
    const shift = callOutShift;
    setCallOutShift(null);
    await run(
      () => client.post(`/schedules/${shift._id}/call-out`),
      "Got it. Your scheduler has been told you can't make it.",
    );
    loadShifts();
  };

  const openSwap = async (shift) => {
    setSwapShift(shift);
    setSwapTo("");
    setSwapNote("");
    setSwapCandidates([]);
    try {
      const res = await client.get(`/swap-candidates/${shift._id}`);
      setSwapCandidates(res.data || []);
    } catch (err) {
      setNotice({ severity: "error", text: errorText(err, "Couldn't load coworkers") });
    }
  };

  const sendSwap = async () => {
    const shift = swapShift;
    setSwapShift(null);
    await run(
      () =>
        client.post(`/schedules/${shift._id}/swap`, {
          receiverStaffId: swapTo,
          note: swapNote,
        }),
      "Swap request sent.",
    );
  };

  const pickUp = async (coverage) => {
    let pending = false;
    const ok = await run(async () => {
      const res = await client.post("/open-shifts/pick-up", { coverageId: coverage._id });
      pending = Boolean(res.data?.pending);
    }, null);
    if (ok) {
      setNotice({
        severity: "success",
        text: pending ? "Requested. A supervisor will approve or decline it, and you'll get a message." : "It's yours. The shift is on your schedule.",
      });
      loadTab("open");
    }
  };

  const respondSwap = async (swap, decision) => {
    await run(
      () => client.post(`/swaps/${swap._id}/respond`, { decision }),
      decision === "accept" ? "Swap accepted." : "Swap declined.",
    );
    loadTab("swaps");
  };

  const requestTimeOff = async () => {
    const ok = await run(
      () => client.post("/time-off", timeOffForm),
      "Time off requested. Your scheduler will review it.",
    );
    if (ok) {
      setTimeOffForm({ startDate: todayKey(), endDate: todayKey(), reason: "" });
      loadTab("timeoff");
    }
  };

  const activeEntry = entries.find((e) => e.status === "in_progress");
  const openBreak = activeEntry?.breaks?.find((b) => !b.endAt);
  const now = Date.now();
  const clockableShift = shifts.find(
    (s) =>
      s.status === "scheduled" &&
      new Date(s.startTime).getTime() - 60 * 60 * 1000 <= now &&
      new Date(s.endTime).getTime() >= now,
  );

  const clock = async (path, success, withShift = false) => {
    const location = await getPunchLocation();
    await run(
      () =>
        client.post(path, {
          ...(withShift && clockableShift ? { scheduleId: clockableShift._id } : {}),
          ...(location ? { location } : {}),
        }),
      success,
    );
    loadTab("clock");
  };

  // --- render ---
  if (loadError) {
    return (
      <Container maxWidth="sm" sx={{ py: 6 }}>
        <Alert severity="warning">{loadError}</Alert>
        <Button
          variant="contained"
          href="/login?as=staff"
          sx={{ mt: 2, textTransform: "none", borderRadius: IOS.radius.round, bgcolor: IOS.blue, boxShadow: "none" }}
        >
          Send me my link again
        </Button>
      </Container>
    );
  }
  if (!me) {
    return (
      <Box sx={{ minHeight: "100vh", bgcolor: IOS.canvas, display: "flex", justifyContent: "center", pt: 12 }}>
        <CircularProgress />
      </Box>
    );
  }
  if (me.locked) {
    return (
      <PinScreen
        key={me.pin?.set ? "enter" : "choose"}
        firstName={me.staff?.firstName}
        facilityName={me.facility?.name}
        pinSet={Boolean(me.pin?.set)}
        onSubmit={submitPin}
      />
    );
  }

  const upcoming = shifts.filter((s) => new Date(s.endTime).getTime() > now);
  const nextShift = upcoming.find((s) => s.status === "scheduled" || s.status === "in_progress") || null;
  const rest = upcoming.filter((s) => s !== nextShift);
  // Group the rest by week: this week, next week, later.
  const weekStartMs = (() => {
    const d = new Date(now);
    const offset = (d.getDay() - (me.facility?.weekStartsOn ?? 0) + 7) % 7;
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - offset);
    return d.getTime();
  })();
  const WEEK_MS = 7 * 86400000;
  const laterGroups = [
    { label: "This week", shifts: rest.filter((s) => new Date(s.startTime).getTime() < weekStartMs + WEEK_MS) },
    {
      label: "Next week",
      shifts: rest.filter((s) => {
        const t = new Date(s.startTime).getTime();
        return t >= weekStartMs + WEEK_MS && t < weekStartMs + 2 * WEEK_MS;
      }),
    },
    { label: "Later", shifts: rest.filter((s) => new Date(s.startTime).getTime() >= weekStartMs + 2 * WEEK_MS) },
  ].filter((g) => g.shifts.length);
  // Past shifts grouped by week, newest first.
  const pastGroups = (() => {
    const list = [...(pastShifts || [])].sort((a, b) => new Date(b.startTime) - new Date(a.startTime));
    const groups = new Map();
    for (const x of list) {
      const t = new Date(x.startTime).getTime();
      const weeksAgo = Math.floor((weekStartMs - t) / WEEK_MS) + 1;
      const key = t >= weekStartMs ? 0 : weeksAgo;
      if (!groups.has(key)) {
        const start = new Date(weekStartMs - key * WEEK_MS);
        groups.set(key, {
          key,
          label:
            key === 0
              ? "This week"
              : key === 1
                ? "Last week"
                : `Week of ${start.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`,
          shifts: [],
          minutes: 0,
        });
      }
      const g = groups.get(key);
      g.shifts.push(x);
      if (x.status !== "call_out") g.minutes += (new Date(x.endTime) - new Date(x.startTime)) / 60000;
    }
    return [...groups.values()]
      .sort((a, b) => a.key - b.key)
      .map((g) => ({ ...g, hours: Math.round((g.minutes / 60) * 10) / 10 }));
  })();
  const relativeDay = (iso) => {
    const start = new Date(iso);
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);
    const day = new Date(start);
    day.setHours(0, 0, 0, 0);
    const diff = Math.round((day - today) / 86400000);
    if (diff === 0) return "today";
    if (diff === 1) return "tomorrow";
    if (diff > 1 && diff < 7) return `in ${diff} days`;
    return "";
  };
  const tabs = [
    { value: "shifts", label: "My shifts" },
    features.pickup && { value: "open", label: "Open shifts" },
    features.swaps && { value: "swaps", label: "Swaps" },
    { value: "timeoff", label: "Time off" },
    features.clockIn && { value: "clock", label: "Clock in" },
    features.messages && { value: "messages", label: "Messages" },
  ].filter(Boolean);

  const card = { p: 2, borderRadius: IOS.radius.card, bgcolor: IOS.surface, boxShadow: IOS.shadow, border: `1px solid ${IOS.hairline}` };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: IOS.canvas,
        fontFamily: IOS.font,
        "& .MuiTypography-root": { fontFamily: IOS.font },
        "& .MuiButton-root": { textTransform: "none", borderRadius: IOS.radius.round, fontWeight: 600, boxShadow: "none" },
        "& .MuiButton-contained": { bgcolor: IOS.blue, "&:hover": { bgcolor: "#0066DB" } },
        "& .MuiButton-containedError": { bgcolor: IOS.red, "&:hover": { bgcolor: "#E0352B" } },
        "& .MuiAlert-root": { borderRadius: "14px" },
        "& .MuiOutlinedInput-root": { borderRadius: "12px", bgcolor: IOS.surface },
        "& .MuiChip-root": { fontWeight: 600 },
      }}
    >
      <Container maxWidth="sm" sx={{ pt: { xs: 4, sm: 6 }, pb: 1.5 }}>
        <Typography sx={{ color: IOS.secondary, fontSize: 15, fontWeight: 500 }}>{me.facility?.name}</Typography>
        <Typography sx={{ fontSize: 34, fontWeight: 700, letterSpacing: "-0.025em", color: IOS.ink, lineHeight: 1.15 }}>
          Hi {String(me.staff?.name || "").split(" ")[0]}
        </Typography>
      </Container>

      <Box
        sx={{
          position: "sticky",
          top: 0,
          zIndex: 5,
          bgcolor: "rgba(245,245,247,0.85)",
          backdropFilter: "saturate(180%) blur(20px)",
          borderBottom: `1px solid ${IOS.hairline}`,
        }}
      >
        <Container maxWidth="sm">
          <Box
            role="tablist"
            aria-label="Sections"
            sx={{ display: "flex", gap: 1, overflowX: "auto", py: 1.25, scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}
          >
            {tabs.map((t) => {
              const active = tab === t.value;
              return (
                <Box
                  key={t.value}
                  component="button"
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setNotice(null);
                    setTab(t.value);
                  }}
                  sx={{
                    all: "unset",
                    flexShrink: 0,
                    cursor: "pointer",
                    px: 1.75,
                    py: 0.85,
                    borderRadius: IOS.radius.round,
                    fontSize: 14,
                    fontWeight: 600,
                    color: active ? "#fff" : IOS.ink,
                    bgcolor: active ? IOS.ink : IOS.surface,
                    boxShadow: active ? "none" : `inset 0 0 0 1px ${IOS.separator}`,
                    transition: "background-color 120ms ease",
                    "&:focus-visible": { boxShadow: `0 0 0 3px ${tint(IOS.blue, 0.35)}` },
                  }}
                >
                  {t.label}
                </Box>
              );
            })}
          </Box>
        </Container>
      </Box>

      <Container maxWidth="sm" sx={{ pb: 6, pt: 2 }}>

        {me.features?.texts && me.staff?.hasPhone && me.staff?.smsStatus !== "opted_in" && (
          <TextConsentCard
            client={client}
            staff={me.staff}
            onChanged={(smsStatus, confirmationSent) => {
              setMe((m) => ({ ...m, staff: { ...m.staff, smsStatus } }));
              setNotice({
                severity: "success",
                text: confirmationSent ? "Texts are on. A confirmation text is on its way." : "Texts are on.",
              });
            }}
          />
        )}
        {notice && (
          <Alert severity={notice.severity} sx={{ mb: 2 }} onClose={() => setNotice(null)}>
            {notice.text}
          </Alert>
        )}

        <StaffBidsCard client={client} card={card} />

        {tab === "shifts" && (
          <Box sx={{ display: "flex", p: "3px", mb: 2, borderRadius: "10px", bgcolor: "rgba(118,118,128,0.12)" }} role="tablist" aria-label="Which shifts">
            {[
              { value: "upcoming", label: "Upcoming" },
              { value: "past", label: "Past" },
            ].map((opt) => (
              <Box
                key={opt.value}
                component="button"
                type="button"
                role="tab"
                aria-selected={shiftView === opt.value}
                onClick={() => setShiftView(opt.value)}
                sx={{
                  all: "unset",
                  flex: 1,
                  textAlign: "center",
                  cursor: "pointer",
                  py: 0.75,
                  borderRadius: "8px",
                  fontSize: 14,
                  fontWeight: 600,
                  color: "#1D1D1F",
                  bgcolor: shiftView === opt.value ? "#fff" : "transparent",
                  boxShadow: shiftView === opt.value ? "0 1px 3px rgba(0,0,0,0.12)" : "none",
                }}
              >
                {opt.label}
              </Box>
            ))}
          </Box>
        )}

        {tab === "shifts" && shiftView === "past" && (
          <Stack spacing={2.5}>
            {pastShifts === null ? (
              <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
                <CircularProgress size={24} />
              </Box>
            ) : pastGroups.length === 0 ? (
              <Paper elevation={0} sx={{ ...card, textAlign: "center", py: 4 }}>
                <Typography sx={{ fontWeight: 700 }}>No past shifts in the last {pastWeeks} weeks</Typography>
              </Paper>
            ) : (
              pastGroups.map((group) => (
                <Box key={group.key}>
                  <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", mb: 1 }}>
                    <Typography sx={{ fontWeight: 700, fontSize: 13, px: 0.5, color: IOS.secondary, textTransform: "uppercase", letterSpacing: "0.05em" }}>{group.label}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {group.shifts.filter((x) => x.status !== "call_out").length} shift
                      {group.shifts.filter((x) => x.status !== "call_out").length === 1 ? "" : "s"} · {group.hours}h
                    </Typography>
                  </Box>
                  <Paper elevation={0} sx={{ ...card, p: 0 }}>
                    {group.shifts.map((x, i) => (
                      <Box key={x._id} sx={{ display: "flex", gap: 2, alignItems: "center", px: 2, py: 1.5, borderTop: i ? `1px solid ${IOS.hairline}` : "none" }}>
                        <Box sx={{ width: 44, textAlign: "center", flexShrink: 0 }}>
                          <Typography sx={{ fontSize: 12, color: "text.secondary", fontWeight: 600 }}>
                            {new Date(x.startTime).toLocaleDateString(undefined, { weekday: "short", timeZone: timezone })}
                          </Typography>
                          <Typography sx={{ fontSize: 20, fontWeight: 800, lineHeight: 1.1, color: "text.secondary" }}>
                            {new Date(x.startTime).toLocaleDateString(undefined, { day: "numeric", timeZone: timezone })}
                          </Typography>
                        </Box>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography sx={{ fontWeight: 700 }}>
                            {fmtTime(x.startTime)}–{fmtTime(x.endTime)}
                          </Typography>
                          <Typography variant="body2" color="text.secondary" noWrap>
                            {pretty(x.role)}
                            {x.unitArea ? `, ${pretty(x.unitArea)}` : ""}
                          </Typography>
                        </Box>
                        <Chip
                          size="small"
                          label={x.status === "call_out" ? "Called out" : x.status === "scheduled" || x.status === "completed" ? "Worked" : pretty(x.status)}
                          sx={{
                            fontWeight: 600,
                            bgcolor: x.status === "call_out" ? "rgba(255,59,48,0.1)" : "rgba(52,199,89,0.12)",
                            color: x.status === "call_out" ? "#D70015" : "#248A3D",
                          }}
                        />
                      </Box>
                    ))}
                  </Paper>
                </Box>
              ))
            )}
            {pastShifts !== null && (
              <Button onClick={loadMorePast} disabled={pastLoading} sx={{ textTransform: "none", alignSelf: "center" }}>
                {pastLoading ? "Loading…" : `Show earlier (before ${pastWeeks} weeks ago)`}
              </Button>
            )}
          </Stack>
        )}

        {tab === "shifts" && shiftView === "upcoming" && (
          <Stack spacing={2.5}>
            {upcoming.length === 0 && (
              <Paper elevation={0} sx={{ ...card, textAlign: "center", py: 4 }}>
                <Typography sx={{ fontWeight: 700 }}>No upcoming shifts</Typography>
                <Typography variant="body2" color="text.secondary">
                  {features.pickup ? "Check Open shifts to pick one up." : "You'll get a message when your schedule is out."}
                </Typography>
              </Paper>
            )}

            {nextShift && (
              <Paper elevation={0} sx={{ p: 2.75, borderRadius: "22px", color: "#fff", background: "linear-gradient(135deg, #0A84FF 0%, #0060DF 100%)", boxShadow: "0 10px 30px rgba(0,122,255,0.25)" }}>
                <Typography sx={{ opacity: 0.85, fontSize: 14 }}>
                  Your next shift{relativeDay(nextShift.startTime) ? `, ${relativeDay(nextShift.startTime)}` : ""}
                </Typography>
                <Typography sx={{ fontWeight: 800, fontSize: 26, lineHeight: 1.2, mt: 0.5 }}>
                  {fmtDay(nextShift.startTime)}
                </Typography>
                <Typography sx={{ fontWeight: 700, fontSize: 20 }}>
                  {fmtTime(nextShift.startTime)}–{fmtTime(nextShift.endTime)}
                </Typography>
                <Typography sx={{ opacity: 0.85, mt: 0.5 }}>
                  {pretty(nextShift.role)}
                  {nextShift.unitArea ? `, ${pretty(nextShift.unitArea)}` : ""}
                </Typography>
                {nextShift.status === "scheduled" && new Date(nextShift.startTime).getTime() > now && (
                  <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                    {features.swaps && (
                      <Button size="small" variant="contained" onClick={() => openSwap(nextShift)} sx={{ bgcolor: "#fff !important", color: "#0060DF", fontWeight: 700, px: 2 }}>
                        Swap
                      </Button>
                    )}
                    <Button size="small" onClick={() => setCallOutShift(nextShift)} sx={{ color: "#fff", bgcolor: "rgba(255,255,255,0.18)", px: 2, "&:hover": { bgcolor: "rgba(255,255,255,0.28)" } }}>
                      Can't make it
                    </Button>
                  </Stack>
                )}
              </Paper>
            )}

            {laterGroups.map((group) => (
              <Box key={group.label}>
                <Typography sx={{ fontWeight: 700, fontSize: 13, mb: 1, px: 0.5, color: IOS.secondary, textTransform: "uppercase", letterSpacing: "0.05em" }}>{group.label}</Typography>
                <Paper elevation={0} sx={{ ...card, p: 0 }}>
                  {group.shifts.map((s, i) => (
                    <Box key={s._id} sx={{ display: "flex", gap: 2, alignItems: "center", px: 2, py: 1.5, borderTop: i ? `1px solid ${IOS.hairline}` : "none" }}>
                      <Box sx={{ width: 44, textAlign: "center", flexShrink: 0 }}>
                        <Typography sx={{ fontSize: 12, color: "text.secondary", fontWeight: 600 }}>
                          {new Date(s.startTime).toLocaleDateString(undefined, { weekday: "short", timeZone: timezone })}
                        </Typography>
                        <Typography sx={{ fontSize: 20, fontWeight: 800, lineHeight: 1.1 }}>
                          {new Date(s.startTime).toLocaleDateString(undefined, { day: "numeric", timeZone: timezone })}
                        </Typography>
                      </Box>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography noWrap sx={{ fontWeight: 700, fontSize: 15 }}>
                          {fmtTime(s.startTime)}–{fmtTime(s.endTime)}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" noWrap>
                          {pretty(s.role)}
                          {s.unitArea ? `, ${pretty(s.unitArea)}` : ""}
                          {s.status !== "scheduled" ? `, ${pretty(s.status)}` : ""}
                        </Typography>
                      </Box>
                      {s.status === "scheduled" && new Date(s.startTime).getTime() > now && (
                        <Stack spacing={0.25} sx={{ flexShrink: 0, alignItems: "flex-end" }}>
                          {features.swaps && (
                            <Button size="small" onClick={() => openSwap(s)} sx={{ minWidth: 0, py: 0.25, px: 1, color: IOS.blue }}>
                              Swap
                            </Button>
                          )}
                          <Button size="small" onClick={() => setCallOutShift(s)} sx={{ minWidth: 0, py: 0.25, px: 1, whiteSpace: "nowrap", color: IOS.redText }}>
                            Can't make it
                          </Button>
                        </Stack>
                      )}
                    </Box>
                  ))}
                </Paper>
              </Box>
            ))}
          </Stack>
        )}

        {tab === "open" && (
          <Stack spacing={1.5}>
            {openShifts.length === 0 && (
              <Typography color="text.secondary">No open shifts you can take right now.</Typography>
            )}
            {openShifts.map((c) => (
              <Paper key={c._id} elevation={0} sx={card}>
                <Box display="flex" justifyContent="space-between" alignItems="center" gap={1}>
                  <Box>
                    <Typography sx={{ fontWeight: 700 }}>{shiftLine(c)}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {pretty(c.role)}
                      {c.unitArea ? ` · ${pretty(c.unitArea)}` : ""}
                      {c.remaining > 1 ? ` · ${c.remaining} spots` : ""}
                      {c.otCode ? ` · Overtime: ${pretty(c.otCode)}` : ""}
                    </Typography>
                    {c.needsApproval && !c.requested && (
                      <Typography variant="body2" sx={{ color: IOS.secondary, fontSize: 13 }}>Needs a supervisor's approval</Typography>
                    )}
                  </Box>
                  {c.requested ? (
                    <Chip label="Requested" sx={{ flexShrink: 0 }} />
                  ) : (
                    <Button variant="contained" disabled={busy} onClick={() => pickUp(c)} sx={{ textTransform: "none", whiteSpace: "nowrap", flexShrink: 0 }}>
                      {c.needsApproval ? "Request" : "Pick up"}
                    </Button>
                  )}
                </Box>
              </Paper>
            ))}
          </Stack>
        )}

        {tab === "swaps" && (
          <Stack spacing={1.5}>
            {swaps.length === 0 && <Typography color="text.secondary">No swap requests.</Typography>}
            {swaps.map((sw) => {
              const mine = String(sw.requesterStaffId?._id || sw.requesterStaffId) === String(me.staff._id);
              const shift = sw.scheduleId;
              return (
                <Paper key={sw._id} elevation={0} sx={card}>
                  <Typography sx={{ fontWeight: 700 }}>
                    {shift?.startTime ? shiftLine(shift) : "Shift"}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {mine
                      ? `You asked ${sw.receiverStaffId?.name || "a coworker"} to take it`
                      : `${sw.requesterStaffId?.name || "A coworker"} asked you to take it`}
                    {" · "}
                    {SWAP_STATUS[sw.status] || pretty(sw.status)}
                  </Typography>
                  {!mine && sw.status === "pending_receiver" && (
                    <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
                      <Button size="small" variant="contained" disabled={busy} onClick={() => respondSwap(sw, "accept")} sx={{ textTransform: "none" }}>
                        Accept
                      </Button>
                      <Button size="small" variant="outlined" disabled={busy} onClick={() => respondSwap(sw, "deny")} sx={{ textTransform: "none" }}>
                        Decline
                      </Button>
                    </Stack>
                  )}
                </Paper>
              );
            })}
          </Stack>
        )}

        {tab === "timeoff" && (
          <Stack spacing={2}>
            <Paper elevation={0} sx={card}>
              <Typography sx={{ fontWeight: 700, mb: 1.5 }}>Request time off</Typography>
              <Stack spacing={1.5}>
                <Stack direction="row" spacing={1.5}>
                  <TextField
                    type="date"
                    label="From"
                    size="small"
                    fullWidth
                    value={timeOffForm.startDate}
                    onChange={(e) => setTimeOffForm({ ...timeOffForm, startDate: e.target.value })}
                    InputLabelProps={{ shrink: true }}
                  />
                  <TextField
                    type="date"
                    label="To"
                    size="small"
                    fullWidth
                    value={timeOffForm.endDate}
                    onChange={(e) => setTimeOffForm({ ...timeOffForm, endDate: e.target.value })}
                    InputLabelProps={{ shrink: true }}
                  />
                </Stack>
                <TextField
                  label="Reason (optional)"
                  size="small"
                  value={timeOffForm.reason}
                  onChange={(e) => setTimeOffForm({ ...timeOffForm, reason: e.target.value })}
                />
                <Button variant="contained" disabled={busy} onClick={requestTimeOff} sx={{ textTransform: "none" }}>
                  Send request
                </Button>
              </Stack>
            </Paper>
            {timeOff.map((t) => {
              const status = TIME_OFF_STATUS[t.status] || { label: pretty(t.status), color: "default" };
              return (
                <Paper key={t._id} elevation={0} sx={card}>
                  <Box display="flex" justifyContent="space-between" alignItems="center">
                    <Typography sx={{ fontWeight: 600 }}>
                      {fmtDay(t.startTime)}
                      {fmtDay(t.startTime) !== fmtDay(new Date(new Date(t.endTime).getTime() - 1)) &&
                        ` – ${fmtDay(new Date(new Date(t.endTime).getTime() - 1))}`}
                    </Typography>
                    <Chip size="small" color={status.color} label={status.label} />
                  </Box>
                  {t.reason && (
                    <Typography variant="body2" color="text.secondary">{t.reason}</Typography>
                  )}
                </Paper>
              );
            })}
          </Stack>
        )}

        {tab === "clock" && (
          <Paper elevation={0} sx={card}>
            {activeEntry ? (
              <Stack spacing={1.5}>
                <Typography sx={{ fontWeight: 700 }}>
                  Clocked in at {fmtTime(activeEntry.clockInAt)}
                  {openBreak ? ` · on break since ${fmtTime(openBreak.startAt)}` : ""}
                </Typography>
                <Stack direction="row" spacing={1}>
                  {openBreak ? (
                    <Button variant="outlined" disabled={busy} onClick={() => clock("/breaks/end", "Break ended.")} sx={{ textTransform: "none" }}>
                      End break
                    </Button>
                  ) : (
                    <Button variant="outlined" disabled={busy} onClick={() => clock("/breaks/start", "Break started.")} sx={{ textTransform: "none" }}>
                      Start break
                    </Button>
                  )}
                  <Button variant="contained" color="error" disabled={busy} onClick={() => clock("/clock-out", "Clocked out.")} sx={{ textTransform: "none" }}>
                    Clock out
                  </Button>
                </Stack>
              </Stack>
            ) : (
              <Stack spacing={1.5}>
                <Typography sx={{ fontWeight: 700 }}>
                  {clockableShift ? `Your shift: ${shiftLine(clockableShift)}` : "No shift starting soon."}
                </Typography>
                <Button
                  variant="contained"
                  disabled={busy || !clockableShift}
                  onClick={() => clock("/clock-in", "Clocked in.", true)}
                  sx={{ textTransform: "none", py: 1.2 }}
                >
                  Clock in
                </Button>
                <Typography variant="caption" color="text.secondary">
                  Your location may be checked when you clock in.
                </Typography>
              </Stack>
            )}
          </Paper>
        )}

        {tab === "messages" && (
          <Stack spacing={1.5}>
            {messages.length === 0 && <Typography color="text.secondary">No messages.</Typography>}
            {messages.map((m) => (
              <Paper key={m._id} elevation={0} sx={card}>
                {m.subject && <Typography sx={{ fontWeight: 700 }}>{m.subject}</Typography>}
                <Typography sx={{ whiteSpace: "pre-wrap" }}>{m.body}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {m.createdAt ? `${fmtDay(m.createdAt)} ${fmtTime(m.createdAt)}` : ""}
                </Typography>
              </Paper>
            ))}
          </Stack>
        )}

        <Box sx={{ mt: 5, textAlign: "center" }}>
          <Typography sx={{ fontSize: 12, color: IOS.secondary }}>
            This is your personal link. Don't share it. Powered by WiserShifts.
          </Typography>
          {me.pin?.required && (
            <Button size="small" onClick={signOutDevice} sx={{ mt: 1, color: IOS.blue }}>
              Sign out on this device
            </Button>
          )}
        </Box>
      </Container>

      <Dialog open={Boolean(callOutShift)} onClose={() => setCallOutShift(null)} fullWidth maxWidth="xs" PaperProps={{ sx: { borderRadius: "18px" } }}>
        <DialogTitle sx={{ fontWeight: 800 }}>Can't make this shift?</DialogTitle>
        <DialogContent>
          <Typography>
            {callOutShift ? shiftLine(callOutShift) : ""}. We'll let your scheduler know
            right away so they can find cover.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setCallOutShift(null)}>Keep shift</Button>
          <Button color="error" variant="contained" onClick={confirmCallOut} sx={{ textTransform: "none" }}>
            I can't make it
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(swapShift)} onClose={() => setSwapShift(null)} fullWidth maxWidth="xs" PaperProps={{ sx: { borderRadius: "18px" } }}>
        <DialogTitle sx={{ fontWeight: 800 }}>Ask someone to swap</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {swapShift ? shiftLine(swapShift) : ""}
          </Typography>
          {swapCandidates.length === 0 ? (
            <Typography color="text.secondary">No coworkers are free for this shift.</Typography>
          ) : (
            <Stack spacing={2}>
              <TextField select label="Coworker" value={swapTo} onChange={(e) => setSwapTo(e.target.value)}>
                {swapCandidates.map((c) => (
                  <MenuItem key={c.staffId} value={c.staffId}>{c.name}</MenuItem>
                ))}
              </TextField>
              <TextField label="Note (optional)" value={swapNote} onChange={(e) => setSwapNote(e.target.value)} />
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setSwapShift(null)}>Cancel</Button>
          <Button variant="contained" disabled={!swapTo} onClick={sendSwap} sx={{ textTransform: "none" }}>
            Send request
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
