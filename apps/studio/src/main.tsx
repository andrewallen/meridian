import { createRoot } from "react-dom/client";
import { Activity, useRef, useState, useEffect, useLayoutEffect } from "react";
import {
  LayoutGrid,
  Waves,
  ChartSpline,
  Table2,
  Gauge,
  MapPin,
  ClipboardList,
  CalendarDays,
  SlidersHorizontal,
  ChartColumn,
  FlaskConical,
  PiggyBank,
} from "lucide-react";
import {
  About,
  ToggleChoice,
  SelectMenu,
  ApplicationFrame,
  BrandMark,
  Button,
  useAppearance,
  usePrivacy,
  RecordWorkspace,
  Modal,
} from "@meridian/design-system";
import { version, dependencies } from "../package.json";
import "@meridian/design-system/meridian.css";
import "@meridian/design-system/gallery.css";
import {
  Catalogue,
  categories,
  componentIndex,
  names,
  type Category,
} from "./catalogue";
import { Example } from "./example";
import { Finance } from "./finance";

const surveyAnalysis = [
  { id: "summary", label: "Survey summary", icon: <Gauge /> },
  { id: "samples", label: "Monthly samples", icon: <ChartSpline /> },
  { id: "analysis", label: "Sample analysis", icon: <ChartColumn /> },
  { id: "processing", label: "Laboratory review", icon: <FlaskConical /> },
];
const surveyNetwork = [
  { id: "returns", label: "Monthly returns", icon: <Table2 /> },
  { id: "register", label: "Sample register", icon: <ClipboardList /> },
  { id: "stations", label: "Monitoring stations", icon: <MapPin /> },
  { id: "history", label: "Fieldwork", icon: <CalendarDays /> },
];
const configuration = {
  id: "configuration",
  label: "Survey configuration",
  icon: <SlidersHorizontal />,
};
const survey = [...surveyAnalysis, ...surveyNetwork, configuration];
const finance = { id: "finance", label: "Observatory funding", icon: <PiggyBank /> };
const places = [...survey, finance];
// Each view scrolls its own page.
const pages: Record<string, string> = { survey: "main.m-survey:not(#finance)", finance: "main#finance" };
const pageOf = (view: string) => document.querySelector<HTMLElement>(pages[view] ?? "main.m-catalogue");
const isExample = () => location.hash === "#example" || location.hash === "#finance";
const guidance: Record<Category, string> = {
  Foundations:
    "See how colour, type and spacing work together. Switch between light and dark mode to check the same colours against different surfaces.",
  Controls:
    "Try the controls directly. Clear Station name to see validation, or use the arrow keys to change the delivery option.",
  Information:
    "Try search and sorting in Table. Turn on column controls to resize, group or pin columns. Select a record to inspect its details.",
  Charts:
    "Explore analytical interactions (Compare, Trace, Explain, Explore and Investigate), try every ECharts pattern, and inspect the ECharts additions reference. Use Tab to reach controls, Enter to inspect and Escape to return.",
  Feedback:
    "Choose a content state and try Retry on an error. Open the method note to explore a disclosure.",
  "Layout and navigation":
    "Compare the May return in a tooltip, popover, dialogue and inspector. On small screens the preview opens as a compact dialogue. Press Escape to return.",
};
function catalogueLink() {
  if (location.hash === "#workspace")
    return { group: "Layout and navigation", id: "component-Workspace" } as const;
  if (location.hash === "#charts") return {group:"Charts",id:"component-Bar-chart"} as const;
  if (location.hash === "#timeline")
    return { group: "Information", id: "component-Timeline" } as const;
  if (location.hash === "#overlays")
    return {
      group: "Layout and navigation",
      id: "component-Overlays",
    } as const;
}

