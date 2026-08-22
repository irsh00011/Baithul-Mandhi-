/* Bait Al Mandi Reception / Bait Al Mandi queue workbench: black editorial typography, Didone numerals, green live state, and friendly operational motion. */
import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  ArrowRight, BarChart3, Check, ChevronRight, Clock3, Download, FileText, Flame, History,
  LayoutDashboard, LockKeyhole, Menu, Minus, Plus, RotateCcw, Search, Settings2, Trash2, Users,
  UtensilsCrossed, X,
} from "lucide-react";
import { toast } from "sonner";
import { AccessGate } from "@/components/AccessGate";
import { matchesAccessPin, normalizePin } from "@/lib/access";
import { playQueueConfirmation } from "@/lib/feedback";
import { displayedWaitSeconds, recordsForDate, removeRecordById, removeRecordsById, restoreRecords } from "@/lib/records";
import { BRAND } from "@/lib/branding";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

const LOGO = BRAND.logo;
const LOCATION = BRAND.location;
const TEXTURE = BRAND.texture;
const EMPTY_ART = BRAND.emptyArt;
const STORAGE_KEY = "bait-al-mandi-waiting-list-v1";
const ADMIN_SESSION_KEY = "bait-al-mandi-admin-session-v1";
const ADMIN_PIN_KEY = "bait-al-mandi-admin-pin-v1";
const ADMIN_NAME_KEY = "bait-al-mandi-admin-name-v1";
const APP_ACCESS_SESSION_KEY = "bait-al-mandi-app-access-session-v1";

 type QueueEntry = { id: string; name: string; partySize: number; note: string; createdAt: number; servedAt?: number };
 type SavedState = { queue: QueueEntry[]; records: QueueEntry[]; lastId: number };
 type View = "queue" | "records" | "reports" | "menu";
 type Urgency = "normal" | "attention" | "critical";

