import type { Festival } from "./northbank";

// All records describe a fictional festival. The demo clock starts on opening morning.
export const opening = "Fri 14 May 2027";
export const dates = ["Fri", "Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
  .map((day, i) => day + " " + (14 + i) + " May 2027");

export const venues = [
  { name: "Foundry", capacity: 160, spaces: 6, setup: "17:00", issue: "Balcony closed" },
  { name: "Lantern", capacity: 220, spaces: 8, setup: "17:00", issue: "Separate kit required" },
  { name: "Market Hall", capacity: 190, spaces: 4, setup: "19:15", issue: "Two accessible places short" },
  { name: "Quay", capacity: 200, spaces: null, setup: "21:45", issue: "Access unverified" },
  { name: "Civic", capacity: 230, spaces: 10, setup: "20:30", issue: "Community event" },
  { name: "Riverside", capacity: 184, spaces: 6, setup: "19:45", issue: "Late sound check" },
];
export type Venue = typeof venues[number];
export const rooms = venues.flatMap(venue => [venue, {
  ...venue, name: venue.name + " Studio", capacity: 148, spaces: 3, setup: "16:30", issue: "Small room",
}]);
export const agreements = rooms.flatMap((room, i) => ["hire", "access"].map((kind, j) => ({
  id: "A-" + (101 + i * 2 + j), name: room.name + " " + kind, kind, room,
})));

const titles = [
  "Paper City", "Westbound", "Borrowed Light", "Far Shore", "Low Tide", "After the Rain", "Night Bus", "Drift",
  "First Frost", "Trestle", "Fields of Glass", "The Last Boat Home", "Kite Season", "Shoulder of the Hill",
  "The Open Gate", "Rayon", "Soundcheck", "Still Water", "Starlight Kitchen", "Kelp", "Shallows",
  "No Fixed Harbour", "Early Shift", "Clay", "In Between Trains", "Another September", "Starling",
  "Tapes for June", "Fathers and Daughters", "Playing Away", "Milk Teeth", "The World Behind the Wallpaper",
  "Wild Alleys", "A Line of Trees", "New Shoes", "Last Call", "Reed Bed", "The Exchange", "In Transit",
  "Centrepiece", "Terminal", "Small Hours", "The Story of a House at the End of a Very Long Road",
  "Fire Season", "Under the Flyover", "Found in Translation", "Turning Tides", "Lanterns", "Hotel Ada",
  "Storm Watch", "Solid Ground", "Nettle", "Salt Marsh", "Bright Morning",
];
export const films = titles.map((name, i) => ({
  id: "F-" + (101 + i), name, minutes: i === 5 ? 95 : 67 + (i * 23) % 42,
  strand: ["World cinema", "New voices", "Documentary", "Archive"][i % 4],
}));
const times = ["14:00", "15:15", "16:00", "17:30", "18:00", "19:30", "20:00", "21:45"];
const counts = [96, 121, 150, 78, 94, 184, 88, 112];
const remaining = 12_000 - counts.reduce((n, count) => n + count, 0);
const rain = 5;
export const rainId = "S-106";
export const screenings = Array.from({ length: 96 }, (_, i) => {
  const day = i < 8 ? 0 : Math.floor((i - 8) / 10) + 1;
  const venue = day ? (i * 5) % 12 : [3, 1, 2, 3, 2, 0, 3, 1][i];
  const cancelled = i === 95;
  const tickets = cancelled ? 0 : counts[i] ??
    (Math.floor(remaining / 87) + (i - 8 < remaining % 87 ? 1 : 0));
  return {
    id: "S-" + (101 + i), day, date: dates[day], film: films[i % films.length],
    venue: (day ? rooms : venues)[venue], tickets, cancelled,
    time: times[i] ?? (10 + (i - 8) % 10) + ":00",
    price: i === rain ? 15 : i === 0 || i === 6 ? 9 : 12,
  };
});
export function schedule(approved: boolean) {
  return screenings.map(row => approved && row.id === rainId ? { ...row, venue: venues[1] } : row);
}
export type Screening = typeof screenings[number];

export type Booking = {
  id: string; screening: Screening; quantity: number; amount: number; batch: string; refunded: boolean;
};
// Allocate 4,800 pairs and 2,400 singles, then 200 fully refunded pairs.
// Opening-day premiums and concessions balance. The unpaid batch includes
// all of opening day and the next 77 standard seats, worth £12,000 altogether.
export function buildBookings() {
  const bookings: Booking[] = [];
  let issued = 0;
  function book(screening: Screening, quantity: number, refunded = false) {
    bookings.push({
      id: "B-" + String(bookings.length + 1).padStart(4, "0"), screening, quantity,
      amount: quantity * (refunded ? 15 : screening.price), refunded,
      batch: refunded ? "R-04" : issued < 1_000 ? "B-14" : "B-" + (15 + Math.floor((issued - 1_000) / 1_000)),
    });
    if (!refunded) issued += quantity;
  }
  function allocate(row: Screening, n: number) {
    const pairs = Math.floor((issued + n) * 2 / 5) - Math.floor(issued * 2 / 5);
    for (let i = 0; i < n - pairs * 2; i++) book(row, 1);
    for (let i = 0; i < pairs; i++) book(row, 2);
  }
  for (const row of [screenings[rain], ...screenings.filter(s => s.id !== rainId)]) {
    const n = Math.min(row.tickets, 1000 - issued);
    if (n > 0 && n < row.tickets) {
      allocate(row, n);
      allocate(row, row.tickets - n);
    } else allocate(row, row.tickets);
  }
  // Refunds cover several showings, including the cancelled performance.
  for (let i = 0; i < 200; i++) book(screenings[95 - i % 8], 2, true);
  return bookings;
}

export type Proposal = {
  room: string; time: string; reason: string; reviewer: string;
};
export type Request = {
  authorised: boolean;
  status: "Draft" | "Submitted" | "Returned" | "Rejected" | "Approved";
  proposal: Proposal;
  saved?: Proposal;
  decision: string;
  log: Array<{ date: string; label: string; description: string }>;
};
export const unsavedRequest: Request = {
  authorised: true, status: "Draft",
  proposal: { room: "Lantern", time: "19:30", reason: "Foundry balcony closed. Move all ticket holders together.", reviewer: "" },
  decision: "",
  log: [],
};
export const roomOptions = [venues[1], venues[2], venues[3]];
export const shortTime = "19:30";
export function blockers({room, time}: Proposal) {
  const target = roomOptions.find(v => v.name === room);
  if (!target) return ["Choose a room."];
  const reasons = [];
  if (target.capacity < screenings[rain].tickets) reasons.push("Insufficient capacity.");
  if (target.spaces === null) reasons.push("Current access evidence is missing.");
  else if (target.spaces < 6) reasons.push("Six accessible places are required.");
  if (target.setup > "17:00") reasons.push("The room is unavailable at 17:00 for setup.");
  if (time !== shortTime) reasons.push("Keep the published 19:30 start to preserve ticket and equipment coverage.");
  return reasons;
}

export type DraftAction = "save" | "submit" | "return" | "reject" | "approve";
export function eligibility(s: Festival) {
  return [
    ...blockers((s.request ?? unsavedRequest).proposal),
    s.expired ? "H-17 expired. Obtain a fresh confirmation." : !s.confirmed ? "Confirm H-17 for L17." : "",
    s.terms ? "" : "Obtain revised payment terms for INV-208.",
  ].filter(Boolean);
}

// A single transition updates every projection of the change. No ledger
// mutation on retry, rejection, return or loss of authority.
export function decide(state: Festival, action: DraftAction): Festival {
  const req = state.request ?? unsavedRequest;
  const { proposal, status, log } = req;
  if (state.approved || status === "Rejected") return state;
  const editable = status !== "Submitted";
  if (editable !== (action === "submit" || action === "save")) return state;
  if (action === "submit" && (!proposal.reason.trim() || !proposal.reviewer.trim() || blockers(proposal).length)) return state;
  if (!editable && !req.authorised) return state;
  if ((action === "return" || action === "reject") && !req.decision.trim()) return state;
  if (action === "approve" && eligibility(state).length) return state;
  const next: Request["status"] = ({
    save: "Draft", submit: "Submitted", return: "Returned", reject: "Rejected", approve: "Approved",
  } as const)[action];
  const approved = action === "approve";
  const repeat = log.some(event => event.label === "Returned");
  const event = {
    date: action === "save" ? repeat ? "10:48" : "10:36" :
      action === "submit" ? repeat ? "10:50" : "10:38" : repeat ? "10:55" : "10:45",
    label: action === "save" ? "Draft saved" : next,
    description: (proposal.reviewer || "Unassigned") + " · " +
      (approved ? "PO-104 · £1,200 committed once. Venue notice drafted." : editable ?
        proposal.room + " · " + proposal.time + " · " + proposal.reason : req.decision),
  };
  return {
    ...state, approved, scenario: approved ? "New terms" : state.scenario,
    request: { authorised:req.authorised, status: next, proposal, saved: proposal, log: [event, ...log], decision: "" },
  };
}
