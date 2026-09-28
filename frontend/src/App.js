import { useEffect, useRef, useState } from "react";
import { BrowserRouter, Routes, Route, NavLink, useNavigate, useLocation } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
import Lenis from "lenis";
import { jsPDF } from "jspdf";
import * as XLSX from "xlsx";
import "@/App.css";
import "@/responsive.css";
import { Toaster, toast } from "sonner";
import { ArrowRight, ArrowUpRight, BarChart3, BookOpen, Check, CheckCircle2, ChevronRight, CircleDollarSign, ClipboardList, Download, FileSpreadsheet, LockKeyhole, MessageCircle, Moon, Package, Quote, Search, Send, Settings, ShieldCheck, Sparkles, Sun, Target, Users, X, Zap } from "lucide-react";

const EASE = [0.22, 1, 0.36, 1];

const tools = [
  { id: "idea", title: "Idea validation", eyebrow: "01 / Clarity", description: "Pressure-test the idea before you spend a rupee.", icon: Target, color: "sage", quote: "Every great venture begins with a question asked honestly.", fields: ["What are you building?", "Who is it for?", "What painful problem does it solve?", "Why will customers choose you?", "How will you reach your first 10 customers?", "What can you offer that others don't?", "What would make someone pay you today?", "What is the smallest version you can launch this month?"] },
  { id: "pricing", title: "Pricing calculator", eyebrow: "02 / Money", description: "Find a price that protects your margin and feels fair.", icon: CircleDollarSign, color: "amber", quote: "Know your numbers, and your price becomes a promise you can keep.", fields: ["Monthly fixed costs", "Cost to make one sale", "Target monthly sales", "Desired profit margin"] },
  { id: "competitors", title: "Competitor research", eyebrow: "03 / Positioning", description: "See the whitespace your business can own.", icon: Search, color: "blue", quote: "Study the field well, then grow where no one is looking.", fields: ["Competitor name", "Their starting price", "What they do well", "Where you can be different", "Their biggest weakness", "What customers praise about them", "What customers complain about", "Your one-line difference"] },
  { id: "customers", title: "Customer questionnaire", eyebrow: "04 / Demand", description: "Ask sharper questions and capture real signals.", icon: Users, color: "coral", quote: "The strongest businesses are built by listening first.", fields: ["Customer segment", "Biggest current frustration", "What have they tried?", "What would make them switch?", "How do they solve this today?", "How much would they happily pay?", "Where do they spend time online?", "The exact words they use to describe the problem"] },
  { id: "plan", title: "Business plan", eyebrow: "05 / Direction", description: "Turn the idea into a plan you can actually follow.", icon: BookOpen, color: "navy", quote: "A plan on paper turns courage into a roadmap.", fields: ["One-line business summary", "Mission and promise", "How you will deliver", "First 90-day goal", "Your target customer", "How you will earn (revenue streams)", "Key resources you already have", "How you will measure success each month"] },
  { id: "marketing", title: "Marketing plan", eyebrow: "06 / Reach", description: "Choose the channels and messages that fit your audience.", icon: Send, color: "violet", quote: "People cannot love what they have not heard — share your story.", fields: ["Primary audience", "Core message", "Best channel to start", "Weekly marketing action", "Second channel to test later", "Content you will post every week", "An offer to attract your first buyers", "How you will collect reviews and referrals"] },
  { id: "checklist", title: "30-day checklist", eyebrow: "07 / Launch", description: "Move from idea to first sale, one small win at a time.", icon: ClipboardList, color: "green", quote: "Small steps, taken daily, build remarkable ventures.", fields: [] },
  { id: "whatsapp", title: "WhatsApp sales scripts", eyebrow: "08 / Sales", description: "Start conversations naturally and follow up with confidence.", icon: MessageCircle, color: "teal", quote: "A warm conversation is the shortest path to a first sale.", fields: ["What are you selling?", "Who is the ideal buyer?", "Your strongest proof", "Your simple call to action", "An opening line that feels natural", "A friendly follow-up for day two", "How you will answer price questions", "A warm closing message"] },
  { id: "finance", title: "Financial tracker", eyebrow: "09 / Numbers", description: "Track revenue, costs and the break-even point.", icon: FileSpreadsheet, color: "gold", quote: "Measure what matters, and your venture will reward you.", fields: ["Expected monthly revenue", "Monthly expenses", "One-time setup costs", "Cash currently available", "Sales needed to break even", "Monthly savings goal", "Biggest upcoming expense", "Emergency buffer you want to build"] },
];

