import type { Festival } from "./northbank";

// Seed the fictional subledgers once. All stored amounts, allocations and
// derived values use integer pence. Totals never depend on the displayed rows.
export type Scenario = Festival["scenario"];
export const scenarios: Scenario[] = ["Existing", "Move only", "New terms", "Late receipt"];
const pound = 100;
export const uplift = 1200 * pound;
export const reserve = 15000 * pound;
export const sum = <T,>(rows: readonly T[], amount: (row: T) => number) =>
  rows.reduce((total, row) => total + amount(row), 0);
export const money = (value: number) => (value < 0 ? "−" : "") + "£" +
  (Math.abs(value) / pound).toLocaleString("en-GB", { minimumFractionDigits: value % 100 ? 2 : 0 });
export const signed = (value: number) => (value > 0 ? "+" : "") + money(value);

const seeds = [
  // Account, budget, recorded, orders outstanding, estimates, prior edition
  ["Lantern", 18000, 13000, 9000, 2000, 15500],
  ["Other venues", 78000, 48000, 20000, 10000, 72500],
  ["Production", 80000, 49000, 21000, 12000, 68000],
  ["Film rights", 60000, 35000, 14000, 8000, 52000],
  ["Staffing", 56000, 37000, 17000, 4000, 46000],
  ["Marketing", 32000, 21000, 10000, 0, 28000],
] as const;

export const suppliers = ["Lantern", "Quay", "Kite Projection", "Dockside Rights", "Crew North", "West Print",
  "Beam Works", "Northlight Hire", "Eastbank Hire", "Arc AV", ...Array.from({length: 26}, (_, i) =>
    ["Waterline", "Roundhouse", "Nightjar", "Port", "Signal", "Moonlight"][i % 6] + " " +
    ["Services", "Production", "Films", "Staff", "Media"][Math.floor(i / 6)])];

// Distribute whole-pound targets without losing the residual. PO-104 is the
// sole Lantern order. The two projection lines share a single invoice.
function share(total: number, count: number, index: number) {
  return pound * (Math.floor(total / count) + (index < total % count ? 1 : 0));
}
const accountAt = (i: number) => i === 0 ? 0 : (i - 1) % 5 + 1;
const orderIds = Array.from({length:58}, (_,i) => "PO-" + (104 + i));
const bills = Array.from({length:87}, (_,i) => ({
  id: "INV-" + (200 + i),
  order: i === 8 ? 2 : i === 7 ? 8 : i % orderIds.length,
}));
// Remaining unpaid costs are £2,000 at Lantern, £6,000 production,
// £4,000 film rights and £2,000 staffing. Lantern is partially settled.
export const invoices = bills.map(({id,order},i) => {
  const account = accountAt(order);
  const peers = bills.filter(row => accountAt(row.order) === account && row.id !== "INV-208" &&
    row.id !== "INV-203" && row.id !== "INV-204");
  const reserved = [0,0,6000,4000,2000,0][account];
  const special = i === 8 || i === 3 || i === 4;
  const amount = special ? reserved * pound : share(seeds[account][2] - reserved, peers.length,
    peers.findIndex(row => row.id === id));
  const balance = special ? amount : i === 0 ? 2000 * pound : 0;
  const paid = amount - balance;
  const lines = i === 8 ? [{order:orderIds[2], amount:4200*pound}, {order:orderIds[7], amount:1800*pound}] :
    [{order:orderIds[order], amount}];
  return {id, account, category:seeds[account][0], amount, paid, balance, lines,
    payment: paid ? "PAY-" + (400+i) : "Pending",
    due: i===8 ? "28 May" : i===0 ? "21 May" : i===3 ? "18 May" : i===4 ? "4 Jun" : "13 May",
  };
});
export const termsBill = invoices.find(i=>i.id==="INV-208")!;
export const orders = orderIds.map((id, i) => {
  const account = accountAt(i);
  const peers = orderIds.filter((_,j) => accountAt(j) === account);
  const lines = invoices.flatMap(invoice => invoice.lines.filter(line=>line.order===id));
  const outstanding = share(seeds[account][3], peers.length, peers.indexOf(id));
  const posted = sum(lines,l=>l.amount);
  const supplier = suppliers[i===7 ? 2 : i<6 ? i : 10 + (i-6) % 26];
  return {id, account, category:seeds[account][0], supplier, posted, outstanding};
});

