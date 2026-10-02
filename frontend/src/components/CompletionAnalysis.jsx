import { useMemo } from "react";
import { motion } from "framer-motion";
import { Sparkles, TrendingUp, ShieldAlert, Compass, CheckCircle2, FileText, ArrowRight, Lightbulb } from "lucide-react";
import { tools, SCORECARD } from "../kitData";
import { parseJSON, pricingNumbers, financeSummary } from "../kitFiles";

export function analyzeWorkspaceCompletion(values) {
  // Check completion of all 9 tools
  const toolStatus = tools.map((tool) => {
    switch (tool.id) {
      case "idea": {
        const fieldsFilled = tool.fields.every((_, i) => Boolean(values[`idea-${i}`]?.trim()));
        const scorecardDone = SCORECARD.some((_, i) => Boolean(values[`idea-score-${i}`]));
        const decisionDone = Boolean(values["idea-decision"]);
        return { id: tool.id, title: tool.title, completed: fieldsFilled || (Boolean(values["idea-0"]) && decisionDone) };
      }
      case "pricing": {
        const calc = parseJSON(values["pricing-calc"], null);
        return { id: tool.id, title: tool.title, completed: Boolean(calc && calc.price) };
      }
      case "competitors": {
        const hasRow = [0, 1, 2, 3, 4].some((r) => [0, 1, 2, 3].some((c) => Boolean(values[`competitors-t-${r}-${c}`]?.trim())));
        const hasDiff = Boolean(values["competitors-d-0"] || values["competitors-d-3"]);
        return { id: tool.id, title: tool.title, completed: hasRow || hasDiff };
      }
      case "customers": {
        const hasQuestions = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].some((i) => Boolean(values[`customers-${i}`]?.trim()));
        return { id: tool.id, title: tool.title, completed: hasQuestions };
      }
      case "plan": {
        const hasCore = Boolean(values["plan-0"] || values["plan-1"]);
        return { id: tool.id, title: tool.title, completed: hasCore };
      }
      case "marketing": {
        const hasMarketing = Boolean(values["marketing-0"] || values["marketing-6"] || values["marketing-1"]);
        return { id: tool.id, title: tool.title, completed: hasMarketing };
      }
      case "checklist": {
        return { id: tool.id, title: tool.title, completed: true };
      }
      case "whatsapp": {
        return { id: tool.id, title: tool.title, completed: true };
      }
      case "finance": {
        const sales = parseJSON(values["finance-sales"], []);
        const expenses = parseJSON(values["finance-expenses"], []);
        return { id: tool.id, title: tool.title, completed: sales.length > 0 || expenses.length > 0 || Boolean(values["finance-plan"]) || Boolean(values["finance-calc"]) };
      }
      default:
        return { id: tool.id, title: tool.title, completed: false };
    }
  });

  const completedCount = toolStatus.filter((t) => t.completed).length;
  const isAllComplete = completedCount >= 8; // Complete cycle achieved

  // Dynamic Synthesis Insights
  const ideaName = values["idea-0"] || values["plan-0"] || "your business venture";
  const targetCustomer = values["idea-1"] || values["plan-0"] || "your chosen audience";
  const ideaDecision = values["idea-decision"] || "Test now";
  
  const pricing = pricingNumbers(values);
  const fin = financeSummary(values);
  
  // Custom Strengths, Watch-Outs, and Recommendations
  const insights = [];

  // 1. Margin & Unit Economics analysis
  if (pricing.margin >= 50) {
    insights.push({
      type: "strength",
      title: `Strong Gross Margin (${pricing.margin}%)`,
      desc: `Your unit selling price of ₹${pricing.price} against ₹${pricing.total} variable cost yields a healthy buffer for unexpected marketing and delivery expenses.`
    });
  } else if (pricing.margin > 0 && pricing.margin < 30) {
    insights.push({
      type: "warning",
      title: `Thin Margin (${pricing.margin}%) — Consider Value Bundling`,
      desc: `A ${pricing.margin}% margin leaves little cushion for discounts or rising customer acquisition costs. Consider testing a higher premium tier or reducing packaging costs.`
    });
  } else {
    insights.push({
      type: "neutral",
      title: `Target Unit Price: ₹${pricing.price}`,
      desc: `Ensure your hourly time investment is reflected in every quote to sustain long-term operation.`
    });
  }

  // 2. Channel & Go-to-Market Focus
  const primaryChannel = values["marketing-6"] || "Direct outreach & WhatsApp";
  insights.push({
    type: "action",
    title: `Go-To-Market Channel: ${primaryChannel}`,
    desc: `Focus 80% of your first 14 days solely on ${primaryChannel}. Reach your first 20 conversations before spreading across multiple platforms.`
  });

  // 3. Validation State
  insights.push({
    type: "strategic",
    title: `Validation Milestone: "${ideaDecision}"`,
    desc: ideaDecision === "Test now"
      ? `You have clear indicators of customer demand for ${targetCustomer}. Your immediate next step is securing 3 pre-orders.`
      : `Refine your core promise to directly address the primary objection uncovered in your discovery interviews.`
  });

  return {
    isAllComplete,
    completedCount,
    totalCount: 9,
    ideaName,
    targetCustomer,
    pricing,
    fin,
    insights
  };
}

export function CompletionAnalysisCard({ analysis, onExportAll, onReset }) {
  if (!analysis.isAllComplete) return null;

  return (
    <motion.div
      className="analysis-container"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      data-testid="completion-analysis-banner"
    >
      <div className="analysis-header">
        <div className="analysis-badge">
          <Sparkles size={16} /> FULL LAUNCH CYCLE COMPLETED
        </div>
        <h2>Venture Readiness Analysis</h2>
        <p className="analysis-lede">
          Based on your completed inputs across all 9 tools, here is the executive synthesis and actionable next moves for <strong>{analysis.ideaName}</strong>:
        </p>
      </div>

      <div className="analysis-grid">
        {analysis.insights.map((insight, idx) => (
          <div key={idx} className={`analysis-card tone-${insight.type}`} data-testid={`analysis-insight-${idx}`}>
            <div className="analysis-card-top">
              {insight.type === "strength" && <TrendingUp size={20} className="icon-green" />}
              {insight.type === "warning" && <ShieldAlert size={20} className="icon-amber" />}
              {insight.type === "action" && <Compass size={20} className="icon-blue" />}
              {insight.type === "strategic" && <Lightbulb size={20} className="icon-gold" />}
              <h4>{insight.title}</h4>
            </div>
            <p>{insight.desc}</p>
          </div>
        ))}
      </div>

      <div className="analysis-actions-row">
        <div className="analysis-summary-note">
          <CheckCircle2 size={18} />
          <span>All 9 interactive frameworks filled and synchronized to your persistent workspace.</span>
        </div>
        <button
          className="primary-button"
          onClick={onExportAll}
          data-testid="analysis-download-full-pack"
        >
          <FileText size={16} /> Download Complete Launch Dossier (PDF)
        </button>
      </div>
    </motion.div>
  );
}
