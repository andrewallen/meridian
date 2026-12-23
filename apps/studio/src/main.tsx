import {createRoot} from "react-dom/client";
import {Activity, useState, useRef} from "react";
import {
 About, ApplicationFrame, BrandMark, Button, ExternalLink, KeyValueList, Modal,
 Notice, Panel, RecordWorkspace, Status, WorkspacePage, WorkspaceSettings,
 notify, useAppearance, usePrivacy,
} from "@meridian/design-system";
import {version,dependencies} from "../package.json";
import "@meridian/design-system/meridian.css";
import "@meridian/design-system/gallery.css";
import {Catalogue,categories,componentIndex,names,type Category} from "./catalogue";
import {GettingStarted} from "./getting-started";
import {Operations} from "./northbank-operations";
import {Finance} from "./northbank-finance";
import {Supply} from "./northbank-supply";
import {initialFestival, type NorthbankProps} from "./northbank";
import {areas,destinations,isGroup,owner,pages,record,records,sections,title} from "./routes";
import {money,reserve,termsBill} from "./northbank-finance-model";
import {useVisits} from "./visits";

const application="Northbank Festival";
const pinKey="meridian:v4:local:meridian-studio:northbank:pins";
const defaults=["cash","tonight","kit"];
function readPins():string[]{
  try{
    const value=JSON.parse(localStorage.getItem(pinKey)??"null");
    if(Array.isArray(value))return [...new Set<string>(value.filter(key=>destinations.has(key)))];
  }catch{ /* storage optional */ }
  return defaults;
}

