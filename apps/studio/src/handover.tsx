import { useState } from "react";
import { Undo2 } from "lucide-react";
import {
  BooleanField,
  Button,
  CollapsibleSection,
  DataTable,
  FormField,
  GroupedList,
  IconButton,
  Notice,
  Panel,
  RadioField,
  RangeSlider,
  SelectMenu,
  Status,
  ToggleChoice,
  WorkspaceGrid,
  useWorkspaceHelp,
} from "@meridian/design-system/core";

const initial = {
  note: "Return the temperature logger after the final visit.",
  lead: "",
  priority: "Routine",
  hours: 4,
  reminder: true,
  channel: "Email",
};

const kit = [
  { name: "Temperature logger", check: "Calibrated" },
  { name: "Sampling bottles", check: "Sealed" },
  { name: "Field notebook", check: "Issued" },
];

export function Handover() {
  const help = useWorkspaceHelp();
  const [draft, setDraft] = useState<typeof initial | null>(initial);
  const [removed, setRemoved] = useState<typeof initial | null>(null);
  const [packed, setPacked] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const update = (partial: Partial<typeof initial>) =>
    draft && setDraft({ ...draft, ...partial });
  const restore = () => {
    setDraft(removed);
    setRemoved(null);
  };
  return (
    <CollapsibleSection
      summary="Prepare a handover"
      open={expanded}
      onOpenChange={setExpanded}
    >
      <div className="m-showcase-grid">
        <Notice
          role="note"
          title="Field kit and crew"
          action={
            <Button emphasis="text" onClick={help.toggle}>
              {help.expanded ? "Close survey help" : "Survey help"}
            </Button>
          }
        >
          This practice handover is independent of the saved plan. No messages
          are sent.
        </Notice>
        <WorkspaceGrid variant="equal">
          <Panel title="Field kit" treatment="inset">
            <BooleanField
              label="All equipment packed"
              checked={packed}
              onChange={setPacked}
            />
            <DataTable
              label="Equipment to pack"
              // The packing list holds no figures, so it stays when figures are hidden.
              concealed={false}
              rows={packed ? [] : kit}
              rowKey={(item) => item.name}
              columns={[
                { label: "Equipment", value: (item) => item.name },
                { label: "Check", value: (item) => item.check },
              ]}
              searchable={false}
              sortable={false}
            />
            {packed && (
              <Notice quiet tone="ok" title="Packing complete">
                The kit is ready for collection.
              </Notice>
            )}
          </Panel>
          <Panel title="Duty roster" treatment="open">
            <GroupedList
              label="Field leads"
              count={2}
              items={["East", "West"].map((region) => ({
                title: region + " team",
                subtitle: region + " coast",
                current: draft?.lead === region,
                onSelect: draft ? () => update({ lead: region }) : undefined,
                trailing: (
                  <Status
                    compact
                    tone={draft?.lead === region ? "ok" : "neutral"}
                  >
                    {draft?.lead === region ? "Lead" : "Available"}
                  </Status>
                ),
              }))}
            />
          </Panel>
        </WorkspaceGrid>
        {draft ? (
          <div className="m-form-group">
            <h3>Handover draft</h3>
            <FormField label="Receiving lab" value="Coastal lab" readOnly />
            <FormField
              multiline
              rows={3}
              label="Handover note"
              value={draft.note}
              hint="Optional"
              onChange={(e) => update({ note: e.target.value })}
            />
            <div className="m-form-row">
              <strong>Field lead</strong>
              <SelectMenu
                label="Field lead"
                placeholder="Assign a team"
                size="sm"
                value={draft.lead}
                options={["East", "West"]}
                onValueChange={(lead) => update({ lead })}
              />
            </div>
            <div className="m-form-row">
              <strong>Priority</strong>
              <ToggleChoice
                label="Handover priority"
                options={["Routine", "Urgent"]}
                value={draft.priority}
                size="default"
                variant="default"
                onChange={(priority) => update({ priority })}
              />
            </div>
            <strong>Collection within {draft.hours} hours</strong>
            <RangeSlider
              label="Collection deadline in hours"
              min={2}
              max={12}
              value={draft.hours}
              onValueChange={(hours) => update({ hours })}
            />
            {!draft.lead && <p>Assign a team to enable delivery reminders.</p>}
            <BooleanField
              kind="switch"
              label="Remind the field lead"
              checked={!!draft.lead && draft.reminder}
              disabled={!draft.lead}
              onChange={(reminder) => update({ reminder })}
            />
            <RadioField
              label="Reminder channel"
              disabled={!draft.lead || !draft.reminder}
              options={["Email", "Text"]}
              value={draft.channel}
              onChange={(channel) => update({ channel })}
            />
            <FormField
              label="Recipient"
              disabled={!draft.lead || !draft.reminder}
              readOnly
              value={draft.lead ? draft.lead + " team duty contact" : ""}
            />
            <div className="m-showcase-row">
              <Button
                emphasis="destructive"
                onClick={() => {
                  setRemoved(draft);
                  setDraft(null);
                }}
              >
                Remove draft
              </Button>
              <IconButton label="Undo removal" action={restore} disabled>
                <Undo2 />
              </IconButton>
            </div>
          </div>
        ) : (
          <Notice
            tone="critical"
            title="Handover draft removed"
            action={
              <Button emphasis="secondary" onClick={restore}>
                Undo removal
              </Button>
            }
          >
            The saved survey plan is unchanged.
          </Notice>
        )}
      </div>
    </CollapsibleSection>
  );
}
