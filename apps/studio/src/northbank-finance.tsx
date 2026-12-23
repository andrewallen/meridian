import { useState } from "react";
import {
  AllocationBar, BooleanField, Button, ChartGroup, CollapsibleSection, ComparisonChart, DataTable,
  DiffView, DocumentReader, KeyValueList, MetricBand, Notice, Panel, RangeSlider, RecordPreview,
  SelectMenu, Status, useRecords, WaterfallChart, WorkspaceGrid, WorkspacePage, type DataColumn, type DocumentSection,
} from "@meridian/design-system";
import type { NorthbankProps } from "./northbank";
import {
  cash, invoices, ledger, money, orders, reserve, scenarios, signed, suppliers, sum, termsBill,
  type Account, type Ledger, type Scenario,
} from "./northbank-finance-model";
import { buildBookings, screenings } from "./northbank-data";

type Report = NorthbankProps & { book: Ledger };
const format = (v: string | number) => money(Number(v));
const scenarioNames: Record<Scenario, string> = {
  Existing: "Existing forecast",
  "Move only": "Venue move only",
  "New terms": "Venue move + revised invoice terms",
  "Late receipt": "Move + new terms + late sponsorship",
};
const scenarioOptions = scenarios.map(value => ({value, label:scenarioNames[value]}));
const names: Record<string,string> = {
  overview:"Financial overview", statement:"Income and costs", reconciliation:"Box office reconciliation",
  commitments:"Commitments", invoices:"Invoices", scenarios:"Scenarios", cash:"Cash forecast",
  report:"Management report", invoice:"INV-208", order:"PO-104", "lantern-account":"Lantern account",
};
function key<T extends {id:string}>(row:T) {return row.id}
function accountKey(r:Account) {return r.label}
function route(row:Account) {
  switch(row.label) {
    case "Tickets": return "reconciliation";
    case "Lantern": case "Venues": return "lantern-account";
    case "Income": case "Surplus": return "overview";
    case "Production": return "invoice";
    case "Grants": case "Other sales": case "Sponsorship": return "cash";
    default:return "commitments";
  }
}
function Amounts({row}: {row:Account}) {
  return <KeyValueList rows={[
    ["Selected forecast",money(row.forecast)],["Impact on surplus",signed(row.impact)],
    ["Budget",money(row.budget)],["Existing forecast",money(row.existing)],
    ["Recorded",money(row.recorded)],["2026 actual",money(row.previous)],
  ]}/>;
}
function Overview({book,go}:Report) {
  const {income,costs,surplus,move} = book;
  const low = cash(book.scenario)[1];
  return <>
    <MetricBand items={[
      {label:"Forecast surplus",value:money(surplus.forecast),change:{value:signed(surplus.impact),direction:"down",desirability:"adverse",basis:"to budget"}},
      {label:"Margin",value:(100*surplus.forecast/income.forecast).toFixed(1)+"%",sub:"10.0% planned"},
      {label:"Cash low · week 2",value:money(low.closing),sub:"28 May · "+signed(low.headroom)+" to reserve"},
      {label:"Cash reserve",value:money(reserve),sub:low.headroom<0?"Action needed":"Weekly test met"},
    ]}/>
    <Notice quiet tone={low.headroom<0?"review":"ok"} title={low.headroom<0?"Cash falls below reserve":"Check the terms before relying on this balance"}
      action={<Button emphasis="text" onClick={()=>go("cash")}>Review cash forecast</Button>}>
      A surplus does not guarantee cash on the payment date. INV-208 changes when cash leaves the account.
    </Notice>
    <Panel title="Surplus bridge" tools={<Button emphasis="text" onClick={()=>go("statement")}>Income and costs</Button>}>
      <ChartGroup heading="What changed against budget?">
        <WaterfallChart formatVal={money} tableLabel="Forecast surplus movements" steps={[
          {id:"budget",kind:"anchor",label:"Budget",value:surplus.budget},
          {id:"sales",kind:"delta",label:"Income",value:income.impact},
          {id:"base",kind:"delta",label:"Costs",value:costs.budget-costs.existing},
          {id:"prior",kind:"subtotal",label:"Existing",value:surplus.existing},
          {id:"change",kind:"delta",label:"Move",value:-move},
          {id:"forecast",kind:"total",label:"Forecast",value:surplus.forecast},
        ]} onSelectStep={step=>go(step.id==="change"?"change":"statement")}/>
      </ChartGroup>
    </Panel>
    <WorkspaceGrid>
      <Panel title="Trading" treatment="ruled">
        <KeyValueList rows={[["Forecast income",money(income.forecast)],["Forecast cost",money(costs.forecast)],["Prior surplus",money(surplus.previous)]]}/>
        <Button emphasis="text" onClick={()=>go("report")}>Read management report</Button>
      </Panel>
      <Panel title="After the Rain" treatment="ruled">
        <KeyValueList rows={[["Tickets · 184 × £15","£2,760"],["Direct cost",money(186000+move)],["Contribution before shared costs",money(90000-move)]]}/>
        <p>The move honours every booking even though it reduces the screening contribution.</p>
        <Button emphasis="text" onClick={()=>go("change")}>Review Change 02</Button>
      </Panel>
    </WorkspaceGrid>
  </>;
}

