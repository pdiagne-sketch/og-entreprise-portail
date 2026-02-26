import { useState, useEffect, useCallback } from "react";

// ═══════════════════════════════════════════════════════
//  OG ENTREPRISE — PORTAIL CONNECTÉ À SUPABASE
//  Modules: RH · Projets · Finances
// ═══════════════════════════════════════════════════════

// ── SUPABASE CLIENT ──
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

let accessToken = "";

function getHeaders(extra = {}) {
  const h = {
    "Content-Type": "application/json",
    "apikey": SUPABASE_KEY,
  };
  if (accessToken) {
    h["Authorization"] = `Bearer ${accessToken}`;
  } else {
    h["Authorization"] = `Bearer ${SUPABASE_KEY}`;
  }
  return { ...h, ...extra };
}

async function sbFetch(path, opts = {}) {
  try {
    const url = `${SUPABASE_URL}${path}`;
    const res = await fetch(url, {
      method: opts.method || "GET",
      headers: getHeaders(opts.headers || {}),
      body: opts.body || undefined,
    });
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch { json = text; }
    if (!res.ok) {
      const msg = json?.message || json?.msg || json?.error_description || json?.error || res.statusText;
      throw new Error(msg);
    }
    return json;
  } catch (e) {
    if (e.message === "Failed to fetch") {
      throw new Error("Impossible de contacter le serveur. Vérifie ta connexion internet.");
    }
    throw e;
  }
}

