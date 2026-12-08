import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Container,
  FormControlLabel,
  FormHelperText,
  Link,
  MenuItem,
  Paper,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { Link as RouterLink, useNavigate, useSearchParams } from "react-router-dom";
import api from "../../config/api";
import { useAuth } from "../../context/AuthContext";
import { trackEvent } from "../../utils/analytics";
import { getFirstTouch, getReferralCode, roleFromLanding } from "../../utils/firstTouch";
import { DEMO_URL } from "../Home/roleContent";

const TERMS_VERSION = "1.0";

// Optional; helps us know who we're talking to and which marketing works.
const ROLES = [
  ["scheduler", "I make the schedule"],
  ["don", "Director of Nursing / program director / clinical lead"],
  ["executive_director", "Executive Director"],
  ["administrator", "Administrator"],
  ["regional", "Regional / corporate (several buildings)"],
  ["owner", "Owner"],
  ["other", "Something else"],
];
const HEARD = [
  ["google", "Google search"],
  ["linkedin", "LinkedIn"],
  ["youtube", "YouTube"],
  ["facebook", "Facebook group"],
  ["email", "An email from us"],
  ["colleague", "A colleague"],
  ["calculator", "One of the calculators"],
  ["conference", "A conference or event"],
  ["other", "Somewhere else"],
];

const isEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const browserTimezone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  } catch {
    return "";
  }
};

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    "& fieldset": { borderColor: "black" },
    "&:hover fieldset": { borderColor: "#000000" },
    "&.Mui-focused fieldset": { borderColor: "#000000" },
    color: "black",
  },
  "& .MuiInputLabel-root": {
    color: "black",
    "&.Mui-focused": { color: "#000000" },
  },
};

/**
 * Free signup: your name, your facility, email, password. Everything else
 * (facility type, shifts, staff) happens in /setup right after.
 */
/** A partner's code from the link (?code=SAFEHANDS), or from the page they first landed on. */
const cleanCode = (v) => String(v || "").toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 30);
function codeFromLink(searchParams) {
  return cleanCode(searchParams.get("code") || searchParams.get("ref") || getReferralCode());
}

