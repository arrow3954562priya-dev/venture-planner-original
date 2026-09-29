import { jsPDF } from "jspdf";
import * as XLSX from "xlsx";
import { toast } from "sonner";
import { tools, SCORECARD, COMPETITOR_COLUMNS, DIFFERENTIATION, MARKETING_IDEAS, LAUNCH_PHASES, WHATSAPP_SCRIPTS, DEFAULT_PRICING } from "./kitData";

export const parseJSON = (raw, fallback) => {
  try { const v = JSON.parse(raw); return v ?? fallback; } catch { return fallback; }
};

export function makePdf(title, subtitle, sections, filename) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageW = 210, margin = 16, contentW = pageW - margin * 2;
  const INK = [15, 43, 61], AMBER = [217, 119, 6], MUTED = [95, 107, 122], LIGHT = [246, 244, 239];
  const dateStr = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  let y = 0;
  let page = 1;

  const header = () => {
    doc.setFillColor(...INK);
    doc.rect(0, 0, pageW, 26, "F");
    doc.setFillColor(...AMBER);
    doc.rect(0, 26, pageW, 1.2, "F");
    doc.setFillColor(30, 58, 138);
    doc.roundedRect(margin, 7, 12, 12, 2.5, 2.5, "F");
    doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.setTextColor(251, 191, 36);
    doc.text("LK", margin + 3.4, 14.8);
    doc.setFontSize(13); doc.setTextColor(255, 255, 255);
    doc.text("Launchkit", margin + 17, 14.5);
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(168, 189, 201);
    doc.text("SMALL BUSINESS LAUNCH KIT", margin + 17, 19.5);
    doc.text(dateStr, pageW - margin, 14.5, { align: "right" });
    y = 40;
  };

  const footer = () => {
    doc.setDrawColor(220); doc.setLineWidth(0.2);
    doc.line(margin, 285, pageW - margin, 285);
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(150);
    doc.text("Made with Launchkit — practical tools for imperfect beginnings.", margin, 290);
    doc.text(`Page ${page}`, pageW - margin, 290, { align: "right" });
  };

  const ensureSpace = (needed) => {
    if (y + needed > 276) { footer(); doc.addPage(); page++; header(); }
  };

  header();
  doc.setFont("helvetica", "bold"); doc.setFontSize(24); doc.setTextColor(...INK);
  doc.text(doc.splitTextToSize(title, contentW), margin, y);
  y += doc.splitTextToSize(title, contentW).length * 9 + 2;
  if (subtitle) {
    doc.setFont("helvetica", "normal"); doc.setFontSize(11); doc.setTextColor(...MUTED);
    const lines = doc.splitTextToSize(subtitle, contentW);
    doc.text(lines, margin, y); y += lines.length * 5.2 + 2;
  }
  doc.setDrawColor(...AMBER); doc.setLineWidth(1);
  doc.line(margin, y, margin + 26, y); y += 10;

  sections.forEach((section) => {
    const label = String(section.label).toUpperCase();
    const text = section.value && String(section.value).trim() ? String(section.value) : "Not filled in yet";
    const labelLines = doc.splitTextToSize(label, contentW);
    const valueLines = doc.splitTextToSize(text, contentW - 10);
    const boxH = valueLines.length * 5 + 8;
    ensureSpace(labelLines.length * 5 + boxH + 10);
    doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.setTextColor(...AMBER);
    doc.text(labelLines, margin, y); y += labelLines.length * 5 + 3;
    doc.setFillColor(...LIGHT); doc.setDrawColor(228, 223, 211); doc.setLineWidth(0.3);
    doc.roundedRect(margin, y - 4, contentW, boxH, 2, 2, "FD");
    doc.setFont("helvetica", "normal"); doc.setFontSize(11); doc.setTextColor(40, 45, 52);
    doc.text(valueLines, margin + 5, y + 2.5);
    y += boxH + 6;
  });

  footer();
  doc.save(filename);
}