const slogans = [
  "Good tables are worth the wait.",
  "Keep the welcome moving.",
  "Every name deserves a warm welcome.",
  "Make room for another memorable meal.",
  "Calm queue. Happy guests.",
];
const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const formatTime = (stamp: number) => new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit" }).format(stamp);
const formatDate = (stamp: number) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(stamp);
const formatClock = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
const formatDuration = (seconds: number) => `${formatClock(seconds)} min`;
const getWaitSeconds = (entry: QueueEntry, now: number) => Math.max(0, ((entry.servedAt ?? now) - entry.createdAt) / 1000);
const getUrgency = (entry: QueueEntry, now: number, attention = 5, critical = 10): Urgency => {
  const wait = getWaitSeconds(entry, now);
  return wait >= critical * 60 ? "critical" : wait >= attention * 60 ? "attention" : "normal";
};
const readLocal = (key: string, fallback: string) => { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } };
const readSession = (key: string, fallback: string) => { try { return sessionStorage.getItem(key) ?? fallback; } catch { return fallback; } };
const loadState = (): SavedState => { try { const raw = localStorage.getItem(STORAGE_KEY); if (raw) return JSON.parse(raw); } catch { /* start fresh */ } return { queue: [], records: [], lastId: 0 }; };
const csvCell = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
export default function Home() {
  const [state, setState] = useState<SavedState>(loadState);
  const [now, setNow] = useState(Date.now());
  const [view, setView] = useState<View>("queue");
  const [pinUnlocked, setPinUnlocked] = useState(() => readLocal(ADMIN_SESSION_KEY, "") === "active");
  const [adminPin, setAdminPin] = useState(() => readLocal(ADMIN_PIN_KEY, "1234"));
  const [appUnlocked, setAppUnlocked] = useState(() => readSession(APP_ACCESS_SESSION_KEY, "") === "active");
  const [accessPin, setAccessPin] = useState("");
  const [accessError, setAccessError] = useState("");
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState("");
  const [adminName, setAdminName] = useState(() => readLocal(ADMIN_NAME_KEY, "Restaurant admin"));
  const [attentionMinutes, setAttentionMinutes] = useState(() => Number(readLocal("bait-al-mandi-attention-minutes", "5")));
  const [criticalMinutes, setCriticalMinutes] = useState(() => Number(readLocal("bait-al-mandi-critical-minutes", "10")));
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [partySize, setPartySize] = useState(2);
  const [note, setNote] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const [sloganIndex, setSloganIndex] = useState(0);
  const [pendingDelete, setPendingDelete] = useState<QueueEntry | null>(null);
  const [longestWaitReset, setLongestWaitReset] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }, [state]);
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(timer); }, []);
  useEffect(() => { const timer = window.setInterval(() => setSloganIndex((current) => (current + 1) % slogans.length), 4800); return () => window.clearInterval(timer); }, []);
  useEffect(() => { setLongestWaitReset(false); }, [state.queue, state.records]);
  useEffect(() => {
    const rememberInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const clearInstallPrompt = () => setInstallPrompt(null);
    window.addEventListener("beforeinstallprompt", rememberInstallPrompt);
    window.addEventListener("appinstalled", clearInstallPrompt);
    return () => {
      window.removeEventListener("beforeinstallprompt", rememberInstallPrompt);
      window.removeEventListener("appinstalled", clearInstallPrompt);
    };
  }, []);

  const visibleRecords = useMemo(() => state.records.filter((entry) => entry.name.toLowerCase().includes(search.toLowerCase())), [state.records, search]);
  const todayRecords = recordsForDate(state.records, todayKey());
  const peopleWaiting = state.queue.reduce((sum, entry) => sum + entry.partySize, 0);
  const servedPeople = todayRecords.reduce((sum, entry) => sum + entry.partySize, 0);
  const averageWait = todayRecords.length ? todayRecords.reduce((sum, entry) => sum + getWaitSeconds(entry, now), 0) / todayRecords.length : 0;
  const longestWaitingEntry = [...state.queue, ...todayRecords].sort((a, b) => getWaitSeconds(b, now) - getWaitSeconds(a, now))[0];
  const longestWait = longestWaitingEntry ? getWaitSeconds(longestWaitingEntry, now) : 0;
  const displayedLongestWait = displayedWaitSeconds(longestWait, longestWaitReset);
  const displayedLongestWaitingEntry = longestWaitReset ? undefined : longestWaitingEntry;

  const addCustomer = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) { toast.error("Enter the representative name first."); return; }
    const nextId = state.lastId + 1;
    const entry: QueueEntry = { id: `${todayKey()}-${nextId}`, name: name.trim(), partySize, note: note.trim(), createdAt: Date.now() };
    setState((current) => ({ ...current, queue: [...current.queue, entry], lastId: nextId }));
    playQueueConfirmation();
    setName(""); setPartySize(2); setNote("");
    toast.success(`${entry.name} is number ${state.queue.length + 1} with ${entry.partySize} ${entry.partySize === 1 ? "person" : "people"}.`);
  };
  const serveCustomer = (entry: QueueEntry) => { setState((current) => ({ ...current, queue: current.queue.filter((item) => item.id !== entry.id), records: [{ ...entry, servedAt: Date.now() }, ...current.records] })); playQueueConfirmation(); toast.success(`${entry.name} marked as entered.`); };
  const removeCustomer = (entry: QueueEntry) => { if (!window.confirm(`Remove ${entry.name} from the active queue without saving a record?`)) return; setState((current) => ({ ...current, queue: current.queue.filter((item) => item.id !== entry.id) })); toast.success("Queue entry removed."); };
  const openOwnerMenu = () => { setView("menu"); setPin(pinUnlocked ? adminPin : ""); setPinError(""); };
  const unlockOwnerMenu = (event: FormEvent) => { event.preventDefault(); if (pin === adminPin) { setPinUnlocked(true); localStorage.setItem(ADMIN_SESSION_KEY, "active"); setPinError(""); toast.success(`Welcome back, ${adminName}.`); } else setPinError("That PIN is not correct. Try again."); };
  const unlockApp = (event: FormEvent) => { event.preventDefault(); if (matchesAccessPin(accessPin, adminPin)) { sessionStorage.setItem(APP_ACCESS_SESSION_KEY, "active"); setAppUnlocked(true); setAccessError(""); setAccessPin(""); } else { setAccessError("That security PIN is not correct. Please try again."); } };
  const lockApp = () => { sessionStorage.removeItem(APP_ACCESS_SESSION_KEY); setAppUnlocked(false); setAccessPin(""); setAccessError(""); setMobileNav(false); setView("queue"); };
  const saveOwnerSettings = () => { if (adminPin.length < 4) { toast.error("Use a PIN with at least 4 digits."); return; } localStorage.setItem("bait-al-mandi-attention-minutes", String(attentionMinutes)); localStorage.setItem("bait-al-mandi-critical-minutes", String(criticalMinutes)); localStorage.setItem(ADMIN_NAME_KEY, adminName.trim() || "Restaurant admin"); localStorage.setItem(ADMIN_PIN_KEY, adminPin); setPinUnlocked(true); toast.success("PIN and admin settings saved on this device."); };
  const clearRecords = () => {
    if (!todayRecords.length) { toast.info("No records from today. Older records can be deleted individually with ×."); return; }
    const clearedRecords = [...todayRecords];
    const clearedCount = clearedRecords.length;
    setState((current) => ({ ...current, records: removeRecordsById(current.records, new Set(clearedRecords.map((entry) => entry.id))) }));
    toast.success(`${clearedCount} record${clearedCount === 1 ? "" : "s"} cleared for today.`, {
      duration: 5000,
      action: { label: "Undo", onClick: () => { setState((current) => ({ ...current, records: restoreRecords(current.records, clearedRecords) })); toast.success("Cleared records restored."); } },
    });
  };
  const requestDeleteRecord = (entry: QueueEntry) => setPendingDelete(entry);
  const deleteRecord = (entry: QueueEntry) => {
    setState((current) => ({ ...current, records: removeRecordById(current.records, entry.id) }));
    setPendingDelete(null);
    toast.success(`${entry.name} removed from service history.`);
  };
  const refreshLongestWait = () => { setNow(Date.now()); setLongestWaitReset(true); toast.success("Longest wait reset to 00:00."); };
  const installApp = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    setInstallPrompt(null);
    if (choice.outcome === "accepted") toast.success("Bait Al Mandi Waiting is being installed.");
  };
  const downloadCsv = () => {
    const rows = [["Queue number", "Representative", "People", "Note", "Registered", "Entered", "Wait time"], ...todayRecords.map((entry) => [entry.id, entry.name, entry.partySize, entry.note, new Date(entry.createdAt).toLocaleString("en-IN"), entry.servedAt ? new Date(entry.servedAt).toLocaleString("en-IN") : "", formatDuration(getWaitSeconds(entry, now))])];
    const blob = new Blob([rows.map((row) => row.map(csvCell).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = `bait-al-mandi-report-${todayKey()}.csv`; anchor.click(); URL.revokeObjectURL(url); toast.success("CSV report downloaded.");
  };

  const navTo = (next: View) => { setView(next); setMobileNav(false); };
  if (!appUnlocked) return <AccessGate pin={accessPin} setPin={setAccessPin} error={accessError} onUnlock={unlockApp} />;
  return <div className="app-shell" style={{ backgroundImage: `linear-gradient(120deg, rgba(255,250,239,.97), rgba(249,239,216,.9)), url(${TEXTURE})` }}>
    <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}><div className="brand-lockup"><img src={LOGO} alt="Bait Al Mandi Restaurant" /><span className="brand-rule" /></div><div className="rail-label">Reception desk</div><nav className="main-nav" aria-label="Main navigation"><button className={view === "queue" ? "nav-item active" : "nav-item"} onClick={() => navTo("queue")}><LayoutDashboard size={18} /> Waiting list <span className="nav-count">{state.queue.length}</span></button><button className={view === "records" ? "nav-item active" : "nav-item"} onClick={() => navTo("records")}><History size={18} /> Served today</button><button className={view === "reports" ? "nav-item active" : "nav-item"} onClick={() => navTo("reports")}><BarChart3 size={18} /> Daily report</button></nav><div className="rail-bottom"><div className="open-status"><span /> Open now</div><p>Saved automatically<br /><strong>{state.queue.length + state.records.length} groups on this device</strong></p><button className="rail-settings" onClick={openOwnerMenu}><Settings2 size={16} /> Admin menu</button><button className="rail-lock" onClick={lockApp}><LockKeyhole size={16} /> Lock app</button><small className="brand-location">{LOCATION}</small></div><button className="mobile-sidebar-exit" onClick={() => setMobileNav(false)}><X size={17} /> Exit menu</button></aside>
    <main className="workspace"><header className="topbar"><button className="mobile-menu" type="button" aria-label={mobileNav ? "Close navigation menu" : "Open navigation menu"} aria-expanded={mobileNav} onClick={() => setMobileNav(!mobileNav)}><Menu size={20} /></button><div><p className="eyebrow">{new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long" }).format(now)}</p><div className="slogan-line" key={sloganIndex}>{slogans[sloganIndex]}</div><h1>{view === "queue" ? "Make space for the next table." : view === "records" ? "A clear record of service." : view === "reports" ? "Today, at a glance." : "Admin menu, kept simple."}</h1></div><div className="top-actions"><div className="live-pill"><span /> Active</div><div className="avatar"><img src={LOGO} alt="Bait Al Mandi" /></div></div></header>
      {view === "queue" && <><section className="metric-row"><div className="metric-card primary"><div className="metric-icon"><Users size={18} /></div><div><span>Waiting groups</span><strong className="didone-number">{state.queue.length}</strong></div><small>{peopleWaiting} people in line</small></div><div className="metric-card longest-card"><div className="metric-icon mustard"><Clock3 size={18} /></div><div><span>Longest wait today</span><strong className="didone-number">{formatClock(displayedLongestWait)}</strong></div><small>{displayedLongestWaitingEntry ? displayedLongestWaitingEntry.name : longestWaitReset ? "Reset just now" : "No waiting group yet"}</small><button className="metric-refresh" onClick={refreshLongestWait} aria-label="Refresh longest wait"><RotateCcw size={13} /> Refresh</button></div><div className="metric-card"><div className="metric-icon green"><Check size={18} /></div><div><span>Served today</span><strong className="didone-number">{todayRecords.length}</strong></div><small>{servedPeople} guests welcomed</small></div></section><div className="content-grid"><section className="queue-panel"><div className="section-heading"><div><div className="section-kicker"><span className="dot" /> Active queue</div><h2>Waiting to be seated</h2></div><span className="queue-date">LEDGER / {todayKey()}</span></div>{state.queue.length === 0 ? <div className="empty-state"><img src={EMPTY_ART} alt="Empty waiting list" /><h3>The queue is clear.</h3><p>Ready when the next group arrives. Add a name to begin the day.</p></div> : <div className="queue-list">{state.queue.map((entry, index) => <QueueCard key={entry.id} entry={entry} index={index} now={now} attention={attentionMinutes} critical={criticalMinutes} onServe={serveCustomer} onRemove={removeCustomer} />)}</div>}</section><section className="register-panel"><div className="panel-heading"><div><div className="section-kicker">New arrival / front of house</div><h2>Register a group</h2><p className="register-helper">Add a name, choose the party size, and the timer starts instantly.</p></div><div className="ticket-mark"><UtensilsCrossed size={20} /></div></div><form onSubmit={addCustomer} className="register-form"><label>Representative name<input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Abdul Rahman" /></label><label>Number of people<div className="stepper stepper-large"><button type="button" aria-label="Remove one person" onClick={() => setPartySize(Math.max(1, partySize - 1))}><Minus size={20} /></button><strong className="party-pop">{partySize}</strong><button type="button" aria-label="Add one person" onClick={() => setPartySize(Math.min(30, partySize + 1))}><Plus size={20} /></button></div></label><label>Note <span>optional</span><input value={note} onChange={(e) => setNote(e.target.value)} placeholder="High chair, accessibility…" /></label><button className="primary-button register-cta" type="submit">Register this group <ArrowRight size={19} /></button></form><div className="form-footnote"><Flame size={15} /> Timer starts as soon as you register.</div></section></div></>}
      {view === "records" && <RecordsView records={visibleRecords} search={search} setSearch={setSearch} onClear={clearRecords} onDelete={requestDeleteRecord} now={now} />}
      {view === "reports" && <ReportsView todayRecords={todayRecords} queue={state.queue} averageWait={averageWait} longestWait={displayedLongestWait} longestWaitingEntry={displayedLongestWaitingEntry} servedPeople={servedPeople} now={now} onClear={clearRecords} onDownload={downloadCsv} onRefreshWait={refreshLongestWait} />}
      {view === "menu" && <OwnerMenu pinUnlocked={pinUnlocked} pin={pin} setPin={setPin} pinError={pinError} onUnlock={unlockOwnerMenu} adminName={adminName} setAdminName={setAdminName} adminPin={adminPin} setAdminPin={setAdminPin} attentionMinutes={attentionMinutes} criticalMinutes={criticalMinutes} setAttentionMinutes={setAttentionMinutes} setCriticalMinutes={setCriticalMinutes} onSave={saveOwnerSettings} onExit={() => setView("queue")} canInstall={Boolean(installPrompt)} onInstall={installApp} />}
    </main>{pendingDelete && <div className="delete-confirm-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setPendingDelete(null); }}><section className="delete-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-record-title"><div className="delete-confirm-icon"><Trash2 size={20} /></div><div><div className="section-kicker">Remove record</div><h2 id="delete-record-title">Delete this record?</h2><p><strong>{pendingDelete.name}</strong> will be removed from service history.</p></div><div className="delete-confirm-actions"><button className="delete-cancel" onClick={() => setPendingDelete(null)}>Cancel</button><button className="delete-confirm" onClick={() => deleteRecord(pendingDelete)}><Trash2 size={15} /> Delete</button></div></section></div>}</div>;
}

function QueueCard({ entry, index, now, attention, critical, onServe, onRemove }: { entry: QueueEntry; index: number; now: number; attention: number; critical: number; onServe: (entry: QueueEntry) => void; onRemove: (entry: QueueEntry) => void }) {
  const urgency = getUrgency(entry, now, attention, critical);
  const face = urgency === "critical" ? "😡" : urgency === "attention" ? "😠" : "🙂";
  return <article className={`queue-card ${urgency} ${index === 0 ? "first" : ""}`}><div className="queue-index"><span>QUEUE</span><strong className="didone-number">{String(index + 1).padStart(2, "0")}</strong></div><div className="face-column" aria-label={`${urgency} waiting state`}><span className="wait-face">{face}</span><small>{urgency === "normal" ? "Calm" : urgency === "attention" ? "Check soon" : "Priority"}</small></div><div className="queue-main"><div className="customer-line"><h3>{entry.name}</h3>{index === 0 && <span className="first-badge">Next up</span>}</div><p><Users size={15} /> <strong className="party-pop-inline">{entry.partySize}</strong> {entry.partySize === 1 ? "person" : "people"}{entry.note && <> <i /> {entry.note}</>}</p><small>Registered {formatTime(entry.createdAt)}</small></div><div className="wait-display"><span>WAITING</span><strong className="didone-number">{formatClock(getWaitSeconds(entry, now))}</strong><em>{urgency === "normal" ? "On time" : urgency === "attention" ? "Attention" : "Priority"}</em></div><div className="queue-actions"><button className="serve-button" onClick={() => onServe(entry)}><Check size={16} /> Enter customer</button><button className="remove-button" aria-label={`Remove ${entry.name}`} onClick={() => onRemove(entry)}><Trash2 size={16} /></button></div></article>;
}

function OwnerMenu({ pinUnlocked, pin, setPin, pinError, onUnlock, adminName, setAdminName, adminPin, setAdminPin, attentionMinutes, criticalMinutes, setAttentionMinutes, setCriticalMinutes, onSave, onExit, canInstall, onInstall }: { pinUnlocked: boolean; pin: string; setPin: (value: string) => void; pinError: string; onUnlock: (event: FormEvent) => void; adminName: string; setAdminName: (value: string) => void; adminPin: string; setAdminPin: (value: string) => void; attentionMinutes: number; criticalMinutes: number; setAttentionMinutes: (value: number) => void; setCriticalMinutes: (value: number) => void; onSave: () => void; onExit: () => void; canInstall: boolean; onInstall: () => void }) {
  if (!pinUnlocked) return <section className="owner-gate"><div className="owner-gate-mark"><Settings2 size={28} /></div><div className="section-kicker">Admin login</div><h2>Welcome back.</h2><p>Your queue stays saved on this device when you close or swipe away the tab. Enter the admin PIN to edit settings.</p><form onSubmit={onUnlock} className="pin-form"><input aria-label="Admin PIN" inputMode="numeric" type="password" maxLength={8} autoFocus value={pin} onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 8))} placeholder="Enter PIN" /><button className="primary-button" type="submit">Open admin menu <ArrowRight size={17} /></button></form>{pinError && <div className="pin-error"><X size={15} /> {pinError}</div>}<button className="exit-button" onClick={onExit}><RotateCcw size={15} /> Back to waiting list</button></section>;
  return <section className="owner-menu"><div className="section-heading"><div><div className="section-kicker"><Settings2 size={15} /> Admin settings</div><h2>Keep it simple.</h2><p className="menu-intro">Signed in as <strong>{adminName || "Restaurant admin"}</strong>. Queue information remains saved on this device.</p></div><button className="exit-button prominent" onClick={onExit}><X size={16} /> Exit menu</button></div><div className="owner-cards"><div className="owner-card"><span className="owner-card-icon green"><Users size={18} /></span><div><h3>Admin identity</h3><p>Use a familiar name for the person managing this desk.</p><input className="owner-input" value={adminName} onChange={(event) => setAdminName(event.target.value)} placeholder="Restaurant admin" /></div></div><div className="owner-card"><span className="owner-card-icon red"><Settings2 size={18} /></span><div><h3>Change admin PIN</h3><p>Starting PIN: 1234. Edit this field and save to choose your own PIN for this device.</p><input className="owner-input" aria-label="Editable admin PIN" inputMode="numeric" type="password" maxLength={8} value={adminPin} onChange={(event) => setAdminPin(event.target.value.replace(/\D/g, "").slice(0, 8))} /></div></div><div className="owner-card"><span className="owner-card-icon yellow"><Clock3 size={18} /></span><div><h3>Waiting colors</h3><p>Yellow needs attention. Red means priority.</p><div className="minute-controls"><div className="minute-setting yellow-setting"><span className="setting-label">Yellow · attention</span><div className="minute-control"><button aria-label="Decrease yellow attention minutes" onClick={() => setAttentionMinutes(Math.max(1, attentionMinutes - 1))}><Minus size={16} /></button><strong>{attentionMinutes} min</strong><button aria-label="Increase yellow attention minutes" onClick={() => setAttentionMinutes(Math.min(Math.max(1, criticalMinutes - 1), attentionMinutes + 1))}><Plus size={16} /></button></div></div><div className="minute-setting red-setting"><span className="setting-label">Red · priority</span><div className="minute-control"><button aria-label="Decrease red priority minutes" onClick={() => setCriticalMinutes(Math.max(attentionMinutes + 1, criticalMinutes - 1))}><Minus size={16} /></button><strong>{criticalMinutes} min</strong><button aria-label="Increase red priority minutes" onClick={() => setCriticalMinutes(Math.min(60, criticalMinutes + 1))}><Plus size={16} /></button></div></div></div></div></div></div><button className="primary-button save-button" onClick={onSave}><Check size={17} /> Save admin settings</button>{canInstall && <button className="exit-button install-app-button" onClick={onInstall}><Download size={16} /> Install Bait Al Mandi Waiting</button>}<div className="owner-tip"><span>Saved</span><p>Refreshing or swiping away this tab will not remove the queue from this browser.</p></div></section>;
}

function RecordsView({ records, search, setSearch, onClear, onDelete, now }: { records: QueueEntry[]; search: string; setSearch: (value: string) => void; onClear: () => void; onDelete: (entry: QueueEntry) => void; now: number }) {
  return <section className="records-wrap"><div className="section-heading"><div><div className="section-kicker"><History size={15} /> Completed records</div><h2>Service history</h2></div><button className="quiet-danger" onClick={onClear}><Trash2 size={15} /> Clear today</button></div><div className="records-toolbar"><div className="search-box"><Search size={17} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search representative name" /></div><span>{records.length} record{records.length === 1 ? "" : "s"}</span></div>{records.length === 0 ? <div className="empty-records"><FileText size={36} /><h3>No completed records yet</h3><p>Served groups will appear here with their waiting time and arrival details.</p></div> : <div className="records-table"><div className="table-head"><span>Representative</span><span>Party</span><span>Arrived</span><span>Waited</span><span>Entered</span><span aria-hidden="true" /></div>{records.map((entry) => <div className="table-row" key={entry.id}><strong>{entry.name}</strong><span className="party-table-value">{entry.partySize} guests</span><span>{formatTime(entry.createdAt)}</span><span className="wait-tag didone-number">{formatClock(getWaitSeconds(entry, now))}</span><span>{entry.servedAt ? formatTime(entry.servedAt) : "—"}</span><button className="record-delete" aria-label={`Delete ${entry.name} record`} title="Delete this record" onClick={() => onDelete(entry)}><Trash2 size={16} /><span className="record-delete-label">Delete</span></button></div>)}</div>}</section>;
}

function ReportsView({ todayRecords, queue, averageWait, longestWait, longestWaitingEntry, servedPeople, now, onClear, onDownload, onRefreshWait }: { todayRecords: QueueEntry[]; queue: QueueEntry[]; averageWait: number; longestWait: number; longestWaitingEntry?: QueueEntry; servedPeople: number; now: number; onClear: () => void; onDownload: () => void; onRefreshWait: () => void }) {
  const reportRows = [...todayRecords].slice(0, 5);
  return <section className="reports-wrap"><div className="section-heading"><div><div className="section-kicker"><BarChart3 size={15} /> Operational summary</div><h2>Today’s report</h2></div><div className="report-actions"><button className="csv-button" onClick={onDownload}><Download size={15} /> Download CSV</button><button className="quiet-danger" onClick={onClear}><Trash2 size={15} /> Clear today</button></div></div><div className="report-hero"><div><span>Daily service report</span><h3>{formatDate(now)}</h3><p>Local records from this device, updated as each group enters.</p></div><div className="report-stamp"><span>ACTIVE</span><strong>{queue.length}</strong><small>waiting now</small></div></div><div className="report-grid"><div className="report-stat"><span>Groups served</span><strong className="didone-number">{todayRecords.length}</strong><small>completed today</small></div><div className="report-stat"><span>Guests welcomed</span><strong className="didone-number">{servedPeople}</strong><small>across all groups</small></div><div className="report-stat"><span>Average wait</span><strong className="didone-number">{formatClock(averageWait)}</strong><small>before entering</small></div><div className="report-stat highlight-stat"><span>Longest wait today</span><strong className="didone-number">{formatClock(longestWait)}</strong><small>{longestWaitingEntry ? longestWaitingEntry.name : "No group yet"}</small><button className="reset-wait-btn" onClick={onRefreshWait} aria-label="Refresh longest wait"><RotateCcw size={12} /> Refresh</button></div></div><div className="report-list"><div className="section-kicker">Recent service</div>{reportRows.length === 0 ? <p className="muted-copy">No completed groups to summarize yet.</p> : reportRows.map((entry) => <div className="report-row" key={entry.id}><span className="report-avatar">{entry.name.slice(0, 1).toUpperCase()}</span><strong>{entry.name}</strong><span>{entry.partySize} people</span><span className="didone-number">{formatClock(getWaitSeconds(entry, now))}</span><ChevronRight size={16} /></div>)}</div></section>;
}
