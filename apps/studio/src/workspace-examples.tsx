import { useLayoutEffect, useRef, useState } from "react";
import { CircleHelp, FileText, Bookmark, Search, MapPin } from "lucide-react";
import {
  Button,
  CollapsibleSection,
  DataTable,
  FormField,
  IconButton,
  KeyValueList,
  MetricBand,
  Panel,
  SelectMenu,
  Status,
  WorkspaceGrid,
  useRecords,
  useWorkspaceHelp,
  type RecordItem,
} from "@meridian/design-system";

export function WorkspaceGuide() {
  const help = useWorkspaceHelp();
  return (
    <div className="m-showcase-row">
      <Button
        emphasis="text"
        onClick={help.toggle}
        aria-expanded={help.expanded}
      >
        <CircleHelp />{" "}
        {help.expanded ? "Close workspace help" : "Explore workspace help"}
      </Button>
    </div>
  );
}

const measures = [
  ["Control", "--control"], ["Row", "--m-row-height"], ["Navigation", "--m-nav-height"],
  ["Related controls", "--m-related-gap"], ["Fields", "--m-field-gap"],
  ["Groups", "--m-group-gap"], ["Sections", "--m-section-gap"], ["Page inset", "--pad"],
];

export function Spacing({ density, masked }: { density: string; masked: boolean }) {
  const scale = useRef<HTMLDivElement>(null);
  const [rows, set] = useState<[string, string][]>([]);
  useLayoutEffect(() => {
    const el = scale.current!;
    const read = () => {
      const styles = getComputedStyle(el);
      const next = measures.map(([label, token]): [string, string] =>
        [label, styles.getPropertyValue(token).trim()]);
      set(old => old.every(([, value], i) => value === next[i][1]) && old.length === next.length ? old : next);
    };
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    const touch = matchMedia("(pointer: coarse)");
    touch.addEventListener("change", read);
    return () => {
      observer.disconnect();
      touch.removeEventListener("change", read);
    };
  }, [density]);
  return <>
    <div className="m-measures" ref={scale}>
      <div>
        <h3>{density} · current spacing</h3>
        <p>Heights are minima. Touch, text size and wrapping can increase them.</p>
        <KeyValueList rows={rows} />
      </div>
      <Panel title="Site checks">
        <MetricBand items={[{ label: "Planned visits", value: masked ? "Masked" : 3 }]} />
        <FormField label="Station" defaultValue="North pier" />
        <DataTable label="Check schedule" searchable={false} sortable={false}
          rows={["Morning", "Afternoon"]} rowKey={slot => slot}
          columns={[{ label: "Visit window", value: slot => slot }]} />
      </Panel>
    </div>
    <WorkspaceGrid columns={4}>
      <Panel title="Open"><p>Related work</p></Panel>
      <Panel title="Ruled" treatment="ruled"><p>Summary</p></Panel>
      <Panel title="Contained" treatment="contained"><p>Separate task</p></Panel>
      <Panel title="Inset" treatment="inset"><p>Supporting detail</p></Panel>
    </WorkspaceGrid>
  </>;
}

export function Motion() {
  const [saved, save] = useState(false);
  return (
    <div className="m-showcase-grid">
      <p>
        Try the bookmark. The adjacent symbols are examples of the shared icon family.
        Hover or focus a control for its name.
      </p>
      <div className="m-hit-guide">
        <IconButton
          label={saved ? "Remove bookmark" : "Bookmark field note"}
          action={() => save(!saved)}
        >
          <Bookmark fill={saved ? "currentColor" : "none"} />
        </IconButton>
        <span>{saved ? "Bookmarked" : "Field note"}</span>
        <span aria-hidden="true">
          <Search />
          <MapPin />
          <FileText />
        </span>
      </div>
      <CollapsibleSection summary="Motion preview">
        <p>
          Use brief transitions for menus, selection and the shell. Try the sidebar toggle with Motion set to Reduced in
          Settings.
        </p>
      </CollapsibleSection>
    </div>
  );
}

export function PanelExamples({ record }: { record: RecordItem }) {
  const [layout, set] = useState("Equal pair");
  const [treatment, change] = useState("Open");
  const records = useRecords();
  return (
    <>
      <div className="m-showcase-row">
        <SelectMenu
          label="Panel layout"
          options={["Lead pair", "Equal pair", "Overview pair", "Four columns"]}
          value={layout}
          onValueChange={set}
        />
        <SelectMenu
          label="Panel surface"
          options={["Contained", "Open", "Ruled", "Inset"]}
          value={treatment}
          onValueChange={change}
        />
      </div>
      <div className="m-panel-samples">
        <WorkspaceGrid
          columns={layout === "Four columns" ? 4 : 2}
          variant={
            layout === "Equal pair"
              ? "equal"
              : layout === "Overview pair"
                ? "overview-pair"
                : "default"
          }
        >
          {[
            ["Station log", record.context],
            ["June return", record.value],
            ["Collection", "Monthly"],
            ["Review", "Recorded"],
          ]
            .slice(0, layout === "Four columns" ? 4 : 2)
            .map(([label, detail], i) => (
              <Panel
                key={i}
                title={String(label)}
                tools={
                  i === 1 ? <Status tone="ok" quiet>Recorded</Status> : undefined
                }
                action={
                  i === 0 ? () => records.show(record, "dialog") : undefined
                }
                treatment={
                  treatment.toLowerCase() as
                    | "contained"
                    | "open"
                    | "ruled"
                    | "inset"
                }
              >
                <p>{detail}</p>
              </Panel>
            ))}
        </WorkspaceGrid>
      </div>
    </>
  );
}