export type Account = {
  label: string; budget: number; recorded: number; existing: number; previous: number;
  forecast: number; impact: number; ordered: number; estimate: number;
};
function aggregate(label: string, accounts: Account[]): Account {
  const result: Account = {label, budget:0, recorded:0, existing:0, previous:0, forecast:0, impact:0, ordered:0, estimate:0};
  for (const k of Object.keys(result) as (keyof Account)[]) {
    if (k !== "label") result[k] = sum(accounts, a=>a[k]);
  }
  return result;
}
export function ledger(scenario: Scenario) {
  const move = scenario !== "Existing" ? uplift : 0;
  const expenses = seeds.map(([label, budget,,, estimate, previous], index) => {
    const lines = orders.filter(o=>o.account===index);
    const recorded = sum(lines, o=>o.posted);
    const outstanding = sum(lines, o=>o.outstanding);
    const change = index===0 ? move : 0;
    const existing = recorded + outstanding + estimate*pound;
    const forecast = existing + change;
    return {label, budget:budget*pound, recorded, existing, forecast, previous:previous*pound,
      ordered:outstanding+change,estimate:estimate*pound,impact:budget*pound - forecast};
  });
  const sales = ([
    ["Tickets",200000,144000,190000,165000],["Sponsorship",100000,65000,105000,90000],
    ["Grants",40000,20000,40000,40000],["Other sales",20000,12000,21000,18000],
  ] as const).map(([label,budget,recorded,forecast,previous])=>({
    label,budget:budget*pound,recorded:recorded*pound,forecast:forecast*pound,existing:forecast*pound,
    previous:previous*pound,impact:(forecast-budget)*pound,ordered:0,estimate:(forecast-recorded)*pound,
  }));
  const income = aggregate("Income",sales);
  const costs = aggregate("Costs",expenses);
  const venues = aggregate("Venues",expenses.slice(0,2));
  const surplus = {
    label:"Surplus",budget:income.budget-costs.budget,recorded:income.recorded-costs.recorded,
    forecast:income.forecast-costs.forecast,existing:income.existing-costs.existing,
    previous:income.previous-costs.previous,impact:income.impact+costs.impact,ordered:0,estimate:0,
  };
  return {scenario,move,sales,expenses,income,costs,venues,surplus};
}
export type Ledger = ReturnType<typeof ledger>;

export function cash(scenario: Scenario) {
  const revised = scenario === "New terms" || scenario === "Late receipt";
  const late = scenario === "Late receipt";
  const posted = sum(invoices, row=>row.paid);
  const closingNow = (48000 + 217000)*pound - posted;
  let closing = closingNow;
  const inflows = [12000,4000,63000,50000];
  // Base payments exclude the two named decisions below.
  return [56000,28000,31000,20000].map((base,index)=>{
    const sponsor = index === (late ? 3 : 1) ? 10000*pound : 0;
    const invoice = index === (revised ? 2 : 1) ? termsBill.balance : 0;
    const change = scenario!=="Existing" && index===1 ? uplift : 0;
    const receipts = inflows[index]*pound + sponsor;
    const payments = base*pound + invoice + change;
    const opening = closing;
    closing += receipts-payments;
    return {label:"Week "+(index+1), date:["21 May","28 May","4 Jun","11 Jun"][index], index,
      opening, sponsor, invoice, change, receipts, payments, closing, headroom:closing-reserve};
  });
}
