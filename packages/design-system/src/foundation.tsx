import { useState } from "react";
import { Badge } from "./ui/badge";
import { Switch } from "./ui/switch";
import { Separator } from "./ui/separator";
import { SearchInput } from "./surfaces";

// WorkspaceNavigation uses native scrolling so keyboard, wheel and touch stay
// consistent. ResizeObserver tracks overflow for edge fades without custom scrollbars.
// A MutationObserver finds scrolling surfaces as they mount, ignoring changes that
// cannot add or remove one and scanning at most once per frame, so chart readings
// do not rescan the frame. Scrollbar reveal reads the latest pointer once per frame.
// Fixed target bands and independent scatter axes need point-specific anchors
// and accessible readouts. Share Meridian controls and avoid extra chart engines.
// Apache ECharts draws every plotted chart. engine.tsx keeps a Meridian layer above
// it for hit areas, focus and preview anchors, because the engine has no keyboard
// reading and its shapes are not elements a preview can attach to. Chart keeps the
// engine's own pointer handling for zoom, drill-down and flow highlighting, and
// adds one keyboard slider, a table and full removal while concealed.
// usePrivacy listens passively for pointer, key, wheel and touch activity to
// re-mask after an idle interval. No engine offers idle detection, and the
// browser Idle Detection API needs a permission and reports system-wide use.
// CommandSearch keeps focus in its field and moves an active option through
// aria-activedescendant over a list the consumer has already filtered. Base UI
// Autocomplete (inline, open) adds about 44 KB, moves the caret on Home and End
// and wraps, and shadcn's Command adds its own package and a second dialog stack.
export const foundation = [
  [
    "Actions & menus",
    "Configured",
    "shadcn Button, ButtonGroup, DropdownMenu · Base UI",
    "Base Nova defaults, compact sizes, quiet layout actions and anchored contextual menus.",
  ],
  [
    "Fields & selectors",
    "Configured",
    "shadcn Input, InputGroup, Textarea, Label, Native Select, Select, ToggleGroup, Slider · Base UI",
    "Styled inputs with leading icons and clear actions, native selects where consumer APIs expect them, plus Base UI select menus, segmented toggles and sliders.",
  ],
  [
    "Surfaces & navigation",
    "Configured",
    "shadcn Card, Badge, Separator, Breadcrumb, Pagination, ScrollArea, Kbd",
    "Full Card subcomponent composition, soft semantic status badges, breadcrumb trails, client pagination and keyboard shortcut badges.",
  ],
  [
    "Feedback & notices",
    "Configured",
    "shadcn Alert, Toast, Empty, Skeleton, Progress",
    "Structured empty states, multi-line loading skeletons, semantic alerts, toasts and explicit progress bounds.",
  ],
  [
    "Preferences & popovers",
    "Configured",
    "shadcn Checkbox, Switch, Popover, HoverCard, Sheet · Base UI",
    "Column visibility, table view popovers, hover previews and binary preferences use Base UI state and theme-local portals.",
  ],
  [
    "Tabs & disclosures",
    "Extended",
    "shadcn Tabs, Collapsible, Accordion · Base UI",
    "Shared keyboard selection with contextual counts and animated Base UI disclosures for evidence and detail panels.",
  ],
  [
    "Catalogue & overlays",
    "Configured",
    "shadcn Dialog, Tooltip · Base UI",
    "Theme-local portals keep dialogs, tooltips, menus and popovers aligned with active identity, dark mode and density.",
  ],
  [
    "Command search",
    "Custom",
    "Base UI Input · owned listbox · native dialog",
    "Command palette over a Base UI input and aria-activedescendant listbox inside the browser top layer while preserving consumer-approved match order.",
  ],
  [
    "Analytical table",
    "Extended",
    "TanStack Table · shadcn Table, Popover, Pagination",
    "Full Table subcomponent composition, popover column/grouping controls, additive measures and clean pagination.",
  ],
  [
    "Reading tables",
    "Composed",
    "shadcn Table, InputGroup, Native Select, Pagination",
    "Simple tables and registers compose TableHeader, TableBody, TableRow, TableHead and TableCell with scoped filtering.",
  ],
  [
    "Trends and comparisons",
    "Extended",
    "Apache ECharts Line, Bar, Scatter, Custom, Sankey",
    "Gradient area washes, rounded comparison bars, dashed grids, labelled references, keyboard inspection and disclosure rules.",
  ],
  [
    "Explorable charts",
    "Extended",
    "Apache ECharts Line, Custom, Sankey, Treemap, Heatmap",
    "Zoom, drill-down and flow highlighting from the engine, with Meridian tokens, keyboard reading, an exact table and nothing drawn while concealed.",
  ],
  [
    "Insight and evidence",
    "Composed",
    "shadcn Card, Badge, Collapsible",
    "Meridian defines basis, verification, coverage and limitations inside composed Cards with Collapsible evidence panels.",
  ],
  [
    "System operations & lineage",
    "Composed",
    "shadcn Button, Collapsible · Lucide",
    "Quiet editorial links, guided pipeline tracks, severity-ruled finding registers, dimension scorecards, trust-boundary panels and operational readiness ledgers.",
  ],
  [
    "Application shell",
    "Custom",
    "Meridian · Lucide",
    "One workspace with responsive navigation, identity, density, content width and privacy preferences. Local SVG preserves the distinct geometry of each identity at sidebar and rail sizes.",
  ],
  [
    "Record inspector",
    "Custom",
    "HTML dialog · Meridian",
    "Keep browser focus containment, adjustable width, non-modal docking and return to the original record with Sheet-inspired chrome.",
  ],
  [
    "Specialist graphics",
    "Custom",
    "Meridian SVG and CSS",
    "Relationship and flow diagrams, intervals, allocation, proportional bars and rings retain their own geometry. Custom Sankey ports, routing arrows, transfer cells and floating waterfall steps support keyboard inspection and conceal amounts before drawing.",
  ],
] as const;
export function FoundationInventory({
  children,
}: {
  children?: React.ReactNode;
}) {
  const [custom, setCustom] = useState(false),
    [query, search] = useState("");

  const rows = foundation.filter(
    ([name, kind, origin]) =>
      (!custom || kind === "Custom") &&
      [name, kind, origin]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <div className="m-foundation">
      <h3>Component origins</h3>
      <p>
        Base Nova · Tailwind CSS · Lucide. Engines update through package
        dependencies; src/ui templates are audited locally (see
        src/ui/provenance.json). This guide describes the shared source.
        Application imports are checked separately.
      </p>
      <div className="m-origin-tools">
        <SearchInput
          label="Filter component origins"
          placeholder="Find a control or library"
          value={query}
          onChange={search}
        />
        <label>
          <Switch
            checked={custom}
            onCheckedChange={setCustom}
            aria-label="Custom only"
          />{" "}
          Custom only
        </label>
        {children}
      </div>
      <small role="status">
        {rows.length} of {foundation.length} capabilities
      </small>
      <Separator />
      {rows.map(([name, kind, origin, why]) => (
        <details key={name}>
          <summary>
            <span>{name}</span>
            <Badge variant={kind === "Custom" ? "outline" : "secondary"}>
              {kind}
            </Badge>
          </summary>
          <strong>{origin}</strong>
          <p>{why}</p>
        </details>
      ))}
    </div>
  );
}
