import { useEffect, useRef, useState } from "react";
import { BrowserRouter, Routes, Route, NavLink, useNavigate, useLocation } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
import Lenis from "lenis";
import "@/App.css";
import "@/responsive.css";
import { Toaster, toast } from "sonner";
import { ArrowRight, ArrowUpRight, BarChart3, Check, CheckCircle2, ChevronRight, Download, FileSpreadsheet, LockKeyhole, Moon, Package, Quote, Settings, ShieldCheck, Sparkles, Sun, X, Zap } from "lucide-react";
import { tools, starterDays, marqueeWords, kitBenefits } from "./kitData";
import { downloadToolFile, downloadWorkbook, downloadPricingXlsx, downloadChecklistPdf, downloadFinanceXlsx } from "./kitFiles";
import { ToolBody } from "./components/ToolBody";

const EASE = [0.22, 1, 0.36, 1];
const bentoSpans = ["b7", "b5", "b4", "b4", "b4", "b5", "b7", "b6", "b6"];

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
  const [dark, setDark] = useState(() => localStorage.getItem("launchkit-theme") !== "light");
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
  const progress = Math.round((done.length / 15) * 100);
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
        <div className="topbar-right"><span className="demo-pill" data-testid="access-badge"><span className="pulse-dot" /> {unlocked ? "FULL ACCESS" : "FREE DEMO"}</span><button className="icon-button" onClick={() => setShowSettings(true)} data-testid="settings-button" aria-label="Payment settings"><Settings size={17} /></button><button className="icon-button" onClick={() => setDark((d) => { localStorage.setItem("launchkit-theme", d ? "light" : "dark"); return !d; })} data-testid="theme-toggle-button" aria-label="Toggle theme">{dark ? <Sun size={18} /> : <Moon size={18} />}</button><button className="outline-button" onClick={() => setShowDownloads(true)} data-testid="download-kit-button"><Download size={15} /> Downloads</button>{!unlocked && <button className="primary-button small" onClick={() => navigate("/unlock")} data-testid="header-unlock-button">Unlock ₹199 <ArrowRight size={15} /></button>}</div>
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
      <Reveal className="section-heading"><div><div className="eyebrow">THE WORKSPACE</div><h2>Your launch, in one place.</h2><QuoteBubble quote="An hour of planning saves weeks of doing — your future self will thank you." /></div><div className="heading-actions"><div className="progress-wrap"><span>Launch momentum</span><b data-testid="progress-value">{progress}%</b><div className="progress-track"><motion.i animate={{ width: `${Math.max(progress, 4)}%` }} transition={{ duration: 0.6, ease: EASE }} /></div></div><button className="outline-button" onClick={() => downloadWorkbook(values, done)} data-testid="export-kit-button"><Download size={15} /> Export notes</button></div></Reveal>
      <div className="bento-grid">{tools.map((tool, index) => { const Icon = tool.icon; const isLocked = !unlocked && index > 1; return (
        <motion.button className={`tool-card ${bentoSpans[index]} tone-${tool.color} ${isLocked ? "is-locked" : ""}`} key={tool.id}
          initial={{ opacity: 0, y: 36 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-50px" }} transition={{ duration: 0.65, delay: (index % 3) * 0.09, ease: EASE }}
          whileHover={isLocked ? {} : { y: -6 }} whileTap={{ scale: 0.985 }}
          onClick={() => isLocked ? navigate("/unlock") : onOpenTool(tool.id)} data-testid={`tool-card-${tool.id}`}>
          <div className="tool-card-top"><span className="tool-icon"><Icon size={20} /></span><span className="tool-meta">{index === 0 && !isLocked ? <span className="start-here-inline">Start here</span> : <span className="tool-index">{tool.eyebrow}</span>}{isLocked && <span className="lock-chip"><LockKeyhole size={12} /> Locked</span>}</span></div>
          <h3>{tool.title}</h3><p>{tool.description}</p>
          <span className="open-tool">{isLocked ? "Unlock to open" : "Open tool"} <ArrowUpRight size={15} /></span>
        </motion.button>); })}</div>
      <Reveal className="momentum-panel"><div className="momentum-copy"><div className="eyebrow">A LITTLE ACCOUNTABILITY</div><h3>Small moves compound<br />into a real launch.</h3><p>Tick off this week’s moves — your progress saves to your workspace automatically.</p></div><div className="checklist-preview"><div className="preview-header"><span>THIS WEEK</span><b>{done.filter((d) => d < 7).length} / 7 complete</b></div>{starterDays.map((item, i) => <button key={item} className={`preview-item ${done.includes(i) ? "done" : ""}`} onClick={() => setDone((current) => current.includes(i) ? current.filter((x) => x !== i) : [...current, i])} data-testid={`preview-task-${i}`}><span className={`check-circle ${done.includes(i) ? "checked" : ""}`}>{done.includes(i) && <Check size={12} />}</span>{item}<ChevronRight size={15} /></button>)}<button className="preview-item preview-more" onClick={() => unlocked ? onOpenTool("checklist") : navigate("/unlock")} data-testid="open-checklist-link"><span className="check-circle more-icon"><ChevronRight size={12} /></span>Open the full 30-day checklist<ArrowRight size={15} /></button></div></Reveal>
    </section>
  );
}

