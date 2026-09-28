import { useState } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { SCORECARD, DECISIONS, COMPETITOR_COLUMNS, DIFFERENTIATION, MARKETING_IDEAS, LAUNCH_PHASES, WHATSAPP_SCRIPTS, DEFAULT_PRICING, WEEKLY_REVIEW, SALES_COLUMNS, EXPENSE_COLUMNS, CUSTOMER_COLUMNS, SALES_BLANK, EXPENSE_BLANK, CUSTOMER_BLANK } from "../kitData";
import { parseJSON, financeSummary } from "../kitFiles";

const Field = ({ label, value, onChange, testid, rows = 2 }) => (
  <label className="field"><span>{label}</span><textarea rows={rows} placeholder="Start writing here..." value={value} onChange={(e) => onChange(e.target.value)} data-testid={testid} /></label>
);

const Seg = ({ options, value, onChange, testid }) => (
  <div className="seg-choice" data-testid={testid}>{options.map((o) => <button type="button" key={o} className={value === o ? "on" : ""} onClick={() => onChange(o)} data-testid={`${testid}-${o.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}>{o}</button>)}</div>
);

const Subhead = ({ children }) => <div className="subhead">{children}</div>;

function Fields({ tool, values, setValue }) {
  return <div className="field-stack">{tool.fields.map((f, i) => <Field key={f} label={f} rows={i === 0 ? 2 : 3} value={values[`${tool.id}-${i}`] || ""} onChange={(v) => setValue(`${tool.id}-${i}`, v)} testid={`${tool.id}-field-${i}`} />)}</div>;
}

function IdeaBody({ tool, values, setValue }) {
  return <>
    <Fields tool={tool} values={values} setValue={setValue} />
    <Subhead>Validation scorecard</Subhead>
    <div className="score-list">{SCORECARD.map((q, i) => <div className="score-row" key={q}><span>{q}</span><Seg options={["Yes", "No", "Unsure"]} value={values[`idea-score-${i}`] || ""} onChange={(v) => setValue(`idea-score-${i}`, v)} testid={`idea-score-${i}`} /></div>)}</div>
    <Field label="Evidence from 5+ customer conversations — record exact observations, objections and willingness to pay" rows={3} value={values["idea-evidence"] || ""} onChange={(v) => setValue("idea-evidence", v)} testid="idea-evidence" />
    <Subhead>Decision</Subhead>
    <Seg options={DECISIONS} value={values["idea-decision"] || ""} onChange={(v) => setValue("idea-decision", v)} testid="idea-decision" />
  </>;
}

function PricingBody({ values, setValue }) {
  const calc = { ...DEFAULT_PRICING, ...parseJSON(values["pricing-calc"], {}) };
  const setCalc = (key, v) => setValue("pricing-calc", JSON.stringify({ ...calc, [key]: v }));
  const total = ["direct", "packaging", "acquisition", "time"].reduce((s, k) => s + Number(calc[k] || 0), 0);
  const profit = Number(calc.price || 0) - total;
  const margin = Number(calc.price) ? Math.round((profit / Number(calc.price)) * 100) : 0;
  const inputs = [["direct", "Direct cost per sale"], ["packaging", "Packaging / delivery / payment cost"], ["acquisition", "Customer acquisition cost (estimated)"], ["time", "Your time per sale × hourly value"], ["price", "Target selling price"]];
  return <>
    <div className="field-grid">{inputs.map(([key, label]) => <label className="field" key={key}><span>{label}</span><div className="input-wrap"><b>₹</b><input type="number" value={calc[key]} onChange={(e) => setCalc(key, e.target.value)} data-testid={`pricing-${key}-input`} /></div></label>)}</div>
    <div className="stat-grid pricing-stats">
      <div className="stat-card" data-testid="pricing-total"><span>Total variable cost</span><strong>₹{total.toLocaleString("en-IN")}</strong></div>
      <div className="stat-card" data-testid="pricing-profit"><span>Estimated profit / sale</span><strong>₹{profit.toLocaleString("en-IN")}</strong></div>
      <div className="stat-card" data-testid="pricing-margin"><span>Gross margin</span><strong>{margin}%</strong></div>
    </div>
    <Subhead>Pricing experiments</Subhead>
    <div className="field-stack">
      {[["Entry price — what does this include?", 0], ["Standard price — what does this include?", 1], ["Premium price — what extra outcome or support is included?", 2]].map(([label, i]) => <Field key={label} label={label} rows={2} value={values[`pricing-exp-${i}`] || ""} onChange={(v) => setValue(`pricing-exp-${i}`, v)} testid={`pricing-exp-${i}`} />)}
    </div>
  </>;
}

function CompetitorsBody({ values, setValue }) {
  return <>
    <div className="table-scroll"><table className="mini-table">
      <thead><tr>{COMPETITOR_COLUMNS.map((c) => <th key={c}>{c}</th>)}</tr></thead>
      <tbody>{[0, 1, 2, 3, 4].map((r) => <tr key={r}>{COMPETITOR_COLUMNS.map((_, c) => <td key={c}><input className="mini-input" value={values[`competitors-t-${r}-${c}`] || ""} onChange={(e) => setValue(`competitors-t-${r}-${c}`, e.target.value)} data-testid={`competitor-${r}-${c}`} /></td>)}</tr>)}</tbody>
    </table></div>
    <Subhead>Your differentiation</Subhead>
    <div className="field-stack">{DIFFERENTIATION.map((d, i) => <Field key={d} label={d} rows={2} value={values[`competitors-d-${i}`] || ""} onChange={(v) => setValue(`competitors-d-${i}`, v)} testid={`competitors-d-${i}`} />)}</div>
  </>;
}

function MarketingBody({ tool, values, setValue }) {
  return <>
    <Fields tool={tool} values={values} setValue={setValue} />
    <Subhead>Content ideas</Subhead>
    <div className="field-stack">{MARKETING_IDEAS.map(([name, prompt], i) => <Field key={name} label={`${name} — ${prompt}`} rows={2} value={values[`marketing-idea-${i}`] || ""} onChange={(v) => setValue(`marketing-idea-${i}`, v)} testid={`marketing-idea-${i}`} />)}</div>
  </>;
}

function ChecklistBody({ done, setDone }) {
  return <div className="day-list">{LAUNCH_PHASES.map(([range, task], i) => <label className="day-row" key={range}><input type="checkbox" checked={done.includes(i + 10)} onChange={() => setDone((current) => current.includes(i + 10) ? current.filter((x) => x !== i + 10) : [...current, i + 10])} data-testid={`checklist-day-${i + 1}`} /><span className="check-circle">{done.includes(i + 10) && <Check size={12} />}</span><span><b className="day-range">{range}</b>{task}</span></label>)}</div>;
}

function WhatsappBody({ values, setValue }) {
  return <div className="field-stack">{WHATSAPP_SCRIPTS.map(([name, template], i) => <Field key={name} label={name} rows={3} value={values[`whatsapp-script-${i}`] ?? template} onChange={(v) => setValue(`whatsapp-script-${i}`, v)} testid={`whatsapp-script-${i}`} />)}</div>;
}

function EditableTable({ columns, blank, storageKey, values, setValue, computed }) {
  const rows = parseJSON(values[storageKey], []);
  const save = (next) => setValue(storageKey, JSON.stringify(next));
  const update = (i, key, v) => save(rows.map((r, idx) => (idx === i ? { ...r, [key]: v } : r)));
  return <>
    <div className="table-scroll"><table className="mini-table">
      <thead><tr>{columns.map((c) => <th key={c.key}>{c.label}</th>)}{computed && <th>{computed.label}</th>}<th /></tr></thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i}>
            {columns.map((c) => <td key={c.key}>{c.options ? <select className="mini-input" value={row[c.key]} onChange={(e) => update(i, c.key, e.target.value)} data-testid={`${storageKey}-${i}-${c.key}`}>{c.options.map((o) => <option key={o}>{o}</option>)}</select> : <input className="mini-input" type={c.type || "text"} value={row[c.key]} onChange={(e) => update(i, c.key, e.target.value)} data-testid={`${storageKey}-${i}-${c.key}`} />}</td>)}
            {computed && <td className="computed-cell">{computed.render(row)}</td>}
            <td><button className="icon-button row-del" onClick={() => save(rows.filter((_, idx) => idx !== i))} data-testid={`${storageKey}-del-${i}`} aria-label="Remove row"><Trash2 size={13} /></button></td>
          </tr>
        ))}
        {rows.length === 0 && <tr><td colSpan={columns.length + 2} className="empty-row">Nothing here yet — add your first row below.</td></tr>}
      </tbody>
    </table></div>
    <button className="outline-button add-row" onClick={() => save([...rows, { ...blank }])} data-testid={`${storageKey}-add`}><Plus size={14} /> Add row</button>
  </>;
}

function FinanceBody({ values, setValue }) {
  const [tab, setTab] = useState("dashboard");
  const s = financeSummary(values);
  const plan = parseJSON(values["finance-plan"], []);
  const setPlanRow = (i, key, v) => { const next = Array.from({ length: 12 }, (_, idx) => plan[idx] || {}); next[i] = { ...next[i], [key]: v }; setValue("finance-plan", JSON.stringify(next)); };
  const tabs = [["dashboard", "Dashboard"], ["sales", "Sales"], ["expenses", "Expenses"], ["customers", "Customers"], ["plan", "Monthly Plan"]];
  const stats = [["Revenue", s.revenue], ["Expenses", s.expenses], ["Profit", s.profit], ["Orders", s.orders], ["Average order value", s.aov], ["Cash collected", s.cash]];
  return <>
    <div className="fin-tabs">{tabs.map(([id, label]) => <button key={id} className={tab === id ? "on" : ""} onClick={() => setTab(id)} data-testid={`finance-tab-${id}`}>{label}</button>)}</div>
    {tab === "dashboard" && <>
      <div className="stat-grid">{stats.map(([label, value]) => <div className="stat-card" key={label} data-testid={`finance-stat-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}><span>{label}</span><strong>{label === "Orders" ? value : `₹${Number(value).toLocaleString("en-IN")}`}</strong></div>)}</div>
      <Subhead>Weekly review</Subhead>
      <div className="review-list">{WEEKLY_REVIEW.map(([question, hint]) => <div className="review-row" key={question}><b>{question}</b><span>{hint}</span></div>)}</div>
      <div className="formula-note">This dashboard updates from your Sales and Expenses rows. The Excel download recalculates everything automatically.</div>
    </>}
    {tab === "sales" && <EditableTable columns={SALES_COLUMNS} blank={SALES_BLANK} storageKey="finance-sales" values={values} setValue={setValue} computed={{ label: "Total", render: (row) => `₹${(Number(row.qty || 0) * Number(row.price || 0)).toLocaleString("en-IN")}` }} />}
    {tab === "expenses" && <EditableTable columns={EXPENSE_COLUMNS} blank={EXPENSE_BLANK} storageKey="finance-expenses" values={values} setValue={setValue} />}
    {tab === "customers" && <EditableTable columns={CUSTOMER_COLUMNS} blank={CUSTOMER_BLANK} storageKey="finance-customers" values={values} setValue={setValue} />}
    {tab === "plan" && <>
      <div className="table-scroll"><table className="mini-table">
        <thead><tr><th>Month</th><th>Revenue Target</th><th>Expense Target</th><th>Notes</th></tr></thead>
        <tbody>{Array.from({ length: 12 }, (_, i) => <tr key={i}><td className="computed-cell">Month {i + 1}</td><td><input className="mini-input" type="number" value={plan[i]?.revenueTarget || ""} onChange={(e) => setPlanRow(i, "revenueTarget", e.target.value)} data-testid={`plan-${i}-revenue`} /></td><td><input className="mini-input" type="number" value={plan[i]?.expenseTarget || ""} onChange={(e) => setPlanRow(i, "expenseTarget", e.target.value)} data-testid={`plan-${i}-expense`} /></td><td><input className="mini-input" value={plan[i]?.notes || ""} onChange={(e) => setPlanRow(i, "notes", e.target.value)} data-testid={`plan-${i}-notes`} /></td></tr>)}</tbody>
      </table></div>
      <div className="formula-note">Actual revenue and expenses fill in automatically from your Sales and Expenses tabs inside the Excel download.</div>
    </>}
  </>;
}

export function ToolBody(props) {
  switch (props.tool.id) {
    case "idea": return <IdeaBody {...props} />;
    case "pricing": return <PricingBody {...props} />;
    case "competitors": return <CompetitorsBody {...props} />;
    case "marketing": return <MarketingBody {...props} />;
    case "checklist": return <ChecklistBody {...props} />;
    case "whatsapp": return <WhatsappBody {...props} />;
    case "finance": return <FinanceBody {...props} />;
    default: return <Fields {...props} />;
  }
}
