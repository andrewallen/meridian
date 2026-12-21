import { SlidersHorizontal } from "lucide-react";
import { ChartActions, Action, ChartViewToggle } from "./primitives";
import { Button } from "./ui/button";
import { BooleanField, PopoverPanel } from "./surfaces";

export function ChartTools({
  chart,
  options,
  hidden,
  setHidden,
  table,
  toggle,
}: {
  chart: "target" | "scatter" | "waterfall" | "sankey";
  options: string[];
  hidden: string[];
  setHidden: (value: string[]) => void;
  table: boolean;
  toggle: () => void;
}) {
  const title = {
    waterfall: "Waterfall settings",
    sankey: "Sankey settings",
    target: "Target bar settings",
    scatter: "Scatter plot settings",
  }[chart];
  return (
    <ChartActions>
      <ChartViewToggle chart={chart} table={table} onToggle={toggle} />
      <PopoverPanel
        title={title}
        triggerHint={title}
        closable
        align="end"
        side="bottom"
        trigger={
          <Button
            type="button"
            variant="ghost"
            className="icon"
            aria-label={title}
          >
            <SlidersHorizontal size={16} />
          </Button>
        }
      >
        {options.map((key) => (
          <BooleanField
            key={key}
            label={key}
            kind="switch"
            checked={!hidden.includes(key)}
            onChange={(value) =>
              setHidden(
                value ? hidden.filter((k) => k !== key) : [...hidden, key],
              )
            }
          />
        ))}
        <Action
          emphasis="text"
          disabled={!hidden.length}
          onClick={() => setHidden([])}
        >
          Restore defaults
        </Action>
      </PopoverPanel>
    </ChartActions>
  );
}
