import { Activity, useMemo, useState } from "react";
import {
  Button, CollapsibleSection, DataTable, DecisionList, Feedback, KeyValueList, MetricBand, Notice, Panel,
  RecordPreview, SelectMenu, Status, Timeline, ToggleChoice, useRecords, WorkspacePage,
} from "@meridian/design-system";
import type { NorthbankProps } from "./northbank";
import {
  buildBookings, dates, films, opening, rainId, rooms, schedule, unsavedRequest, venues,
  type Booking, type Screening, type Venue,
} from "./northbank-data";
import { Change, Documents } from "./northbank-operations-docs";

type Go = NorthbankProps["go"];
type Visit = NorthbankProps & {
  shows: Screening[];
  openBookings: (id: string) => void;
};
const eveningStart = "18:00";
const eveningShows = (day: Screening[]) => day.filter(s => s.time >= eveningStart);
function money(amount: number) {
  return "£" + amount.toLocaleString("en-GB");
}
function issue(show: Screening) {
  const shortage = show.tickets - show.venue.capacity;
  return show.cancelled ? "Cancelled" : shortage > 0 ? shortage + " short" : !show.time ? "Time unknown" : "Ready";
}
function screeningStatus(show: Screening) {
  return issue(show) === "Ready" ? <Status tone="ok" quiet>Ready</Status> :
    <Status tone={show.cancelled ? "neutral" : !show.time ? "review" : "critical"}>{issue(show)}</Status>;
}
function ActivityLog({ festival }: Pick<NorthbankProps, "festival">) {
  const { log } = festival.request ?? unsavedRequest;
  return <Timeline events={[
    ...log, { date: "10:10", label: "Capacity exception", description: "184 tickets for 160 usable seats." },
    { date: "10:05", label: "Balcony closed", description: "Foundry · Main room" },
    { date: "09:45", label: "Lantern hire revised", description: "Revision 3 · Separate projector required." },
  ]} />;
}

function Briefing(props: Visit) {
  const { go, festival: { approved, confirmed, expired, terms }, shows, page } = props;
  const [selected, select] = useState("10:30");
  if (page === "activity") return <WorkspacePage title="Activity" scope={opening}>
    <Panel title="Change 02" tools={<Button emphasis="text" onClick={() => go("change")}>Open change</Button>}>
      <ActivityLog {...props} />
    </Panel>
  </WorkspacePage>;
  const today = shows.filter(s => s.date === opening);
  const rain = today.find(s => s.id === rainId)!;
  const shortfall = Math.max(0, rain.tickets - rain.venue.capacity);
  const deadlines = [
    { time: "10:30", task: approved ? "Review venue notice" : "Find another room", team: "Programme", status: approved ? "Moved" : issue(rain),
      title: rain.film.name, detail: approved ? `${rain.time} · ${rain.venue.name} has ${rain.venue.capacity - rain.tickets} spare places. All ${rain.tickets} tickets remain valid. The venue notice is still a draft.` :
        `${rain.time} · ${rain.venue.name} has ${rain.tickets} tickets for ${rain.venue.capacity} places. The balcony is closed. Six people need wheelchair spaces.`,
      action: approved ? "Review notice" : "Review venue change", to: approved ? "running" : "screening" },
    { time: "11:00", task: approved ? "Check approved cost" : "Review the uplift", team: "Finance", status: approved ? "Approved" : terms ? "Terms agreed" : "Review",
      title: "PO-104 · Change 02", detail: "With the £1,200 move, paying INV-208 on 28 May leaves £10,800. " +
        (terms ? "The agreed 4 June payment leaves" : "Paying on 4 June would leave") + " £16,800 against a £15,000 reserve.",
      action: "Inspect Change 02", to: "change" },
    { time: "11:30", task: expired ? "Recheck projector" : confirmed ? "Check handover" : "Confirm projector", team: "Production", status: expired ? "Expired" : confirmed ? "Confirmed" : "On hold",
      title: "H-17 · Kit L17", detail: "Kite and Beam Works both need Northlight’s projector. " +
        (expired ? "The hold has expired. Check availability again." : confirmed ? "The 17:00–21:15 reservation covers After the Rain only." :
          "Confirm the 17:00–21:15 reservation before the hold expires."),
      action: "Inspect H-17", to: "hold" },
  ];
  return <WorkspacePage title={page === "today" ? "Today" : "Decisions"} scope={opening + " · 10:10 briefing"}
    actions={<Button emphasis="secondary" onClick={() => go("schedule")}>Open schedule</Button>}>
    <DecisionList label="Morning deadlines" selected={selected} onSelect={select}
      items={deadlines.map(d => ({
        id:d.time, when:d.time, label:d.task, context:d.team, state:d.status,
        tone:d.status.endsWith(" short") || d.status==="Expired" ? "critical" :
          d.status==="Moved" || d.status==="Confirmed" || d.status==="Approved" ? "ok" : "review",
        title:d.title, detail:d.detail,
        action:<Button emphasis="primary" onClick={() => go(d.to)}>{d.action}</Button>,
      }))}/>
    <MetricBand items={[
      { label: "Screenings", value: today.length },
      { label: "Tickets today", value: today.reduce((n, s) => n + s.tickets, 0) },
      { label: "Capacity shortfall", value: shortfall, valTone: shortfall ? "bad" : "ok" },
      { label: approved ? "Notice pending" : "Open decisions", value: approved ? 1 : confirmed && !expired ? 2 : 3 },
    ]}/>
    <Panel title="Later today" treatment="ruled" tools={<Button emphasis="text" onClick={() => go("tonight")}>Tonight’s screenings</Button>}>
      <p>{eveningShows(today).length} screenings from {eveningStart}. Check the projector handover from After the Rain before Drift starts at 21:45.</p>
      <Button emphasis="text" onClick={() => go("dependencies")}>Explore a possible outage</Button>
    </Panel>
    <Panel title="Recent activity" tools={<Button emphasis="text" onClick={() => go("activity")}>All activity</Button>}>
      <ActivityLog {...props} />
    </Panel>
  </WorkspacePage>;
}

