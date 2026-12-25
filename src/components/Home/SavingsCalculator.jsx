import { useEffect, useMemo, useState } from "react";
import { Box, Button, CircularProgress, Container, GlobalStyles, InputAdornment, TextField, Typography } from "@mui/material";
import { FiArrowRight, FiCheck, FiLink, FiMail, FiPrinter } from "react-icons/fi";
import { Link as RouterLink, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../../config/api";
import { trackEvent } from "../../utils/analytics";
import { getFirstTouch } from "../../utils/firstTouch";
import { usePageMetadata } from "../../utils/pageMetadata";
import { estimate, LIMITS } from "../../utils/savings";
import Footer from "../Shared/Footer";
import { NewsletterOptIn } from "./EmailCapture";
import { DEMO_URL } from "./roleContent";

const INK = "#0F172A";
const BLUE = "#2563EB";
const GREEN = "#067647";
const MUTED = "#475467";
const LINE = "Cut agency and overtime spend. Happier staff.";

const usd = (n) => `$${Math.round(Number(n) || 0).toLocaleString("en-US")}`;
// Results are estimates, so they're shown to the nearest $100.
const money = (n) => usd(Math.round((Number(n) || 0) / 100) * 100);
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

const FIELDS = [
  { key: "locations", label: "Locations", inputMode: "numeric" },
  { key: "people", label: "People on your team", inputMode: "numeric", helper: "Everyone who works shifts, all locations" },
  { key: "hourlyPay", label: "Average hourly pay", inputMode: "decimal", start: "$" },
  { key: "overtimePercent", label: "Overtime, share of hours", inputMode: "decimal", end: "%", helper: "A guess is fine. Many teams are at 5–10%" },
  { key: "agencyHoursPerWeek", label: "Staffing agency or temp hours a week", inputMode: "numeric", helper: "All locations together. 0 if you don't use one", wide: true },
];

const DEFAULTS = Object.fromEntries(Object.entries(LIMITS).map(([k, [, , d]]) => [k, String(d)]));

const card = { borderRadius: "20px", border: "1px solid #E4E7EC", bgcolor: "#fff" };

function Row({ label, value, tone = "#fff", dark = true }) {
  return (
    <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2, py: 1.4, borderTop: `1px solid ${dark ? "rgba(255,255,255,0.12)" : "#EAECF0"}` }}>
      <Typography sx={{ color: dark ? "rgba(255,255,255,0.8)" : MUTED, fontSize: 15 }}>{label}</Typography>
      <Typography sx={{ color: tone, fontWeight: 800, fontSize: 15, fontVariantNumeric: "tabular-nums" }}>{value}</Typography>
    </Box>
  );
}

function Bars({ title, today, after, saved, note }) {
  const max = Math.max(today, 1);
  const bar = (w, color) => <Box sx={{ height: 12, borderRadius: 999, bgcolor: color, width: `${Math.max(2, (w / max) * 100)}%` }} />;
  return (
    <Box sx={{ ...card, p: { xs: 2.5, md: 3 } }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", mb: 2 }}>
        <Typography sx={{ fontWeight: 900, color: INK, fontSize: "1.1rem" }}>{title}</Typography>
        <Typography sx={{ fontWeight: 900, color: GREEN }}>−{money(saved)}</Typography>
      </Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "#667085", mb: 0.75 }}>
        <span>Today</span>
        <span>{money(today)}</span>
      </Box>
      {bar(today, "#CBD5E1")}
      <Box sx={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 800, color: INK, mt: 2, mb: 0.75 }}>
        <span>With WiserShifts</span>
        <span>{money(after)}</span>
      </Box>
      {bar(after, BLUE)}
      <Typography sx={{ mt: 2.25, color: MUTED, fontSize: 14, lineHeight: 1.55 }}>{note}</Typography>
    </Box>
  );
}

const paybackText = (weeks) => (weeks === 0 ? "Your size is on the free plan." : weeks ? `Pays for itself in about ${weeks} weeks.` : "");

