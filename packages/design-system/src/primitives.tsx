import { usePortalContainer } from "./portal";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";
import { createContext, useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { SectionTreatment } from "./components";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "./ui/collapsible";
import { cn } from "./ui/cn";
import {
  ChartScatter, ChartNoAxesCombined, ChartNetwork, ChartColumnDecreasing,
  ChartColumn,
  LayoutPanelLeft,
  CalendarDays,
  ChartLine,
  ChartSpline,
  LayoutGrid,
  Table2,
  Maximize2,
  PanelRightOpen,
  X,
  ChevronDown,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  CircleCheck,
  CircleAlert,
  CircleHelp,
  TriangleAlert,
  Info,
} from "lucide-react";
import type { ComponentProps } from "react";
import { Button } from "./ui/button";
export { Input as Field } from "./ui/input";
export { NativeSelect as Picker } from "./ui/native-select";
export { Table as GridTable } from "./ui/table";

export function HelpTip({
  delay,
  label,
  children,
  side = "top",
  align = "center",
}: {
  delay?: number;
  label: React.ReactNode;
  children: React.ReactElement;
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
}) {
  const container = usePortalContainer();
  return (
    <Tooltip>
      <TooltipTrigger delay={delay} render={children} />
      <TooltipContent
        className="m-popup m-tooltip"
        container={container}
        side={side}
        align={align}
      >
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

export function ChartViewToggle({ table, chart, onToggle }: {
  table: boolean;
  chart: "line" | "bar" | "scatter" | "target" | "waterfall" | "sankey" | "treemap" | "calendar" | "matrix" | "custom";
  onToggle: () => void;
}) {
  const label = table ? "View chart" : "View data";
  const Icon = !table ? Table2 : {bar:ChartColumn,line:ChartLine,scatter:ChartScatter,target:ChartNoAxesCombined,waterfall:ChartColumnDecreasing,sankey:ChartNetwork,treemap:LayoutPanelLeft,calendar:CalendarDays,matrix:LayoutGrid,custom:ChartSpline}[chart];
  return (
    <HelpTip label={label} delay={400}>
      <Button type="button" variant="ghost" className="icon" aria-label={label} onClick={onToggle}>
        <Icon size={16} aria-hidden="true" />
      </Button>
    </HelpTip>
  );
}

export function OverlayActions({ close, onInspect, onExpand }: {
  close: () => void;
  onInspect?: () => void;
  onExpand?: () => void;
}) {
  function control(label: string, icon: ReactNode, run: () => void, className = "icon") {
    return (
      <HelpTip label={label} delay={400}>
        <Button type="button" variant="ghost" size="icon" className={className}
          aria-label={label} onClick={run}>
          {icon}
        </Button>
      </HelpTip>
    );
  }
  return (
    <div className="m-overlay-actions">
      {onExpand && control("View details", <Maximize2 />, onExpand)}
      {onInspect && control("Open in inspector", <PanelRightOpen />, onInspect, "icon m-inspect")}
      {control("Close", <X />, close)}
    </div>
  );
}

// Keep the native React prop surface, including refs. Layout actions use the
// same Base UI button with a quiet variant and the containing pattern's size.
export function Action({
  type = "button",
  className: supplied,
  emphasis,
  ...props
}: ComponentProps<"button"> & {emphasis?:"primary"|"secondary"|"text"|"icon"|"destructive"}) {
  const className = emphasis ? [{primary:"primary",secondary:"btn",text:"text",icon:"icon",destructive:""}[emphasis],supplied].filter(Boolean).join(" ") : supplied;
  const tokens = className?.split(/\s+/) ?? [];
  const variant =
    tokens.includes("primary") || tokens.includes("accent")
      ? "default"
      : tokens.includes("btn")
        ? "outline"
        : "ghost";
  return (
    <Button
      type={type}
      data-emphasis={emphasis ?? (className ? undefined : "default")}
      variant={emphasis==="destructive"?"destructive":variant}
      size={
        tokens.includes("icon")
          ? "icon"
          : tokens.includes("sm")
            ? "sm"
            : "default"
      }
      className={className}
      {...props}
    />
  );
}

// Normalise severity at the presentation boundary. Chart series, data quality
// and permission state are separate from severity.
export type MeridianTone =
  | "neutral"
  | "info"
  | "ok"
  | "review"
  | "critical"
  | "unknown";
export function statusTone(value?: string): MeridianTone {
  switch (value) {
    case "bad":
      return "critical";
    case "warn":
      return "review";
    case "ok":
    case "critical":
    case "review":
    case "unknown":
    case "info":
      return value;
    default:
      return "neutral";
  }
}

export const statusIcons = {
  neutral: Info,
  info: Info,
  ok: CircleCheck,
  review: CircleAlert,
  critical: TriangleAlert,
  unknown: CircleHelp,
};

export function metricUnavailable(value: ReactNode) {
  return (
    value == null ||
    (typeof value === "number" && !Number.isFinite(value)) ||
    (typeof value === "string" && !value.trim())
  );
}

export function sectionClass(
  base: string,
  treatment: SectionTreatment,
  extra?: string,
) {
  return [base, "m-section", "m-sec-" + treatment, extra]
    .filter(Boolean)
    .join(" ");
}

// Share only the action and its visual indicator. Each table owns its local,
// controlled or TanStack sorting state and any column-resize handles.
type SortDirection = "asc" | "desc" | false;
export function sortOrder(order: SortDirection) {
  return order === "asc"
    ? "ascending"
    : order === "desc"
      ? "descending"
      : undefined;
}
export function SortAction({
  label,
  order,
  priority,
  onClick,
}: {
  label: string;
  order: SortDirection;
  priority?: number;
  onClick: ComponentProps<"button">["onClick"];
}) {
  const Icon = !order ? ArrowUpDown : order === "asc" ? ArrowUp : ArrowDown;
  return (
    <Action className="m-sort-action" onClick={onClick}>
      {label}
      <Icon size={14} aria-hidden="true" />
      {order && priority != null && <span aria-hidden="true">{priority}</span>}
    </Action>
  );
}

export function Disclosure({
  quiet = false,
  summary,
  count,
  subtitle,
  defaultOpen = false,
  open,
  onOpenChange,
  className,
  children,
}: {
  quiet?: boolean;
  summary: ReactNode;
  count?: number | string;
  subtitle?: string;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  children: ReactNode;
}) {
  const prefix = quiet ? "m-qdisc" : "m-disclosure";
  const Chevron = quiet ? ChevronRight : ChevronDown;
  return (
    <Collapsible
      defaultOpen={defaultOpen}
      open={open}
      onOpenChange={onOpenChange}
      className={cn(prefix, className)}
    >
      <CollapsibleTrigger className={prefix + "-trigger"}>
        <Chevron className={prefix + "-icon"} aria-hidden="true" />
        <span className={prefix + "-title"}>{summary}</span>
        {count != null && <span className="m-qdisc-count">{count}</span>}
        {subtitle && <span className="m-qdisc-sub">{subtitle}</span>}
      </CollapsibleTrigger>
      <CollapsibleContent className={prefix + "-body"}>
        {quiet ? <div className="m-qdisc-inner">{children}</div> : children}
      </CollapsibleContent>
    </Collapsible>
  );
}

// React 19 callback ref. Track both viewport and content changes, including
// chart/table switches and a previously hidden tab becoming visible.
export function horizontalEdges(host: HTMLDivElement | null) {
  if (!host) return;
  const update = () => {
    const remaining = host.scrollWidth - host.clientWidth - host.scrollLeft;
    host.toggleAttribute("data-more-left", host.scrollLeft > 1);
    host.toggleAttribute("data-more-right", remaining > 1);
  };
  // The edge hints can change the table's available space. Let WebKit
  // finish the current resize pass before changing that layout again.
  let frame = 0;
  const observer = new ResizeObserver(() => {
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0;
      update();
    });
  });
  observer.observe(host);
  if (host.firstElementChild) observer.observe(host.firstElementChild);
  host.addEventListener("scroll", update, { passive: true });
  update();
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    host.removeEventListener("scroll", update);
  };
}

