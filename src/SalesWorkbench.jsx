import React, { useState, useMemo } from "react";
import {
  ArrowRight,
  ArrowLeft,
  Check,
  ChevronDown,
  Edit3,
  LogOut,
  User,
  Sparkles,
  Mail,
  Target,
  Calendar,
  AlertCircle,
  Terminal,
} from "lucide-react";

// ============================================================
// TASK CATALOG — defined as data so RevOps can add tasks
// without touching the UI shell (acceptance criterion #9).
// Accent maps to Hometown product family:
//   sky    = Engage      (communication / re-engagement)  → Renewal
//   yellow = Box Office  (entry / new doors opening)      → Prospect
//   lilac  = Schoolfundr (campaigns)                       → Use-case
// ============================================================
const TASK_CATALOG = [
  {
    id: "renewal",
    name: "Renewal Outreach & Confirmation",
    teams: ["Ticketing", "Fundraising"],
    description:
      "Pull accounts in your renewal window, review the list, and stage a sequence in your voice.",
    output: "Multi-step email sequence + Salesforce tasks",
    eta: "~5 min",
    icon: Calendar,
    accent: "sky",
    family: "Schoolfundr",
    depth: "full",
  },
  {
    id: "prospect",
    name: "Prospect List Generation",
    teams: ["Ticketing", "Fundraising"],
    description:
      "Find net-new prospects by geography, department, and competitor footprint. Writes Leads to Salesforce.",
    output: "Lead list + Salesforce campaign",
    eta: "~3 min",
    icon: Target,
    accent: "yellow",
    family: "Box Office & Schoolfundr",
    depth: "stub",
  },
  {
    id: "usecase",
    name: "Use-case Email Sequence",
    teams: ["Ticketing", "Fundraising"],
    description:
      "Spin up a campaign sequence (Fall Football, Spring Fundraiser, etc.) for a chosen audience.",
    output: "Drafted sequence ready to stage",
    eta: "~4 min",
    icon: Mail,
    accent: "lilac",
    family: "Box Office & Schoolfundr & Engage",
    depth: "stub",
  },
];

// ============================================================
// MOCK DATA
// ============================================================
const MOCK_RENEWAL_CANDIDATES = [
  { id: "a1", account: "Westlake High School", contact: "Diane Reeves", role: "Athletic Director", sport: "Football", renewalDate: "2026-05-18", lastTouch: "12 days ago", lastValue: "$8,400", products: ["Box Office", "Concessions"], territory: "TX-Central" },
  { id: "a2", account: "Maple Grove ISD", contact: "Marcus Allen", role: "AD", sport: "Football", renewalDate: "2026-05-22", lastTouch: "4 days ago", lastValue: "$12,200", products: ["Box Office"], territory: "MN-Metro" },
  { id: "a3", account: "Rio Vista Unified", contact: "Sandra Ng", role: "AD", sport: "Multi-sport", renewalDate: "2026-06-02", lastTouch: "21 days ago", lastValue: "$6,750", products: ["Box Office", "Engage"], territory: "CA-North" },
  { id: "a4", account: "Pinecrest Academy", contact: "Robert Tanaka", role: "AD", sport: "Basketball", renewalDate: "2026-06-09", lastTouch: "Never", lastValue: "$4,200", products: ["Box Office"], territory: "GA-Atlanta" },
  { id: "a5", account: "Northgate Charter", contact: "Lia Okafor", role: "Activities Director", sport: "Football", renewalDate: "2026-06-14", lastTouch: "8 days ago", lastValue: "$9,100", products: ["Box Office", "Schoolfundr"], territory: "NC-Charlotte" },
  { id: "a6", account: "Cedar Bluff Schools", contact: "Hank Marston", role: "AD", sport: "Football", renewalDate: "2026-06-21", lastTouch: "33 days ago", lastValue: "$5,800", products: ["Box Office"], territory: "TN-East" },
  { id: "a7", account: "Brookfield Prep", contact: "Ana Velasquez", role: "AD", sport: "Soccer", renewalDate: "2026-06-27", lastTouch: "16 days ago", lastValue: "$7,300", products: ["Box Office", "Concessions"], territory: "IL-Chicago" },
];

const MOCK_PROSPECTS = [
  { name: "Highland Park HS", state: "TX", dept: "Athletics", competitor: "GoFan", size: 1850 },
  { name: "Cherry Creek Schools", state: "CO", dept: "Athletics", competitor: "HomeTownTicketing", size: 4200 },
  { name: "St. Anne's Academy", state: "GA", dept: "Athletics", competitor: "Eventbrite", size: 720 },
  { name: "Riverside Unified", state: "CA", dept: "Athletics", competitor: "GoFan", size: 3100 },
  { name: "Lincoln Charter", state: "NC", dept: "Athletics", competitor: "None", size: 980 },
];

// ============================================================
// HOMETOWN WORDMARK (small SVG approximation of the logo for
// the top bar — using a stylized "H" mark in Hometown Blue)
// ============================================================
function HometownMark({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Hometown">
      <rect width="32" height="32" rx="6" fill="#0372ff" />
      <path d="M9 8.5V23.5M23 8.5V23.5M9 16H23" stroke="#faf7f0" strokeWidth="2.6" strokeLinecap="square" />
    </svg>
  );
}

