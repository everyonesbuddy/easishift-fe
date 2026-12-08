import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Divider,
  Stack,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { FiArrowRight, FiCheck } from "react-icons/fi";
import { Link as RouterLink } from "react-router-dom";
import Footer from "../Shared/Footer";

const NAVBAR_HEIGHT = 80;

const YEARLY_PLANS = [
  {
    name: "Starter",
    billingLabel: "Per community / year",
    price: "$4,800/yr",
    subPrice: "Equivalent to $400/mo billed annually",
    employeeLimit: "Up to 50 active employees",
    features: [
      "Standard support",
      "Automated scheduling",
      "Set weekly needs by typing or voice",
      "Shift swaps",
      "Time-off management",
      "Internal messaging",
      "Coverage planning",
      "Staff directory",
      "Payroll-ready CSV exports",
    ],
    trial: "Includes a free 30-day trial",
    featured: true,
    titleSuffix: "Most popular",
  },
  {
    name: "Growth",
    billingLabel: "Per community / year",
    price: "$7,700/yr",
    subPrice: "Equivalent to $641.67/mo billed annually",
    employeeLimit: "Up to 100 active employees",
    features: [
      "Standard support",
      "Automated scheduling",
      "Set weekly needs by typing or voice",
      "Shift swaps",
      "Time-off management",
      "Internal messaging",
      "Coverage planning",
      "Staff directory",
      "Payroll-ready CSV exports",
    ],
    trial: "Includes a free 30-day trial",
    featured: false,
  },
  {
    name: "Premium",
    billingLabel: "Per community / year",
    price: "$9,600/yr",
    subPrice: "Equivalent to $800/mo billed annually",
    employeeLimit: "Up to 150 active employees",
    features: [
      "Priority support",
      "Automated scheduling",
      "Set weekly needs by typing or voice",
      "Shift swaps",
      "Time-off management",
      "Internal messaging",
      "Coverage planning",
      "Staff directory",
      "Payroll-ready CSV exports",
    ],
    trial: "Includes a free 30-day trial",
    featured: false,
  },
  {
    name: "Enterprise",
    billingLabel: "Custom package",
    price: "Custom Pricing",
    subPrice: "Custom annual package",
    employeeLimit: "150+ active employees",
    features: [
      "Priority support",
      "Automated scheduling",
      "Set weekly needs by typing or voice",
      "Shift swaps",
      "Time-off management",
      "Internal messaging",
      "Coverage planning",
      "Staff directory",
      "Payroll-ready CSV exports",
    ],
    trial: null,
    featured: false,
    custom: true,
  },
];

const MONTHLY_PLANS = [
  {
    name: "Starter",
    billingLabel: "Per community / month",
    price: "$500/mo",
    subPrice: "Billed monthly",
    employeeLimit: "Up to 50 active employees",
    features: [
      "Standard support",
      "Automated scheduling",
      "Set weekly needs by typing or voice",
      "Shift swaps",
      "Time-off management",
      "Internal messaging",
      "Coverage planning",
      "Staff directory",
      "Payroll-ready CSV exports",
    ],
    trial: "Includes a free 7-day trial",
    featured: true,
    titleSuffix: "Most popular",
  },
  {
    name: "Growth",
    billingLabel: "Per community / month",
    price: "$800/mo",
    subPrice: "Billed monthly",
    employeeLimit: "Up to 100 active employees",
    features: [
      "Standard support",
      "Automated scheduling",
      "Set weekly needs by typing or voice",
      "Shift swaps",
      "Time-off management",
      "Internal messaging",
      "Coverage planning",
      "Staff directory",
      "Payroll-ready CSV exports",
    ],
    trial: "Includes a free 7-day trial",
    featured: false,
  },
  {
    name: "Premium",
    billingLabel: "Per community / month",
    price: "$1,000/mo",
    subPrice: "Billed monthly",
    employeeLimit: "Up to 150 active employees",
    features: [
      "Priority support",
      "Automated scheduling",
      "Set weekly needs by typing or voice",
      "Shift swaps",
      "Time-off management",
      "Internal messaging",
      "Coverage planning",
      "Staff directory",
      "Payroll-ready CSV exports",
    ],
    trial: "Includes a free 7-day trial",
    featured: false,
  },
  {
    name: "Enterprise",
    billingLabel: "Custom package",
    price: "Custom Pricing",
    subPrice: "Custom annual package",
    employeeLimit: "150+ active employees",
    features: [
      "Priority support",
      "Automated scheduling",
      "Set weekly needs by typing or voice",
      "Shift swaps",
      "Time-off management",
      "Internal messaging",
      "Coverage planning",
      "Staff directory",
      "Payroll-ready CSV exports",
    ],
    trial: null,
    featured: false,
    custom: true,
  },
];