function Studio() {
  const settings = useAppearance("meridian-studio");
  // Studio's data is fictional, so figures start visible. Idle re-masking is
  // a session setting and is off until chosen.
  const [idle, setIdle] = useState("Off");
  const privacy = usePrivacy({
    startMasked: false,
    idleMinutes: idle === "Off" ? undefined : parseInt(idle),
  });
  const masked = privacy.masked;
  const [prefs, setPrefs] = useState(false);
  const [example, setExample] = useState(isExample);
  // Preserve table, chart and form state only after the first survey visit.
  const [active, choose] = useState<Category>(
    catalogueLink()?.group ?? "Controls",
  );
  const [section, setSection] = useState(location.hash === "#finance" ? "finance" : "summary");
  const [labView, setLabView] = useState<{ name: string; token: number }>();
  const view = !example ? active : section === "finance" ? "finance" : "survey";
  const [visited, setVisited] = useState<string[]>([]);
  if (!visited.includes(view)) setVisited([...visited, view]);
  const [history, setHistory] = useState<Array<{example: boolean; active: Category; section: string; top: number}>>([]);
  const previous = history.at(-1);
  const positions = useRef(new Map<string, number>());
  const [focus, requestFocus] = useState<
    { id: string; from: string } | undefined
  >(() => {
    const link = catalogueLink();
    return link && { id: link.id, from: "" };
  });
  // Restore a destination before paint. Direct links take priority below.
  useLayoutEffect(() => {
    const page = pageOf(view);
    if (!page) return;
    page.scrollTop = positions.current.get(view) ?? 0;
    const remember = () =>
      positions.current.set(view, Math.max(0, page.scrollTop));
    page.addEventListener("scroll", remember, { passive: true });
    return () => page.removeEventListener("scroll", remember);
  }, [view]);
  useEffect(() => {
    const route = () => {
      setPrefs(false);
      setExample(isExample());
      if (location.hash === "#finance") setSection("finance");
      else if (location.hash === "#example") setSection((s) => s === "finance" ? "summary" : s);
      const link = catalogueLink();
      if (link) {
        choose(link.group);
        requestFocus({ id: link.id, from: "" });
      }
    };
    window.addEventListener("hashchange", route);
    return () => window.removeEventListener("hashchange", route);
  }, []);
  function go(toExample: boolean, target?: string) {
    if (toExample !== example || (target && target !== (example ? section : active))) {
      const top = pageOf(view)?.scrollTop ?? 0;
      setHistory(items => [...items.slice(-49), {example, active, section, top}]);
    }
    setPrefs(false);
    if (toExample === example) requestFocus({ id: "", from: view });
    const hash = !toExample ? "catalogue" : (target ?? section) === "finance" ? "finance" : "example";
    if (location.hash !== "#" + hash && (toExample !== example || hash === "finance" || view === "finance"))
      location.hash = hash;
    if (toExample !== example) setExample(toExample);
  }
  function catalogue(group: Category, title?: string) {
    go(false, title ?? group);
    choose(group);
    requestFocus({
      from: view,
      id: title ? "component-" + title.replaceAll(" ", "-") : "",
    });
  }
  function jump(id: string, viewName?: string) {
    go(true, id);
    setSection(id);
    if (viewName) setLabView((prev) => ({ name: viewName, token: (prev?.token ?? 0) + 1 }));
    requestFocus({ id: id === "finance" ? "" : id, from: view });
  }
  // Act on each focus request once; a change of view alone does not re-run it.
  const revealRef = useRef((request: { id: string; from: string }) => {
    void request;
  });
  revealRef.current = (request) => {
    const target = request.id
      ? document.getElementById(request.id)
      : pageOf(view);
    if (!target) return;
    const behavior =
      request.from === view &&
      !target.closest('[data-motion="Reduced"]') &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "smooth"
        : "instant";
    if (!request.id || request.id === "summary")
      pageOf(view)?.scrollTo({ top: 0, behavior });
    else target.scrollIntoView({ block: "start", behavior });
    if (request.from) target.focus({ preventScroll: true });
  };
  useLayoutEffect(() => {
    if (focus) revealRef.current(focus);
  }, [focus]);
  const commands = [
    ...componentIndex.map(({ group, label, aliases }) => ({
      id: "component-" + label,
      label,
      tag: group,
      aliases,
      run: () => catalogue(group, label),
    })),
    ...names.map((group) => ({
      id: group,
      label: group,
      tag: "Catalogue",
      run: () => catalogue(group),
    })),
    ...survey.map((item) => ({
      ...item,
      tag: "Example",
      aliases: "Moonlight Pier survey",
      sub: "Moonlight Pier",
      run: () => jump(item.id),
    })),
    {
      ...finance,
      tag: "Example",
      aliases: "money wealth reserves endowment funding budget spending treemap calendar heatmap projection forecast personal finance",
      sub: "Moonlight Pier Coastal Trust",
      run: () => jump(finance.id),
    },
  ];
  const sidebar = example
    ? {
        label: "Observatory navigation",
        current: section,
        sections: [
          { title: "Survey & analysis", items: surveyAnalysis },
          { title: "Records & network", items: surveyNetwork },
          { title: "Stewardship & operations", items: [finance, configuration] },
        ],
        onNavigate: jump,
      }
    : {
        label: "Components",
        current: active,
        sections: [
          {
            items: names.map((label) => {
              const Icon = categories[label];
              return { id: label, label, icon: <Icon /> };
            }),
          },
        ],
        onNavigate: (id: string) => catalogue(id as Category),
      };
  return (
    <ApplicationFrame layout="workspace" settings={settings}>
      <RecordWorkspace
        scope={view}
        privacy={{
          ...privacy.control,
          title: masked ? "Show figures" : "Hide figures",
        }}
        back={previous && {
          label: previous.example ? (places.find(item => item.id === previous.section)?.label ?? "Moonlight Pier") : previous.active,
          onClick: () => {
            setHistory(items => items.slice(0, -1));
            setPrefs(false);
            setExample(previous.example);
            choose(previous.active);
            setSection(previous.section);
            window.history.replaceState(null, "", !previous.example ? "#catalogue" : previous.section === "finance" ? "#finance" : "#example");
            requestAnimationFrame(() => {
              const page = pageOf(!previous.example ? previous.active : previous.section === "finance" ? "finance" : "survey");
              page?.scrollTo({top: previous.top, behavior: "instant"});
              page?.focus({preventScroll: true});
            });
          }
        }}
        toggleSettings={() => setPrefs(true)}
        name="Meridian Studio"
        mark={<BrandMark />}
        preferenceKey="meridian-studio-sidebar"
        destinations={
          <nav aria-label="Studio">
            <Button aria-pressed={!example} onClick={() => go(false)}>
              <LayoutGrid size={16} />
              Catalogue
            </Button>
            <Button aria-pressed={example} onClick={() => go(true)}>
              <Waves size={16} />
              Example
            </Button>
          </nav>
        }
        sidebar={sidebar}
        indexContent={
          <div className="m-nav-index">
            <h3>Component index</h3>
            {componentIndex.map(({ group, label }) => (
              <Button
                key={label}
                aria-label={"Go to " + label}
                onPointerEnter={(e) => {
                  const el = e.currentTarget;
                  el.title = el.scrollWidth > el.clientWidth ? label : "";
                }}
                onClick={() => catalogue(group, label)}
              >
                {label}
              </Button>
            ))}
          </div>
        }
        commands={commands}
        dark={settings.dark}
        toggleTheme={settings.toggle}
        help={{
          title: view === "finance" ? "Help · Observatory funding" : example ? "Help · Moonlight Pier" : "Help · " + active,
          whyUse: view === "finance"
            ? "Trace how Moonlight Pier Coastal Trust funds fieldwork, holds reserves and models its twenty-year stewardship outlook. Every figure reconciles across all six ECharts views."
            : example
            ? "Explore the fictional Moonlight Pier Coastal Observatory annual review. Move across sampling, analysis, laboratory review, station coverage, fieldwork and observatory funding."
            : guidance[active],
          understanding: {
            heading: view === "finance" ? "Reading the stewardship charts" : example ? "Reading the observatory review" : "Finding a component",
            body: view === "finance"
              ? [
                  "Point at a mark for its value, or press Tab to reach a chart and use the arrow keys. Press Enter to drill into a reserve fund or filter the daily fieldwork calendar by spending category, and Backspace to go up a level. On the reserve history, + and − zoom in and out.",
                  "The table button shows exact figures. Open any row in the fund ledger for full stewardship notes. Hide figures removes every chart until you show them again.",
                ]
              : example
              ? [
                  "Change the period to update the figures, charts and registers. Hover or step through any month to echo it across linked charts and tables. October has no return.",
                  "Select a month or station for a preview, then choose View details or Open in inspector. Jump to Observatory funding to see how grants and reserves support the same fieldwork year.",
                ]
              : [
                  "Choose a group in the sidebar, or search by analytical interaction, component name or ECharts chart type. Try “compare”, “radar”, “sparkline” or “dropdown”.",
                ],
          },
          currentTab: example ? { label: places.find(item => item.id === section)?.label ?? "Survey", summary: view === "finance" ? "Moonlight Pier Coastal Trust · 2026" : "Moonlight Pier Observatory · 2026" } : undefined,
          relatedPages: example
            ? [{ id:"charts", label:"Explore chart controls",reason:"Compare each chart with its underlying data.",onSelect:()=>catalogue("Charts") }]
            : [{ id:"survey",label:"Explore Moonlight Pier",reason:"Try the same controls in a survey.",onSelect:()=>jump("summary") }],
          planningAhead: {
            heading:"Inspect a record",
            body:["Select a record or chart point. Expand the preview for detail, or open the inspector on wider screens. Drag the title to keep a preview in place as you scroll.", "Use Alt with the arrow keys to move a window and Alt+Home to centre it again."],
          },
          keyboardShortcuts: [
              {
                label: "⌘ K or Ctrl K",
                detail:
                  "Search across Studio. Use the arrow keys and Enter to choose a result.",
              },
              { label: "⌘ \\ or Ctrl \\", detail: "Toggle the sidebar." },
              { label: "Shift+M", detail: "Hide or show sample figures across Studio." },
              { label: "?", detail: "Open help outside a text field." },
              {
                label: "Escape",
                detail: "Close the current panel or search.",
              },
            ],
        }}
        about={
          <About
            version={version}
            meridian={dependencies["@meridian/design-system"]}
            environment="Design reference"
            project={{
              heading: "Meridian design system",
              note: <>GitHub project · Opens in a new tab. Look for <code>{"meridian-v" + dependencies["@meridian/design-system"]}</code> in the published tags. Local versions may be ahead of GitHub.</>,
              links: [
                ["Meridian on GitHub", ""],
                ["Published source tags", "/tags"],
                ["Design guide on GitHub", "/blob/main/DESIGN.md"],
                ["Change history", "/blob/main/CHANGELOG.md"],
              ].map(([label, path]) => ({ label, href: "https://github.com/andrewallen/meridian" + path })),
            }}
          >
            All Moonlight Pier Coastal Observatory survey and trust funding data is fictional.
          </About>
        }
      >
        <Catalogue
          preferences={settings.values}
          masked={masked}
          active={active}
          hidden={example}
          onJumpCatalogue={(title) => catalogue("Charts", title)}
          onJumpSurvey={jump}
        />
        {visited.includes("survey") && (
          <Activity mode={view === "survey" ? "visible" : "hidden"}>
            <Example masked={masked} onSection={setSection} onJump={jump} requestedLabView={labView} />
          </Activity>
        )}
        {visited.includes("finance") && (
          <Activity mode={view === "finance" ? "visible" : "hidden"}>
            <Finance masked={masked} onReturnSurvey={() => jump("summary")} />
          </Activity>
        )}
        {prefs && (
          <Modal
            title="Settings"
            wide
            allowBackground
            close={() => setPrefs(false)}
          >
            <div className="m-preferences">
              <div>
                <p>Changes apply immediately in this browser.</p>
                {(
                  [
                    [
                      "theme",
                      "Appearance",
                      "Follow your device or choose a light or dark theme.",
                      ["System", "Light", "Dark"],
                    ],
                    [
                      "density",
                      "Density",
                      "Adjust the spacing around controls and content.",
                      ["Balanced", "Compact", "Comfortable"],
                    ],
                    [
                      "palette",
                      "Accent colour",
                      "Used for primary actions, links, focus and selected controls. Chart colours stay the same.",
                      ["Indigo", "Teal", "Blue", "Violet", "Navy", "Forest"],
                    ],
                    [
                      "motion",
                      "Motion",
                      "Follow your device or reduce transitions.",
                      ["System", "Reduced"],
                    ],
                  ] as const
                ).map(([key, title, summary, choices]) => (
                  <div className="m-preference-row" key={key}>
                    <div>
                      <h2 id={"label-" + key}>{title}</h2>
                      <p>{summary}</p>
                    </div>
                    {key === "palette" || key === "density" ? (
                      <SelectMenu
                        className="m-accent-choice"
                        label={title}
                        options={choices}
                        value={settings.values[key]}
                        onValueChange={(v) => settings.change(key, v)}
                      />
                    ) : (
                      <ToggleChoice
                        label={title}
                        options={choices}
                        value={settings.values[key]}
                        onChange={(v) => settings.change(key, v)}
                      />
                    )}
                  </div>
                ))}
                <div className="m-preference-row">
                  <div>
                    <h2 id="label-idle">Hide figures when idle</h2>
                    <p>Hide sample figures again after a period without pointer, keyboard or touch activity. This setting lasts for the current visit.</p>
                  </div>
                  <ToggleChoice
                    label="Hide figures when idle"
                    options={["Off", "5 minutes", "15 minutes"]}
                    value={idle}
                    onChange={setIdle}
                  />
                </div>
                <Button emphasis="text" className="m-preference-reset" disabled={settings.isDefault && idle === "Off"} onClick={() => { settings.reset(); setIdle("Off"); }}>
                  Restore defaults
                </Button>
              </div>
            </div>
          </Modal>
        )}
      </RecordWorkspace>
    </ApplicationFrame>
  );
}
createRoot(document.getElementById("root")!).render(<Studio />);
