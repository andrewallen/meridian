// Inventory public exports against direct bindings in the two Studio views.
// A binding is evidence of wiring, not visual or behavioural coverage.
import ts from "typescript";
import { readFileSync, writeFileSync } from "node:fs";
const config = ts.getParsedCommandLineOfConfigFile(
  "apps/studio/tsconfig.json",
  {},
  ts.sys,
);
const dir = "packages/design-system/src/";
const entries = ["core.ts", "index.ts"];
const program = ts.createProgram(
  [...config.fileNames, ...entries.map((file) => dir + file)],
  config.options,
);
const check = program.getTypeChecker();
const resolve = (s) =>
  s && s.flags & ts.SymbolFlags.Alias ? check.getAliasedSymbol(s) : s;
const uses = new Map();
for (const file of program
  .getSourceFiles()
  .filter((f) => f.fileName.includes("/apps/studio/src/"))) {
  const imports = new Map();
  for (const st of file.statements) {
    if (
      !ts.isImportDeclaration(st) ||
      !st.moduleSpecifier.text.startsWith("@meridian/design-system")
    )
      continue;
    for (const spec of st.importClause?.namedBindings?.elements ?? [])
      imports.set(
        spec.name.text,
        resolve(check.getSymbolAtLocation(spec.name)),
      );
  }
  function walk(n, fn = "") {
    if (ts.isFunctionDeclaration(n)) fn = n.name?.text;
    const jsx = ts.isJsxSelfClosingElement(n) || ts.isJsxOpeningElement(n);
    const node = jsx ? n.tagName : ts.isCallExpression(n) ? n.expression : null;
    if (node && ts.isIdentifier(node) && imports.has(node.text)) {
      const symbol = imports.get(node.text);
      const both =
        file.fileName.endsWith("main.tsx") ||
        file.fileName.endsWith("quality-metrics.tsx") ||
        (file.fileName.endsWith("processing.tsx") &&
          [
            "useScenario",
            "LabChart",
            "Materials",
            "Coverage",
            "entry",
          ].includes(fn));
      const catalogue =
        both ||
        file.fileName.endsWith("workspace-examples.tsx") ||
        file.fileName.endsWith("catalogue.tsx") ||
        fn === "Overlays";
      const seen = uses.get(symbol) ?? [new Set(), new Set()];
      const keys = jsx
        ? n.attributes.properties.map((p) => p.name?.getText() ?? "…")
        : ["call"];
      for (const i of both ? [0, 1] : [catalogue ? 0 : 1])
        for (const key of ["✓", ...keys]) seen[i].add(key);
      uses.set(symbol, seen);
    }
    ts.forEachChild(n, (child) => walk(child, fn));
  }
  walk(file);
}
// New exports require an explicit decision about their place in Studio.
const policy = {
  "core.ts": {
    Standard:
      "About Actions AllocationBar ApplicationFrame BooleanField BrandMark BreadcrumbTrail Button Chart ChartGroup CollapsibleSection CommandSearch ComparisonChart DataTable EntityLink Feedback FormField GroupedList HelpTip IconButton IntervalBar KeyValueList LinkedViews Matrix MetricBand Modal Notice PageNav Panel PopoverPanel PrivacyScope ProportionalBar ProtectedField RadioField RangeSlider RecordPreview RecordWorkspace RelationshipDiagram SankeyDiagram ScatterPlot SearchInput SearchTrigger SegmentedTabs SelectMenu Status TargetBar Timeline notify ToggleChoice Trend WaterfallChart WorkspaceGrid WorkspaceSidebar WorkspaceToolbar",
    Composed: "DetailSummary WorkspaceNavigation",
    Support:
      "formatDate formatNumber useAppearance usePrivacy useRecords useWorkspaceHelp",
    Compatibility: "ToastBanner",
  },
  "index.ts": {
    Support:
      "accent ButtonGroupSeparator ButtonGroupText buttonKeys ChartPanel createToastManager DetailPanel diagramTone DisplayValue FieldLabel formatDocument GroupedListItem HoverDetail initialFilter InspectorBody InspectorHeader moveTab PageHelpContent PageHelpSheet PageHelpTrigger PrivacyToggle rank rowKeys ScrollBar ScrollBox Shortcut StatusMarker statusTone toast ToastRegion ToneMarker TooltipProvider useToastManager WorkspaceMain WorkspaceSidebarFooter",
    Compatibility:
      "AccordionList ActionMenu ActionRow AnalyticalTable AppearanceFields AppearanceSettings ApplicationBar ButtonBar Change Choice Conformance DemoControls Divider DocumentBody DownloadLink EditorialLead EvidenceMargin EvidencePanel Explorer Facts FilterTabs FindingList FlowDiagram FlowMatrix FoundationInventory GoalAction Insight LedgerAction Objective OpsStatusStrip PagedList PageHeader PanelTable PipelineTrack PresetChips ProgressRing QuietBanner QuietDisclosure QuietLink ReadinessGrid Register RelationshipWheel RoutingMap RuntimeStatusCard ScorecardList ScrubAreaChart SelectField Shell SideSheet SourceReference Sparkline StageBrief StatStrip SubNavBar SummaryFilterGrid SwipePanel Table TextArea TextField TitleActions TrustBoundary WorkspaceComposition",
  },
};
const lines = [
  "# Studio API inventory",
  "",
  "Generated with `npm run coverage`. Read alongside [the behaviour audit](REVIEW.md). Each runtime export appears once, with core taking priority. Types and stylesheets are excluded. Columns show directly supplied JSX attributes or calls. A dash can mean a wrapper renders the control internally. An ellipsis indicates a spread. Shared shell and chart factories count for both views. The Overlays fixture belongs to the catalogue.",
  "",
  "Standard entries require a live catalogue binding. Composed entries run inside a standard example (DetailSummary in record previews and WorkspaceNavigation in RecordWorkspace). Support entries are utilities and internal building blocks. Compatibility entries remain available to existing consumers outside the current design vocabulary.",
  "",
  "The last column lists named top-level props without a direct JSX binding in either view. Children, refs, keys and inherited DOM attributes are excluded. Props may have working defaults. Generic, spread, conditional and nested options need manual review. These are leads for review, not a pass rate.",
];
const known = new Set();
const choices = [];
for (const file of entries) {
  const root = program.getSourceFile(dir + file);
  const rows = [];
  for (const exp of check
    .getExportsOfModule(check.getSymbolAtLocation(root))
    .sort((a, b) => a.name.localeCompare(b.name, "en"))) {
    const s = resolve(exp);
    if (!(s.flags & ts.SymbolFlags.Value) || known.has(s)) continue;
    known.add(s);
    const role = Object.keys(policy[file]).find((key) =>
      policy[file][key].split(" ").includes(exp.name),
    );
    if (!role) throw Error("Classify " + file + " / " + exp.name);
    const seen = uses.get(s) ?? [new Set(), new Set()];
    if (role === "Standard" && !seen[0].size)
      throw Error("Missing catalogue example for " + exp.name);
    const signature = check
      .getTypeOfSymbolAtLocation(s, root)
      .getCallSignatures()[0];
    const param = signature?.parameters[0];
    const props =
      param && /^[A-Z]/.test(exp.name)
        ? check.getPropertiesOfType(
            check.getTypeOfSymbolAtLocation(param, root),
          )
        : [];
    const ownProps = props.filter(
      (p) =>
        p.declarations?.some((d) =>
          d.getSourceFile().fileName.includes("/design-system/src/"),
        ) && !["children", "key", "ref"].includes(p.name),
    );
    const unused = ownProps
      .map((p) => p.name)
      .filter((k) => !seen.some((v) => v.has(k)))
      .sort();
    for (const p of ownProps) {
      const t = check.getTypeOfSymbolAtLocation(p, root);
      if (!t.isUnion()) continue;
      const options = t.types
        .filter((x) => x.isStringLiteral() || x.isNumberLiteral())
        .map((x) => String(x.value))
        .sort();
      if (options.length > 1)
        choices.push(
          "| `" +
            exp.name +
            "` | `" +
            p.name +
            "` | " +
            options.join(", ") +
            " |",
        );
    }
    const show = (set) =>
      [...set]
        .filter((k) => k !== "✓")
        .sort()
        .join(", ") || (set.size ? "✓" : "—");
    rows.push(
      "| `" +
        exp.name +
        "` | " +
        role +
        " | " +
        seen.map(show).join(" | ") +
        " | " +
        (unused.join(", ") || "—") +
        " |",
    );
  }
  lines.push(
    "",
    "## " + file + " · " + rows.length + " runtime exports",
    "",
    "| Export | Role | Catalogue | Moonlight Pier | No direct binding |",
    "|---|---|---|---|---|",
    ...rows,
  );
}
lines.push(
  "",
  "## Declared choices",
  "",
  "Top-level literal unions with multiple named or numeric choices. These are accepted inputs. See the review for which ones can be tried interactively. Boolean flags and options inside data models are outside this list.",
  "",
  "| Export | Prop | Choices |",
  "|---|---|---|",
  ...choices.sort(),
);
const output = lines.join("\n") + "\n";
if (process.argv.includes("--check")) {
  if (readFileSync("COVERAGE.md", "utf8") !== output)
    throw Error("Run npm run coverage and review the changes");
} else writeFileSync("COVERAGE.md", output);
