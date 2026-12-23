import { Info, Maximize2, PanelRight, MessageSquare } from "lucide-react";
import { Status, HelpTip, RecordPreview, useRecords, Button, type RecordItem } from "@meridian/design-system";
function reading(row: {
  id: string;
  name: string;
  state: string;
  detail: string;
}): RecordItem {
  const { state, detail } = row;
  return {
    id: row.id,
    title: row.name,
    context: "Moonlight Pier · Monthly return",
    value: detail,
    source: "Survey log · 31 December 2026",
    status: (
      <Status
        quiet={state === "Recorded"}
        tone={
          state === "Recorded" ? "ok" : state === "Missing" ? "review" : "info"
        }
      >
        {state}
      </Status>
    ),
    details: (
      <p>
        {state === "Missing"
          ? "A severe October harbour storm damaged the pier deck and prevented field submission. No return was submitted, so October is excluded from the total rather than counted as zero."
          : state === "Provisional"
            ? "Post-storm recovery batch awaiting final Coastal Lab sign-off before the 2026 survey log closes."
            : detail === "0 samples"
              ? "Planned spring deck inspection closed the pier during the April window. The crew logged a confirmed zero return, which counts as a reported month."
              : "Verified monthly return counting water and sediment bottles delivered to Coastal Lab."}
      </p>
    ),
  };
}

export function Overlays({ masked }: { masked: boolean }) {
  const { show, dockable, compact } = useRecords();
  const may = {
    wide: true,
    ...reading({
      id: "SUR-5",
      name: "May 2026",
      state: "Recorded",
      detail: masked ? "Masked" : "23 samples",
    }),
  };
  return (
    <>
      <div className="m-record-summary">
        <div className="m-record-heading">
          <div>
            <strong>May 2026</strong>
            <div>Moonlight Pier · {may.value}</div>
          </div>
          <Status tone="ok" quiet>
            Recorded
          </Status>
        </div>
        <div className="m-showcase-row">
          <RecordPreview
            record={may}
            action={
              <Button emphasis="text">
                <MessageSquare aria-hidden="true" />
                Small popover
              </Button>
            }
          />
          <Button
            emphasis="text"
            onClick={(e) => show(may, "dialog", e.currentTarget)}
          >
            <Maximize2 aria-hidden="true" />
            Large popup
          </Button>
          {dockable && (
            <Button
              emphasis="text"
              onClick={(e) => show(may, "inspector", e.currentTarget)}
            >
              <PanelRight aria-hidden="true" />
              Inspector sidebar
            </Button>
          )}
          <HelpTip delay={400} label={`May 2026 · ${may.value} · Recorded`}>
            <Button emphasis="text">
              <Info size={16} />
              Tooltip
            </Button>
          </HelpTip>
        </div>
      </div>
      {!dockable && (
        <p>
          The inspector sidebar is available on wider screens.
          {compact && " Previews open as dialogues on this screen."}
        </p>
      )}
    </>
  );
}
