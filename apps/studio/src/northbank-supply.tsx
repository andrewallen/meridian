import { useState } from "react";
import {
  BooleanField, Button, CollapsibleSection, DataTable, KeyValueList, Matrix, MetricBand, Notice,
  Panel, RecordPreview, RelationshipDiagram, SelectMenu, Status, useRecords, WorkspacePage,
} from "@meridian/design-system";
import type { NorthbankProps } from "./northbank";
import { screenings } from "./northbank-data";
import { money, orders, suppliers, sum, uplift } from "./northbank-finance-model";
import {
  defaults, entities, evidence, exposure, reachable, type Connection, type Entity, type Policy,
} from "./northbank-supply-model";
const names:Record<string,string> = {
  dependencies:"Dependencies", suppliers:"Suppliers", equipment:"Equipment", types:"Relationship types",
  orders:"Orders", deliveries:"Deliveries", kit:"Kit L17", hold:"Hold H-17",
};
const key=(r:{id:string})=>r.id;
const format=(v:string|number)=>money(Number(v));
const bookingWindows:{show:Entity;start:number;end:number;tickets:number}[]=[
  {show:"rain",start:17*60,end:21*60+15,tickets:screenings[5].tickets},
  {show:"drift",start:21*60+15,end:23*60+45,tickets:screenings[7].tickets},
];

