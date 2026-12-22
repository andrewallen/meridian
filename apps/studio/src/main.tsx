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
  ApplicationFrame,
  BrandMark,
  Button,
  KeyValueList,
  Status,
  usePageHistory,
  useAppearance,
  usePrivacy,
  RecordWorkspace,
  WorkspaceSettings,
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
import { GettingStarted } from "./getting-started";
import { Example } from "./example";
import { StationReturns, stationPages, stationPeriods, type StationPage } from "./station-returns";
import { Finance, financeSections } from "./finance";

const survey = [
  { id: "summary", label: "Survey summary", icon: <Gauge /> },
  { id: "samples", label: "Monthly samples", icon: <ChartSpline /> },
  { id: "analysis", label: "Sample analysis", icon: <ChartColumn /> },
  { id: "processing", label: "Laboratory review", icon: <FlaskConical /> },
  { id: "returns", label: "Monthly returns", icon: <Table2 /> },
  { id: "register", label: "Sample register", icon: <ClipboardList /> },
  { id: "stations", label: "Monitoring stations", icon: <MapPin /> },
  { id: "history", label: "Fieldwork", icon: <CalendarDays /> },
  { id: "configuration", label: "Survey configuration", icon: <SlidersHorizontal /> },
];
const finance = { id: "finance", label: "Observatory funding", icon: <PiggyBank /> };
const equipment = {
  id: "station-returns", label: stationPages["station-returns"], icon: <ClipboardList />,
  aliases: "equipment checks partners overdue",
};
const examplePages = [
  { id: "survey", label: "Coastal survey", icon: <Gauge /> },
  finance,
];
const places = [...survey, finance, equipment];
const exampleView = (section: string) =>
  section === "finance" || section === equipment.id ? section : "survey";
const exampleHash = (section: string) =>
  section === "finance" || section === equipment.id ? section : "example";
