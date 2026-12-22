import { Handover } from "./handover";
import { useEffect, useRef, useState } from "react";
import { Bookmark, CircleHelp, Save } from "lucide-react";
import {
  Actions,
  BooleanField,
  BreadcrumbTrail,
  Button,
  CollapsibleSection,
  DiffView,
  DocumentView,
  EntityLink,
  ExternalLink,
  Feedback,
  FormField,
  GroupedList,
  HelpTip,
  KeyValueList,
  Notice,
  Panel,
  PopoverPanel,
  ProtectedField,
  RadioField,
  RangeSlider,
  RecordPreview,
  RelationshipDiagram,
  SearchInput,
  SelectMenu,
  Status,
  notify,
  ToggleChoice,
  useRecords,
  type RecordItem,
} from "@meridian/design-system";

const stations = [
  {
    name: "Moonlight Pier",
    region: "East",
    code: "MP",
    type: "Pier",
    method:
      "Collect from both sides of the pier and combine the receipts in one monthly return.",
  },
  {
    name: "Lantern Bay",
    region: "East",
    code: "LB",
    type: "Bay",
    method:
      "Take a high-tide reading inside the breakwater. Keep this return separate from the pier log.",
  },
  {
    name: "West Beach",
    region: "West",
    code: "WB",
    type: "Beach",
    method:
      "Follow the western shoreline. Postpone the visit when the beach is closed.",
  },
];

const partners = ["Reef Point", "Willow Bay", "Seabird Pier", "North Beach", "Oak Quay"].map((name,i) => ({
  name, region:i % 2 ? "East" : "West", code:["RP","WY","SP","NB","OQ"][i],
  type:"Partner", method:"Forward the sample to the coastal lab under a separate partner return.",
}));

function record(site: (typeof stations)[number]): RecordItem {
  return {
    id: "coast-" + site.code,
    title: site.name,
    context: site.region + " coast · " + site.code,
    value: site.type,
    source: "Station register · 2026",
    details: <p>{site.method}</p>,
  };
}

const protocolRevisions: Record<
  string,
  { original: string; revised: string; cadence: string; target: string }
> = {
  MP: {
    cadence: "Monthly",
    target: "20 samples",
    original: [
      "Station: Moonlight Pier (MP)",
      "Collection window: days 6-20",
      "Target samples: 18 per month",
      "Calibration check: quarterly",
      "Receipt log: dual-side pier tally",
      "",
    ].join("\n"),
    revised: [
      "Station: Moonlight Pier (MP)",
      "Collection window: days 6-20",
      "Target samples: 20 per month",
      "Calibration check: monthly before deployment",
      "Receipt log: dual-side pier tally",
      "",
    ].join("\n"),
  },
  LB: {
    cadence: "Monthly",
    target: "15 samples",
    original: [
      "Station: Lantern Bay (LB)",
      "Tide window: high tide inside breakwater",
      "Target samples: 14 per month",
      "Calibration check: quarterly",
      "Receipt log: separate bay return",
      "",
    ].join("\n"),
    revised: [
      "Station: Lantern Bay (LB)",
      "Tide window: high tide inside breakwater",
      "Target samples: 15 per month",
      "Calibration check: monthly before deployment",
      "Receipt log: separate bay return",
      "",
    ].join("\n"),
  },
  WB: {
    cadence: "Monthly",
    target: "10 samples",
    original: [
      "Station: West Beach (WB)",
      "Access rule: postpone visit when shoreline closed",
      "Target samples: 10 per month",
      "Calibration check: monthly before deployment",
      "Receipt log: shoreline log",
      "",
    ].join("\n"),
    revised: [
      "Station: West Beach (WB)",
      "Access rule: postpone visit when shoreline closed",
      "Target samples: 10 per month",
      "Calibration check: monthly before deployment",
      "Receipt log: shoreline log",
      "",
    ].join("\n"),
  },
};