function Orders({festival,go}:NorthbankProps) {
  const lines=orders.map(r=>({...r,open:r.outstanding+(r.id==="PO-104"&&festival.approved?uplift:0)}));
  return <>
    <MetricBand items={[
      {label:"Orders",value:lines.length,sub:"All approved orders"},
      {label:"Invoiced",value:money(sum(lines,r=>r.posted)),sub:"Posted allocations"},
      {label:"Open",value:money(sum(lines,r=>r.open)),sub:festival.approved?"Includes Change 02":"Excludes proposals"},
    ]}/>
    <DataTable label="Purchase orders" advanced pageSize={10} rowKey={key} rows={lines} columns={[
      {label:"Order",priority:"identifier",value:key,format:(_,r)=><RecordPreview record={{
        id:r.id,title:r.id,context:r.supplier+" · "+r.category,value:money(r.posted+r.open),
        summary:money(r.open)+" outstanding",details:<KeyValueList rows={[["Posted",money(r.posted)],["Open",money(r.open)]]}/>,
        actions:r.id==="PO-104"?<Button onClick={()=>go("order")}>Open PO-104</Button>:
          r.supplier==="Kite Projection"?<Button onClick={()=>go("invoice")}>Shared invoice INV-208</Button>:
            <Button onClick={()=>go("invoices")}>Invoice register</Button>,
      }}/>},
      {label:"Supplier",value:r=>r.supplier,priority:"primary"},
      {label:"Account",value:r=>r.category,priority:"secondary"},
      {label:"Invoiced",value:r=>r.posted,numeric:true,sum:true,priority:"secondary",format},
      {label:"Open",value:r=>r.open,numeric:true,sum:true,priority:"primary",format},
    ]}/>
  </>;
}
function Suppliers({go}:NorthbankProps) {
  const entries=suppliers.map(name=>{
    const lines=orders.filter(r=>r.supplier===name);
    return {name, lines, type:lines[0]?.category ?? (name.endsWith("Hire")?"Equipment hire":"Alternative")};
  });
  return <DataTable label="Supplier directory" rows={entries} pageSize={10} rowKey={r=>r.name} columns={[
    {label:"Supplier",priority:"identifier",value:r=>r.name,format:(_,r)=><RecordPreview record={{
      id:r.name,title:r.name,context:r.type,value:r.lines.length+" orders",
      details:<p>{r.lines.map(l=>l.id).join(" · ")||"No direct order. Verify the supply path before booking."}</p>,
      actions:<Button onClick={()=>go(r.lines.length?"orders":"dependencies")}>{r.lines.length?"Order register":"Explore dependencies"}</Button>,
    }}/>},
    {label:"Service",value:r=>r.type,priority:"primary"},
    {label:"Orders",value:r=>r.lines.length,numeric:true,priority:"primary"},
    {label:"Recorded",value:r=>sum(r.lines,l=>l.posted),numeric:true,priority:"secondary",format},
  ]}/>;
}
function Kit({go,festival,page,setFestival}:NorthbankProps) {
  const {approved,expired,confirmed}=festival;
  return <>
    <Panel title={page==="kit"?"Northlight Hire · digital projector":"After the Rain · projection"}
      tools={<Status tone={expired?"critical":confirmed?"ok":"review"}>{expired?"Expired":confirmed?"Confirmed":"On hold"}</Status>}>
      <KeyValueList rows={[
        ["Supplier","Kite Projection → Northlight Hire"],["Unit","L17"],
        ["H-17","14 May · 17:00–21:15"],["Deadline","Confirm by 11:30"],
        ["Evidence","H-17 · confirmation rev 2 · line 3 · checked 10:10"],
        ["Later reservation","H-18 · Drift · 21:15–23:45"],
      ]}/>
      <Notice quiet tone={expired?"critical":"info"} title={expired?"A fresh confirmation is required":"Keep the two reservations separate"}>
        Handover starts at 21:15. H-17 has no bearing on the second booking or the final payment.
      </Notice>
      <div className="m-context-actions">
        {page==="kit"?<Button emphasis="primary" onClick={()=>go("hold")}>Inspect H-17</Button>:
          <Button emphasis="primary" disabled={confirmed||expired||approved} onClick={()=>setFestival(f=>({...f,confirmed:true}))}>
            {confirmed?"Booking confirmed":"Confirm H-17"}</Button>}
        <Button emphasis="secondary" onClick={()=>go("change")}>Review Change 02</Button>
        <Button emphasis="text" onClick={()=>go("screening")}>After the Rain</Button>
        <Button emphasis="text" onClick={()=>go("dependencies")}>Trace dependencies</Button>
      </div>
    </Panel>
    {page==="hold"&&!approved&&<BooleanField label="Simulate hold expiry" checked={expired}
      onChange={expired=>setFestival(f=>({...f,expired,confirmed:false}))}/>}
  </>;
}
function Equipment({go,festival,page}:NorthbankProps) {
  const delivery=page==="deliveries";
  const rows=[
    {id:"L17",supplier:"Northlight Hire",arrival:"16:30",ready:"17:00",status:festival.expired?"Expired":festival.confirmed?"Confirmed":"Held",ref:"H-17",vehicle:"Van 7"},
    {id:"E09",supplier:"Eastbank Hire",arrival:"20:00",ready:"20:30",status:festival.substitute?"Scenario only":"Unverified",ref:"Quote C",vehicle:"Van 8"},
  ];
  return <>
    <Panel title={delivery?"Lantern · delivery windows":"Projectors · opening evening"}>
      <DataTable label={delivery?"Deliveries":"Equipment"} rows={rows} searchable={false} rowKey={key} columns={[
        {label:"Unit",value:key,priority:"identifier",format:(_,r)=><Button emphasis="text" onClick={()=>go(r.id==="L17"?"kit":"dependencies")}>{r.id}</Button>},
        {label:"Hire company",value:r=>r.supplier,priority:"primary"},
        {label:"Status",value:r=>r.status,priority:"primary"},
        {label:"Evidence",value:r=>r.ref,priority:"secondary"},
        {label:"Vehicle",value:r=>r.vehicle,priority:delivery?"primary":"secondary"},
        {label:"Arrival",value:r=>r.arrival,priority:delivery?"primary":"secondary"},
        {label:"Ready",value:r=>r.ready,priority:"primary"},
      ]}/>
    </Panel>
    <Notice title="Quote C · independent equipment" tone="review"
      action={<Button emphasis="text" onClick={()=>go("dependencies")}>Check alternatives</Button>}>
      Arc AV needs 30 minutes for setup after delivery at 20:00. Only Drift could use E09.
    </Notice>
  </>;
}