const PriceCard = ({ plan, isYearly }) => {
  const isCustomPrice = Boolean(plan.custom);

  return (
    <Card
      variant={plan.featured ? "elevation" : "outlined"}
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        borderRadius: 4,
        border: plan.featured
          ? "1px solid rgba(37,99,235,0.2)"
          : "1px solid rgba(15,23,42,0.08)",
        boxShadow: plan.featured
          ? "0 16px 38px rgba(37,99,235,0.12)"
          : "0 10px 24px rgba(15,23,42,0.04)",
        position: "relative",
        overflow: "visible",
      }}
    >
      {plan.featured && (
        <Chip
          label={plan.titleSuffix || "Most popular"}
          sx={{
            position: "absolute",
            top: -12,
            left: "50%",
            transform: "translateX(-50%)",
            fontWeight: 800,
            bgcolor: "primary.main",
            color: "#fff",
          }}
        />
      )}

      <CardContent
        sx={{
          p: { xs: 2.25, md: 2.75 },
          pt: plan.featured ? 3.5 : 2.5,
          display: "flex",
          flexDirection: "column",
          height: "100%",
        }}
      >
        <Stack spacing={1.5} sx={{ height: "100%" }}>
          <Box>
            <Typography variant="overline" sx={{ letterSpacing: 1.1 }}>
              {plan.name} {isYearly ? "Yearly" : "Monthly"}
            </Typography>
            <Typography sx={{ color: "text.secondary", mt: 0.5 }}>
              {plan.billingLabel}
            </Typography>
          </Box>

          <Box>
            <Typography
              variant="h4"
              sx={{
                fontWeight: isCustomPrice ? 800 : 900,
                lineHeight: 1.05,
                fontSize: isCustomPrice
                  ? { xs: "1.35rem", md: "1.7rem" }
                  : { xs: "1.8rem", md: "2.1rem" },
                whiteSpace: isCustomPrice ? "nowrap" : "normal",
              }}
            >
              {plan.price}
            </Typography>
            <Typography
              sx={{
                color: "text.secondary",
                mt: 0.75,
                fontSize: "0.95rem",
                whiteSpace: isCustomPrice ? "nowrap" : "normal",
              }}
            >
              {plan.subPrice}
            </Typography>
          </Box>

          <Typography sx={{ fontWeight: 700 }}>{plan.employeeLimit}</Typography>

          <Divider />

          <Stack spacing={1.2} sx={{ flexGrow: 1 }}>
            {plan.features.map((feature) => (
              <Box key={feature} display="flex" gap={1} alignItems="flex-start">
                <Box sx={{ mt: "2px", color: "primary.main" }}>
                  <FiCheck size={16} />
                </Box>
                <Typography sx={{ color: "text.secondary" }}>
                  {feature}
                </Typography>
              </Box>
            ))}
          </Stack>

          {plan.trial && (
            <Typography sx={{ color: "text.primary", fontWeight: 700 }}>
              {plan.trial}
            </Typography>
          )}

          <Button
            {...(plan.custom
              ? { component: "a", href: "https://calendly.com/wisershifts-info/30min", target: "_blank", rel: "noopener noreferrer" }
              : { component: RouterLink, to: "/signup-tenant" })}
            variant={plan.featured ? "contained" : "outlined"}
            endIcon={<FiArrowRight />}
            fullWidth
            sx={{
              mt: "auto",
              borderRadius: 999,
              fontWeight: 900,
              textTransform: "none",
              py: 1.1,
            }}
          >
            {plan.custom ? "Talk to sales" : "Start free trial"}
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
};

