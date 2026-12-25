import { Box, Button, Container, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import {
  FiArrowRight,
  FiClock,
  FiDollarSign,
  FiMessageCircle,
  FiRepeat,
  FiDownload,
  FiAlertTriangle,
} from "react-icons/fi";

import Footer from "../Shared/Footer";
import { estimate } from "../../utils/savings";
import { DEMO_URL, NOT_AN_AGENCY } from "./roleContent";
import {
  BLUE,
  EVERYDAY,
  INDUSTRIES,
  HOME_FAQ,
  HOW_IT_WORKS,
  INK,
  LOCATIONS_POINTS,
  MUTED,
  NAVBAR_HEIGHT,
  TOGGLES,
} from "./industryContent";
import { CheckLine, ClosingCta, Section, SectionTitle } from "./MarketingParts";

const EVERYDAY_ICONS = {
  callout: FiAlertTriangle,
  swap: FiRepeat,
  clock: FiClock,
  overtime: FiDollarSign,
  messages: FiMessageCircle,
  payroll: FiDownload,
};

// The sample snapshot in the hero: the same math as the calculator.
const SAMPLE = estimate({ locations: 1, people: 60, hourlyPay: 18, overtimePercent: 8, agencyHoursPerWeek: 120 }).cases.expected;
const usd = (n) => `$${(Math.round(n / 100) * 100).toLocaleString("en-US")}`;

function SavingsCard() {
  const row = (label, value, tone) => (
    <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2, py: 1.2, borderTop: "1px solid #EAECF0" }}>
      <Typography sx={{ color: "#475467", fontSize: "0.92rem" }}>{label}</Typography>
      <Typography sx={{ color: tone, fontWeight: 800, fontSize: "0.92rem", fontVariantNumeric: "tabular-nums" }}>{value}</Typography>
    </Box>
  );
  return (
    <Box sx={{ bgcolor: "#fff", borderRadius: "24px", p: { xs: 3, md: 3.5 }, boxShadow: "0 30px 60px rgba(0,0,0,0.35)", maxWidth: 400, width: "100%", justifySelf: { md: "end" } }}>
      <Typography sx={{ color: "#475467", fontSize: "0.8rem", fontWeight: 800 }}>A 60-person team could save</Typography>
      <Typography sx={{ color: "#067647", fontWeight: 900, fontSize: "2.8rem", letterSpacing: "-0.04em", lineHeight: 1.15, mb: 1.5 }}>
        {usd(SAMPLE.net)}
        <Box component="span" sx={{ fontSize: "0.95rem", color: "#667085", fontWeight: 600, letterSpacing: 0 }}> a year</Box>
      </Typography>
      {row("Staffing agency spend", `−${usd(SAMPLE.agencySaved)}`, INK)}
      {row("Overtime spend", `−${usd(SAMPLE.overtimeSaved)}`, INK)}
      {row("Paid to your own team instead", `+${usd(SAMPLE.toTeam)}`, "#067647")}
      <Button component={RouterLink} to="/savings" endIcon={<FiArrowRight />} sx={{ mt: 1, px: 0, textTransform: "none", fontWeight: 800, color: BLUE }}>
        Try it with your numbers
      </Button>
    </Box>
  );
}

const SAVINGS_WAYS = [
  { title: "Your own team first", text: "Open shifts are texted to your own people who are free and won't go into overtime. The first yes gets it." },
  { title: "Overtime you see coming", text: "See who's close to 40 hours before you schedule them, not on payday." },
  { title: "Agency as the last call", text: "A staffing agency only gets the shifts your own team can't cover." },
];