function Statement({book,go}:Report) {
  const [expanded,toggle]=useState(true);
  const [prior,compare]=useState(false);
  const [selected,select]=useState<string>();
  const rows = [...book.sales,book.income,book.venues,...book.expenses.slice(expanded ? 0 : 2),book.costs,book.surplus];
  const columns:DataColumn<Account>[]=[
    {label:"Account",priority:"identifier",value:accountKey,format:(_,r)=>{
      if (r===book.venues) return <Button emphasis="text" aria-expanded={expanded} onClick={()=>toggle(!expanded)}>
        {expanded?"−":"+"} Venues</Button>;
      const total = r===book.income || r===book.costs || r===book.surplus;
      return <>{total?<strong>{r.label}</strong>:<RecordPreview onSelect={()=>select(r.label)} action={<Button emphasis="text" data-record-preview>{book.expenses.slice(0,2).some(a=>a===r) ? "↳ "+r.label : r.label}</Button>} record={{
        id:"ledger-"+r.label, title:r.label,context:"2027 · "+scenarioNames[book.scenario],value:money(r.forecast),source:"Edition ledger · 14 May",
        actions:<Button onClick={()=>go(route(r))}>Open {names[route(r)]}</Button>,
        details:<Amounts row={r}/>,
      }}/>}</>;
    }},
    {label:"Forecast",value:r=>r.forecast,numeric:true,format:(_,r)=><strong>{money(r.forecast)}</strong>,priority:"primary"},
    {label:"Variance",value:r=>r.impact,numeric:true,variance:1200000,format:v=>signed(Number(v)),priority:"primary"},
    {label:"Budget",value:r=>r.budget,numeric:true,format,priority:"detail"},
    {label:"Existing",value:r=>r.existing,numeric:true,format,priority:"detail"},
    {label:"Recorded",value:r=>r.recorded,numeric:true,format,priority:"detail"},
  ];
  if (prior) columns.push({label:"2026",value:r=>r.previous,numeric:true,format,priority:"secondary"});
  return <Panel title="Edition statement" tools={<BooleanField label="Compare 2026" checked={prior} onChange={compare}/>}>
    <MetricBand items={[
      {label:"Forecast surplus",value:money(book.surplus.forecast)},
      {label:"Against budget",value:signed(book.surplus.impact),valTone:book.surplus.impact<0?"warn":"ok"},
    ]}/>
    <p>Positive variance improves the budgeted surplus. Bars share a ±£12,000 scale. The venue total includes Lantern and other venues.</p>
    <DataTable label="Edition statement in pounds" rows={rows} columns={columns} rowKey={accountKey} sortable={false} searchable={false}
      selectedKey={selected} onFilteredKeys={keys=>{if(selected&&!keys.includes(selected))select(undefined)}}/>
    <div className="m-context-actions">
      <Button onClick={()=>go("lantern-account")}>Lantern account</Button>
      <Button emphasis="text" onClick={()=>go("commitments")}>Inspect costs</Button>
      <Button emphasis="text" onClick={()=>go("reconciliation")}>Compare films</Button>
    </div>
  </Panel>;
}
function CostSplit({row,provisional}: {row:Account; provisional:boolean}) {
  return <AllocationBar formatVal={money} items={[
    {id:"posted",label:"Recorded",value:row.recorded,color:"var(--series-1)"},
    {id:"orders",label:provisional?"Ordered + proposed":"Ordered",value:row.ordered,color:"var(--series-2)"},
    {id:"estimate",label:"Estimated",value:row.estimate,color:"var(--series-3)"},
  ]}/>;
}
function Lantern({book,go,festival,page}:Report) {
  const order = page==="order", row=book.expenses[0];
  return <>
    <MetricBand items={[
      {label:order?"Order value":"Forecast",value:money(row.forecast-(order?row.estimate:0)),sub:order?"Excludes remaining estimates":"Lantern · venue hire"},
      {label:"Room block",value:"+£6,000",sub:"Above £18,000 budget"},
      {label:"Change 02",value:signed(book.move),sub:festival.approved?"Approved · one commitment":"Proposal · no posting"},
    ]}/>
    <Panel title={order?"PO-104 · Venue hire":"Account allocation"} tools={<Button onClick={()=>go(order?"lantern-account":"order")}>{order?"Lantern account":"Open PO-104"}</Button>}>
      {!order && <CostSplit row={row} provisional={!!book.move&&!festival.approved}/>}
      <KeyValueList rows={[
        ["Recorded invoices",money(row.recorded)],["Open order balance",money(row.ordered)],
        ...(!order?[{key:"Remaining estimate",value:money(row.estimate)}]:[]),
        ["Agreement",<Button emphasis="text" onClick={()=>go("agreement")}>Revision 3 · clause 4.2</Button>],
        ["Screening",<Button emphasis="text" onClick={()=>go("screening")}>After the Rain</Button>],
      ]}/>
      <p>The extra projection requirement needs separate evidence. The hold alone adds no expense.</p>
      <div className="m-context-actions"><Button onClick={()=>go("change")}>Review Change 02</Button>
        <Button emphasis="text" onClick={()=>go("hold")}>Inspect H-17</Button>
        <Button emphasis="text" onClick={()=>go("invoices")}>Invoices</Button>
      </div>
    </Panel>
    <Panel title="Supply evidence" treatment="ruled">
      <p>Follow the service and timing decisions separately. Production invoice INV-208 spans two order lines.</p>
      <Button emphasis="text" onClick={()=>go("invoice")}>View INV-208</Button>
    </Panel>
  </>;
}
function Cash({book,go,festival}:Report) {
  const [week,choose]=useState(1);
  const rows=cash(book.scenario), selected=rows[week], existing=cash("Existing");
  const [missing,hideDate]=useState(false);
  const withheld=missing && week>0;
  const short=selected.headroom<0;
  const revised=cash("New terms")[1];
  return <>
    <MetricBand items={[
      {label:selected.label+" close",value:withheld?"Unknown":money(selected.closing),role:"primary"},
      {label:withheld?"To reserve":short?"Reserve shortfall":"Headroom",
        value:withheld?"Unknown":money(Math.abs(selected.headroom)),valTone:withheld?"":short?"warn":"ok"},
    ]}/>
    <WorkspaceGrid variant="equal">
      <Panel title={"Closing "+selected.date} tools={
        <SelectMenu label="Week ending" value={selected.label} options={rows.map(w=>w.label)}
          onValueChange={label=>choose(rows.findIndex(w=>w.label===label))}/>
      }>
        <KeyValueList rows={[
          ["Opening",missing && week>1?"Unknown":money(selected.opening)],
          ["Receipts",withheld?"Date missing":signed(selected.receipts)],
          ["Payments",money(-selected.payments)],
        ]}/>
        {missing ? <Notice tone="review" title="Timing unknown">A £10,000 sponsorship receipt has no payment date. Week 1 is unaffected. Later balances are withheld.</Notice> :
          <p>{book.scenario==="Move only"&&week===1?
            <>{festival.terms?"Under the agreed 4 June terms":"If the supplier accepts 4 June"}, <strong>{money(revised.closing)}</strong> remains.
              That’s {money(revised.headroom)} above the {money(reserve)} reserve.</> :
            <>INV-208 is due {book.scenario==="New terms"||book.scenario==="Late receipt"?"4 June":"28 May"} in this scenario.
              The reserve is {money(reserve)}. {festival.terms?"Revised terms agreed.":"Revised terms need supplier agreement."}</>}</p>}
        <div className="m-context-actions">
          <Button emphasis="primary" onClick={()=>go("invoice")}>Inspect INV-208</Button>
          <Button emphasis="text" onClick={()=>go("scenarios")}>Compare assumptions</Button>
        </div>
        <CollapsibleSection summary="Payment breakdown">
          <KeyValueList rows={[
            ["Sponsorship",withheld?"Date missing":money(selected.sponsor)],
            ["Other payments",money(-selected.payments+selected.invoice+selected.change)],
            ["INV-208",money(-selected.invoice)],["Change 02",money(-selected.change)],
            ["Closing",withheld?"Unknown":money(selected.closing)],
          ]}/>
          <p>Deferring £6,000 until 4 June changes the week 2 cash test without changing the surplus.</p>
        </CollapsibleSection>
      </Panel>
      <Panel title="Weekly cash">
        {!missing && <ChartGroup heading="Will week-end cash meet the £15,000 reserve?">
          <ComparisonChart aLabel="Existing" bLabel={book.scenario==="Existing"?"Selected baseline":scenarioNames[book.scenario]}
            reference={{label:"Reserve",value:reserve}} categoryLabel="Week" height={210} selectedKey={selected.label}
            data={rows.map((w,i)=>({key:w.label,label:w.label,a:existing[i].closing,b:w.closing}))}
            formatVal={money} onSelect={point=>choose(rows.findIndex(w=>w.label===point.label))}/>
        </ChartGroup>}
        <p>Opening balance £76,000. Weekly closing balances do not guarantee daily liquidity.</p>
        <BooleanField label="Missing receipt date" checked={missing} onChange={hideDate}/>
      </Panel>
    </WorkspaceGrid>
    <Panel title="All four weeks" treatment="ruled">
      <DataTable label="Weekly cash flows" rows={rows} rowKey={w=>w.label} selectedKey={selected.label}
        sortable={false} searchable={false} columns={[
          {label:"Period",value:w=>w.label,priority:"identifier",format:(_,w)=><Button emphasis="text" onClick={()=>choose(w.index)} aria-pressed={week===w.index}>{w.label}</Button>},
          {label:"Date",value:w=>w.date,priority:"primary"},
          {label:"Receipts",value:w=>missing && w.index>0?null:w.receipts,numeric:true,format,priority:"primary"},
          {label:"Payments",value:w=>-w.payments,numeric:true,format,priority:"primary"},
          {label:"Closing",value:w=>missing && w.index>0?null:w.closing,numeric:true,format,priority:"primary"},
          {label:"To reserve",value:w=>missing && w.index>0?null:w.headroom,numeric:true,format:v=>signed(Number(v)),priority:"primary"},
        ]}/>
    </Panel>
  </>;
}

