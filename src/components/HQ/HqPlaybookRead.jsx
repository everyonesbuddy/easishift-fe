import { useEffect, useState } from "react";
import { Alert, Box, Button, ButtonBase, CircularProgress, GlobalStyles, TextField, Typography } from "@mui/material";
import { FiArrowRight, FiChevronDown, FiChevronRight, FiEdit2, FiPause, FiPlay, FiPrinter } from "react-icons/fi";
import { toast } from "react-toastify";
import api from "./hqApi";
import { IOS, tint } from "../../theme/ios";
import { Tag } from "./HqBits";
import { errorText } from "./hqFormat";
import { AUDIENCES, CHANNEL_LABELS, invalidatePlays } from "./usePlaybookPlays";
import { targetText } from "./playFormat";

// Plays read in the order of the machine: outbound, inbound, customers; then by the playbook's order.
const CHANNEL_ORDER = ["calls", "email", "linkedin", "newsletter", "search"];
const MOTION_ORDER = ["outbound", "inbound", "customers"];
const MOTION_COLOR = { outbound: IOS.blue, inbound: IOS.purple || "#AF52DE", customers: IOS.green };
const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0);
// Tag colors for the other ways to sort a play.
const LENS_COLOR = { free: IOS.green, paid: IOS.orange, cold: IOS.blue, warm: IOS.red, new: IOS.purple, existing: IOS.green };
const LENS_LABEL = { free: "Free", paid: "Paid", cold: "Cold", warm: "Warm", new: "New prospects", existing: "Existing customers" };
const LENS_KEYS = ["motion", "cost", "warmth", "reaches"];
const matches = (p, f) => LENS_KEYS.every((k) => !f[k]?.length || f[k].includes(k === "motion" ? p.motion || "outbound" : p[k]));

const H = ({ children, sub }) => (
  <Box sx={{ mt: 4.5, mb: 1.5, breakAfter: "avoid" }}>
    <Typography component="h2" sx={{ fontSize: 21, fontWeight: 700, letterSpacing: "-0.02em" }}>{children}</Typography>
    {sub && <Typography sx={{ color: IOS.secondary, fontSize: 14.5, mt: 0.25 }}>{sub}</Typography>}
  </Box>
);
const card = { p: 2, borderRadius: IOS.radius.card, bgcolor: IOS.surface, border: `1px solid ${IOS.hairline}`, breakInside: "avoid" };
const Label = ({ children }) => <Typography sx={{ fontSize: 12, fontWeight: 700, color: IOS.secondary, textTransform: "uppercase", letterSpacing: "0.04em", mt: 1.25 }}>{children}</Typography>;