function LocationsMock() {
  const rows = [
    { name: "North", status: "All shifts filled", tone: "#067647", bg: "#ECFDF3" },
    { name: "Downtown", status: "2 open shifts", tone: "#B54708", bg: "#FFFAEB" },
    { name: "East", status: "1 person near overtime", tone: "#B42318", bg: "#FEF3F2" },
    { name: "Airport", status: "All shifts filled", tone: "#067647", bg: "#ECFDF3" },
  ].sort((a, b) => (a.tone === "#B42318" ? -1 : b.tone === "#B42318" ? 1 : 0));
  return (
    <Box sx={{ borderRadius: "20px", border: "1px solid #EAECF0", bgcolor: "#fff", p: 2.5, boxShadow: "0 24px 48px rgba(16,24,40,0.08)" }}>
      <Typography sx={{ fontWeight: 900, color: INK, mb: 1.5 }}>All locations · This week</Typography>
      {rows.map((r) => (
        <Box key={r.name} sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", py: 1.4, borderTop: "1px solid #F2F4F7" }}>
          <Typography sx={{ fontWeight: 800, color: INK }}>{r.name}</Typography>
          <Box sx={{ px: 1.25, py: 0.4, borderRadius: 999, bgcolor: r.bg, color: r.tone, fontSize: "0.82rem", fontWeight: 800 }}>
            {r.status}
          </Box>
        </Box>
      ))}
    </Box>
  );
}

function TogglesMock() {
  return (
    <Box sx={{ borderRadius: "20px", border: "1px solid #EAECF0", bgcolor: "#fff", p: 2.5, boxShadow: "0 24px 48px rgba(16,24,40,0.08)" }}>
      <Typography sx={{ fontWeight: 900, color: INK, mb: 1 }}>Your features</Typography>
      {TOGGLES.map((t) => (
        <Box key={t.label} sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", py: 1.25, borderTop: "1px solid #F2F4F7" }}>
          <Typography sx={{ color: "#344054", fontWeight: 650 }}>{t.label}</Typography>
          <Box sx={{ width: 40, height: 24, borderRadius: 999, bgcolor: t.on ? BLUE : "#D0D5DD", position: "relative", flexShrink: 0 }}>
            <Box sx={{ position: "absolute", top: 3, left: t.on ? 19 : 3, width: 18, height: 18, borderRadius: "50%", bgcolor: "#fff" }} />
          </Box>
        </Box>
      ))}
      <Box sx={{ mt: 1.5, p: 1.5, borderRadius: "12px", bgcolor: "#FFFAEB", color: "#93370D", fontSize: "0.88rem", lineHeight: 1.45 }}>
        Before you switch: we tell you what will change for your team.
      </Box>
    </Box>
  );
}