const groups: {label:string;members:Entity[];column:0|1|2}[]=[
  {label:"Screenings",members:["rain","drift","filmA","filmD","batch"],column:0},
  {label:"Venues",members:["main","lantern","foundry","hall"],column:0},
  {label:"Evidence",members:["agreement","clause","rightsA","rightsD","change"],column:0},
  {label:"Services",members:["first","late","dayCrew","nightCrew","setup","handover"],column:1},
  {label:"Contractors",members:["kite","beam","arc","hold","booking","quoteB","quoteC"],column:1},
  {label:"Finance",members:["order","hire","crew","invoice","terms"],column:1},
  {label:"Equipment",members:["L17","E09","screen","power"],column:2},
  {label:"Hire companies",members:["north","east"],column:2},
  {label:"Transport",members:["vanA","vanB","delivery","backup"],column:2},
];
function network(links:Connection[],expanded:string) {
  const included = new Set(links.flatMap(l=>[l.from,l.to]));
  const nodes:{id:string;label:string;detail:string;column:0|1|2}[]=[];
  const groupOf=new Map<Entity,string>();
  for(const {label,column,members} of groups) {
    const active=members.filter(id=>included.has(id));
    if(!active.length)continue;
    const expand=expanded===label;
    if(!expand)nodes.push({id:label,label,column,detail:active.length+(active.length===1?" entity":" entities")});
    for(const id of active) {
      groupOf.set(id,expand?id:label);
      if(expand)nodes.push({id,column,label:entities[id],detail:label});
    }
  }
  const paths=new Map<string,{id:string;from:string;to:string;verbs:Set<string>;provisional:boolean}>();
  for(const link of links){
    const from=groupOf.get(link.from)!,to=groupOf.get(link.to)!;
    if(from===to)continue;
    const id=from+"-"+to;
    const path=paths.get(id)??{id,from,to,verbs:new Set<string>(),provisional:false};
    path.verbs.add(link.verb);
    path.provisional ||= link.status!=="Confirmed";
    paths.set(id,path);
  }
  return {label:"Supply relationships",nodes,links:[...paths.values()].map(({verbs,...path})=>({
    ...path,label:[...verbs].join(" / "),
  }))};
}
// Keep immediate neighbours on either side of the selected entity. A loop
// can add a reverse edge, but never a second instance of an asset.
function neighbours(links:Connection[],selected:Entity) {
  const ids=new Set(links.flatMap(link=>[link.from,link.to]));
  const nodes=[...ids].map(id=>{
    const incident=links.filter(l=>l.to===id||l.from===id);
    const column:0|1|2=id===selected?1:incident.some(l=>l.to===id)?2:0;
    const detail=id===selected?"Selected":[...new Set(incident.map(l=>l.status))].join(" / ");
    return {id,label:entities[id],column,detail};
  });
  return {label:"Supply relationships",nodes,links:links.map(link=>({
    id:link.id,from:link.from,to:link.to,label:link.verb,provisional:link.status!=="Confirmed",
  }))};
}
function Connections({links,focus,go}:{
  links:Connection[];focus:(id:Entity)=>void;go:NorthbankProps["go"];
}) {
  return <DataTable label="Relationship register" rows={links} rowKey={key} pageSize={8}
    columns={[
      {label:"Source",priority:"identifier",value:r=>entities[r.from],format:(_,r)=><RecordPreview record={{
        title:entities[r.from],id:r.id,context:r.verb,value:entities[r.to],source:r.source,
        summary:r.status+" · "+r.interval,
        details:<KeyValueList rows={[
          ["Relationship",r.id],["Source",r.source],["Scope",r.scenario],["Window",r.interval],
          ["First recorded",r.recordDate],["Checked",r.checked],["Evidence",r.status],
        ]}/>,
        actions:<div className="m-context-actions">
          <Button emphasis="text" onClick={()=>focus(r.from)}>Focus source</Button>
          <Button emphasis="text" onClick={()=>focus(r.to)}>Focus target</Button>
          {(r.from==="hold"||r.to==="hold") && <Button onClick={()=>go("hold")}>Inspect H-17</Button>}
          {r.from==="invoice"&&<Button onClick={()=>go("invoice")}>Inspect INV-208</Button>}
        </div>,
      }}/>},
      {label:"Relationship",value:r=>r.verb,priority:"primary"},
      {label:"Target",value:r=>entities[r.to],priority:"primary"},
      {label:"Status",value:r=>r.status,priority:"primary"},
      {label:"Evidence",value:r=>r.source,priority:"secondary"},
      {label:"Window",value:r=>r.interval,priority:"secondary"},
    ]}/>;
}

function Source({link}:{link:Connection}) {
  return <>
    <Status tone={link.status==="Confirmed"?"ok":link.status==="Expired"?"critical":"review"}>{link.status}</Status>
    {" "}{link.source}
  </>;
}

