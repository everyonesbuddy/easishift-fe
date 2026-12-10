import { useEffect, useState } from "react";
import { Alert, Box, Button, ButtonBase, CircularProgress, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { FiChevronDown, FiChevronRight } from "react-icons/fi";
import api from "./hqApi";
import { IOS } from "../../theme/ios";
import { errorText } from "./hqFormat";
import { AUDIENCES } from "./usePlaybookPlays";
import HqPlays from "./HqPlays";
import HqContentPlan from "./HqContentPlan";
import { PlayCard } from "./PlayCards";
import { LogTouch, TouchLog } from "./LogTouch";
import BuyerMessage from "./BuyerMessage";


/** Small tab bar used inside a page. */
export function SubTabs({ tabs, value, onChange }) {
  return (
    <Box sx={{ display: "flex", gap: 0.5, mb: 2, borderBottom: `1px solid ${IOS.separator}`, overflowX: "auto" }}>
      {tabs.map(([k, label]) => (
        <ButtonBase
          key={k}
          onClick={() => onChange(k)}
          sx={{ px: 1.5, py: 1, fontSize: 14.5, fontWeight: value === k ? 700 : 500, color: value === k ? IOS.ink : IOS.secondary, borderBottom: `2px solid ${value === k ? IOS.ink : "transparent"}`, mb: "-1px", whiteSpace: "nowrap" }}
        >
          {label}
        </ButtonBase>
      ))}
    </Box>
  );
}

// Which tab a play belongs on.
const tabForPlay = (p) => (p.channel === "calls" ? "calls" : p.channel === "email" ? "email" : p.channel === "linkedin" && p.countsFrom === "activities" ? "linkedin" : p.channel === "facebook" && p.countsFrom === "activities" ? "facebook" : "content");

const TABS = {
  content: { label: "Content", note: "What we publish for them: LinkedIn posts, videos, the weekly Klaviyo email, blog posts and templates. Each campaign below has templates to start a piece from; the pieces themselves are planned on the Content calendar." },
  email: { label: "Cold email", note: "One-to-one emails from your own inbox, not Klaviyo. The people to email, and their follow-ups, are on This week; the emails are in each campaign's scripts below." },
  calls: { label: "Calls", note: "Phone calls to the building. Who to call, and call-backs, are on This week; what to say is in each campaign's scripts below." },
  facebook: { label: "Facebook groups", note: "Groups we're in and the people we message from them. Track and log them on the Facebook page; each group's next step is in This week." },
  linkedin: { label: "LinkedIn outreach", note: "Messages, one person at a time. Who to message is on This week; what to say is in each campaign's scripts below." },
};

/**
 * One buyer's marketing plays: a short explanation, then tabs. "To do now"
 * has everything for this buyer; each other tab is one way we reach them
 * (content, cold email, calls…) with its plays and its own to-dos.
 */
export default function HqAudience({ audiences, reloadKey, onChanged }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("");
  const [open, setOpen] = useState(() => new Set());
  const [editing, setEditing] = useState(null);
  const [showLog, setShowLog] = useState(false);
  const [key, setKey] = useState(0);
  const navigate = useNavigate();
  const audKey = audiences.join(",");

  useEffect(() => {
    let off = false;
    api
      .get("/hq/playbook")
      .then((res) => !off && setData(res.data))
      .catch((err) => !off && setError(errorText(err, "Couldn't load this page")));
    return () => {
      off = true;
    };
  }, [reloadKey, key, audKey]);

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!data) return <CircularProgress size={22} />;

  const mine = (list) => (list || []).some((a) => audiences.includes(a));
  const buyers = (data.meta.buyers || []).filter((b) => audiences.includes(b.key));
  const plays = data.plays.filter((p) => mine(p.audience));
  const playTab = new Map(data.plays.map((p) => [String(p._id), tabForPlay(p)]));
  const tabs = ["calls", "email", "facebook", "linkedin", "content"].filter((t) => plays.some((p) => tabForPlay(p) === t));
  const current = tabs.includes(tab) ? tab : tabs[0] || "";
  // Which tab a to-do belongs on.
  const todoTab = (t) => (t.playId && playTab.get(t.playId)) || (t.channel === "calls" ? "calls" : t.channel === "email" ? "email" : "content");
  const toggle = (id) =>
    setOpen((st) => {
      const nx = new Set(st);
      if (nx.has(id)) nx.delete(id);
      else nx.add(id);
      return nx;
    });

  return (
    <Box>
      {/* The explanation */}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: `repeat(${Math.max(1, buyers.length)}, 1fr)` }, gap: 1.25, mb: 2.5 }}>
        {buyers.map((b) => {
          const color = AUDIENCES[b.key]?.color || IOS.blue;
          return (
            <Box key={b.key} sx={{ p: 2, borderRadius: IOS.radius.card, bgcolor: IOS.surface, border: `1px solid ${IOS.hairline}`, borderLeft: `4px solid ${color}` }}>
              <Typography sx={{ fontWeight: 700, fontSize: 16, color }}>{b.name}</Typography>
              <Typography sx={{ fontSize: 14, mt: 0.5, lineHeight: 1.5 }}>{b.who}</Typography>
              {[
                ["They care about", b.cares],
                ["What we offer", b.offer],
                ["How we reach them", b.how],
              ].map(([k, v]) => (
                <Typography key={k} sx={{ fontSize: 14, mt: 0.75, lineHeight: 1.5 }}>
                  <b>{k}:</b> {v}
                </Typography>
              ))}
              <BuyerMessage buyer={b} color={color} compact />
            </Box>
          );
        })}
      </Box>

      <SubTabs tabs={tabs.map((t) => [t, TABS[t].label])} value={current} onChange={setTab} />
      <Typography sx={{ color: IOS.secondary, fontSize: 13.5, mb: 1.5 }}>
        This week's to-dos for every channel are on <ButtonBase onClick={() => navigate("/hq/week")} sx={{ color: IOS.blue, fontSize: 13.5, fontWeight: 600, verticalAlign: "baseline" }}>This week</ButtonBase>.
      </Typography>

      {current && (
        <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 2 }}>
          <Typography sx={{ color: IOS.secondary, fontSize: 14.5 }}>{TABS[current].note}</Typography>

          {current === "facebook" && (
            <Box>
              <Button variant="contained" disableElevation onClick={() => navigate("/hq/facebook")} sx={{ borderRadius: IOS.radius.round }}>
                Open Facebook groups & people
              </Button>
            </Box>
          )}

          <HqPlays
            audiences={audiences}
            filter={(t) => todoTab(t) === current}
            hideChannels={current !== "content"}
            reloadKey={reloadKey + key}
            onChanged={onChanged}
            title={`Get back to them: ${TABS[current].label.toLowerCase()}`}
            note=" "
            emptyText="Nothing to do here right now."
            hideEmpty
          />

          <Box>
            <Typography sx={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.06em", color: IOS.secondary, textTransform: "uppercase", mb: 0.75 }}>
              Campaigns
            </Typography>
            <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 1 }}>
              {plays
                .filter((p) => tabForPlay(p) === current)
                .map((p) => (
                  <PlayCard
                    key={p._id}
                    play={p}
                    open={open.has(p._id)}
                    onToggle={() => toggle(p._id)}
                    editing={editing === p._id}
                    onEdit={() => setEditing(p._id)}
                    onDone={() => {
                      setEditing(null);
                      setKey((k) => k + 1);
                    }}
                  />
                ))}
            </Box>
          </Box>

          {current !== "content" && current !== "facebook" && (
            <Box>
              <Button size="small" startIcon={showLog ? <FiChevronDown /> : <FiChevronRight />} onClick={() => setShowLog(!showLog)} sx={{ color: IOS.secondary }}>
                Log a batch or something not on This week
              </Button>
              {showLog && (
                <Box sx={{ p: 2, mt: 1, bgcolor: IOS.surface, borderRadius: IOS.radius.card, border: `1px solid ${IOS.hairline}` }}>
                  <Typography sx={{ color: IOS.secondary, fontSize: 13.5, mb: 1.5 }}>
                    For a batch ("15 calls this morning") or anything you didn't tick on This week. It counts toward the campaign's weekly target.
                  </Typography>
                  <LogTouch
                    key={current}
                    plays={plays.filter((p) => tabForPlay(p) === current && p.countsFrom === "activities")}
                    onLogged={() => {
                      setKey((k) => k + 1);
                      onChanged?.();
                    }}
                  />
                  <Box sx={{ mt: 2 }}>
                    <TouchLog plays={plays.filter((p) => tabForPlay(p) === current)} reloadKey={reloadKey + key} onChanged={() => setKey((k) => k + 1)} />
                  </Box>
                </Box>
              )}
            </Box>
          )}

          {current === "content" && (
            <Box sx={{ p: 2, bgcolor: IOS.surface, borderRadius: IOS.radius.card, border: `1px solid ${IOS.hairline}`, display: "flex", gap: 2, alignItems: "center", flexWrap: "wrap" }}>
              <Typography sx={{ flex: "1 1 320px", fontSize: 14.5 }}>
                Every piece (its status, due date and draft) lives on the <b>Content calendar</b>. This week's pieces are also on <b>This week</b>.
              </Typography>
              <Button variant="outlined" onClick={() => navigate("/hq/calendar")} sx={{ borderRadius: IOS.radius.round }}>
                Open the Content calendar
              </Button>
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
}
