import type { Festival } from "./northbank";

export const entities = {
  rain:"After the Rain", drift:"Drift", filmA:"Film F-106", filmD:"Film F-108",
  lantern:"Lantern", main:"Lantern Main", foundry:"Foundry", hall:"Foundry Main",
  first:"Early projection", late:"Late projection", L17:"Kit L17", E09:"Kit E09",
  kite:"Kite Projection", beam:"Beam Works", north:"Northlight Hire", arc:"Arc AV", east:"Eastbank Hire",
  hold:"H-17", booking:"H-18", quoteB:"Quote B", quoteC:"Quote C", order:"PO-104", change:"Change 02",
  agreement:"Agreement rev 3", clause:"Clause 4.2", hire:"PO-106", crew:"PO-111", invoice:"INV-208",
  terms:"Payment terms", dayCrew:"Day crew", nightCrew:"Night crew", screen:"Screen", power:"Power",
  vanA:"Van 7",vanB:"Van 8", delivery:"Lantern drop", backup:"Reserve drop", setup:"Early setup",
  handover:"Handover",rightsA:"Licence A",rightsD:"Licence D", batch:"Batch B-14",
};
export type Entity = keyof typeof entities;
export type Evidence = "Confirmed" | "Proposed" | "Held" | "Unverified" | "Expired" | "Inferred";
type Fact = [Entity,string,Entity,Evidence?,string?];
export type Policy = {
  time:string; limited:boolean; suspend:boolean; loop:boolean;
};
export const defaults:Policy={time:"14 May · 10:10", limited:false,suspend:false,loop:false};
export function evidence(f:Festival, policy:Policy) {
  const earlier = policy.time==="13 May · 16:00";
  // Do not project later decisions into the previous day's evidence.
  if (earlier) f={...f,approved:false,confirmed:false,expired:false,terms:false,substitute:false};
  const hold: Evidence = f.expired||(!f.confirmed&&policy.time==="14 May · 11:31")?"Expired":f.confirmed?"Confirmed":"Held";
  const move: Evidence = f.approved?"Confirmed":"Proposed";
  const sub: Evidence = f.substitute?"Confirmed":"Unverified";
  const facts: Fact[] = [
    ["rain","presents","filmA"],["drift","presents","filmD"],
    ["rain","uses",f.approved?"main":"hall"],["drift","uses","main"],
    ["main","belongs to","lantern"],["hall","belongs to","foundry"],
    ["rain","requires","first",move],["drift","requires","late"],
    ["first","engages","kite",hold],["late","engages","kite"],
    ["kite","subcontracts","north"],["beam","subcontracts","north","Proposed"],
    ["north","supplies","L17"],["arc","subcontracts","east",sub],["east","supplies","E09",sub],
    ["kite","requests","hold",hold,"H-17 · rev 2 · line 3"],
    ["hold","reserves","L17",hold,"H-17 · rev 2 · line 3"],
    ["booking","reserves","L17","Confirmed","H-18 · rev 1 · line 1"],
    ["first","has reservation","hold",hold],["late","has reservation","booking"],
    ["first","considers","quoteB","Proposed"],["late","considers","quoteC",sub],
    ["quoteB","names","beam","Proposed"],["quoteB","names","L17","Proposed"],
    ["quoteC","names","arc",sub],["quoteC","names","E09",sub],
    ["order","covers","lantern"],["order","references","agreement"],
    ["change","amends","order",move],["change","moves","rain",move],
    ["change","proposes","main",move],["agreement","contains","clause"],
    ["clause","requires","first",move],["invoice","draws on","hire"],
    ["invoice","draws on","crew"],["invoice","has","terms",f.terms?"Confirmed":"Proposed"],
    ["hire","engages","kite"],["crew","engages","kite"],
    ["dayCrew","prepares","setup"],["nightCrew","prepares","handover"],
    ["first","requires","setup"],["late","requires","handover"],
    ["screen","installed in","main"],["power","feeds","screen"],["L17","requires","power"],
    ["E09","requires","power",sub],["vanA","carries","L17",hold],["vanB","carries","E09",sub],
    ["delivery","uses","vanA",hold],["backup","uses","vanB",sub],
    ["setup","awaits","delivery",hold],["handover","considers","backup",sub],
    ["filmA","licensed by","rightsA"],["filmD","licensed by","rightsD"],
    ["batch","contains","rain"],["batch","contains","drift"],
    ["setup","requires","screen"],["handover","requires","screen"],
    ["change","cites","clause",move],["change","cites","hold",hold],
    ["change","depends on","terms",f.terms?"Confirmed":"Proposed"],
    ["first","requires","dayCrew"],["late","requires","nightCrew"],
    ["north","arranges","delivery",hold],["east","offers","backup",sub],
    ["lantern","contracts","dayCrew"],["lantern","contracts","nightCrew"],
    ["beam","shares equipment with","kite","Inferred","Beam Works → Northlight Hire ← Kite Projection"],
  ];
  // Access filtering precedes traversal and aggregation. A restricted company
  // also invalidates any assertion inferred from that company's connections.
  const permitted=(id:Entity) => !(policy.limited && id==="north") && !(policy.suspend && id==="beam");
  const receivedToday:Entity[]=["quoteC","backup","change","hold"];
  const links=facts.map(([from,verb,to,status="Confirmed",source],i)=>{
    const newFact = receivedToday.includes(from)||receivedToday.includes(to);
    const recordDate = newFact?"14 May · 09:15":"13 May · 15:00";
    const interval = [from,to].some(id=>id==="hold" || id==="first" || id==="setup")?"17:00–21:15":
      [from,to].some(id=>id==="booking" || id==="late" || id==="handover")?"21:15–23:45":"All evening";
    return {id:"R-"+(i+1),from,to,verb,status,interval,recordDate,checked:policy.time,
      source:source??"Production register · rev 2 · row "+(i+1),
      scenario:newFact?"Move":"Edition", visibility:permitted(from)&&permitted(to)&&!(policy.limited&&status==="Inferred"),newFact};
  }).filter(l=>l.visibility && !(earlier && l.newFact));
  if(policy.loop) links.push({...links[0],id:"R-loop",from:"power",to:"L17",verb:"monitors",source:"Equipment monitoring log · line 8"});
  return links;
}
export type Connection = ReturnType<typeof evidence>[number];
export function reachable(links:Connection[], root:Entity,depth:number,direction:string) {
  let frontier = new Set([root]);
  const visited=new Set(frontier);
  const result = new Set<Connection>();
  for(let step=0; step<depth && frontier.size; step++) {
    const next=new Set<Entity>();
    for(const link of links) {
      const target = direction!=="Incoming" && frontier.has(link.from) ? link.to :
        direction!=="Outgoing" && frontier.has(link.to) ? link.from : undefined;
      if (!target) continue;
      result.add(link);
      if (!visited.has(target)) next.add(target);
      visited.add(target);
    }
    frontier=next;
  }
  return Array.from(result);
}
export function exposure(links:Connection[], short:boolean, windows:{show:Entity;start:number;end:number;tickets:number}[]){
  const end=short ? 20*60 : 24*60;
  const covered = links.some(l=>l.from==="quoteC" && l.to==="E09" && l.status==="Confirmed");
  const affected=new Map<Entity,number>();
  for(const {show,start,end:finish,tickets} of windows){
    // Window starts at setup, not film time. E09 can only be ready at 20:30.
    if (start>=end || finish<=17*60 || (covered && start>=20*60+30)) continue;
    const service=links.find(l=>l.from===show&&l.verb==="requires")?.to;
    if (!service) continue;
    const booking = links.find(l=>l.from===service && l.verb==="has reservation" && l.status!=="Expired")?.to;
    if (booking && links.some(l=>l.from===booking&&l.to==="L17"&&l.status!=="Expired")) affected.set(show,tickets);
  }
  return {affected,total:[...affected.values()].reduce((a,b)=>a+b,0)};
}
