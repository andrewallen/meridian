import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { ChartLine, Files, Gauge, Inbox } from "lucide-react";
import "@meridian/design-system/meridian.css";
import {
  About, ApplicationFrame, BrandMark, Button, KeyValueList, Notice, Status, RecordWorkspace, WorkspacePage,
  WorkspaceSettings, notify, useAppearance, usePageHistory, usePrivacy,
} from "@meridian/design-system";
import { pages, Pages } from "./page";
import { periods, regions, returnsFor } from "./data";

const name = "Notebook";
const key = "notebook";
const idleDefault = "5 minutes";
const savedArea = "West";
const publicPages = ["overview", "returns", "analysis", "note"];
// Only these fixed fictional aliases are approved for local storage. Never store
// the selected record, query, labels, draft or last visit.
const defaults = ["overview", "saved", "sample"];
const pinKey = key + ".pins";

function readPins(): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(pinKey) ?? "null");
    if (Array.isArray(saved)) return [...new Set(saved.filter(id =>
      publicPages.includes(id) || defaults.includes(id)))];
  } catch { /* Storage may be unavailable or malformed. */ }
  return defaults;
}

function App() {
  const appearance = useAppearance(key);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [idle, setIdle] = useState(idleDefault);
  const privacy = usePrivacy({ idleMinutes: idle === "Off" ? undefined : parseInt(idle, 10) });

  return (
    <ApplicationFrame settings={appearance}>
      <Notebook privacy={privacy} appearance={appearance}
        settings={() => setSettingsOpen(true)}>
        {settingsOpen && <WorkspaceSettings settings={appearance} close={() => setSettingsOpen(false)}
        preview={<KeyValueList rows={[["Example return", <Status tone="ok">Received</Status>], ["Review", <Status tone="review">Pending</Status>]]} />}
        idle={idle} defaultIdle={idleDefault} onIdleChange={setIdle} />}
      </Notebook>
    </ApplicationFrame>
  );
}