const FAQS = [
  ["What exactly do I get?", "All nine interactive tools, every downloadable PDF and Excel template, and your personal workspace with saved progress — yours for life."],
  ["Is this a subscription?", "No. You pay ₹199 once and keep the kit forever, including every future improvement."],
  ["How do I pay?", "However you like — UPI, QR code, cards, net banking or wallets, all through Razorpay's secure checkout."],
  ["What happens right after I pay?", "Your tools unlock instantly on this device and your progress keeps saving automatically. No waiting, no emails to chase."],
  ["Can I use it on my phone?", "Yes — the entire kit, from worksheets to the financial tracker, is designed to work beautifully on mobile."],
];

function UnlockPage({ unlocked, startPayment, paying }) {
  const [openFaq, setOpenFaq] = useState(0);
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
      <Reveal className="faq-panel" delay={0.1}>
        <div className="eyebrow">GOOD QUESTIONS</div>
        <h2>Before you decide.</h2>
        <div className="faq-list">{FAQS.map(([question, answer], i) => (
          <div className={`faq-item ${openFaq === i ? "open" : ""}`} key={question}>
            <button className="faq-question" onClick={() => setOpenFaq(openFaq === i ? -1 : i)} data-testid={`faq-question-${i}`}><span>{question}</span><ChevronRight size={16} /></button>
            {openFaq === i && <motion.p className="faq-answer" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: EASE }} data-testid={`faq-answer-${i}`}>{answer}</motion.p>}
          </div>
        ))}</div>
      </Reveal>
    </section>
  );
}

const modalCardMotion = { initial: { opacity: 0, y: 30, scale: 0.97 }, animate: { opacity: 1, y: 0, scale: 1 }, transition: { duration: 0.4, ease: EASE } };

function ToolModal({ tool, values, setValue, done, setDone, onClose, saveWorkspace }) {
  const Icon = tool.icon;
  return <motion.div className="modal-backdrop" data-lenis-prevent initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}><motion.div className="modal-card tool-modal" {...modalCardMotion}><div className="modal-head"><div className="modal-title"><span className={`tool-icon tone-${tool.color}`}><Icon size={20} /></span><div><span className="eyebrow">{tool.eyebrow}</span><h2>{tool.title}</h2></div></div><button className="icon-button" onClick={onClose} data-testid="close-tool-button"><X size={19} /></button></div><p className="modal-intro">{tool.description} Capture your thinking below — it saves in this workspace.</p><QuoteBubble quote={tool.quote} />
    <ToolBody tool={tool} values={values} setValue={setValue} done={done} setDone={setDone} />
    <div className="modal-footer"><button className="text-button" onClick={() => downloadToolFile(tool, values, done)} data-testid="download-tool-button"><Download size={15} /> Download this tool</button><button className="primary-button" onClick={async () => { try { await saveWorkspace(); toast.success("Saved to your workspace"); onClose(); } catch (error) { toast.error("Could not save yet — your notes remain on this screen"); } }} data-testid="save-tool-button">Save progress <Check size={16} /></button></div></motion.div></motion.div>;
}