// ============================================================
// APP
// ============================================================
export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [view, setView] = useState("login");
  const [activeTaskId, setActiveTaskId] = useState(null);
  const [sessionLog, setSessionLog] = useState([]);
  const [logOpen, setLogOpen] = useState(false);

  const log = (entry) => {
    setSessionLog((prev) => [
      ...prev,
      { ...entry, t: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }) },
    ]);
  };

  const handleSignIn = (mockUser) => {
    setUser(mockUser);
    log({ kind: "auth", msg: `SSO sign-in: ${mockUser.email}` });
    setView(profile ? "catalog" : "profile");
  };

  const handleSignOut = () => {
    setUser(null);
    setProfile(null);
    setSessionLog([]);
    setView("login");
  };

  const handleProfileSave = (p) => {
    setProfile(p);
    log({ kind: "profile", msg: `Profile saved for ${p.name} — ${p.team} / ${p.role}` });
    setView("catalog");
  };

  const openTask = (id) => {
    if (!profile || !profile.name || !profile.tone) {
      alert("Complete your profile to run tasks.");
      setView("profile");
      return;
    }
    setActiveTaskId(id);
    setView("task");
    log({ kind: "task", msg: `Opened task: ${TASK_CATALOG.find((t) => t.id === id).name}` });
  };

  return (
    <div className="min-h-screen w-full" style={{ background: "var(--bg)", color: "var(--ink)" }}>
      <style>{`
        :root {
          /* Hometown brand — primary */
          --bg: #faf7f0;            /* Hometown Sandstone */
          --paper: #ffffff;
          --ink: #171c22;           /* Hometown Midnight */
          --ink-soft: #3a4250;
          --ink-faint: #6b7383;
          --rule: #e2dfd5;
          --rule-soft: #efece2;
          --deep-ocean: #182542;
          --blue: #0372ff;          /* Hometown Blue — hero */
          --blue-soft: #d6e6ff;
          --azure: #97c1dd;
          --azure-soft: #d6e7f3;
          /* Hometown product accents */
          --sky: #00cdbe;
          --sky-deep: #008b80;
          --sky-soft: #b8f5ef;
          --yellow: #fcb22b;
          --yellow-deep: #b87a00;
          --yellow-soft: #fee8bf;
          --lilac: #c8beff;
          --lilac-deep: #6e5fdb;
          --lilac-soft: #e7e4ff;
          /* status */
          --green: #00a896;
          --red: #c84545;
        }
        body { background: var(--bg); }
        .font-display {
          font-family: 'Fraunces', 'Georgia', serif;
          font-feature-settings: "ss01";
          font-variation-settings: "opsz" 144, "SOFT" 0, "WONK" 0;
          letter-spacing: -0.022em;
        }
        .font-sans { font-family: 'Geist', -apple-system, system-ui, 'Helvetica Neue', sans-serif; letter-spacing: -0.005em; }
        .font-mono { font-family: 'Geist Mono', ui-monospace, 'SF Mono', monospace; }
        .grain::before {
          content: ""; position: absolute; inset: 0; pointer-events: none; opacity: 0.035;
          background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence baseFrequency='0.9'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>");
          mix-blend-mode: multiply;
        }
        .chip {
          font-family: 'Geist Mono', ui-monospace, monospace;
          font-size: 10.5px;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          padding: 3px 8px;
          border-radius: 3px;
          display: inline-block;
        }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        .fade-up { animation: fadeUp 0.5s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
        .stagger > * { animation: fadeUp 0.5s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
        .stagger > *:nth-child(1) { animation-delay: 0.04s; }
        .stagger > *:nth-child(2) { animation-delay: 0.10s; }
        .stagger > *:nth-child(3) { animation-delay: 0.16s; }
        .stagger > *:nth-child(4) { animation-delay: 0.22s; }
        @keyframes pulse-ring { 0% { box-shadow: 0 0 0 0 rgba(3,114,255,0.35); } 70% { box-shadow: 0 0 0 8px rgba(3,114,255,0); } 100% { box-shadow: 0 0 0 0 rgba(3,114,255,0); } }
        .pulse { animation: pulse-ring 1.6s infinite; }
        .checkbox-c {
          appearance: none; width: 16px; height: 16px;
          border: 1.5px solid var(--ink-soft); border-radius: 3px;
          background: var(--paper); cursor: pointer;
          display: inline-flex; align-items: center; justify-content: center;
        }
        .checkbox-c:checked { background: var(--blue); border-color: var(--blue); }
        .checkbox-c:checked::after { content: "✓"; color: white; font-size: 11px; font-weight: 700; line-height: 1; }
        /* Subtle blue focus ring everywhere — brand-true */
        input:focus, textarea:focus, select:focus {
          outline: none;
          border-color: var(--blue) !important;
          box-shadow: 0 0 0 3px rgba(3,114,255,0.15);
        }
        .btn-primary {
          background: var(--ink);
          color: var(--bg);
          transition: all 0.15s ease;
        }
        .btn-primary:hover:not(:disabled) {
          background: var(--blue);
        }
        .btn-blue {
          background: var(--blue);
          color: white;
          transition: all 0.15s ease;
        }
        .btn-blue:hover:not(:disabled) {
          background: var(--deep-ocean);
        }
      `}</style>

      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500&display=swap" />

      {view !== "login" && (
        <TopBar
          user={user}
          profile={profile}
          onProfile={() => setView("profile")}
          onCatalog={() => setView("catalog")}
          onSignOut={handleSignOut}
        />
      )}

      <main className="font-sans">
        {view === "login" && <LoginView onSignIn={handleSignIn} />}
        {view === "profile" && (
          <ProfileView
            user={user}
            profile={profile}
            onSave={handleProfileSave}
            onCancel={() => setView(profile ? "catalog" : "login")}
          />
        )}
        {view === "catalog" && <CatalogView profile={profile} onOpen={openTask} />}
        {view === "task" && (
          <TaskView
            taskId={activeTaskId}
            profile={profile}
            onBack={() => setView("catalog")}
            log={log}
          />
        )}
      </main>

      {view !== "login" && (
        <SessionLog entries={sessionLog} open={logOpen} setOpen={setLogOpen} />
      )}
    </div>
  );
}

// ============================================================
// TOP BAR
// ============================================================
function TopBar({ user, profile, onProfile, onCatalog, onSignOut }) {
  return (
    <header
      className="px-8 py-4 flex items-center justify-between border-b"
      style={{ borderColor: "var(--rule)", background: "var(--paper)" }}
    >
      <button onClick={onCatalog} className="flex items-center gap-3 group">
        <HometownMark size={24} />
        <div className="flex items-baseline gap-2.5">
          <span className="font-display text-[22px] font-medium tracking-tight" style={{ color: "var(--ink)" }}>
            Sales Workbench
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.15em]" style={{ color: "var(--ink-faint)" }}>
            / hometown
          </span>
        </div>
      </button>
      <div className="flex items-center gap-5">
        {profile && (
          <span className="font-mono text-xs" style={{ color: "var(--ink-soft)" }}>
            {profile.team?.toUpperCase()} · {profile.role}
          </span>
        )}
        <button
          onClick={onProfile}
          className="flex items-center gap-2 text-sm hover:opacity-70"
          style={{ color: "var(--ink)" }}
        >
          <User size={14} />
          <span>{profile?.name || user?.name || "Profile"}</span>
        </button>
        <button
          type="button"
          className="text-xs font-mono uppercase tracking-[0.12em] px-3 py-2 border transition-colors hover:bg-[color:var(--ink)] hover:text-[color:var(--bg)]"
          style={{ borderColor: "var(--ink)", color: "var(--ink)", background: "transparent" }}
        >
          Request a Solution
        </button>
        <button
          onClick={onSignOut}
          className="flex items-center gap-1.5 text-xs"
          style={{ color: "var(--ink-faint)" }}
          title="Sign out"
        >
          <LogOut size={12} />
        </button>
      </div>
    </header>
  );
}

