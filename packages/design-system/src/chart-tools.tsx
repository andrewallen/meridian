import { SlidersHorizontal } from "lucide-react";
import { ChartActions, Action, ChartViewToggle } from "./primitives";
import { Button } from "./ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { BooleanField, PopoverPanel } from "./surfaces";

export function EChartDataTable({
  label,
  headers,
  rows,
}: {
  label: string;
  headers: readonly string[];
  rows: readonly (readonly string[])[];
}) {
  return (
    <div className="m-echart-table" tabIndex={0} role="group" aria-label={label + " table"}>
      <Table aria-label={label}>
        <TableHeader>
          <TableRow>
            {headers.map((h) => (
              <TableHead key={h} scope="col">{h}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, i) => (
            <TableRow key={i}>
              <TableHead scope="row">{row[0]}</TableHead>
              {row.slice(1).map((cell, j) => (
                <TableCell key={j}>{cell}</TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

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
