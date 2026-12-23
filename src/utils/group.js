import { useCallback, useEffect, useState } from "react";
import api from "../config/api";

// GET /groups/me, shared by the sidebar switcher and the group page.
let cached = null;
let inflight = null;
const listeners = new Set();

export const loadGroup = (force = false) => {
  if (!force && cached) return Promise.resolve(cached);
  if (!force && inflight) return inflight;
  inflight = api
    .get("/groups/me")
    .then((res) => {
      cached = res.data;
      listeners.forEach((fn) => fn(cached));
      return cached;
    })
    .catch(() => null)
    .finally(() => {
      inflight = null;
    });
  return inflight;
};

/** The group, my group role and the communities I can open (null while loading). */
export function useGroup(enabled = true) {
  const [data, setData] = useState(cached);
  useEffect(() => {
    if (!enabled) return undefined;
    listeners.add(setData);
    loadGroup().then((d) => d && setData(d));
    return () => listeners.delete(setData);
  }, [enabled]);
  const refresh = useCallback(() => loadGroup(true), []);
  return { group: data, refresh };
}

export const clearGroupCache = () => {
  cached = null;
};

/**
 * Opens another community: a new session for it, then a fresh load of the
 * app (every page reads the community from the session).
 */
export async function switchBuilding(tenantId, to = "/dashboard") {
  const res = await api.post("/groups/switch", { tenantId });
  const token = res.data?.token;
  if (token) {
    try {
      localStorage.setItem("token", token);
    } catch {
      // Cookie still carries the session.
    }
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  }
  cached = null;
  window.location.assign(to);
}

export const GROUP_ROLE_OPTIONS = [
  { value: "group_admin", label: "Group admin", note: "Everything in every community, including billing and group people." },
  { value: "regional", label: "Regional", note: "Runs schedules, staff and labor in their communities. No billing." },
  { value: "group_viewer", label: "Group viewer", note: "Looks only. No dollar amounts." },
];

export const FACILITY_TYPE_OPTIONS = [
  { value: "assisted_living", label: "Assisted living" },
  { value: "memory_care", label: "Memory care" },
  { value: "skilled_nursing", label: "Skilled nursing" },
  { value: "group_home", label: "Group home" },
  { value: "behavioral_health", label: "Behavioral health" },
  { value: "hospice_house", label: "Hospice house" },
  { value: "police_public_safety", label: "Police / public safety" },
  { value: "other", label: "Other" },
];