function Impact({links,props,focused}:{links:Connection[];props:NorthbankProps;focused:boolean}) {
  const {go,festival,setFestival} = props;
  const {outage}=festival;
  const {affected,total}=exposure(links,!outage,bookingWindows);
  const alternative=links.find(l=>l.from==="quoteC"&&l.to==="E09");
  const verified=alternative?.status==="Confirmed";
  const first=links.find(l=>l.from==="hold"&&l.to==="L17");
  const suppliers=links.filter(l=>l.verb==="subcontracts" && l.to==="north");
  const asset=links.find(l=>l.from==="north"&&l.to==="L17");
  const reservations=links.filter(l=>l.verb==="reserves"&&l.to==="L17");
  return <>
    <MetricBand items={[
      {label:"Tickets exposed",value:total,role:"primary",sub:first&&first.status!=="Expired"?"Kit L17 · scenario":"Incomplete · check H-17"},
      {label:"Affected screenings",value:affected.size,sub:outage?"17:00–midnight":"17:00–20:00"},
    ]}/>
    <p>{affected.size>0 ? <strong>{Array.from(affected,([show,tickets])=>entities[show]+" ("+tickets+")").join(" + ")}</strong> :
      "No exposure identified in the available bookings."} Each screening counts once across all supply routes.</p>
    <Status tone={verified?"ok":"review"}>
      {alternative?"E09 · 20:30 · "+(verified?"Verified in scenario":"Delivery unverified"):"E09 · No quote on file"}
    </Status>
    {focused&&<>
      <div className="m-context-actions">
        <BooleanField checked={outage} label="Full evening outage" onChange={outage=>setFestival(f=>({...f,outage}))}/>
        {alternative&&<BooleanField checked={verified} label="Assume verified E09 delivery" onChange={substitute=>setFestival(f=>({...f,substitute}))}/>}
      </div>
      <Panel title="Suppliers" treatment="ruled">
        <div role="group" aria-label="Suppliers">
          {asset&&suppliers.length>0&&<KeyValueList rows={suppliers.map(link=>({
            key:entities[link.from],value:<>{link.verb} to {entities[link.to]} · <Source link={link}/></>,
          }))}/>}
          {(!asset||suppliers.length<2)&&<p>The supplier evidence is incomplete. Do not assume independent cover.</p>}
        </div>
      </Panel>
      <Panel title="Shared equipment" treatment="ruled">
        {asset&&<p>{entities[asset.from]} supplies Kit L17 · <Source link={asset}/></p>}
        <KeyValueList rows={reservations.map(link=>({
          key:entities[link.from],value:<>{link.interval} · <Source link={link}/></>,
        }))}/>
        <div className="m-context-actions">
          {asset&&<Button emphasis="secondary" onClick={()=>go("kit")}>Inspect Kit L17</Button>}
          {asset&&first&&<Button emphasis="text" onClick={()=>go("hold")}>Why affected? H-17</Button>}
        </div>
      </Panel>
      <Panel title="Affected screenings" treatment="ruled">
        <div role="group" aria-label="Affected screenings">
          <KeyValueList rows={bookingWindows.map(({show})=>({
            key:entities[show],value:affected.has(show)?affected.get(show)+" tickets · "+(show==="rain"?"H-17":"H-18"):
              show==="rain"?"Hold unavailable":!outage?"Outside outage window":"Covered by E09 in scenario",
          }))}/>
        </div>
        <p>Exposure starts at setup. Calculate refunds separately.</p>
        <Button emphasis="text" onClick={()=>go("schedule")}>View screenings</Button>
      </Panel>
      <Panel title="Evidence and alternatives" treatment="ruled">
        {alternative?<><p>Quote C · <Source link={alternative}/></p>
          <p>Kit E09 can be ready at 20:30. It misses the 17:00 setup for After the Rain and could cover Drift from 21:15.</p>
          <Button emphasis="text" onClick={()=>go("deliveries")}>Inspect Quote C</Button></>:
          <p>There is no independent quote to verify at this time.</p>}
      </Panel>
    </>}
  </>;
}
function Dependencies(props:NorthbankProps) {
  const {festival,go,setFestival}=props;
  const records=useRecords();
  const [policy,update]=useState<Policy>(defaults);
  const [focus,setFocus]=useState<Entity>();
  const [expanded,expand]=useState("");
  const [depth,setDepth]=useState("2 connections");
  const [direction,orient]=useState("Both directions");
  const [status,filter]=useState("All evidence");
  const [view,display]=useState("Overview");
  const links = evidence(festival,policy);
  const available=new Set(links.flatMap(l=>[l.from,l.to]));
  const eligible=links.filter(l=>status==="All evidence"||l.status===status);
  const selected=focus&&available.has(focus)?focus:undefined;
  const visible=selected?reachable(eligible,selected,Number(depth[0]),direction):eligible;
  const seen=new Set(visible.flatMap(l=>[l.from,l.to]));
  const map=view==="Relationships";
  const focused=view==="Outage impact";
  const explore=map||view==="Overview";
  const direct=visible.filter(link=>link.from===selected||link.to===selected);
  const scope=[policy.time,explore&&status,explore&&selected&&depth,explore&&selected&&direction].filter(Boolean).join(" · ");
  function changePolicy(next:Policy) {
    records.close();
    clearFocus();
    update(next);
  }
  function clearFocus() {
    expand("");
    setFocus(undefined);
  }
  function inspect(id:Entity) {
    records.close();
    display("Relationships");
    setFocus(id);expand("");
  }
  function reset() {
    changePolicy(defaults);filter("All evidence");display("Overview");
    orient("Both directions");setDepth("2 connections");
    setFestival(f=>({...f,substitute:false,outage:true}));
  }
  const controls=<div className="m-context-actions">
    {!focused&&<Button emphasis="secondary" onClick={()=>display("Outage impact")}>Outage impact</Button>}
    {!map&&<Button emphasis="text" onClick={()=>display("Relationships")}>Explore relationships</Button>}
    {explore&&<>
      <Button emphasis={selected==="L17"?"primary":"secondary"} aria-pressed={selected==="L17"}
        onClick={()=>selected==="L17"?clearFocus():inspect("L17")}>Focus L17</Button>
      {available.has("north")&&<Button emphasis="text" onClick={()=>inspect("north")}>Expand Northlight Hire</Button>}
      {map&&selected&&<Button emphasis="text" onClick={clearFocus}>All groups</Button>}
      {map&&expanded&&<Button emphasis="text" onClick={()=>expand("")}>Collapse group</Button>}
    </>}
  </div>;
  return <>
    <Panel title={focused?"Kit L17 · outage impact":map?"Relationship explorer":view==="Overview"?"Evening service":view} tools={<>
      <SelectMenu label="Dependency view" value={view} options={["Overview","Outage impact","Relationships","Shared equipment"]} onValueChange={display}/>
      <Button emphasis="text" onClick={reset}>Reset view</Button>
    </>}>
      {(focused||explore)&&<Impact links={links} props={props} focused={focused}/>}
      {controls}
      <CollapsibleSection summary={explore?"View filters · "+scope:"Time · "+scope}>
        <div className="m-context-actions">
          <SelectMenu label="Evidence time" value={policy.time} options={["13 May · 16:00",defaults.time,"14 May · 11:31"]} onValueChange={time=>changePolicy({...policy,time})}/>
          {explore&&<>
            <SelectMenu label="Focus" value={selected??""} options={[{value:"",label:"All entities"},...[...available].map(id=>({value:id,label:entities[id]}))]}
              onValueChange={id=>id?inspect(id as Entity):clearFocus()}/>
            <SelectMenu label="Evidence status" options={["All evidence","Confirmed","Proposed","Held","Expired","Unverified","Inferred"]} value={status} onValueChange={filter}/>
            {selected&&<>
              <SelectMenu label="Connections away" options={["1 connection","2 connections","3 connections","4 connections"]} value={depth} onValueChange={setDepth}/>
              <SelectMenu label="Direction" options={["Both directions","Incoming","Outgoing"]} value={direction} onValueChange={orient}/>
            </>}
          </>}
        </div>
      </CollapsibleSection>
      {explore&&<>
        <p role="status">{seen.size} entities · {visible.length} relationships {selected?"· "+entities[selected]:""}</p>
        {map&&<>
          <p>{selected?"The diagram shows direct relationships. The register follows the selected depth.":
            "Expand a group and choose an entity to inspect its evidence."} Dashed lines include provisional claims. Network filters leave the ticket count unchanged.</p>
          <RelationshipDiagram network={selected?neighbours(direct,selected):network(visible,expanded)} selectedId={selected??""}
            onSelect={id=>groups.some(g=>g.label===id)?expand(id):inspect(id as Entity)}/>
          {selected&&direct.length>0&&<Panel title={"Direct relationships · "+entities[selected]} treatment="ruled">
            <KeyValueList rows={direct.map(link=>({
              id:link.id,key:entities[link.from]+" "+link.verb+" "+entities[link.to],value:<Source link={link}/>,
            }))}/>
          </Panel>}
        </>}
      </>}
      {view==="Shared equipment"&&<>
        <ChartGroupForEquipment links={links}/>
        <p>1 means the route names this asset. A quote alone cannot establish cover. A gap indicates no permitted supporting evidence.</p>
      </>}
      <CollapsibleSection summary="Evidence and access scenarios">
        <div className="m-context-actions">
          <BooleanField label="Suspend Beam Works" checked={policy.suspend} onChange={suspend=>changePolicy({...policy,suspend})}/>
          <BooleanField label="Restrict intermediary" checked={policy.limited} onChange={limited=>changePolicy({...policy,limited})}/>
          <BooleanField label="Add monitoring loop" checked={policy.loop} onChange={loop=>changePolicy({...policy,loop})}/>
        </div>
      </CollapsibleSection>
    </Panel>
    {explore&&<Panel title="Relationship register" treatment="ruled" tools={<Button emphasis="text" onClick={()=>go("types")}>Relationship types</Button>}>
      <Connections key={JSON.stringify([policy,status,selected,direction,depth])} links={visible} focus={inspect} go={go}/>
    </Panel>}
  </>;
}

