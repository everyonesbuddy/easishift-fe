import { Box, Container, Typography } from "@mui/material";
import Footer from "../Shared/Footer";
import { usePageMetadata } from "../../utils/pageMetadata";
import { INK, MUTED, SHIFT_TEAMS, TOGGLES } from "./industryContent";
import { ClosingCta, CtaButtons, SavingsBand, Section, SectionTitle } from "./MarketingParts";

const page = SHIFT_TEAMS;

/** Security, warehouses, hospitality and every other team that works in shifts. */
export default function ShiftTeamsPage() {
  usePageMetadata(
    "Shift scheduling for security, warehouses and any shift team | WiserShifts",
    "Scheduling for any team that works in shifts. Open shifts go to your own people first, so you spend less on temps, staffing agencies and overtime.",
  );
  return (
    <>
      <Box sx={{ bgcolor: "#fff", overflow: "hidden" }}>
        <Box
          component="section"
          sx={{ bgcolor: "#0F172A", backgroundImage: "radial-gradient(circle at 85% 15%, rgba(37,99,235,0.35) 0%, rgba(37,99,235,0) 45%)" }}
        >
          <Container maxWidth="lg" sx={{ px: { xs: 2.5, sm: 4 }, py: { xs: 8, md: 11 } }}>
            <Box sx={{ maxWidth: 760, color: "#fff" }}>
              <Typography sx={{ color: "#93C5FD", fontSize: "0.78rem", fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", mb: 2 }}>
                {page.eyebrow}
              </Typography>
              <Typography component="h1" sx={{ fontWeight: 900, letterSpacing: "-0.045em", lineHeight: 1.04, fontSize: { xs: "2.5rem", md: "3.6rem" } }}>
                {page.title}
              </Typography>
              <Typography sx={{ color: "rgba(255,255,255,0.8)", fontSize: { xs: "1.05rem", md: "1.18rem" }, lineHeight: 1.6, mt: 3, maxWidth: 640 }}>
                {page.subtitle}
              </Typography>
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 3 }}>
                {page.examples.map((e) => (
                  <Box key={e} sx={{ px: 1.5, py: 0.6, borderRadius: 999, border: "1px solid rgba(255,255,255,0.22)", color: "rgba(255,255,255,0.86)", fontSize: "0.88rem", fontWeight: 600 }}>
                    {e}
                  </Box>
                ))}
              </Box>
              <Box sx={{ mt: 4 }}>
                <CtaButtons demoLabel="See it with your team" />
              </Box>
            </Box>
          </Container>
        </Box>

        <Section>
          <SectionTitle eyebrow="How it works for your team" title="Same hours. Your own people. Regular pay." />
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "repeat(3, 1fr)" }, gap: 2.5 }}>
            {page.points.map((f) => (
              <Box key={f.title} sx={{ p: 3, borderRadius: "18px", border: "1px solid #EAECF0" }}>
                <Typography sx={{ fontWeight: 900, color: INK, mb: 0.75 }}>{f.title}</Typography>
                <Typography sx={{ color: MUTED, lineHeight: 1.6 }}>{f.text}</Typography>
              </Box>
            ))}
          </Box>
        </Section>

        <SavingsBand text="Five numbers: people, hourly pay, overtime and temp or agency hours. See what moves to your own team, and what you keep." />

        <Section sx={{ bgcolor: "#F8FAFC" }}>
          <Box sx={{ maxWidth: 760, mx: "auto" }}>
            <SectionTitle eyebrow="Turn on what you need" title="Built for how your team already works." subtitle="Start simple. Add shift bidding, approvals or sharing people between sites only if you need them." />
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.25 }}>
              {TOGGLES.map((t) => (
                <Box key={t.label} sx={{ p: 1.75, borderRadius: "14px", bgcolor: "#fff", border: "1px solid #EAECF0", color: INK, fontWeight: 650 }}>
                  {t.label}
                </Box>
              ))}
            </Box>
          </Box>
        </Section>

        <ClosingCta title="See it with your team." text="A 30-minute call. We'll set up a sample schedule with your roles and shifts, and run your savings numbers." />
      </Box>
      <Footer />
    </>
  );
}
