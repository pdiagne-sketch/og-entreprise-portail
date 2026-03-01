import { useState, useEffect, useCallback } from "react";

const SUPABASE_URL = "https://bbvucoqdkbrjrcfnddpr.supabase.co";
const SUPABASE_KEY = "sb_publishable_bs7GouH0Nk_KzO1RntwcMw_rKZb3Mh6";
const hdrs = { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json", Prefer: "return=representation" };

async function sb(path, opts = {}) {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers: hdrs, ...opts });
    if (!r.ok) { console.error(await r.text()); return null; }
    if (opts.method === "DELETE") return true;
    return await r.json();
  } catch (e) { console.error(e); return null; }
}

const ST = {
  en_cours: { label: "En cours", color: "#3b82f6", bg: "rgba(59,130,246,.12)" },
  termine: { label: "Terminé", color: "#10b981", bg: "rgba(16,185,129,.12)" },
  attente: { label: "En attente", color: "#f59e0b", bg: "rgba(245,158,11,.12)" },
  planifie: { label: "Planifié", color: "#8b5cf6", bg: "rgba(139,92,246,.12)" },
  suspendu: { label: "Suspendu", color: "#ef4444", bg: "rgba(239,68,68,.12)" },
};
const DP = {
  electricite: { label: "Électricité", color: "#f59e0b" },
  eclairage: { label: "Éclairage", color: "#06b6d4" },
  energie: { label: "Énergie", color: "#10b981" },
  btb: { label: "BTB", color: "#8b5cf6" },
  autre: { label: "Autre", color: "#64748b" },
};
const PR = { high: { label: "Haute", color: "#ef4444" }, medium: { label: "Moyenne", color: "#f59e0b" }, low: { label: "Basse", color: "#64748b" } };

