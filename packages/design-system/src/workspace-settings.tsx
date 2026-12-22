import { useContext, useId, useRef, useState, type ReactNode } from "react";
import { Keyboard, Layers, Monitor, Settings, Shield } from "lucide-react";
import { choices, type useAppearance } from "./appearance";
import { Modal } from "./components";
import { Button } from "./controls";
import { SelectMenu, ToggleChoice } from "./surfaces";
import { WorkspaceHelp } from "./workspace-navigation";

const appearanceRows = [
  ["theme", "Theme", "Follow your device or choose a light or dark theme."],
  ["density", "Density", "Adjust spacing on pages, in tables and in forms."],
  ["palette", "Accent colour", "Changes actions and focus. Chart and status colours stay the same."],
  ["motion", "Motion", "Follow your device or reduce transitions."],
] as const;
const personal = [...appearanceRows.map(([key]) => key), "sidebar"] as const;

type IdleControl =
  | { idle: string; onIdleChange: (value: string) => void; defaultIdle?: string }
  | { idle?: never; onIdleChange?: never; defaultIdle?: never };

/**
 * Mount while Settings is open. Supply both idle props to offer session-only
 * re-masking through the consumer's usePrivacy hook. Personal defaults affect
 * only the five displayed fields. Idle and consumer settings are separate.
 * Use a small, disclosure-approved sample for the optional live preview.
 */
export function WorkspaceSettings({
  settings,
  idle,
  defaultIdle = "Off",
  onIdleChange,
  close,
  children,
  preview,
}: {
  settings: ReturnType<typeof useAppearance>;
  close: () => void;
  children?: ReactNode;
  preview?: ReactNode;
} & IdleControl) {
  const workspace = useContext(WorkspaceHelp);
  const scope = useId();
  const contents = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState("appearance");
  const mac = typeof navigator !== "undefined" && /Mac|iPad|iPhone/.test(navigator.platform);
  const modifier = mac ? "⌘" : "Ctrl+";
  const groups = [
    { id: "appearance", label: "Appearance", icon: <Monitor /> },
    { id: "navigation", label: "Navigation", icon: <Layers /> },
    ...(onIdleChange ? [{ id: "privacy", label: "Privacy", icon: <Shield /> }] : []),
    ...(workspace ? [{ id: "keys", label: "Keyboard shortcuts", icon: <Keyboard /> }] : []),
    ...(children ? [{ id: "workspace", label: "Workspace", icon: <Settings /> }] : []),
  ];
  function jump(id: string) {
    const body = contents.current;
    const heading = document.getElementById(scope + id);
    if (!body || !heading) return;
    body.scrollTop += heading.getBoundingClientRect().top - body.getBoundingClientRect().top - 12;
    heading.focus({ preventScroll: true });
    setActive(id);
  }
  return (
    <Modal title="Settings" wide allowBackground close={close}>
      <div className="m-preferences">
        <nav aria-label="Settings sections">
          {groups.map(({ id, label, icon }) => (
            <Button key={id} aria-current={active === id ? "location" : undefined}
              onClick={() => jump(id)}>
              {icon}{label}
            </Button>
          ))}
        </nav>
        <div className="m-settings-body" ref={contents} onScroll={event => {
          const body = event.currentTarget;
          const top = body.getBoundingClientRect().top;
          const heads = Array.from(body.querySelectorAll("section > h2[id]"));
          // A short final group may share the viewport with the preceding one.
          const visible = heads.filter(h => h.getBoundingClientRect().top <= top + 20);
          const focused = heads.find(h => h === document.activeElement);
          const target = focused && focused.getBoundingClientRect().top >= top ? focused : visible.at(-1);
          if (target) setActive(target.id.slice(scope.length));
        }}>
          <section>
            <h2 id={scope + "appearance"} tabIndex={-1}>Appearance</h2>
            <p role="status">{settings.persistent
              ? "Changes apply immediately in this browser for this environment."
              : "Storage is unavailable. Changes apply for this visit only."}</p>
            {appearanceRows.map(([key, title, summary]) => (
              <div className="m-preference-row" key={key}>
                <div>
                  <h3>{title}</h3>
                  <p>{summary}</p>
                </div>
                {key === "palette" || key === "density" ? (
                  <SelectMenu
                    className="m-accent-choice"
                    label={title}
                    options={choices[key]}
                    value={settings.values[key]}
                    onValueChange={v => settings.change(key, v)}
                  />
                ) : (
                  <ToggleChoice
                    label={title}
                    options={choices[key]}
                    value={settings.values[key]}
                    onChange={v => settings.change(key, v)}
                  />
                )}
              </div>
            ))}
            {preview && (
              <div className="m-settings-preview">
                <h3>Preview</h3>
                {preview}
              </div>
            )}
          </section>
          <section>
            <h2 id={scope + "navigation"} tabIndex={-1}>Navigation</h2>
            <div className="m-preference-row">
              <div>
                <h3>Sidebar</h3>
                <p>Choose labels or an icon rail. Smaller windows adapt automatically.</p>
              </div>
              <ToggleChoice
                label="Navigation"
                options={choices.sidebar}
                value={settings.values.sidebar}
                onChange={v => settings.change("sidebar", v)}
              />
            </div>
          </section>
          {onIdleChange && (
            <section>
              <h2 id={scope + "privacy"} tabIndex={-1}>Privacy for this visit</h2>
              <div className="m-preference-row">
                <div>
                  <h3>Hide figures when idle</h3>
                  <p>Hide figures again after a period without pointer, keyboard or touch activity.</p>
                </div>
                <ToggleChoice
                  label="Hide figures when idle"
                  options={["Off", "5 minutes", "15 minutes"]}
                  value={idle}
                  onChange={onIdleChange}
                />
              </div>
              <Button emphasis="text" disabled={idle === defaultIdle} onClick={() => onIdleChange(defaultIdle)}>
                Reset idle time
              </Button>
            </section>
          )}
          {workspace && (
            <section>
              <h2 id={scope + "keys"} tabIndex={-1}>Keyboard shortcuts</h2>
              <dl>
                <div><dt>Search</dt><dd><kbd>{modifier}K</kbd></dd></div>
                <div><dt>Toggle navigation</dt><dd><kbd>{modifier}{"\\"}</kbd></dd></div>
                {workspace.canMask && <div><dt>Hide or show details</dt><dd><kbd>Shift+M</kbd></dd></div>}
                <div><dt>Help</dt><dd><kbd>?</kbd></dd></div>
                <div><dt>Dismiss the current layer</dt><dd><kbd>Esc</kbd></dd></div>
              </dl>
            </section>
          )}
          {children && (
            <section>
              <h2 id={scope + "workspace"} tabIndex={-1}>Workspace preferences</h2>
              {children}
            </section>
          )}
        </div>
        <div className="m-settings-done">
          <Button
            emphasis="secondary"
            aria-describedby={scope + "reset"}
            disabled={personal.every(key => settings.values[key] === settings.defaults[key])}
            onClick={() => settings.resetFields(personal)}
          >
            Restore defaults
          </Button>
          <p id={scope + "reset"}>Resets theme, density, accent colour, motion and navigation only.</p>
          <Button emphasis="primary" onClick={close}>Done</Button>
        </div>
      </div>
    </Modal>
  );
}