function Notebook({ privacy, appearance, settings, children }: {
  children: ReactNode;
  privacy: ReturnType<typeof usePrivacy>;
  appearance: ReturnType<typeof useAppearance>;
  settings: () => void;
}) {
  const [period, setPeriod] = useState(periods[0]);
  const [area, selectArea] = useState(regions[0]);
  const [selected, select] = useState<string>();
  const [pins, setPins] = useState(readPins);
  const rows = useMemo(() => privacy.masked ? [] : returnsFor(period), [period, privacy.masked]);
  const names: Record<string, string> = { ...pages };
  for (const row of rows) {
    names[row.sitePath] = pages.site;
    names[row.notePath] = pages.note;
  }
  const route = usePageHistory<string>(names, "returns");
  const site = rows.find(row => row.sitePath === route.current || row.notePath === route.current);
  const sample = rows.find(row => row.id === "2026-03-0");
  const current = route.current.startsWith("site/") ? "returns" :
    route.current.startsWith("note/") ? "note" : route.current;
  const shortcuts = privacy.masked ? [] : [
    { id: "saved", kind: "view" as const, label: savedArea + " coverage", parentId: "analysis", context: pages.analysis },
    ...(sample ? [{ id: "sample", kind: "record" as const, label: sample.name + " site", parentId: "returns", context: pages.returns }] : []),
  ];
  const permitted = (id: string) => publicPages.includes(id) || shortcuts.some(item => item.id === id);
  const pinned = pins.filter(permitted);
  function savePins(next: string[]) {
    setPins(next);
    try {
      localStorage.setItem(pinKey, JSON.stringify(next));
    } catch {
      notify("Pin changes will last for this session only.");
    }
  }
  function clearSelection() {
    select(undefined);
    selectArea(regions[0]);
  }
  // Remasking removes Pages and its data. Keep the public period and navigation
  // but never revive a filtered result, revealed row or document from history.
  const wasMasked = useRef(privacy.masked);
  useLayoutEffect(() => {
    if (privacy.masked && !wasMasked.current) {
      clearSelection();
      route.reset(current === "note" ? "returns" : current);
    }
    wasMasked.current = privacy.masked;
  }, [privacy.masked, route, current]);
  const sidebar = {
    label: name,
    current, pinned, shortcuts,
    currentShortcut: route.current === sample?.sitePath ? "sample" :
      !privacy.masked && current === "analysis" && area === savedArea ? "saved" : undefined,
    sections: [
      { items: [{ id: "overview", label: pages.overview, icon: <Gauge /> }] },
      { title: "Operations", collapsible: true, items: [
        { id: "returns", label: pages.returns, icon: <Inbox /> },
      ] },
      { title: "Analysis", items: [{ id: "analysis", label: pages.analysis, icon: <ChartLine /> }] },
      { title: "Library", items: [{ id: "note", label: pages.note, icon: <Files /> }] },
    ],
    onNavigate(id: string) {
      if (!permitted(id)) return;
      if (id === "saved") {
        selectArea(savedArea);
        route.open("analysis");
      } else if (id === "sample" && sample) route.open(sample.sitePath);
      else if (id === "note") route.open((site ?? rows.find(row => row.id === selected))?.notePath ?? "note");
      else route.open(id);
    },
    onPin(id: string, active: boolean) {
      if (permitted(id) && pins.includes(id) !== active)
        savePins(active ? [...pins, id] : pins.filter(pin => pin !== id));
    },
    onReorderPins(ids: readonly string[]) {
      if (ids.length !== pinned.length || new Set(ids).size !== pinned.length ||
        ids.some(id => !pinned.includes(id))) return false;
      // Preserve the slots of entries hidden by the period or disclosure.
      let index = 0;
      savePins(pins.map(id => permitted(id) ? ids[index++] : id));
    },
  };
  return (
    <RecordWorkspace
      name={name} mark={<BrandMark />} scope={period + "/" + route.current}
      preferenceKey={key + ".sidebar"} sidebar={sidebar} back={route.back}
      path={site ? [
        { label: "Operations" }, { label: pages.returns, onSelect: () => route.open("returns") },
        { label: site.name, onSelect: current === "note" ? () => route.open(site.sitePath) : undefined },
        ...(current === "note" ? [{ label: pages.note }] : []),
      ] : undefined}
      privacy={{ ...privacy.control, title: privacy.masked ? "Show figures" : "Hide figures" }}
      dark={appearance.dark} toggleTheme={appearance.toggle} toggleSettings={settings}
      contents={privacy.masked ? [] : "auto"}
      help={section => ({
        title: "Help · " + (section || names[route.current] || pages.returns),
        whyUse: privacy.masked ? "Show figures to inspect the fictional sites." :
          section === "Reporting chain" ? "Follow the selected site upstream to its lead and downstream to its region." :
          section === "Handover" ? "Save a session note. Hiding figures or changing period clears the draft." :
          route.current === "analysis" ? "Compare reported and expected counts. Missing months are excluded." :
          "Find overdue returns, open a site and follow its evidence. Back restores the register.",
      })}
      about={close => <>
        <About version="1.0" environment="Local">Notebook uses fictional records. Pins are saved on this device when storage is available.</About>
        <Button onClick={() => { close(); savePins(defaults); }}>Reset example pins</Button>
      </>}
    >
      {privacy.masked ? (
        <WorkspacePage title={names[current]}>
          <Notice role="note" title="Figures are hidden"
            action={<Button emphasis="primary" onClick={privacy.control.onClick}>{route.current === "returns" ? "View returns" : "Show this page"}</Button>}>
            Reveal the fictional returns to search sites and inspect records.
          </Notice>
        </WorkspacePage>
      ) : (
        <Pages key={period} route={route} period={period} rows={rows}
          area={area} selectArea={selectArea} selected={selected} select={select}
          changePeriod={next => { clearSelection(); setPeriod(next); route.reset(); }} />
      )}
      {children}
    </RecordWorkspace>
  );
}

createRoot(document.getElementById("app")!).render(<App />);