function SuccessModal({ onClose }) { return <motion.div className="modal-backdrop" data-lenis-prevent initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}><motion.div className="modal-card unlock-modal" {...modalCardMotion}><motion.div className="unlock-symbol success-symbol" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.1 }}><CheckCircle2 size={30} /></motion.div><h2 data-testid="unlock-success-message">You're all set! Your launch kit is unlocked!</h2><QuoteBubble quote="Your plan is in motion — the best time to begin is right now." /><p>All nine tools, every template, and your saved workspace are yours — for life.</p><button className="primary-button full" onClick={onClose} data-testid="success-continue-button">Start building <ArrowRight size={17} /></button></motion.div></motion.div>; }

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
  return <motion.div className="modal-backdrop" data-lenis-prevent initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}><motion.div className="modal-card settings-modal" {...modalCardMotion}><div className="modal-head"><div><div className="eyebrow">PAYMENT SETUP</div><h2>Connect Razorpay.</h2></div><button className="icon-button" onClick={onClose} data-testid="close-settings-button"><X size={19} /></button></div><p className="modal-intro">Paste the Key ID and Key Secret from your Razorpay dashboard (Settings → API Keys). They are stored on your server and never displayed again.</p><QuoteBubble quote="Strong foundations today make tomorrow effortless." />{status?.configured && <div className="key-status" data-testid="razorpay-status"><CheckCircle2 size={15} /> Connected via {status.source === "environment" ? "environment variables" : "saved settings"} · {status.key_id_preview}</div>}<div className="field-stack"><label className="field"><span>Razorpay Key ID</span><input type="text" placeholder="rzp_test_…" value={keyId} onChange={(e) => setKeyId(e.target.value)} data-testid="razorpay-key-id-input" /></label><label className="field"><span>Razorpay Key Secret</span><input type="password" placeholder="••••••••••••" value={keySecret} onChange={(e) => setKeySecret(e.target.value)} data-testid="razorpay-key-secret-input" /></label></div><div className="modal-footer"><span className="pay-note" style={{ margin: 0 }}>Use rzp_test_ keys to try a payment without real money.</span><button className="primary-button" onClick={save} disabled={saving || !keyId || !keySecret} data-testid="save-razorpay-settings-button">{saving ? "Checking keys…" : "Save & connect"} <Check size={16} /></button></div></motion.div></motion.div>;
}

function DownloadModal({ onClose, values, done }) {
  const files = [
    { name: "Launch Kit workbook", note: "PDF · all nine tools", action: () => downloadWorkbook(values, done) },
    { name: "Pricing calculator", note: "Excel · with your numbers", action: () => downloadPricingXlsx(values) },
    { name: "30-day checklist", note: "PDF · printable", action: () => downloadChecklistPdf(done) },
    { name: "WhatsApp sales scripts", note: "PDF · scripts you can edit", action: () => downloadToolFile(tools.find((t) => t.id === "whatsapp"), values, done) },
    { name: "Financial tracker", note: "Excel · full workbook", action: () => downloadFinanceXlsx(values) },
  ];
  return <motion.div className="modal-backdrop" data-lenis-prevent initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}><motion.div className="modal-card download-modal" {...modalCardMotion}><div className="modal-head"><div><div className="eyebrow">YOUR RESOURCE SHELF</div><h2>Take it with you.</h2></div><button className="icon-button" onClick={onClose} data-testid="close-download-button"><X size={19} /></button></div><p className="modal-intro">Real PDF and Excel files, generated from your workspace answers.</p><QuoteBubble quote="Take your plan everywhere — preparation travels well." /><div className="file-list">{files.map((file, i) => <button className="file-row" key={file.name} onClick={file.action} data-testid={`download-file-${i}`}><span className="file-icon"><FileSpreadsheet size={17} /></span><span>{file.name}<small>{file.note}</small></span><Download size={16} /></button>)}</div><button className="outline-button full" onClick={() => downloadWorkbook(values, done)} data-testid="download-all-button"><Download size={16} /> Download the complete workbook (PDF)</button></motion.div></motion.div>;
}

export default App;