function ScreeningDetail({ go, festival, openBookings, shows }: Visit) {
  const { approved } = festival;
  const show = shows.find(s => s.id === rainId)!;
  return <WorkspacePage title={show.film.name} scope={opening + " · 19:30 · " + show.venue.name + " · Main"}
    context={screeningStatus(show)}
    actions={<Button emphasis="primary" onClick={() => go(approved ? "running" : "availability")}>
      {approved ? "Review running order" : "Find another room"}
    </Button>}
    summary={<MetricBand items={[
      { label: "Confirmed tickets", value: show.tickets },
      { label: "Usable places", value: show.venue.capacity },
      { label: "Wheelchair spaces needed", value: 6 },
    ]}/>}>
    <Panel title={approved ? "Screening moved to Lantern" : "The balcony is closed"}>
      <p>{approved ? "36 spare places. All original tickets remain valid. A draft notice awaits action." :
        "Foundry can seat 160 of the 184 ticket holders. Keep the published start time and verify all six access requests before moving."}</p>
      <div className="m-context-actions">
        <Button emphasis="text" onClick={() => go("change")}>Change 02</Button>
        <Button emphasis="text" onClick={() => go("agreement")}>Lantern hire</Button>
        <Button emphasis="text" onClick={() => openBookings(rainId)}>View bookings</Button>
      </div>
    </Panel>
    <Panel title="Production requirements" treatment="ruled">
      <KeyValueList rows={[["Setup", "17:00"], ["Feature", "19:30–21:05"], ["Handover", "21:15"],
        ["Projection", <Button emphasis="text" onClick={() => go("hold")}>H-17 · Kit L17</Button>]]}/>
    </Panel>
    <Panel title="Decision history"><ActivityLog festival={festival} /></Panel>
  </WorkspacePage>;
}

