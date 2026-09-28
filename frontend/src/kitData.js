import { BookOpen, CircleDollarSign, ClipboardList, FileSpreadsheet, MessageCircle, Search, Send, Target, Users } from "lucide-react";

export const tools = [
  { id: "idea", title: "Idea validation", eyebrow: "01 / Clarity", description: "Determine whether a specific customer has a painful enough problem to spend money solving.", icon: Target, color: "sage", quote: "Every great venture begins with a question asked honestly.", fields: ["Business idea — write the simplest version of what you want to sell", "Target customer — who exactly has the problem?", "Problem — what frustrating or expensive problem do they experience?", "Current solution — what do they do today instead?", "Why the current solution is inadequate — what is slow, expensive, confusing, unreliable or inconvenient?", "Your proposed solution — what will you help them accomplish?", "Expected price"] },
  { id: "pricing", title: "Pricing calculator", eyebrow: "02 / Money", description: "Start with three numbers: your direct cost, your desired gross margin, and the value delivered.", icon: CircleDollarSign, color: "amber", quote: "Know your numbers, and your price becomes a promise you can keep.", fields: [] },
  { id: "competitors", title: "Competitor research", eyebrow: "03 / Positioning", description: "Research alternatives customers already use — not only businesses that look like yours.", icon: Search, color: "blue", quote: "Study the field well, then grow where no one is looking.", fields: [] },
  { id: "customers", title: "Customer questionnaire", eyebrow: "04 / Demand", description: "Use these questions in conversations. Avoid pitching too early; first understand the problem.", icon: Users, color: "coral", quote: "The strongest businesses are built by listening first.", fields: ["Tell me about the last time you faced this problem.", "What was the hardest part?", "What did you do to solve it?", "How much time or money did it cost you?", "What did you dislike about the current solution?", "How often does this problem happen?", "What would a good solution need to do?", "What would make you trust a new provider?", "If this solution existed today, what would you expect to pay?", "Who else would need to approve the purchase?"] },
  { id: "plan", title: "Business plan", eyebrow: "05 / Direction", description: "A one-page business plan you can actually follow.", icon: BookOpen, color: "navy", quote: "A plan on paper turns courage into a roadmap.", fields: ["Customer — who pays?", "Problem — what painful problem are you solving?", "Solution — what exactly do you sell?", "Value proposition — why should the customer choose you?", "Offer — what is included and what is not?", "Price", "Sales channel — how will customers find and buy from you?", "Delivery — how will the customer receive the result?", "Key costs — list the biggest costs", "90-day goal — revenue / customers / profit target"] },
  { id: "marketing", title: "Marketing plan", eyebrow: "06 / Reach", description: "Choose one primary customer, one core problem, one promise and 1–2 channels first.", icon: Send, color: "violet", quote: "People cannot love what they have not heard — share your story.", fields: ["Ideal customer", "Pain / problem", "Desired outcome", "Core promise", "Offer", "Price", "Primary channel (WhatsApp / Instagram / Google / referrals / local partnerships / other)", "Call to action — what should the prospect do next?"] },
  { id: "checklist", title: "30-day checklist", eyebrow: "07 / Launch", description: "Move from idea to first sale, one small win at a time.", icon: ClipboardList, color: "green", quote: "Small steps, taken daily, build remarkable ventures.", fields: [] },
  { id: "whatsapp", title: "WhatsApp sales scripts", eyebrow: "08 / Sales", description: "Customize the brackets. Keep messages short and conversational.", icon: MessageCircle, color: "teal", quote: "A warm conversation is the shortest path to a first sale.", fields: [] },
  { id: "finance", title: "Financial tracker", eyebrow: "09 / Numbers", description: "Make the numbers visible from day one — sales, expenses, customers and a monthly plan.", icon: FileSpreadsheet, color: "gold", quote: "Measure what matters, and your venture will reward you.", fields: [] },
];

export const starterDays = ["Write your one-line offer", "Talk to three potential customers", "List five competitors", "Choose a simple starting price", "Create your first WhatsApp status", "Ask for one pre-order", "Review what you learned"];
export const marqueeWords = ["Validate", "Price", "Position", "Plan", "Market", "Launch", "Sell", "Track", "Compound"];
export const kitBenefits = ["All 9 interactive tools", "Excel, PDF & text downloads", "Your progress saved in one place"];