const bentoSpans = ["b7", "b5", "b4", "b4", "b4", "b5", "b7", "b6", "b6"];
const starterDays = ["Write your one-line offer", "Talk to three potential customers", "List five competitors", "Choose a simple starting price", "Create your first WhatsApp status", "Ask for one pre-order", "Review what you learned"];
const marqueeWords = ["Validate", "Price", "Position", "Plan", "Market", "Launch", "Sell", "Track", "Compound"];
const kitBenefits = ["All 9 interactive tools", "Excel, PDF & text downloads", "Your progress saved in one place"];
const DEFAULT_CALC = { fixed: 15000, unit: 250, sales: 50, margin: 40 };

const pricingResult = (calc) => Math.round((Number(calc.fixed) / Number(calc.sales || 1) + Number(calc.unit)) / (1 - Number(calc.margin || 0) / 100));
const buildSections = (tool, values) => tool.fields.map((f, i) => ({ label: f, value: values[`${tool.id}-${i}`] || "" }));
const checklistDays = () => Array.from({ length: 30 }, (_, i) => `Day ${String(i + 1).padStart(2, "0")} — ${starterDays[i % starterDays.length]}`);
const checklistSections = (done) => checklistDays().map((d, i) => ({ label: d, value: done.includes(i + 10) ? "Completed" : "Pending" }));
const pricingRows = (calc) => [["Pricing calculator", ""], ["Monthly fixed costs (INR)", calc.fixed], ["Cost to make one sale (INR)", calc.unit], ["Target monthly sales", calc.sales], ["Desired profit margin (%)", calc.margin], ["", ""], ["Suggested starting price (INR)", pricingResult(calc)]];

function makePdf(title, subtitle, sections, filename) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  let y = 22;
  const ensureSpace = (needed = 16) => { if (y > 287 - needed) { doc.addPage(); y = 20; } };
  doc.setFont("helvetica", "bold"); doc.setFontSize(21); doc.setTextColor(15, 43, 61);
  doc.text(title, 15, y); y += 9;
  if (subtitle) {
    doc.setFont("helvetica", "normal"); doc.setFontSize(11); doc.setTextColor(110);
    const lines = doc.splitTextToSize(subtitle, 178);
    doc.text(lines, 15, y); y += lines.length * 5.2 + 5;
  }
  sections.forEach((section) => {
    ensureSpace();
    doc.setFont("helvetica", "bold"); doc.setFontSize(12); doc.setTextColor(217, 119, 6);
    doc.text(String(section.label), 15, y); y += 6.5;
    doc.setFont("helvetica", "normal"); doc.setFontSize(11); doc.setTextColor(40);
    const text = section.value && String(section.value).trim() ? String(section.value) : "—";
    const lines = doc.splitTextToSize(text, 178);
    ensureSpace(lines.length * 5.2);
    doc.text(lines, 15, y); y += lines.length * 5.2 + 5;
  });
  doc.setFontSize(9); doc.setTextColor(150);
  doc.text("Made with Launchkit — practical tools for imperfect beginnings.", 15, 292);
  doc.save(filename);
}

