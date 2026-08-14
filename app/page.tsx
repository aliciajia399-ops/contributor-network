"use client";

import { useEffect, useMemo, useState } from "react";

type View = "graph" | "discovery" | "workspace";
type Role = "Contributor" | "Sourcer" | "Reviewer" | "Contributor Candidate";

type Person = {
  id: string;
  name: string;
  initials: string;
  role: Role;
  context: string;
  met: string;
  location: string;
  assets: number;
  perspective: string;
  accent: string;
  x: number;
  y: number;
};

type Task = {
  id: string;
  kind: string;
  title: string;
  status: "Awaiting you" | "Policy checked" | "Completed" | "Draft";
  meta: string;
};

type LocalProjection = {
  contributor?: { id?: string; name?: string; role?: string };
  people?: Array<{
    id: string;
    name: string;
    role: string;
    relation?: string;
    assetCount?: number;
    tags?: string[];
  }>;
  tasks?: Array<{
    id: string;
    type: string;
    status: string;
    disclosure?: string;
    createdAt?: string;
  }>;
  updatedAt?: string;
};

const seedPeople: Person[] = [
  {
    id: "alyssa",
    name: "Alyssa Zhu",
    initials: "AZ",
    role: "Contributor",
    context: "Your private network",
    met: "Network owner",
    location: "Shanghai",
    assets: 14,
    perspective: "You manage this graph through your local Codex. Nothing leaves it without a scoped task and explicit consent.",
    accent: "coral",
    x: 43,
    y: 48,
  },
  {
    id: "maya",
    name: "Maya Chen",
    initials: "MC",
    role: "Sourcer",
    context: "AI × education · coffee chat",
    met: "Jul 28, 2026",
    location: "Shanghai",
    assets: 2,
    perspective: "Warm, systems-oriented product thinker. Interested in small learning communities and better feedback loops.",
    accent: "amber",
    x: 18,
    y: 23,
  },
  {
    id: "robin",
    name: "Robin Hale",
    initials: "RH",
    role: "Reviewer",
    context: "Community infrastructure",
    met: "May 09, 2026",
    location: "London",
    assets: 4,
    perspective: "Invited Reviewer. Robin has added a self-description alongside your original first impression.",
    accent: "mint",
    x: 73,
    y: 20,
  },
  {
    id: "noor",
    name: "Noor Idris",
    initials: "NI",
    role: "Contributor Candidate",
    context: "Agent safety · governance",
    met: "Mar 16, 2026",
    location: "Singapore",
    assets: 6,
    perspective: "Reviewer branch established. Identity and Skill setup are checked; network review is the remaining upgrade step.",
    accent: "violet",
    x: 82,
    y: 67,
  },
  {
    id: "theo",
    name: "Theo Park",
    initials: "TP",
    role: "Sourcer",
    context: "Independent researcher",
    met: "Aug 02, 2026",
    location: "Seoul",
    assets: 1,
    perspective: "A private first impression from a recent conversation. Theo has not been invited and does not know this branch exists.",
    accent: "blue",
    x: 19,
    y: 76,
  },
  {
    id: "celeste",
    name: "Celeste Wu",
    initials: "CW",
    role: "Reviewer",
    context: "Creative tooling · operators",
    met: "Feb 21, 2026",
    location: "Taipei",
    assets: 3,
    perspective: "Accepted a scoped invite. Her branch contains your observation plus her own current-focus update.",
    accent: "rose",
    x: 59,
    y: 82,
  },
];

const initialTasks: Task[] = [
  { id: "t1", kind: "transcript.ingest", title: "Confirm 2 extracted people", status: "Awaiting you", meta: "Local Codex · 8 min ago" },
  { id: "t2", kind: "reviewer.update_self", title: "Robin added a perspective", status: "Policy checked", meta: "Reviewer Agent · 2h ago" },
  { id: "t3", kind: "maintenance.propose", title: "Review 3 stale interests", status: "Draft", meta: "Local memory scan · yesterday" },
];

const roleCopy: Record<Role, string> = {
  Contributor: "Member · highest rights",
  Sourcer: "Private branch · unaware by default",
  Reviewer: "Invited · own slice only",
  "Contributor Candidate": "Upgrade path active",
};

function Glyph({ name }: { name: string }) {
  const marks: Record<string, string> = {
    graph: "◇", discovery: "⌕", workspace: "▤", shield: "◈", plus: "+", lock: "⌑", transcript: "≡",
    arrow: "↗", check: "✓", spark: "✦", user: "○", clock: "◷", chevron: "›", close: "×", command: "⌘",
  };
  return <span className="glyph" aria-hidden="true">{marks[name] ?? "•"}</span>;
}

