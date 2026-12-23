import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { ChartLine, Files, Gauge, Inbox } from "lucide-react";
import "@meridian/design-system/meridian.css";
import {
  About, ApplicationFrame, BrandMark, Button, KeyValueList, Notice, Status, RecordWorkspace, WorkspacePage,
  WorkspaceSettings, useAppearance, usePageHistory, usePrivacy,
} from "@meridian/design-system";
import { pages, Pages, type Destination } from "./page";
import { periods } from "./data";

const name = "Notebook";
const key = "notebook";
const idleDefault = "5 minutes";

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
  const route = usePageHistory(pages, "returns");
  // Remasking removes Pages and its data. Keep the public period and navigation
  // but never revive a filtered result, revealed row or document from history.
  const wasMasked = useRef(privacy.masked);
  useLayoutEffect(() => {
    if (privacy.masked && !wasMasked.current)
      route.reset(route.current === "site" || route.current === "note" ? "returns" : route.current);
    wasMasked.current = privacy.masked;
  }, [privacy.masked, route]);
  const sidebar = {
    label: name,
    current: route.current,
    sections: [
      { items: [{ id: "overview", label: pages.overview, icon: <Gauge /> }] },
      { title: "Operations", collapsible: true, items: [
        { id: "returns", label: pages.returns, icon: <Inbox />,
          children: route.current === "site" ? [{ id: "site", label: pages.site }] : [] },
      ] },
      { title: "Analysis", items: [{ id: "analysis", label: pages.analysis, icon: <ChartLine /> }] },
      { title: "Library", items: [{ id: "note", label: pages.note, icon: <Files /> }] },
    ],
    onNavigate: (id: string) => route.open(id as Destination),
  };
  return (
    <RecordWorkspace
      name={name} mark={<BrandMark />} scope={period + "/" + route.current}
      preferenceKey={key + ".sidebar"} sidebar={sidebar} back={route.back}
      privacy={{ ...privacy.control, title: privacy.masked ? "Show figures" : "Hide figures" }}
      dark={appearance.dark} toggleTheme={appearance.toggle} toggleSettings={settings}
      contents={privacy.masked ? [] : "auto"}
      help={section => ({
        title: "Help · " + (section || pages[route.current]),
        whyUse: privacy.masked ? "Show figures to inspect the fictional sites." :
          section === "Reporting chain" ? "Follow the selected site upstream to its lead and downstream to its region." :
          section === "Handover" ? "Save a session note. Hiding figures or changing period clears the draft." :
          route.current === "analysis" ? "Compare reported and expected counts. Missing months are excluded." :
          "Find overdue returns, open a site and follow its evidence. Back restores the register.",
      })}
      about={<About version="1.0" environment="Local">Notebook uses fictional records.</About>}
    >
      {privacy.masked ? (
        <WorkspacePage title={pages[route.current]}>
          <Notice role="note" title="Figures are hidden"
            action={<Button emphasis="primary" onClick={privacy.control.onClick}>{route.current === "returns" ? "View returns" : "Show this page"}</Button>}>
            Reveal the fictional returns to search sites and inspect records.
          </Notice>
        </WorkspacePage>
      ) : (
        <Pages key={period} route={route} period={period}
          changePeriod={next => { setPeriod(next); route.reset(); }} />
      )}
      {children}
    </RecordWorkspace>
  );
}

createRoot(document.getElementById("app")!).render(<App />);