function makeXlsx(sheetName, rows, filename) {
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = [{ wch: 38 }, { wch: 26 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, filename);
}

function downloadToolFile(tool, values, done, calc = DEFAULT_CALC) {
  if (tool.id === "pricing") makeXlsx("Pricing", pricingRows(calc), "pricing-calculator.xlsx");
  else if (tool.id === "finance") makeXlsx("Financial tracker", [["Financial tracker", ""], ...buildSections(tool, values).map((s) => [s.label, s.value])], "financial-tracker.xlsx");
  else if (tool.id === "checklist") makePdf("30-day launch checklist", "One small win per day, from idea to first sale.", checklistSections(done), "30-day-checklist.pdf");
  else makePdf(tool.title, tool.description, buildSections(tool, values), `${tool.id}-worksheet.pdf`);
  toast.success("Your file is downloading");
}

function downloadWorkbook(values, done) {
  const sections = tools.flatMap((tool) => {
    if (tool.id === "checklist") return [{ label: "30-DAY LAUNCH CHECKLIST", value: "One small win per day." }, ...checklistSections(done)];
    if (tool.id === "pricing") return [{ label: "PRICING CALCULATOR", value: "Costs and margin in, a fair price out." }, ...pricingRows(DEFAULT_CALC).filter((r) => r[0]).map(([label, value]) => ({ label: String(label), value: String(value) }))];
    return [{ label: tool.title.toUpperCase(), value: tool.description }, ...buildSections(tool, values)];
  });
  makePdf("Small Business Launch Kit", "Your complete workbook — nine tools from idea to first sale.", sections, "small-business-launch-kit.pdf");
  toast.success("Your workbook is downloading");
}

const LogoMark = ({ size = 30 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <rect width="32" height="32" rx="9" fill="#1E3A8A" />
    <path d="M9 22.5 L14 17.5 L17.5 20.5 L23 13.5" stroke="#FBBF24" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M17.5 13.5 H23 V19" stroke="#FBBF24" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const MaskedLine = ({ children, delay = 0 }) => (
  <span className="masked-line">
    <motion.span initial={{ y: "112%" }} animate={{ y: "0%" }} transition={{ duration: 0.95, delay, ease: EASE }}>{children}</motion.span>
  </span>
);

const Reveal = ({ children, delay = 0, y = 30, className }) => (
  <motion.div className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-70px" }} transition={{ duration: 0.75, delay, ease: EASE }}>{children}</motion.div>
);

const QuoteBubble = ({ quote, light = false }) => (
  <motion.div className={`quote-bubble ${light ? "light" : ""}`} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ duration: 0.6, delay: 0.15, ease: EASE }} data-testid="quote-bubble"><Quote size={15} /><span>{quote}</span></motion.div>
);

const Marquee = () => (
  <div className="marquee" aria-hidden="true">
    <div className="marquee-track">
      {[0, 1].map((copy) => (
        <div className="marquee-group" key={copy}>
          {marqueeWords.map((word) => <span className="marquee-item" key={`${copy}-${word}`}><i className="marquee-diamond" />{word}</span>)}
        </div>
      ))}
    </div>
  </div>
);

function App() {
  return <BrowserRouter><Shell /></BrowserRouter>;
}