function ChartGroupForEquipment({links}:{links:Connection[]}) {
  const routes:Entity[]=["kite","beam","arc"];
  const rows=routes.filter(id=>links.some(l=>l.from===id&&l.verb==="subcontracts")).map(id=>({id,label:entities[id]}));
  const columns=[{id:"L17",label:"Kit L17"},{id:"E09",label:"Kit E09"}];
  if(!rows.length)return <p>No permitted supply routes.</p>;
  return <Matrix label="Listed equipment by contractor" rows={rows} columns={columns} cells={rows.flatMap(r=>columns.map(c=>{
    const company=links.find(l=>l.from===r.id&&l.verb==="subcontracts");
    const listed=links.find(l=>l.from===company?.to&&l.to===c.id);
    return {rowId:r.id,columnId:c.id,value:listed?1:null,status:listed?company?.status:"Unknown"};
  }))}/>;
}
function Types({go}:NorthbankProps) {
  return <Panel title="How to read a relationship">
    <p>Read from source to target. An effective window describes when the claim applies. Recorded and checked times show what a decision maker knew.</p>
    <KeyValueList rows={[
      ["Presents","A screening presents one film. The same film can return at other times."],
      ["Uses","A confirmed screening occupies one room. Other rooms may still be proposed."],
      ["Requires","A screening needs a service during a defined interval."],
      ["Subcontracts","A supplier engages another organisation. The role belongs to the contract."],
      ["Reserves","A hold names an asset, service slot and deadline. A quote is not a reservation."],
      ["Draws on","Invoice lines allocate a cost to orders. The honouring of a service link creates no payment."],
      ["Cites","An assertion relies on a specific revision or clause."],
      ["Inferred","Follow the listed evidence path to check a conclusion. Missing evidence means unknown."],
    ]}/>
    <Button emphasis="secondary" onClick={()=>go("dependencies")}>Explore relationships</Button>
  </Panel>;
}
const pages:Record<string,(props:NorthbankProps)=>React.JSX.Element> = {
  suppliers:Suppliers, orders:Orders, equipment:Equipment, deliveries:Equipment,
  dependencies:Dependencies, types:Types, kit:Kit, hold:Kit,
};
export function Supply(props:NorthbankProps) {
  const Page=pages[props.page];
  return <WorkspacePage title={names[props.page]} width="wide" scope="14 May 2027 · Opening evening">
    <Page {...props}/>
  </WorkspacePage>;
}
