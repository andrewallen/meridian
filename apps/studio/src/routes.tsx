import {
  CalendarDays, Ticket, MapPin, Network, Wallet, Files, Sun, LayoutGrid, Clapperboard
} from "lucide-react";
import { names, type Category } from "./catalogue";

export const areas = [
  {id:"catalogue", label:"Catalogue", icon:<LayoutGrid/>},
  {id:"northbank", label:"Northbank Festival", icon:<Clapperboard/>},
];

function group(title:string, icon:React.ReactNode, pages:Record<string,string>) {
  return {title, icon, collapsible:true, defaultExpanded:false,
    items:Object.entries(pages).map(([id,label])=>({id,label,icon}))};
}

export const sections = [
  group("Briefing", <Sun/>, {today:"Today", decisions:"Decisions", activity:"Activity"}),
  group("Programme", <CalendarDays/>, {schedule:"Schedule", films:"Films", changes:"Changes"}),
  group("Box office", <Ticket/>, {sales:"Sales", bookings:"Bookings", refunds:"Refunds", attendance:"Attendance"}),
  group("Venues", <MapPin/>, {venues:"Directory", availability:"Availability", access:"Access checks"}),
  group("Supply chain", <Network/>, {suppliers:"Suppliers", dependencies:"Dependencies", equipment:"Equipment", orders:"Orders", deliveries:"Deliveries", types:"Relationship types"}),
  group("Finance", <Wallet/>, {overview:"Financial overview", statement:"Income and costs", reconciliation:"Box office reconciliation", cash:"Cash forecast", commitments:"Commitments", invoices:"Invoices", scenarios:"Scenarios", report:"Management report"}),
  group("Documents", <Files/>, {agreements:"Agreements", running:"Running orders", reports:"Reports"}),
];

export const pages = sections.flatMap(s=>s.items.map(i=>({...i,group:s.title})));
export const records = [
  ["screening","After the Rain","schedule"],["tonight","Tonight’s screenings","schedule"],
  ["batch","Batch B-14","bookings"],["change","Change 02","commitments","order"],
  ["order","PO-104","commitments"],["invoice","INV-208","invoices"],
  ["lantern-account","Lantern account","statement"],["agreement","Lantern hire · Revision 3","agreements"],
  ["kit","Kit L17","equipment"],["hold","Hold H-17","equipment","kit"],
].map(([id,label,parent,via])=>({id,label,parent,via}));
export const destinations = new Map([...pages,...records].map(item=>[item.id,item]));
export const record = (id:string)=>records.find(r=>r.id===id);
export const owner = (id:string)=>pages.find(p=>p.id===(record(id)?.parent??id));
export const title = (id:string)=>destinations.get(id)?.label ?? id;
export const isGroup = (id:string): id is Category=>names.some(label=>label===id);
export const retired = ["example","station-returns","finance"];
const aliases:Record<string,[Category,string]> = {
  workspace:["Layout and navigation","Workspace"], charts:["Charts","Bar chart"],
  timeline:["Information","Timeline"],overlays:["Layout and navigation","Overlays"],
};
export function fromHash(){
  const hash=location.hash.slice(1);
  if(Object.hasOwn(aliases,hash)) return {id:aliases[hash][0],anchor:aliases[hash][1]};
  if(retired.includes(hash))return {id:"Retired example"};
  if(hash==="northbank")return {id:"today"};
  const [area,key]=hash.split("/");
  if(area==="northbank"&&destinations.has(key))return {id:key};
  if(area==="catalogue"){
    const group=names.find(g=>encodeURIComponent(g)===key);
    if(group)return {id:group};
  }
  return {id:"Controls"};
}
export function address(id:string){
  // A record may be opened by an explicit fictional link. Never write the
  // selected record or any filter, query or field value into browser history.
  return isGroup(id)?"#catalogue/"+encodeURIComponent(id):owner(id)?"#northbank/"+owner(id)!.id:"#catalogue";
}