/** One play: who, the goal, when, the steps, and its scripts (folded). */
function Play({ p, onToggle, busy }) {
  const [open, setOpen] = useState(false);
  const ready = p.active === false;
  return (
    <Box sx={{ ...card, borderLeft: `4px solid ${ready ? IOS.orange : IOS.green}` }}>
      <Box sx={{ display: "flex", gap: 1, alignItems: "center", flexWrap: "wrap" }}>
        <Typography sx={{ fontWeight: 700, fontSize: 16.5, flex: "1 1 260px" }}>{p.title}</Typography>
        <Tag color={ready ? IOS.orange : IOS.green}>{ready ? "Ready" : "Running"}</Tag>
        <Button
          data-hq-chrome
          size="small"
          variant={ready ? "contained" : "text"}
          disableElevation
          disabled={busy}
          startIcon={ready ? <FiPlay /> : <FiPause />}
          onClick={() => onToggle(p)}
          sx={{ borderRadius: IOS.radius.round, ...(ready ? {} : { color: IOS.secondary }) }}
        >
          {ready ? "Turn it on" : "Pause"}
        </Button>
      </Box>
      <Typography sx={{ fontSize: 14.5, color: IOS.secondary, mt: 0.5 }}>{p.goal}</Typography>
      <Box sx={{ display: "flex", gap: 0.75, flexWrap: "wrap", mt: 1 }}>
        {["cost", "warmth", "reaches"].map((k) => (p[k] ? <Tag key={k} color={LENS_COLOR[p[k]]}>{LENS_LABEL[p[k]]}</Tag> : null))}
        {(p.audience || []).map((a) => (AUDIENCES[a] ? <Tag key={a} color={AUDIENCES[a].color}>{AUDIENCES[a].short}</Tag> : null))}
        {p.weeklyTarget ? <Tag color={IOS.blue}>{targetText(p)}</Tag> : null}
        {p.followUps?.length ? <Tag color={IOS.blue}>Follow-ups on day {p.followUps.join(", ")}</Tag> : null}
      </Box>
      <Label>Who</Label>
      <Typography sx={{ fontSize: 14.5, lineHeight: 1.55 }}>{p.who}</Typography>
      {p.when && (
        <>
          <Label>When</Label>
          <Typography sx={{ fontSize: 14.5, lineHeight: 1.55 }}>
            {p.when}
            {p.volume ? ` ${p.volume}` : ""}
          </Typography>
        </>
      )}
      {p.steps?.length > 0 && (
        <>
          <Label>{ready ? "How to set it up" : "How it runs"}</Label>
          <Box component="ol" sx={{ m: 0, mt: 0.5, pl: 2.5, "& li": { fontSize: 14.5, lineHeight: 1.55, mb: 0.5 } }}>
            {p.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </Box>
        </>
      )}
      {p.scripts?.length > 0 && (
        <>
          <ButtonBase onClick={() => setOpen(!open)} sx={{ mt: 1, fontSize: 13.5, fontWeight: 650, color: IOS.blue, gap: 0.5 }}>
            {open ? <FiChevronDown /> : <FiChevronRight />} Scripts ({p.scripts.length})
          </ButtonBase>
          {open &&
            p.scripts.map((s) => (
              <Box key={s.label} sx={{ mt: 1, p: 1.5, borderRadius: "10px", bgcolor: IOS.canvas }}>
                <Typography sx={{ fontSize: 13, fontWeight: 700 }}>{s.label}</Typography>
                {s.subject && <Typography sx={{ fontSize: 13.5, color: IOS.secondary }}>Subject: {s.subject}</Typography>}
                <Typography sx={{ fontSize: 14, whiteSpace: "pre-wrap", lineHeight: 1.55, mt: 0.5 }}>{s.body}</Typography>
              </Box>
            ))}
        </>
      )}
    </Box>
  );
}

/** Edit the overview and the message (the line, under it, the four ways, words, offer). */
function EditText({ meta, onSaved, onCancel }) {
  const [m, setM] = useState({ overview: meta.overview || "", message: { ...meta.message, ways: (meta.message?.ways || []).map((w) => ({ ...w })) } });
  const [saving, setSaving] = useState(false);
  const setMsg = (k, v) => setM((x) => ({ ...x, message: { ...x.message, [k]: v } }));
  const setWay = (i, k, v) => setM((x) => ({ ...x, message: { ...x.message, ways: x.message.ways.map((w, j) => (j === i ? { ...w, [k]: v } : w)) } }));
  const f = { size: "small", fullWidth: true, multiline: true, sx: { bgcolor: IOS.surface, mt: 1.5 } };
  const save = async () => {
    setSaving(true);
    try {
      await api.put("/hq/playbook/meta", { ...meta, overview: m.overview, message: m.message });
      toast.success("Saved");
      onSaved();
    } catch (err) {
      toast.error(errorText(err, "Couldn't save"));
    } finally {
      setSaving(false);
    }
  };
  return (
    <Box sx={{ maxWidth: 860 }}>
      <TextField {...f} label="The line" value={m.message.line || ""} onChange={(e) => setMsg("line", e.target.value)} />
      <TextField {...f} label="Under the line" value={m.message.under || ""} onChange={(e) => setMsg("under", e.target.value)} />
      <TextField {...f} label="How we sell" minRows={3} value={m.overview} onChange={(e) => setM({ ...m, overview: e.target.value })} />
      {m.message.ways.map((w, i) => (
        <Box key={w.key || i} sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "220px 1fr" }, gap: 1 }}>
          <TextField {...f} multiline={false} label={`Way ${i + 1}`} value={w.name} onChange={(e) => setWay(i, "name", e.target.value)} />
          <TextField {...f} label="What it is" value={w.what} onChange={(e) => setWay(i, "what", e.target.value)} />
        </Box>
      ))}
      <TextField {...f} label="The offer" value={m.message.offer || ""} onChange={(e) => setMsg("offer", e.target.value)} />
      <TextField {...f} label="Words to use" value={m.message.use || ""} onChange={(e) => setMsg("use", e.target.value)} />
      <TextField {...f} label="Words to avoid" value={m.message.avoid || ""} onChange={(e) => setMsg("avoid", e.target.value)} />
      <Box sx={{ display: "flex", gap: 1, mt: 2 }}>
        <Button variant="contained" disableElevation disabled={saving} onClick={save}>
          Save
        </Button>
        <Button onClick={onCancel}>Cancel</Button>
      </Box>
    </Box>
  );
}

