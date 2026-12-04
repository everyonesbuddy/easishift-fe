import test from "node:test";
import assert from "node:assert/strict";
import { likelyBots } from "./webTraffic.js";

const totals = { activeUsers: 3787, sessions: 4070, engagedSessions: 651 };
const pages = [
  { pagePath: "/signup-tenant", screenPageViews: 3315, activeUsers: 3314 },
  { pagePath: "/portal", screenPageViews: 673, activeUsers: 127 },
  { pagePath: "/", screenPageViews: 419, activeUsers: 373 },
];

test("flags a page of one-view visitors that swamps the site", () => {
  const out = likelyBots(pages, totals);
  assert.deepEqual(out.pages, [{ path: "/signup-tenant", visitors: 3314 }]);
  assert.equal(out.realVisitors, 473);
});

test("leaves real traffic alone", () => {
  assert.deepEqual(likelyBots(pages, { ...totals, engagedSessions: 2500 }).pages, [], "engagement is healthy");
  const small = [{ pagePath: "/", screenPageViews: 90, activeUsers: 88 }];
  assert.deepEqual(likelyBots(small, { activeUsers: 120, sessions: 130, engagedSessions: 20 }).pages, [], "too few visitors to call it");
  assert.equal(likelyBots([], {}).realVisitors, 0);
});
