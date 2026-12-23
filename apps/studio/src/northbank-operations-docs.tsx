import { useEffect, useRef, useState } from "react";
import {
  BooleanField, Button, CollapsibleSection, DataTable, DiffView, DocumentReader, FormField,
  FormGroup, KeyValueList, Modal, Notice, Panel, RecordPreview,
  SelectMenu, Status, Timeline, ToggleChoice, WorkspaceGrid, WorkspacePage, type DocumentSection,
} from "@meridian/design-system";
import { Printer } from "lucide-react";
import type { NorthbankProps } from "./northbank";
import { agreements, blockers, decide, eligibility, type DraftAction, opening, roomOptions, unsavedRequest, type Proposal, type Request } from "./northbank-data";

const destination = "Lantern · Main";
const baseline = "19:30 · After the Rain · Foundry · Main";
const moved = "19:30 · After the Rain · " + destination;
const original = "Hire includes projection equipment.";
const revised = "Hire excludes projection equipment. Confirm a separate reservation before approval.";
const setupChecks = "Complete alignment and playback tests before audience admission.";
const setupOld = "Setup starts at 17:30.\n" + setupChecks;
const setupNew = "Setup starts at 17:00.\n" + setupChecks;

export function Change({ page, go, festival, setFestival, guard, reset }: NorthbankProps) {
  const request = festival.request ?? unsavedRequest;
  const { proposal, saved, decision, status, log } = request;
  const editable = !festival.approved && status !== "Rejected" && status !== "Submitted";
  const dirty = editable && JSON.stringify(proposal) !== JSON.stringify(saved ?? unsavedRequest.proposal);
  const [attempted, attempt] = useState(false);
  const reasonField = useRef<HTMLTextAreaElement>(null);
  const reviewerField = useRef<HTMLInputElement>(null);
  const [failure, fail] = useState(false);
  const [offline, simulate] = useState(false);
  const { authorised } = request;
  const [confirming, confirm] = useState(false);
  const [leave, prompt] = useState<(() => void) | null>(null);
  useEffect(() => {
    if (!dirty || page !== "change") return;
    guard?.(resume => prompt(() => resume));
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = true; };
    window.addEventListener("beforeunload", warn);
    return () => { guard?.(null); window.removeEventListener("beforeunload", warn); };
  }, [dirty, page, guard]);
  const header = <Status tone={festival.approved ? "ok" : status === "Rejected" ? "critical" : "review"}>{status}</Status>;
  if (page === "changes") return <WorkspacePage title="Changes" scope={opening}>
    <Panel title="After the Rain" tools={header}>
      <KeyValueList rows={[
        ["Change", <Button emphasis="text" onClick={() => go("change")}>Change 02</Button>],
        ["Order", <Button emphasis="text" onClick={() => go("order")}>PO-104 · Venue hire</Button>],
        ["Before", baseline], [festival.approved ? "Confirmed" : "Proposed", moved],
      ]}/>
    </Panel>
    <Panel title="Earlier changes" treatment="ruled">
      <Timeline events={[{ date: "13 May", label: "Change 01 · Cancelled performance",
        description: "23 May · S-196. Tickets fully refunded.", open: () => go("refunds") }]}/>
    </Panel>
  </WorkspacePage>;
  const change = (fields: Partial<Request>) => setFestival(s => ({...s, request: { ...(s.request ?? unsavedRequest), ...fields }}));
  const edit = (fields: Partial<Proposal>) => { change({ proposal: { ...proposal, ...fields } }); fail(false); };
  const discard = () => { edit(saved ?? unsavedRequest.proposal); attempt(false); };
  const proceed = (action: DraftAction) => {
    setFestival(s => decide(s, action));
    fail(false); attempt(false); simulate(false); confirm(false);
  };
  const exit = (save: boolean) => {
    if (save && offline) { fail(true); prompt(null); return; }
    if (save) proceed("save"); else discard();
    guard?.(null); prompt(null); leave?.();
  };
  const issues = blockers(proposal);
  const blocks = eligibility(festival);
  const submit = () => {
    attempt(true);
    if (!proposal.reason.trim()) { reasonField.current?.focus(); return; }
    if (!proposal.reviewer.trim()) { reviewerField.current?.focus(); return; }
    if (issues.length || failure) return;
    if (offline) { fail(true); return; }
    proceed("submit");
  };
  const readonly = festival.approved || status === "Rejected";
  return <WorkspacePage title="Change 02" scope="PO-104 · Venue hire · After the Rain" context={header}
    actions={<Button emphasis="text" onClick={() => go("order")}>View PO-104</Button>}>
    {festival.approved && <Notice tone="ok" title="Venue change approved" action={
      <Button emphasis="primary" onClick={() => go("running")}>Review draft notice</Button>}>
      Lantern · 19:30 · All 184 tickets remain valid. £1,200 committed once. Nothing has been sent.
    </Notice>}
    {status === "Returned" && <Notice tone="review" title="Returned for changes">{log[0]?.description} · Amend the request and resubmit.</Notice>}
    {status === "Rejected" && <Notice tone="critical" title="Request closed">{log[0]?.description} · No changes made.</Notice>}
    <WorkspaceGrid>
      <Panel title={editable ? "Proposed move" : "Request"}>
        <p>Foundry · 160 places for 184 tickets. Keep the 19:30 screening on 14 May.</p>
        {editable ? <FormGroup title="Venue and reviewer">
          <SelectMenu label="Destination room" options={roomOptions.map(v => ({value:v.name, label:v.name + " · Main"}))}
            value={proposal.room} onValueChange={room => edit({ room })}/>
          <ToggleChoice label="Screening time" options={["19:30", "20:00"]} value={proposal.time} onChange={time => edit({ time })}/>
          {issues.length > 0 && <Notice tone="review" title="Room or time conflict">{issues.join(" ")}</Notice>}
          <FormField label="Reason" value={proposal.reason} ref={reasonField} required multiline rows={2} maxLength={240}
            onChange={e => edit({reason:e.target.value})} error={attempted && !proposal.reason.trim() ? "Enter a reason." : undefined}/>
          <FormField label="Reviewer" value={proposal.reviewer} ref={reviewerField} required maxLength={60} placeholder="Fictional name"
            onChange={e => edit({reviewer:e.target.value})} error={attempted && !proposal.reviewer.trim() ? "Enter a reviewer before submitting." : undefined}/>
          <small role="status">{dirty ? "Unsaved changes" : saved ? "Saved in this session" : "Session only · Use fictional details"}</small>
          {failure && <Notice tone="critical" title="Save failed" action={<Button emphasis="secondary" onClick={() => proceed("save")}>Retry</Button>}>
            Your draft is still here. Retry before submitting.
          </Notice>}
          <div className="m-context-actions">
            <Button emphasis="primary" disabled={failure || issues.length > 0} onClick={submit}>{status === "Returned" ? "Resubmit" : "Submit for review"}</Button>
            <Button emphasis="secondary" disabled={failure || (!!saved && !dirty)}
              onClick={() => offline ? fail(true) : proceed("save")}>Save draft</Button>
            <Button emphasis="text" disabled={!dirty} onClick={discard}>Discard changes</Button>
          </div>
          <CollapsibleSection summary="Test draft recovery">
            <BooleanField label="Simulate save failure" checked={offline} onChange={simulate}/>
          </CollapsibleSection>
        </FormGroup> : <KeyValueList rows={[
          ["Destination", destination], ["Time", proposal.time], ["Reason", proposal.reason], ["Reviewer", proposal.reviewer],
        ]}/>}
      </Panel>
      <Panel title="Approval checks" treatment="inset">
        <KeyValueList rows={[
          ["Lantern", "220 places · 8 wheelchair spaces for 6 requests"],
          ["Access", "Verified 13 May · Setup at 17:00"],
          ["Agreement", <Button emphasis="text" onClick={() => go("agreement")}>Revision 3 · Clause 4.2</Button>],
          ["Equipment", <Button emphasis="text" onClick={() => go("hold")}>H-17 · Kit L17</Button>],
          ["Uplift", <Button emphasis="text" onClick={() => go("cash")}>£1,200 · Cash forecast</Button>],
          ["Payment", <Button emphasis="text" onClick={() => go("invoice")}>INV-208 · £6,000</Button>],
        ]}/>
        {!readonly && (blocks.length || !authorised ? <Notice tone="review" title="Approval blocked">
          {blocks.join(" ")} {!authorised && "Reviewer authority is missing."}
        </Notice> : <Status tone="ok">Checks passed</Status>)}
        {!readonly && <FormGroup title="Record evidence in this session">
          <BooleanField label="H-17 confirmed for 17:00–21:15" disabled={festival.expired} checked={festival.confirmed}
            onChange={confirmed => setFestival(s => ({ ...s, confirmed }))}/>
          <BooleanField label="Signed terms for INV-208 · Week 3" checked={festival.terms}
            onChange={terms => setFestival(s => ({ ...s, terms }))}/>
          <CollapsibleSection summary="Test approval conditions">
            <BooleanField label="Simulate hold expiry" checked={festival.expired}
              onChange={expired => setFestival(s => ({ ...s, expired, confirmed:false }))}/>
            <BooleanField label="Reviewer has approval authority" checked={authorised} onChange={authorised => change({authorised})}/>
          </CollapsibleSection>
        </FormGroup>}
      </Panel>
    </WorkspaceGrid>
    <Panel title="Running order" treatment="ruled">
      <DiffView presentation="document" original={baseline} revised={proposal.time + " · After the Rain · " + proposal.room + " · Main"}
        originalLabel="Original" revisedLabel={festival.approved ? "Approved" : "Proposed"}/>
      {status === "Submitted" && <FormGroup title="Reviewer decision">
        <FormField label="Decision reason" hint="Required to return or reject." value={decision}
          onChange={e => change({decision:e.target.value})} maxLength={240}/>
        <div className="m-context-actions">
          <Button emphasis="primary" disabled={!authorised || blocks.length > 0} onClick={() => confirm(true)}>Approve move</Button>
          <Button emphasis="secondary" disabled={!authorised || !decision.trim()} onClick={() => proceed("return")}>Return for changes</Button>
          <Button emphasis="destructive" disabled={!authorised || !decision.trim()} onClick={() => proceed("reject")}>Reject request</Button>
        </div>
      </FormGroup>}
    </Panel>
    {log.length > 0 && <Panel title="Decision log"><Timeline events={log}/></Panel>}
    <div className="m-context-actions">
      <Button emphasis="text" onClick={() => go("screening")}>View screening</Button>
      {readonly && <Button emphasis="secondary" onClick={reset}>Reset demonstration</Button>}
    </div>
    {confirming && <Modal title="Confirm move to Lantern" close={() => confirm(false)}>
      <p>Keep all 184 tickets valid. Add £1,200 to PO-104 and prepare the venue notice in this session.</p>
      <div className="m-context-actions">
        <Button emphasis="secondary" onClick={() => confirm(false)}>Cancel</Button>
        <Button emphasis="primary" disabled={!authorised || blocks.length > 0} onClick={() => proceed("approve")}>Confirm move</Button>
      </div>
    </Modal>}
    {leave && <Modal title="Leave with unsaved changes?" close={() => prompt(null)}>
      <p>Save this incomplete draft for the session or restore the last saved version.</p>
      <div className="m-context-actions">
        <Button emphasis="primary" onClick={() => prompt(null)}>Keep editing</Button>
        <Button emphasis="secondary" onClick={() => exit(true)}>Save and leave</Button>
        <Button emphasis="destructive" onClick={() => exit(false)}>Discard and leave</Button>
      </div>
    </Modal>}
  </WorkspacePage>;
}

