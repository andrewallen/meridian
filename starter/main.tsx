import { useState } from "react";
import { createRoot } from "react-dom/client";
import { House } from "lucide-react";
import "@meridian/design-system/meridian.css";
import {
  About, ApplicationFrame, BrandMark, RecordWorkspace, WorkspaceSettings,
  useAppearance, usePrivacy,
} from "@meridian/design-system";
import { Page, title } from "./page";

const name = "Notebook";
const key = "notebook";
const idleDefault = "5 minutes";

function App() {
  const appearance = useAppearance(key);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [idle, setIdle] = useState(idleDefault);
  const privacy = usePrivacy({ idleMinutes: idle === "Off" ? undefined : parseInt(idle, 10) });
  const home = { id: "home", label: title, icon: <House /> };
  function goHome() {
    const page = document.getElementById(home.id);
    page?.scrollTo(0, 0);
    page?.focus({ preventScroll: true });
  }

  return (
    <ApplicationFrame settings={appearance}>
      <RecordWorkspace
        name={name} mark={<BrandMark />} scope={home.id}
        preferenceKey={key + ".sidebar"} destinations={null}
        sidebar={{ label: name, current: home.id, sections: [{ items: [home] }], onNavigate: goHome }}
        commands={[{ id: home.id, label: title, tag: name, run: goHome }]}
        privacy={{ ...privacy.control, title: privacy.masked ? "Show figures" : "Hide figures" }}
        dark={appearance.dark} toggleTheme={appearance.toggle}
        toggleSettings={() => setSettingsOpen(true)}
        help={{ title: "Help · " + title, whyUse: "Review the current position and open a record for evidence." }}
        about={<About version="Preview" meridian="__MERIDIAN_VERSION__" environment="Local">{name}</About>}
      >
        <Page masked={privacy.masked} />
        {settingsOpen && <WorkspaceSettings settings={appearance} close={() => setSettingsOpen(false)}
          idle={idle} defaultIdle={idleDefault} onIdleChange={setIdle} />}
      </RecordWorkspace>
    </ApplicationFrame>
  );
}

createRoot(document.getElementById("app")!).render(<App />);