const lessons:Record<string,[string,string,string]>={
  Briefing:["List","Choose the next decision by deadline.","Choose a task to see its evidence and next action. Use Back to return to that decision."],
  Programme:["Table","Compare showings and find an accessible room for the affected screening.","Filter the schedule, inspect a screening and follow its related change. A full record has its own location. Back restores the result."],
  "Box office":["Table","Follow ticket revenue from bookings to the settlement evidence.","Check the screening and payment status before comparing numbers. Zero attendance and missing returns have different meanings."],
  Venues:["Key-value list","Check the room, time window and verified access evidence.","Read the hire clause before relying on the proposed room. Capacity alone does not establish access or equipment availability."],
  "Supply chain":["Relationship diagram","Identify which suppliers rely on the same equipment.","Follow a service to its physical asset and review the validity window. Verify alternatives and inspect the exact evidence before relying on cover."],
  Finance:["Explorable chart","Review budget, forecast, commitments and the cash reserve.","Compare the selected scenario with existing terms. Follow a balance into the underlying invoice. An improvement in timing can leave the projected surplus unchanged."],
  Documents:["Document","Locate the supporting revision and follow its evidence.","Search within this revision. Compare the original wording, follow a link and use Back to return to the same passage."],
};
type Guidance = [why: string, action: string, next?: string];
function guidance(id:string,section:string|undefined,festival:NorthbankProps["festival"]):Guidance|undefined{
  if(id==="invoice")return [
    termsBill.lines.map(line=>line.order+" ("+money(line.amount)+")").join(" and ")+
      " share a single "+money(termsBill.balance)+" payment. Count it once in the forecast.",
    (festival.terms?"The supplier agreed to move":"The supplier must agree before you move")+
      " the due date from 28 May to 4 June. The money stays in the bank for another week. Festival surplus is unchanged.",
    "cash"
  ];
  if(id==="tonight")return ["Review only the screenings that start from 18:00.",
    "Use Needs attention to check the evening’s issues. Open Schedule for the whole day. Back returns to the previous visit.","schedule"];
  if(id==="cash"||id==="report"&&section?.startsWith("4"))return [
    "Compare the closing balance with the "+money(reserve)+" reserve. A shortfall means cash falls below that level, even when the festival expects a surplus.",
    "Inspect INV-208 to check its due date. Moving the payment changes cash timing without changing the surplus. "+
      (festival.terms?"The supplier has agreed the revised terms.":"The revised date still needs supplier agreement."),
    id==="cash"?"invoice":"cash"
  ];
  if(id==="report"){
    if(section?.startsWith("2 "))return ["Reconcile gross sales to ticket income after refunds.","Follow the settlement batch to distinguish sales from cash received.","reconciliation"];
    if(section?.startsWith("3 "))return ["Check venue costs against the budget.","Trace the proposed uplift from the venue to its order. A room block is a separate commitment.","order"];
    if(section?.startsWith("5 "))return ["Test whether two suppliers really provide independent cover.","Follow each route to the physical asset. Check both reservation windows.","dependencies"];
    if(section?.startsWith("6 "))return ["Compare the low point under different receipt dates.","Check sponsorship timing alongside invoice terms. The same closing balance can hide a temporary shortfall.","scenarios"];
    if(section?.startsWith("7 "))return ["Check the move before notifying the audience.","Confirm capacity, access, payment terms and projection equipment before approval.","change"];
    if(section?.startsWith("8 "))return ["Trace a figure to its source.","Open a linked record and use Back to return to the same passage."];
    return ["Compare the festival forecast with the budget.","Use Document contents to move between sections. Inspect the underlying accounts before relying on the forecast.","statement"];
  }
  if(id==="change")return section==="Approval checks"?
    ["Check that the proposed move can be approved.","Verify the equipment reservation and payment terms. An expired hold or missing authority blocks approval.","hold"]:
    ["Review the proposed move and record a decision.","Save an incomplete draft or give a reason and reviewer to submit. Review the agreement before approval.","agreement"];
  if(id==="dependencies"&&section==="Affected screenings")return [
    "Check which bookings rely on this equipment during the outage.",
    "Count each screening once, even when two contractors share the kit. Compare setup time with delivery before relying on a substitute.","schedule"];
  if(id==="dependencies"&&["Suppliers","Shared equipment","Evidence and alternatives"].includes(section??""))return [
    "Check which supplier and reservation can cover the screening.",
    "Follow the hire company to the kit. A second offer using the same kit cannot cover its failure. Check delivery evidence before counting an alternative.","kit"];
  if(id==="dependencies")return section==="Relationship register"||section==="Relationship explorer"||section?.startsWith("Direct relationships")?
    ["Check how entities connect and what supports each link.","The focused diagram shows direct relationships. The register follows the selected number of connections. Use Outage impact for affected screenings.","types"]:
    ["Find shared dependencies before counting a second route as backup.","Focus on the asset, then compare the outage window with each screening. Count affected tickets only once.","types"];
  if(id==="agreement")return section?.startsWith("4.3")?
    ["Check the revised setup time.","Compare both revisions and confirm the reservation covers setup as well as the screening.","hold"]:
    ["Identify the equipment obligation in clause 4.2.","Compare the two revisions. Check the separate hold and setup time before relying on the room booking.","hold"];
  if(id==="today"||id==="decisions"){
    if(section?.includes("PO-104"))return ["Understand the cost of moving the screening.","Compare the uplift with the cash reserve before you approve the change.","cash"];
    if(section?.includes("H-17"))return ["Check the hold before it expires.","Verify the asset and the required handover window.","hold"];
    if(section==="After the Rain")return ["Compare usable places with confirmed tickets.","Check wheelchair capacity and access before choosing the room.","screening"];
  }
}

function lessonFor(id:string,section:string|undefined,festival:NorthbankProps["festival"],withheld:boolean){
  const group=owner(id)?.group??"Briefing";
  const [topic,why,action]=lessons[group];
  const topicByPage:Record<string,string>={
    change:"Text field", report:"Document", statement:"Table", invoices:"Table",
    invoice:"Key-value list", order:"Key-value list", screening:"Key-value list",
    kit:"Key-value list", hold:"Key-value list", equipment:"Table",
    agreements:"Table", agreement:"Document", commitments:"Table",
  };
  const label=topicByPage[id]??topic;
  const entry=componentIndex.find(item=>item.label===label)??componentIndex.find(item=>item.label==="Workspace")!;
  const [whyUse,detail,next]=withheld?[why,action]:guidance(id,section,festival)??[why,action];
  return {entry,whyUse,detail,next};
}

// Keep each report's inspection state independent. The programme owns its
// register and draft across visits. A mask removes private DOM immediately.
function FestivalPages(props:NorthbankProps){
  const {page}=props;
  const group=owner(page)?.group;
  const key=page!=="change"&&(group==="Finance"||group==="Supply chain")?page:group?"operations":"";
  const [seen,set]=useState<string[]>([]);
  const operations=useRef("today");
  if(key==="operations")operations.current=page;
  if(key&&!seen.includes(key))set([...seen,key]);
  return seen.map(item=>{
    const View=item==="operations"?Operations:owner(item)?.group==="Finance"?Finance:Supply;
    return <Activity key={item} mode={item===key?"visible":"hidden"}>
      <View {...props} page={item==="operations"?operations.current:item}/>
    </Activity>
  });
}