// Each view scrolls its own page.
const pages: Record<string, string> = {
  survey: "main#coastal-survey",
  "station-returns": "main.m-workspace-main:not([hidden], #coastal-survey, #finance)",
  finance: "main.m-workspace-main#finance",
};
const pageOf = (view: string) => document.querySelector<HTMLElement>(pages[view] ?? "main.m-catalogue");
const isExample = () => ["#example", "#finance", "#station-returns"].includes(location.hash);
const guidance: Record<Category, string> = {
  Foundations:
    "See how colour, type and spacing work together. Switch between light and dark mode to check the same colours against different surfaces.",
  Controls:
    "Try the controls directly. Clear Station name to see validation, or use the arrow keys to change the delivery option.",
  Information:
    "Try search and sorting in Table. Turn on column controls to resize, group or pin columns. Select a record to inspect its details.",
  Charts:
    "Explore analytical interactions (Compare, Trace, Explain, Explore and Investigate), try the built-in ECharts patterns and live EChart additions, and filter the full ECharts reference inventory. Use Tab to reach controls, Enter to inspect and Escape to return.",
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
  const [intro, setIntro] = useState(location.hash === "#start");
  function closeIntro() {
    setIntro(false);
    if (location.hash === "#start") window.history.replaceState(null, "", "#catalogue");
  }
  const [example, setExample] = useState(isExample);
  // Preserve table, chart and form state only after the first survey visit.
  const [active, choose] = useState<Category>(
    catalogueLink()?.group ?? "Controls",
  );
  const firstInGroup = (group: Category) =>
    componentIndex.find((item) => item.group === group)?.label ?? "";
  const [activeComponent, setActiveComponent] = useState<string>(() => {
    const link = catalogueLink();
    return link
      ? (componentIndex.find((item) => "component-" + item.label.replaceAll(" ", "-") === link.id)?.label ??
          firstInGroup(link.group))
      : firstInGroup("Controls");
  });
  const [section, setSection] = useState(location.hash === "#finance" ? "finance" : location.hash === "#station-returns" ? equipment.id : "summary");
  const journey = usePageHistory(stationPages, "station-returns");
  const [month, setMonth] = useState(stationPeriods[0]);
  const previousMask = useRef(masked);
  useLayoutEffect(() => {
    if (previousMask.current !== masked) {
      previousMask.current = masked;
      journey.reset();
    }
  }, [masked, journey]);
  const [financeSection, setFinanceSection] = useState<string>(financeSections[0].id);
  const [labView, setLabView] = useState<{ name: string; token: number }>();
  const view = !example ? active : exampleView(section);
  const equipmentOpen = view === equipment.id;
  const [visited, setVisited] = useState<string[]>([]);
  if (!visited.includes(view)) setVisited([...visited, view]);
  const [history, setHistory] = useState<Array<{example: boolean; active: Category; section: string; top: number}>>([]);
  const previous = history.at(-1);
  const positions = useRef(new Map<string, number>());
  const jumpLock = useRef<{ until: number; cleanup?: () => void }>({ until: 0 });
  const lockScrollSpy = (page: HTMLElement | null) => {
    jumpLock.current.cleanup?.();
    const until = performance.now() + 750;
    const release = () => {
      jumpLock.current.until = 0;
      jumpLock.current.cleanup?.();
      jumpLock.current.cleanup = undefined;
    };
    const timer = window.setTimeout(release, 750);
    const events = ["wheel", "pointerdown", "touchstart", "keydown"] as const;
    for (const type of events)
      page?.addEventListener(type, release, { passive: true, once: true });
    page?.addEventListener("scrollend", release, { once: true });
    jumpLock.current = {
      until,
      cleanup: () => {
        window.clearTimeout(timer);
        for (const type of events) page?.removeEventListener(type, release);
        page?.removeEventListener("scrollend", release);
      },
    };
  };
  const spyActive = () => performance.now() >= jumpLock.current.until;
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
  useLayoutEffect(() => {
    document.querySelector<HTMLElement>(".m-nav-scroll")?.scrollTo({ top: 0 });
  }, [example]);
  useEffect(() => () => jumpLock.current.cleanup?.(), []);
  useEffect(() => {
    const route = () => {
      setPrefs(false);
      setIntro(location.hash === "#start");
      setExample(isExample());
      if (location.hash === "#finance") setSection("finance");
      else if (location.hash === "#station-returns") setSection(equipment.id);
      else if (location.hash === "#example") setSection(s => exampleView(s) !== "survey" ? "summary" : s);
      const link = catalogueLink();
      if (link) {
        choose(link.group);
        const match = componentIndex.find(
          (item) => "component-" + item.label.replaceAll(" ", "-") === link.id,
        );
        setActiveComponent(match?.label ?? firstInGroup(link.group));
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
    const hash = !toExample ? "catalogue" : exampleHash(target ?? section);
    if (location.hash !== "#" + hash && (toExample !== example || toExample))
      location.hash = hash;
    if (toExample !== example) setExample(toExample);
  }
  function catalogue(group: Category, title?: string) {
    go(false, title ?? group);
    choose(group);
    setActiveComponent(title ?? firstInGroup(group));
    requestFocus({
      from: view,
      id: title ? "component-" + title.replaceAll(" ", "-") : "",
    });
  }
  function jump(id: string, viewName?: string) {
    go(true, id);
    setSection(id);
    if (id === "finance") setFinanceSection(financeSections[0].id);
    if (id === equipment.id) journey.open("station-returns");
    if (viewName) setLabView((prev) => ({ name: viewName, token: (prev?.token ?? 0) + 1 }));
    requestFocus({ id: exampleView(id) === "survey" ? id : "", from: view });
  }
  function jumpFinance(id: string) {
    go(true, "finance");
    setSection("finance");
    setFinanceSection(id);
    requestFocus({ id, from: view });
  }
  // Act on each focus request once; a change of view alone does not re-run it.
  const revealRef = useRef((request: { id: string; from: string }) => {
    void request;
  });
  revealRef.current = (request) => {
    const page = pageOf(view);
    const target = request.id ? document.getElementById(request.id) : page;
    if (!target || !page) return;
    const behavior: ScrollBehavior =
      request.from === view &&
      !target.closest('[data-motion="Reduced"]') &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "smooth"
        : "instant";
    lockScrollSpy(page);
    if (!request.id || request.id === "summary") {
      page.scrollTo({ top: 0, behavior });
    } else {
      const pad = parseFloat(getComputedStyle(page).scrollPaddingTop) || 36;
      const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
      const offset = Math.max(pad, margin, 24);
      const top = Math.max(
        0,
        page.scrollTop +
          target.getBoundingClientRect().top -
          page.getBoundingClientRect().top -
          offset,
      );
      page.scrollTo({ top, behavior });
    }
    positions.current.set(view, Math.max(0, page.scrollTop));
    if (request.from) target.focus({ preventScroll: true });
  };
  useLayoutEffect(() => {
    if (focus) revealRef.current(focus);
  }, [focus]);
  const commands = [
    { id: "start", label: "Build an app", aliases: "start setup install guide starter source notebook",
      tag: "Meridian", sub: "Try the application or install the matching release", run: () => setIntro(true) },
    ...componentIndex.map(({ group, label, source, aliases }) => ({
      id: "component-" + label,
      label,
      sub: source,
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
    ...[...survey, equipment].map((item) => ({
      ...item,
      tag: "Example",
      aliases: "Moonlight Pier survey " + ("aliases" in item ? item.aliases : ""),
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
        label: "Observatory",
        current: equipmentOpen ? journey.current : view === "finance" ? "finance" : "survey",
        sections: [
          { items: examplePages },
          { title: "Operations", collapsible: true, items: [{
            ...equipment, children: masked ? [] : Object.entries(stationPages)
              .filter(([id]) => id !== equipment.id).map(([id, label]) => ({ id, label })),
          }] },
        ],
        onNavigate: (id: string) => {
          if (!Object.hasOwn(stationPages, id)) return jump(id === "finance" ? "finance" : "summary");
          if (!equipmentOpen) {
            go(true, equipment.id);
            setSection(equipment.id);
          }
          journey.open(id as StationPage);
        },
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
        scope={equipmentOpen ? view + "/" + journey.current + "/" + month : view}
        privacy={{
          ...privacy.control,
          title: masked ? "Show figures" : "Hide figures",
        }}
        back={equipmentOpen && journey.back ? journey.back : previous && {
          label: previous.example ? (places.find(item => item.id === previous.section)?.label ?? "Moonlight Pier") : previous.active,
          onClick: () => {
            setHistory(items => items.slice(0, -1));
            setPrefs(false);
            setExample(previous.example);
            choose(previous.active);
            setSection(previous.section);
            window.history.replaceState(null, "", !previous.example ? "#catalogue" : "#" + exampleHash(previous.section));
            requestAnimationFrame(() => {
              const page = pageOf(!previous.example ? previous.active : exampleView(previous.section));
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
        indexContent={equipmentOpen ? null :
          <div className="m-nav-index">
            <h3>On this page</h3>
            {!example
              ? componentIndex
                  .filter(({ group }) => group === active)
                  .map(({ group, label }) => (
                    <Button
                      key={label}
                      aria-label={"Go to " + label}
                      aria-current={activeComponent === label ? "location" : undefined}
                      onPointerEnter={(e) => {
                        const el = e.currentTarget;
                        el.title = el.scrollWidth > el.clientWidth ? label : "";
                      }}
                      onClick={() => catalogue(group, label)}
                    >
                      {label}
                    </Button>
                  ))
              : view === "finance"
                ? financeSections.map(({ id, label }) => (
                    <Button
                      key={id}
                      aria-current={financeSection === id ? "location" : undefined}
                      onClick={() => jumpFinance(id)}
                    >
                      {label}
                    </Button>
                  ))
                : survey.map(({ id, label }) => (
                    <Button
                      key={id}
                      aria-current={section === id ? "location" : undefined}
                      onClick={() => jump(id)}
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
          title: equipmentOpen ? "Help · Station returns" : view === "finance" ? "Help · Observatory funding" : example ? "Help · Moonlight Pier" : "Help · " + active,
          whyUse: equipmentOpen ? "Review overdue equipment checks. Inspect Brook, read the field note and use Back to restore the filtered register." : view === "finance"
            ? "Trace how Moonlight Pier Coastal Trust funds fieldwork, holds reserves and models its twenty-year stewardship outlook. Every figure reconciles across all six ECharts views."
            : example
            ? "Explore the fictional Moonlight Pier Coastal Observatory annual review. Move across sampling, analysis, laboratory review, station coverage, fieldwork and observatory funding."
            : guidance[active],
          understanding: {
            heading: equipmentOpen ? "Following a return" : view === "finance" ? "Reading the stewardship charts" : example ? "Reading the observatory review" : "Finding a component",
            body: equipmentOpen ? [
              "Select Review overdue to narrow the register. Choose a station to see its status, lead and reporting deadline. On smaller screens, details open in the list.",
              "View station opens the handover form. Saved notes appear in the field note for this station and period during this session. Reloading clears them.",
              "Open the field note and find Logger faults. Follow the linked record and use Back to return to the same paragraph.",
            ] : view === "finance"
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
                  "Open Defaults and usage under a question to compare the default with a recommended composition. Copy TSX gives you a complete example for a matching starter.",
                  "Search by component, task or engine. Try “table”, “station returns”, “graph” or “Build an app”.",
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
          onStart={() => setIntro(true)}
          hidden={example}
          onActiveComponent={(label) => {
            if (spyActive()) setActiveComponent(label);
          }}
          onJumpCatalogue={(title) => catalogue("Charts", title)}
          onJumpSurvey={jump}
        />
        {visited.includes("survey") && (
          <Activity mode={view === "survey" ? "visible" : "hidden"}>
            <Example
              masked={masked}
              onSection={(next) => {
                if (spyActive()) setSection(next);
              }}
              onJump={jump}
              requestedLabView={labView}
            />
          </Activity>
        )}
        {visited.includes(equipment.id) && (
          <Activity mode={equipmentOpen ? "visible" : "hidden"}>
            <StationReturns route={journey} masked={masked} period={month}
              setPeriod={setMonth} goToSurvey={() => jump("summary")} />
          </Activity>
        )}
        {visited.includes("finance") && (
          <Activity mode={view === "finance" ? "visible" : "hidden"}>
            <Finance
              masked={masked}
              onReturnSurvey={() => jump("summary")}
              onSection={(next) => {
                if (spyActive()) setFinanceSection(next);
              }}
            />
          </Activity>
        )}
        {intro && <GettingStarted close={closeIntro}
          example={() => { closeIntro(); jump(equipment.id); }}
          foundations={() => { closeIntro(); catalogue("Foundations"); }} />}
        {prefs && (
          <WorkspaceSettings
            settings={settings}
            preview={<KeyValueList rows={[["Example return", <Status tone="ok">Received</Status>], ["Review", <Status tone="review">Pending</Status>]]} />}
            idle={idle}
            onIdleChange={setIdle}
            close={() => setPrefs(false)}
          />
        )}
      </RecordWorkspace>
    </ApplicationFrame>
  );
}
createRoot(document.getElementById("root")!).render(<Studio />);
