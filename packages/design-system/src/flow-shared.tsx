import { horizontalEdges } from "./primitives";
import { Table, TableHeader, TableRow, TableHead, TableBody } from "./ui/table";
import { useMemo, useState, useRef, type MouseEvent, type ReactNode } from "react";
import { buttonKeys } from "./visuals";
import { flushSync } from "react-dom";
import { ChartTools } from "./chart-tools";
import type { TrendPoint } from "./components";

export function useInspection(selected?: string, preview = false) {
  const origin = useRef<HTMLElement>(null);
  const anchor = useRef<Element>(null);
  const control: TrendPoint["control"] = useRef(null);
  const [chosen, choose] = useState<string>();
  const [hover, setHover] = useState<string>();
  const [focus, setFocus] = useState<string>();
  const [inspecting, setInspecting] = useState(false);
  const active = inspecting ? chosen : (hover ?? focus ?? selected);
  const point = useMemo(
    () => ({ origin, anchor, control, onPreviewChange: setInspecting }),
    [],
  );
  function inspect<T>(
    key: string,
    item: T,
    label: string,
    select?: (item: T) => void,
  ) {
    return {
      ...(select || preview
        ? {
            ...buttonKeys,
            onClick: (event: MouseEvent<SVGGElement>) => {
              if (!preview) return select?.(item);
              const mark = event.currentTarget;
              // A focusable SVG group supports the same focus restoration as a button.
              origin.current = mark as unknown as HTMLElement;
              anchor.current = mark.querySelector("rect, path") ?? mark;
              flushSync(() => choose(key));
              control.current?.select();
            },
            "aria-pressed":
              selected === undefined ? undefined : selected === key,
          }
        : { tabIndex: 0, role: "img" }),
      "aria-label": label,
      className: "m-flow-mark",
      onMouseEnter: () => setHover(key),
      onMouseLeave: () => setHover(undefined),
      onFocus: () => {
        setHover(undefined);
        setFocus(key);
      },
      onBlur: () => setFocus(undefined),
    };
  }
  return {
    active,
    inspecting,
    inspect,
    chosen,
    point,
  };
}

export function short(label: string, length: number) {
  return label.length > length ? label.slice(0, length - 1) + "…" : label;
}

export function FlowFrame({
  children,
  label,
  concealed,
  detail,
  headers,
  rows,
  summary,
  tools,
}: {
  children: ReactNode;
  label: string;
  concealed?: boolean;
  detail?: string;
  headers: string[];
  rows: ReactNode;
  summary: string;
  tools?: {
    chart: "waterfall" | "sankey";
    options: {
      label: string;
      checked: boolean;
      change: (next: boolean) => void;
    }[];
  };
}) {
  const [table, toggle] = useState(false);
  const data = (
    <div ref={horizontalEdges} className="m-flow-scroll">
      <Table aria-label={label}>
        <TableHeader>
          <TableRow>
            {headers.map((h) => (
              <TableHead key={h} scope="col">
                {h}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>{rows}</TableBody>
      </Table>
    </div>
  );
  const plot = (
    <div ref={horizontalEdges} className="m-flow-scroll">
      {children}
    </div>
  );
  if (tools) {
    // Concealed charts keep their uniform plot. Display options and the table
    // return with the figures, with their earlier choices intact.
    return (
      <div className="m-flow" data-chart={tools.chart}>
        {concealed ? (
          <div className="m-flow-note">Values are concealed.</div>
        ) : (
          <ChartTools
            chart={tools.chart}
            options={tools.options.map((o) => o.label)}
            hidden={tools.options.filter((o) => !o.checked).map((o) => o.label)}
            setHidden={(names) =>
              tools.options.forEach((o) => o.change(!names.includes(o.label)))
            }
            table={table}
            toggle={() => toggle(!table)}
          />
        )}
        {table && !concealed ? data : plot}
      </div>
    );
  }
  return (
    <div className="m-flow">
      {plot}
      <div className="m-flow-note" role="status">
        {concealed
          ? "Values are concealed."
          : (detail ?? "Hover or focus to inspect.")}
      </div>
      <details>
        <summary>{summary}</summary>
        {data}
      </details>
    </div>
  );
}