function StatusPill({ personRole }: { personRole: Role }) {
  return <span className={`status-pill role-${personRole.toLowerCase().replaceAll(" ", "-")}`}>{personRole}</span>;
}

function Modal({ children, onClose, label }: { children: React.ReactNode; onClose: () => void; label: string }) {
  return (
    <div className="modal-layer" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-label={label}>
        <button className="icon-button modal-close" onClick={onClose} aria-label="Close"><Glyph name="close" /></button>
        {children}
      </section>
    </div>
  );
}

export default function Home() {
  const [view, setView] = useState<View>("graph");
  const [selectedId, setSelectedId] = useState("maya");
  const [lens, setLens] = useState<"private" | "reviewer">("private");
  const [modal, setModal] = useState<"ingest" | "invite" | "gate" | "reviewer" | "intro" | null>(null);
  const [ingestStep, setIngestStep] = useState(0);
  const [inviteStep, setInviteStep] = useState(0);
  const [gateStep, setGateStep] = useState(0);
  const [introStep, setIntroStep] = useState(0);
  const [fitRan, setFitRan] = useState(false);
  const [query, setQuery] = useState("Find people exploring human-centered AI tools for small learning communities");
  const [roleOverrides, setRoleOverrides] = useState<Record<string, Role>>({});
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [toast, setToast] = useState("");
  const [localProjection, setLocalProjection] = useState<LocalProjection | null>(null);
  const [localSync, setLocalSync] = useState<"seed" | "synced">("seed");

  useEffect(() => {
    let active = true;
    const loadProjection = async () => {
      try {
        const response = await fetch(`/contributor-network-state.json?t=${Date.now()}`, { cache: "no-store" });
        if (!response.ok) return;
        const projection = await response.json() as LocalProjection;
        if (!active || !projection.people?.length) return;
        setLocalProjection(projection);
        setLocalSync("synced");
        setSelectedId((current) => projection.people?.some((person) => person.id === current)
          ? current
          : projection.people?.[0]?.id ?? current);
        if (projection.tasks?.length) {
          const mapped = projection.tasks.map((task): Task => ({
            id: task.id,
            kind: task.type,
            title: task.type === "introduction.request"
              ? "Consent-gated introduction request"
              : task.type === "contributor.upgrade_request"
                ? "Contributor upgrade review"
                : task.type.replaceAll(".", " "),
            status: task.status === "awaiting_owner"
              ? "Awaiting you"
              : task.status === "policy_checked"
                ? "Policy checked"
                : task.status === "completed"
                  ? "Completed"
                  : "Draft",
            meta: `${task.disclosure ?? "local_private"} · local provider`,
          }));
          setTasks((current) => [...mapped, ...current.filter((task) => task.id.startsWith("ui_"))]);
        }
      } catch {
        // The projection is optional; the designed seed graph is the offline fallback.
      }
    };
    void loadProjection();
    const interval = window.setInterval(loadProjection, 5000);
    return () => { active = false; window.clearInterval(interval); };
  }, []);

  const people = useMemo(
    () => {
      if (!localProjection?.people?.length) {
        return seedPeople.map((person) => ({ ...person, role: roleOverrides[person.id] ?? person.role }));
      }
      const positions = seedPeople.slice(1).map(({ x, y, accent, location }) => ({ x, y, accent, location }));
      const ownerName = localProjection.contributor?.name ?? "Alyssa Zhu";
      const owner: Person = {
        ...seedPeople[0],
        name: ownerName,
        initials: ownerName.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase(),
      };
      const projected = localProjection.people.slice(0, positions.length).map((person, index): Person => {
        const normalizedRole: Role = person.role === "reviewer"
          ? "Reviewer"
          : person.role === "contributor_candidate"
            ? "Contributor Candidate"
            : person.role === "contributor"
              ? "Contributor"
              : "Sourcer";
        const position = positions[index];
        return {
          id: person.id,
          name: person.name,
          initials: person.name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase(),
          role: roleOverrides[person.id] ?? normalizedRole,
          context: person.relation ?? person.tags?.slice(0, 2).join(" · ") ?? "Private relationship branch",
          met: "Local provider",
          location: position.location,
          assets: person.assetCount ?? 0,
          perspective: normalizedRole === "Reviewer"
            ? "This Reviewer can inspect and add to their own permitted slice. The Contributor's original observation stays separate."
            : normalizedRole === "Contributor Candidate"
              ? "A valid Reviewer relationship established the upgrade signal. Independent network access still awaits review."
              : "This graph carries only a safe relationship projection. Protected source context remains behind the local Agent Gateway.",
          accent: position.accent,
          x: position.x,
          y: position.y,
        };
      });
      return [owner, ...projected];
    },
    [localProjection, roleOverrides],
  );
  const selected = people.find((person) => person.id === selectedId) ?? people[1];
  const ownerId = people[0]?.id;
  const reviewerLensId = people.find((person) => person.role === "Reviewer")?.id ?? people[1]?.id;
  const reviewerLensName = people.find((person) => person.id === reviewerLensId)?.name ?? "Reviewer";

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  };

  const openInvite = () => {
    setInviteStep(0);
    setModal("invite");
  };

  const finishIngest = () => {
    setTasks((current) => [
      { id: `ui_ingest_${Date.now()}`, kind: "transcript.ingest", title: "Coffee chat stored in private vault", status: "Completed", meta: "Consent Gate · just now" },
      ...current,
    ]);
    setModal(null);
    setIngestStep(0);
    setSelectedId("maya");
    showToast("Private graph updated from the confirmed transcript");
  };

  const finishInvite = () => {
    setRoleOverrides((current) => ({ ...current, [selected.id]: "Reviewer" }));
    setTasks((current) => [
      { id: `ui_invite_${Date.now()}`, kind: "reviewer.invite", title: `${selected.name} accepted a scoped invite`, status: "Completed", meta: "Agent Gateway · just now" },
      ...current,
    ]);
    setModal(null);
    setInviteStep(0);
    showToast(`${selected.name}'s Reviewer branch is now active`);
  };

  const submitIntro = () => {
    setTasks((current) => [
      { id: `ui_intro_${Date.now()}`, kind: "introduction.request", title: "Anonymous candidate 01 · interest check", status: "Awaiting you", meta: "Paid action · owner consent pending" },
      ...current,
    ]);
    setIntroStep(1);
  };

  return (
    <main className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => setView("graph")} aria-label="Contributor Network home">
          <span className="brand-mark"><span /><span /><span /></span>
          <span>Contributor <strong>Network</strong></span>
          <span className="demo-label">DEMO</span>
        </button>
        <div className="topbar-center">
          <span className="secure-dot" />
          <span>{localSync === "synced" ? "Local provider synced" : "Seeded local workspace"}</span>
          <span className="topbar-separator" />
          <span className="muted">Policy gateway connected</span>
        </div>
        <div className="topbar-actions">
          <button className="button quiet top-agent" onClick={() => { setGateStep(0); setModal("gate"); }}>
            <Glyph name="command" /> Ask local Codex
          </button>
          <button className="avatar-button" aria-label="Alyssa Zhu account">AZ</button>
        </div>
      </header>

      <aside className="sidebar">
        <nav className="primary-nav" aria-label="Workspace views">
          <button className={view === "graph" ? "active" : ""} onClick={() => setView("graph")}><Glyph name="graph" /><span>People graph</span><span className="nav-count">6</span></button>
          <button className={view === "discovery" ? "active" : ""} onClick={() => setView("discovery")}><Glyph name="discovery" /><span>Discovery</span><span className="free-label">FREE</span></button>
          <button className={view === "workspace" ? "active" : ""} onClick={() => setView("workspace")}><Glyph name="workspace" /><span>Agent workspace</span><span className="attention-dot" /></button>
        </nav>

        <section className="scope-card">
          <div className="eyebrow"><Glyph name="shield" /> CURRENT SCOPE</div>
          <div className="scope-owner"><span className="mini-avatar">AZ</span><div><strong>Alyssa&apos;s private graph</strong><span>Contributor view</span></div></div>
          <div className="scope-rule"><span /><p>Other Contributors cannot browse this graph.</p></div>
        </section>

        <section className="agent-peek">
          <div className="section-heading"><span>AGENT WORKSPACE</span><button onClick={() => setView("workspace")}>View all</button></div>
          {tasks.slice(0, 3).map((task) => (
            <button className="mini-task" key={task.id} onClick={() => setView("workspace")}>
              <span className={`task-mark status-${task.status.toLowerCase().replaceAll(" ", "-")}`}><Glyph name={task.status === "Completed" ? "check" : "clock"} /></span>
              <span><strong>{task.title}</strong><small>{task.status}</small></span>
            </button>
          ))}
        </section>

        <button className="codex-card" onClick={() => { setGateStep(0); setModal("gate"); }}>
          <span className="codex-orb"><Glyph name="spark" /></span>
          <span><strong>Protected by local Codex</strong><small>Raw assets never open in the browser</small></span>
          <Glyph name="chevron" />
        </button>
      </aside>

      <section className="content-area">
        {view === "graph" && (
          <>
            <div className="view-header">
              <div>
                <div className="breadcrumb">Your network <span>/</span> Private graph</div>
                <h1>People, as you know them.</h1>
                <p>First impressions and shared context stay in their original branches.</p>
              </div>
              <div className="view-actions">
                <div className="lens-toggle" aria-label="Graph projection">
                  <button className={lens === "private" ? "active" : ""} onClick={() => setLens("private")}>Private graph</button>
                  <button className={lens === "reviewer" ? "active" : ""} onClick={() => { setLens("reviewer"); if (reviewerLensId) setSelectedId(reviewerLensId); }}>Reviewer lens</button>
                </div>
                <button className="button primary" onClick={() => { setIngestStep(0); setModal("ingest"); }}><Glyph name="plus" /> Ingest transcript</button>
              </div>
            </div>

            <div className="graph-layout">
              <section className={`graph-card lens-${lens}`} aria-label="Interactive relationship graph">
                <div className="graph-toolbar">
                  <div className="graph-legend"><span><i className="legend-dot contributor" />Contributor</span><span><i className="legend-dot reviewer" />Reviewer</span><span><i className="legend-dot sourcer" />Sourcer</span></div>
                  <div className="graph-meta"><span className="live-pulse" />6 people · 5 private branches</div>
                </div>

                <div className="graph-canvas">
                  <div className="graph-grid" />
                  <div className="edge edge-maya" /><div className="edge edge-robin active-edge" /><div className="edge edge-noor" /><div className="edge edge-theo" /><div className="edge edge-celeste" />
                  <span className="edge-label label-robin">REVIEWER SLICE</span>
                  {people.map((person) => {
                    const dimmed = lens === "reviewer" && ![ownerId, reviewerLensId].includes(person.id);
                    return (
                      <button
                        key={person.id}
                        className={`person-node ${person.id === ownerId ? "root-node" : ""} accent-${person.accent} ${selectedId === person.id ? "selected" : ""} ${dimmed ? "dimmed" : ""}`}
                        style={{ left: `${person.x}%`, top: `${person.y}%` }}
                        onClick={() => !dimmed && setSelectedId(person.id)}
                        aria-label={`${person.name}, ${person.role}`}
                      >
                        <span className="node-ring"><span className="node-avatar">{person.initials}</span></span>
                        <span className="node-copy"><strong>{person.name}</strong><small>{person.role}</small></span>
                        {person.id === "maya" && person.role === "Sourcer" && <span className="new-badge">NEW</span>}
                        {person.assets > 0 && <span className="asset-dot" title={`${person.assets} protected assets`} />}
                        {dimmed && <span className="node-lock"><Glyph name="lock" /></span>}
                      </button>
                    );
                  })}
                  {lens === "reviewer" && (
                    <div className="lens-note"><Glyph name="shield" /><span><strong>{reviewerLensName}&apos;s permitted projection</strong><small>All other Contributor branches are concealed.</small></span></div>
                  )}
                </div>

                <div className="graph-footer">
                  <span><Glyph name="spark" /> Graph shows relationship shape, never raw protected content.</span>
                  <button onClick={() => { setGateStep(0); setModal("gate"); }}>How access works <Glyph name="arrow" /></button>
                </div>
              </section>

              <aside className="person-inspector">
                <div className="inspector-topline"><span>RELATIONSHIP BRANCH</span><button className="icon-button" aria-label="More options">•••</button></div>
                <div className="person-hero">
                  <span className={`large-avatar accent-${selected.accent}`}>{selected.initials}</span>
                  <div><h2>{selected.name}</h2><p>{selected.context}</p></div>
                </div>
                <div className="role-row"><StatusPill personRole={selected.role} /><span>{roleCopy[selected.role]}</span></div>
                <div className="person-facts"><span><small>FIRST MET</small><strong>{selected.met}</strong></span><span><small>LOCATION</small><strong>{selected.location}</strong></span></div>

                <section className="perspective-card">
                  <div className="card-label"><span>Your perspective</span><span className="private-tag"><Glyph name="lock" /> PRIVATE</span></div>
                  <p>{selected.perspective}</p>
                  <div className="source-line"><span className="source-mark"><Glyph name="transcript" /></span><span><strong>Grounded in {selected.assets} protected asset{selected.assets === 1 ? "" : "s"}</strong><small>Source detail available through local Codex</small></span></div>
                </section>

                {selected.role === "Reviewer" && (
                  <section className="reviewer-note">
                    <div className="card-label"><span>Their perspective</span><span className="reviewer-tag">REVIEWER ADDED</span></div>
                    <p>“I&apos;m currently focused on durable, small-scale communities—not growth at any cost.”</p>
                    <small>Self-description · updated 2h ago</small>
                  </section>
                )}

                {selected.role === "Contributor Candidate" && (
                  <section className="upgrade-mini">
                    <div><span>UPGRADE PROGRESS</span><strong>3 / 4</strong></div><div className="progress-track"><span /></div><p>Reviewer invited · Skill installed · policy review pending</p>
                  </section>
                )}

                <div className="inspector-actions">
                  {selected.role === "Sourcer" && <button className="button primary wide" onClick={openInvite}><Glyph name="user" /> Invite as Reviewer</button>}
                  {selected.role === "Reviewer" && <button className="button primary wide" onClick={() => setModal("reviewer")}><Glyph name="arrow" /> Open Reviewer lifecycle</button>}
                  {selected.role === "Contributor Candidate" && <button className="button primary wide" onClick={() => setModal("reviewer")}><Glyph name="check" /> Review upgrade path</button>}
                  {selected.role === "Contributor" && <button className="button primary wide" onClick={() => { setIngestStep(0); setModal("ingest"); }}><Glyph name="plus" /> Add to my graph</button>}
                  <button className="button secondary wide" onClick={() => { setGateStep(0); setModal("gate"); }}><Glyph name="lock" /> Request protected context</button>
                </div>
              </aside>
            </div>
          </>
        )}

        {view === "discovery" && (
          <section className="discovery-view">
            <div className="discovery-hero">
              <div className="eyebrow green"><Glyph name="spark" /> ANONYMOUS DISCOVERY</div>
              <h1>Ask the network<br />without browsing it.</h1>
              <p>Free fit checks return signals and reasons—not names, profiles, transcripts, or contact details.</p>
              <div className="discovery-input">
                <Glyph name="discovery" />
                <textarea value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Fit check query" />
                <button className="button primary" onClick={() => setFitRan(true)}>Run free fit check <Glyph name="arrow" /></button>
              </div>
              <div className="query-examples"><span>TRY</span><button onClick={() => setQuery("People who can pressure-test a contributor community model")}>Community design</button><button onClick={() => setQuery("Operators building privacy-respecting agent products")}>Agent products</button><button onClick={() => setQuery("Researchers interested in small learning communities")}>Learning networks</button></div>
            </div>

            <div className={`fit-results ${fitRan ? "visible" : ""}`}>
              {!fitRan ? (
                <div className="empty-results"><div className="radar-orbit"><span /><span /><i /></div><h3>No query has crossed the Gateway</h3><p>Your request will be policy-checked before anonymous signals are returned.</p></div>
              ) : (
                <>
                  <div className="results-heading"><div><span className="secure-dot" /><strong>3 possible fits</strong><small>Anonymous projection · 1.4s</small></div><span className="free-check">$0 · FREE</span></div>
                  {[
                    ["01", "91%", "Strong overlap in human-centered AI and learning communities", ["Product systems", "Education", "Shanghai ±500km"]],
                    ["02", "84%", "Experienced in contributor-led communities and peer review", ["Community design", "Research", "Remote"]],
                    ["03", "77%", "Adjacent work on consent-aware agent infrastructure", ["Agents", "Trust & safety", "Asia"]],
                  ].map(([id, score, reason, tags]) => (
                    <article className="fit-card" key={id as string}>
                      <div className="anonymous-avatar"><span>?</span><small>{id as string}</small></div>
                      <div className="fit-copy"><div><h3>Anonymous candidate {id as string}</h3><span className="fit-score">{score as string} FIT</span></div><p>{reason as string}</p><div className="fit-tags">{(tags as string[]).map((tag) => <span key={tag}>{tag}</span>)}</div></div>
                      <button className="button secondary" onClick={() => { setIntroStep(0); setModal("intro"); }}>Request interest <Glyph name="arrow" /></button>
                    </article>
                  ))}
                  <div className="disclosure-note"><Glyph name="shield" /><p><strong>Identity stays sealed.</strong> A paid interest check asks the candidate&apos;s Agent and owner before any identifying detail can be shared.</p></div>
                </>
              )}
            </div>
          </section>
        )}

        {view === "workspace" && (
          <section className="workspace-view">
            <div className="view-header workspace-title">
              <div><div className="breadcrumb">Agent Gateway <span>/</span> Task feed</div><h1>Work moves as scoped tasks.</h1><p>Every state change keeps its actor, policy basis, and disclosure level.</p></div>
              <button className="button primary" onClick={() => { setIngestStep(0); setModal("ingest"); }}><Glyph name="plus" /> New ingest task</button>
            </div>
            <div className="workspace-grid">
              <section className="task-board">
                <div className="board-header"><h2>Task feed</h2><div className="filter-pills"><button className="active">All</button><button>Needs you</button><button>Running</button></div></div>
                {tasks.map((task, index) => (
                  <article className="task-row" key={task.id}>
                    <div className={`task-icon state-${task.status.toLowerCase().replaceAll(" ", "-")}`}><Glyph name={task.status === "Completed" ? "check" : task.status === "Draft" ? "transcript" : "clock"} /></div>
                    <div className="task-main"><div><code>{task.kind}</code><span className={`task-status state-${task.status.toLowerCase().replaceAll(" ", "-")}`}>{task.status}</span></div><h3>{task.title}</h3><p>{task.meta}</p></div>
                    <div className="task-audit"><span>#{String(2048 - index).padStart(4, "0")}</span><button aria-label={`Open ${task.title}`}><Glyph name="chevron" /></button></div>
                  </article>
                ))}
              </section>
              <aside className="policy-panel">
                <div className="policy-orb"><Glyph name="shield" /></div>
                <span className="eyebrow">AGENT GATEWAY</span><h2>Default deny.<br />Purpose-bound access.</h2><p>Social and data access pass through one policy boundary. The browser never becomes an open repository.</p>
                <div className="policy-stack"><span><Glyph name="check" /> Identity verified</span><span><Glyph name="check" /> Minimum disclosure</span><span><Glyph name="check" /> Owner consent</span><span><Glyph name="check" /> Immutable audit event</span></div>
                <button className="button secondary wide" onClick={() => { setGateStep(0); setModal("gate"); }}>Inspect a policy decision</button>
              </aside>
            </div>
            <section className="architecture-strip">
              {[
                ["01", "Local Codex", "Long-term context stays with you"], ["02", "Consent Gate", "Human confirms material scope"], ["03", "Agent Gateway", "Policy, routing, and paid actions"], ["04", "Private Vault", "Versioned source assets"], ["05", "Graph Projection", "Audience-specific relationship shape"],
              ].map(([num, label, sub], index) => <div className="arch-step" key={label}><span>{num}</span><div><strong>{label}</strong><small>{sub}</small></div>{index < 4 && <Glyph name="chevron" />}</div>)}
            </section>
          </section>
        )}
      </section>

      {modal === "ingest" && (
        <Modal label="Ingest transcript" onClose={() => setModal(null)}>
          <div className="modal-kicker"><span className="codex-orb small"><Glyph name="command" /></span><span>LOCAL CODEX → CONSENT GATE</span></div>
          {ingestStep === 0 && <><h2>Your Agent found a conversation.</h2><p className="modal-lead">This begins in Codex. The web workspace only shows the proposed task and its state.</p><div className="file-proposal"><span className="file-icon"><Glyph name="transcript" /></span><div><strong>coffee-chat-maya-theo.md</strong><small>Local memory · Aug 12, 2026 · 42 min</small></div><span className="local-only">LOCAL</span></div><div className="command-block"><span><Glyph name="command" /> CODEX REQUEST</span><code>Read my local transcript, identify people, and prepare a private upload for my confirmation.</code></div><div className="modal-actions"><button className="button quiet" onClick={() => setModal(null)}>Not now</button><button className="button primary" onClick={() => setIngestStep(1)}>Review proposed upload <Glyph name="arrow" /></button></div></>}
          {ingestStep === 1 && <><h2>Confirm what may leave this device.</h2><p className="modal-lead">Original text will be versioned in the private vault. Extraction stays inside your graph.</p><div className="consent-list"><label aria-label="Upload original transcript"><input type="checkbox" defaultChecked /><span><strong>Upload original transcript</strong><small>Visibility: kb_private · no direct browser access</small></span></label><label aria-label="Extract two relationship branches"><input type="checkbox" defaultChecked /><span><strong>Extract 2 relationship branches</strong><small>Maya Chen and Theo Park · both begin as Sourcers</small></span></label><label aria-label="Prepare optional Reviewer invitation"><input type="checkbox" /><span><strong>Prepare Reviewer invite</strong><small>Optional · no message is sent automatically</small></span></label></div><div className="policy-summary"><Glyph name="shield" /><span><strong>Policy result: allowed with owner confirmation</strong><small>Upload consent does not grant disclosure or contact consent.</small></span></div><div className="modal-actions"><button className="button quiet" onClick={() => setIngestStep(0)}>Back</button><button className="button primary" onClick={() => setIngestStep(2)}>Confirm private upload</button></div></>}
          {ingestStep === 2 && <div className="success-state"><span className="success-mark"><Glyph name="check" /></span><h2>Two branches are ready.</h2><p>The immutable original is in the private vault. Claims remain traceable to this source and time.</p><div className="created-branches"><span><i className="mini-avatar amber">MC</i><strong>Maya Chen</strong><small>Sourcer · 2 puzzle pieces</small></span><span><i className="mini-avatar blue">TP</i><strong>Theo Park</strong><small>Sourcer · 1 puzzle piece</small></span></div><div className="modal-actions centered"><button className="button primary" onClick={finishIngest}>View updated graph</button></div></div>}
        </Modal>
      )}

      {modal === "invite" && (
        <Modal label={`Invite ${selected.name} as Reviewer`} onClose={() => setModal(null)}>
          <div className="modal-kicker"><StatusPill personRole="Sourcer" /><Glyph name="arrow" /><StatusPill personRole="Reviewer" /></div>
          {inviteStep === 0 && <><h2>Invite {selected.name} into this branch?</h2><p className="modal-lead">They do not currently know this private record exists. Nothing will be sent until you confirm.</p><div className="invite-preview"><div className="person-hero compact"><span className={`large-avatar accent-${selected.accent}`}>{selected.initials}</span><div><h3>{selected.name}</h3><p>{selected.context}</p></div></div><div className="scope-lines"><span><Glyph name="check" /> See allowed material about themselves</span><span><Glyph name="check" /> Add self-description and factual corrections</span><span><Glyph name="lock" /> Cannot browse your other branches</span><span><Glyph name="lock" /> Cannot delete your private first impression</span></div></div><label className="message-field"><span>Personal note</span><textarea defaultValue={`Hi ${selected.name.split(" ")[0]} — I use a private, Agent-managed network to keep better context from conversations. I'd like to invite you to review the small slice about you.`} /></label><div className="modal-actions"><button className="button quiet" onClick={() => setModal(null)}>Cancel</button><button className="button primary" onClick={() => setInviteStep(1)}>Confirm & send invite</button></div></>}
          {inviteStep === 1 && <div className="success-state"><span className="invite-flight"><Glyph name="arrow" /></span><h2>Invite sent through the Gateway.</h2><p>The link carries a branch-specific scope. For the demo, preview the state after {selected.name.split(" ")[0]} accepts in their own Codex.</p><div className="gateway-trace"><span><Glyph name="check" /> Inviter identity verified</span><span><Glyph name="check" /> Reviewer scope attached</span><span><Glyph name="clock" /> Awaiting recipient acceptance</span></div><div className="modal-actions centered"><button className="button primary" onClick={finishInvite}>Preview accepted state</button></div></div>}
        </Modal>
      )}

      {modal === "gate" && (
        <Modal label="Protected access through local Codex" onClose={() => setModal(null)}>
          <div className="modal-kicker"><span className="secure-dot" /><span>PROTECTED LOCAL ACCESS</span></div>
          {gateStep === 0 ? <><h2>The graph can show that context exists. It cannot open it.</h2><p className="modal-lead">To read source material, send a purpose-bound request to your local Codex. The Gateway checks identity, relationship, purpose, and consent.</p><div className="access-diagram"><span><i><Glyph name="command" /></i><strong>Your Codex</strong><small>authenticated owner</small></span><Glyph name="chevron" /><span><i><Glyph name="shield" /></i><strong>Policy Gateway</strong><small>minimum disclosure</small></span><Glyph name="chevron" /><span><i><Glyph name="transcript" /></i><strong>Private Vault</strong><small>versioned original</small></span></div><div className="request-card"><span>REQUEST</span><p>“Summarize the context behind my {selected.name} branch for relationship follow-up.”</p><div><b>Purpose</b><em>owner_relationship_management</em></div><div><b>Requested level</b><em>kb_private · summary only</em></div></div><div className="modal-actions"><button className="button quiet" onClick={() => setModal(null)}>Close</button><button className="button primary" onClick={() => setGateStep(1)}>Send to local Codex <Glyph name="arrow" /></button></div></> : <div className="success-state"><span className="success-mark"><Glyph name="check" /></span><h2>Request handed to your local Agent.</h2><p>Any permitted answer appears in Codex—not in this shared web surface. This demo leaves protected text sealed.</p><div className="gateway-trace"><span><Glyph name="check" /> Contributor identity matched</span><span><Glyph name="check" /> Own branch confirmed</span><span><Glyph name="check" /> Disclosure limited to requested purpose</span></div><div className="modal-actions centered"><button className="button primary" onClick={() => setModal(null)}>Done</button></div></div>}
        </Modal>
      )}

      {modal === "reviewer" && (
        <Modal label="Reviewer lifecycle" onClose={() => setModal(null)}>
          <div className="modal-kicker"><StatusPill personRole={selected.role} /><span>BRANCH LIFECYCLE</span></div>
          <h2>A narrow view, with a path to contribute.</h2><p className="modal-lead">A Reviewer can tend only their permitted branch. Creating a valid new Reviewer relationship makes them eligible to upgrade.</p>
          <div className="lifecycle">
            <div className="life-step done"><i><Glyph name="check" /></i><span><strong>Invite accepted</strong><small>Own slice became visible</small></span></div>
            <div className="life-line done" />
            <div className="life-step done"><i><Glyph name="check" /></i><span><strong>Self-review complete</strong><small>Perspective added, original preserved</small></span></div>
            <div className="life-line active" />
            <div className="life-step active"><i>3</i><span><strong>Invite a new Reviewer</strong><small>Establish one trusted relationship</small></span></div>
            <div className="life-line" />
            <div className="life-step"><i>4</i><span><strong>Contributor review</strong><small>Install Skill and accept network rules</small></span></div>
          </div>
          <div className="reviewer-boundary"><Glyph name="shield" /><div><strong>Reviewer boundary</strong><p>{selected.name} can see this branch and their own contributions. Every other Contributor and relationship stays concealed.</p></div></div>
          <div className="modal-actions"><button className="button quiet" onClick={() => setModal(null)}>Close</button><button className="button primary" onClick={() => { setModal(null); setSelectedId("noor"); setLens("private"); showToast("Contributor Candidate lifecycle previewed on Noor's branch"); }}>Preview upgrade-eligible state</button></div>
        </Modal>
      )}

      {modal === "intro" && (
        <Modal label="Paid interest check" onClose={() => setModal(null)}>
          {introStep === 0 ? <><div className="modal-kicker"><span className="paid-tag">PAID ACTION · $18 CREDIT</span><span>INTRODUCTION.REQUEST</span></div><h2>Ask without exposing either side.</h2><p className="modal-lead">The candidate&apos;s Agent decides whether to ask its owner. Identity and contact details stay sealed until both sides consent.</p><div className="anonymous-target"><div className="anonymous-avatar"><span>?</span><small>01</small></div><div><strong>Anonymous candidate 01</strong><p>91% fit · human-centered AI × learning communities</p></div></div><label className="message-field"><span>Purpose for the introduction</span><textarea defaultValue="Compare notes on designing small, high-trust learning communities with Agent support." /></label><div className="payment-line"><span><Glyph name="shield" /> Consent and policy check included</span><strong>$18</strong></div><div className="modal-actions"><button className="button quiet" onClick={() => setModal(null)}>Cancel</button><button className="button primary" onClick={submitIntro}>Authorize interest check</button></div></> : <div className="success-state"><span className="success-mark awaiting"><Glyph name="clock" /></span><h2>Their Agent has the request.</h2><p>No identity has been revealed. The task will wait for the candidate&apos;s owner and return only the disclosure they approve.</p><div className="gateway-trace"><span><Glyph name="check" /> Payment authorized</span><span><Glyph name="check" /> Purpose and requester verified</span><span><Glyph name="clock" /> Awaiting candidate owner</span></div><div className="modal-actions centered"><button className="button primary" onClick={() => { setModal(null); setView("workspace"); }}>Track in Agent Workspace</button></div></div>}
        </Modal>
      )}

      {toast && <div className="toast"><Glyph name="check" />{toast}</div>}
    </main>
  );
}