function Schedule({ shows, go, page, openBookings }: Visit) {
  const tonight = page === "tonight";
  const records = useRecords();
  const [scenario, simulate] = useState("Ready");
  const [day, chooseDay] = useState(opening);
  const [place, choosePlace] = useState("All venues");
  const [filter, setFilter] = useState("All screenings");
  const [selected, select] = useState<string>();
  const unavailable = ["Loading", "Error", "Access denied", "Empty day"].includes(scenario);
  const dateRows = unavailable ? [] : shows.filter(s => s.date === day);
  const returned = scenario === "Partial" ? dateRows.filter(s => !s.venue.name.startsWith("Quay")) :
    scenario === "Missing start time" ? dateRows.map(s => s === dateRows.at(-1) ? { ...s, time: "" } : s) : dateRows;
  const scoped = tonight ? eveningShows(returned) : returned;
  const today = scenario === "One screening" ? scoped.slice(0, 1) : scoped;
  const incomplete = scenario === "Partial" || (tonight && returned.some(s => !s.time));
  const scopeLabel = (incomplete ? today.length + " known" : today.length === 1 ? today.length : "All " + today.length) +
    (tonight ? " tonight" : today.length === 1 ? " screening" : " screenings");
  const attention = today.filter(s => issue(s) !== "Ready");
  const rows = (filter === "All screenings" ? today : attention).filter(s =>
    place === "All venues" || s.venue.name === place || s.venue.name === place + " Studio");
  const clear = () => { choosePlace("All venues"); setFilter("All screenings"); };
  const setScenario = (name: string) => {
    records.close();
    select(undefined);
    clear();
    simulate(name);
  };
  const retry = () => setScenario("Ready");
  return <WorkspacePage title={tonight ? "Tonight’s screenings" : "Schedule"} width="wide"
    scope={tonight ? opening + " · From " + eveningStart : undefined}
    context={!tonight &&
      <SelectMenu label="Festival day" value={day} options={dates}
        onValueChange={d => { chooseDay(d); clear(); select(undefined); }} />}
    summary={!unavailable && <ToggleChoice label="Schedule status" value={filter} onChange={setFilter}
      options={[{ value: "All screenings", label: scopeLabel }, { value: "Review", label: "Needs attention · " + attention.length }]}/>}>
    {scenario === "Partial" && <Notice tone="review" title="Partial schedule" action={<Button onClick={retry}>Retry</Button>}>
      Quay data is unavailable. Counts cover only the returned screenings.
    </Notice>}
    {scenario === "Missing start time" && <Notice tone="review" title="Missing start time" action={<Button onClick={retry}>Retry</Button>}>
      One screening has no confirmed start time. {tonight ? "It is excluded from this evening view." : "It is included in the day’s count."}
    </Notice>}
    {scenario === "Stale" && <Notice tone="review" title="Last checked 14 May at 10:10" action={<Button onClick={retry}>Refresh</Button>}>
      Room availability is out of date. Recheck before making a decision.
    </Notice>}
    {scenario === "Loading" && <Feedback kind="loading">Loading screenings…</Feedback>}
    {scenario === "Empty day" && <Feedback kind="empty">{tonight ? "No screenings scheduled tonight." : "No screenings scheduled for this day."}</Feedback>}
    {scenario === "Error" && <Feedback kind="error" retry={retry}>The schedule could not load.</Feedback>}
    {scenario === "Access denied" && <Notice title="Access denied" role="note">This demonstration role cannot read the schedule.</Notice>}
    {!unavailable && <DataTable key={scenario} label="Screenings" rows={rows} rowKey={s => s.id} selectedKey={selected}
      onFilteredKeys={keys => { if (selected && !keys.includes(selected)) select(undefined); }}
      filterKey={filter + place + day} totalRows={today.length} onReset={clear}
      onClearFilters={filter !== "All screenings" || place !== "All venues" ? clear : undefined}
      filters={<SelectMenu label="Venue" value={place} onValueChange={choosePlace} options={["All venues", ...venues.map(v => v.name)]}/>}
      columns={[
        { label: "Time", priority: "primary", value: s => s.time || null },
        { label: "Film", priority: "identifier", value: s => s.film.name,
          format: (_, s) => <RecordPreview onSelect={() => select(s.id)} record={{
            id: s.id, title: s.film.name, context: (s.time || "Time unknown") + " · " + s.venue.name,
            value: screeningStatus(s), source: s.date,
            summary: s.id === rainId ? s.tickets + " tickets · " + s.venue.capacity + " places · 6 access requests" : s.tickets + " tickets",
            details: <KeyValueList rows={[["Confirmed tickets", s.tickets], ["Usable places", s.venue.capacity],
              ["Wheelchair spaces needed", s.id === rainId ? 6 : "See booking list"]]} />,
            actions: s.id === rainId ? <>
              <Button emphasis="text" onClick={() => go("screening")}>View screening</Button>
              {issue(s) !== "Ready" && <Button emphasis="primary" onClick={() => go("availability")}>Find another room</Button>}
            </> : <Button emphasis="text" onClick={() => openBookings(s.id)}>View bookings</Button>,
          }}/> },
        { label: "Venue", priority: "primary", value: s => s.venue.name },
        { label: "Booked", priority: "secondary", value: s => s.tickets, numeric: true },
        { label: "Status", priority: "primary", value: issue, format: (_, s) => screeningStatus(s) },
      ]}/>}
    <CollapsibleSection summary="Try other data states">
      <p>Simulate a schedule response in this page only. The festival records stay unchanged.</p>
      <SelectMenu label="Schedule response" value={scenario} onValueChange={setScenario}
        options={["Ready", "One screening", "Partial", "Missing start time", "Stale", "Loading", "Empty day", "Error", "Access denied"]}/>
    </CollapsibleSection>
  </WorkspacePage>;
}