// Only transient chart readings compete for space. Record previews and
// inspectors have their own lifetimes and must survive a change of reading.
let dismissReading: (() => void) | undefined;
export function claimReading(dismiss: () => void) {
  dismissReading?.();
  const events = new AbortController();
  const release = () => {
    events.abort();
    if (dismissReading === close) dismissReading = undefined;
  };
  const close = () => {
    release();
    dismiss();
  };
  dismissReading = close;
  const options = { capture: true, signal: events.signal };
  for (const type of ["scroll", "resize"])
    window.addEventListener(type, close, options);
  // Let the chart activate the original mark before its SVG is redrawn.
  window.addEventListener("click", close, { signal: events.signal });
  window.addEventListener("blur", close, { signal: events.signal });
  window.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.stopPropagation();
      event.preventDefault();
      close();
    } else if (event.key === "Tab") close();
  }, options);
  return release;
}

// React callback ref for readings rendered inside a plot.
export function chartReading(dismiss: () => void) {
  return (node: HTMLSpanElement | null) => node ? claimReading(dismiss) : undefined;
}

// One delegated listener per plot, including SVG paths and nested labels.
// Keep the readout outside scroll masks and out of the pointer's hit area.
export function chartHover(host: HTMLElement | SVGSVGElement | null) {
  if (!host) return;
  let tip: HTMLSpanElement | undefined;
  let release: (() => void) | undefined;
  const hide = () => {
    release?.();
    release = undefined;
    tip?.remove();
    tip = undefined;
  };
  const show = (mark: Element | null, x: number, y: number) => {
    const label = mark?.getAttribute("data-chart-tip");
    if (!label) return hide();
    if (!tip) {
      if (host.closest(".frame")?.querySelector(".m-preview[data-open]")) return;
      tip = document.createElement("span");
      tip.className = "m-chart-tip m-floating-reading";
      tip.setAttribute("role", "tooltip");
      tip.style.fontFamily = getComputedStyle(host).fontFamily;
      document.body.append(tip);
      release = claimReading(hide);
    }
    if (tip.textContent !== label) tip.textContent = label;
    const left = Math.max(8, Math.min(x - tip.offsetWidth / 2, innerWidth - tip.offsetWidth - 8));
    const above = y - tip.offsetHeight - 14;
    tip.style.left = left + "px";
    tip.style.top = Math.max(8, Math.min(above >= 8 ? above : y + 16, innerHeight - tip.offsetHeight - 8)) + "px";
  };
  const move = (event: Event) => {
    if (!(event instanceof PointerEvent) || event.pointerType === "touch" || event.buttons) return;
    if (event.target instanceof Element)
      show(event.target.closest("[data-chart-tip]"), event.clientX, event.clientY);
  };
  const focus = (event: Event) => {
    const target = event.target;
    if (!(target instanceof Element) || !target.matches(":focus-visible")) return;
    const mark = target.closest("[data-chart-tip]") ?? target.querySelector("[data-chart-tip]");
    if (!mark) return;
    const box = (mark.querySelector("rect, path") ?? mark).getBoundingClientRect();
    show(mark, box.left + box.width / 2, box.top);
  };
  host.addEventListener("focusin", focus);
  host.addEventListener("focusout", hide);
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerleave", hide);
  host.addEventListener("pointerdown", hide);
  return () => {
    hide();
    host.removeEventListener("focusin", focus);
    host.removeEventListener("focusout", hide);
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerleave", hide);
    host.removeEventListener("pointerdown", hide);
  };
}


// Controls stay owned by the chart, even when displayed next to a parent title.
export const ChartDestination = createContext<HTMLDivElement | null | undefined>(undefined);
export function ChartActions({ children }: {children: ReactNode}) {
  const destination = useContext(ChartDestination);
  const actions = <div className="m-context-actions m-chart-actions">{children}</div>;
  if (destination === undefined) return actions;
  return destination && createPortal(actions, destination);
}