// ============================================================
// LOGIN — uses the brand line "We saved you a spot."
// ============================================================
function LoginView({ onSignIn }) {
  const mockUsers = [
    { name: "Jordan Cole", email: "jordan.cole@hometown.tickets", suggestedTeam: "Ticketing", suggestedRole: "Account Executive", suggestedTerritory: "TX-Central, OK" },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center px-8 relative grain" style={{ background: "var(--bg)" }}>
      <div className="absolute top-8 left-8 flex items-center gap-2.5">
        <HometownMark size={20} />
        <span className="font-mono text-[10px] uppercase tracking-[0.2em]" style={{ color: "var(--ink-faint)" }}>
          Internal · v0.1 · Prototype
        </span>
      </div>
      <div className="absolute bottom-8 left-8 font-mono text-[10px] uppercase tracking-[0.2em]" style={{ color: "var(--ink-faint)" }}>
        Hometown GTM
      </div>

      {/* Decorative azure shape — brand-true accent */}
      <div
        className="absolute top-1/4 right-12 w-64 h-64 rounded-full blur-3xl opacity-40 pointer-events-none"
        style={{ background: "var(--azure)" }}
      />
      <div
        className="absolute bottom-1/4 right-1/3 w-48 h-48 rounded-full blur-3xl opacity-30 pointer-events-none"
        style={{ background: "var(--sky)" }}
      />

      <div className="max-w-2xl w-full fade-up relative z-10">
        <div className="font-mono text-[11px] uppercase tracking-[0.2em] mb-6 flex items-center gap-2" style={{ color: "var(--blue)" }}>
          <span style={{ width: 18, height: 1, background: "var(--blue)", display: "inline-block" }} />
          Sales Workbench
        </div>
        <h1 className="font-display text-7xl md:text-[88px] font-medium leading-[0.95] tracking-tight mb-4" style={{ color: "var(--ink)" }}>
          We saved you<br />
          <span style={{ color: "var(--blue)" }}>a spot.</span>
        </h1>
        <p className="text-lg max-w-lg leading-relaxed mb-12" style={{ color: "var(--ink-soft)" }}>
          Pick a task. Answer a few prompts. Claude pulls the list, drafts the
          outreach, and stages it — in your voice, with your rules. No more
          waiting on RevOps.
        </p>

        <div className="border-t pt-8" style={{ borderColor: "var(--rule)" }}>
          <div className="font-mono text-[10px] uppercase tracking-[0.2em] mb-4" style={{ color: "var(--ink-faint)" }}>
            Sign in with Google · select a demo identity
          </div>
          <div className="grid gap-2">
            {mockUsers.map((u) => (
              <button
                key={u.email}
                onClick={() => onSignIn(u)}
                className="text-left p-4 border flex items-center justify-between group transition-all hover:border-[color:var(--blue)] hover:bg-white"
                style={{ borderColor: "var(--rule)", background: "var(--paper)" }}
              >
                <div>
                  <div className="font-medium" style={{ color: "var(--ink)" }}>
                    {u.name}
                  </div>
                  <div className="font-mono text-xs" style={{ color: "var(--ink-faint)" }}>
                    {u.email} · {u.suggestedTeam} / {u.suggestedRole}
                  </div>
                </div>
                <ArrowRight size={16} className="opacity-30 group-hover:opacity-100 group-hover:translate-x-1 transition-all" style={{ color: "var(--blue)" }} />
              </button>
            ))}
          </div>
          <p className="font-mono text-[10px] mt-4" style={{ color: "var(--ink-faint)" }}>
            Demo only. In production this is a real Google Workspace OAuth flow.
          </p>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// PROFILE
// ============================================================
function ProfileView({ user, profile, onSave, onCancel }) {
  const [form, setForm] = useState(
    profile || {
      name: user?.name || "",
      email: user?.email || "",
      territory: user?.suggestedTerritory || "",
      team: user?.suggestedTeam || "Ticketing",
      role: user?.suggestedRole || "Account Executive",
      tone: "",
      dnc: "",
    }
  );

  const isComplete = form.name && form.team && form.role && form.tone;

  return (
    <div className="max-w-3xl mx-auto px-8 py-12 fade-up">
      <div className="mb-10">
        <div className="font-mono text-[10px] uppercase tracking-[0.2em] mb-3" style={{ color: "var(--ink-faint)" }}>
          {profile ? "Edit profile" : "Step 1 of 1 · Complete your profile"}
        </div>
        <h2 className="font-display text-5xl font-medium leading-tight tracking-tight" style={{ color: "var(--ink)" }}>
          Tell Claude how you sell.
        </h2>
        <p className="mt-3 max-w-xl" style={{ color: "var(--ink-soft)" }}>
          This profile shapes every list, every email, every sequence. Edit it any time from the top nav.
        </p>
      </div>

      <div className="space-y-7">
        <Field label="Name" hint="Pre-filled from Google SSO">
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full px-3 py-2 border bg-white text-[15px]"
            style={{ borderColor: "var(--rule)" }}
          />
        </Field>

        <Field label="Territory" hint="Pre-filled from Salesforce User record · editable">
          <input
            value={form.territory}
            onChange={(e) => setForm({ ...form, territory: e.target.value })}
            placeholder="e.g. TX-Central, OK"
            className="w-full px-3 py-2 border bg-white text-[15px]"
            style={{ borderColor: "var(--rule)" }}
          />
        </Field>

        <div className="grid grid-cols-2 gap-6">
          <Field label="Team" hint="Drives which tasks appear">
            <Segmented
              value={form.team}
              onChange={(v) => setForm({ ...form, team: v })}
              options={["Ticketing", "Fundraising"]}
            />
          </Field>
          <Field label="Role">
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="w-full px-3 py-2 border bg-white text-[15px]"
              style={{ borderColor: "var(--rule)" }}
            >
              <option>Account Executive</option>
              <option>Coach</option>
              <option>Manager</option>
              <option>Leadership</option>
            </select>
          </Field>
        </div>

        <Field
          label="Tone sample"
          hint="Paste 2–3 of your best outbound emails. Claude grounds all generated copy in this voice."
          required
        >
          <textarea
            value={form.tone}
            onChange={(e) => setForm({ ...form, tone: e.target.value })}
            rows={8}
            placeholder={`Hey Diane — saw the spring schedule went up. Wanted to flag a few things we're seeing across other 4A programs heading into renewal...`}
            className="w-full px-3 py-2 border bg-white text-[14px] font-mono leading-relaxed"
            style={{ borderColor: "var(--rule)" }}
          />
        </Field>

        <Field
          label="Do-not-contact rules"
          hint="Free-text rules: domains/accounts to exclude, things to avoid, etc."
        >
          <textarea
            value={form.dnc}
            onChange={(e) => setForm({ ...form, dnc: e.target.value })}
            rows={4}
            placeholder="Skip any account where the AD changed in the last 30 days. Never email Maple Grove ISD without looping in Sam."
            className="w-full px-3 py-2 border bg-white text-[14px] font-mono leading-relaxed"
            style={{ borderColor: "var(--rule)" }}
          />
        </Field>
      </div>

      <div className="mt-10 pt-6 border-t flex items-center justify-between" style={{ borderColor: "var(--rule)" }}>
        <button
          onClick={onCancel}
          className="text-sm hover:opacity-70"
          style={{ color: "var(--ink-faint)" }}
        >
          Cancel
        </button>
        <button
          disabled={!isComplete}
          onClick={() => onSave(form)}
          className="btn-primary px-5 py-2.5 text-sm font-medium flex items-center gap-2 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          Save profile
          <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}

function Field({ label, hint, required, children }) {
  return (
    <div>
      <label className="block">
        <div className="flex items-baseline justify-between mb-1.5">
          <span className="font-mono text-[10.5px] uppercase tracking-[0.15em] font-medium" style={{ color: "var(--ink)" }}>
            {label}
            {required && <span style={{ color: "var(--blue)" }}> ●</span>}
          </span>
          {hint && (
            <span className="text-[11px]" style={{ color: "var(--ink-faint)" }}>
              {hint}
            </span>
          )}
        </div>
        {children}
      </label>
    </div>
  );
}

function Segmented({ value, onChange, options }) {
  return (
    <div className="flex border" style={{ borderColor: "var(--rule)" }}>
      {options.map((o) => (
        <button
          key={o}
          onClick={() => onChange(o)}
          className="flex-1 px-3 py-2 text-sm font-medium transition-colors"
          style={{
            background: value === o ? "var(--ink)" : "white",
            color: value === o ? "var(--bg)" : "var(--ink)",
          }}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

// ============================================================
// CATALOG
// ============================================================
function CatalogView({ profile, onOpen }) {
  const [viewAs, setViewAs] = useState(profile?.team || "Ticketing");
  const isManager = profile?.role === "Manager" || profile?.role === "Leadership";

  const tasks = useMemo(
    () => TASK_CATALOG.filter((t) => t.teams.includes(viewAs)),
    [viewAs]
  );

  return (
    <div className="max-w-6xl mx-auto px-8 py-12 fade-up">
      <div className="flex items-end justify-between mb-10">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.2em] mb-3" style={{ color: "var(--ink-faint)" }}>
            Welcome back, {profile?.name?.split(" ")[0]}
          </div>
          <h2 className="font-display text-5xl font-medium leading-tight tracking-tight" style={{ color: "var(--ink)" }}>
            What needs doing?
          </h2>
        </div>
        {isManager && (
          <div className="flex items-center gap-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.15em]" style={{ color: "var(--ink-faint)" }}>
              View as
            </span>
            <Segmented value={viewAs} onChange={setViewAs} options={["Ticketing", "Fundraising"]} />
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 stagger">
        {tasks.map((t) => (
          <TaskTile key={t.id} task={t} onOpen={() => onOpen(t.id)} />
        ))}
      </div>

      <div className="mt-16 pt-8 border-t" style={{ borderColor: "var(--rule)" }}>
        <div className="font-mono text-[10px] uppercase tracking-[0.2em] mb-3" style={{ color: "var(--blue)" }}>
          Adding a task
        </div>
        <p className="text-sm max-w-2xl" style={{ color: "var(--ink-soft)" }}>
          New tasks are added by RevOps editing the catalog config. Each task is a data record — name, team scope, prompt schema, output type, Claude task spec — not a new screen to build.
        </p>
      </div>
    </div>
  );
}

function TaskTile({ task, onOpen }) {
  const Icon = task.icon;
  const accentColor = `var(--${task.accent})`;
  const accentSoft = `var(--${task.accent}-soft)`;

  return (
    <button
      onClick={onOpen}
      className="text-left border p-6 group relative overflow-hidden transition-all hover:translate-y-[-2px]"
      style={{
        borderColor: "var(--rule)",
        background: "var(--paper)",
        boxShadow: "0 1px 0 rgba(23,28,34,0.04)",
      }}
    >
      <div
        className="absolute top-0 left-0 right-0 h-1"
        style={{ background: accentColor }}
      />
      <div className="flex items-start justify-between mb-5">
        <div
          className="w-10 h-10 flex items-center justify-center"
          style={{ background: accentSoft, color: task.accent === "yellow" ? "var(--yellow-deep)" : task.accent === "lilac" ? "var(--lilac-deep)" : "var(--sky-deep)", borderRadius: 4 }}
        >
          <Icon size={18} strokeWidth={1.75} />
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <span className="chip" style={{ background: accentSoft, color: task.accent === "yellow" ? "var(--yellow-deep)" : task.accent === "lilac" ? "var(--lilac-deep)" : "var(--sky-deep)" }}>
            {task.family}
          </span>
          {task.depth === "stub" && (
            <span className="chip" style={{ background: "var(--rule-soft)", color: "var(--ink-faint)" }}>
              Stub
            </span>
          )}
        </div>
      </div>
      <h3 className="font-display text-[26px] font-medium leading-tight mb-2 tracking-tight" style={{ color: "var(--ink)" }}>
        {task.name}
      </h3>
      <p className="text-sm leading-relaxed mb-5" style={{ color: "var(--ink-soft)" }}>
        {task.description}
      </p>
      <div className="flex items-center justify-between pt-4 border-t" style={{ borderColor: "var(--rule-soft)" }}>
        <div className="font-mono text-[10px] uppercase tracking-wider" style={{ color: "var(--ink-faint)" }}>
          → {task.output}
        </div>
        <div className="font-mono text-[10px]" style={{ color: "var(--ink-faint)" }}>
          {task.eta}
        </div>
      </div>
    </button>
  );
}

// ============================================================
// TASK ROUTER
// ============================================================
function TaskView({ taskId, profile, onBack, log }) {
  const task = TASK_CATALOG.find((t) => t.id === taskId);
  if (!task) return null;

  const accentDeep = task.accent === "yellow" ? "var(--yellow-deep)" : task.accent === "lilac" ? "var(--lilac-deep)" : "var(--sky-deep)";

  return (
    <div className="max-w-5xl mx-auto px-8 py-10 fade-up">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-sm mb-8 hover:opacity-70"
        style={{ color: "var(--ink-soft)" }}
      >
        <ArrowLeft size={14} /> All tasks
      </button>

      <div className="flex items-center gap-2 mb-2">
        <span className="chip" style={{ background: `var(--${task.accent}-soft)`, color: accentDeep }}>
          {task.family}
        </span>
        <span className="font-mono text-[10px] uppercase tracking-[0.2em]" style={{ color: "var(--ink-faint)" }}>
          {task.teams.join(" · ")}
        </span>
      </div>
      <h2 className="font-display text-5xl font-medium leading-tight tracking-tight mb-3" style={{ color: "var(--ink)" }}>
        {task.name}
      </h2>
      <p className="text-base max-w-2xl mb-10" style={{ color: "var(--ink-soft)" }}>
        {task.description}
      </p>

      {task.id === "renewal" && <RenewalFlow profile={profile} log={log} task={task} />}
      {task.id === "prospect" && <ProspectFlow profile={profile} log={log} task={task} />}
      {task.id === "usecase" && <UseCaseFlow profile={profile} log={log} task={task} />}
    </div>
  );
}

// ============================================================
// JOB 2 — RENEWAL FLOW (full spec, human-in-the-loop)
// ============================================================
function RenewalFlow({ profile, log, task }) {
  const [step, setStep] = useState(1);
  const [inputs, setInputs] = useState({
    territory: profile?.territory || "All",
    sport: "Football",
    windowStart: "2026-04-30",
    windowEnd: "2026-06-29",
    note: "",
  });
  const [candidates, setCandidates] = useState([]);
  const [selected, setSelected] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [sequence, setSequence] = useState(null);
  const [stagedSummary, setStagedSummary] = useState(null);

  const submitInputs = () => {
    setIsLoading(true);
    log({ kind: "snowflake", msg: `Mock query: SELECT * FROM CLAUDE.BI.RENEWAL_PIPELINE WHERE owner='${profile?.name}' AND territory IN ('${inputs.territory}') AND sport='${inputs.sport}' AND renewal_date BETWEEN '${inputs.windowStart}' AND '${inputs.windowEnd}'` });
    log({ kind: "rules", msg: `Applying do-not-contact rules from profile (${profile?.dnc ? "user rules present" : "none defined"})` });
    setTimeout(() => {
      const filtered = MOCK_RENEWAL_CANDIDATES.filter(
        (c) => inputs.sport === "All sports" || c.sport === inputs.sport || c.sport === "Multi-sport"
      );
      setCandidates(filtered);
      const initSel = {};
      filtered.forEach((c) => (initSel[c.id] = true));
      setSelected(initSel);
      log({ kind: "snowflake", msg: `Returned ${filtered.length} renewal candidates` });
      setIsLoading(false);
      setStep(2);
    }, 900);
  };

  const generateSequence = () => {
    setIsLoading(true);
    const selectedList = candidates.filter((c) => selected[c.id]);
    log({ kind: "claude", msg: `Generating 4-step renewal sequence for ${selectedList.length} contacts, grounded in tone sample (${profile?.tone?.length || 0} chars)` });
    setTimeout(() => {
      setSequence(buildMockSequence(profile, inputs));
      setIsLoading(false);
      setStep(3);
    }, 1100);
  };

  const stageInSender = () => {
    const selectedCount = Object.values(selected).filter(Boolean).length;
    log({ kind: "salesforce", msg: `[MOCK] Would create ${selectedCount} Tasks on Contacts; would update Opp stage where applicable` });
    log({ kind: "sender", msg: `[MOCK] Would load ${selectedCount} contacts into 4-step sequence in Gong` });
    setStagedSummary({ count: selectedCount, sender: "Gong", sfTasks: selectedCount });
    setStep(4);
  };

  return (
    <>
      <Stepper current={step} steps={["Filter", "Review list", "Review sequence", "Stage"]} />

      {step === 1 && (
        <div className="grid gap-6 fade-up">
          <div className="grid grid-cols-2 gap-5">
            <Field label="Territory">
              <input
                value={inputs.territory}
                onChange={(e) => setInputs({ ...inputs, territory: e.target.value })}
                className="w-full px-3 py-2 border bg-white text-[15px]"
                style={{ borderColor: "var(--rule)" }}
              />
            </Field>
            <Field label="Sport / activity">
              <select
                value={inputs.sport}
                onChange={(e) => setInputs({ ...inputs, sport: e.target.value })}
                className="w-full px-3 py-2 border bg-white text-[15px]"
                style={{ borderColor: "var(--rule)" }}
              >
                <option>Football</option>
                <option>Basketball</option>
                <option>Soccer</option>
                <option>Multi-sport</option>
                <option>All sports</option>
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-5">
            <Field label="Renewal window — from">
              <input
                type="date"
                value={inputs.windowStart}
                onChange={(e) => setInputs({ ...inputs, windowStart: e.target.value })}
                className="w-full px-3 py-2 border bg-white text-[15px] font-mono"
                style={{ borderColor: "var(--rule)" }}
              />
            </Field>
            <Field label="Renewal window — to">
              <input
                type="date"
                value={inputs.windowEnd}
                onChange={(e) => setInputs({ ...inputs, windowEnd: e.target.value })}
                className="w-full px-3 py-2 border bg-white text-[15px] font-mono"
                style={{ borderColor: "var(--rule)" }}
              />
            </Field>
          </div>
          <Field label="Optional context note" hint="Anything Claude should weave into the outreach">
            <textarea
              value={inputs.note}
              onChange={(e) => setInputs({ ...inputs, note: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border bg-white text-[14px]"
              style={{ borderColor: "var(--rule)" }}
              placeholder="Heading into spring schedules — most ADs are budgeting now. Several have asked about the new concession integration."
            />
          </Field>

          <div className="pt-4 border-t flex justify-end" style={{ borderColor: "var(--rule)" }}>
            <button
              onClick={submitInputs}
              disabled={isLoading}
              className="btn-primary px-5 py-2.5 text-sm font-medium flex items-center gap-2 disabled:opacity-50"
            >
              {isLoading ? "Querying Snowflake…" : "Pull renewal candidates"}
              {!isLoading && <ArrowRight size={14} />}
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <CandidateTable
          candidates={candidates}
          selected={selected}
          setSelected={setSelected}
          onBack={() => setStep(1)}
          onNext={generateSequence}
          isLoading={isLoading}
        />
      )}

      {step === 3 && sequence && (
        <SequenceReview
          sequence={sequence}
          setSequence={setSequence}
          selectedCount={Object.values(selected).filter(Boolean).length}
          onBack={() => setStep(2)}
          onStage={stageInSender}
          profile={profile}
        />
      )}

      {step === 4 && stagedSummary && (
        <StagedConfirmation summary={stagedSummary} taskName={task.name} />
      )}
    </>
  );
}

function Stepper({ current, steps }) {
  return (
    <div className="flex items-center gap-2 mb-10 pb-6 border-b" style={{ borderColor: "var(--rule)" }}>
      {steps.map((s, i) => {
        const idx = i + 1;
        const active = idx === current;
        const done = idx < current;
        return (
          <React.Fragment key={s}>
            <div className="flex items-center gap-2.5">
              <div
                className={`w-6 h-6 flex items-center justify-center font-mono text-[10px] font-semibold ${active ? "pulse" : ""}`}
                style={{
                  background: active ? "var(--blue)" : done ? "var(--ink)" : "white",
                  color: done || active ? "white" : "var(--ink-faint)",
                  border: `1px solid ${done ? "var(--ink)" : active ? "var(--blue)" : "var(--rule)"}`,
                  borderRadius: "50%",
                }}
              >
                {done ? <Check size={11} /> : idx}
              </div>
              <span
                className="font-mono text-[11px] uppercase tracking-[0.1em]"
                style={{ color: active ? "var(--blue)" : done ? "var(--ink)" : "var(--ink-faint)", fontWeight: active ? 600 : 400 }}
              >
                {s}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className="flex-1 h-px mx-2" style={{ background: "var(--rule)" }} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

function CandidateTable({ candidates, selected, setSelected, onBack, onNext, isLoading }) {
  const total = candidates.length;
  const sel = Object.values(selected).filter(Boolean).length;
  const allSelected = sel === total && total > 0;

  const toggleAll = () => {
    const next = {};
    candidates.forEach((c) => (next[c.id] = !allSelected));
    setSelected(next);
  };

  if (total === 0) {
    return (
      <EmptyState
        title="No renewals match those filters"
        body="Try widening the renewal window or selecting a different sport."
        ctaLabel="Tweak filters"
        onCta={onBack}
      />
    );
  }

  return (
    <div className="fade-up">
      <div
        className="flex items-center justify-between p-4 border-b sticky top-0"
        style={{ borderColor: "var(--rule)", background: "var(--paper)" }}
      >
        <div className="flex items-center gap-4">
          <span className="font-display text-[28px] font-medium" style={{ color: "var(--ink)" }}>
            <span style={{ color: "var(--blue)" }}>{sel}</span>
            <span style={{ color: "var(--ink-faint)" }}> of {total}</span>
          </span>
          <span className="text-sm" style={{ color: "var(--ink-soft)" }}>
            selected for renewal sequence
          </span>
        </div>
        <button
          onClick={toggleAll}
          className="font-mono text-[11px] uppercase tracking-wider hover:opacity-60"
          style={{ color: "var(--ink-soft)" }}
        >
          {allSelected ? "Deselect all" : "Select all"}
        </button>
      </div>

      <div className="border-x border-b overflow-hidden" style={{ borderColor: "var(--rule)" }}>
        <table className="w-full text-sm">
          <thead>
            <tr className="font-mono text-[10px] uppercase tracking-[0.1em]" style={{ background: "var(--rule-soft)", color: "var(--ink-faint)" }}>
              <th className="text-left p-3 w-8"></th>
              <th className="text-left p-3">Account / Contact</th>
              <th className="text-left p-3">Renewal</th>
              <th className="text-left p-3">Last touch</th>
              <th className="text-right p-3">Last value</th>
              <th className="text-left p-3">Products</th>
            </tr>
          </thead>
          <tbody>
            {candidates.map((c) => (
              <tr
                key={c.id}
                className="border-t transition-colors"
                style={{ borderColor: "var(--rule-soft)" }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg)")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
              >
                <td className="p-3">
                  <input
                    type="checkbox"
                    className="checkbox-c"
                    checked={!!selected[c.id]}
                    onChange={(e) => setSelected({ ...selected, [c.id]: e.target.checked })}
                  />
                </td>
                <td className="p-3">
                  <div style={{ color: "var(--ink)", fontWeight: 500 }}>{c.account}</div>
                  <div className="text-xs" style={{ color: "var(--ink-faint)" }}>
                    {c.contact} · {c.role}
                  </div>
                </td>
                <td className="p-3 font-mono text-xs" style={{ color: "var(--ink)" }}>
                  {c.renewalDate}
                </td>
                <td className="p-3 text-xs" style={{ color: "var(--ink-soft)" }}>
                  {c.lastTouch}
                </td>
                <td className="p-3 font-mono text-right" style={{ color: "var(--ink)" }}>
                  {c.lastValue}
                </td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-1">
                    {c.products.map((p) => {
                      // Hometown brand: chip color matches product family
                      const fam = p === "Engage" ? "sky" : p === "Schoolfundr" ? "lilac" : "yellow";
                      const deep = fam === "yellow" ? "var(--yellow-deep)" : fam === "lilac" ? "var(--lilac-deep)" : "var(--sky-deep)";
                      return (
                        <span key={p} className="chip" style={{ background: `var(--${fam}-soft)`, color: deep }}>
                          {p}
                        </span>
                      );
                    })}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 flex items-center justify-between">
        <button onClick={onBack} className="text-sm hover:opacity-70 flex items-center gap-2" style={{ color: "var(--ink-soft)" }}>
          <ArrowLeft size={14} /> Edit filters
        </button>
        <button
          onClick={onNext}
          disabled={sel === 0 || isLoading}
          className="btn-blue px-5 py-2.5 text-sm font-medium flex items-center gap-2 disabled:opacity-30"
        >
          <Sparkles size={14} />
          {isLoading ? "Drafting in your voice…" : "Generate renewal sequence"}
        </button>
      </div>
    </div>
  );
}

function buildMockSequence(profile, inputs) {
  const repFirst = profile?.name?.split(" ")[0] || "—";
  const ctxNote = inputs.note ? `\n\n(Context note woven in: "${inputs.note.slice(0, 60)}…")` : "";
  return [
    {
      day: "Day 1",
      subject: `Quick {{sport}} renewal note, {{first_name}}`,
      body: `Hey {{first_name}} — saw {{account}}'s {{sport}} schedule went up. Wanted to flag that your renewal hits {{renewal_date}} and most of the 4A programs we work with are budgeting right about now.

Two things worth a 15-minute call:
1. Last year you ran {{products}} — pulling that data into one consolidated view this season
2. The new Box Office concession integration that came out in Q1 — early adopters are seeing 12-18% bump in per-game gross${ctxNote}

Want me to send some times next week?

— ${repFirst}`,
    },
    {
      day: "Day 5",
      subject: "Following up — {{account}}",
      body: `{{first_name}}, bumping this in case my note got buried.

If timing's the thing, totally get it — happy to push to after spring sports. Just want to make sure we're not letting renewal sneak up on you.

— ${repFirst}`,
    },
    {
      day: "Day 11",
      subject: "Worth 10 minutes?",
      body: `{{first_name}} — last try from me on this. We have a few open slots next week if a quick renewal walkthrough makes sense. Otherwise I'll back off and let your spring schedule breathe.

— ${repFirst}`,
    },
    {
      day: "Day 18",
      subject: "Closing the loop",
      body: `{{first_name}} — going to close my file on this for now and check back closer to your renewal date in {{renewal_date_short}}. If anything changes on your end, you have my number.

— ${repFirst}`,
    },
  ];
}

function SequenceReview({ sequence, setSequence, selectedCount, onBack, onStage, profile }) {
  const [editing, setEditing] = useState(null);

  const updateStep = (idx, key, val) => {
    const next = [...sequence];
    next[idx] = { ...next[idx], [key]: val };
    setSequence(next);
  };

  return (
    <div className="fade-up">
      <div className="mb-6 p-4 border" style={{ borderColor: "var(--blue)", background: "var(--blue-soft)" }}>
        <div className="flex items-start gap-3">
          <Sparkles size={16} style={{ color: "var(--blue)", marginTop: 2 }} />
          <div className="text-sm" style={{ color: "var(--ink)" }}>
            <strong>Drafted in your voice.</strong>{" "}
            <span style={{ color: "var(--ink-soft)" }}>
              Grounded in your tone sample ({profile?.tone?.length || 0} chars), the optional context note,
              and per-account data (last value, products, renewal date). Edit any step in place — changes persist.
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {sequence.map((s, i) => (
          <div
            key={i}
            className="border bg-white"
            style={{ borderColor: "var(--rule)" }}
          >
            <div className="px-4 py-3 flex items-center justify-between border-b" style={{ borderColor: "var(--rule-soft)", background: "var(--bg)" }}>
              <div className="flex items-center gap-4">
                <span className="font-mono text-[10px] uppercase tracking-wider px-2 py-1" style={{ background: "var(--ink)", color: "var(--bg)" }}>
                  {s.day}
                </span>
                {editing === i ? (
                  <input
                    value={s.subject}
                    onChange={(e) => updateStep(i, "subject", e.target.value)}
                    className="text-sm font-medium bg-transparent border-b focus:outline-none"
                    style={{ borderColor: "var(--rule)", color: "var(--ink)", width: 400 }}
                  />
                ) : (
                  <span className="text-sm font-medium" style={{ color: "var(--ink)" }}>
                    {s.subject}
                  </span>
                )}
              </div>
              <button
                onClick={() => setEditing(editing === i ? null : i)}
                className="font-mono text-[10px] uppercase tracking-wider flex items-center gap-1"
                style={{ color: editing === i ? "var(--blue)" : "var(--ink-faint)" }}
              >
                {editing === i ? <><Check size={11}/> Done</> : <><Edit3 size={11} /> Edit</>}
              </button>
            </div>
            <div className="p-4">
              {editing === i ? (
                <textarea
                  value={s.body}
                  onChange={(e) => updateStep(i, "body", e.target.value)}
                  rows={s.body.split("\n").length + 1}
                  className="w-full text-sm font-mono leading-relaxed bg-transparent focus:outline-none resize-none"
                  style={{ color: "var(--ink)" }}
                />
              ) : (
                <pre className="text-sm font-mono leading-relaxed whitespace-pre-wrap" style={{ color: "var(--ink-soft)" }}>
                  {s.body}
                </pre>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 flex items-center justify-between">
        <button onClick={onBack} className="text-sm flex items-center gap-2 hover:opacity-70" style={{ color: "var(--ink-soft)" }}>
          <ArrowLeft size={14} /> Back to list
        </button>
        <button
          onClick={onStage}
          className="btn-blue px-5 py-2.5 text-sm font-medium flex items-center gap-2"
        >
          Stage in Gong → {selectedCount} contacts
          <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}

function StagedConfirmation({ summary }) {
  return (
    <div className="fade-up">
      <div className="border p-8 relative" style={{ borderColor: "var(--rule)", background: "var(--paper)" }}>
        <div className="absolute top-4 right-4 chip" style={{ background: "var(--red)", color: "white" }}>
          Mock
        </div>
        <div className="flex items-center gap-3 mb-6">
          <div
            className="w-12 h-12 flex items-center justify-center"
            style={{ background: "var(--blue)", color: "white", borderRadius: "50%" }}
          >
            <Check size={20} strokeWidth={2.5} />
          </div>
          <div>
            <div className="font-display text-[34px] font-medium leading-tight" style={{ color: "var(--ink)" }}>
              Sequence staged.
            </div>
            <div className="text-sm" style={{ color: "var(--ink-faint)" }}>
              In production this would write to Salesforce and load into {summary.sender}.
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-0 border" style={{ borderColor: "var(--rule)" }}>
          <Stat label="Contacts queued" value={summary.count} unit={summary.sender} />
          <Stat label="SF Tasks created" value={summary.sfTasks} unit="Contact" border />
          <Stat label="Opp updates" value={summary.count} unit="stage moved" border />
        </div>

        <div className="mt-6 pt-6 border-t" style={{ borderColor: "var(--rule)" }}>
          <div className="font-mono text-[10px] uppercase tracking-[0.15em] mb-2" style={{ color: "var(--blue)" }}>
            What would happen in production
          </div>
          <ul className="text-sm space-y-1.5" style={{ color: "var(--ink-soft)" }}>
            <li>→ {summary.count} contacts loaded into a 4-step sequence in Gong, kicking off Day 1 tomorrow at 8:00 local</li>
            <li>→ {summary.sfTasks} Tasks created on Contacts, subject "Renewal outreach started"</li>
            <li>→ Opportunity stage advanced to "Renewal Conversation" where applicable</li>
            <li>→ A confirmation email with the live sequence link arrives in your inbox within 60 seconds</li>
          </ul>
        </div>

        <div className="mt-6 flex gap-3">
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 text-sm border hover:bg-white"
            style={{ borderColor: "var(--rule)", color: "var(--ink)" }}
          >
            Run another task
          </button>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, unit, border }) {
  return (
    <div className="p-5" style={{ borderLeft: border ? "1px solid var(--rule)" : "none" }}>
      <div className="font-mono text-[10px] uppercase tracking-[0.15em] mb-1" style={{ color: "var(--ink-faint)" }}>
        {label}
      </div>
      <div className="font-display text-[44px] font-medium leading-none tracking-tight" style={{ color: "var(--blue)" }}>
        {value}
      </div>
      <div className="text-xs mt-1" style={{ color: "var(--ink-soft)" }}>
        in {unit}
      </div>
    </div>
  );
}

// ============================================================
// JOB 3 — STUBS
// ============================================================
function ProspectFlow({ log }) {
  const [step, setStep] = useState(1);
  const [inputs, setInputs] = useState({
    states: "TX, CO, GA",
    dept: "Athletics",
    competitor: "Has GoFan, no Fundraising",
  });
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const submit = () => {
    setLoading(true);
    log({ kind: "snowflake", msg: `Mock query: prospect lookup, states=${inputs.states}, dept=${inputs.dept}, filter=${inputs.competitor}` });
    setTimeout(() => {
      setResults(MOCK_PROSPECTS);
      log({ kind: "salesforce", msg: `[MOCK] Would write ${MOCK_PROSPECTS.length} Leads to Salesforce with campaign tag` });
      setLoading(false);
      setStep(2);
    }, 800);
  };

  const exportCsv = () => {
    const csv = "Name,State,Dept,Competitor,Size\n" + results.map((r) => `${r.name},${r.state},${r.dept},${r.competitor},${r.size}`).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "prospects.csv";
    a.click();
  };

  return (
    <>
      <Stepper current={step} steps={["Filter", "Preview", "Export"]} />

      {step === 1 && (
        <div className="grid gap-5 fade-up">
          <Field label="State(s) or zip(s)">
            <input
              value={inputs.states}
              onChange={(e) => setInputs({ ...inputs, states: e.target.value })}
              className="w-full px-3 py-2 border bg-white text-[15px]"
              style={{ borderColor: "var(--rule)" }}
            />
          </Field>
          <Field label="Department type">
            <select
              value={inputs.dept}
              onChange={(e) => setInputs({ ...inputs, dept: e.target.value })}
              className="w-full px-3 py-2 border bg-white text-[15px]"
              style={{ borderColor: "var(--rule)" }}
            >
              <option>Athletics</option>
              <option>Band</option>
              <option>Theater</option>
              <option>Activities (general)</option>
            </select>
          </Field>
          <Field label="Product cross-over filter" hint="e.g. uses competitor X for ticketing but no fundraising platform">
            <select
              value={inputs.competitor}
              onChange={(e) => setInputs({ ...inputs, competitor: e.target.value })}
              className="w-full px-3 py-2 border bg-white text-[15px]"
              style={{ borderColor: "var(--rule)" }}
            >
              <option>Has GoFan, no Fundraising</option>
              <option>Has any competitor, no Hometown</option>
              <option>Existing Hometown ticketing, no Fundraising</option>
            </select>
          </Field>

          <div className="pt-4 border-t flex justify-end" style={{ borderColor: "var(--rule)" }}>
            <button
              onClick={submit}
              disabled={loading}
              className="btn-primary px-5 py-2.5 text-sm font-medium flex items-center gap-2"
            >
              {loading ? "Querying…" : "Generate prospect list"}
              {!loading && <ArrowRight size={14} />}
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="fade-up">
          <div className="p-4 mb-4 border" style={{ borderColor: "var(--yellow)", background: "var(--yellow-soft)" }}>
            <div className="text-sm" style={{ color: "var(--ink)" }}>
              <strong>{results.length} prospects</strong>{" "}
              <span style={{ color: "var(--ink-soft)" }}>
                · In production these write directly to Salesforce as Leads (no human-in-the-loop). Prototype shows CSV preview only.
              </span>
            </div>
          </div>
          <div className="border" style={{ borderColor: "var(--rule)" }}>
            <table className="w-full text-sm">
              <thead className="font-mono text-[10px] uppercase tracking-[0.1em]" style={{ background: "var(--rule-soft)", color: "var(--ink-faint)" }}>
                <tr>
                  <th className="text-left p-3">School</th>
                  <th className="text-left p-3">State</th>
                  <th className="text-left p-3">Dept</th>
                  <th className="text-left p-3">Competitor</th>
                  <th className="text-right p-3">Enrollment</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r, i) => (
                  <tr key={i} className="border-t" style={{ borderColor: "var(--rule-soft)" }}>
                    <td className="p-3" style={{ color: "var(--ink)", fontWeight: 500 }}>{r.name}</td>
                    <td className="p-3 font-mono text-xs">{r.state}</td>
                    <td className="p-3">{r.dept}</td>
                    <td className="p-3">
                      <span className="chip" style={{ background: "var(--rule-soft)", color: "var(--ink-soft)" }}>{r.competitor}</span>
                    </td>
                    <td className="p-3 text-right font-mono">{r.size.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-6 flex justify-between">
            <button onClick={() => setStep(1)} className="text-sm flex items-center gap-2" style={{ color: "var(--ink-soft)" }}>
              <ArrowLeft size={14} /> Edit filters
            </button>
            <button
              onClick={exportCsv}
              className="px-5 py-2.5 text-sm font-medium flex items-center gap-2"
              style={{ background: "var(--yellow)", color: "var(--ink)" }}
            >
              Download CSV preview
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function UseCaseFlow({ log }) {
  const [step, setStep] = useState(1);
  const [inputs, setInputs] = useState({
    useCase: "Fall Football",
    audience: "Customers — football schools without concessions",
    sendWindow: "Aug 1 – Sep 15",
  });
  const [draft, setDraft] = useState(null);
  const [loading, setLoading] = useState(false);

  const submit = () => {
    setLoading(true);
    log({ kind: "claude", msg: `Drafting ${inputs.useCase} sequence for: ${inputs.audience}` });
    setTimeout(() => {
      setDraft([
        { day: "Day 1 (Aug 1)", subject: "{{account}} — quick fall football note", preview: "Hey {{first_name}} — fall football's a few weeks away and a few of the AD's I work with have been asking..." },
        { day: "Day 7", subject: "Concessions data from last fall", preview: "Pulled the year-over-year for programs your size — happy to send the breakdown..." },
        { day: "Day 14", subject: "Quick recap before the season", preview: "Wrapping up our pre-season outreach. If timing's not right just say the word..." },
      ]);
      setLoading(false);
      setStep(2);
    }, 900);
  };

  return (
    <>
      <Stepper current={step} steps={["Configure", "Review draft"]} />

      {step === 1 && (
        <div className="grid gap-5 fade-up">
          <Field label="Use case / campaign template">
            <select
              value={inputs.useCase}
              onChange={(e) => setInputs({ ...inputs, useCase: e.target.value })}
              className="w-full px-3 py-2 border bg-white text-[15px]"
              style={{ borderColor: "var(--rule)" }}
            >
              <option>Fall Football</option>
              <option>Spring Fundraiser Push</option>
              <option>Winter Basketball</option>
              <option>End-of-Year Concessions Upsell</option>
            </select>
          </Field>
          <Field label="Target audience">
            <input
              value={inputs.audience}
              onChange={(e) => setInputs({ ...inputs, audience: e.target.value })}
              className="w-full px-3 py-2 border bg-white text-[15px]"
              style={{ borderColor: "var(--rule)" }}
            />
          </Field>
          <Field label="Send window">
            <input
              value={inputs.sendWindow}
              onChange={(e) => setInputs({ ...inputs, sendWindow: e.target.value })}
              className="w-full px-3 py-2 border bg-white text-[15px] font-mono"
              style={{ borderColor: "var(--rule)" }}
            />
          </Field>
          <div className="pt-4 border-t flex justify-end" style={{ borderColor: "var(--rule)" }}>
            <button
              onClick={submit}
              disabled={loading}
              className="btn-primary px-5 py-2.5 text-sm font-medium flex items-center gap-2"
            >
              {loading ? "Drafting in your voice…" : "Draft sequence"}
              {!loading && <Sparkles size={14} />}
            </button>
          </div>
        </div>
      )}

      {step === 2 && draft && (
        <div className="fade-up space-y-3">
          <div className="p-4 mb-4 border" style={{ borderColor: "var(--lilac-deep)", background: "var(--lilac-soft)" }}>
            <div className="text-sm" style={{ color: "var(--ink)" }}>
              <strong>Draft preview only.</strong>{" "}
              <span style={{ color: "var(--ink-soft)" }}>
                In production this stages directly into the chosen sender tool. Prototype shows in-UI draft — no staging.
              </span>
            </div>
          </div>
          {draft.map((d, i) => (
            <div key={i} className="border bg-white p-5" style={{ borderColor: "var(--rule)" }}>
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono text-[10px] uppercase tracking-wider px-2 py-1" style={{ background: "var(--ink)", color: "var(--bg)" }}>
                  {d.day}
                </span>
                <span className="text-sm font-medium" style={{ color: "var(--ink)" }}>{d.subject}</span>
              </div>
              <div className="text-sm font-mono" style={{ color: "var(--ink-soft)" }}>{d.preview}</div>
            </div>
          ))}
          <div className="mt-6 flex justify-between">
            <button onClick={() => setStep(1)} className="text-sm flex items-center gap-2" style={{ color: "var(--ink-soft)" }}>
              <ArrowLeft size={14} /> Edit
            </button>
          </div>
        </div>
      )}
    </>
  );
}

// ============================================================
// EMPTY STATE
// ============================================================
function EmptyState({ title, body, ctaLabel, onCta }) {
  return (
    <div className="border-2 border-dashed p-12 text-center fade-up" style={{ borderColor: "var(--rule)" }}>
      <AlertCircle size={28} style={{ color: "var(--ink-faint)", margin: "0 auto 12px" }} />
      <div className="font-display text-[26px] font-medium mb-2 tracking-tight" style={{ color: "var(--ink)" }}>
        {title}
      </div>
      <div className="text-sm mb-5 max-w-md mx-auto" style={{ color: "var(--ink-soft)" }}>
        {body}
      </div>
      <button
        onClick={onCta}
        className="px-4 py-2 text-sm font-medium border hover:bg-white"
        style={{ borderColor: "var(--ink)", color: "var(--ink)" }}
      >
        {ctaLabel}
      </button>
    </div>
  );
}

// ============================================================
// SESSION LOG
// ============================================================
function SessionLog({ entries, open, setOpen }) {
  const kindColor = {
    auth: "var(--ink-soft)",
    profile: "var(--sky-deep)",
    task: "var(--ink)",
    snowflake: "var(--lilac-deep)",
    salesforce: "var(--blue)",
    sender: "var(--blue)",
    claude: "var(--blue)",
    rules: "var(--ink-soft)",
  };
  return (
    <div
      className="fixed bottom-0 right-0 z-40 border-t border-l font-mono text-[11px]"
      style={{
        borderColor: "var(--rule)",
        background: "var(--paper)",
        width: open ? 480 : 240,
        boxShadow: "-2px -2px 8px rgba(23,28,34,0.06)",
      }}
    >
      <button
        onClick={() => setOpen(!open)}
        className="w-full px-4 py-2.5 flex items-center justify-between border-b"
        style={{ borderColor: "var(--rule-soft)", color: "var(--ink)" }}
      >
        <div className="flex items-center gap-2">
          <Terminal size={12} />
          <span className="uppercase tracking-[0.1em] font-medium">Session log</span>
          <span style={{ color: "var(--ink-faint)" }}>· {entries.length}</span>
        </div>
        <ChevronDown size={12} style={{ transform: open ? "rotate(180deg)" : "rotate(0)" }} />
      </button>
      {open && (
        <div className="max-h-72 overflow-y-auto p-3 space-y-1.5">
          {entries.length === 0 ? (
            <div className="text-center py-6" style={{ color: "var(--ink-faint)" }}>
              No activity yet.
            </div>
          ) : (
            entries
              .slice()
              .reverse()
              .map((e, i) => (
                <div key={i} className="flex gap-2 leading-snug">
                  <span style={{ color: "var(--ink-faint)" }}>{e.t}</span>
                  <span
                    className="uppercase font-semibold"
                    style={{ color: kindColor[e.kind] || "var(--ink)", minWidth: 64 }}
                  >
                    {e.kind}
                  </span>
                  <span style={{ color: "var(--ink-soft)" }}>{e.msg}</span>
                </div>
              ))
          )}
        </div>
      )}
    </div>
  );
}