function Films({ shows, openBookings, go }: Visit) {
  return <WorkspacePage title="Films" scope="2027 edition · 54 films · 96 performances" width="wide">
    <DataTable label="Films" rows={films} rowKey={f => f.id} pageSize={10} columns={[
      { label: "Film", priority: "identifier", value: f => f.name, format: (_, film) => {
        const performances = shows.filter(s => s.film.id === film.id);
        return <RecordPreview record={{ id: film.id, title: film.name, context: film.strand,
          value: film.minutes + " min", source: film.id,
          details: <KeyValueList rows={performances.map(s => [s.date, s.time + " · " + s.venue.name])} />,
          actions: performances.map(s => <Button key={s.id} emphasis="text"
            onClick={() => s.id === rainId ? go("screening") : openBookings(s.id)}>
            {s.id === rainId ? "Screening" : "Bookings"} · {s.date.slice(0, 10)} · {s.time}
          </Button>),
        }}/>;
      } },
      { label: "Strand", value: f => f.strand, priority: "secondary" },
      { label: "Minutes", value: f => f.minutes, numeric: true },
      { label: "Performances", value: f => shows.filter(s => s.film.id === f.id).length, numeric: true, priority: "primary" },
    ]}/>
  </WorkspacePage>;
}

function Venues({ page, go, festival }: Visit) {
  const [room, choose] = useState<Venue>();
  const list = page === "venues";
  const access = page === "access";
  const title = list ? "Directory" : access ? "Access checks" : "Availability";
  return <WorkspacePage title={title} width="wide" scope={list ? "Six venues · 12 rooms" : opening + " · After the Rain · 19:30"}
    summary={!list ? "184 tickets · 6 wheelchair spaces required · Setup from 17:00" : undefined}>
    <DataTable label={title} rows={rooms} rowKey={r => r.name} selectedKey={room?.name}
      onFilteredKeys={keys => { if (room && !keys.includes(room.name)) choose(undefined); }}
      columns={[
        { label: "Room", priority: "identifier", value: r => r.name,
          format: (_, r) => <Button emphasis="text" aria-pressed={room === r} onClick={() => choose(r)}>{r.name}</Button> },
        { label: "Places", priority: "primary", value: r => r.capacity, numeric: true },
        { label: "Wheelchair", priority: "primary", value: r => r.spaces ?? "Unknown", numeric: true },
        { label: access ? "Checked" : "Setup", value: r => access ? (r.spaces == null ? "Missing" : "13 May") : r.setup, priority: "secondary" },
        { label: "Condition", priority: "primary", value: r => r.issue },
      ]}/>
    {room && <Panel title={room.name} treatment="inset">
      <KeyValueList rows={[
        ["Room", room.name.endsWith(" Studio") ? "Studio" : "Main"],
        ["First access", room.setup + " · 14 May"],
        ["Access evidence", room.spaces === null ? "Current check needed" : "13 May 2027 · " + room.spaces + " wheelchair spaces"],
        ["Production", room.issue],
      ]}/>
      <Button emphasis="text" onClick={() => go(room.name === "Lantern" ? "agreement" : "agreements")}>
        {room.name === "Lantern" ? "Read clause 4.2" : "Search agreements"}
      </Button>
    </Panel>}
    <Notice title={festival.approved ? "Lantern confirmed" : "Lantern fits the screening"}
      action={<Button emphasis="primary" onClick={() => go("agreement")}>Read Lantern hire</Button>}>
      The Main room has 220 seats including eight wheelchair spaces. Market Hall has only four. Quay needs a new access check.
    </Notice>
    <Button emphasis="text" onClick={() => go("change")}>Review Change 02</Button>
  </WorkspacePage>;
}

