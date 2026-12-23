// Replace this fictional, already-authorised input with your own domain model.
// All projections use the same set of records. Never supply withheld rows.
export const periods = ["March 2026", "February 2026"];
export const regions = ["North", "West", "East", "South"];
const sites = ["Brook", "Clay Bank", "West Pier", "Hart Common", "Old Quay", "East Point", "Fenwick", "Mill Lane", "Grey Abbey", "North Point", "Willow", "South Quay", "Vale"];
const leads = ["Jamie Chen", "Morgan Stone", "Sam Ellis", "Riya Patel", "Alex Reed"];
const areas = ["Alder", "Beacon", "Cedar", "Dale", "Elm", "Fern", "Grove", "Hare", "Ivy", "Juniper", "Kite", "Lime", "Maple", "Oak", "Pine", "Rose"];
const features = ["Bridge", "Court", "Down", "Field", "Green", "Hill", "Lake", "Marsh", "Park", "Rise", "Shore", "Square", "Vale", "Water", "Wood"];

export function returnsFor(period: string) {
  const march = period === periods[0];
  return Array.from({ length: 240 }, (_, index) => {
    const region = regions[index % regions.length];
    const name = sites[index] ?? areas[Math.floor(index / features.length)] + " " + features[index % features.length];
    const overdue = march && index < 8;
    const pending = march && !overdue && index < 26;
    const day = march ? Math.min(20 + index, 31) : 28;
    const due = (march ? "2026-03-" : "2026-02-") + day;
    const id = due.slice(0, 7) + "-" + index;
    return {
      id, sitePath: "site/" + id, notePath: "note/" + id,
      name, region, due, lead: leads[index % leads.length],
      status: overdue ? "Overdue" : pending ? "Pending" : "Received",
      action: overdue ? "Escalated on 27 March" : pending ? "Awaiting confirmation" : "Return checked",
      detail: overdue ? "A replacement logger is due. The missing reading is still unverified."
        : pending ? "The site lead will confirm receipt before the deadline." : "The reading was checked against the field log.",
    };
  });
}
export type Site = ReturnType<typeof returnsFor>[number];