/**
 * The one public calculator: five numbers in, agency and overtime spend
 * before and after, what goes to your own team, and a snapshot to keep
 * (link, email or print). /savings/:code opens a saved snapshot.
 */
export default function SavingsCalculator() {
  const { code } = useParams();
  const [values, setValues] = useState(DEFAULTS);
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [newsletter, setNewsletter] = useState(false);
  const [website, setWebsite] = useState(""); // honeypot
  const [saving, setSaving] = useState("");
  const [link, setLink] = useState("");
  const [shared, setShared] = useState(null);
  const [loading, setLoading] = useState(Boolean(code));
  usePageMetadata(
    "Savings calculator: agency and overtime spend | WiserShifts",
    "Five numbers, one minute: see what your shift team could save on staffing agency and overtime spend, and how much goes to your own people instead.",
  );

  useEffect(() => {
    if (!code) return;
    let live = true;
    api
      .get(`/marketing/savings/${encodeURIComponent(code)}`)
      .then(({ data }) => {
        if (!live) return;
        setShared(data);
        setValues(Object.fromEntries(Object.keys(DEFAULTS).map((k) => [k, String(data.inputs?.[k] ?? DEFAULTS[k])])));
        setCompany(data.company || "");
        setLink(data.link || "");
      })
      .catch(() => live && toast.info("That snapshot link didn't open. Here's the calculator with sample numbers."))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [code]);

  const est = useMemo(() => estimate(values), [values]);
  const e = est.cases.expected;
  const { people, locations } = est.inputs;

  const set = (k) => (ev) => {
    setValues((v) => ({ ...v, [k]: ev.target.value }));
    setLink("");
  };

  const save = async (withEmail) => {
    if (withEmail && !isEmail(email.trim())) {
      toast.error("Enter a valid email address");
      return;
    }
    setSaving(withEmail ? "email" : "link");
    try {
      const { data } = await api.post("/marketing/savings", {
        inputs: est.inputs,
        company,
        email: withEmail ? email.trim() : undefined,
        newsletter: withEmail ? newsletter : undefined,
        utm: getFirstTouch() || undefined,
        website,
      });
      if (data.link) setLink(data.link);
      trackEvent("savings_snapshot", { action: withEmail ? "email" : "link", net_savings: e.net, people, locations });
      if (withEmail) toast.success(data.emailed ? "Sent. Check your inbox." : "Saved. The email didn't go out, so copy the link below.");
      else if (data.link) {
        try {
          await navigator.clipboard.writeText(data.link);
          toast.success("Link copied");
        } catch {
          toast.success("Link ready below");
        }
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Couldn't save that. Try again.");
    } finally {
      setSaving("");
    }
  };

  const print = () => {
    trackEvent("savings_snapshot", { action: "print", net_savings: e.net, people, locations });
    window.print();
  };

  const forWho = shared && company ? ` for ${company}` : "";

  return (
    <>
      <GlobalStyles
        styles={{
          "@media print": {
            ".MuiAppBar-root, .no-print, .Toastify": { display: "none !important" },
            body: { background: "#fff !important" },
            "@page": { margin: "0.4in" },
            html: { zoom: 0.74 },
            ".print-tight": { paddingTop: "0 !important", marginTop: "16px !important" },
            ".print-header": { paddingTop: "20px !important", paddingBottom: "20px !important" },
            ".print-2col": { gridTemplateColumns: "1fr 1fr !important" },
            ".print-3col": { gridTemplateColumns: "repeat(3, 1fr) !important" },
            ".print-gap": { marginTop: "20px !important" },
            ".print-dark": { WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" },
          },
        }}
      />
      <Box sx={{ bgcolor: "#F8FAFC", pb: { xs: 6, md: 9 } }}>
        <Box
          className="print-dark print-header"
          sx={{
            bgcolor: INK,
            color: "#fff",
            pt: { xs: 5, md: 7 },
            pb: { xs: 11, md: 13 },
            backgroundImage: "radial-gradient(circle at 85% 10%, rgba(37,99,235,0.32), transparent 40%)",
          }}
        >
          <Container maxWidth="lg">
            <Typography sx={{ color: "#93C5FD", fontWeight: 800, fontSize: "0.78rem", textTransform: "uppercase", letterSpacing: "0.14em" }}>
              Savings snapshot{forWho}
            </Typography>
            <Typography component="h1" sx={{ maxWidth: 900, mt: 1.5, fontSize: { xs: "2.2rem", md: "3.2rem" }, fontWeight: 900, lineHeight: 1.05, letterSpacing: "-0.035em" }}>
              {shared ? `About ${money(e.net)} a year back in your budget.` : "What could you save on agency and overtime spend?"}
            </Typography>
            <Typography sx={{ maxWidth: 720, mt: 2, color: "rgba(255,255,255,0.78)", fontSize: { xs: "1rem", md: "1.12rem" }, lineHeight: 1.6 }}>
              {shared
                ? "Here's the estimate we put together. Change any number to see it move."
                : "For any team that works in shifts. Five numbers; rough guesses are fine."}
            </Typography>
          </Container>
        </Box>

        <Container maxWidth="lg" className="print-tight" sx={{ mt: { xs: -8, md: -9 } }}>
          {loading ? (
            <Box sx={{ ...card, p: 6, display: "grid", placeItems: "center" }}>
              <CircularProgress />
            </Box>
          ) : (
            <>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1.1fr 1fr" }, gap: 2.5, alignItems: "start" }}>
                <Box className="no-print" sx={{ ...card, p: { xs: 2.5, md: 3.5 } }}>
                  <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2.25 }}>
                    {FIELDS.map((f) => (
                      <TextField
                        key={f.key}
                        label={f.label}
                        value={values[f.key]}
                        onChange={set(f.key)}
                        helperText={f.helper}
                        sx={{ gridColumn: f.wide ? { sm: "1 / -1" } : undefined }}
                        slotProps={{
                          htmlInput: { inputMode: f.inputMode, "aria-label": f.label },
                          input: {
                            startAdornment: f.start ? <InputAdornment position="start">{f.start}</InputAdornment> : undefined,
                            endAdornment: f.end ? <InputAdornment position="end">{f.end}</InputAdornment> : undefined,
                          },
                        }}
                      />
                    ))}
                  </Box>
                  <Typography sx={{ mt: 2.5, color: "#667085", fontSize: 13, lineHeight: 1.6 }}>
                    We assume overtime is paid at 1.5× and agency staff cost about 2× your pay rate. Every hour moved off agency or
                    overtime is still worked, by your own team at regular pay, and that's counted.
                  </Typography>
                </Box>

                <Box className="print-dark" sx={{ borderRadius: "20px", bgcolor: INK, color: "#fff", p: { xs: 2.5, md: 3.5 } }}>
                  <Typography sx={{ color: "#93C5FD", fontWeight: 800, fontSize: 13 }}>Estimated savings a year</Typography>
                  <Typography sx={{ fontSize: { xs: "2.8rem", md: "3.4rem" }, fontWeight: 900, letterSpacing: "-0.04em", lineHeight: 1.1, my: 1, fontVariantNumeric: "tabular-nums" }}>
                    {money(e.net)}
                  </Typography>
                  <Row label="Staffing agency spend" value={`−${money(e.agencySaved)}`} />
                  <Row label="Overtime spend" value={`−${money(e.overtimeSaved)}`} />
                  <Row label="Paid to your own team instead" value={`+${money(e.toTeam)}`} tone="#86EFAC" />
                  <Typography sx={{ mt: 1.5, color: "rgba(255,255,255,0.75)", fontSize: 14 }}>
                    {e.net > 0 ? paybackText(e.paybackWeeks) : "With no agency hours or overtime, there's nothing here to cut."}
                  </Typography>
                </Box>
              </Box>

              {e.net > 0 && (
                <>
                  <Typography component="h2" className="print-gap" sx={{ mt: { xs: 6, md: 8 }, mb: 0.75, fontWeight: 900, color: INK, fontSize: { xs: "1.6rem", md: "2rem" }, letterSpacing: "-0.03em" }}>
                    Before and after
                  </Typography>
                  <Typography sx={{ color: MUTED, mb: 3 }}>
                    {LINE} A {people.toLocaleString("en-US")}-person team, {locations} location{locations === 1 ? "" : "s"}.
                  </Typography>
                  <Box className="print-2col" sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2.5 }}>
                    <Bars
                      title="Staffing agency spend"
                      today={est.today.agency}
                      after={e.agencyAfter}
                      saved={e.agencySaved}
                      note="Open shifts go to your own team first. A staffing agency becomes the last call, not the first."
                    />
                    <Bars
                      title="Overtime spend"
                      today={est.today.overtime}
                      after={e.overtimeAfter}
                      saved={e.overtimeSaved}
                      note="See who's about to go over 40 hours before the shift, not on payday."
                    />
                  </Box>

                  <Box className="print-2col" sx={{ mt: 2.5, borderRadius: "20px", bgcolor: "#ECFDF3", border: "1px solid #ABEFC6", p: { xs: 2.5, md: 3.5 }, display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1.3fr" }, gap: 3 }}>
                    <Box>
                      <Typography sx={{ fontWeight: 900, color: "#05603A" }}>Your team</Typography>
                      <Typography sx={{ fontWeight: 900, color: GREEN, fontSize: "2.4rem", letterSpacing: "-0.03em", lineHeight: 1.15 }}>{money(e.toTeam)}</Typography>
                      <Typography sx={{ color: "#05603A", fontSize: 14, lineHeight: 1.5 }}>
                        a year to your own people instead: the same hours, worked by your team at regular pay. Net, you keep {money(e.net)}.
                      </Typography>
                    </Box>
                    <Box sx={{ display: "grid", gap: 1.25, alignContent: "center", color: "#05603A", fontSize: 15 }}>
                      <span><b>Fair:</b> extra shifts go first to people who want the hours, not the same tired few.</span>
                      <span><b>Fewer doubles:</b> about {e.fewerOvertimeShifts.toLocaleString("en-US")} fewer overtime shifts a year.</span>
                      <span><b>Predictable:</b> schedules out early, swaps and time off in a tap.</span>
                    </Box>
                  </Box>

                  <Box className="print-3col" sx={{ mt: 2.5, display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" }, gap: 2 }}>
                    {[
                      ["If it goes slowly", est.cases.slow, false],
                      ["Expected", e, true],
                      ["If your team takes to it", est.cases.strong, false],
                    ].map(([label, c, main]) => (
                      <Box key={label} sx={{ ...card, p: 2.25, border: main ? `2px solid ${BLUE}` : card.border }}>
                        <Typography sx={{ fontSize: 13, fontWeight: main ? 800 : 500, color: main ? BLUE : "#667085" }}>{label}</Typography>
                        <Typography sx={{ fontWeight: 900, color: INK, fontSize: "1.5rem", fontVariantNumeric: "tabular-nums" }}>
                          {money(c.net)}
                          <Box component="span" sx={{ fontSize: 13, color: "#667085", fontWeight: 500 }}> /yr</Box>
                        </Typography>
                        <Typography sx={{ fontSize: 13, color: "#667085" }}>{c.paybackWeeks === 0 ? "free plan" : c.paybackWeeks ? `pays back in ${c.paybackWeeks} weeks` : ""}</Typography>
                      </Box>
                    ))}
                  </Box>
                </>
              )}

              <Box className="no-print" sx={{ ...card, mt: { xs: 5, md: 6 }, p: { xs: 2.5, md: 3.5 }, display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 3 }}>
                <Box>
                  <Typography sx={{ fontWeight: 900, color: INK, fontSize: "1.25rem" }}>Keep this snapshot</Typography>
                  <Typography sx={{ color: MUTED, mt: 0.75, lineHeight: 1.55 }}>
                    Email it to yourself, copy a link to send your boss, or print a one-page copy.
                  </Typography>
                  {link && (
                    <Box sx={{ mt: 2, p: 1.5, borderRadius: "12px", bgcolor: "#F2F4F7", fontSize: 14, wordBreak: "break-all", display: "flex", gap: 1, alignItems: "center" }}>
                      <FiCheck color={GREEN} />
                      <a href={link}>{link}</a>
                    </Box>
                  )}
                </Box>
                <Box sx={{ display: "grid", gap: 1.5 }}>
                  <TextField size="small" label="Company (optional)" value={company} onChange={(ev) => setCompany(ev.target.value.slice(0, 120))} />
                  <TextField size="small" label="Email" type="email" value={email} onChange={(ev) => setEmail(ev.target.value)} />
                  <Box sx={{ position: "absolute", left: -9999 }} aria-hidden>
                    <input tabIndex={-1} autoComplete="off" value={website} onChange={(ev) => setWebsite(ev.target.value)} name="website" />
                  </Box>
                  <NewsletterOptIn checked={newsletter} onChange={setNewsletter} />
                  <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                    <Button variant="contained" disableElevation startIcon={saving === "email" ? <CircularProgress size={16} color="inherit" /> : <FiMail />} disabled={Boolean(saving)} onClick={() => save(true)} sx={{ textTransform: "none", fontWeight: 800, borderRadius: "10px", bgcolor: BLUE }}>
                      Email me this
                    </Button>
                    <Button variant="outlined" startIcon={saving === "link" ? <CircularProgress size={16} /> : <FiLink />} disabled={Boolean(saving)} onClick={() => save(false)} sx={{ textTransform: "none", fontWeight: 800, borderRadius: "10px" }}>
                      Copy a link
                    </Button>
                    <Button variant="text" startIcon={<FiPrinter />} onClick={print} sx={{ textTransform: "none", fontWeight: 800 }}>
                      Print
                    </Button>
                  </Box>
                </Box>
              </Box>

              <Box sx={{ mt: 4, display: "flex", flexWrap: "wrap", gap: 2, alignItems: "center", justifyContent: "space-between", borderTop: "1px solid #E4E7EC", pt: 3 }}>
                <Typography sx={{ color: "#667085", fontSize: 13, lineHeight: 1.6, maxWidth: 680 }}>
                  An estimate from the numbers above: {people.toLocaleString("en-US")} people at ${est.inputs.hourlyPay.toLocaleString("en-US", { maximumFractionDigits: 2 })} an hour,{" "}
                  {est.inputs.overtimePercent}% overtime, {est.inputs.agencyHoursPerWeek.toLocaleString("en-US")} agency hours a week, about{" "}
                  {est.assumptions.hoursPerPerson.toLocaleString("en-US")} paid hours per person a year, and WiserShifts at list price
                  ({est.price ? `${usd(est.price)} a year` : "free"}). Expected: 25% fewer overtime hours and 30% fewer agency hours.
                  Your results depend on how you use it.
                </Typography>
                <Box className="no-print" sx={{ display: "flex", gap: 1 }}>
                  <Button component="a" href={DEMO_URL} target="_blank" rel="noopener noreferrer" variant="contained" disableElevation endIcon={<FiArrowRight />} sx={{ textTransform: "none", fontWeight: 800, borderRadius: "10px", bgcolor: BLUE }}>
                    See it with your schedule
                  </Button>
                  <Button component={RouterLink} to="/signup-tenant" variant="outlined" sx={{ textTransform: "none", fontWeight: 800, borderRadius: "10px" }}>
                    Start free
                  </Button>
                </Box>
              </Box>
            </>
          )}
        </Container>
      </Box>
      <Box className="no-print">
        <Footer />
      </Box>
    </>
  );
}