function Shell() {
  const [activeTool, setActiveTool] = useState(null);
  const [unlocked, setUnlocked] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [paying, setPaying] = useState(false);
  const [showDownloads, setShowDownloads] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [dark, setDark] = useState(true);
  const [values, setValues] = useState({});
  const [done, setDone] = useState([]);
  const [workspaceId] = useState(() => localStorage.getItem("launchkit-workspace") || crypto.randomUUID());
  const lenisRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    lenisRef.current = lenis;
    let frame;
    const raf = (time) => { lenis.raf(time); frame = requestAnimationFrame(raf); };
    frame = requestAnimationFrame(raf);
    return () => { cancelAnimationFrame(frame); lenis.destroy(); };
  }, []);

  useEffect(() => {
    if (lenisRef.current) lenisRef.current.scrollTo(0, { immediate: true });
    else window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    fetch(`${process.env.REACT_APP_BACKEND_URL}/api/workspace/${workspaceId}`)
      .then((response) => response.json())
      .then((workspace) => {
        setValues(workspace.data?.values || {});
        setDone(workspace.data?.done || []);
        setUnlocked(Boolean(workspace.data?.unlocked));
      })
      .catch(() => {});
  }, [workspaceId]);

  const active = tools.find((tool) => tool.id === activeTool);
  const progress = Math.round((done.length / 30) * 100);
  const setValue = (key, value) => setValues((current) => ({ ...current, [key]: value }));
  const saveWorkspace = async (unlockedState = unlocked) => {
    localStorage.setItem("launchkit-workspace", workspaceId);
    const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/workspace`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workspace_id: workspaceId, data: { values, done, unlocked: unlockedState } }) });
    if (!response.ok) throw new Error("Workspace save failed");
  };
  const loadRazorpay = () => new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
  const startPayment = async () => {
    setPaying(true);
    try {
      const loaded = await loadRazorpay();
      if (!loaded) throw new Error("Could not load the secure payment window");
      const orderResponse = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/payment/order`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workspace_id: workspaceId }) });
      if (!orderResponse.ok) {
        const detail = await orderResponse.json().then((body) => body.detail).catch(() => null);
        if (orderResponse.status === 503) setShowSettings(true);
        throw new Error(detail || "Could not start the payment right now — please try again");
      }
      const order = await orderResponse.json();
      const razorpay = new window.Razorpay({
        key: order.key_id,
        amount: order.amount,
        currency: order.currency,
        name: "Launchkit",
        description: "Small Business Launch Kit — lifetime access",
        order_id: order.order_id,
        theme: { color: "#0F2B3D" },
        modal: { ondismiss: () => setPaying(false) },
        handler: async (payment) => {
          try {
            const verifyResponse = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/payment/verify`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workspace_id: workspaceId, ...payment }) });
            if (!verifyResponse.ok) throw new Error("Verification failed");
            setUnlocked(true);
            await saveWorkspace(true);
            setPaying(false);
            setShowSuccess(true);
          } catch (error) {
            setPaying(false);
            toast.error("Payment received but unlock failed — please contact support");
          }
        },
      });
      razorpay.on("payment.failed", () => { setPaying(false); toast.error("Payment did not go through — please try again"); });
      razorpay.open();
    } catch (error) {
      setPaying(false);
      toast.error(error.message || "Could not start the payment");
    }
  };

  return (
    <div className={`app-shell ${dark ? "theme-dark" : ""}`}>
      <div className="grain" aria-hidden="true" />
      <Toaster position="bottom-right" richColors />
      <motion.header className="topbar" initial={{ y: -26, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.7, ease: EASE }}>
        <NavLink className="brand" to="/" data-testid="brand-home-link"><LogoMark size={29} /><span>Launch<span className="brand-accent">kit</span></span></NavLink>
        <nav className="main-nav" aria-label="Main navigation">
          <NavLink to="/" end className={({ isActive }) => isActive ? "active" : ""} data-testid="nav-home-link">Home</NavLink>
          <NavLink to="/tools" className={({ isActive }) => isActive ? "active" : ""} data-testid="nav-tools-link">Tools</NavLink>
          <NavLink to="/unlock" className={({ isActive }) => isActive ? "active" : ""} data-testid="nav-unlock-link">Unlock</NavLink>
        </nav>
        <div className="topbar-right"><span className="demo-pill" data-testid="access-badge"><span className="pulse-dot" /> {unlocked ? "FULL ACCESS" : "FREE DEMO"}</span><button className="icon-button" onClick={() => setShowSettings(true)} data-testid="settings-button" aria-label="Payment settings"><Settings size={17} /></button><button className="icon-button" onClick={() => setDark(!dark)} data-testid="theme-toggle-button" aria-label="Toggle theme">{dark ? <Sun size={18} /> : <Moon size={18} />}</button><button className="outline-button" onClick={() => setShowDownloads(true)} data-testid="download-kit-button"><Download size={15} /> Downloads</button>{!unlocked && <button className="primary-button small" onClick={() => navigate("/unlock")} data-testid="header-unlock-button">Unlock ₹199 <ArrowRight size={15} /></button>}</div>
      </motion.header>

      <main id="top">
        <Routes>
          <Route path="/" element={<HomePage unlocked={unlocked} />} />
          <Route path="/tools" element={<ToolsPage unlocked={unlocked} progress={progress} done={done} setDone={setDone} values={values} onOpenTool={setActiveTool} />} />
          <Route path="/unlock" element={<UnlockPage unlocked={unlocked} startPayment={startPayment} paying={paying} />} />
          <Route path="*" element={<HomePage unlocked={unlocked} />} />
        </Routes>
      </main>
      <footer className="footer section-wrap"><div className="footer-word" aria-hidden="true">Launchkit</div><div className="footer-row"><span>© 2025 Launchkit</span><span>Practical tools for imperfect beginnings.</span><span className="footer-mark">Made to move <span>→</span></span></div></footer>

      {active && <ToolModal tool={active} values={values} setValue={setValue} done={done} setDone={setDone} onClose={() => setActiveTool(null)} saveWorkspace={saveWorkspace} />}
      {showSuccess && <SuccessModal onClose={() => setShowSuccess(false)} />}
      {showDownloads && <DownloadModal onClose={() => setShowDownloads(false)} values={values} done={done} />}
      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
    </div>
  );
}

function HomePage({ unlocked }) {
  const navigate = useNavigate();
  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const imgY = useTransform(scrollYProgress, [0, 1], [0, 70]);
  const noteOneY = useTransform(scrollYProgress, [0, 1], [0, -60]);
  const noteTwoY = useTransform(scrollYProgress, [0, 1], [0, -110]);
  return (
    <>
      <section className="hero hero-centered" ref={heroRef}>
        <div className="hero-copy">
          <motion.div className="eyebrow" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.05, ease: EASE }}><Sparkles size={14} /> BUILT FOR THE FIRST 30 DAYS</motion.div>
          <h1><MaskedLine delay={0.12}>Make your</MaskedLine><MaskedLine delay={0.22}>business <em>real,</em></MaskedLine><MaskedLine delay={0.32}>not just ready.</MaskedLine></h1>
          <motion.p className="hero-lede" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.5, ease: EASE }}>Nine practical tools to validate your idea, find your price, and get to your first customer — without the overwhelm.</motion.p>
          <QuoteBubble quote="Give your idea the gift of a plan — dreams grow fastest with direction." />
          <motion.div className="hero-actions" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.62, ease: EASE }}><button className="primary-button" onClick={() => navigate("/tools")} data-testid="try-demo-button">Try the free demo <ArrowRight size={17} /></button><button className="text-button" onClick={() => document.getElementById("pricing").scrollIntoView({ behavior: "smooth" })} data-testid="hero-download-button">See pricing <ChevronRight size={17} /></button></motion.div>
          <motion.div className="hero-proof" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.8 }}><div className="avatar-stack"><span>R</span><span>A</span><span>M</span><span>+</span></div><span>Made for scrappy founders<br /><b>starting with what they have</b></span></motion.div>
        </div>
      </section>
      <div className="hero-wide">
        <motion.div className="hero-wide-inner" style={{ y: imgY }} initial={{ opacity: 0, y: 46 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.05, delay: 0.35, ease: EASE }}>
          <img src="https://images.unsplash.com/photo-1557804506-669a67965ba0?crop=entropy&cs=srgb&fm=jpg&q=85&w=1800" alt="Founders planning a business together" />
          <div className="image-label"><span className="label-icon"><Zap size={14} /></span><span><b>YOUR NEXT MOVE</b><br />is clearer than you think</span></div>
          <motion.div className="floating-note note-one" style={{ y: noteOneY }} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, delay: 0.85, ease: EASE }}><BarChart3 size={16} /><span><b>₹42,500</b><small>monthly potential</small></span></motion.div>
          <motion.div className="floating-note note-two" style={{ y: noteTwoY }} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, delay: 1, ease: EASE }}><CheckCircle2 size={17} color="#059669" /><span><b>Day 07 / 30</b><small>momentum building</small></span></motion.div>
        </motion.div>
      </div>

      <Marquee />

      <section className="pricing section-wrap" id="pricing">
        <Reveal className="pricing-copy"><div className="eyebrow">SIMPLE PRICING</div><h2>One price.<br />Everything included.</h2><p>No subscriptions, no tiers, no fine print. Pay once and the complete launch kit — every tool, every template, your saved workspace — is yours for life.</p><QuoteBubble quote="Preparation turns big dreams into daily victories." /></Reveal>
        <Reveal className="pricing-card" delay={0.12}><span className="pricing-tag">LIFETIME ACCESS</span><div className="price-line"><strong>₹199</strong><span>one-time<br />no subscription</span></div><div className="unlock-benefits">{kitBenefits.map((benefit) => <span key={benefit}><Check size={15} /> {benefit}</span>)}</div>{unlocked ? <div className="owned-chip" data-testid="pricing-owned-chip"><CheckCircle2 size={16} /> Full kit unlocked — it’s yours for life</div> : <button className="primary-button full" onClick={() => navigate("/unlock")} data-testid="pricing-unlock-button">Unlock the kit <ArrowRight size={17} /></button>}<small className="pay-note">Secured by Razorpay · UPI, QR, cards, net banking & wallets accepted</small></Reveal>
      </section>
    </>
  );
}

function ToolsPage({ unlocked, progress, done, setDone, values, onOpenTool }) {
  const navigate = useNavigate();
  return (
    <section className="toolkit tools-page section-wrap" id="toolkit">
      <Reveal className="section-heading"><div><div className="eyebrow">THE WORKSPACE</div><h2>Your launch, in one place.</h2><QuoteBubble quote="An hour of planning saves weeks of doing — your future self will thank you." /></div><div className="heading-actions"><div className="progress-wrap"><span>30-day momentum</span><b data-testid="progress-value">{progress}%</b><div className="progress-track"><motion.i animate={{ width: `${Math.max(progress, 4)}%` }} transition={{ duration: 0.6, ease: EASE }} /></div></div><button className="outline-button" onClick={() => downloadWorkbook(values, done)} data-testid="export-kit-button"><Download size={15} /> Export notes</button></div></Reveal>
      <div className="bento-grid">{tools.map((tool, index) => { const Icon = tool.icon; const isLocked = !unlocked && index > 1; return (
        <motion.button className={`tool-card ${bentoSpans[index]} tone-${tool.color} ${isLocked ? "is-locked" : ""}`} key={tool.id}
          initial={{ opacity: 0, y: 36 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-50px" }} transition={{ duration: 0.65, delay: (index % 3) * 0.09, ease: EASE }}
          whileHover={isLocked ? {} : { y: -6 }} whileTap={{ scale: 0.985 }}
          onClick={() => isLocked ? navigate("/unlock") : onOpenTool(tool.id)} data-testid={`tool-card-${tool.id}`}>
          <div className="tool-card-top"><span className="tool-icon"><Icon size={20} /></span><span className="tool-meta">{index === 0 && !isLocked ? <span className="start-here-inline">Start here</span> : <span className="tool-index">{tool.eyebrow}</span>}{isLocked && <span className="lock-chip"><LockKeyhole size={12} /> Locked</span>}</span></div>
          <h3>{tool.title}</h3><p>{tool.description}</p>
          <span className="open-tool">{isLocked ? "Unlock to open" : "Open tool"} <ArrowUpRight size={15} /></span>
        </motion.button>); })}</div>
      <Reveal className="momentum-panel"><div className="momentum-copy"><div className="eyebrow">A LITTLE ACCOUNTABILITY</div><h3>Small moves compound<br />into a real launch.</h3><p>Tick off this week’s moves — your progress saves to your workspace automatically.</p></div><div className="checklist-preview"><div className="preview-header"><span>THIS WEEK</span><b>{done.filter((d) => d < 7).length} / 7 complete</b></div>{starterDays.slice(0, 4).map((item, i) => <button key={item} className="preview-item" onClick={() => setDone((current) => current.includes(i) ? current.filter((x) => x !== i) : [...current, i])} data-testid={`preview-task-${i}`}><span className={`check-circle ${done.includes(i) ? "checked" : ""}`}>{done.includes(i) && <Check size={12} />}</span>{item}<ChevronRight size={15} /></button>)}</div></Reveal>
    </section>
  );
}

function UnlockPage({ unlocked, startPayment, paying }) {
  return (
    <section className="unlock-page section-wrap">
      <Reveal className="unlock-panel">
        <div className="unlock-symbol"><Package size={25} /></div>
        <div className="eyebrow" style={{ justifyContent: "center" }}>THE COMPLETE WORKSPACE</div>
        <h1 data-testid="unlock-page-heading">Ready to make it real?</h1>
        <p className="unlock-page-lede">Unlock all nine tools, downloadable templates, and a calmer path from “I have an idea” to “I made my first sale.”</p>
        <QuoteBubble quote="Invest in clarity — the prepared founder moves with confidence." />
        <div className="price-line"><strong>₹199</strong><span>one-time<br />lifetime access</span></div>
        <div className="unlock-benefits">{kitBenefits.map((benefit) => <span key={benefit}><Check size={15} /> {benefit}</span>)}</div>
        {unlocked ? <div className="owned-chip" data-testid="unlock-owned-chip"><CheckCircle2 size={16} /> Full kit unlocked — it’s yours for life</div> : <button className="primary-button full" onClick={startPayment} disabled={paying} data-testid="confirm-unlock-button">{paying ? "Starting secure payment…" : "Pay ₹199 securely"} <ArrowRight size={17} /></button>}
        <small className="pay-note">Secured by Razorpay · UPI, QR, cards, net banking & wallets accepted</small>
        <div className="trust-row"><span><ShieldCheck size={14} /> Secure checkout</span><span><Zap size={14} /> Instant unlock</span><span><CheckCircle2 size={14} /> Lifetime access</span></div>
      </Reveal>
    </section>
  );
}

const modalCardMotion = { initial: { opacity: 0, y: 30, scale: 0.97 }, animate: { opacity: 1, y: 0, scale: 1 }, transition: { duration: 0.4, ease: EASE } };

function ToolModal({ tool, values, setValue, done, setDone, onClose, saveWorkspace }) {
  const [calc, setCalc] = useState(DEFAULT_CALC);
  const Icon = tool.icon;
  const result = pricingResult(calc);
  const days = checklistDays();
  return <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}><motion.div className="modal-card tool-modal" {...modalCardMotion}><div className="modal-head"><div className="modal-title"><span className={`tool-icon tone-${tool.color}`}><Icon size={20} /></span><div><span className="eyebrow">{tool.eyebrow}</span><h2>{tool.title}</h2></div></div><button className="icon-button" onClick={onClose} data-testid="close-tool-button"><X size={19} /></button></div><p className="modal-intro">{tool.description} Capture your thinking below — it saves in this workspace.</p><QuoteBubble quote={tool.quote} />
    {tool.id === "checklist" ? <div className="day-list">{days.map((day, i) => <label className="day-row" key={day}><input type="checkbox" checked={done.includes(i + 10)} onChange={() => setDone((current) => current.includes(i + 10) ? current.filter((x) => x !== i + 10) : [...current, i + 10])} data-testid={`checklist-day-${i + 1}`} /><span className="check-circle">{done.includes(i + 10) && <Check size={12} />}</span><span>{day}</span></label>)}</div> : tool.id === "pricing" ? <div className="calc-layout"><div className="field-grid">{[["fixed", "Monthly fixed costs", "₹"], ["unit", "Cost to make one sale", "₹"], ["sales", "Target monthly sales", "#"], ["margin", "Desired profit margin", "%"]].map(([key, label, suffix]) => <label className="field" key={key}><span>{label}</span><div className="input-wrap"><b>{suffix}</b><input type="number" value={calc[key]} onChange={(e) => setCalc({ ...calc, [key]: e.target.value })} data-testid={`pricing-${key}-input`} /></div></label>)}</div><div className="result-card"><span>Suggested starting price</span><strong>₹{result.toLocaleString("en-IN")}</strong><small>per sale, with a {calc.margin}% margin</small><div className="result-bar"><motion.i animate={{ width: `${Math.min(result / 30, 95)}%` }} transition={{ duration: 0.5, ease: EASE }} /></div></div></div> : <div className="field-stack">{tool.fields.map((field, i) => <label className="field" key={field}><span>{field}</span><textarea rows={i === 0 ? 2 : 3} placeholder="Start writing here..." value={values[`${tool.id}-${i}`] || ""} onChange={(e) => setValue(`${tool.id}-${i}`, e.target.value)} data-testid={`${tool.id}-field-${i}`} /></label>)}</div>}
    <div className="modal-footer"><button className="text-button" onClick={() => downloadToolFile(tool, values, done, calc)} data-testid="download-tool-button"><Download size={15} /> Download this tool</button><button className="primary-button" onClick={async () => { try { await saveWorkspace(); toast.success("Saved to your workspace"); onClose(); } catch (error) { toast.error("Could not save yet — your notes remain on this screen"); } }} data-testid="save-tool-button">Save progress <Check size={16} /></button></div></motion.div></motion.div>;
}

function SuccessModal({ onClose }) { return <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}><motion.div className="modal-card unlock-modal" {...modalCardMotion}><motion.div className="unlock-symbol success-symbol" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.1 }}><CheckCircle2 size={30} /></motion.div><h2 data-testid="unlock-success-message">You're all set! Your launch kit is unlocked!</h2><QuoteBubble quote="Your plan is in motion — the best time to begin is right now." /><p>All nine tools, every template, and your saved workspace are yours — for life.</p><button className="primary-button full" onClick={onClose} data-testid="success-continue-button">Start building <ArrowRight size={17} /></button></motion.div></motion.div>; }

function SettingsModal({ onClose }) {
  const [keyId, setKeyId] = useState("");
  const [keySecret, setKeySecret] = useState("");
  const [status, setStatus] = useState(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    fetch(`${process.env.REACT_APP_BACKEND_URL}/api/settings/razorpay/status`).then((response) => response.json()).then(setStatus).catch(() => {});
  }, []);
  const save = async () => {
    setSaving(true);
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/settings/razorpay`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key_id: keyId, key_secret: keySecret }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.detail || "Could not save the keys");
      setStatus({ configured: true, source: "settings", key_id_preview: `${body.key_id.slice(0, 12)}…` });
      setKeySecret("");
      toast.success("Razorpay connected — the ₹199 checkout is live");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };
  return <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}><motion.div className="modal-card settings-modal" {...modalCardMotion}><div className="modal-head"><div><div className="eyebrow">PAYMENT SETUP</div><h2>Connect Razorpay.</h2></div><button className="icon-button" onClick={onClose} data-testid="close-settings-button"><X size={19} /></button></div><p className="modal-intro">Paste the Key ID and Key Secret from your Razorpay dashboard (Settings → API Keys). They are stored on your server and never displayed again.</p><QuoteBubble quote="Strong foundations today make tomorrow effortless." />{status?.configured && <div className="key-status" data-testid="razorpay-status"><CheckCircle2 size={15} /> Connected via {status.source === "environment" ? "environment variables" : "saved settings"} · {status.key_id_preview}</div>}<div className="field-stack"><label className="field"><span>Razorpay Key ID</span><input type="text" placeholder="rzp_test_…" value={keyId} onChange={(e) => setKeyId(e.target.value)} data-testid="razorpay-key-id-input" /></label><label className="field"><span>Razorpay Key Secret</span><input type="password" placeholder="••••••••••••" value={keySecret} onChange={(e) => setKeySecret(e.target.value)} data-testid="razorpay-key-secret-input" /></label></div><div className="modal-footer"><span className="pay-note" style={{ margin: 0 }}>Use rzp_test_ keys to try a payment without real money.</span><button className="primary-button" onClick={save} disabled={saving || !keyId || !keySecret} data-testid="save-razorpay-settings-button">{saving ? "Checking keys…" : "Save & connect"} <Check size={16} /></button></div></motion.div></motion.div>;
}