const clauses: DocumentSection[] = [
  {id:"scope", title:"1. Scope", markdown:"Northbank hires Lantern’s Main room on Friday 14 May 2027 for public screenings. These terms replace revision 2 dated 7 May 2027."},
  {id:"capacity", title:"2. Capacity and access", markdown:"The usable capacity is 220 including eight wheelchair spaces. Keep all accessible routes clear. Record the access check before doors open."},
  {id:"price", title:"3. Price", markdown:"The venue receives an additional £1,200 if the proposed move is approved. Commit this amount once against [PO-104](order)."},
  {id:"projection", title:"4. Projection", markdown:"The festival’s production lead checks the setup, records the serial number and witnesses the handover between performances."},
  {id:"personnel", title:"4.1 Operator", level:3, markdown:"The operator must remain available throughout the feature and the changeover."},
  {id:"equipment", title:"4.2 Equipment", level:3, markdown:revised + "\n\nSee [H-17](hold), supplier confirmation revision 2, line 3. The hold expires at 11:30. The required kit window is 17:00–21:15."},
  {id:"setup", title:"4.3 Setup", level:3, markdown:setupNew},
  {id:"handover", title:"5. Handover", markdown:"The feature ends at 21:05. Return equipment to the projection lead by 21:15. The later screening of Drift has its own allocation."},
  {id:"change", title:"6. Changes", markdown:"Record any change of room or time on the [change request](change). Prepare a written notice and retain the original ticket allocation."},
  {id:"expiry", title:"7. Expiry", markdown:"The agreement ends once the final room check is signed. Retain this revision with the running order as evidence for the decision."},
];
const print = <Button emphasis="secondary" onClick={() => window.print()}><Printer aria-hidden="true"/>Print</Button>;
const resolve = (path: string) => ["order","hold","change","report","screening","cash"].includes(path)
  ? { kind:"source" as const, path } : null;