function Studio(){
  const settings=useAppearance("meridian-studio");
  const [idle,setIdle]=useState("Off");
  const privacy=usePrivacy({startMasked:false,idleMinutes:idle==="Off"?undefined:parseInt(idle)});
  const {masked}=privacy;
  const [intro,setIntro]=useState(location.hash==="#start");
  const [prefs,setPrefs]=useState(false);
  const [confirm,ask]=useState(false);
  const [pins,setPins]=useState(readPins);
  const [festival,setFestival]=useState(initialFestival);
  const [denied,deny]=useState(false);
  const withheld=masked||denied;
  const [generation,restart]=useState(0);
  const {id,go,back,backId,recent,reset,guard}=useVisits(withheld);
  const current=owner(id);
  const home=current?.id;
  const detail=record(id);
  const retired=id==="Retired example";
  const active:Category=isGroup(id)?id:"Controls";
  const [part,selectPart]=useState<string>();
  const catalogueParts=componentIndex.filter(item=>item.group===active);
  const lastTopic=catalogueParts.some(c=>c.label===part)?part:catalogueParts[0]?.label;
  const restore=(area:string)=>area==="catalogue"?(recent.find(isGroup)??"Controls"):
    (recent.find(r=>owner(r))??"today");
  const permitted=(key:string)=>destinations.has(key)&&(!withheld||!record(key));
  const visiblePins=pins.filter(permitted);
  function savePins(next:string[]){
    setPins(next);
    try{localStorage.setItem(pinKey,JSON.stringify(next))}catch{
      notify("Pin changes will last for this session only.");
    }
  }
  function pin(item:string,add:boolean){
    if(permitted(item)&&pins.includes(item)!==add)
      savePins(add?[...pins,item]:pins.filter(key=>key!==item));
  }
  function reorder(order:readonly string[]){
    if(order.length!==visiblePins.length||new Set(order).size!==order.length||
        order.some(key=>!visiblePins.includes(key)))return false;
    // A temporary mask does not remove a saved record or expose its position.
    let index=0;
    savePins(pins.map(key=>permitted(key)?order[index++]:key));
  }
  function navigate(key:string){
    setPrefs(false);setIntro(false);
    go(withheld?owner(key)?.id??key:key);
  }
  // This exercise withdraws the entire festival role, including its totals.
  // A subsequent reveal changes presentation only. A reset creates a fresh session.
  function withdrawAccess(){
    setPrefs(false);
    deny(true);
    reset(current?.id??"today");
  }
  function resetDemo(){
    deny(false);
    ask(false);setPrefs(false);
    setFestival(initialFestival);restart(n=>n+1);reset("today");
  }
  const shortcuts=withheld?[]:records.map(r=>({
    id:r.id,label:r.label,parentId:r.parent,kind:r.id==="tonight"?"view" as const:"record" as const,
    context:[owner(r.id)?.group,title(r.parent),r.via&&title(r.via)].filter(Boolean).join(" › ")
  }));
  const sidebar=current?{
    label:application,current:current.id,sections,onNavigate:navigate,
    pinned:visiblePins,onPin:pin,onReorderPins:reorder,pinScope:denied?"revoked":generation,shortcuts,currentShortcut:!withheld?detail?.id:undefined,
    resume:withheld?[]:recent.filter(key=>owner(key)&&key!==id).slice(0,2).map(key=>({
      label:title(key),context:owner(key)?.group,onSelect:()=>navigate(key)
    })),
  }:{
    label:"Catalogue",current:active,sections:[{items:names.map(label=>{
      const Icon=categories[label];return {id:label,label,icon:<Icon/>};
    })}],onNavigate:navigate,
  };
  const homeOfGroup=pages.find(p=>p.group===current?.group)?.id;
  const crumb=(key:string)=>({label:title(key),onSelect:()=>navigate(key)});
  const path=current?[
    {label:current.group,onSelect:homeOfGroup!==home||detail?()=>navigate(homeOfGroup!):undefined},
    ...(detail?[crumb(detail.parent)]:[]),
    ...(detail?.via?[crumb(detail.via)]:[]),
    {label:title(id)}
  ]:retired?[{label:"Previous release"},{label:id}]:[{label:"Catalogue"},{label:active}];
  const commands=[
    {id:"start",label:"Build an app",aliases:"install setup starter source notebook",tag:"Meridian",run:()=>setIntro(true)},
    ...componentIndex.map(({group,label,source,aliases})=>({id:"component-"+label,label,sub:source,tag:group,aliases,run:()=>go(group,label)})),
    ...names.map(label=>({id:label,label,tag:"Catalogue",run:()=>navigate(label)})),
    ...pages.map(p=>({id:p.id,label:p.label,tag:p.group,sub:application,run:()=>navigate(p.id)})),
    ...shortcuts.map(r=>({id:r.id,label:r.label,tag:r.context,sub:application,run:()=>navigate(r.id)})),
  ];
  return <ApplicationFrame layout="workspace" settings={settings}>
    <RecordWorkspace
      scope={[id,generation,denied,festival.scenario,festival.terms,festival.confirmed,festival.approved,festival.expired,festival.outage,festival.substitute].join("/")}
      privacy={{...privacy.control,title:masked?"Show figures":"Hide figures"}}
      name="Meridian Studio" mark={<BrandMark/>} preferenceKey="meridian-studio-sidebar"
      areas={{items:areas,current:current?"northbank":"catalogue",onChange:area=>navigate(restore(area))}}
      sidebar={sidebar} path={path}
      contents={current?(withheld?[]:"auto"):retired?[]:catalogueParts.map(({label})=>({
        label,current:label===lastTopic,onSelect:()=>{selectPart(label);go(active,label)}
      }))}
      commands={commands} back={backId?{label:title(backId),onClick:back}:undefined}
      dark={settings.dark} toggleTheme={settings.toggle} toggleSettings={()=>setPrefs(true)}
      help={section=>{
        const {entry,whyUse,detail:explanation,next}=lessonFor(id,section,festival,withheld);
        return {
          title:"Help · "+title(id),
          whyUse:current?whyUse:"Choose a public Meridian pattern, compare defaults and copy a complete working example.",
          currentTab:{label:title(id),summary:current?section??"Northbank Film Festival · 2027 · Fictional session":"Catalogue · "+lastTopic},
          understanding:{
            heading:current?"Working with the evidence":"Defaults and usage",
            body:[current?explanation:"Expand Defaults and usage. Compare the smallest public example with the recommended composition and copy TSX into a fresh matching starter.",
            ]},
          flow:current ? {touchOnly:true,heading:"Touch navigation",steps:[
            {label:"Tap the path at the top",detail:"See where you are or jump to another section. Back returns to your previous visit."},
            {label:"Open navigation to organise pins",detail:"Choose Edit, then drag a handle or use the arrows. Choose Done to save the order."}
          ]}:undefined,
          planningAhead:{collapsible:!!current,heading:current?"How this page is built":"Try the working application",body:current?
            ["ApplicationFrame and RecordWorkspace provide the shared navigation, disclosure controls and Help. WorkspacePage supplies the heading and scrollable reading surface.",
            entry.label+" uses "+entry.source+". Northbank supplies the authorised records, scenario and actions. Compare the default and recommended compositions in Catalogue."]:
            ["Explore a fictional festival with a room shortage, a shared projector and a payment due before ticket receipts arrive. Return to this section using Back."]},
          relatedPages:current?[
            ...(next?[{id:next,label:title(next),reason:"Review the supporting evidence.",onSelect:()=>navigate(next)}]:[]),
            {id:"guide",label:"Catalogue · "+entry.label,reason:"Inspect the public API and copy the example.",onSelect:()=>go(entry.group,entry.label)}]:
            [{id:"festival",label:"Open Northbank Festival",reason:"Follow a screening into its supporting evidence.",onSelect:()=>navigate("schedule")}],
          keyboardShortcuts:[
            {label:"⌘ K or Ctrl K",detail:"Search by name or identifier. Move with the arrow keys and press Enter to open."},
            {label:"Shift+M",detail:"Conceal or show figures. Concealing clears the active inspection and private navigation history."},
            {label:"?",detail:"Open contextual Help outside a text field."},
            {label:"Escape",detail:"Close the current layer and return to the task."},
          ],
        };
      }}
        about={
          <About
            version={version}
            meridian={dependencies["@meridian/design-system"]}
            environment="Design reference"
            project={{
              heading: "Meridian design system",
              note: <>GitHub project · Opens in a new tab. Look for <code>{"meridian-v" + dependencies["@meridian/design-system"]}</code> in the published tags. Local versions may be ahead of GitHub.</>,
              links: [
                ["Meridian on GitHub", ""],
                ["Published source tags", "/tags"],
                ["Design guide on GitHub", "/blob/main/DESIGN.md"],
                ["Change history", "/blob/main/CHANGELOG.md"],
              ].map(([label, path]) => ({ label, href: "https://github.com/andrewallen/meridian" + path })),
            }}
          >
            Northbank Film Festival and all Catalogue records are fictional. Changes are session-only.
          </About>
        }
      >

      <Catalogue preferences={settings.values} masked={masked} active={active} hidden={!!current||retired}
        onStart={()=>setIntro(true)} onActiveComponent={selectPart}
        onJumpCatalogue={label=>go("Charts",label)} onJumpSurvey={navigate}/>
      {retired&&<WorkspacePage title="This example has moved" scope="Meridian Studio · Previous release">
        <Panel title="Find a working example">
          <p>Northbank Film Festival replaces Coastal survey, Observatory funding and Station returns. The earlier examples remain in the 4.0.0 release.</p>
          <Button onClick={()=>navigate("today")}>Open Northbank Festival</Button>
          <Button onClick={()=>go("Charts","Explorable chart")}>Compare charts</Button>
          <ExternalLink href="https://github.com/andrewallen/meridian/releases/tag/meridian-v4.0.0" concealed={false}>Previous Studio release</ExternalLink>
        </Panel>
      </WorkspacePage>}
      {denied&&current&&<WorkspacePage title={title(current.id)} scope={application}>
        <Notice title="Festival access withdrawn">The simulated role has lost access to festival records and reports. Reset the demonstration to start a new session.</Notice>
        <Button onClick={()=>ask(true)}>Reset demonstration</Button>
      </WorkspacePage>}
      {masked&&!denied&&current&&<WorkspacePage title={title(current.id)} scope={application}>
        <Notice tone="info" title="Figures hidden">Show figures to review the festival and its records.</Notice>
        <Button onClick={privacy.reveal}>Show festival records</Button>
      </WorkspacePage>}
      {!withheld&&<FestivalPages key={generation} withdrawAccess={withdrawAccess} page={id} go={navigate} festival={festival} setFestival={setFestival} reset={()=>ask(true)} back={back} guard={guard}/>}
      {intro&&<GettingStarted close={()=>setIntro(false)} example={()=>navigate("today")} foundations={()=>navigate("Foundations")}/>}
      {prefs&&<WorkspaceSettings settings={settings} idle={idle} onIdleChange={setIdle} close={()=>setPrefs(false)}
        preview={<KeyValueList rows={[["Equipment",<Status tone="ok">Verified</Status>],["Review",<Status tone="review">Pending</Status>]]}/>}>
        <Panel title="Northbank Film Festival">
          <p>Fictional session. Reloading clears festival changes. Reset the demonstration separately from appearance and saved shortcuts.</p>
          <Button onClick={()=>{setPrefs(false);ask(true)}}>Reset festival</Button>
          <Button onClick={()=>savePins(defaults)}>Restore example pins</Button>
          {!denied&&<Button emphasis="text" onClick={withdrawAccess}>Simulate loss of festival access</Button>}
          {!withheld&&shortcuts.filter(s=>!pins.includes(s.id)).map(s=><Button key={s.id} emphasis="text" onClick={()=>pin(s.id,true)}>Pin {s.label}</Button>)}
        </Panel>
      </WorkspaceSettings>}
      {confirm&&<Modal title="Reset Northbank Festival?" close={()=>ask(false)}>
        <p>Discard this session’s drafts, approvals and scenarios and restore the original programme. Your settings and pins are preserved.</p>
        <Button onClick={()=>ask(false)}>Cancel</Button>
        <Button emphasis="destructive" onClick={resetDemo}>Reset festival</Button>
      </Modal>}
    </RecordWorkspace>
  </ApplicationFrame>;
}
createRoot(document.getElementById("root")!).render(<Studio/>);
