import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import PrivateRoute from "./components/Shared/PrivateRoute";
import Login from "./components/Auth/Login";
import ResetPassword from "./components/Auth/ResetPassword";
import TodayPage from "./components/StaffPortal/Today/TodayPage";
import HomeRedirect from "./components/StaffPortal/Today/HomeRedirect";
import SignupTenant from "./components/Auth/SignupTenant";
import Home from "./components/Home/Home";
import PricingPage from "./components/Home/PricingPage";
import Calculators from "./components/Home/Calculators";
import CallOutCostCalculator from "./components/Home/CallOutCostCalculator";
import OvertimeCostCalculator from "./components/Home/OvertimeCostCalculator";
import TimeClockAccuracyCalculator from "./components/Home/TimeClockAccuracyCalculator";
import HoursPerResidentDayCalculator from "./components/Home/HoursPerResidentDayCalculator";
import ScheduleCoverageCalculator from "./components/Home/ScheduleCoverageCalculator";
import RolePage from "./components/Home/RolePage";
import SeniorLivingPage from "./components/Home/SeniorLivingPage";
import PublicSafetyPage from "./components/Home/PublicSafetyPage";
import BlogIndex from "./components/Blog/BlogIndex";
import BlogPost from "./components/Blog/BlogPost";
import TermsAndConditions from "./components/Home/TermsAndConditions";
import PrivacyPolicy from "./components/Home/PrivacyPolicy";
import TextMessagesPage from "./components/Home/TextMessagesPage";
import EndUserLicenseAgreement from "./components/Home/EndUserLicenseAgreement";
import ContactPage from "./components/Home/ContactPage";
import IntegrationsPage from "./components/Home/IntegrationsPage";
import FeatureLandingPage from "./components/Home/FeatureLandingPage";
import Navbar from "./components/Shared/Navbar";
import Sidebar from "./components/Shared/Sidebar";
import HowToUsePage from "./components/Shared/HowToUsePage";
import GuideTourOverlay from "./components/Shared/GuideTourOverlay";
import AnalyticsTracker from "./components/Shared/AnalyticsTracker";
import UpgradeDialog from "./components/Shared/UpgradeDialog";
import SetupPage from "./components/StaffPortal/Setup/SetupPage";
import ManageSubscription from "./components/StaffPortal/Billing/ManageSubscription";
import BillingSuccess from "./components/StaffPortal/Billing/BillingSuccess";
import BillingCancel from "./components/StaffPortal/Billing/BillingCancel";
import ScheduleList from "./components/StaffPortal/Schedule/ScheduleList";
import ShiftSwapRequestsPage from "./components/StaffPortal/Schedule/ShiftSwapRequestsPage";
import StaffList from "./components/StaffPortal/Staffs/StaffList";
import MembersPage from "./components/StaffPortal/Members/MembersPage";
import FitToPlanPage from "./components/StaffPortal/Billing/FitToPlanPage";
import PlanBanner from "./components/Shared/PlanBanner";
import { IOS } from "./theme/ios";
import StaffLinkPage from "./components/StaffLink/StaffLinkPage";
import StaffingTemplatePage from "./components/StaffPortal/Coverage/StaffingTemplatePage";
import LaborPage from "./components/StaffPortal/Labor/LaborPage";
import GroupPage from "./components/StaffPortal/Group/GroupPage";
import MessageList from "./components/StaffPortal/Messages/MessageList";
import TimeOffDecision from "./components/StaffPortal/TimeOff/TimeOffDecision";
import FacilityPreferencesPage from "./components/StaffPortal/FacilityPreferences/FacilityPreferencesPage";
import TenantBrandingPage from "./components/StaffPortal/FacilityPreferences/TenantBrandingPage";
import TimeTrackingPage from "./components/StaffPortal/TimeTracking/TimeTrackingPage";
import PayrollExportsPage from "./components/StaffPortal/Exports/PayrollExportsPage";
import BiddingPage from "./components/StaffPortal/Bidding/BiddingPage";
import BidDetailPage from "./components/StaffPortal/Bidding/BidDetailPage";
import PickupApprovalsPage from "./components/StaffPortal/Schedule/PickupApprovalsPage";
import SpecialAssignmentsPage from "./components/StaffPortal/Schedule/SpecialAssignmentsPage";
import { ToastContainer } from "react-toastify";
import { Box, CssBaseline } from "@mui/material";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import { useAuth } from "./context/AuthContext";
import { useMemo, useState } from "react";

