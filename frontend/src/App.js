import { useEffect, useState } from "react";
import "@/App.css";
import "@/responsive.css";
import { Toaster, toast } from "sonner";
import { ArrowRight, BarChart3, BookOpen, Check, CheckCircle2, ChevronRight, CircleDollarSign, ClipboardList, Download, FileSpreadsheet, LockKeyhole, MessageCircle, Moon, Package, PenLine, Plus, Rocket, Search, Send, Sparkles, Sun, Target, Users, X, Zap } from "lucide-react";

const tools = [
  { id: "idea", title: "Idea validation", eyebrow: "01 / Clarity", description: "Pressure-test the idea before you spend a rupee.", icon: Target, color: "sage", fields: ["What are you building?", "Who is it for?", "What painful problem does it solve?", "Why will customers choose you?"] },
  { id: "pricing", title: "Pricing calculator", eyebrow: "02 / Money", description: "Find a price that protects your margin and feels fair.", icon: CircleDollarSign, color: "amber", fields: ["Monthly fixed costs", "Cost to make one sale", "Target monthly sales", "Desired profit margin"] },
  { id: "competitors", title: "Competitor research", eyebrow: "03 / Positioning", description: "See the whitespace your business can own.", icon: Search, color: "blue", fields: ["Competitor name", "Their starting price", "What they do well", "Where you can be different"] },
  { id: "customers", title: "Customer questionnaire", eyebrow: "04 / Demand", description: "Ask sharper questions and capture real signals.", icon: Users, color: "coral", fields: ["Customer segment", "Biggest current frustration", "What have they tried?", "What would make them switch?"] },
  { id: "plan", title: "Business plan", eyebrow: "05 / Direction", description: "Turn the idea into a plan you can actually follow.", icon: BookOpen, color: "navy", fields: ["One-line business summary", "Mission and promise", "How you will deliver", "First 90-day goal"] },
  { id: "marketing", title: "Marketing plan", eyebrow: "06 / Reach", description: "Choose the channels and messages that fit your audience.", icon: Send, color: "violet", fields: ["Primary audience", "Core message", "Best channel to start", "Weekly marketing action"] },
  { id: "checklist", title: "30-day checklist", eyebrow: "07 / Launch", description: "Move from idea to first sale, one small win at a time.", icon: ClipboardList, color: "green", fields: [] },
  { id: "whatsapp", title: "WhatsApp sales scripts", eyebrow: "08 / Sales", description: "Start conversations naturally and follow up with confidence.", icon: MessageCircle, color: "teal", fields: ["What are you selling?", "Who is the ideal buyer?", "Your strongest proof", "Your simple call to action"] },
  { id: "finance", title: "Financial tracker", eyebrow: "09 / Numbers", description: "Track revenue, costs and the break-even point.", icon: FileSpreadsheet, color: "gold", fields: ["Expected monthly revenue", "Monthly expenses", "One-time setup costs", "Cash currently available"] },
];

const starterDays = ["Write your one-line offer", "Talk to three potential customers", "List five competitors", "Choose a simple starting price", "Create your first WhatsApp status", "Ask for one pre-order", "Review what you learned"];

