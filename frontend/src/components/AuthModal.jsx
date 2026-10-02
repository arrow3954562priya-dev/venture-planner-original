import { useState } from "react";
import { motion } from "framer-motion";
import { X, Lock, Mail, User, CheckCircle2, ArrowRight } from "lucide-react";
import { toast } from "sonner";

export function AuthModal({ onClose, onAuthSuccess, initialMode = "login", workspaceId }) {
  const [mode, setMode] = useState(initialMode); // 'login' | 'register'
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const endpoint = mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload = {
        email: email.trim(),
        password,
        workspace_id: workspaceId
      };
      if (mode === "register") payload.name = name.trim();

      const res = await fetch(`${process.env.REACT_APP_BACKEND_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Authentication failed");

      toast.success(mode === "register" ? "Account created and workspace linked!" : "Welcome back! Workspace synchronized.");
      onAuthSuccess(data);
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div className="modal-backdrop" data-lenis-prevent initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
      <motion.div className="modal-card auth-modal" initial={{ opacity: 0, y: 30, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
        <button className="icon-button close-corner" onClick={onClose} data-testid="close-auth-button">
          <X size={19} />
        </button>
        
        <div className="unlock-symbol">
          <User size={25} />
        </div>
        
        <div className="eyebrow" style={{ justifyContent: "center" }}>
          {mode === "register" ? "CREATE YOUR ACCOUNT" : "CUSTOMER SIGN IN"}
        </div>
        
        <h2>{mode === "register" ? "Save & Track Your Workspace" : "Welcome Back"}</h2>
        <p className="modal-intro">
          {mode === "register"
            ? "Create your account to keep your ₹199 unlock and tool progress permanently linked across devices."
            : "Sign in with your email to restore your unlocked launch kit and saved progress on any device."}
        </p>

        <form onSubmit={handleSubmit} className="field-stack">
          {mode === "register" && (
            <label className="field">
              <span>Your Name</span>
              <div className="input-wrap">
                <b><User size={15} /></b>
                <input
                  type="text"
                  placeholder="e.g. Rahul Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  data-testid="auth-name-input"
                />
              </div>
            </label>
          )}

          <label className="field">
            <span>Email Address</span>
            <div className="input-wrap">
              <b><Mail size={15} /></b>
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                data-testid="auth-email-input"
              />
            </div>
          </label>

          <label className="field">
            <span>Password</span>
            <div className="input-wrap">
              <b><Lock size={15} /></b>
              <input
                type="password"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                data-testid="auth-password-input"
              />
            </div>
          </label>

          <button
            type="submit"
            className="primary-button full"
            disabled={loading}
            data-testid="auth-submit-button"
            style={{ marginTop: 12 }}
          >
            {loading ? "Processing..." : mode === "register" ? "Create Account & Link Workspace" : "Sign In & Restore Progress"}
            <ArrowRight size={16} />
          </button>
        </form>

        <div className="auth-switch-row">
          {mode === "register" ? (
            <span>
              Already have an account?{" "}
              <button type="button" className="text-link" onClick={() => setMode("login")} data-testid="switch-to-login">
                Sign In
              </button>
            </span>
          ) : (
            <span>
              New to Launchkit?{" "}
              <button type="button" className="text-link" onClick={() => setMode("register")} data-testid="switch-to-register">
                Create Account
              </button>
            </span>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