export function makeXlsx(sheetName, rows, filename) {
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = [{ wch: 42 }, { wch: 30 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, filename);
}

const fieldSections = (tool, values) => tool.fields.map((f, i) => ({ label: f, value: values[`${tool.id}-${i}`] || "" }));

export function getPricing(values) {
  return { ...DEFAULT_PRICING, ...parseJSON(values?.["pricing-calc"], {}) };
}

export function pricingNumbers(values) {
  const c = getPricing(values);
  const total = ["direct", "packaging", "acquisition", "time"].reduce((s, k) => s + Number(c[k] || 0), 0);
  const profit = Number(c.price || 0) - total;
  const margin = Number(c.price) ? Math.round((profit / Number(c.price)) * 100) : 0;
  return { ...c, total, profit, margin };
}

const pricingSheetRows = (values) => {
  const p = pricingNumbers(values);
  return [
    ["Pricing calculator", ""],
    ["Direct cost per sale (INR)", p.direct],
    ["Packaging / delivery / payment cost (INR)", p.packaging],
    ["Customer acquisition cost, estimated (INR)", p.acquisition],
    ["Your time per sale × hourly value (INR)", p.time],
    ["Total variable cost (INR)", p.total],
    ["Target selling price (INR)", p.price],
    ["Estimated profit per sale (INR)", p.profit],
    ["Gross margin (%)", p.margin],
    ["", ""],
    ["Pricing experiments", ""],
    ["Entry price includes", values["pricing-exp-0"] || ""],
    ["Standard price includes", values["pricing-exp-1"] || ""],
    ["Premium price includes (extra outcome/support)", values["pricing-exp-2"] || ""],
  ];
};

export function financeSummary(values) {
  const sales = parseJSON(values?.["finance-sales"], []);
  const expenses = parseJSON(values?.["finance-expenses"], []);
  const revenue = sales.reduce((s, r) => s + Number(r.qty || 0) * Number(r.price || 0), 0);
  const expenseTotal = expenses.reduce((s, r) => s + Number(r.amount || 0), 0);
  const cash = sales.filter((r) => r.status === "Paid").reduce((s, r) => s + Number(r.qty || 0) * Number(r.price || 0), 0);
  const orders = sales.length;
  return { revenue, expenses: expenseTotal, profit: revenue - expenseTotal, orders, aov: orders ? Math.round(revenue / orders) : 0, cash };
}

export function toolSections(tool, values, done) {
  switch (tool.id) {
    case "idea":
      return [
        ...fieldSections(tool, values),
        { label: "VALIDATION SCORECARD", value: SCORECARD.map((q, i) => `${q} — ${values[`idea-score-${i}`] || "Unsure"}`).join("\n") },
        { label: "Evidence from 5+ customer conversations (observations, objections, willingness to pay)", value: values["idea-evidence"] || "" },
        { label: "Decision", value: values["idea-decision"] || "—" },
      ];
    case "pricing": {
      const p = pricingNumbers(values);
      return [
        { label: "Direct cost per sale", value: `₹${p.direct}` },
        { label: "Packaging / delivery / payment cost", value: `₹${p.packaging}` },
        { label: "Customer acquisition cost (estimated)", value: `₹${p.acquisition}` },
        { label: "Your time per sale × hourly value", value: `₹${p.time}` },
        { label: "Total variable cost", value: `₹${p.total}` },
        { label: "Target selling price", value: `₹${p.price}` },
        { label: "Estimated profit per sale", value: `₹${p.profit}` },
        { label: "Gross margin %", value: `${p.margin}%` },
        { label: "Entry price includes", value: values["pricing-exp-0"] || "" },
        { label: "Standard price includes", value: values["pricing-exp-1"] || "" },
        { label: "Premium price includes (extra outcome/support)", value: values["pricing-exp-2"] || "" },
      ];
    }
    case "competitors":
      return [
        ...[0, 1, 2, 3, 4].map((r) => {
          const row = COMPETITOR_COLUMNS.map((_, c) => values[`competitors-t-${r}-${c}`] || "");
          return { label: `COMPETITOR ${r + 1}`, value: row.some(Boolean) ? COMPETITOR_COLUMNS.map((col, c) => `${col}: ${row[c] || "—"}`).join("\n") : "—" };
        }),
        { label: "YOUR DIFFERENTIATION", value: DIFFERENTIATION.map((d, i) => `${d}: ${values[`competitors-d-${i}`] || "—"}`).join("\n") },
      ];
    case "marketing":
      return [...fieldSections(tool, values), { label: "CONTENT IDEAS", value: MARKETING_IDEAS.map(([name, prompt], i) => `${name} (${prompt}) ${values[`marketing-idea-${i}`] || "—"}`).join("\n") }];
    case "checklist":
      return LAUNCH_PHASES.map(([range, task], i) => ({ label: `${range} — ${task}`, value: done.includes(i + 10) ? "Completed" : "Pending" }));
    case "whatsapp":
      return WHATSAPP_SCRIPTS.map(([name, template], i) => ({ label: name, value: values[`whatsapp-script-${i}`] || template }));
    case "finance": {
      const s = financeSummary(values);
      return [
        { label: "Revenue", value: `₹${s.revenue.toLocaleString("en-IN")}` },
        { label: "Expenses", value: `₹${s.expenses.toLocaleString("en-IN")}` },
        { label: "Profit", value: `₹${s.profit.toLocaleString("en-IN")}` },
        { label: "Orders", value: String(s.orders) },
        { label: "Average order value", value: `₹${s.aov.toLocaleString("en-IN")}` },
        { label: "Cash collected", value: `₹${s.cash.toLocaleString("en-IN")}` },
      ];
    }
    default:
      return fieldSections(tool, values);
  }
}

export function buildFinanceWorkbook(values) {
  const sales = parseJSON(values?.["finance-sales"], []);
  const expenses = parseJSON(values?.["finance-expenses"], []);
  const customers = parseJSON(values?.["finance-customers"], []);
  const plan = parseJSON(values?.["finance-plan"], []);
  const wb = XLSX.utils.book_new();

  const dash = XLSX.utils.aoa_to_sheet([
    ["SMALL BUSINESS FINANCIAL TRACKER"],
    ["Enter sales and expenses in the tabs below. Dashboard updates automatically."],
    [],
    ["Revenue", null, null, "Key question", "What to review weekly"],
    ["Expenses", null, null, "Conversion", "Leads → customers"],
    ["Profit", null, null, "Profitability", "Revenue → profit"],
    ["Orders", null, null, "Cash", "Paid vs unpaid"],
    ["Average Order Value", null, null, "Acquisition", "Which channel creates sales?"],
    ["Cash Collected", null, null, "Repeat", "Which customers buy again?"],
  ]);
  const dashFormulas = { B4: "SUM(Sales!G:G)", B5: "SUM(Expenses!F:F)", B6: "B4-B5", B7: "COUNT(Sales!A:A)-1", B8: "IFERROR(B4/B7,0)", B9: 'SUMIF(Sales!H:H,"Paid",Sales!G:G)' };
  Object.entries(dashFormulas).forEach(([cell, f]) => { dash[cell] = { t: "n", f }; });
  dash["!cols"] = [{ wch: 22 }, { wch: 14 }, { wch: 4 }, { wch: 14 }, { wch: 32 }];
  XLSX.utils.book_append_sheet(wb, dash, "Dashboard");

  const salesHeader = ["Date", "Customer", "Product / Service", "Channel", "Qty", "Unit Price", "Total", "Payment Status", "Notes"];
  const salesRows = sales.map((r) => [r.date, r.customer, r.product, r.channel, Number(r.qty) || "", Number(r.price) || "", null, r.status, r.notes]);
  const salesSheet = XLSX.utils.aoa_to_sheet([salesHeader, ...salesRows]);
  for (let i = 2; i <= 201; i++) salesSheet[`G${i}`] = { t: "n", f: `IF(OR(E${i}="",F${i}=""),"",E${i}*F${i})` };
  salesSheet["!ref"] = "A1:I201";
  salesSheet["!cols"] = salesHeader.map(() => ({ wch: 16 }));
  XLSX.utils.book_append_sheet(wb, salesSheet, "Sales");

  const expenseHeader = ["Date", "Category", "Vendor / Description", "Payment Method", "Recurring?", "Amount", "Notes"];
  const expenseRows = expenses.map((r) => [r.date, r.category, r.vendor, r.method, r.recurring, Number(r.amount) || "", r.notes]);
  const expenseSheet = XLSX.utils.aoa_to_sheet([expenseHeader, ...expenseRows]);
  expenseSheet["!cols"] = expenseHeader.map(() => ({ wch: 20 }));
  XLSX.utils.book_append_sheet(wb, expenseSheet, "Expenses");

  const customerHeader = ["Name", "Phone / Contact", "Need / Problem", "Source", "Status", "Last Contact", "Next Follow-up", "Potential Value", "Notes"];
  const customerRows = customers.map((r) => [r.name, r.phone, r.need, r.source, r.status, r.last, r.next, Number(r.value) || "", r.notes]);
  const customerSheet = XLSX.utils.aoa_to_sheet([customerHeader, ...customerRows]);
  customerSheet["!cols"] = customerHeader.map(() => ({ wch: 18 }));
  XLSX.utils.book_append_sheet(wb, customerSheet, "Customers");

  const planHeader = ["Month", "Revenue Target", "Actual Revenue", "Expense Target", "Actual Expenses", "Profit", "Notes"];
  const planRows = Array.from({ length: 12 }, (_, i) => {
    const saved = plan[i] || {};
    return [`Month ${i + 1}`, Number(saved.revenueTarget) || "", null, Number(saved.expenseTarget) || "", null, null, saved.notes || ""];
  });
  const planSheet = XLSX.utils.aoa_to_sheet([planHeader, ...planRows]);
  for (let i = 0; i < 12; i++) {
    const r = i + 2;
    planSheet[`C${r}`] = { t: "n", f: `SUMIFS(Sales!G:G,Sales!A:A,">="&DATE(2026,${i + 2},1),Sales!A:A,"<"&DATE(2026,${i + 3},1))` };
    planSheet[`E${r}`] = { t: "n", f: `SUMIFS(Expenses!F:F,Expenses!A:A,">="&DATE(2026,${i + 2},1),Expenses!A:A,"<"&DATE(2026,${i + 3},1))` };
    planSheet[`F${r}`] = { t: "n", f: `C${r}-E${r}` };
  }
  planSheet["!cols"] = planHeader.map(() => ({ wch: 18 }));
  XLSX.utils.book_append_sheet(wb, planSheet, "Monthly Plan");

  const moneyFmt = '"₹"#,##0';
  const fmtCells = (ws, cells) => cells.forEach((c) => { if (ws[c]) ws[c].z = moneyFmt; });
  fmtCells(dash, ["B4", "B5", "B6", "B8", "B9"]);
  fmtCells(salesSheet, Array.from({ length: 200 }, (_, i) => [`F${i + 2}`, `G${i + 2}`]).flat());
  fmtCells(expenseSheet, Array.from({ length: 200 }, (_, i) => `F${i + 2}`));
  fmtCells(customerSheet, Array.from({ length: 200 }, (_, i) => `H${i + 2}`));
  fmtCells(planSheet, Array.from({ length: 12 }, (_, i) => [`B${i + 2}`, `C${i + 2}`, `E${i + 2}`, `F${i + 2}`]).flat());

  const readme = XLSX.utils.aoa_to_sheet([
    ["HOW TO USE THIS TRACKER"],
    [],
    [1, "Sales", "Enter every sale. Total calculates automatically."],
    [2, "Expenses", "Enter every expense. Keep categories consistent."],
    [3, "Customers", "Track leads, follow-ups and potential value."],
    [4, "Monthly Plan", "Set targets and compare them with actuals."],
    [5, "Dashboard", "Review the business every week and decide one action."],
    [],
    ["Important"],
    ["This is a planning and tracking tool, not accounting, tax, legal or investment advice."],
  ]);
  readme["!cols"] = [{ wch: 6 }, { wch: 16 }, { wch: 60 }];
  XLSX.utils.book_append_sheet(wb, readme, "Read Me");

  XLSX.writeFile(wb, "Small_Business_Financial_Tracker.xlsx");
}

export function downloadToolFile(tool, values, done) {
  if (tool.id === "pricing") { makeXlsx("Pricing", pricingSheetRows(values), "pricing-calculator.xlsx"); toast.success("Your file is downloading"); return; }
  if (tool.id === "finance") { buildFinanceWorkbook(values); toast.success("Your Excel tracker is downloading"); return; }
  makePdf(tool.title, tool.description, toolSections(tool, values, done), `${tool.id}-worksheet.pdf`);
  toast.success("Your file is downloading");
}

export function downloadPricingXlsx(values) {
  makeXlsx("Pricing", pricingSheetRows(values), "pricing-calculator.xlsx");
  toast.success("Your file is downloading");
}

export function downloadChecklistPdf(done) {
  makePdf("30-day launch checklist", "One small win per day, from idea to first sale.", LAUNCH_PHASES.map(([range, task], i) => ({ label: `${range} — ${task}`, value: done.includes(i + 10) ? "Completed" : "Pending" })), "30-day-checklist.pdf");
  toast.success("Your file is downloading");
}

export function downloadFinanceXlsx(values) {
  buildFinanceWorkbook(values);
  toast.success("Your Excel tracker is downloading");
}

export function downloadWorkbook(values, done) {
  const sections = tools.flatMap((tool) => [{ label: tool.title.toUpperCase(), value: tool.description }, ...toolSections(tool, values, done)]);
  makePdf("Small Business Launch Kit", "Your complete workbook — nine tools from idea to first sale.", sections, "small-business-launch-kit.pdf");
  toast.success("Your workbook is downloading");
}