function App() {
  const [activeTool, setActiveTool] = useState(null);
  const [unlocked, setUnlocked] = useState(false);
  const [showUnlock, setShowUnlock] = useState(false);
  const [showDownloads, setShowDownloads] = useState(false);
  const [dark, setDark] = useState(false);
  const [values, setValues] = useState({});
  const [done, setDone] = useState([]);
  const [workspaceId] = useState(() => localStorage.getItem("launchkit-workspace") || crypto.randomUUID());

  useEffect(() => {
    fetch(`${process.env.REACT_APP_BACKEND_URL}/api/workspace/${workspaceId}`)
      .then((response) => response.json())
      .then((workspace) => {
        setValues(workspace.data?.values || {});
        setDone(workspace.data?.done || []);
      })
      .catch(() => {});
  }, [workspaceId]);

  const active = tools.find((tool) => tool.id === activeTool);
  const progress = Math.round((done.length / 30) * 100);
  const setValue = (key, value) => setValues((current) => ({ ...current, [key]: value }));
  const saveWorkspace = async () => {
    localStorage.setItem("launchkit-workspace", workspaceId);
    const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/workspace`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workspace_id: workspaceId, data: { values, done } }) });
    if (!response.ok) throw new Error("Workspace save failed");
  };
  const download = (name, content) => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([content], { type: "text/plain" }));
    link.download = name;
    link.click();
    toast.success(`${name} is ready to use`);
  };
  const exportKit = () => download("small-business-launch-kit.txt", tools.map((tool) => `${tool.title}\n${tool.description}\n`).join("\n"));

  return (
    <div className={`app-shell ${dark ? "theme-dark" : ""}`}>
      <Toaster position="bottom-right" richColors />
      <header className="topbar">
        <a className="brand" href="#top" data-testid="brand-home-link"><span className="brand-mark"><Rocket size={17} /></span><span>Launch<span className="brand-accent">kit</span></span></a>
        <div className="topbar-right"><span className="demo-pill" data-testid="free-demo-badge"><span className="pulse-dot" /> FREE DEMO</span><button className="icon-button" onClick={() => setDark(!dark)} data-testid="theme-toggle-button" aria-label="Toggle theme">{dark ? <Sun size={18} /> : <Moon size={18} />}</button><button className="outline-button" onClick={() => setShowDownloads(true)} data-testid="download-kit-button"><Download size={16} /> Downloads</button><button className="primary-button small" onClick={() => setShowUnlock(true)} data-testid="header-unlock-button">Unlock ₹999 <ArrowRight size={16} /></button></div>
      </header>

      <main id="top">
        <section className="hero section-wrap">
          <div className="hero-copy reveal"><div className="eyebrow"><Sparkles size={14} /> BUILT FOR THE FIRST 30 DAYS</div><h1>Make your business<br /><span>real, not just ready.</span></h1><p className="hero-lede">Nine practical tools to validate your idea, find your price, and get to your first customer — without the overwhelm.</p><div className="hero-actions"><button className="primary-button" onClick={() => document.getElementById("toolkit").scrollIntoView({ behavior: "smooth" })} data-testid="try-demo-button">Try the free demo <ArrowRight size={17} /></button><button className="text-button" onClick={() => setShowDownloads(true)} data-testid="hero-download-button">See what’s inside <ChevronRight size={17} /></button></div><div className="hero-proof"><div className="avatar-stack"><span>R</span><span>A</span><span>M</span><span>+</span></div><span>Made for scrappy founders<br /><b>starting with what they have</b></span></div></div>
          <div className="hero-visual reveal delay-1"><div className="image-frame"><img src="https://images.unsplash.com/photo-1557804506-669a67965ba0?crop=entropy&cs=srgb&fm=jpg&q=82&w=1000" alt="Founders planning a business together" /><div className="image-label"><span className="label-icon"><Zap size={14} /></span><span><b>YOUR NEXT MOVE</b><br />is clearer than you think</span></div></div><div className="floating-note note-one"><BarChart3 size={16} /><span><b>₹42,500</b><small>monthly potential</small></span></div><div className="floating-note note-two"><CheckCircle2 size={17} color="#059669" /><span><b>Day 07 / 30</b><small>momentum building</small></span></div></div>
        </section>

        <section className="value-strip"><div><span className="strip-number">01</span><b>Think clearly</b><small>Validate before investing</small></div><div><span className="strip-number">02</span><b>Price confidently</b><small>Know your numbers</small></div><div><span className="strip-number">03</span><b>Launch simply</b><small>One action per day</small></div><div className="strip-last"><span className="strip-number">04</span><b>Sell naturally</b><small>Words that sound like you</small></div></section>

        <section className="toolkit section-wrap" id="toolkit"><div className="section-heading"><div><div className="eyebrow">THE WORKSPACE</div><h2>Your launch, in one place.</h2></div><div className="heading-actions"><div className="progress-wrap"><span>30-day momentum</span><b>{progress}%</b><div className="progress-track"><i style={{ width: `${Math.max(progress, 4)}%` }} /></div></div><button className="outline-button" onClick={exportKit} data-testid="export-kit-button"><Download size={15} /> Export notes</button></div></div>
          <div className="tool-grid">{tools.map((tool, index) => { const Icon = tool.icon; const isLocked = !unlocked && index > 1; return <button className={`tool-card color-${tool.color} ${isLocked ? "is-locked" : ""}`} key={tool.id} onClick={() => isLocked ? setShowUnlock(true) : setActiveTool(tool.id)} data-testid={`tool-card-${tool.id}`}><div className="tool-card-top"><span className="tool-icon"><Icon size={20} /></span><span className="tool-index">{tool.eyebrow}</span>{isLocked && <LockKeyhole size={16} className="lock-icon" />}</div><h3>{tool.title}</h3><p>{tool.description}</p><span className="open-tool">{isLocked ? "Unlock to open" : "Open tool"} <ArrowRight size={15} /></span></button>; })}</div>
        </section>

        <section className="callout section-wrap"><div className="callout-copy"><div className="eyebrow light">A LITTLE ACCOUNTABILITY</div><h2>Small moves compound<br />into a real launch.</h2><p>Unlock the complete kit for ₹999 and get lifetime access to every tool, downloadable templates, and your own launch workspace.</p><button className="light-button" onClick={() => setShowUnlock(true)} data-testid="callout-unlock-button">Unlock the full kit <ArrowRight size={17} /></button></div><div className="checklist-preview"><div className="preview-header"><span>THIS WEEK</span><b>3 / 7 complete</b></div>{starterDays.slice(0, 4).map((item, i) => <button key={item} className="preview-item" onClick={() => setDone((current) => current.includes(i) ? current.filter((x) => x !== i) : [...current, i])} data-testid={`preview-task-${i}`}><span className={`check-circle ${done.includes(i) ? "checked" : ""}`}>{done.includes(i) && <Check size={12} />}</span>{item}<ChevronRight size={15} /></button>)}</div></section>
      </main>
      <footer className="footer section-wrap"><span>© 2025 Launchkit</span><span>Practical tools for imperfect beginnings.</span><span className="footer-mark">Made to move <span>→</span></span></footer>

      {active && <ToolModal tool={active} values={values} setValue={setValue} done={done} setDone={setDone} onClose={() => setActiveTool(null)} onUnlock={() => setShowUnlock(true)} download={download} saveWorkspace={saveWorkspace} />}
      {showUnlock && <UnlockModal onClose={() => setShowUnlock(false)} onUnlock={() => { setUnlocked(true); setShowUnlock(false); toast.success("Demo unlocked — make it yours!"); }} />}
      {showDownloads && <DownloadModal onClose={() => setShowDownloads(false)} download={download} exportKit={exportKit} />}
    </div>
  );
}

function ToolModal({ tool, values, setValue, done, setDone, onClose, onUnlock, download, saveWorkspace }) {
  const [calc, setCalc] = useState({ fixed: 15000, unit: 250, sales: 50, margin: 40 });
  const Icon = tool.icon;
  const result = Math.round((Number(calc.fixed) / Number(calc.sales || 1) + Number(calc.unit)) / (1 - Number(calc.margin || 0) / 100));
  const days = Array.from({ length: 30 }, (_, i) => `Day ${String(i + 1).padStart(2, "0")} — ${starterDays[i % starterDays.length]}`);
  return <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><div className="modal-card tool-modal"><div className="modal-head"><div className="modal-title"><span className={`tool-icon color-${tool.color}`}><Icon size={20} /></span><div><span className="eyebrow">{tool.eyebrow}</span><h2>{tool.title}</h2></div></div><button className="icon-button" onClick={onClose} data-testid="close-tool-button"><X size={19} /></button></div><p className="modal-intro">{tool.description} Capture your thinking below — it saves in this workspace.</p>
    {tool.id === "checklist" ? <div className="day-list">{days.map((day, i) => <label className="day-row" key={day}><input type="checkbox" checked={done.includes(i + 10)} onChange={() => setDone((current) => current.includes(i + 10) ? current.filter((x) => x !== i + 10) : [...current, i + 10])} data-testid={`checklist-day-${i + 1}`} /><span className="check-circle">{done.includes(i + 10) && <Check size={12} />}</span><span>{day}</span></label>)}</div> : tool.id === "pricing" ? <div className="calc-layout"><div className="field-grid">{[["fixed", "Monthly fixed costs", "₹"], ["unit", "Cost to make one sale", "₹"], ["sales", "Target monthly sales", "#"], ["margin", "Desired profit margin", "%"]].map(([key, label, suffix]) => <label className="field" key={key}><span>{label}</span><div className="input-wrap"><b>{suffix}</b><input type="number" value={calc[key]} onChange={(e) => setCalc({ ...calc, [key]: e.target.value })} data-testid={`pricing-${key}-input`} /></div></label>)}</div><div className="result-card"><span>Suggested starting price</span><strong>₹{result.toLocaleString("en-IN")}</strong><small>per sale, with a {calc.margin}% margin</small><div className="result-bar"><i style={{ width: `${Math.min(result / 30, 95)}%` }} /></div></div></div> : <div className="field-stack">{tool.fields.map((field, i) => <label className="field" key={field}><span>{field}</span><textarea rows={i === 0 ? 2 : 3} placeholder="Start writing here..." value={values[`${tool.id}-${i}`] || ""} onChange={(e) => setValue(`${tool.id}-${i}`, e.target.value)} data-testid={`${tool.id}-field-${i}`} /></label>)}</div>}
    <div className="modal-footer"><button className="text-button" onClick={() => download(`${tool.id}-notes.txt`, `${tool.title}\n\n${JSON.stringify(values, null, 2)}`)} data-testid="download-tool-button"><Download size={15} /> Download this tool</button><button className="primary-button" onClick={async () => { try { await saveWorkspace(); toast.success("Saved to your workspace"); onClose(); } catch (error) { toast.error("Could not save yet — your notes remain on this screen"); } }} data-testid="save-tool-button">Save progress <Check size={16} /></button></div></div></div>;
}

function UnlockModal({ onClose, onUnlock }) { return <div className="modal-backdrop"><div className="modal-card unlock-modal"><button className="icon-button close-corner" onClick={onClose} data-testid="close-unlock-button"><X size={19} /></button><div className="unlock-symbol"><Package size={25} /></div><div className="eyebrow">THE COMPLETE WORKSPACE</div><h2>Ready to make it real?</h2><p>Unlock all nine tools, downloadable templates, and a calmer path from “I have an idea” to “I made my first sale.”</p><div className="price-line"><strong>₹999</strong><span>one-time<br />lifetime access</span></div><div className="unlock-benefits"><span><Check size={15} /> All 9 interactive tools</span><span><Check size={15} /> Excel, PDF & text downloads</span><span><Check size={15} /> Your progress saved in one place</span></div><button className="primary-button full" onClick={onUnlock} data-testid="confirm-unlock-button">Unlock the kit <ArrowRight size={17} /></button><small className="placeholder-note">Payment will be connected here later. This button unlocks the demo today.</small></div></div>; }
function DownloadModal({ onClose, download, exportKit }) { const files = ["Launch Kit workbook", "Pricing calculator", "30-day checklist", "WhatsApp sales scripts"]; return <div className="modal-backdrop"><div className="modal-card download-modal"><div className="modal-head"><div><div className="eyebrow">YOUR RESOURCE SHELF</div><h2>Take it with you.</h2></div><button className="icon-button" onClick={onClose} data-testid="close-download-button"><X size={19} /></button></div><p className="modal-intro">Download starter versions now. Unlock the full kit for every editable template.</p><div className="file-list">{files.map((file, i) => <button className="file-row" key={file} onClick={() => download(`${file.toLowerCase().replaceAll(" ", "-")}.txt`, file)} data-testid={`download-file-${i}`}><span className="file-icon"><FileSpreadsheet size={17} /></span><span>{file}<small>{i === 1 ? "Calculator preview" : "Editable starter template"}</small></span><Download size={16} /></button>)}</div><button className="outline-button full" onClick={exportKit} data-testid="download-all-button"><Download size={16} /> Download all starter files</button></div></div>; }

export default App;