function Tickets({ page, go, shows, bookings, screening, setScreening }: Visit & {
  bookings: Booking[]; screening: string; setScreening: (s: string) => void;
}) {
  const refunds = page === "refunds";
  const batch = page === "batch";
  const title = refunds ? "Refunds" : batch ? "Batch B-14" : "Bookings";
  const [selected, select] = useState<string>();
  const all = batch ? bookings.filter(b => b.batch === "B-14") : refunds ? bookings.filter(b => b.refunded) : bookings;
  const id = batch || refunds ? "" : screening;
  const filtered = id ? all.filter(b => b.screening.id === id) : all;
  const clear = () => setScreening("");
  const quantity = filtered.reduce((n, b) => n + (b.refunded && !refunds ? 0 : b.quantity), 0);
  return <WorkspacePage title={title} width="wide" scope={"2027 · " + quantity.toLocaleString("en-GB") + (refunds ? " refunded" : " confirmed") + " tickets"}
    actions={<Button emphasis="text" onClick={() => go("reconciliation")}>Reconcile sales</Button>}>
    <DataTable label={title} rows={filtered} rowKey={b => b.id} filterKey={id} totalRows={all.length}
      selectedKey={selected} pageSize={10} advanced
      onFilteredKeys={keys => { if (selected && !keys.includes(selected)) select(undefined); }}
      onClearFilters={id ? clear : undefined} onReset={id ? clear : undefined}
      filters={id ? <Button emphasis="secondary" onClick={clear}>Clear {id} filter</Button> : undefined}
      columns={[
        { label: "Booking", priority: "identifier", value: b => b.id, format: (_, b) => {
          const s = shows.find(row => row.id === b.screening.id)!;
          return <RecordPreview onSelect={() => select(b.id)} record={{
            id: b.id, title: b.id, context: s.film.name, source: s.id + " · " + b.batch,
            value: money(b.amount) + (b.refunded ? " refunded in full" : b.batch === "B-14" ? " due" : " settled"),
            summary: s.date + " · " + s.time + " · " + s.venue.name,
            details: <KeyValueList rows={[
              ["Performance", s.date + " · " + s.time], ["Room", s.venue.name],
              ["Quantity", b.quantity], ["Ticket IDs", Array.from({ length: b.quantity }, (_, j) => b.id + "-" + (j + 1)).join(", ")],
              ["Payment", b.refunded ? "Returned to original payment method" : b.batch === "B-14" ? "Settlement pending" : "Received"],
            ]}/>,
            actions: <>{s.id === rainId && <Button emphasis="text" onClick={() => go("screening")}>View screening</Button>}
              <Button emphasis="text" onClick={() => go("reconciliation")}>Box office reconciliation</Button></>,
          }}/>;
        } },
        { label: "Film", priority: "primary", value: b => b.screening.film.name },
        { label: "Screening", value: b => b.screening.id },
        { label: "Tickets", priority: "secondary", numeric: true, value: b => b.quantity },
        { label: "Amount", priority: "primary", numeric: true, value: b => b.refunded ? -b.amount : b.amount,
          format: (_, b) => (b.refunded ? "−" : "") + money(b.amount) },
        { label: "Batch", priority: "secondary", value: b => b.batch },
        { label: "Status", priority: "primary", value: b => b.refunded ? "Refunded" : b.batch === "B-14" ? "Due" : "Settled" },
      ]}/>
  </WorkspacePage>;
}
function Attendance({ shows, openBookings }: Visit) {
  const [edition, select] = useState("2027");
  const archive = edition === "2026";
  const scans = [90, 0, 121, null, 91, 154, 78, 99];
  return <WorkspacePage title="Attendance" scope="Opening day · Scan returns" context={
    <SelectMenu label="Edition" value={edition} options={["2027", "2026"]} onValueChange={select}/>}
    summary={archive ? "Seven returns received. The fourth is missing. A confirmed zero is a returned count." :
      "Doors have not opened yet. Compare the 2026 opening-day returns."}>
    <DataTable label="Attendance" rows={shows.slice(0, 8)} searchable={false} rowKey={s => s.id}
      columns={[
        { label: "Slot", priority: "identifier", value: s => s.time },
        { label: archive ? "2026 venue" : "Screening", priority: "primary", value: s => archive ? s.venue.name : s.film.name,
          format: (_, s) => archive ? (s.id === rainId ? "Foundry" : s.venue.name) : <Button emphasis="text" onClick={() => openBookings(s.id)}>{s.film.name}</Button> },
        { label: "Scans", priority: "primary", value: s => archive ? scans[shows.indexOf(s)] ?? "Missing" : "Pending" },
      ]}/>
  </WorkspacePage>;
}
function Sales({ bookings, go }: {bookings: Booking[]; go: Go}) {
  const amount = (rows: Booking[]) => rows.reduce((n, b) => n + b.amount, 0);
  const gross = amount(bookings), refunded = amount(bookings.filter(b => b.refunded));
  const due = amount(bookings.filter(b => b.batch === "B-14"));
  const batches = [...new Set(bookings.map(b => b.batch))].map(id => {
    const rows = bookings.filter(b => b.batch === id);
    return { id, count: rows.length, quantity: rows.reduce((n, b) => n + b.quantity, 0), amount: amount(rows) };
  });
  return <WorkspacePage title="Sales" scope="2027 · Cut-off 14 May · GBP"
    actions={<Button emphasis="primary" onClick={() => go("reconciliation")}>Reconcile box office</Button>}
    summary={<MetricBand items={[
      { label: "Gross", value: money(gross) }, { label: "Refunds", value: "−" + money(refunded) },
      { label: "Net", value: money(gross - refunded) }, { label: "Settlement due", value: money(due) },
    ]}/>}>
    <Panel title="Sales by batch">
      <DataTable label="Sales by batch" rows={batches} rowKey={b => b.id} searchable={false}
        columns={[
          { label: "Batch", priority: "identifier", value: b => b.id,
            format: (_, b) => b.id === "B-14" || b.id === "R-04" ? <Button emphasis="text" onClick={() => go(b.id === "B-14" ? "batch" : "refunds")}>{b.id}</Button> : b.id },
          { label: "Bookings", numeric: true, value: b => b.count },
          { label: "Issued", numeric: true, value: b => b.quantity },
          { label: "Gross", numeric: true, priority: "primary", value: b => b.amount, format: (_, b) => money(b.amount) },
          { label: "Settlement", priority: "primary", value: b => b.id === "R-04" ? "Refunded" : b.id === "B-14" ? "Due" : "Settled" },
        ]}/>
    </Panel>
  </WorkspacePage>;
}