/**
 * The playbook on one page: the message, how we sell, the four ways to show
 * it, the machine (outbound, inbound, customers feeding one funnel), each
 * motion's plays (running or ready to turn on), and the week.
 */
export default function HqPlaybookRead() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [edit, setEdit] = useState(false);
  const [busy, setBusy] = useState(null);
  const [key, setKey] = useState(0);
  const [filters, setFilters] = useState({}); // lens -> chosen values; a play shows if it matches every lens that has a choice
  const flip = (lens, value) =>
    setFilters((f) => {
      const cur = f[lens] || [];
      return { ...f, [lens]: cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value] };
    });

  useEffect(() => {
    api
      .get("/hq/playbook")
      .then((res) => {
        setData(res.data);
        setError("");
      })
      .catch((err) => setError(errorText(err, "Couldn't load the playbook")));
  }, [key]);

  const toggle = async (p) => {
    const on = p.active === false;
    if (on && !window.confirm(`Turn on "${p.title}"? It goes on This week from now. Set it up in Google Ads first if it's an ads play.`)) return;
    setBusy(p._id);
    try {
      await api.patch(`/hq/playbook/plays/${p._id}`, { active: on });
      invalidatePlays();
      toast.success(on ? "Turned on. It's on This week now." : "Paused. It's off This week.");
      setKey((k) => k + 1);
    } catch (err) {
      toast.error(errorText(err, "Couldn't change it"));
    } finally {
      setBusy(null);
    }
  };

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!data) return <CircularProgress size={22} />;
  const { meta, plays } = data;
  const msg = meta.message || {};
  if (edit) {
    return (
      <EditText
        meta={meta}
        onSaved={() => {
          setEdit(false);
          setKey((k) => k + 1);
        }}
        onCancel={() => setEdit(false)}
      />
    );
  }
  const [a, b] = meta.founders?.length ? meta.founders : ["Founder A", "Founder B"];

  return (
    <Box sx={{ maxWidth: 1000 }}>
      <GlobalStyles styles={{ "@media print": { "[data-hq-chrome]": { display: "none !important" }, body: { background: "#fff" } } }} />
      <Box data-hq-chrome sx={{ display: "flex", gap: 1, mb: 2 }}>
        <Button size="small" variant="outlined" startIcon={<FiEdit2 />} onClick={() => setEdit(true)} sx={{ borderRadius: IOS.radius.round }}>
          Edit the text
        </Button>
        <Button size="small" variant="outlined" startIcon={<FiPrinter />} onClick={() => window.print()} sx={{ borderRadius: IOS.radius.round }}>
          Print or save as PDF
        </Button>
      </Box>

      <Box sx={{ ...card, bgcolor: "#0F172A", color: "#fff", border: 0, p: { xs: 2.5, md: 3.5 } }}>
        <Typography sx={{ fontSize: 12, fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", color: "#93C5FD" }}>The message</Typography>
        <Typography sx={{ fontSize: { xs: 26, md: 34 }, fontWeight: 900, letterSpacing: "-0.03em", lineHeight: 1.1, mt: 1 }}>{msg.line}</Typography>
        <Typography sx={{ fontSize: 15.5, color: "rgba(255,255,255,0.8)", mt: 1.5, maxWidth: 760, lineHeight: 1.55 }}>{msg.under}</Typography>
      </Box>

      <H>How we sell</H>
      <Typography sx={{ fontSize: 15.5, lineHeight: 1.65, maxWidth: 860 }}>{meta.overview}</Typography>
      {msg.offer && (
        <Typography sx={{ fontSize: 15, lineHeight: 1.6, mt: 1, maxWidth: 860 }}>
          <b>The offer:</b> {msg.offer}
        </Typography>
      )}

      <H sub="Same message, four ways to show it. LinkedIn rotates them week by week; calls and emails use whichever fits.">Four ways to show it</H>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(4, 1fr)" }, gap: 1.5 }}>
        {(msg.ways || []).map((w, i) => (
          <Box key={w.key || i} sx={card}>
            <Typography sx={{ fontSize: 12, fontWeight: 700, color: IOS.blue }}>Week {i + 1}</Typography>
            <Typography sx={{ fontWeight: 700, fontSize: 16 }}>{w.name}</Typography>
            <Typography sx={{ fontSize: 14, color: IOS.secondary, mt: 0.5, lineHeight: 1.5 }}>{w.what}</Typography>
          </Box>
        ))}
      </Box>

      <H sub="Three motions feed one funnel. Each play below belongs to one of them.">The machine</H>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" }, gap: 1.5 }}>
        {(meta.motions || []).map((m) => (
          <Box key={m.key} sx={{ ...card, borderTop: `4px solid ${MOTION_COLOR[m.key]}` }}>
            <Typography sx={{ fontWeight: 800, fontSize: 16 }}>
              {m.name}
              {m.jargon && <Box component="span" sx={{ fontWeight: 500, color: IOS.secondary, fontSize: 14 }}> ({m.jargon})</Box>}
            </Typography>
            <Typography sx={{ fontSize: 13.5, color: IOS.secondary, mt: 0.25, mb: 1 }}>{m.why}</Typography>
            {(m.flow || []).map((step, i) => (
              <Box key={step} sx={{ display: "flex", gap: 1, alignItems: "baseline", py: 0.35 }}>
                <Box component="span" sx={{ fontSize: 12, fontWeight: 800, color: MOTION_COLOR[m.key], minWidth: 14 }}>{i + 1}</Box>
                <Typography sx={{ fontSize: 14, lineHeight: 1.45 }}>{step}</Typography>
              </Box>
            ))}
          </Box>
        ))}
      </Box>
      {meta.funnel?.length > 0 && (
        <Box sx={{ ...card, mt: 1.5, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 0.75 }}>
          <Typography sx={{ fontSize: 13, fontWeight: 700, color: IOS.secondary, mr: 0.5 }}>One funnel:</Typography>
          {meta.funnel.map((f, i) => (
            <Box key={f} sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
              <Box sx={{ px: 1.25, py: 0.4, borderRadius: 999, bgcolor: IOS.canvas, fontSize: 13.5, fontWeight: 650 }}>{f}</Box>
              {i < meta.funnel.length - 1 && <FiArrowRight size={13} color={IOS.tertiary} />}
            </Box>
          ))}
        </Box>
      )}

      <H sub="A play sits in several categories at once. Pick any to narrow the list; pick two in one row to see either.">Every play</H>
      <Box data-hq-chrome sx={{ ...card, display: "grid", gap: 1 }}>
        {[
          { key: "motion", name: "Who starts", values: (meta.motions || []).map((m) => ({ key: m.key, name: m.name })) },
          ...(meta.lenses || []),
        ].map((lens) => (
          <Box key={lens.key} sx={{ display: "flex", gap: 0.75, alignItems: "center", flexWrap: "wrap" }}>
            <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: IOS.secondary, width: 110 }}>{lens.name}</Typography>
            {lens.values.map((v) => {
              const on = (filters[lens.key] || []).includes(v.key);
              const n = plays.filter((p) => matches(p, { [lens.key]: [v.key] })).length;
              return (
                <ButtonBase
                  key={v.key}
                  title={v.what || ""}
                  onClick={() => flip(lens.key, v.key)}
                  sx={{ px: 1.25, py: 0.45, borderRadius: 999, fontSize: 13, fontWeight: 650, border: `1px solid ${on ? IOS.blue : IOS.hairline}`, bgcolor: on ? tint(IOS.blue, 0.1) : IOS.surface, color: on ? IOS.blue : IOS.ink }}
                >
                  {v.name} · {n}
                </ButtonBase>
              );
            })}
          </Box>
        ))}
        {LENS_KEYS.some((k) => filters[k]?.length) && (
          <Typography sx={{ fontSize: 13, color: IOS.secondary }}>
            Showing {plays.filter((p) => matches(p, filters)).length} of {plays.length} plays ·{" "}
            <ButtonBase onClick={() => setFilters({})} sx={{ fontSize: 13, fontWeight: 650, color: IOS.blue, verticalAlign: "baseline" }}>
              Clear
            </ButtonBase>
          </Typography>
        )}
      </Box>

      {MOTION_ORDER.map((key) => {
        const m = (meta.motions || []).find((x) => x.key === key) || { name: key };
        const list = plays.filter((p) => (p.motion || "outbound") === key && matches(p, filters)).sort(byOrder);
        if (!list.length) return null;
        const on = list.filter((p) => p.active !== false).length;
        const ads = list.filter((p) => p.channel === "search");
        const rest = list.filter((p) => p.channel !== "search");
        return (
          <Box key={key}>
            <H sub={`${on} running${list.length - on ? ` · ${list.length - on} ready to turn on` : ""}. Pause one and it comes off This week; turn one on and it goes on.`}>
              <Box component="span" sx={{ color: MOTION_COLOR[key] }}>●</Box> {m.name}
              {m.jargon && <Box component="span" sx={{ fontWeight: 500, color: IOS.secondary, fontSize: 16 }}> ({m.jargon})</Box>}
            </H>
            <Box sx={{ display: "grid", gap: 1.5 }}>
              {rest.map((p) => (
                <Play key={p._id} p={p} onToggle={toggle} busy={busy === p._id} />
              ))}
              {ads.length > 0 && (
                <Box sx={{ ...card, bgcolor: IOS.canvas }}>
                  <Typography sx={{ fontWeight: 800, fontSize: 16 }}>Google Ads: three campaigns, three different people</Typography>
                  <Typography sx={{ fontSize: 14, color: IOS.secondary, mt: 0.5, mb: 1.5, lineHeight: 1.55 }}>
                    Not redundant: brand catches people who already heard of us and search our name; retargeting reminds people who visited the site; new customers is the only one that finds strangers. The first two are cheap and run now ($5 a day together); the third waits until 2 or 3 customers are paying.
                  </Typography>
                  <Box sx={{ display: "grid", gap: 1.5 }}>
                    {ads.map((p) => (
                      <Play key={p._id} p={p} onToggle={toggle} busy={busy === p._id} />
                    ))}
                  </Box>
                </Box>
              )}
            </Box>
          </Box>
        );
      })}

      <H sub={meta.note}>The week</H>
      <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", "& td, & th": { borderBottom: `1px solid ${IOS.hairline}`, p: 1, textAlign: "left", verticalAlign: "top", fontSize: 14.5 }, "& th": { fontSize: 12.5, color: IOS.secondary } }}>
        <thead>
          <tr>
            <th style={{ width: 110 }}>Day</th>
            <th>{a}</th>
            <th>{b}</th>
          </tr>
        </thead>
        <tbody>
          {(meta.week || []).map((r) => (
            <tr key={r.day}>
              <td style={{ fontWeight: 700 }}>{r.day}</td>
              <td>{r.a}</td>
              <td>{r.b}</td>
            </tr>
          ))}
        </tbody>
      </Box>

      <H>Words</H>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 1.5 }}>
        <Box sx={{ ...card, bgcolor: tint(IOS.green, 0.06) }}>
          <Typography sx={{ fontWeight: 700, color: IOS.greenText }}>Use</Typography>
          <Typography sx={{ fontSize: 14.5, mt: 0.5, lineHeight: 1.55 }}>{msg.use}</Typography>
        </Box>
        <Box sx={{ ...card, bgcolor: tint(IOS.red, 0.05) }}>
          <Typography sx={{ fontWeight: 700, color: IOS.redText }}>Avoid</Typography>
          <Typography sx={{ fontSize: 14.5, mt: 0.5, lineHeight: 1.55 }}>{msg.avoid}</Typography>
        </Box>
      </Box>
      <Typography sx={{ fontSize: 12.5, color: IOS.tertiary, mt: 3 }}>Channels: {CHANNEL_ORDER.map((c) => CHANNEL_LABELS[c]).join(" · ")}</Typography>
    </Box>
  );
}