export const SCORECARD = ["Problem happens frequently?", "Customer already spends money?", "Problem is urgent?", "Customer is easy to reach?", "You can deliver the result profitably?"];
export const DECISIONS = ["Test now", "Change the offer", "Change the customer", "Stop"];
export const COMPETITOR_COLUMNS = ["Competitor / alternative", "Price", "Customer", "Main promise", "Strength", "Weakness", "What we can do differently"];
export const DIFFERENTIATION = ["We serve", "We solve", "Unlike", "We are different because"];
export const MARKETING_IDEAS = [["Problem post", "Explain a costly/common mistake."], ["How-to post", "Teach one useful step."], ["Proof post", "Show a result, testimonial or before/after."], ["Offer post", "Explain who the product is for and what it includes."], ["FAQ post", "Answer the top buying objection."]];
export const LAUNCH_PHASES = [
  ["Days 1–3", "Define customer + problem + desired outcome."],
  ["Days 4–6", "Interview 5–10 potential customers."],
  ["Days 7–8", "Research competitors and alternatives."],
  ["Days 9–10", "Define offer, price and guarantee/terms."],
  ["Days 11–13", "Create minimum viable version."],
  ["Days 14–15", "Create landing/WhatsApp sales message."],
  ["Days 16–18", "Contact first 20 prospects."],
  ["Days 19–21", "Deliver to first customers; collect feedback."],
  ["Days 22–24", "Improve offer based on objections."],
  ["Days 25–27", "Publish proof/testimonials and follow up."],
  ["Days 28–29", "Review revenue, costs, conversion and feedback."],
  ["Day 30", "Decide: scale, refine, reposition or stop."],
];
export const WHATSAPP_SCRIPTS = [
  ["Warm introduction", "Hi [Name], I'm helping [type of customer] solve [problem]. I noticed you [relevant context]. Would it be useful if I shared a simple way to [outcome]?"],
  ["Problem discovery", "Quick question: how are you currently handling [problem]? What is the most frustrating part?"],
  ["Offer", "Based on what you shared, I think [product/service] could help. It includes [3 key benefits] and costs [price]. If you'd like, I can show you exactly how it works."],
  ["Follow-up", "Hi [Name], just checking in on [problem]. Is this still something you want to solve? Happy to answer any questions."],
  ["Objection: “Too expensive”", "I understand. Which part feels difficult — the total price or whether the result is worth it? I can explain what's included and the expected outcome."],
  ["Close", "Great. If you're ready, I can get you started today. I'll need [next step/payment/details]."],
];
export const DEFAULT_PRICING = { direct: 250, packaging: 40, acquisition: 60, time: 100, price: 899 };
export const WEEKLY_REVIEW = [["Conversion", "Leads → customers"], ["Profitability", "Revenue → profit"], ["Cash", "Paid vs unpaid"], ["Acquisition", "Which channel creates sales?"], ["Repeat", "Which customers buy again?"]];
export const SALES_COLUMNS = [
  { key: "date", label: "Date", type: "date" },
  { key: "customer", label: "Customer" },
  { key: "product", label: "Product / Service" },
  { key: "channel", label: "Channel" },
  { key: "qty", label: "Qty", type: "number" },
  { key: "price", label: "Unit Price", type: "number" },
  { key: "status", label: "Payment Status", options: ["Unpaid", "Paid", "Partial"] },
  { key: "notes", label: "Notes" },
];
export const EXPENSE_COLUMNS = [
  { key: "date", label: "Date", type: "date" },
  { key: "category", label: "Category" },
  { key: "vendor", label: "Vendor / Description" },
  { key: "method", label: "Payment Method" },
  { key: "recurring", label: "Recurring?", options: ["No", "Yes"] },
  { key: "amount", label: "Amount", type: "number" },
  { key: "notes", label: "Notes" },
];
export const CUSTOMER_COLUMNS = [
  { key: "name", label: "Name" },
  { key: "phone", label: "Phone / Contact" },
  { key: "need", label: "Need / Problem" },
  { key: "source", label: "Source" },
  { key: "status", label: "Status", options: ["New", "Contacted", "Interested", "Customer"] },
  { key: "last", label: "Last Contact", type: "date" },
  { key: "next", label: "Next Follow-up", type: "date" },
  { key: "value", label: "Potential Value", type: "number" },
  { key: "notes", label: "Notes" },
];
export const SALES_BLANK = { date: "", customer: "", product: "", channel: "", qty: "", price: "", status: "Unpaid", notes: "" };
export const EXPENSE_BLANK = { date: "", category: "", vendor: "", method: "", recurring: "No", amount: "", notes: "" };
export const CUSTOMER_BLANK = { name: "", phone: "", need: "", source: "", status: "New", last: "", next: "", value: "", notes: "" };
