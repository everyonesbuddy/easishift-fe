import { Box, Container, Typography } from "@mui/material";
import Footer from "../Shared/Footer";
import { BLUE, INK, MUTED, PUBLIC_SAFETY } from "./industryContent";
import { CheckLine, ClosingCta, CtaButtons, SavingsBand, Section, SectionTitle } from "./MarketingParts";
import { usePageMetadata } from "../../utils/pageMetadata";

const page = PUBLIC_SAFETY;

export default function PublicSafetyPage() {
  usePageMetadata(
    "Police shift bidding, rosters and overtime | WiserShifts",
    "Shift bids by seniority, a roster that builds itself, minimum staffing by watch and overtime with your own codes. See overtime spend coming before it's paid.",
  );
  return (
    <>
      <Box sx={{ bgcolor: "#fff", overflow: "hidden" }}>
        <Box
          component="section"
          sx={{
            bgcolor: "#0F172A",
            backgroundImage:
              "radial-gradient(circle at 85% 15%, rgba(37,99,235,0.35) 0%, rgba(37,99,235,0) 45%)",
          }}
        >
          <Container maxWidth="lg" sx={{ px: { xs: 2.5, sm: 4 }, py: { xs: 8, md: 11 } }}>
            <Box sx={{ maxWidth: 720, color: "#fff" }}>
              <Typography sx={{ color: "#93C5FD", fontSize: "0.78rem", fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", mb: 2 }}>
                {page.eyebrow}
              </Typography>
              <Typography component="h1" sx={{ fontWeight: 900, letterSpacing: "-0.045em", lineHeight: 1.04, fontSize: { xs: "2.5rem", md: "3.6rem" } }}>
                {page.title}
              </Typography>
              <Typography sx={{ color: "rgba(255,255,255,0.8)", fontSize: { xs: "1.05rem", md: "1.18rem" }, lineHeight: 1.6, mt: 3, maxWidth: 600 }}>
                {page.subtitle}
              </Typography>
              <Box sx={{ mt: 4 }}>
                <CtaButtons demoLabel="See it with your department" />
              </Box>
            </Box>
          </Container>
        </Box>

        <Section>
          <SectionTitle eyebrow="What's inside" title="From the bid to the daily roster." />
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2.5 }}>
            {page.features.map((f) => (
              <Box key={f.title} sx={{ p: 3, borderRadius: "18px", border: "1px solid #EAECF0" }}>
                <Typography sx={{ fontWeight: 900, color: INK, mb: 0.75 }}>{f.title}</Typography>
                <Typography sx={{ color: MUTED, lineHeight: 1.6 }}>{f.text}</Typography>
              </Box>
            ))}
          </Box>
        </Section>

        <SavingsBand
          title="What could your department save on overtime spend?"
          text="Overtime filled fairly by your own officers, with minimum staffing visible before the watch starts. Run the numbers with your headcount and overtime share."
        />

        <Section sx={{ bgcolor: "#F8FAFC" }}>
          <Box sx={{ maxWidth: 720, mx: "auto" }}>
            <SectionTitle eyebrow="Coming next" title="What we're building now." />
            <Box sx={{ display: "grid", gap: 1.5 }}>
              {page.comingSoon.map((c) => (
                <CheckLine key={c}>{c}</CheckLine>
              ))}
            </Box>
            <Typography sx={{ mt: 3, color: MUTED, textAlign: "center" }}>
              Want one of these sooner? <Box component="span" sx={{ color: BLUE, fontWeight: 800 }}>Tell us on the demo call.</Box>
            </Typography>
          </Box>
        </Section>

        <ClosingCta
          title="See it with your department."
          text="A 30-minute call. We'll walk through a shift bid and a roster using a sample department like yours."
        />
      </Box>
      <Footer />
    </>
  );
}