function Reconciliation({book,go}:Report) {
  const [bookings] = useState(buildBookings);
  const gross=sum(bookings,b=>b.amount)*100;
  const refunds=sum(bookings.filter(b=>b.refunded),b=>b.amount)*100;
  const due=sum(bookings.filter(b=>b.batch==="B-14"),b=>b.amount)*100;
  const booked=gross-refunds;
  const films=screenings.filter(s=>!s.cancelled).map(s=>({...s, amount:s.tickets*s.price*100}));
  return <>
    <MetricBand items={[
      {label:"Gross",value:money(gross),sub:"All tickets"},
      {label:"Refunds",value:money(-refunds),sub:"R-04"},
      {label:"Net booked",value:money(booked),sub:money(book.sales[0].forecast-booked)+" to forecast"},
      {label:"Settled",value:money(booked-due),sub:"Bank receipts"},
    ]}/>
    <Notice title={"Batch B-14 · "+money(due)+" outstanding"} tone="review"
      action={<Button onClick={()=>go("batch")}>Find B-0001</Button>}>
      The bank has yet to settle B-14. Trace the first ticket for After the Rain, £15, before chasing a mismatch.
    </Notice>
    <Panel title="Ticket income by screening" tools={<Button emphasis="text" onClick={()=>go("refunds")}>Review R-04</Button>}>
      <DataTable advanced pageSize={10} label="Net ticket income" rows={films} rowKey={key} columns={[
        {label:"Film",value:r=>r.film.name,priority:"identifier",format:(_,r)=><RecordPreview record={{
          id:r.id,title:r.film.name,value:money(r.amount),context:r.date+" · "+r.time,
          details:<p>{r.tickets} tickets at £{r.price} each, net of refunds.</p>,
          actions:<Button onClick={()=>go(r.id==="S-106"?"screening":"schedule")}>View schedule</Button>,
        }}/>},
        {label:"Date",value:r=>r.date,priority:"secondary"},
        {label:"Tickets",value:r=>r.tickets,priority:"primary",numeric:true,sum:true},
        {label:"Price",value:r=>r.price*100,priority:"secondary",numeric:true,format},
        {label:"Net",value:r=>r.amount,priority:"primary",numeric:true,format,sum:true,aggregateFormat:money},
      ]}/>
    </Panel>
  </>;
}