// Keep registers, readers and the two decision pages mounted across evidence
// visits so Back can focus the actual control that opened the next page.
// Concealment removes this tree. The festival owns the session request.
export function Operations(props: NorthbankProps) {
  const { page, go, festival } = props;
  const [screening, setScreening] = useState("");
  const [seen, remember] = useState<string[]>([]);
  const shows = useMemo(() => schedule(festival.approved), [festival.approved]);
  const bookings = useMemo(buildBookings, []);
  const cached = ["today", "decisions", "films", "availability", "schedule", "tonight", "screening", "change",
    "bookings", "batch", "refunds", "agreement", "agreements"];
  if (cached.includes(page) && !seen.includes(page)) remember([...seen, page]);
  const visit = { ...props, shows, openBookings: (id: string) => { setScreening(id); go("bookings"); } };
  function render(active: string) {
    const p = { ...visit, page: active };
    switch (active) {
      case "schedule": case "tonight": return <Schedule {...p}/>;
      case "screening": return <ScreeningDetail {...p}/>;
      case "changes": case "change": return <Change {...p}/>;
      case "films": return <Films {...p}/>;
      case "venues": case "availability": case "access": return <Venues {...p}/>;
      case "sales": return <Sales bookings={bookings} go={go}/>;
      case "attendance": return <Attendance {...p}/>;
      case "bookings": case "batch": case "refunds":
        return <Tickets {...p} bookings={bookings} screening={screening} setScreening={setScreening}/>;
      case "agreements": case "agreement": case "reports": case "running": return <Documents {...p}/>;
      case "today": case "decisions": case "activity": return <Briefing {...p}/>;
      default: return <Feedback kind="empty">Choose an area in Northbank.</Feedback>;
    }
  }
  return <>
    {seen.map(id => <Activity key={id} mode={id === page ? "visible" : "hidden"}>{render(id)}</Activity>)}
    {!cached.includes(page) && render(page)}
  </>;
}
