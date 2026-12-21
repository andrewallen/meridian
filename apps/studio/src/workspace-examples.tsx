import { useState } from "react";
import { CircleHelp, FileText, Bookmark, Search, MapPin } from "lucide-react";
import {
  Button,
  CollapsibleSection,
  IconButton,
  Panel,
  SelectMenu,
  Status,
  WorkspaceGrid,
  useRecords,
  useWorkspaceHelp,
  type RecordItem,
} from "@meridian/design-system/core";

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

export function Spacing() {
  return (
    <div className="m-measures">
      <div>
        <strong>Spacing scale</strong>
        <p>Use smaller gaps within a control and larger gaps between groups.</p>
        <div className="m-spacing-steps">
          {[4, 8, 12, 16, 24, 32].map((px) => (
            <div key={px}>
              <span aria-hidden="true" data-space={px} />
              <small>{px} px</small>
            </div>
          ))}
        </div>
      </div>
      <div>
        <strong>Surfaces and corners</strong>
        <p>
          Each sample uses the current theme. Change the appearance in Settings
          to compare.
        </p>
        <div className="m-materials">
          <div>
            Page<small>Flat</small>
          </div>
          <div>
            Control<small>8 px</small>
          </div>
          <div>
            Workspace<small>10 px</small>
          </div>
          <div>
            Overlay<small>12 px</small>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Motion() {
  const [saved, save] = useState(false);
  return (
    <div className="m-showcase-grid">
      <p>
        Try the bookmark. The shaded guides show the hit area around each icon.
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
          Menus settle in 150 ms. Disclosures open in 200 ms. Both sidebars move
          in 220 ms. Try the sidebar toggle with Motion set to Reduced in
          Settings.
        </p>
      </CollapsibleSection>
    </div>
  );
}

export function PanelExamples({ record }: { record: RecordItem }) {
  const [layout, set] = useState("Equal pair");
  const [treatment, change] = useState("Contained");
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