export default function App() {
  const { user, publicBranding } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const primaryColor = publicBranding?.primaryColor || "#2563eb";
  const secondaryColor = publicBranding?.secondaryColor || "#1e40af";
  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          primary: { main: primaryColor },
          secondary: { main: secondaryColor },
        },
        typography: { fontFamily: IOS.font },
        shape: { borderRadius: 10 },
        components: {
          MuiButton: {
            styleOverrides: {
              root: { textTransform: "none", fontWeight: 600, borderRadius: 10 },
              containedPrimary: {
                backgroundColor: `${primaryColor} !important`,
                "&:hover": {
                  backgroundColor: `${secondaryColor} !important`,
                },
                "&.Mui-disabled": {
                  backgroundColor: "rgba(118, 118, 128, 0.12) !important",
                  color: "#AEAEB2",
                },
              },
            },
          },
        },
      }),
    [primaryColor, secondaryColor],
  );
  // Staff open their personal link without logging in; show it bare.
  const isStaffLink = window.location.pathname.startsWith("/s/");
  const showAppChrome = Boolean(user) && !isStaffLink;

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <AnalyticsTracker />
        {showAppChrome && (
          <Sidebar
            mobileOpen={mobileOpen}
            onMobileClose={() => setMobileOpen(false)}
          />
        )}
        <Box
          sx={{
            marginLeft: showAppChrome ? { xs: 0, sm: "260px" } : 0,
            position: "relative",
          }}
        >
          {!isStaffLink && (
            <Navbar onMobileOpen={() => setMobileOpen(true)} />
          )}
          {showAppChrome && <PlanBanner />}
          <Routes>
            <Route
              path="/"
              element={
                user ? <Navigate to="/home" replace /> : <Home />
              }
            />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/calculators" element={<Calculators />} />
            <Route
              path="/turnover-roi-calculator"
              element={<Navigate to="/calculators" replace />}
            />
            <Route
              path="/cost-leak-calculator"
              element={<Navigate to="/calculators" replace />}
            />
            <Route
              path="/calculators/call-out-cost-calculator"
              element={<CallOutCostCalculator />}
            />
            <Route
              path="/calculators/overtime-cost-calculator"
              element={<OvertimeCostCalculator />}
            />
            <Route
              path="/calculators/time-clock-accuracy-calculator"
              element={<TimeClockAccuracyCalculator />}
            />
            <Route
              path="/terms-and-conditions"
              element={<TermsAndConditions />}
            />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            {/* Short forms printed on the texting sign and opt-in boxes */}
            <Route path="/terms" element={<Navigate to="/terms-and-conditions" replace />} />
            <Route path="/privacy" element={<Navigate to="/privacy-policy" replace />} />
            <Route path="/text-messages" element={<TextMessagesPage />} />
            <Route path="/eula" element={<EndUserLicenseAgreement />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/integrations" element={<IntegrationsPage />} />
            <Route path="/features/:feature" element={<FeatureLandingPage />} />
            <Route path="/for/:role" element={<RolePage />} />
            <Route path="/senior-living" element={<SeniorLivingPage />} />
            <Route path="/public-safety" element={<PublicSafetyPage />} />
            <Route path="/blog" element={<BlogIndex />} />
            <Route path="/blog/:slug" element={<BlogPost />} />
            <Route
              path="/calculators/hours-per-resident-day-calculator"
              element={<HoursPerResidentDayCalculator />}
            />
            <Route
              path="/calculators/schedule-coverage-calculator"
              element={<ScheduleCoverageCalculator />}
            />
            <Route
              path="/login"
              element={user ? <Navigate to="/home" replace /> : <Login />}
            />
            <Route path="/reset-password" element={<ResetPassword />} />
            {/* Staff: get your personal link sent again (no password). */}
            <Route path="/my-schedule" element={<Navigate to="/login?as=staff" replace />} />
            <Route path="/s/:token" element={<StaffLinkPage />} />
            <Route
              path="/signup-tenant"
              element={
                user ? <Navigate to="/home" replace /> : <SignupTenant />
              }
            />
            <Route path="/signup" element={<Navigate to="/signup-tenant" replace />} />
            <Route
              path="/setup"
              element={
                <PrivateRoute>
                  <SetupPage />
                </PrivateRoute>
              }
            />
            <Route path="/billing" element={<ManageSubscription />} />
            <Route path="/billing/success" element={<BillingSuccess />} />
            <Route
              path="/billing/keep"
              element={
                <PrivateRoute>
                  <FitToPlanPage />
                </PrivateRoute>
              }
            />
            <Route path="/billing/cancel" element={<BillingCancel />} />
            <Route
              path="/home"
              element={
                <PrivateRoute>
                  <HomeRedirect />
                </PrivateRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <PrivateRoute>
                  <TodayPage />
                </PrivateRoute>
              }
            />
            {/* Needs now live on the schedule's week grid. */}
            <Route
              path="/coverage-planning"
              element={<Navigate to="/schedule" replace />}
            />
            <Route
              path="/schedule"
              element={
                <PrivateRoute>
                  <ScheduleList />
                </PrivateRoute>
              }
            />
            <Route
              path="/swap-requests"
              element={
                <PrivateRoute>
                  <ShiftSwapRequestsPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/staffs"
              element={
                <PrivateRoute>
                  <StaffList />
                </PrivateRoute>
              }
            />
            <Route
              path="/group"
              element={
                <PrivateRoute>
                  <GroupPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/labor"
              element={
                <PrivateRoute>
                  <LaborPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/staffing-template"
              element={
                <PrivateRoute>
                  <StaffingTemplatePage />
                </PrivateRoute>
              }
            />
            <Route
              path="/members"
              element={
                <PrivateRoute>
                  <MembersPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/special-assignments"
              element={
                <PrivateRoute>
                  <SpecialAssignmentsPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/pickup-approvals"
              element={
                <PrivateRoute>
                  <PickupApprovalsPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/bidding"
              element={
                <PrivateRoute>
                  <BiddingPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/bidding/:id"
              element={
                <PrivateRoute>
                  <BidDetailPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/timeoff-decisions"
              element={
                <PrivateRoute>
                  <TimeOffDecision />
                </PrivateRoute>
              }
            />
            <Route
              path="/messages"
              element={
                <PrivateRoute>
                  <MessageList />
                </PrivateRoute>
              }
            />
            <Route
              path="/preferences"
              element={
                <Navigate to="/dashboard" replace />
              }
            />
            <Route
              path="/timeoff-requests"
              element={
                <Navigate to="/timeoff-decisions" replace />
              }
            />
            <Route
              path="/time-tracking"
              element={
                <PrivateRoute>
                  <TimeTrackingPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/payroll-exports"
              element={
                <PrivateRoute>
                  <PayrollExportsPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/facility-preferences"
              element={
                <PrivateRoute>
                  <FacilityPreferencesPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/tenant-branding"
              element={
                <PrivateRoute>
                  <TenantBrandingPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/how-to-use"
              element={
                <PrivateRoute>
                  <HowToUsePage />
                </PrivateRoute>
              }
            />
          </Routes>
          <ToastContainer />
          <GuideTourOverlay />
          {showAppChrome && <UpgradeDialog />}
        </Box>
      </BrowserRouter>
    </ThemeProvider>
  );
}