function Commitments({book,festival,go}:Report) {
  const bySupplier = suppliers.map(name=>{
    const lines=orders.filter(o=>o.supplier===name);
    return {name,posted:sum(lines,l=>l.posted),ordered:sum(lines,l=>l.outstanding)+(name==="Lantern"?book.move:0)};
  }).filter(r=>r.ordered).sort((a,b)=>b.ordered-a.ordered);
  return <>
    <Panel title={money(book.costs.forecast)+" forecast costs"} tools={<Button emphasis="text" onClick={()=>go("order")}>PO-104 · Venue hire</Button>}>
      <CostSplit row={book.costs} provisional={!!book.move&&!festival.approved}/>
      <p>When an invoice posts, its allocation moves from open orders to recorded activity. Quotes and holds have no posting.</p>
      <DataTable sortable={false} searchable={false} label="Cost allocations" rowKey={accountKey}
        rows={[book.venues,...book.expenses.slice(2),book.costs]} columns={[
          {label:"Cost centre",value:accountKey,priority:"identifier",format:(_,r)=><Button emphasis="text" onClick={()=>go(r===book.venues?"lantern-account":r===book.costs?"statement":"orders")}>{r.label}</Button>},
          {label:"Recorded",value:r=>r.recorded,numeric:true,format,priority:"primary"},
          {label:"Ordered",value:r=>r.ordered,numeric:true,format,priority:"primary"},
          {label:"Estimated",value:r=>r.estimate,numeric:true,format,priority:"primary"},
          {label:"Forecast",value:r=>r.forecast,numeric:true,format,priority:"primary"},
        ]}/>
    </Panel>
    <Panel title="Supplier concentration" tools={<Button emphasis="text" onClick={()=>go("suppliers")}>Suppliers</Button>}>
      <DataTable label="Open order exposure" rows={bySupplier} rowKey={r=>r.name} pageSize={8} columns={[
        {label:"Supplier",value:r=>r.name,priority:"identifier"},
        {label:"Recorded",value:r=>r.posted,numeric:true,format,priority:"primary"},
        {label:"Ordered",value:r=>r.ordered,numeric:true,format,priority:"primary"},
        {label:"Share of orders",value:r=>100*r.ordered/book.costs.ordered,numeric:true,format:v=>Number(v).toFixed(1)+"%",priority:"primary"},
      ]}/>
    </Panel>
  </>;
}
function settlement(invoice:typeof invoices[number]) {
  return !invoice.balance ? "Paid" : invoice.paid ? "Partial" : "Approved";
}
function Invoices({festival,go,withdrawAccess}:Report) {
  const [openOnly,showOpen] = useState(true);
  const [selected,select]=useState<string>();
  const paid = sum(invoices,r=>r.paid);
  const balance = sum(invoices,r=>r.balance);
  return <>
    <MetricBand items={[
      {label:"Recorded",value:money(paid+balance),sub:invoices.length+" invoices"},
      {label:"Paid",value:money(paid),sub:"Payments posted"},
      {label:"Outstanding",value:money(balance),sub:"None overdue"},
    ]}/>
    <Panel title="Invoice register" tools={<BooleanField label="Outstanding only" checked={openOnly} onChange={showOpen}/>}>
      <DataTable label="Recorded invoices" pageSize={10} rows={invoices.filter(r=>!openOnly||r.balance>0)}
        selectedKey={selected} onFilteredKeys={keys=>{if(selected&&!keys.includes(selected))select(undefined)}}
        filterKey={String(openOnly)} totalRows={invoices.length} onClearFilters={()=>showOpen(false)} rowKey={key} columns={[
          {label:"Invoice",value:key,priority:"identifier",format:(_,r)=><RecordPreview onSelect={()=>select(r.id)} record={{
            id:r.id,title:r.id,value:money(r.amount),context:r.category+" · "+settlement(r),
            summary:r===termsBill ? invoiceSummary(festival.terms) : r.payment+" · "+money(r.paid)+" paid",
            actions:<><Button onClick={()=>go(r===termsBill?"invoice":r.account===0?"order":"orders")}>{r===termsBill?"View INV-208":"Trace order"}</Button>
              <Button emphasis="text" onClick={withdrawAccess}>Simulate loss of festival access</Button></>,
            details:r===termsBill ? <InvoiceEvidence agreed={festival.terms}/> :
              <KeyValueList rows={[
                ...r.lines.map(l=>({key:l.order,value:money(l.amount)})),
                ["Payment",r.payment],["Paid",money(r.paid)],["Outstanding",money(r.balance)],
              ]}/>,
          }}/>},
          {label:"Account",value:r=>r.category,priority:"secondary"},
          {label:"Due",value:r=>r===termsBill&&festival.terms?"4 Jun":r.due,priority:"primary",compare:(a,b)=>Date.parse(a+" 2027")-Date.parse(b+" 2027")},
          {label:"Status",value:settlement,priority:"primary"},
          {label:"Total",value:r=>r.amount,numeric:true,format,priority:"secondary"},
          {label:"Unpaid",value:r=>r.balance,numeric:true,format,priority:"primary"},
        ]}/>
    </Panel>
  </>;
}
function invoiceSummary(agreed:boolean) {
  return "One "+money(termsBill.balance)+" payment. "+(agreed?"Agreed":"Proposed")+" extension from 28 May to 4 June.";
}
function InvoiceEvidence({agreed}:{agreed:boolean}) {
  return <KeyValueList rows={[
    ...termsBill.lines.map(line=>[line.order,money(line.amount)] as [string,string]),
    ["Paid",money(termsBill.paid)],
    ["Original due","Week 2 · 28 May"],
    [agreed?"Agreed due":"Proposed due","Week 3 · 4 June"],
  ]}/>;
}
function Invoice({go,festival,setFestival,withdrawAccess}:Report) {
  return <>
    <Panel title="Kite Projection" tools={<Status tone={festival.terms?"ok":"review"}>{festival.terms?"New terms agreed":"Agreement required"}</Status>}>
      <MetricBand items={[
        {label:"Outstanding",value:money(termsBill.balance),sub:"Approved · production"},
        {label:"Due",value:festival.terms?"4 June":"28 May",sub:festival.terms?"Revised terms":"Original terms"},
      ]}/>
      <p>{termsBill.lines.map(l=>l.order+" ("+money(l.amount)+")").join(" and ")} share one {money(termsBill.balance)} payment.
        Moving it from 28 May to 4 June keeps {money(termsBill.balance)} in the bank for one more week. Surplus stays the same.</p>
      <small>Agreement lasts for this session. No payment will be made.</small>
      <div className="m-context-actions">
        <Button emphasis="primary" disabled={festival.terms} onClick={()=>setFestival(f=>({...f,terms:true,scenario:"New terms"}))}>
          {festival.terms?"Terms recorded":"Agree new terms"}
        </Button>
        <Button emphasis="secondary" onClick={()=>go("change")}>Change 02</Button>
        <Button emphasis="text" onClick={()=>go("cash")}>View cash forecast</Button>
      </div>
    </Panel>
    <Panel title="Payment evidence" treatment="ruled">
      <InvoiceEvidence agreed={festival.terms}/>
      <p>Supplier request dated 14 May 2027. No settlement recorded.</p>
      <DiffView presentation="document" originalLabel="Supplier invoice" revisedLabel={festival.terms?"Agreed terms":"Proposed terms"} original="INV-208 · £6,000 due 28 May 2027" revised="INV-208 · £6,000 due 4 June 2027"/>
    </Panel>
    <CollapsibleSection summary="Test festival access">
      <Button emphasis="text" onClick={withdrawAccess}>Simulate loss of festival access</Button>
    </CollapsibleSection>
  </>;
}
function Scenarios({go,book,setFestival,festival}:Report) {
  const [price,update]=useState(15);
  const [seats,sell]=useState(184);
  const [refunds,repay]=useState(0);
  const low=cash(book.scenario)[1];
  const contribution=(seats-refunds)*price*100-186000-book.move;
  const reset=()=>{
    update(15);sell(184);repay(0);
    setFestival(f=>({...f,scenario:f.approved?"New terms":"Existing"}));
  };
  return <>
    <MetricBand items={[
      {label:"Week 2 close",value:money(low.closing)},
      {label:"To reserve",value:signed(low.headroom),valTone:low.headroom<0?"warn":"ok"},
    ]}/>
    <Panel title="What changes the cash low?" tools={<Button emphasis="text" onClick={reset}>Reset scenario</Button>}>
      <DataTable label="Four weekly closing balances" sortable={false} searchable={false}
        rows={scenarios} selectedKey={book.scenario} rowKey={s=>s} columns={[
          {label:"Scenario",value:s=>scenarioNames[s],priority:"identifier",format:(_,s)=><Button emphasis="text" aria-pressed={s===book.scenario}
            onClick={()=>setFestival(f=>({...f,scenario:s}))}>{scenarioNames[s]}</Button>},
          ...[0,1,2,3].map(i=>({label:"Week "+(i+1),value:(s:Scenario)=>cash(s)[i].closing,numeric:true,format,priority:"primary" as const})),
        ]}/>
      <p>The venue move costs £1,200. Revised terms shift the £6,000 payment for INV-208 from 28 May to 4 June.
        In the late sponsorship scenario, the £10,000 receipt also moves from week 2 to week 4.</p>
      <Button emphasis="text" onClick={()=>go("cash")}>Review weekly flows</Button>
    </Panel>
    <Panel title="After the Rain · sensitivity" treatment="ruled">
      <p>Preview one screening independently. This calculation changes neither bookings nor the edition ledger. {festival.approved?"The approved change remains in force.":""}</p>
      <WorkspaceGrid>
        <div>
          <p>Ticket price · £{price}</p><RangeSlider label="Ticket price" min={10} max={25} value={price} onValueChange={update}/>
          <p>Tickets · {seats}</p><RangeSlider label="Tickets" min={100} max={220} value={seats} onValueChange={sell}/>
          <p>Refunds · {refunds}</p><RangeSlider label="Refunds" min={0} max={50} value={refunds} onValueChange={repay}/>
        </div>
        <KeyValueList rows={[
          ["Net receipts",money((seats-refunds)*price*100)],["Direct cost",money(186000+book.move)],
          ["Contribution",money(contribution)],["Change from original",signed(contribution-90000)],
          ["Venue capacity",seats-refunds>(book.move?220:160)?"Above capacity":"Within capacity"],
        ]}/>
      </WorkspaceGrid>
    </Panel>
  </>;
}