function fmt(n) { if (!n) return "—"; return n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(0)}K` : `${n}`; }
function fF(n) { if (!n) return "—"; return new Intl.NumberFormat("fr-FR").format(n) + " F"; }

function Badge({ label, color, bg }) {
  return <span style={{ background: bg || `${color}18`, color, padding: "3px 10px", borderRadius: 6, fontSize: 11, fontWeight: 700, letterSpacing: .5, textTransform: "uppercase", whiteSpace: "nowrap" }}>{label}</span>;
}

function Bar({ value, h = 8 }) {
  const c = value >= 80 ? "#10b981" : value >= 50 ? "#3b82f6" : value >= 20 ? "#f59e0b" : "#64748b";
  return <div style={{ width: "100%", height: h, background: "#1e293b", borderRadius: h / 2, overflow: "hidden" }}><div style={{ width: `${Math.min(value, 100)}%`, height: "100%", background: c, borderRadius: h / 2, transition: "width .5s" }} /></div>;
}

function Stat({ icon, label, value, accent, sub }) {
  return <div style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 12, padding: "18px 20px", flex: "1 1 180px", minWidth: 160 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}><span style={{ fontSize: "1.2em" }}>{icon}</span><span style={{ color: "#64748b", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 }}>{label}</span></div>
    <div style={{ fontSize: "1.7em", fontWeight: 800, color: accent || "#e2e8f0" }}>{value}</div>
    {sub && <div style={{ marginTop: 6 }}>{sub}</div>}
  </div>;
}

function Card({ p, onClick }) {
  const s = ST[p.status] || ST.attente;
  const d = DP[p.department] || DP.autre;
  const pct = p.budget ? Math.round((p.spent || 0) / p.budget * 100) : 0;
  return <div onClick={() => onClick(p)} style={{ background: "#111827", border: "1px solid #1f2937", borderLeft: `3px solid ${s.color}`, borderRadius: 12, padding: 20, cursor: "pointer", transition: "all .2s" }}
    onMouseEnter={e => { e.currentTarget.style.borderColor = s.color; e.currentTarget.style.transform = "translateY(-2px)"; }}
    onMouseLeave={e => { e.currentTarget.style.borderColor = "#1f2937"; e.currentTarget.style.borderLeftColor = s.color; e.currentTarget.style.transform = "none"; }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
      <div><div style={{ fontSize: "1.05em", fontWeight: 700, color: "#e2e8f0", marginBottom: 3 }}>{p.name}</div><div style={{ color: "#94a3b8", fontSize: 13 }}>{p.client || "—"}</div></div>
      <Badge {...s} />
    </div>
    <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 12, flexWrap: "wrap" }}>
      <span style={{ color: "#f59e0b", fontWeight: 800, fontSize: "1.15em" }}>{fmt(p.budget)} F</span>
      <Badge label={d.label} color={d.color} />
      {p.priority && <Badge label={PR[p.priority]?.label || p.priority} color={PR[p.priority]?.color || "#64748b"} />}
    </div>
    <div style={{ marginBottom: 6 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}><span style={{ color: "#64748b", fontSize: 11, fontWeight: 600, textTransform: "uppercase" }}>Avancement</span><span style={{ color: "#e2e8f0", fontSize: 12, fontWeight: 700 }}>{p.progress || 0}%</span></div>
      <Bar value={p.progress || 0} />
    </div>
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}><span style={{ color: "#64748b", fontSize: 11, fontWeight: 600, textTransform: "uppercase" }}>Budget consommé</span><span style={{ color: pct > 90 ? "#ef4444" : "#94a3b8", fontSize: 12, fontWeight: 700 }}>{fF(p.spent)} / {fF(p.budget)}</span></div>
      <Bar value={pct} h={5} />
    </div>
    <div style={{ display: "flex", gap: 16, marginTop: 10, flexWrap: "wrap" }}>
      {p.start_date && <div style={{ display: "flex", alignItems: "center", gap: 4 }}><span style={{ fontSize: 11 }}>🗓️</span><span style={{ color: "#94a3b8", fontSize: 12 }}>{p.start_date}</span></div>}
      {p.deadline && <div style={{ display: "flex", alignItems: "center", gap: 4 }}><span style={{ fontSize: 11 }}>🏁</span><span style={{ color: "#94a3b8", fontSize: 12 }}>{p.deadline}</span></div>}
    </div>
  </div>;
}

function Detail({ p, onClose, onEdit, onDelete }) {
  if (!p) return null;
  const s = ST[p.status] || ST.attente, d = DP[p.department] || DP.autre, pct = p.budget ? Math.round((p.spent || 0) / p.budget * 100) : 0;
  const F = ({ label, val }) => <div style={{ marginBottom: 12 }}><div style={{ color: "#64748b", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 }}>{label}</div><div style={{ color: "#e2e8f0", fontSize: 14 }}>{val || "—"}</div></div>;
  return <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 20 }}>
    <div onClick={e => e.stopPropagation()} style={{ background: "#0f172a", border: "1px solid #1f2937", borderRadius: 16, width: "100%", maxWidth: 560, maxHeight: "85vh", overflow: "auto", padding: 28 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
        <div><div style={{ fontSize: "1.4em", fontWeight: 800, color: "#e2e8f0" }}>{p.name}</div><div style={{ color: "#94a3b8", marginTop: 4 }}>{p.client}</div></div>
        <button onClick={onClose} style={{ background: "none", border: "none", color: "#64748b", fontSize: "1.5em", cursor: "pointer" }}>✕</button>
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}><Badge {...s} /><Badge label={d.label} color={d.color} />{p.priority && <Badge label={PR[p.priority]?.label} color={PR[p.priority]?.color} />}</div>
      <div style={{ background: "#111827", borderRadius: 10, padding: 16, marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
          <div><div style={{ color: "#64748b", fontSize: 11, fontWeight: 600, textTransform: "uppercase" }}>Budget</div><div style={{ color: "#f59e0b", fontSize: "1.5em", fontWeight: 800 }}>{fF(p.budget)}</div></div>
          <div style={{ textAlign: "right" }}><div style={{ color: "#64748b", fontSize: 11, fontWeight: 600, textTransform: "uppercase" }}>Dépensé</div><div style={{ color: pct > 90 ? "#ef4444" : "#e2e8f0", fontSize: "1.5em", fontWeight: 800 }}>{fF(p.spent)}</div></div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}><span style={{ color: "#64748b", fontSize: 11 }}>Consommation</span><span style={{ color: "#94a3b8", fontSize: 12, fontWeight: 600 }}>{pct}%</span></div>
        <Bar value={pct} h={6} />
      </div>
      <div style={{ background: "#111827", borderRadius: 10, padding: 16, marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}><span style={{ color: "#64748b", fontSize: 11, fontWeight: 600, textTransform: "uppercase" }}>Avancement</span><span style={{ color: "#e2e8f0", fontSize: "1.3em", fontWeight: 800 }}>{p.progress || 0}%</span></div>
        <Bar value={p.progress || 0} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 20px" }}><F label="Département" val={d.label} /><F label="Priorité" val={PR[p.priority]?.label} /><F label="Date début" val={p.start_date} /><F label="Deadline" val={p.deadline} /></div>
      <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
        <button onClick={() => onEdit(p)} style={{ flex: 1, padding: 12, background: "#f59e0b", color: "#0a0e17", border: "none", borderRadius: 8, fontWeight: 700, cursor: "pointer", fontSize: 14 }}>✏️ Modifier</button>
        <button onClick={() => { if (confirm("Supprimer ce projet ?")) onDelete(p.id); }} style={{ padding: "12px 16px", background: "#1e293b", color: "#ef4444", border: "1px solid #7f1d1d", borderRadius: 8, fontWeight: 600, cursor: "pointer", fontSize: 14 }}>🗑️</button>
        <button onClick={onClose} style={{ flex: 1, padding: 12, background: "#1e293b", color: "#94a3b8", border: "1px solid #334155", borderRadius: 8, fontWeight: 600, cursor: "pointer", fontSize: 14 }}>Fermer</button>
      </div>
    </div>
  </div>;
}

function Form({ project, onSave, onClose }) {
  const [f, setF] = useState(project || { name: "", client: "", department: "electricite", status: "planifie", progress: 0, budget: "", spent: 0, start_date: "", deadline: "", priority: "medium" });
  const set = (k, v) => setF(o => ({ ...o, [k]: v }));
  const submit = () => { if (!f.name) return; onSave({ ...f, budget: Number(f.budget) || 0, spent: Number(f.spent) || 0, progress: Number(f.progress) || 0 }); };
  const I = { width: "100%", padding: "10px 12px", background: "#111827", border: "1px solid #1f2937", borderRadius: 8, color: "#e2e8f0", fontSize: 14, outline: "none", boxSizing: "border-box" };
  const L = { color: "#64748b", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4, display: "block" };
  return <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 20 }}>
    <div onClick={e => e.stopPropagation()} style={{ background: "#0f172a", border: "1px solid #1f2937", borderRadius: 16, width: "100%", maxWidth: 560, maxHeight: "90vh", overflow: "auto", padding: 28 }}>
      <div style={{ fontSize: "1.3em", fontWeight: 800, color: "#f59e0b", marginBottom: 20 }}>{project ? "✏️ Modifier" : "➕ Nouveau projet"}</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <div style={{ gridColumn: "1/-1" }}><label style={L}>Nom *</label><input style={I} value={f.name} onChange={e => set("name", e.target.value)} placeholder="Ex: Teranga Tower R+22" /></div>
        <div><label style={L}>Client</label><input style={I} value={f.client} onChange={e => set("client", e.target.value)} /></div>
        <div><label style={L}>Budget (FCFA)</label><input style={I} type="number" value={f.budget} onChange={e => set("budget", e.target.value)} /></div>
        <div><label style={L}>Dépensé (FCFA)</label><input style={I} type="number" value={f.spent} onChange={e => set("spent", e.target.value)} /></div>
        <div><label style={L}>Département</label><select style={I} value={f.department} onChange={e => set("department", e.target.value)}><option value="electricite">Électricité</option><option value="eclairage">Éclairage</option><option value="energie">Énergie</option><option value="btb">BTB</option><option value="autre">Autre</option></select></div>
        <div><label style={L}>Statut</label><select style={I} value={f.status} onChange={e => set("status", e.target.value)}><option value="planifie">Planifié</option><option value="en_cours">En cours</option><option value="attente">En attente</option><option value="suspendu">Suspendu</option><option value="termine">Terminé</option></select></div>
        <div><label style={L}>Priorité</label><select style={I} value={f.priority} onChange={e => set("priority", e.target.value)}><option value="high">Haute</option><option value="medium">Moyenne</option><option value="low">Basse</option></select></div>
        <div><label style={L}>Avancement (%)</label><input style={I} type="number" min="0" max="100" value={f.progress} onChange={e => set("progress", e.target.value)} /></div>
        <div><label style={L}>Date début</label><input style={I} type="date" value={f.start_date || ""} onChange={e => set("start_date", e.target.value)} /></div>
        <div><label style={L}>Deadline</label><input style={I} type="date" value={f.deadline || ""} onChange={e => set("deadline", e.target.value)} /></div>
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
        <button onClick={submit} style={{ flex: 1, padding: 12, background: "#f59e0b", color: "#0a0e17", border: "none", borderRadius: 8, fontWeight: 700, cursor: "pointer", fontSize: 14 }}>{project ? "Sauvegarder" : "Créer"}</button>
        <button onClick={onClose} style={{ flex: 1, padding: 12, background: "#1e293b", color: "#94a3b8", border: "1px solid #334155", borderRadius: 8, fontWeight: 600, cursor: "pointer", fontSize: 14 }}>Annuler</button>
      </div>
    </div>
  </div>;
}

export default function App() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("tous");
  const [search, setSearch] = useState("");
  const [viewP, setViewP] = useState(null);
  const [editP, setEditP] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const data = await sb("projects?order=created_at.desc");
    if (data) { setProjects(data); setError(null); } else setError("Connexion Supabase échouée");
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  const handleSave = async (fd) => {
    if (editP) {
      const r = await sb(`projects?id=eq.${editP.id}`, { method: "PATCH", body: JSON.stringify(fd) });
      if (r) setProjects(p => p.map(x => x.id === editP.id ? { ...x, ...fd } : x));
    } else {
      const r = await sb("projects", { method: "POST", body: JSON.stringify(fd) });
      if (r?.[0]) setProjects(p => [r[0], ...p]);
    }
    setShowForm(false); setEditP(null);
  };
  const handleDelete = async (id) => {
    if (await sb(`projects?id=eq.${id}`, { method: "DELETE" })) { setProjects(p => p.filter(x => x.id !== id)); setViewP(null); }
  };

  const filtered = projects.filter(p => {
    const mf = filter === "tous" || p.status === filter;
    const ms = !search || p.name?.toLowerCase().includes(search.toLowerCase()) || p.client?.toLowerCase().includes(search.toLowerCase());
    return mf && ms;
  });

  const tBudget = projects.reduce((s, p) => s + (p.budget || 0), 0);
  const tSpent = projects.reduce((s, p) => s + (p.spent || 0), 0);
  const avgProg = projects.length ? Math.round(projects.reduce((s, p) => s + (p.progress || 0), 0) / projects.length) : 0;

  return <div style={{ minHeight: "100vh", background: "#0a0e17", color: "#e2e8f0", fontFamily: "'DM Sans','Segoe UI',sans-serif" }}>
    <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
    <div style={{ background: "linear-gradient(135deg,#0f172a,#1e3a5f 50%,#0f4c3a)", borderBottom: "3px solid #f59e0b", padding: "18px 24px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
      <div><div style={{ fontSize: "1.5em", fontWeight: 800, color: "#f59e0b" }}>⚡ Portail OG</div><div style={{ color: "#94a3b8", fontSize: 12, letterSpacing: 2, textTransform: "uppercase" }}>Dashboard Projets — Live Supabase</div></div>
      <div style={{ display: "flex", gap: 10 }}>
        <button onClick={load} style={{ background: "#1e293b", color: "#94a3b8", border: "1px solid #334155", borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>🔄</button>
        <button onClick={() => { setEditP(null); setShowForm(true); }} style={{ background: "#f59e0b", color: "#0a0e17", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14 }}>➕ Nouveau projet</button>
      </div>
    </div>
    <div style={{ maxWidth: 1200, margin: "0 auto", padding: "24px 16px" }}>
      <div style={{ display: "flex", gap: 14, marginBottom: 24, flexWrap: "wrap" }}>
        <Stat icon="📁" label="Projets" value={projects.length} />
        <Stat icon="🔨" label="En cours" value={projects.filter(p => p.status === "en_cours").length} accent="#3b82f6" />
        <Stat icon="💰" label="Budget total" value={`${fmt(tBudget)} F`} accent="#f59e0b" sub={<div style={{ color: "#64748b", fontSize: 12 }}>Dépensé : {fF(tSpent)} ({tBudget ? Math.round(tSpent / tBudget * 100) : 0}%)</div>} />
        <Stat icon="📊" label="Avancement" value={`${avgProg}%`} accent="#10b981" sub={<Bar value={avgProg} h={5} />} />
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap", alignItems: "center" }}>
        {[["tous", "Tous"], ["en_cours", "En cours"], ["planifie", "Planifié"], ["attente", "En attente"], ["termine", "Terminé"]].map(([k, l]) =>
          <button key={k} onClick={() => setFilter(k)} style={{ padding: "7px 14px", borderRadius: 8, border: filter === k ? "1px solid #f59e0b" : "1px solid #1f2937", background: filter === k ? "rgba(245,158,11,.12)" : "#111827", color: filter === k ? "#f59e0b" : "#94a3b8", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>{l}</button>
        )}
        <div style={{ flex: 1, minWidth: 180 }}><input placeholder="🔍 Rechercher..." value={search} onChange={e => setSearch(e.target.value)} style={{ width: "100%", padding: "8px 14px", background: "#111827", border: "1px solid #1f2937", borderRadius: 8, color: "#e2e8f0", fontSize: 13, outline: "none", boxSizing: "border-box" }} /></div>
      </div>
      {loading && <div style={{ textAlign: "center", padding: 40, color: "#64748b" }}>⏳ Chargement...</div>}
      {error && <div style={{ textAlign: "center", padding: 20, color: "#ef4444", background: "rgba(239,68,68,.08)", borderRadius: 8, marginBottom: 16 }}>⚠️ {error}</div>}
      {!loading && <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(320px,1fr))", gap: 16 }}>{filtered.map(p => <Card key={p.id} p={p} onClick={setViewP} />)}</div>}
      {!loading && !filtered.length && <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}><div style={{ fontSize: "2em", marginBottom: 8 }}>📂</div>Aucun projet trouvé</div>}
    </div>
    {viewP && <Detail p={viewP} onClose={() => setViewP(null)} onEdit={p => { setViewP(null); setEditP(p); setShowForm(true); }} onDelete={handleDelete} />}
    {showForm && <Form project={editP} onSave={handleSave} onClose={() => { setShowForm(false); setEditP(null); }} />}
  </div>;
}