export function Documents({ page, go, festival: { approved } }: NorthbankProps) {
  const [comparing, compare] = useState(false);
  if (page === "agreements") return <WorkspacePage title="Agreements" scope="2027 · Venue hire and access" width="wide">
    <DataTable label="Agreements" rows={agreements} rowKey={a => a.id} pageSize={10}
      columns={[
        {label:"Agreement", priority:"identifier", value:a=>a.name, format:(_,a)=>
          a.name === "Lantern hire" ? <Button emphasis="text" onClick={() => go("agreement")}>Lantern hire</Button> :
          <RecordPreview record={{ id:a.id, title:a.name, source:a.id, value:a.room.issue,
            context:"14 May · " + a.room.name, summary:a.room.capacity + " places",
            details:<KeyValueList rows={[["Capacity",a.room.capacity],["Wheelchair",a.room.spaces??"Unverified"],["Setup",a.room.setup]]}/>,
            actions:<Button emphasis="text" onClick={() => go(a.kind === "hire" ? "availability" : "access")}>Check room</Button>,
          }}/>},
        {label:"Reference", priority:"secondary", value:a=>a.id},
        {label:"Revision", value:a=>a.name==="Lantern hire"?3:1},
        {label:"Evidence", priority:"primary", value:a=>a.kind==="access" && a.room.spaces===null?"Required":"Recorded"},
      ]}/>
  </WorkspacePage>;
  if (page === "running") return <WorkspacePage title="Running orders" scope={opening + (approved ? " · Revision 2" : " · Revision 1")} actions={print}>
    <Panel title="After the Rain" tools={<Button emphasis="text" onClick={() => go("screening")}>View screening</Button>}>
      <p>{approved ? moved : baseline}</p>
      <DiffView presentation="document" original={baseline} revised={moved} originalLabel="Revision 1" revisedLabel={approved ? "Revision 2" : "Proposal"}/>
    </Panel>
    {approved ? <Panel title="Draft venue notice">
      <Status tone="review">Awaiting action</Status>
      <p>After the Rain will screen at Lantern, Main room, at 19:30 today. All original tickets remain valid. Six wheelchair spaces have been reserved.</p>
      <small>No messages have been sent.</small>
    </Panel> : <Button emphasis="text" onClick={() => go("change")}>Review Change 02</Button>}
  </WorkspacePage>;
  if (page === "reports") return <WorkspacePage title="Reports" scope="14 May 2027 · 10:10 · Snapshot 1" actions={print}>
    <DocumentReader label="Morning finance snapshot" resolveLink={resolve} onReveal={go} sections={[
      {id:"forecast", title:"1. Edition surplus", markdown:"Existing forecast £26,000. The proposed Lantern move would reduce surplus to £24,800. Read the [live management report](report) for the latest scenario."},
      {id:"cash", title:"2. Liquidity", markdown:"The £15,000 reserve is already at risk in week 2. The move would lower the closing balance to £10,800. Compare the [cash forecast](cash)."},
      {id:"decision", title:"3. Decision", markdown:"Confirm projection equipment and seek signed payment terms before approving [Change 02](change). This snapshot stays fixed after a decision."},
    ]}/>
  </WorkspacePage>;
  return <WorkspacePage title="Lantern hire" scope="A-105 · Revision 3 · 14 May 2027" actions={print}>
    <Panel title={comparing ? "Projection terms" : "Equipment obligation"} tools={
      <Button emphasis="secondary" aria-expanded={comparing} onClick={() => compare(!comparing)}>
        {comparing ? "Close comparison" : "Compare revisions"}
      </Button>}>
      {comparing ? <DiffView presentation="document" label="Changes to projection terms"
        originalLabel="Revision 2 · 7 May" revisedLabel="Revision 3 · 14 May"
        passages={[
          { id:"equipment", title:"4.2 Equipment", original, revised,
            evidence:<Button emphasis="text" onClick={event => {
              // Match the reader's source links on browsers that don't focus a tapped button.
              event.currentTarget.focus({ preventScroll:true });
              go("hold");
            }}>Inspect H-17</Button> },
          { id:"setup", title:"4.3 Setup", original:setupOld, revised:setupNew },
        ]}/> : <p>Clause 4.2 now excludes equipment. The festival must secure a separate projector.</p>}
    </Panel>
    <DocumentReader label="Lantern agreement" sections={clauses} resolveLink={resolve} onReveal={go}
      details={<KeyValueList rows={[["Room", destination],["Source", "A-105"],["Replaces", "Revision 2 · 7 May 2027"]]}/>}/>
  </WorkspacePage>;
}