function DownloadModal({ onClose, values, done }) {
  const files = [
    { name: "Launch Kit workbook", note: "PDF · all nine tools", action: () => downloadWorkbook(values, done) },
    { name: "Pricing calculator", note: "Excel · with your numbers", action: () => { makeXlsx("Pricing", pricingRows(DEFAULT_CALC), "pricing-calculator.xlsx"); toast.success("Your file is downloading"); } },
    { name: "30-day checklist", note: "PDF · printable", action: () => { makePdf("30-day launch checklist", "One small win per day, from idea to first sale.", checklistSections(done), "30-day-checklist.pdf"); toast.success("Your file is downloading"); } },
    { name: "WhatsApp sales scripts", note: "PDF · worksheet", action: () => downloadToolFile(tools.find((t) => t.id === "whatsapp"), values, done) },
  ];
  return <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}><motion.div className="modal-card download-modal" {...modalCardMotion}><div className="modal-head"><div><div className="eyebrow">YOUR RESOURCE SHELF</div><h2>Take it with you.</h2></div><button className="icon-button" onClick={onClose} data-testid="close-download-button"><X size={19} /></button></div><p className="modal-intro">Real PDF and Excel files, generated from your workspace answers.</p><QuoteBubble quote="Take your plan everywhere — preparation travels well." /><div className="file-list">{files.map((file, i) => <button className="file-row" key={file.name} onClick={file.action} data-testid={`download-file-${i}`}><span className="file-icon"><FileSpreadsheet size={17} /></span><span>{file.name}<small>{file.note}</small></span><Download size={16} /></button>)}</div><button className="outline-button full" onClick={() => downloadWorkbook(values, done)} data-testid="download-all-button"><Download size={16} /> Download the complete workbook (PDF)</button></motion.div></motion.div>;
}

export default App;