export default function SignupTenant() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [referralCode, setReferralCode] = useState(() => codeFromLink(searchParams));
  // { code, valid, partner, offer } once checked; null while typing.
  const [codeCheck, setCodeCheck] = useState(null);
  // From the pricing page: ?communities=6 (2 or more = a group).
  const askedCommunities = Math.min(500, Math.max(0, parseInt(searchParams.get("communities") || "0", 10) || 0));
  const [form, setForm] = useState({
    name: "",
    facilityName: "",
    email: "",
    password: "",
    signupRole: roleFromLanding(getFirstTouch()),
    heardAbout: "",
    // "1" or "2+": how many communities they run. 2 or more starts a group.
    // Arrived from the group leaders' page: probably runs several.
    scale: askedCommunities > 1 || roleFromLanding(getFirstTouch()) === "regional" ? "group" : askedCommunities === 1 ? "one" : "",
    communities: askedCommunities > 1 ? String(askedCommunities) : "",
    groupName: "",
  });
  const isGroup = form.scale === "group";
  const [termsAccepted, setTermsAccepted] = useState(false);
  // Bot checks (the server rejects these): when the form opened, and a
  // field people never see that bots fill in.
  const [startedAt] = useState(() => Date.now());
  const [website, setWebsite] = useState("");
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Check the code shortly after typing stops (and once for a code from a link).
  useEffect(() => {
    const code = cleanCode(referralCode);
    if (!code) {
      setCodeCheck(null);
      return undefined;
    }
    let live = true;
    const t = setTimeout(async () => {
      try {
        const { data } = await api.get(`/auth/referral-code/${encodeURIComponent(code)}`);
        if (live) setCodeCheck({ code, ...data });
      } catch {
        if (live) setCodeCheck(null);
      }
    }, 500);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [referralCode]);

  const errors = {
    name: !form.name.trim() ? "Enter your name" : "",
    facilityName: !form.facilityName.trim() ? (isGroup ? "Enter one community's name" : "Enter your facility's name") : "",
    groupName: isGroup && !form.groupName.trim() ? "Enter your company or group's name" : "",
    email: !isEmail(form.email.trim()) ? "Enter a valid email" : "",
    password: form.password.length < 8 ? "Use at least 8 characters" : "",
    terms: !termsAccepted ? "Please accept the terms to continue" : "",
  };
  const isValid = Object.values(errors).every((value) => !value);

  const update = (key) => (event) =>
    setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setTouched(true);
    setError("");
    if (!isValid) return;

    setSubmitting(true);
    try {
      const res = await api.post("/auth/signup", {
        name: form.name.trim(),
        facilityName: form.facilityName.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        timezone: browserTimezone(),
        termsAccepted: true,
        termsVersion: TERMS_VERSION,
        formStartedAt: startedAt,
        website,
        signupRole: form.signupRole || undefined,
        heardAbout: form.heardAbout || undefined,
        signupSource: getFirstTouch() || undefined,
        referralCode: cleanCode(referralCode) || undefined,
        communities: isGroup ? Math.max(2, Number(form.communities) || 2) : form.scale === "one" ? 1 : undefined,
        groupName: isGroup ? form.groupName.trim() : undefined,
      });
      const token = res.data?.token;
      if (token) {
        localStorage.setItem("token", token);
        api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
      }
      login(res.data.user);
      trackEvent("sign_up", { method: "password", group: isGroup });
      navigate("/setup");
    } catch (err) {
      console.error("Signup error:", err);
      setError(
        err.response?.data?.message ||
          "Couldn't create your account. Try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const show = (key) => touched && errors[key];

  return (
    <Container maxWidth="sm">
      <Paper
        elevation={6}
        sx={{
          mt: 8,
          mb: 6,
          p: 4,
          backgroundColor: "rgba(0,0,0,0.05)",
          borderRadius: 3,
        }}
      >
        <Box
          component="form"
          onSubmit={handleSubmit}
          noValidate
          sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}
        >
          {/* Hidden from people (and screen readers); bots fill it in. */}
          <Box
            aria-hidden="true"
            sx={{ position: "absolute", left: "-10000px", top: "auto", width: 1, height: 1, overflow: "hidden" }}
          >
            <label htmlFor="signup-website">Website</label>
            <input
              id="signup-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </Box>
          <Box sx={{ textAlign: "center" }}>
            <Typography variant="h4" sx={{ color: "black", fontWeight: 700 }}>
              Start free
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              Free for 1 scheduler and up to 15 staff. No card needed.
            </Typography>
          </Box>

          {error && <Alert severity="error">{error}</Alert>}

          <TextField
            label="Your name"
            value={form.name}
            onChange={update("name")}
            autoComplete="name"
            error={Boolean(show("name"))}
            helperText={show("name") || " "}
            sx={fieldSx}
            required
          />
          <Box>
            <Typography sx={{ fontWeight: 600, mb: 1 }}>How many communities do you run?</Typography>
            <ToggleButtonGroup
              exclusive
              fullWidth
              value={form.scale}
              onChange={(_, v) => v && setForm((prev) => ({ ...prev, scale: v }))}
              sx={{ "& .MuiToggleButton-root": { textTransform: "none", fontWeight: 600 } }}
            >
              <ToggleButton value="one">Just one</ToggleButton>
              <ToggleButton value="group">2 or more</ToggleButton>
            </ToggleButtonGroup>
          </Box>
          {isGroup && (
            <>
              <TextField
                label="Company or group name"
                value={form.groupName}
                onChange={update("groupName")}
                autoComplete="organization"
                error={Boolean(show("groupName"))}
                helperText={show("groupName") || "e.g. Riverstone Senior Living"}
                sx={fieldSx}
                required
              />
              <TextField
                label="How many communities?"
                type="number"
                value={form.communities}
                onChange={update("communities")}
                inputProps={{ min: 2, max: 500 }}
                helperText=" "
                sx={fieldSx}
              />
            </>
          )}
          <TextField
            label={isGroup ? "Your first community's name" : "Facility name"}
            value={form.facilityName}
            onChange={update("facilityName")}
            autoComplete={isGroup ? "off" : "organization"}
            error={Boolean(show("facilityName"))}
            helperText={show("facilityName") || (isGroup ? "Start with one. You'll add the others from your group overview." : " ")}
            sx={fieldSx}
            required
          />
          {isGroup && (
            <Alert severity="info">
              You'll be the group owner: one login for every community, a group overview, and one invoice. Want help setting up the rest?{" "}
              <Link href={DEMO_URL} target="_blank" rel="noopener noreferrer">
                Book a 30-minute setup call
              </Link>
              .
            </Alert>
          )}
          <TextField
            select
            label="Your role (optional)"
            value={form.signupRole}
            onChange={update("signupRole")}
            helperText=" "
            sx={fieldSx}
          >
            <MenuItem value="">Choose one</MenuItem>
            {ROLES.map(([value, label]) => (
              <MenuItem key={value} value={value}>
                {label}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Work email"
            type="email"
            value={form.email}
            onChange={update("email")}
            autoComplete="email"
            error={Boolean(show("email"))}
            helperText={show("email") || " "}
            sx={fieldSx}
            required
          />
          <TextField
            label="Password"
            type="password"
            value={form.password}
            onChange={update("password")}
            autoComplete="new-password"
            error={Boolean(show("password"))}
            helperText={show("password") || "At least 8 characters"}
            sx={fieldSx}
            required
          />

          <TextField
            select
            label="How did you hear about us? (optional)"
            value={form.heardAbout}
            onChange={update("heardAbout")}
            helperText=" "
            sx={fieldSx}
          >
            <MenuItem value="">Choose one</MenuItem>
            {HEARD.map(([value, label]) => (
              <MenuItem key={value} value={value}>
                {label}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            label="Referral or promo code (optional)"
            value={referralCode}
            onChange={(e) => setReferralCode(cleanCode(e.target.value))}
            inputProps={{ maxLength: 30, autoCapitalize: "characters", style: { letterSpacing: "0.04em" } }}
            helperText={
              codeCheck?.valid
                ? `Code from ${codeCheck.partner}: ${codeCheck.offer.toLowerCase()}.`
                : codeCheck && codeCheck.valid === false
                  ? "We don't recognize this code. You can still sign up, and enter a code at checkout."
                  : " "
            }
            FormHelperTextProps={{ sx: { color: codeCheck?.valid ? "success.main" : undefined, fontWeight: codeCheck?.valid ? 600 : 400 } }}
            sx={fieldSx}
          />

          <Box>
            <FormControlLabel
              control={
                <Checkbox
                  checked={termsAccepted}
                  onChange={(event) => setTermsAccepted(event.target.checked)}
                  sx={{ color: "black", "&.Mui-checked": { color: "black" } }}
                />
              }
              label={
                <Typography variant="body2" sx={{ color: "black" }}>
                  I agree to the{" "}
                  <Link
                    component={RouterLink}
                    to="/terms-and-conditions"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Terms and Conditions
                  </Link>
                  ,{" "}
                  <Link
                    component={RouterLink}
                    to="/privacy-policy"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Privacy Policy
                  </Link>
                  , and{" "}
                  <Link
                    component={RouterLink}
                    to="/eula"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    End User License Agreement
                  </Link>
                </Typography>
              }
            />
            {show("terms") && (
              <FormHelperText error sx={{ ml: 1.75 }}>
                {errors.terms}
              </FormHelperText>
            )}
          </Box>

          <Button
            type="submit"
            variant="contained"
            disabled={submitting}
            sx={{ py: 1.4, fontWeight: 600, borderRadius: 999 }}
          >
            {submitting ? "Creating your workspace…" : "Create free account"}
          </Button>

          <Typography variant="body2" align="center" sx={{ color: "black" }}>
            Already have an account?{" "}
            <Link component={RouterLink} to="/login">
              Log in
            </Link>
          </Typography>
        </Box>
      </Paper>
    </Container>
  );
}