function StationProtocol({
  site,
  masked,
  onInspectSource,
}: {
  site: (typeof stations)[number];
  masked: boolean;
  onInspectSource: () => void;
}) {
  const revision = protocolRevisions[site.code] ?? {
    cadence: "Partner",
    target: "10 samples",
    original: [
      `Station: ${site.name} (${site.code})`,
      "Handover: separate partner return",
      "Calibration check: quarterly",
      "",
    ].join("\n"),
    revised: [
      `Station: ${site.name} (${site.code})`,
      "Handover: separate partner return",
      "Calibration check: monthly before deployment",
      "",
    ].join("\n"),
  };
  const [downloadUrl, setDownloadUrl] = useState<string>();
  useEffect(() => {
    const csv = [
      "station,code,region,cadence,target",
      `${site.name},${site.code},${site.region},${revision.cadence},${revision.target}`,
    ].join("\n") + "\n";
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    setDownloadUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [site.name, site.code, site.region, revision.cadence, revision.target]);

  const markdown = [
    `### ${site.name} · ${site.code}`,
    `${site.method}${site.code === "MP" ? " June’s revision raised routine pier sampling from 18 to 20 bottles per month (plus 4 spring-tide checks to meet the 24-sample monthly survey plan) and moved calibration to monthly." : ""} Check the [station register](station-register) and [coastal handbook](https://example.org/coastal-protocol) before changing calibration intervals.`,
    "",
    "- [x] Verify station code on handover sheet",
    "- [x] Confirm tide-gauge baseline",
    "",
    "| Field | Setting |",
    "| --- | ---: |",
    `| Cadence | ${revision.cadence} |`,
    `| Routine target | ${masked ? "Masked" : revision.target} |`,
  ].join("\n");

  return (
    <CollapsibleSection summary="Protocol notes and revision diff">
      <div className="m-showcase-grid">
        <DocumentView
          label={site.name + " protocol"}
          concealed={masked}
          markdown={markdown}
          resolveLink={(href) =>
            href === "station-register"
              ? { kind: "source", path: href }
              : href.startsWith("https://")
                ? { kind: "external", href }
                : null
          }
          onReveal={onInspectSource}
        />
        <div className="m-showcase-row">
          <ExternalLink
            href={downloadUrl}
            download={`${site.code.toLowerCase()}-protocol.csv`}
            concealed={masked}
          >
            Download {site.code} protocol CSV
          </ExternalLink>
        </div>
        <DiffView
          key={site.code}
          label={site.name + " protocol diff"}
          concealed={masked}
          originalLabel="May 2026"
          revisedLabel="June 2026"
          original={revision.original}
          revised={revision.revised}
        />
      </div>
    </CollapsibleSection>
  );
}

export function Stations({ masked }: { masked: boolean }) {
  const { close, show, dockable } = useRecords();
  const [query, search] = useState("");
  const [region, filter] = useState("");
  const [selected, choose] = useState("MP");
  const [state, setState] = useState("Ready");
  const [bookmarks, mark] = useState<string[]>([]);
  const [network, extend] = useState(false);
  const matches = (network ? [...stations, ...partners] : stations).filter(
    (s) =>
      (!region || s.region === region) &&
      (s.name + " " + s.code)
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const site = matches.find((s) => s.code === selected) ?? matches[0];
  const saved = site && bookmarks.includes(site.code);
  function changeRegion(next: string) {
    close();
    search("");
    filter(next);
  }
  function select(code: string) {
    close();
    choose(code);
  }
  const log = site && record(site);
  return (
    <Panel title="Monitoring stations">
      <div className="m-showcase-grid">
        <p>
          Moonlight Pier supplies the primary survey register above, while Lantern Bay (sheltered breakwater) and West Beach (open shoreline) file companion coverage returns into the same Coastal Lab network.
        </p>
        <div className="m-showcase-row">
          <BreadcrumbTrail
            items={[
              {
                label: "Coast",
                onSelect: region ? () => changeRegion("") : undefined,
              },
              ...(region ? [{ label: region }] : []),
            ]}
          />
          {!region &&
            ["East", "West"].map((r) => (
              <Button key={r} emphasis="text" onClick={() => changeRegion(r)}>
                {r} coast
              </Button>
            ))}
        </div>
        <SearchInput
          label="Find a station"
          placeholder="Find a station by name or code"
          value={query}
          onChange={(next) => {
            close();
            search(next);
          }}
        />
        <CollapsibleSection summary="Simulate station register availability">
          <ToggleChoice
            className="m-gallery-options"
            label="Register state"
            options={["Loading", "Empty", "Error", "Restricted", "Ready"]}
            value={state}
            onChange={(next) => {
              close();
              setState(next);
            }}
          />
          <BooleanField kind="switch" label="Include visiting stations" checked={network} onChange={value=>{
            changeRegion("");
            choose("MP");
            extend(value);
          }} />
        </CollapsibleSection>
        {state === "Loading" ? (
          <Feedback kind="loading">Loading stations…</Feedback>
        ) : state === "Error" ? (
          <Feedback kind="error" retry={() => setState("Ready")}>
            Couldn’t load the station register.
          </Feedback>
        ) : state === "Restricted" ? (
          <Feedback kind="error">Station access is restricted. Ask the survey coordinator for access.</Feedback>
        ) : state === "Empty" ? (
          <Feedback kind="empty">No stations registered yet.</Feedback>
        ) : !site ? (
          <Feedback kind="empty">
            No matching stations. Clear the search or try another region.
          </Feedback>
        ) : (
          <>
            {["East", "West"].map((r) => {
              const group = matches.filter((s) => s.region === r);
              return group.length ? (
                <GroupedList
                  key={r}
                  count={group.length}
                  label={r + " coast"}
                  items={group.map((s) => ({
                    id: s.code,
                    current: site.code === s.code,
                    title: s.name,
                    subtitle: s.type + " · " + s.code,
                    leading: bookmarks.includes(s.code) ? (
                      <Bookmark
                        size={16}
                        fill="currentColor"
                        aria-label="Bookmarked"
                      />
                    ) : <span aria-hidden="true" />,
                    preview: (action) => (
                      <RecordPreview
                        action={action}
                        record={record(s)}
                        onSelect={() => choose(s.code)}
                      />
                    ),
                  }))}
                />
              ) : null;
            })}
            <RelationshipDiagram
              // Station codes and counts are public, so they stay when figures are hidden.
              concealed={false}
              hubTitle="Coastal lab"
              hubSub="Receiving"
              hubVal={
                matches.length === 1
                  ? "1 station"
                  : matches.length + " stations"
              }
              selectedId={site.code}
              onSelect={select}
              nodes={matches.map((s) => ({
                id: s.code,
                label: s.name,
                sub: s.region + " coast",
                val: s.code,
                relation: network ? (s.type === "Partner" ? "Visiting" : "Resident") : undefined,
                tone: "ok",
              }))}
            />
            <section
              className="m-record-summary"
              aria-label={site.name + " station details"}
            >
              <div className="m-record-heading">
                <EntityLink
                  label={site.name}
                  sub="Collection protocol"
                  preview={(action) => (
                    <RecordPreview action={action} record={log} />
                  )}
                />
                <HelpTip
                  label={
                    saved
                      ? "Remove bookmark for " + site.name
                      : "Bookmark " + site.name
                  }
                  delay={400}
                >
                  <Button
                    emphasis="icon"
                    aria-label={"Bookmark " + site.name}
                    data-bookmark="true"
                    aria-pressed={saved}
                    onClick={() =>
                      mark(
                        saved
                          ? bookmarks.filter((id) => id !== site.code)
                          : [...bookmarks, site.code],
                      )
                    }
                  >
                    <Bookmark fill={saved ? "currentColor" : "none"} />
                  </Button>
                </HelpTip>
                <Actions
                  title={site.name}
                  actions={[
                    { label: "View details", run: () => show(log, "dialog") },
                    ...(dockable
                      ? [
                          {
                            label: "Open in inspector",
                            run: () => show(log, "inspector"),
                          },
                        ]
                      : []),
                    {
                      label: "View source",
                      run: () =>
                        show(
                          {
                            id: "protocol-" + site.code,
                            title: "Station register",
                            context: site.name,
                            value: site.code,
                            source: "Field handbook · 2026",
                            details: (
                              <p>
                                {site.method} The lab checks the station code
                                against each handover form.
                              </p>
                            ),
                          },
                          "dialog",
                        ),
                    },
                  ]}
                />
              </div>
              <KeyValueList
                key={site.code}
                rows={[
                  ["Station code", <ProtectedField treatment="show" value={site.code} />],
                  [
                    "Coordinator",
                    <ProtectedField
                      treatment="alias"
                      alias={site.region + " team"}
                      value={"Lead " + site.code}
                    />,
                  ],
                  ["Staff ID", <ProtectedField value={"STAFF-" + site.code} />],
                  [
                    "Handover PIN",
                    masked ? "Masked" : <ProtectedField
                      treatment="temporary"
                      value={site.code + " 382"}
                    />,
                  ],
                ]}
              />
              <StationProtocol
                site={site}
                masked={masked}
                onInspectSource={() =>
                  show(
                    {
                      id: "protocol-" + site.code,
                      title: "Station register",
                      context: site.name,
                      value: site.code,
                      source: "Field handbook · 2026",
                      details: (
                        <p>
                          {site.method} The lab checks the station code against each
                          handover form.
                        </p>
                      ),
                    },
                    "dialog",
                  )
                }
              />
            </section>
          </>
        )}
      </div>
    </Panel>
  );
}

const defaults = {
  name: "Moonlight Pier",
  cadence: "Monthly",
  quality: 80,
  condition: "review",
  notes: true,
  reminders: false,
  delivery: "Email",
};
const checks = [92, 75, 85, 98, 65];
export function Configuration() {
  const [plan, setPlan] = useState(defaults);
  const [saved, save] = useState(defaults);
  const dismiss = useRef(() => {});
  function update(partial: Partial<typeof defaults>) {
    dismiss.current();
    setPlan({ ...plan, ...partial });
  }
  const invalid = !plan.name.trim();
  const changed = JSON.stringify(plan) !== JSON.stringify(saved);
  return (
    <Panel title="Survey configuration">
      <div className="m-showcase-grid">
        <Notice tone="info" title="Next survey cycle">
          Apply lessons from the 2026 review — including monthly pre-deployment
          calibration and post-storm handover checks — to configure the 2027
          monitoring cycle. Changes stay in this example and no reminders are
          sent.
        </Notice>
        <div className="m-form-group">
          <h3>Survey details</h3>
          <FormField
            label="Station name"
            required
            value={plan.name}
            hint="Use the station name for the next field sheet."
            error={invalid ? "Enter a station name." : undefined}
            onChange={(e) => update({ name: e.target.value })}
          />
          <div className="m-form-row">
            <strong>Sampling cadence</strong>
            <ToggleChoice
              className="m-gallery-options"
              label="Sampling cadence"
              value={plan.cadence}
              options={["Weekly", "Monthly", "Quarterly"]}
              onChange={(cadence) => update({ cadence })}
            />
          </div>
        </div>
        <div className="m-form-group">
          <h3>Quality and calibration</h3>
          <div className="m-form-row">
            <strong>Review condition</strong>
            <div className="m-showcase-row">
              <SelectMenu
                label="Review condition"
                value={plan.condition}
                onValueChange={(condition) => update({ condition })}
                options={[
                  { value: "review", label: "Needs review", swatch: "review" },
                  { value: "ready", label: "Verified", swatch: "ok" },
                  { value: "late", label: "Overdue", swatch: "critical" },
                ]}
              />
              <Status
                tone={
                  plan.condition === "late"
                    ? "critical"
                    : plan.condition === "ready"
                      ? "ok"
                      : "review"
                }
              >
                {plan.condition === "late"
                  ? "Escalate to coordinator"
                  : plan.condition === "ready"
                    ? "Ready for fieldwork"
                    : "Awaiting sign-off"}
              </Status>
            </div>
          </div>
          <div className="m-showcase-row">
            <strong>Confidence threshold · {plan.quality}%</strong>
            <PopoverPanel
              title="Calibration checks"
              triggerHint="How calibration works"
              trigger={
                <Button emphasis="icon" aria-label="How calibration works">
                  <CircleHelp />
                </Button>
              }
            >
              <p>
                Trial scores are {checks.join("%, ")}%. A check passes if its
                score meets or exceeds the threshold.
              </p>
            </PopoverPanel>
          </div>
          <RangeSlider
            label="Confidence threshold"
            value={plan.quality}
            min={0}
            max={100}
            step={5}
            onValueChange={(quality) => update({ quality })}
          />
          <span aria-live="polite">
            {checks.filter((score) => score >= plan.quality).length} of{" "}
            {checks.length} calibration checks pass
          </span>
          {checks.some((score) => score < plan.quality) && (
            <Notice quiet tone="review" title="Calibration review">
              Repeat failed checks before deploying the equipment.
            </Notice>
          )}
        </div>
        <div className="m-form-group">
          <h3>Delivery and reminders</h3>
          <div className="m-showcase-row">
            <BooleanField
              kind="checkbox"
              label="Include field notes"
              checked={plan.notes}
              onChange={(notes) => update({ notes })}
            />
            <BooleanField
              kind="switch"
              label="Schedule reminders"
              checked={plan.reminders}
              onChange={(reminders) => update({ reminders })}
            />
          </div>
          <RadioField
            label="Field sheet delivery"
            options={["Email", "Post"]}
            value={plan.delivery}
            onChange={(delivery) => update({ delivery })}
          />
        </div>
        <div className="m-action-footer">
          <Button emphasis="text" disabled={JSON.stringify(plan) === JSON.stringify(defaults)} onClick={() => update(defaults)}>
            Restore defaults
          </Button>
          <div className="m-context-actions">
            <Button
              emphasis="secondary"
              disabled={!changed}
              onClick={() => {
                setPlan(saved);
                dismiss.current();
              }}
            >
              Discard changes
            </Button>
            <Button
              emphasis="primary"
              disabled={invalid || !changed}
              onClick={() => {
                save(plan);
                dismiss.current = notify("Survey plan saved", { tone: "ok" });
              }}
            >
              <Save />
              Save plan
            </Button>
          </div>
        </div>
        <p role="status">
          {changed ? "Unsaved changes. " : ""}Saved plan · {saved.name} ·{" "}
          {saved.cadence} · {saved.delivery}
          {saved.notes ? " with notes" : ""} ·{" "}
          {saved.reminders ? "Reminders on" : "Reminders off"}
        </p>
        <Handover />
      </div>
    </Panel>
  );
}