export const reportSections = [
  "1 Summary","2 Ticket income","3 Venue costs","4 Cash and reserves","4.1 Payment timing",
  "5 Supplier exposure","6 Scenarios","7 Decisions","8 Sources",
].map((title,i)=>({title,id:"report-"+i}));
function Management({book,go,festival,withdrawAccess}:Report) {
  const records=useRecords();
  function inspect(path:string) {
    if(path!=="invoice"&&path!=="invoice-source")return go(path);
    const origin=document.activeElement;
    const returnToReport=()=>{
      records.close();
      if(origin instanceof HTMLElement)origin.focus({preventScroll:true});
    };
    records.show({
      id:termsBill.id, title:termsBill.id, context:"Kite Projection · Production", value:money(termsBill.balance),
      status:<Status tone={festival.terms?"ok":"review"}>{festival.terms?"Terms agreed":"Proposed terms"}</Status>,
      summary:invoiceSummary(festival.terms),
      details:<InvoiceEvidence agreed={festival.terms}/>,
      actions:<>
        <Button onClick={()=>{returnToReport();go("invoice")}}>View INV-208</Button>
        <Button emphasis="text" onClick={returnToReport}>Back to {path==="invoice"?"4.1 Payment timing":"8 Sources"}</Button>
        <Button emphasis="text" onClick={withdrawAccess}>Simulate loss of festival access</Button>
      </>,
    },"inspector");
  }
  const weeks = cash(book.scenario);
  const description = [
    "**2027 edition · Revision 2 · "+scenarioNames[book.scenario]+" · 14 May at 10:10**\n\nForecast surplus is **"+money(book.surplus.forecast)+"**, "+signed(book.surplus.impact)+" against budget. Costs include only one allocation per order line. Check supplier readiness alongside the cash test.\n\n[Income and costs](statement)",
    "£150,000 gross less £6,000 refunds gives £144,000 booked. One batch worth £12,000 awaits settlement. Ticket income needs £46,000 more to reach forecast.\n\n[Reconcile ticket income](reconciliation)",
    "Lantern accounts for **"+money(book.expenses[0].forecast)+"** of "+money(book.venues.forecast)+" venue costs. The original £18,000 budget excludes the £6,000 room block. Change 02 adds £1,200 in move scenarios.\n\n[Check the order](order)",
    "Week 2 closes **"+money(Math.abs(weeks[1].headroom))+(weeks[1].headroom<0?" below":" above")+"** the £15,000 reserve. Week-end balances cannot establish daily liquidity.\n\n| Closing date | Balance | To reserve |\n|---|---:|---:|\n"+
      weeks.map(w=>"| "+w.date+" | "+money(w.closing)+" | "+signed(w.headroom)+" |").join("\n"),
    "The low point is **"+money(weeks[1].closing)+"**. Moving the £6,000 invoice to 4 June with sponsorship on time gives **"+money(cash("New terms")[1].closing)+"** after the venue move. "+(festival.terms?"Supplier agreement has been recorded.":"The change remains subject to supplier agreement.")+"\n\n[Inspect INV-208](invoice) · [Weekly cash forecast](cash)",
    "Kite Projection and Beam Works both depend on L17. The hold covers After the Rain only. The independent candidate needs delivery evidence and could only be ready at 20:30.\n\n[Explore dependencies](dependencies)",
    "The late receipt stress case delays sponsorship by two weeks on top of the invoice extension. It reduces week two cash to £6,800. Revised terms alone give £16,800. Both scenarios close on £72,800.\n\n[Compare assumptions](scenarios)",
    "Venue move · "+(festival.approved?"approved":"awaiting review")+". Review capacity, access, separate equipment and authority before relying on this scenario.\n\n[Open Change 02](change)",
    "Edition ledger through 14 May 2027. All amounts in pounds. Financial projections assume remaining receivables and costs settle within four weeks.\n\n- [Lantern hire · revision 3](agreement)\n- [Hold H-17](hold)\n- [Order PO-104](order)\n- [Production invoice INV-208](invoice-source)",
  ];
  const sections:DocumentSection[]=reportSections.map((s,i)=>({...s,markdown:description[i],level:i===4?3:2}));
  return <>
    <DocumentReader label="Festival management report" sections={sections}
      resolveLink={path=>["statement","reconciliation","order","invoice","invoice-source","cash","dependencies","scenarios","change","agreement","hold"].includes(path)?{kind:"source",path}:null}
      onReveal={inspect}/>
    <CollapsibleSection summary="Compare revisions">
      <DiffView presentation="document" originalLabel="Revision 1 · budget" revisedLabel={"Revision 2 · "+scenarioNames[book.scenario]}
        original="Income £360,000\nCosts £324,000\nSurplus £36,000"
        revised={"Income "+money(book.income.forecast)+"\nCosts "+money(book.costs.forecast)+"\nSurplus "+money(book.surplus.forecast)}/>
    </CollapsibleSection>
  </>;
}

const pages:Record<string,(props:Report)=>React.JSX.Element> = {
  overview:Overview, statement:Statement, reconciliation:Reconciliation,
  commitments:Commitments, invoices:Invoices, cash:Cash, scenarios:Scenarios, report:Management,
  order:Lantern, invoice:Invoice, "lantern-account":Lantern,
};
export function Finance(props: NorthbankProps) {
  const {page,festival,setFestival}=props;
  const Page=pages[page];
  const book=ledger(festival.scenario);
  return <WorkspacePage title={names[page]} width="wide" scope="2027 edition · 14 May · GBP"
    context={page!=="invoice" && page!=="invoices" && <SelectMenu label="Financial scenario" options={scenarioOptions} value={book.scenario}
      onValueChange={value=>setFestival(f=>({...f,scenario:value as Scenario}))}/>}
    actions={page==="report" ? <Button emphasis="text" onClick={()=>window.print()}>Print report</Button> : undefined}>
    <Page {...props} book={book}/>
  </WorkspacePage>;
}
