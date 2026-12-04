// Website traffic that's almost certainly not people.
//
// A page hit by a bot (or a monitor) looks the same every time: thousands of
// "visitors" who each view it exactly once, arrive direct, and don't engage.
// People who land on a page often view it again or move around. So a page
// is flagged when it has a lot of visitors, about one view each, makes up a
// big share of all visitors, and the site's engagement is low overall.
// An estimate, shown as one, never a correction to Google's numbers.

const MIN_VISITORS = 100; // too small to matter below this
const ONE_VIEW_EACH = 1.05; // views per visitor
const BIG_SHARE = 0.3; // of all visitors
const LOW_ENGAGEMENT = 0.35; // engaged visits / visits, site-wide

/**
 * pages: [{ pagePath, screenPageViews, activeUsers }]
 * totals: { activeUsers, sessions, engagedSessions }
 * Returns { pages: [{ path, visitors }], visitors, realVisitors } (empty when nothing looks off).
 */
export function likelyBots(pages = [], totals = {}) {
  const all = Number(totals.activeUsers) || 0;
  const sessions = Number(totals.sessions) || 0;
  const engaged = sessions ? (Number(totals.engagedSessions) || 0) / sessions : 1;
  if (!all || engaged >= LOW_ENGAGEMENT) return { pages: [], visitors: 0, realVisitors: all };
  const flagged = pages
    .map((p) => ({ path: p.pagePath, views: Number(p.screenPageViews) || 0, visitors: Number(p.activeUsers) || 0 }))
    .filter((p) => p.visitors >= MIN_VISITORS && p.views / p.visitors <= ONE_VIEW_EACH && p.visitors / all >= BIG_SHARE)
    .map(({ path, visitors }) => ({ path, visitors }));
  const visitors = flagged.reduce((a, p) => a + p.visitors, 0);
  return { pages: flagged, visitors, realVisitors: Math.max(0, all - visitors) };
}
