import { useState } from "react";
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
import { NOT_AN_AGENCY } from "./roleContent";
import {
  BLUE,
  EVERYDAY,
  HOME_FAQ,
  HOW_IT_WORKS,
  INDUSTRY_TABS,
  INK,
  LOCATIONS_POINTS,
  MUTED,
  NAVBAR_HEIGHT,
  TOGGLES,
} from "./industryContent";
import { CheckLine, ClosingCta, CtaButtons, Section, SectionTitle } from "./MarketingParts";

const EVERYDAY_ICONS = {
  callout: FiAlertTriangle,
  swap: FiRepeat,
  clock: FiClock,
  overtime: FiDollarSign,
  messages: FiMessageCircle,
  payroll: FiDownload,
};

// A phone showing what a team member sees: no industry words on it.
function PhoneMock() {
  return (
    <Box sx={{ position: "relative", width: { xs: 270, md: 300 }, mx: "auto" }}>
      <Box
        sx={{
          borderRadius: "38px",
          bgcolor: "#0B1220",
          p: "10px",
          boxShadow: "0 40px 80px rgba(0,0,0,0.45)",
          border: "1px solid rgba(255,255,255,0.12)",
        }}
      >
        <Box sx={{ borderRadius: "30px", bgcolor: "#F5F7FB", overflow: "hidden", pb: 2.5 }}>
          <Box sx={{ px: 2.25, pt: 2.5, pb: 1.5 }}>
            <Typography sx={{ fontSize: "0.72rem", color: MUTED, fontWeight: 700 }}>Hi Jordan</Typography>
            <Typography sx={{ fontWeight: 900, color: INK, fontSize: "1.15rem", letterSpacing: "-0.02em" }}>
              Your next shift
            </Typography>
          </Box>
          <Box sx={{ mx: 1.75, p: 1.75, borderRadius: "16px", bgcolor: BLUE, color: "#fff" }}>
            <Typography sx={{ fontSize: "0.75rem", opacity: 0.85, fontWeight: 700 }}>Tuesday</Typography>
            <Typography sx={{ fontWeight: 900, fontSize: "1.3rem", letterSpacing: "-0.02em" }}>7:00 AM – 3:00 PM</Typography>
            <Typography sx={{ fontSize: "0.78rem", opacity: 0.85 }}>Day shift · Main location</Typography>
          </Box>
          <Typography sx={{ px: 2.25, pt: 2, pb: 1, fontSize: "0.72rem", color: MUTED, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase" }}>
            This week
          </Typography>
          {[
            ["Wed", "7:00 AM – 3:00 PM"],
            ["Thu", "Off"],
            ["Fri", "3:00 PM – 11:00 PM"],
          ].map(([d, t]) => (
            <Box
              key={d}
              sx={{ mx: 1.75, mb: 0.75, px: 1.5, py: 1.1, borderRadius: "12px", bgcolor: "#fff", display: "flex", justifyContent: "space-between", border: "1px solid #EAECF0" }}
            >
              <Typography sx={{ fontWeight: 800, fontSize: "0.85rem", color: INK }}>{d}</Typography>
              <Typography sx={{ fontSize: "0.85rem", color: t === "Off" ? MUTED : INK }}>{t}</Typography>
            </Box>
          ))}
        </Box>
      </Box>
      {/* The open-shift text, floating beside the phone */}
      <Box
        sx={{
          position: "absolute",
          left: { xs: -14, md: -150 },
          bottom: { xs: -36, md: -28 },
          width: 250,
          p: 1.75,
          borderRadius: "16px",
          bgcolor: "#fff",
          boxShadow: "0 20px 40px rgba(0,0,0,0.3)",
        }}
      >
        <Typography sx={{ fontSize: "0.7rem", fontWeight: 800, color: MUTED, letterSpacing: "0.06em", textTransform: "uppercase" }}>
          Text message
        </Typography>
        <Typography sx={{ fontSize: "0.9rem", color: INK, lineHeight: 1.45, mt: 0.5 }}>
          Open shift Sat 7a–3p. Want it? Tap to pick it up.
        </Typography>
        <Box sx={{ mt: 1, display: "inline-block", px: 1.25, py: 0.4, borderRadius: 999, bgcolor: "#ECFDF3", color: "#067647", fontSize: "0.75rem", fontWeight: 800 }}>
          Picked up by Sam ✓
        </Box>
      </Box>
    </Box>
  );
}

function IndustryPicker() {
  const [key, setKey] = useState(INDUSTRY_TABS[0].key);
  const tab = INDUSTRY_TABS.find((t) => t.key === key);
  return (
    <Box>
      <Box
        role="tablist"
        aria-label="Who do you schedule?"
        sx={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 1, mb: 3.5 }}
      >
        {INDUSTRY_TABS.map((t) => {
          const active = t.key === key;
          return (
            <Box
              key={t.key}
              component="button"
              role="tab"
              aria-selected={active}
              onClick={() => setKey(t.key)}
              sx={{
                cursor: "pointer",
                font: "inherit",
                fontWeight: 800,
                fontSize: "0.95rem",
                px: 2.25,
                py: 1.2,
                borderRadius: 999,
                border: "1px solid",
                borderColor: active ? INK : "#D0D5DD",
                bgcolor: active ? INK : "#fff",
                color: active ? "#fff" : "#344054",
                transition: "all .15s",
                "&:hover": { borderColor: INK },
              }}
            >
              {t.label}
            </Box>
          );
        })}
      </Box>
      <Box
        sx={{
          maxWidth: 860,
          mx: "auto",
          borderRadius: "24px",
          border: "1px solid #EAECF0",
          bgcolor: "#fff",
          p: { xs: 3, md: 5 },
          boxShadow: "0 1px 2px rgba(16,24,40,0.04)",
        }}
      >
        <Typography sx={{ color: MUTED, fontWeight: 700 }}>
          For your <Box component="span" sx={{ color: INK }}>{tab.people}</Box>
        </Typography>
        <Box sx={{ display: "grid", gap: 1.75, mt: 2.5 }}>
          {tab.points.map((p) => (
            <CheckLine key={p}>{p}</CheckLine>
          ))}
        </Box>
        {tab.note && (
          <Typography sx={{ mt: 2.5, color: MUTED, fontSize: "0.95rem" }}>{tab.note}</Typography>
        )}
        <Button
          component={RouterLink}
          to={tab.link.to}
          endIcon={<FiArrowRight />}
          sx={{ mt: 3, px: 0, textTransform: "none", fontWeight: 800, color: BLUE }}
        >
          {tab.link.label}
        </Button>
      </Box>
    </Box>
  );
}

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
        {/* Hero: no photo of one industry, just the product. */}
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
                  Scheduling for shift teams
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
                  Fill every shift.
                  <br />
                  Skip the phone calls.
                </Typography>
                <Typography sx={{ color: "rgba(255,255,255,0.8)", fontSize: { xs: "1.08rem", md: "1.22rem" }, lineHeight: 1.6, maxWidth: 540, mt: 3 }}>
                  WiserShifts helps any team that works in shifts make the
                  schedule, fill open shifts by text, and see every location in
                  one place.
                </Typography>
                <Box sx={{ mt: 4 }}>
                  <CtaButtons />
                </Box>
                <Typography sx={{ color: "rgba(255,255,255,0.65)", fontSize: "0.9rem", mt: 2 }}>
                  Free for one location with up to 15 people. Your team doesn't need an app.
                </Typography>
                <Typography sx={{ color: "rgba(255,255,255,0.55)", fontSize: "0.85rem", mt: 4 }}>
                  Made for senior care · group homes · police & public safety · and any team that runs on shifts
                </Typography>
              </Box>
              <PhoneMock />
            </Box>
          </Container>
        </Box>

        <Section id="who">
          <SectionTitle
            eyebrow="Who do you schedule?"
            title="Same app. Your words."
            subtitle="Pick your kind of team. WiserShifts sets up the roles, shifts and tools that fit, and leaves out the rest."
          />
          <IndustryPicker />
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
                subtitle="A care home doesn't need shift bidding. A police department does. Each team turns on the tools that fit how it works."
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
