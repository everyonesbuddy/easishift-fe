import { useAuth } from "../context/AuthContext";
import { industryOf, termsFor, featureOn, scheduleModeOf } from "../config/industries";

/** The workspace's industry, its words, and which optional features are on. */
export default function useIndustry() {
  const { facilityPreferences } = useAuth();
  const industry = industryOf(facilityPreferences);
  return {
    industry,
    terms: termsFor(industry),
    isPublicSafety: industry === "public_safety",
    has: (feature) => featureOn(facilityPreferences, feature),
    // "weekly" or "bid": how this workspace builds its schedule.
    scheduleMode: scheduleModeOf(facilityPreferences),
    byBid: scheduleModeOf(facilityPreferences) === "bid",
  };
}