// Mirrors VOLUME_TIERS in the backend (config/groups.js).
const TIERS = [
  { label: "1–2 communities", off: 0 },
  { label: "3–5 communities", off: 0.05 },
  { label: "6–10 communities", off: 0.1 },
  { label: "11 or more", off: 0.15 },
];
const GROWTH_MONTH = 800;

/** Volume pricing for groups, with a worked example. */
function GroupPricing() {
  const each = Math.round(GROWTH_MONTH * 0.9);
  return (
    <Box
      sx={{
        mt: 4,
        p: { xs: 2.5, md: 4 },
        borderRadius: 4,
        border: "1px solid rgba(37,99,235,0.2)",
        background: "linear-gradient(110deg, #F8FAFC 0%, #EFF6FF 100%)",
        display: "grid",
        gridTemplateColumns: { xs: "1fr", md: "1.1fr 0.9fr" },
        gap: { xs: 3, md: 5 },
        alignItems: "center",
      }}
    >
      <Box>
        <Typography sx={{ color: "#2563EB", fontSize: "0.75rem", fontWeight: 800, letterSpacing: "0.13em", textTransform: "uppercase" }}>
          For groups
        </Typography>
        <Typography sx={{ fontWeight: 900, fontSize: { xs: "1.5rem", md: "1.9rem" }, letterSpacing: "-0.02em", mt: 0.75 }}>
          Several communities, one invoice.
        </Typography>
        <Typography sx={{ color: "text.secondary", mt: 1, lineHeight: 1.6 }}>
          Each community is on the plan that fits its staff, priced per community, less the more you run. Every group gets the
          group overview, the float pool across buildings, overtime counted across buildings, the Monday group email and one
          login for your leadership team.
        </Typography>
        <Typography sx={{ mt: 1.5, fontWeight: 700 }}>
          Example: 6 communities on Growth = 6 × ${each.toLocaleString()} = ${(each * 6).toLocaleString()}/month, instead of $
          {(GROWTH_MONTH * 6).toLocaleString()}.
        </Typography>
        <Button
          component="a"
          href="https://calendly.com/wisershifts-info/30min"
          target="_blank"
          rel="noopener noreferrer"
          variant="contained"
          endIcon={<FiArrowRight />}
          sx={{ mt: 2.5, borderRadius: 999, fontWeight: 800, textTransform: "none", px: 3, py: 1.2 }}
        >
          Talk to us about your group
        </Button>
      </Box>
      <Box sx={{ bgcolor: "#fff", borderRadius: 3, border: "1px solid rgba(15,23,42,0.08)", overflow: "hidden" }}>
        {TIERS.map((t, i) => (
          <Box
            key={t.label}
            sx={{ display: "flex", justifyContent: "space-between", px: 2.5, py: 1.75, borderTop: i ? "1px solid rgba(15,23,42,0.06)" : "none" }}
          >
            <Typography sx={{ fontWeight: 700 }}>{t.label}</Typography>
            <Typography sx={{ fontWeight: 800, color: t.off ? "#16A34A" : "text.secondary" }}>
              {t.off ? `${Math.round(t.off * 100)}% off each` : "List price"}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

export default function PricingPage() {
  const [billingCycle, setBillingCycle] = useState("yearly");
  const plans = billingCycle === "yearly" ? YEARLY_PLANS : MONTHLY_PLANS;

  return (
    <>
      <Box
        sx={{
          minHeight: `calc(100vh - ${NAVBAR_HEIGHT}px)`,
          py: { xs: 3, md: 5 },
          background:
            "radial-gradient(circle at 10% 10%, rgba(37,99,235,0.08) 0%, rgba(37,99,235,0.01) 35%, #fff 76%)",
        }}
      >
        <Container maxWidth="lg">
          <Stack
            spacing={2}
            sx={{
              mb: 5,
              width: "100%",
              textAlign: "center",
              alignItems: "center",
            }}
          >
            <Typography
              variant="h3"
              sx={{
                fontWeight: 950,
                lineHeight: 1.08,
                letterSpacing: "-0.03em",
              }}
            >
              Priced per community. Less per community as you grow.
            </Typography>
            <Typography
              sx={{
                color: "text.secondary",
                maxWidth: 760,
                mx: "auto",
                textAlign: "center",
              }}
            >
              Pick the plan that fits each community's staff size. Groups get one
              invoice and a volume discount from 3 communities, plus the group
              overview, float pool and Monday group email at no extra cost.
            </Typography>

            <Box
              sx={{
                display: "inline-flex",
                p: 0.5,
                borderRadius: 999,
                bgcolor: "rgba(15, 23, 42, 0.04)",
                border: "1px solid rgba(15, 23, 42, 0.08)",
              }}
            >
              {[
                { value: "monthly", label: "Monthly" },
                { value: "yearly", label: "Yearly" },
              ].map((option) => {
                const isActive = billingCycle === option.value;

                return (
                  <Button
                    key={option.value}
                    onClick={() => setBillingCycle(option.value)}
                    variant={isActive ? "contained" : "text"}
                    sx={{
                      minWidth: 120,
                      borderRadius: 999,
                      fontWeight: 800,
                      textTransform: "none",
                      px: 2.5,
                      py: 1,
                    }}
                  >
                    {option.label}
                  </Button>
                );
              })}
            </Box>
          </Stack>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                md: "repeat(2, 1fr)",
                lg: "repeat(4, 1fr)",
              },
              gap: 2.5,
            }}
          >
            {plans.map((plan) => (
              <PriceCard
                key={`${plan.name}-${billingCycle}`}
                plan={plan}
                isYearly={billingCycle === "yearly"}
              />
            ))}
          </Box>

          <GroupPricing />

          <Box
            sx={{
              mt: 2.5,
              p: { xs: 2.5, md: 3 },
              borderRadius: 3,
              border: "1px solid rgba(15, 23, 42, 0.1)",
              bgcolor: "#F8FAFC",
              display: "flex",
              flexDirection: { xs: "column", md: "row" },
              alignItems: { md: "center" },
              justifyContent: "space-between",
              gap: 2,
            }}
          >
            <Box>
              <Typography sx={{ fontWeight: 900, fontSize: "1.15rem" }}>
                Running one community? Start free.
              </Typography>
              <Typography sx={{ color: "text.secondary", maxWidth: 720 }}>
                Free for one scheduler and up to 15 staff: weekly needs, the week
                schedule, publish by email, staff links and time off. No card.
                Try Starter free for 14 days whenever you want.
              </Typography>
            </Box>
            <Button
              component={RouterLink}
              to="/signup-tenant"
              variant="contained"
              sx={{ borderRadius: 999, fontWeight: 800, textTransform: "none", px: 3, py: 1.2, flexShrink: 0 }}
            >
              Start free
            </Button>
          </Box>

          <Typography
            sx={{
              mt: 4,
              textAlign: "center",
              color: "text.secondary",
              fontSize: "0.95rem",
            }}
          >
            Priced per community. A group's communities are billed together on one invoice.
          </Typography>
        </Container>
      </Box>
      <Footer />
    </>
  );
}