export default function Home() {
  return (
    <>
      <Box sx={{ bgcolor: "#fff", minHeight: `calc(100vh - ${NAVBAR_HEIGHT}px)`, overflow: "hidden" }}>
        {/* Hero: the line, and what it's worth in dollars. No industry labels. */}
        <Box
          component="section"
          sx={{
            bgcolor: "#0F172A",
            backgroundImage:
              "radial-gradient(circle at 80% 20%, rgba(37,99,235,0.35) 0%, rgba(37,99,235,0) 45%), radial-gradient(circle at 10% 100%, rgba(14,165,233,0.18) 0%, rgba(14,165,233,0) 40%)",
          }}
        >
          <Container maxWidth="lg" sx={{ px: { xs: 2.5, sm: 4 } }}>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", md: "1.15fr 0.85fr" },
                gap: { xs: 8, md: 6 },
                alignItems: "center",
                py: { xs: 7, md: 11 },
                pb: { xs: 10, md: 11 },
              }}
            >
              <Box sx={{ color: "#fff" }}>
                <Typography sx={{ color: "#93C5FD", fontSize: "0.78rem", fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", mb: 2 }}>
                  Scheduling for shift-based teams
                </Typography>
                <Typography
                  component="h1"
                  sx={{
                    fontWeight: 900,
                    letterSpacing: "-0.045em",
                    lineHeight: 1.02,
                    fontSize: { xs: "2.6rem", sm: "3.3rem", md: "4rem" },
                  }}
                >
                  Cut agency and overtime spend.
                  <br />
                  Happier staff.
                </Typography>
                <Typography sx={{ color: "rgba(255,255,255,0.8)", fontSize: { xs: "1.08rem", md: "1.22rem" }, lineHeight: 1.6, maxWidth: 560, mt: 3 }}>
                  WiserShifts offers open shifts to your own team first, fairly
                  and by text. You spend less on staffing agencies and
                  overtime, and your people get schedules they can live with.
                </Typography>
                <Box sx={{ mt: 4, display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 1.5 }}>
                  <Button
                    component={RouterLink}
                    to="/savings"
                    variant="contained"
                    size="large"
                    endIcon={<FiArrowRight />}
                    sx={{ minHeight: 52, px: 3, borderRadius: "12px", bgcolor: BLUE, fontWeight: 800, textTransform: "none", fontSize: "0.98rem", whiteSpace: "nowrap", "&:hover": { bgcolor: "#3B82F6" } }}
                  >
                    Get your savings snapshot
                  </Button>
                  <Button
                    component="a"
                    href={DEMO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="outlined"
                    size="large"
                    sx={{ minHeight: 52, px: 3, borderRadius: "12px", fontWeight: 750, textTransform: "none", fontSize: "0.98rem", whiteSpace: "nowrap", color: "#fff", borderColor: "rgba(255,255,255,0.4)", "&:hover": { borderColor: "#fff", bgcolor: "rgba(255,255,255,0.08)" } }}
                  >
                    Book a demo
                  </Button>
                </Box>
                <Typography sx={{ color: "rgba(255,255,255,0.65)", fontSize: "0.9rem", mt: 2 }}>
                  Free for one location with up to 15 people. Your team doesn't need an app.
                </Typography>
              </Box>
              <SavingsCard />
            </Box>
          </Container>
        </Box>

        <Section id="savings">
          <SectionTitle
            eyebrow="Where the savings come from"
            title="Same hours. Your own people. Regular pay."
            subtitle="Every shift still gets worked. More of them go to your own team, and fewer to agencies and overtime."
          />
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" }, gap: 2.5 }}>
            {SAVINGS_WAYS.map((w) => (
              <Box key={w.title} sx={{ p: 3.5, borderRadius: "20px", bgcolor: "#fff", border: "1px solid #EAECF0" }}>
                <Typography sx={{ fontWeight: 900, color: INK, fontSize: "1.2rem", mb: 1 }}>{w.title}</Typography>
                <Typography sx={{ color: MUTED, lineHeight: 1.6 }}>{w.text}</Typography>
              </Box>
            ))}
          </Box>
          <Box sx={{ textAlign: "center", mt: 4 }}>
            <Button component={RouterLink} to="/savings" endIcon={<FiArrowRight />} sx={{ textTransform: "none", fontWeight: 800, color: BLUE, fontSize: "1rem" }}>
              See what your team could save
            </Button>
          </Box>
        </Section>

        <Section id="industries">
          <SectionTitle
            eyebrow="Industries"
            title="Built for teams that work in shifts."
            subtitle="Same message for all of them: less spent on agencies and overtime, and schedules your people can live with. Each industry gets the tools it needs."
          />
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" }, gap: 2.5 }}>
            {INDUSTRIES.map((i) => (
              <Box
                key={i.key}
                component={RouterLink}
                to={i.to}
                sx={{ p: 3.5, borderRadius: "20px", bgcolor: "#fff", border: "1px solid #EAECF0", textDecoration: "none", display: "flex", flexDirection: "column", transition: "border-color .15s, box-shadow .15s", "&:hover": { borderColor: BLUE, boxShadow: "0 10px 30px rgba(15,23,42,0.08)" } }}
              >
                <Typography sx={{ fontWeight: 900, color: INK, fontSize: "1.2rem", mb: 1 }}>{i.title}</Typography>
                <Typography sx={{ color: MUTED, lineHeight: 1.6, flex: 1 }}>{i.text}</Typography>
                <Typography sx={{ color: "#98A2B3", fontSize: "0.85rem", lineHeight: 1.5, mt: 2 }}>{i.examples}</Typography>
                <Typography sx={{ color: BLUE, fontWeight: 800, mt: 2, display: "flex", alignItems: "center", gap: 0.5 }}>
                  See how it works <FiArrowRight />
                </Typography>
              </Box>
            ))}
          </Box>
        </Section>

        <Section id="how-it-works" sx={{ bgcolor: "#F8FAFC" }}>
          <SectionTitle eyebrow="How it works" title="Three steps to a full schedule." />
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" }, gap: 2.5 }}>
            {HOW_IT_WORKS.map((s, i) => (
              <Box key={s.title} sx={{ p: 3.5, borderRadius: "20px", bgcolor: "#fff", border: "1px solid #EAECF0" }}>
                <Box sx={{ width: 40, height: 40, borderRadius: "12px", bgcolor: BLUE, color: "#fff", display: "grid", placeItems: "center", fontWeight: 900, mb: 2.5 }}>
                  {i + 1}
                </Box>
                <Typography sx={{ fontWeight: 900, color: INK, fontSize: "1.25rem", mb: 1 }}>{s.title}</Typography>
                <Typography sx={{ color: MUTED, lineHeight: 1.6 }}>{s.text}</Typography>
              </Box>
            ))}
          </Box>
        </Section>

        <Section id="everyday">
          <SectionTitle
            eyebrow="Every day"
            title="For when plans change."
            subtitle="Because they always do."
          />
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "repeat(3, 1fr)" }, gap: { xs: 3, md: 4 } }}>
            {EVERYDAY.map((f) => {
              const Icon = EVERYDAY_ICONS[f.key];
              return (
                <Box key={f.key} sx={{ display: "flex", gap: 2 }}>
                  <Box sx={{ width: 46, height: 46, minWidth: 46, borderRadius: "14px", display: "grid", placeItems: "center", bgcolor: "rgba(37,99,235,0.08)", color: BLUE }}>
                    <Icon size={20} />
                  </Box>
                  <Box>
                    <Typography sx={{ fontWeight: 800, color: INK, mb: 0.5 }}>{f.title}</Typography>
                    <Typography sx={{ color: MUTED, lineHeight: 1.55 }}>{f.text}</Typography>
                  </Box>
                </Box>
              );
            })}
          </Box>
        </Section>

        <Section id="locations" sx={{ bgcolor: "#F8FAFC" }}>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: { xs: 5, md: 8 }, alignItems: "center" }}>
            <Box>
              <SectionTitle
                align="left"
                eyebrow="One location or many"
                title="Run one location or fifty."
                subtitle="Start with one. Add more when you grow. See them all on one screen."
              />
              <Box sx={{ display: "grid", gap: 1.5, mt: -1 }}>
                {LOCATIONS_POINTS.map((p) => (
                  <CheckLine key={p}>{p}</CheckLine>
                ))}
              </Box>
            </Box>
            <LocationsMock />
          </Box>
        </Section>

        <Section id="features">
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: { xs: 5, md: 8 }, alignItems: "center" }}>
            <Box sx={{ order: { xs: 1, md: 2 } }}>
              <SectionTitle
                align="left"
                eyebrow="Only what you need"
                title="Turn tools on. Or leave them off."
                subtitle="Some teams need shift bidding. Most don't. Each team turns on the tools that fit how it works."
              />
            </Box>
            <Box sx={{ order: { xs: 2, md: 1 } }}>
              <TogglesMock />
            </Box>
          </Box>
        </Section>

        <Section sx={{ pt: { xs: 2, md: 3 } }}>
          <Box sx={{ maxWidth: 820, mx: "auto" }}>
            <Typography component="h2" sx={{ fontWeight: 900, letterSpacing: "-0.03em", fontSize: { xs: "1.8rem", md: "2.3rem" }, color: INK, mb: 2.5, textAlign: "center" }}>
              Questions
            </Typography>
            {HOME_FAQ.map((f) => (
              <Box key={f.q} sx={{ py: 2.25, borderTop: "1px solid #E4E7EC" }}>
                <Typography sx={{ fontWeight: 800, color: INK, fontSize: "1.05rem" }}>{f.q}</Typography>
                <Typography sx={{ color: MUTED, lineHeight: 1.6, mt: 0.5 }}>{f.a}</Typography>
              </Box>
            ))}
          </Box>
        </Section>

        <ClosingCta
          title="See it with your team."
          text={`A 30-minute call. We'll set it up with your shifts and your people. ${NOT_AN_AGENCY}`}
        />
      </Box>
      <Footer />
    </>
  );
}
