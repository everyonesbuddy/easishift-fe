import { Box, Button, Container, Stack, Typography } from "@mui/material";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { FiArrowRight, FiCheck } from "react-icons/fi";
import { DEMO_URL } from "./roleContent";
import { BLUE, INK, MUTED, NAVBAR_HEIGHT } from "./industryContent";

export function Section({ children, sx, id }) {
  return (
    <Box
      component="section"
      id={id}
      sx={{ py: { xs: 7, md: 10 }, scrollMarginTop: `${NAVBAR_HEIGHT + 24}px`, ...sx }}
    >
      <Container maxWidth="lg" sx={{ px: { xs: 2.5, sm: 4 } }}>
        {children}
      </Container>
    </Box>
  );
}

export function SectionTitle({ eyebrow, title, subtitle, align = "center" }) {
  return (
    <Box sx={{ maxWidth: 720, mx: align === "center" ? "auto" : 0, textAlign: align, mb: 5 }}>
      {eyebrow && (
        <Typography
          sx={{
            color: BLUE,
            fontSize: "0.78rem",
            fontWeight: 800,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            mb: 1.5,
          }}
        >
          {eyebrow}
        </Typography>
      )}
      <Typography
        component="h2"
        sx={{
          fontWeight: 900,
          letterSpacing: "-0.035em",
          lineHeight: 1.08,
          fontSize: { xs: "2rem", md: "2.7rem" },
          color: INK,
        }}
      >
        {title}
      </Typography>
      {subtitle && (
        <Typography sx={{ color: MUTED, fontSize: { xs: "1rem", md: "1.12rem" }, lineHeight: 1.6, mt: 2 }}>
          {subtitle}
        </Typography>
      )}
    </Box>
  );
}

export function CtaButtons({ dark = true, demoLabel = "Book a demo" }) {
  const navigate = useNavigate();
  return (
    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
      <Button
        variant="contained"
        size="large"
        component="a"
        href={DEMO_URL}
        target="_blank"
        rel="noopener noreferrer"
        endIcon={<FiArrowRight />}
        sx={{
          minHeight: 52,
          px: 3,
          borderRadius: "12px",
          bgcolor: BLUE,
          fontWeight: 800,
          textTransform: "none",
          fontSize: "0.98rem",
          whiteSpace: "nowrap",
          "&:hover": { bgcolor: "#3B82F6" },
        }}
      >
        {demoLabel}
      </Button>
      <Button
        variant="outlined"
        size="large"
        onClick={() => navigate("/signup-tenant")}
        sx={{
          minHeight: 52,
          px: 3,
          borderRadius: "12px",
          fontWeight: 750,
          textTransform: "none",
          fontSize: "0.98rem",
          whiteSpace: "nowrap",
          color: dark ? "#fff" : INK,
          borderColor: dark ? "rgba(255,255,255,0.4)" : "#D0D5DD",
          "&:hover": {
            borderColor: dark ? "#fff" : INK,
            bgcolor: dark ? "rgba(255,255,255,0.08)" : "#F9FAFB",
          },
        }}
      >
        Start free
      </Button>
    </Stack>
  );
}

export function CheckLine({ children, dark = false }) {
  return (
    <Box sx={{ display: "flex", gap: 1.25, alignItems: "flex-start" }}>
      <Box
        sx={{
          mt: "3px",
          width: 20,
          height: 20,
          minWidth: 20,
          borderRadius: "50%",
          display: "grid",
          placeItems: "center",
          bgcolor: dark ? "rgba(96,165,250,0.18)" : "rgba(37,99,235,0.1)",
          color: dark ? "#93C5FD" : BLUE,
        }}
      >
        <FiCheck size={13} strokeWidth={3} />
      </Box>
      <Typography sx={{ color: dark ? "rgba(255,255,255,0.86)" : "#344054", lineHeight: 1.55 }}>
        {children}
      </Typography>
    </Box>
  );
}

export function ClosingCta({ title, text }) {
  return (
    <Section sx={{ pt: 1, pb: { xs: 8, md: 10 } }}>
      <Box
        sx={{
          position: "relative",
          overflow: "hidden",
          borderRadius: { xs: "22px", md: "28px" },
          bgcolor: "#0F172A",
          px: { xs: 3, md: 6 },
          py: { xs: 4, md: 5 },
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1fr auto" },
          gap: 3,
          alignItems: "center",
          backgroundImage:
            "radial-gradient(circle at 100% 0%, rgba(37,99,235,0.35) 0%, rgba(37,99,235,0) 45%)",
        }}
      >
        <Box>
          <Typography
            component="h2"
            sx={{ color: "#fff", fontWeight: 900, letterSpacing: "-0.035em", fontSize: { xs: "1.8rem", md: "2.35rem" } }}
          >
            {title}
          </Typography>
          <Typography sx={{ color: "rgba(255,255,255,0.72)", mt: 1, maxWidth: 620, lineHeight: 1.55 }}>
            {text}
          </Typography>
        </Box>
        <CtaButtons />
      </Box>
    </Section>
  );
}

/**
 * The savings band on each industry page: the same message and the same
 * calculator, in that industry's words.
 */
export function SavingsBand({ title = "What could you save on agency and overtime spend?", text }) {
  return (
    <Section sx={{ py: { xs: 5, md: 6 } }}>
      <Box
        sx={{
          borderRadius: { xs: "22px", md: "28px" },
          bgcolor: "#ECFDF3",
          border: "1px solid #ABEFC6",
          px: { xs: 3, md: 5 },
          py: { xs: 3.5, md: 4 },
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1fr auto" },
          gap: 3,
          alignItems: "center",
        }}
      >
        <Box>
          <Typography sx={{ color: "#067647", fontWeight: 800, fontSize: "0.78rem", letterSpacing: "0.14em", textTransform: "uppercase" }}>
            Cut agency and overtime spend. Happier staff.
          </Typography>
          <Typography component="h2" sx={{ color: INK, fontWeight: 900, letterSpacing: "-0.03em", fontSize: { xs: "1.5rem", md: "1.9rem" }, mt: 1 }}>
            {title}
          </Typography>
          {text && <Typography sx={{ color: "#05603A", mt: 1, lineHeight: 1.6, maxWidth: 640 }}>{text}</Typography>}
        </Box>
        <Button
          component={RouterLink}
          to="/savings"
          variant="contained"
          disableElevation
          endIcon={<FiArrowRight />}
          sx={{ minHeight: 50, px: 3, borderRadius: "12px", bgcolor: "#067647", fontWeight: 800, textTransform: "none", whiteSpace: "nowrap", "&:hover": { bgcolor: "#05603A" } }}
        >
          Get your savings snapshot
        </Button>
      </Box>
    </Section>
  );
}