// Auth helpers
async function signUp(email, password) {
  return sbFetch("/auth/v1/signup", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

async function signIn(email, password) {
  const data = await sbFetch("/auth/v1/token?grant_type=password", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  if (data.access_token) accessToken = data.access_token;
  return data;
}

async function signOut() {
  try {
    await sbFetch("/auth/v1/logout", { method: "POST" });
  } catch (e) {}
  accessToken = "";
}

// DB helpers
async function dbSelect(table, query = "") {
  return sbFetch(`/rest/v1/${table}?${query}`, {
    headers: { "Prefer": "return=representation" },
  });
}

async function dbInsert(table, data) {
  return sbFetch(`/rest/v1/${table}`, {
    method: "POST",
    headers: { "Prefer": "return=representation" },
    body: JSON.stringify(data),
  });
}

async function dbUpdate(table, id, data) {
  return sbFetch(`/rest/v1/${table}?id=eq.${id}`, {
    method: "PATCH",
    headers: { "Prefer": "return=representation" },
    body: JSON.stringify(data),
  });
}

async function dbDelete(table, id) {
  return sbFetch(`/rest/v1/${table}?id=eq.${id}`, { method: "DELETE" });
}

// ── CONSTANTS ──
const DEPTS = ["Électricité", "Aviculture", "Solaire", "Administration"];
const LEAVE_TYPES = ["Congé annuel", "Maladie", "Maternité/Paternité", "Sans solde", "Événement familial", "Formation"];

const C = {
  bg: "#0B0E11", sidebar: "#101418", card: "#161B22", cardAlt: "#1C2129",
  accent: "#D4952A", accentGlow: "#E8A83833", accentLight: "#F5CE6F",
  green: "#2DD4A0", greenBg: "#0D2E25", red: "#EF6461", redBg: "#2E1515",
  blue: "#5BA4F5", blueBg: "#152540", purple: "#A78BFA", purpleBg: "#1F1535",
  yellow: "#FBBF24", yellowBg: "#2E2A0D",
  text: "#E6EBF1", sub: "#8494A7", dim: "#4A5568",
  border: "#21272F", input: "#0D1117", hover: "#1E252D",
};

const FONT = "'Outfit', 'Segoe UI', system-ui, sans-serif";
const fmt = (n) => new Intl.NumberFormat("fr-SN").format(n);
const fmtDate = (d) => d ? new Date(d + "T00:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "—";
const calcDays = (s, e) => { const a = new Date(s), b = new Date(e); return Math.max(1, Math.ceil((b - a) / 864e5) + 1); };
const getInitials = (name) => name ? name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase() : "??";

// ── UI COMPONENTS ──
function Av({ initials, size = 36, color }) {
  const bgs = [C.accent, C.green, C.blue, C.red, C.purple, "#F472B6"];
  const bg = color || bgs[(initials || "A").charCodeAt(0) % bgs.length];
  return <div style={{ width: size, height: size, borderRadius: "50%", background: bg, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700, fontSize: size * 0.35, flexShrink: 0 }}>{initials}</div>;
}

function Badge({ children, color = "gray" }) {
  const map = { green: [C.greenBg, C.green], red: [C.redBg, C.red], yellow: [C.yellowBg, C.yellow], blue: [C.blueBg, C.blue], orange: ["#2E200D", C.accent], purple: [C.purpleBg, C.purple], gray: ["#222", C.sub] };
  const [bg, fg] = map[color] || map.gray;
  return <span style={{ display: "inline-block", padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 600, background: bg, color: fg }}>{children}</span>;
}

function Stat({ icon, label, value, sub, color }) {
  return (
    <div style={{ background: C.card, borderRadius: 14, padding: "18px 20px", border: `1px solid ${C.border}`, flex: "1 1 180px", minWidth: 160 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
        <span style={{ fontSize: 18 }}>{icon}</span>
        <span style={{ color: C.sub, fontSize: 12, fontWeight: 500 }}>{label}</span>
      </div>
      <div style={{ fontSize: 28, fontWeight: 800, color: color || C.text }}>{value}</div>
      {sub && <div style={{ color: C.dim, fontSize: 11, marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

function Btn({ children, v = "primary", disabled, ...p }) {
  const s = { primary: { bg: C.accent, fg: "#000", fw: 700 }, sec: { bg: C.border, fg: C.text, fw: 600 }, danger: { bg: C.redBg, fg: C.red, fw: 600 }, success: { bg: C.greenBg, fg: C.green, fw: 600 } };
  const st = s[v] || s.primary;
  return <button {...p} disabled={disabled} style={{ padding: "9px 18px", border: "none", borderRadius: 10, fontSize: 13, cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.5 : 1, background: st.bg, color: st.fg, fontWeight: st.fw, transition: "opacity 0.2s", ...(p.style || {}) }}>{children}</button>;
}

function Inp({ label, ...p }) {
  return (
    <div style={{ marginBottom: 14 }}>
      {label && <label style={{ display: "block", color: C.sub, fontSize: 11, fontWeight: 600, marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.04em" }}>{label}</label>}
      <input {...p} style={{ width: "100%", padding: "9px 12px", background: C.input, border: `1px solid ${C.border}`, borderRadius: 8, color: C.text, fontSize: 13, outline: "none", boxSizing: "border-box", ...(p.style || {}) }} />
    </div>
  );
}

function Sel({ label, options, ...p }) {
  return (
    <div style={{ marginBottom: 14 }}>
      {label && <label style={{ display: "block", color: C.sub, fontSize: 11, fontWeight: 600, marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.04em" }}>{label}</label>}
      <select {...p} style={{ width: "100%", padding: "9px 12px", background: C.input, border: `1px solid ${C.border}`, borderRadius: 8, color: C.text, fontSize: 13, outline: "none", boxSizing: "border-box", cursor: "pointer" }}>
        {options.map(o => typeof o === "object" ? <option key={o.value} value={o.value}>{o.label}</option> : <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}

function Modal({ children, onClose, title }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 2000, padding: 16, backdropFilter: "blur(6px)" }} onClick={onClose}>
      <div style={{ background: C.card, borderRadius: 18, padding: 28, maxWidth: 500, width: "100%", border: `1px solid ${C.border}`, maxHeight: "90vh", overflowY: "auto", animation: "modalIn 0.3s ease" }} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: C.text }}>{title}</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", color: C.sub, fontSize: 20, cursor: "pointer" }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ProgressBar({ value, color = C.accent, h = 6 }) {
  return (
    <div style={{ width: "100%", height: h, borderRadius: h / 2, background: C.border }}>
      <div style={{ height: "100%", borderRadius: h / 2, background: color, width: `${Math.min(100, value)}%`, transition: "width 0.6s ease" }} />
    </div>
  );
}

function Loading() {
  return <div style={{ display: "flex", justifyContent: "center", padding: 40, color: C.sub }}>
    <div style={{ animation: "spin 1s linear infinite", width: 28, height: 28, border: `3px solid ${C.border}`, borderTopColor: C.accent, borderRadius: "50%" }} />
  </div>;
}

function Toast({ message, type = "info", onClose }) {
  const colors = { success: C.green, error: C.red, info: C.blue };
  useEffect(() => { const t = setTimeout(onClose, 3500); return () => clearTimeout(t); }, [onClose]);
  return (
    <div style={{ position: "fixed", bottom: 24, right: 24, background: C.card, border: `1px solid ${colors[type] || C.border}`, borderRadius: 12, padding: "12px 20px", color: colors[type] || C.text, fontSize: 13, fontWeight: 600, zIndex: 3000, animation: "modalIn 0.3s ease", maxWidth: 350 }}>
      {message}
    </div>
  );
}

// ═══════════════════════════════════════════════════════
//  MAIN APP
// ═══════════════════════════════════════════════════════
export default function App() {
  // Auth state
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authMode, setAuthMode] = useState("login"); // login | signup
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // App state
  const [module, setModule] = useState("dashboard");
  const [subPage, setSubPage] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showModal, setShowModal] = useState(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);

  // Data
  const [employees, setEmployees] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [absences, setAbsences] = useState([]);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [transactions, setTransactions] = useState([]);

  // Forms
  const [newEmp, setNewEmp] = useState({ name: "", role: "", department: DEPTS[0], phone: "", start_date: "" });
  const [newLeave, setNewLeave] = useState({ employee_id: "", leave_type: LEAVE_TYPES[0], start_date: "", end_date: "", reason: "" });
  const [newAbsence, setNewAbsence] = useState({ employee_id: "", absence_date: "", absence_type: "Non justifiée", note: "" });
  const [newTx, setNewTx] = useState({ description: "", amount: "", transaction_type: "Sortie", category: "Matériel", project: "", transaction_date: "" });
  const [newProject, setNewProject] = useState({ name: "", client: "", department: DEPTS[0], budget: "", start_date: "", deadline: "", priority: "Moyenne" });
  const [filterDept, setFilterDept] = useState("Tous");
  const [search, setSearch] = useState("");

  // Signup extra fields
  const [signupName, setSignupName] = useState("");
  const [signupDept, setSignupDept] = useState(DEPTS[0]);

  const notify = (message, type = "success") => setToast({ message, type });

  // ── AUTH ──
  const handleAuth = async () => {
    setAuthLoading(true);
    setAuthError("");
    try {
      if (authMode === "signup") {
        const data = await signUp(email, password);
        if (data.access_token) {
          accessToken = data.access_token;
          // Create profile
          try {
            await dbInsert("profiles", {
              id: data.user.id,
              full_name: signupName,
              department: signupDept,
              role: "Employé",
              is_admin: false,
              access_modules: ["rh"],
            });
          } catch (e) { console.log("Profile creation note:", e); }
          setUser(data.user);
        } else {
          notify("Vérifie ton email pour confirmer ton compte", "info");
          setAuthMode("login");
        }
      } else {
        const data = await signIn(email, password);
        setUser(data.user);
      }
    } catch (e) {
      setAuthError(e.message === "Invalid login credentials" ? "Email ou mot de passe incorrect" : e.message || "Erreur de connexion");
    }
    setAuthLoading(false);
  };

  const handleLogout = async () => {
    await signOut();
    setUser(null);
    setProfile(null);
  };

  // ── DATA LOADING ──
  const loadAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [emp, lv, abs, proj, tsk, tx] = await Promise.all([
        dbSelect("employees", "order=name.asc").catch(() => []),
        dbSelect("leave_requests", "order=request_date.desc").catch(() => []),
        dbSelect("absences", "order=absence_date.desc").catch(() => []),
        dbSelect("projects", "order=created_at.desc").catch(() => []),
        dbSelect("tasks", "order=created_at.asc").catch(() => []),
        dbSelect("transactions", "order=transaction_date.desc").catch(() => []),
      ]);
      setEmployees(emp || []);
      setLeaves(lv || []);
      setAbsences(abs || []);
      setProjects(proj || []);
      setTasks(tsk || []);
      setTransactions(tx || []);

      // Load profile
      try {
        const p = await dbSelect("profiles", `id=eq.${user.id}`);
        if (p && p.length > 0) setProfile(p[0]);
      } catch (e) { console.log("Profile load note:", e); }
    } catch (e) {
      console.error("Load error:", e);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => { loadAll(); }, [loadAll]);

  const isAdmin = profile?.is_admin ?? true; // Default admin if no profile yet
  const userName = profile?.full_name || user?.email?.split("@")[0] || "Utilisateur";

  // ── CRUD OPERATIONS ──
  const addEmployee = async () => {
    if (!newEmp.name || !newEmp.role) return;
    try {
      await dbInsert("employees", { ...newEmp, status: "Actif", leave_balance: 18 });
      notify("Employé ajouté !");
      setNewEmp({ name: "", role: "", department: DEPTS[0], phone: "", start_date: "" });
      setShowModal(null);
      loadAll();
    } catch (e) { notify(e.message, "error"); }
  };

  const addLeave = async () => {
    if (!newLeave.employee_id || !newLeave.start_date || !newLeave.end_date) return;
    try {
      const days = calcDays(newLeave.start_date, newLeave.end_date);
      await dbInsert("leave_requests", { ...newLeave, days, status: "En attente", request_date: new Date().toISOString().split("T")[0] });
      notify("Demande de congé soumise !");
      setNewLeave({ employee_id: "", leave_type: LEAVE_TYPES[0], start_date: "", end_date: "", reason: "" });
      setShowModal(null);
      loadAll();
    } catch (e) { notify(e.message, "error"); }
  };

  const updateLeaveStatus = async (id, status) => {
    try {
      await dbUpdate("leave_requests", id, { status, approved_by: user.id });
      notify(`Congé ${status.toLowerCase()} !`);
      loadAll();
    } catch (e) { notify(e.message, "error"); }
  };

  const addAbsenceEntry = async () => {
    if (!newAbsence.employee_id || !newAbsence.absence_date) return;
    try {
      await dbInsert("absences", { ...newAbsence, recorded_by: user.id });
      notify("Absence enregistrée !");
      setNewAbsence({ employee_id: "", absence_date: "", absence_type: "Non justifiée", note: "" });
      setShowModal(null);
      loadAll();
    } catch (e) { notify(e.message, "error"); }
  };

  const addProject = async () => {
    if (!newProject.name) return;
    try {
      await dbInsert("projects", { ...newProject, budget: parseInt(newProject.budget) || 0, spent: 0, progress: 0, status: "Planifié" });
      notify("Projet créé !");
      setNewProject({ name: "", client: "", department: DEPTS[0], budget: "", start_date: "", deadline: "", priority: "Moyenne" });
      setShowModal(null);
      loadAll();
    } catch (e) { notify(e.message, "error"); }
  };

  const addTransaction = async () => {
    if (!newTx.description || !newTx.amount) return;
    try {
      const amt = newTx.transaction_type === "Sortie" ? -Math.abs(parseInt(newTx.amount)) : Math.abs(parseInt(newTx.amount));
      await dbInsert("transactions", {
        ...newTx, amount: amt,
        transaction_date: newTx.transaction_date || new Date().toISOString().split("T")[0],
        recorded_by: user.id,
      });
      notify("Transaction enregistrée !");
      setNewTx({ description: "", amount: "", transaction_type: "Sortie", category: "Matériel", project: "", transaction_date: "" });
      setShowModal(null);
      loadAll();
    } catch (e) { notify(e.message, "error"); }
  };

  // ── HELPERS ──
  const getEmpName = (id) => employees.find(e => e.id === id)?.name || "—";
  const getEmpInitials = (id) => getInitials(employees.find(e => e.id === id)?.name);
  const getProjectTasks = (pid) => tasks.filter(t => t.project_id === pid);
  const nav = (mod, sub) => { setModule(mod); setSubPage(sub || "overview"); setSelectedProject(null); };

  // Computed
  const totalRevenue = transactions.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const totalExpenses = transactions.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
  const balance = totalRevenue - totalExpenses;
  const pendingLeaves = leaves.filter(l => l.status === "En attente").length;

  // ── LOGIN SCREEN ──
  if (!user) {
    return (
      <div style={{ minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT }}>
        <style>{`@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&display=swap');
          @keyframes fadeUp { from { opacity:0; transform:translateY(30px); } to { opacity:1; transform:translateY(0); } }
          @keyframes glow { 0%,100% { box-shadow:0 0 30px ${C.accentGlow}; } 50% { box-shadow:0 0 60px ${C.accentGlow}; } }
        `}</style>
        <div style={{ animation: "fadeUp 0.6s ease", maxWidth: 400, width: "100%", padding: 20 }}>
          <div style={{ textAlign: "center", marginBottom: 36 }}>
            <div style={{ width: 72, height: 72, borderRadius: 20, background: `linear-gradient(135deg, ${C.accent}, #A06B10)`, display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 28, color: "#000", marginBottom: 16, animation: "glow 3s ease infinite" }}>OG</div>
            <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, color: C.text, letterSpacing: "-0.02em" }}>OG Entreprise</h1>
            <p style={{ color: C.sub, fontSize: 13, marginTop: 4 }}>Portail de gestion unifié</p>
          </div>
          <div style={{ background: C.card, borderRadius: 18, padding: 28, border: `1px solid ${C.border}` }}>
            <div style={{ display: "flex", gap: 4, marginBottom: 20 }}>
              <button onClick={() => { setAuthMode("login"); setAuthError(""); }} style={{ flex: 1, padding: "8px 0", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600, background: authMode === "login" ? C.accent : "transparent", color: authMode === "login" ? "#000" : C.sub }}>Connexion</button>
              <button onClick={() => { setAuthMode("signup"); setAuthError(""); }} style={{ flex: 1, padding: "8px 0", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600, background: authMode === "signup" ? C.accent : "transparent", color: authMode === "signup" ? "#000" : C.sub }}>Créer un compte</button>
            </div>
            {authMode === "signup" && (
              <>
                <Inp label="Nom complet" placeholder="ex: Papa Alioune Diagne" value={signupName} onChange={e => setSignupName(e.target.value)} />
                <Sel label="Département" options={DEPTS} value={signupDept} onChange={e => setSignupDept(e.target.value)} />
              </>
            )}
            <Inp label="Email" type="email" placeholder="papis@ogentreprise.sn" value={email} onChange={e => setEmail(e.target.value)} onKeyDown={e => e.key === "Enter" && handleAuth()} />
            <Inp label="Mot de passe" type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === "Enter" && handleAuth()} />
            {authError && <div style={{ color: C.red, fontSize: 12, marginBottom: 10, padding: "8px 12px", background: C.redBg, borderRadius: 8 }}>{authError}</div>}
            <Btn onClick={handleAuth} disabled={authLoading} style={{ width: "100%", padding: 12, fontSize: 14, marginTop: 4 }}>
              {authLoading ? "Chargement..." : authMode === "login" ? "Se connecter" : "Créer mon compte"}
            </Btn>
          </div>
          <div style={{ textAlign: "center", marginTop: 14, fontSize: 11, color: C.dim }}>
            Sécurisé par Supabase — Données chiffrées
          </div>
        </div>
      </div>
    );
  }

  // ── MAIN APP ──
  const MODULES = [
    { id: "dashboard", icon: "◈", label: "Tableau de bord", always: true },
    { id: "rh", icon: "◉", label: "Ressources Humaines", sub: [
      { id: "rh-employees", label: "Employés" }, { id: "rh-leaves", label: "Congés" }, { id: "rh-absences", label: "Absences" },
    ]},
    { id: "projets", icon: "◐", label: "Gestion de Projets", sub: [
      { id: "proj-list", label: "Projets" },
    ]},
    { id: "finances", icon: "◑", label: "Gestion Financière", sub: [
      { id: "fin-overview", label: "Vue d'ensemble" }, { id: "fin-transactions", label: "Transactions" },
    ]},
  ];

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: C.bg, fontFamily: FONT, color: C.text }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&display=swap');
        @keyframes modalIn { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
        @keyframes fadeIn { from { opacity:0; } to { opacity:1; } }
        @keyframes spin { from { transform:rotate(0deg); } to { transform:rotate(360deg); } }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 5px; } ::-webkit-scrollbar-track { background: ${C.bg}; } ::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 3px; }
      `}</style>

      {/* ── SIDEBAR ── */}
      <div style={{ width: sidebarOpen ? 250 : 64, background: C.sidebar, borderRight: `1px solid ${C.border}`, display: "flex", flexDirection: "column", transition: "width 0.3s", flexShrink: 0, position: "sticky", top: 0, height: "100vh", overflowY: "auto", overflowX: "hidden" }}>
        <div style={{ padding: sidebarOpen ? "18px 18px 12px" : "18px 12px 12px", display: "flex", alignItems: "center", gap: 12, borderBottom: `1px solid ${C.border}` }}>
          <div style={{ width: 38, height: 38, borderRadius: 11, background: `linear-gradient(135deg, ${C.accent}, #A06B10)`, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 15, color: "#000", flexShrink: 0, cursor: "pointer" }} onClick={() => setSidebarOpen(!sidebarOpen)}>OG</div>
          {sidebarOpen && <div><div style={{ fontWeight: 700, fontSize: 14 }}>OG Entreprise</div><div style={{ fontSize: 10, color: C.sub }}>Portail unifié</div></div>}
        </div>

        <div style={{ flex: 1, padding: "12px 8px" }}>
          {MODULES.map(m => {
            const active = module === m.id || (m.sub && m.sub.some(s => subPage === s.id));
            return (
              <div key={m.id}>
                <button onClick={() => nav(m.id)} style={{
                  width: "100%", padding: sidebarOpen ? "10px 12px" : "10px 0", borderRadius: 10, border: "none",
                  cursor: "pointer", fontSize: 13, fontWeight: 600, transition: "all 0.2s", textAlign: sidebarOpen ? "left" : "center",
                  background: active ? C.accentGlow : "transparent", color: active ? C.accent : C.sub,
                  display: "flex", alignItems: "center", gap: 10, marginBottom: 2,
                }}>
                  <span style={{ fontSize: 16, flexShrink: 0 }}>{m.icon}</span>
                  {sidebarOpen && m.label}
                </button>
                {sidebarOpen && active && m.sub && (
                  <div style={{ marginLeft: 28, marginBottom: 6 }}>
                    {m.sub.map(s => (
                      <button key={s.id} onClick={() => { setModule(m.id); setSubPage(s.id); setSelectedProject(null); }} style={{
                        display: "block", width: "100%", padding: "6px 10px", borderRadius: 6, border: "none", cursor: "pointer",
                        fontSize: 12, fontWeight: 500, textAlign: "left", marginBottom: 1,
                        background: subPage === s.id ? C.hover : "transparent", color: subPage === s.id ? C.text : C.dim,
                      }}>{s.label}</button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div style={{ padding: sidebarOpen ? "12px 14px" : "12px 8px", borderTop: `1px solid ${C.border}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <Av initials={getInitials(userName)} size={sidebarOpen ? 34 : 30} color={C.accent} />
            {sidebarOpen && <div><div style={{ fontWeight: 600, fontSize: 13 }}>{userName}</div><div style={{ fontSize: 10, color: C.sub }}>{user.email}</div></div>}
          </div>
          {sidebarOpen && <button onClick={handleLogout} style={{ width: "100%", padding: "7px 0", background: C.hover, border: `1px solid ${C.border}`, borderRadius: 8, color: C.sub, fontSize: 12, cursor: "pointer" }}>Déconnexion</button>}
        </div>
      </div>

      {/* ── MAIN ── */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ padding: "14px 24px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", background: C.sidebar, position: "sticky", top: 0, zIndex: 100 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
              {module === "dashboard" ? "Tableau de bord" : module === "rh" ? "Ressources Humaines" : module === "projets" ? "Gestion de Projets" : "Gestion Financière"}
            </h2>
            <div style={{ fontSize: 11, color: C.sub }}>Bienvenue, {userName}</div>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {pendingLeaves > 0 && <Badge color="yellow">{pendingLeaves} congé(s) en attente</Badge>}
            <button onClick={loadAll} style={{ background: C.hover, border: `1px solid ${C.border}`, borderRadius: 8, padding: "6px 12px", color: C.sub, fontSize: 11, cursor: "pointer" }}>↻ Actualiser</button>
          </div>
        </div>

        <div style={{ padding: "20px 24px", animation: "fadeIn 0.3s", maxWidth: 1100 }}>
          {loading ? <Loading /> : (
            <>
              {/* ═══ DASHBOARD ═══ */}
              {module === "dashboard" && (
                <div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 14, marginBottom: 24 }}>
                    <Stat icon="👥" label="Employés" value={employees.length} sub={`${DEPTS.length} départements`} color={C.blue} />
                    <Stat icon="📋" label="Projets actifs" value={projects.filter(p => p.status === "En cours").length} sub={`${projects.length} total`} color={C.accent} />
                    <Stat icon="💰" label="Solde trésorerie" value={`${fmt(balance)} F`} color={balance >= 0 ? C.green : C.red} />
                    <Stat icon="⏳" label="Congés en attente" value={pendingLeaves} color={C.yellow} />
                  </div>

                  {projects.length > 0 && (
                    <div style={{ background: C.card, borderRadius: 14, padding: 22, border: `1px solid ${C.border}`, marginBottom: 18 }}>
                      <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 700 }}>Projets</h3>
                      {projects.slice(0, 5).map(p => (
                        <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "10px 0", borderBottom: `1px solid ${C.border}` }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 600, fontSize: 13 }}>{p.name}</div>
                            <div style={{ fontSize: 11, color: C.sub }}>{p.client} · Échéance {fmtDate(p.deadline)}</div>
                          </div>
                          <div style={{ width: 120 }}><ProgressBar value={p.progress || 0} color={p.progress > 60 ? C.green : p.progress > 30 ? C.accent : C.red} /></div>
                          <span style={{ fontSize: 13, fontWeight: 700, color: C.accent, minWidth: 40, textAlign: "right" }}>{p.progress || 0}%</span>
                        </div>
                      ))}
                      {projects.length === 0 && <div style={{ color: C.dim, fontSize: 13 }}>Aucun projet. Commencez par en créer un !</div>}
                    </div>
                  )}

                  {transactions.length > 0 && (
                    <div style={{ background: C.card, borderRadius: 14, padding: 22, border: `1px solid ${C.border}` }}>
                      <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 700 }}>Dernières transactions</h3>
                      {transactions.slice(0, 5).map(t => (
                        <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 0", borderBottom: `1px solid ${C.border}` }}>
                          <div style={{ width: 32, height: 32, borderRadius: 8, background: t.amount > 0 ? C.greenBg : C.redBg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>{t.amount > 0 ? "↗" : "↙"}</div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 600, fontSize: 12 }}>{t.description}</div>
                            <div style={{ fontSize: 10, color: C.dim }}>{fmtDate(t.transaction_date)}</div>
                          </div>
                          <span style={{ fontWeight: 700, fontSize: 13, color: t.amount > 0 ? C.green : C.red }}>{t.amount > 0 ? "+" : ""}{fmt(t.amount)} F</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {employees.length === 0 && projects.length === 0 && transactions.length === 0 && (
                    <div style={{ background: C.card, borderRadius: 14, padding: 40, border: `1px solid ${C.border}`, textAlign: "center" }}>
                      <div style={{ fontSize: 40, marginBottom: 16 }}>🚀</div>
                      <h3 style={{ margin: "0 0 8px", fontWeight: 700 }}>Bienvenue sur le Portail OG Entreprise !</h3>
                      <p style={{ color: C.sub, fontSize: 13, marginBottom: 20 }}>Commence par ajouter tes employés, tes projets et tes premières transactions.</p>
                      <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
                        <Btn onClick={() => { nav("rh", "rh-employees"); setTimeout(() => setShowModal("addEmp"), 100); }}>+ Ajouter un employé</Btn>
                        <Btn v="sec" onClick={() => { nav("projets", "proj-list"); setTimeout(() => setShowModal("addProject"), 100); }}>+ Créer un projet</Btn>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ═══ RH ═══ */}
              {module === "rh" && (
                <div>
                  {(subPage === "overview" || subPage === "rh-employees") && (
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          <input placeholder="Rechercher..." value={search} onChange={e => setSearch(e.target.value)} style={{ padding: "8px 14px", background: C.input, border: `1px solid ${C.border}`, borderRadius: 8, color: C.text, fontSize: 12, outline: "none", width: 200 }} />
                          <select value={filterDept} onChange={e => setFilterDept(e.target.value)} style={{ padding: "8px 12px", background: C.input, border: `1px solid ${C.border}`, borderRadius: 8, color: C.text, fontSize: 12, cursor: "pointer" }}>
                            <option value="Tous">Tous</option>
                            {DEPTS.map(d => <option key={d}>{d}</option>)}
                          </select>
                        </div>
                        <Btn onClick={() => setShowModal("addEmp")}>+ Employé</Btn>
                      </div>
                      {employees.length === 0 ? (
                        <div style={{ background: C.card, borderRadius: 14, padding: 30, border: `1px solid ${C.border}`, textAlign: "center", color: C.sub }}>
                          Aucun employé enregistré. Clique sur "+ Employé" pour commencer.
                        </div>
                      ) : (
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12 }}>
                          {employees.filter(e => (filterDept === "Tous" || e.department === filterDept) && (!search || e.name.toLowerCase().includes(search.toLowerCase()))).map(e => (
                            <div key={e.id} style={{ background: C.card, borderRadius: 14, padding: 18, border: `1px solid ${C.border}`, transition: "border 0.2s" }} onMouseEnter={ev => ev.currentTarget.style.borderColor = C.accent} onMouseLeave={ev => ev.currentTarget.style.borderColor = C.border}>
                              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
                                <Av initials={getInitials(e.name)} size={40} />
                                <div><div style={{ fontWeight: 700, fontSize: 14 }}>{e.name}</div><div style={{ color: C.sub, fontSize: 11 }}>{e.role}</div></div>
                              </div>
                              <div style={{ display: "flex", gap: 6, marginBottom: 8 }}><Badge color="orange">{e.department}</Badge><Badge color="green">{e.status}</Badge></div>
                              <div style={{ fontSize: 11, color: C.dim }}>📞 {e.phone || "—"} · Solde congés: <span style={{ color: C.green, fontWeight: 700 }}>{e.leave_balance || 18}j</span></div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {subPage === "rh-leaves" && (
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Gestion des congés</h3>
                        <Btn onClick={() => setShowModal("addLeave")}>+ Demande</Btn>
                      </div>
                      {leaves.length === 0 ? (
                        <div style={{ background: C.card, borderRadius: 14, padding: 30, border: `1px solid ${C.border}`, textAlign: "center", color: C.sub }}>Aucune demande de congé.</div>
                      ) : (
                        <div style={{ background: C.card, borderRadius: 14, border: `1px solid ${C.border}`, overflow: "hidden" }}>
                          <div style={{ overflowX: "auto" }}>
                            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                              <thead><tr style={{ borderBottom: `2px solid ${C.border}` }}>
                                {["Employé", "Type", "Période", "Jours", "Statut", "Actions"].map(h => <th key={h} style={{ padding: "12px 14px", textAlign: "left", color: C.sub, fontSize: 10, fontWeight: 700, textTransform: "uppercase" }}>{h}</th>)}
                              </tr></thead>
                              <tbody>
                                {leaves.map(l => (
                                  <tr key={l.id} style={{ borderBottom: `1px solid ${C.border}` }}>
                                    <td style={{ padding: "10px 14px" }}><div style={{ display: "flex", alignItems: "center", gap: 8 }}><Av initials={getEmpInitials(l.employee_id)} size={28} /><span style={{ fontWeight: 600 }}>{getEmpName(l.employee_id)}</span></div></td>
                                    <td style={{ padding: "10px 14px", color: C.sub }}>{l.leave_type}</td>
                                    <td style={{ padding: "10px 14px", color: C.sub, fontSize: 11 }}>{fmtDate(l.start_date)} → {fmtDate(l.end_date)}</td>
                                    <td style={{ padding: "10px 14px", fontWeight: 700, color: C.accent }}>{l.days}</td>
                                    <td style={{ padding: "10px 14px" }}><Badge color={l.status === "Approuvé" ? "green" : l.status === "Refusé" ? "red" : "yellow"}>{l.status}</Badge></td>
                                    <td style={{ padding: "10px 14px" }}>
                                      {l.status === "En attente" && isAdmin && (
                                        <div style={{ display: "flex", gap: 4 }}>
                                          <Btn v="success" onClick={() => updateLeaveStatus(l.id, "Approuvé")} style={{ padding: "5px 10px", fontSize: 10 }}>✓</Btn>
                                          <Btn v="danger" onClick={() => updateLeaveStatus(l.id, "Refusé")} style={{ padding: "5px 10px", fontSize: 10 }}>✗</Btn>
                                        </div>
                                      )}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {subPage === "rh-absences" && (
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Suivi des absences</h3>
                        <Btn onClick={() => setShowModal("addAbsence")}>+ Absence</Btn>
                      </div>
                      <div style={{ display: "flex", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
                        <Stat icon="📊" label="Total" value={absences.length} color={C.blue} />
                        <Stat icon="⚠️" label="Non justifiées" value={absences.filter(a => a.absence_type === "Non justifiée").length} color={C.red} />
                        <Stat icon="✅" label="Justifiées" value={absences.filter(a => a.absence_type === "Justifiée").length} color={C.green} />
                      </div>
                      {absences.length === 0 ? (
                        <div style={{ background: C.card, borderRadius: 14, padding: 30, border: `1px solid ${C.border}`, textAlign: "center", color: C.sub }}>Aucune absence enregistrée.</div>
                      ) : (
                        <div style={{ background: C.card, borderRadius: 14, border: `1px solid ${C.border}`, overflow: "hidden" }}>
                          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                            <thead><tr style={{ borderBottom: `2px solid ${C.border}` }}>
                              {["Employé", "Date", "Type", "Note"].map(h => <th key={h} style={{ padding: "12px 14px", textAlign: "left", color: C.sub, fontSize: 10, fontWeight: 700, textTransform: "uppercase" }}>{h}</th>)}
                            </tr></thead>
                            <tbody>
                              {absences.map(a => (
                                <tr key={a.id} style={{ borderBottom: `1px solid ${C.border}` }}>
                                  <td style={{ padding: "10px 14px" }}><div style={{ display: "flex", alignItems: "center", gap: 8 }}><Av initials={getEmpInitials(a.employee_id)} size={28} /><span style={{ fontWeight: 600 }}>{getEmpName(a.employee_id)}</span></div></td>
                                  <td style={{ padding: "10px 14px", color: C.sub }}>{fmtDate(a.absence_date)}</td>
                                  <td style={{ padding: "10px 14px" }}><Badge color={a.absence_type === "Non justifiée" ? "red" : "green"}>{a.absence_type}</Badge></td>
                                  <td style={{ padding: "10px 14px", color: C.dim }}>{a.note}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* ═══ PROJECTS ═══ */}
              {module === "projets" && (
                <div>
                  {!selectedProject ? (
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Projets</h3>
                        <Btn onClick={() => setShowModal("addProject")}>+ Projet</Btn>
                      </div>
                      {projects.length === 0 ? (
                        <div style={{ background: C.card, borderRadius: 14, padding: 30, border: `1px solid ${C.border}`, textAlign: "center", color: C.sub }}>Aucun projet. Crée ton premier projet !</div>
                      ) : (
                        <div style={{ display: "grid", gap: 14 }}>
                          {projects.map(p => (
                            <div key={p.id} onClick={() => setSelectedProject(p.id)} style={{ background: C.card, borderRadius: 14, padding: 22, border: `1px solid ${C.border}`, cursor: "pointer", transition: "all 0.2s" }} onMouseEnter={e => { e.currentTarget.style.borderColor = C.accent; }} onMouseLeave={e => { e.currentTarget.style.borderColor = C.border; }}>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
                                <div>
                                  <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{p.name}</div>
                                  <div style={{ fontSize: 12, color: C.sub }}>Client: {p.client || "—"}</div>
                                </div>
                                <div style={{ display: "flex", gap: 6 }}>
                                  <Badge color={p.status === "En cours" ? "blue" : p.status === "Terminé" ? "green" : "yellow"}>{p.status}</Badge>
                                  <Badge color={p.priority === "Haute" ? "red" : "orange"}>{p.priority}</Badge>
                                </div>
                              </div>
                              <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 10 }}>
                                <div style={{ flex: 1 }}><ProgressBar value={p.progress || 0} h={8} /></div>
                                <span style={{ fontWeight: 800, fontSize: 16, color: C.accent }}>{p.progress || 0}%</span>
                              </div>
                              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: C.sub, flexWrap: "wrap", gap: 6 }}>
                                <span>Budget: <span style={{ color: C.text, fontWeight: 600 }}>{fmt(p.budget || 0)} F</span></span>
                                <span>Dépensé: <span style={{ color: C.accent, fontWeight: 600 }}>{fmt(p.spent || 0)} F</span></span>
                                <span>Échéance: {fmtDate(p.deadline)}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div>
                      {(() => {
                        const p = projects.find(x => x.id === selectedProject);
                        if (!p) return null;
                        const pTasks = getProjectTasks(p.id);
                        const done = pTasks.filter(t => t.status === "Terminé").length;
                        return (
                          <div>
                            <button onClick={() => setSelectedProject(null)} style={{ background: "none", border: "none", color: C.sub, fontSize: 13, cursor: "pointer", marginBottom: 14, padding: 0 }}>← Retour aux projets</button>
                            <div style={{ background: C.card, borderRadius: 14, padding: 24, border: `1px solid ${C.border}`, marginBottom: 18 }}>
                              <h3 style={{ margin: "0 0 6px", fontSize: 18, fontWeight: 800 }}>{p.name}</h3>
                              <div style={{ fontSize: 12, color: C.sub, marginBottom: 16 }}>Client: {p.client || "—"} · {p.department}</div>
                              <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
                                <Stat icon="📊" label="Progression" value={`${p.progress || 0}%`} color={C.accent} />
                                <Stat icon="💰" label="Budget" value={`${fmt(p.budget || 0)} F`} color={C.blue} />
                                <Stat icon="💸" label="Dépensé" value={`${fmt(p.spent || 0)} F`} color={C.green} />
                                <Stat icon="✅" label="Tâches" value={`${done}/${pTasks.length}`} color={C.green} />
                              </div>
                              <ProgressBar value={p.progress || 0} h={10} />
                            </div>
                            {pTasks.length > 0 && (
                              <div style={{ background: C.card, borderRadius: 14, padding: 22, border: `1px solid ${C.border}` }}>
                                <h4 style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 700 }}>Tâches</h4>
                                {pTasks.map(t => (
                                  <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: `1px solid ${C.border}` }}>
                                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: t.status === "Terminé" ? C.green : t.status === "En cours" ? C.accent : C.dim, flexShrink: 0 }} />
                                    <div style={{ flex: 1 }}><div style={{ fontWeight: 600, fontSize: 13 }}>{t.name}</div></div>
                                    <Badge color={t.status === "Terminé" ? "green" : t.status === "En cours" ? "orange" : "gray"}>{t.status}</Badge>
                                    <div style={{ width: 80 }}><ProgressBar value={t.progress || 0} /></div>
                                    <span style={{ fontSize: 12, fontWeight: 700, color: C.accent, minWidth: 35, textAlign: "right" }}>{t.progress || 0}%</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              )}

              {/* ═══ FINANCES ═══ */}
              {module === "finances" && (
                <div>
                  {(subPage === "overview" || subPage === "fin-overview") && (
                    <div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 14, marginBottom: 20 }}>
                        <Stat icon="📈" label="Revenus" value={`${fmt(totalRevenue)} F`} color={C.green} />
                        <Stat icon="📉" label="Dépenses" value={`${fmt(totalExpenses)} F`} color={C.red} />
                        <Stat icon="💰" label="Solde" value={`${fmt(balance)} F`} color={balance >= 0 ? C.green : C.red} />
                        <Stat icon="📋" label="Transactions" value={transactions.length} color={C.blue} />
                      </div>
                      {transactions.length > 0 && (
                        <div style={{ background: C.card, borderRadius: 14, padding: 22, border: `1px solid ${C.border}` }}>
                          <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 700 }}>Dépenses par catégorie</h3>
                          {(() => {
                            const cats = {};
                            transactions.filter(t => t.amount < 0).forEach(t => { cats[t.category || "Autre"] = (cats[t.category || "Autre"] || 0) + Math.abs(t.amount); });
                            const max = Math.max(...Object.values(cats), 1);
                            return Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([cat, amt]) => (
                              <div key={cat} style={{ marginBottom: 12 }}>
                                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                                  <span style={{ fontWeight: 600 }}>{cat}</span>
                                  <span style={{ color: C.accent, fontWeight: 700 }}>{fmt(amt)} F</span>
                                </div>
                                <ProgressBar value={(amt / max) * 100} h={6} />
                              </div>
                            ));
                          })()}
                        </div>
                      )}
                    </div>
                  )}

                  {subPage === "fin-transactions" && (
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Transactions</h3>
                        <Btn onClick={() => setShowModal("addTx")}>+ Transaction</Btn>
                      </div>
                      {transactions.length === 0 ? (
                        <div style={{ background: C.card, borderRadius: 14, padding: 30, border: `1px solid ${C.border}`, textAlign: "center", color: C.sub }}>Aucune transaction.</div>
                      ) : (
                        <div style={{ background: C.card, borderRadius: 14, border: `1px solid ${C.border}`, overflow: "hidden" }}>
                          <div style={{ overflowX: "auto" }}>
                            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                              <thead><tr style={{ borderBottom: `2px solid ${C.border}` }}>
                                {["Date", "Description", "Catégorie", "Montant"].map(h => <th key={h} style={{ padding: "12px 14px", textAlign: "left", color: C.sub, fontSize: 10, fontWeight: 700, textTransform: "uppercase" }}>{h}</th>)}
                              </tr></thead>
                              <tbody>
                                {transactions.map(t => (
                                  <tr key={t.id} style={{ borderBottom: `1px solid ${C.border}` }}>
                                    <td style={{ padding: "10px 14px", color: C.sub }}>{fmtDate(t.transaction_date)}</td>
                                    <td style={{ padding: "10px 14px", fontWeight: 600 }}>{t.description}</td>
                                    <td style={{ padding: "10px 14px" }}><Badge color="blue">{t.category || "—"}</Badge></td>
                                    <td style={{ padding: "10px 14px", fontWeight: 700, color: t.amount > 0 ? C.green : C.red }}>
                                      {t.amount > 0 ? "+" : ""}{fmt(t.amount)} F
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ═══ MODALS ═══ */}
      {showModal === "addEmp" && (
        <Modal title="Nouvel employé" onClose={() => setShowModal(null)}>
          <Inp label="Nom complet" placeholder="ex: Moussa Diop" value={newEmp.name} onChange={e => setNewEmp({ ...newEmp, name: e.target.value })} />
          <Inp label="Poste" placeholder="ex: Électricien" value={newEmp.role} onChange={e => setNewEmp({ ...newEmp, role: e.target.value })} />
          <Sel label="Département" options={DEPTS} value={newEmp.department} onChange={e => setNewEmp({ ...newEmp, department: e.target.value })} />
          <Inp label="Téléphone" placeholder="77 xxx xx xx" value={newEmp.phone} onChange={e => setNewEmp({ ...newEmp, phone: e.target.value })} />
          <Inp label="Date d'embauche" type="date" value={newEmp.start_date} onChange={e => setNewEmp({ ...newEmp, start_date: e.target.value })} />
          <div style={{ display: "flex", gap: 8, marginTop: 6 }}><Btn onClick={addEmployee}>Ajouter</Btn><Btn v="sec" onClick={() => setShowModal(null)}>Annuler</Btn></div>
        </Modal>
      )}

      {showModal === "addLeave" && (
        <Modal title="Demande de congé" onClose={() => setShowModal(null)}>
          <Sel label="Employé" options={[{ value: "", label: "Choisir..." }, ...employees.map(e => ({ value: e.id, label: e.name }))]} value={newLeave.employee_id} onChange={e => setNewLeave({ ...newLeave, employee_id: e.target.value })} />
          <Sel label="Type" options={LEAVE_TYPES} value={newLeave.leave_type} onChange={e => setNewLeave({ ...newLeave, leave_type: e.target.value })} />
          <div style={{ display: "flex", gap: 10 }}>
            <div style={{ flex: 1 }}><Inp label="Début" type="date" value={newLeave.start_date} onChange={e => setNewLeave({ ...newLeave, start_date: e.target.value })} /></div>
            <div style={{ flex: 1 }}><Inp label="Fin" type="date" value={newLeave.end_date} onChange={e => setNewLeave({ ...newLeave, end_date: e.target.value })} /></div>
          </div>
          {newLeave.start_date && newLeave.end_date && <div style={{ color: C.accent, fontSize: 12, fontWeight: 600, marginBottom: 10 }}>Durée: {calcDays(newLeave.start_date, newLeave.end_date)} jour(s)</div>}
          <Inp label="Motif" placeholder="Raison" value={newLeave.reason} onChange={e => setNewLeave({ ...newLeave, reason: e.target.value })} />
          <div style={{ display: "flex", gap: 8, marginTop: 6 }}><Btn onClick={addLeave}>Soumettre</Btn><Btn v="sec" onClick={() => setShowModal(null)}>Annuler</Btn></div>
        </Modal>
      )}

      {showModal === "addAbsence" && (
        <Modal title="Signaler une absence" onClose={() => setShowModal(null)}>
          <Sel label="Employé" options={[{ value: "", label: "Choisir..." }, ...employees.map(e => ({ value: e.id, label: e.name }))]} value={newAbsence.employee_id} onChange={e => setNewAbsence({ ...newAbsence, employee_id: e.target.value })} />
          <Inp label="Date" type="date" value={newAbsence.absence_date} onChange={e => setNewAbsence({ ...newAbsence, absence_date: e.target.value })} />
          <Sel label="Type" options={["Non justifiée", "Justifiée"]} value={newAbsence.absence_type} onChange={e => setNewAbsence({ ...newAbsence, absence_type: e.target.value })} />
          <Inp label="Note" placeholder="Détails..." value={newAbsence.note} onChange={e => setNewAbsence({ ...newAbsence, note: e.target.value })} />
          <div style={{ display: "flex", gap: 8, marginTop: 6 }}><Btn onClick={addAbsenceEntry}>Enregistrer</Btn><Btn v="sec" onClick={() => setShowModal(null)}>Annuler</Btn></div>
        </Modal>
      )}

      {showModal === "addProject" && (
        <Modal title="Nouveau projet" onClose={() => setShowModal(null)}>
          <Inp label="Nom du projet" placeholder="ex: Teranga Tower — Lot Électricité" value={newProject.name} onChange={e => setNewProject({ ...newProject, name: e.target.value })} />
          <Inp label="Client" placeholder="ex: Grammar Construction" value={newProject.client} onChange={e => setNewProject({ ...newProject, client: e.target.value })} />
          <Sel label="Département" options={DEPTS} value={newProject.department} onChange={e => setNewProject({ ...newProject, department: e.target.value })} />
          <Inp label="Budget (FCFA)" type="number" placeholder="0" value={newProject.budget} onChange={e => setNewProject({ ...newProject, budget: e.target.value })} />
          <div style={{ display: "flex", gap: 10 }}>
            <div style={{ flex: 1 }}><Inp label="Début" type="date" value={newProject.start_date} onChange={e => setNewProject({ ...newProject, start_date: e.target.value })} /></div>
            <div style={{ flex: 1 }}><Inp label="Échéance" type="date" value={newProject.deadline} onChange={e => setNewProject({ ...newProject, deadline: e.target.value })} /></div>
          </div>
          <Sel label="Priorité" options={["Haute", "Moyenne", "Basse"]} value={newProject.priority} onChange={e => setNewProject({ ...newProject, priority: e.target.value })} />
          <div style={{ display: "flex", gap: 8, marginTop: 6 }}><Btn onClick={addProject}>Créer</Btn><Btn v="sec" onClick={() => setShowModal(null)}>Annuler</Btn></div>
        </Modal>
      )}

      {showModal === "addTx" && (
        <Modal title="Nouvelle transaction" onClose={() => setShowModal(null)}>
          <Inp label="Description" placeholder="ex: Achat câbles" value={newTx.description} onChange={e => setNewTx({ ...newTx, description: e.target.value })} />
          <div style={{ display: "flex", gap: 10 }}>
            <div style={{ flex: 1 }}><Inp label="Montant (FCFA)" type="number" placeholder="0" value={newTx.amount} onChange={e => setNewTx({ ...newTx, amount: e.target.value })} /></div>
            <div style={{ flex: 1 }}><Sel label="Type" options={["Entrée", "Sortie"]} value={newTx.transaction_type} onChange={e => setNewTx({ ...newTx, transaction_type: e.target.value })} /></div>
          </div>
          <Sel label="Catégorie" options={["Facture client", "Matériel", "Salaires", "Aviculture", "Logistique", "Charges sociales", "Autre"]} value={newTx.category} onChange={e => setNewTx({ ...newTx, category: e.target.value })} />
          <Inp label="Projet (optionnel)" placeholder="ex: Teranga Tower" value={newTx.project} onChange={e => setNewTx({ ...newTx, project: e.target.value })} />
          <Inp label="Date" type="date" value={newTx.transaction_date} onChange={e => setNewTx({ ...newTx, transaction_date: e.target.value })} />
          <div style={{ display: "flex", gap: 8, marginTop: 6 }}><Btn onClick={addTransaction}>Enregistrer</Btn><Btn v="sec" onClick={() => setShowModal(null)}>Annuler</Btn></div>
        </Modal>
      )}

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
