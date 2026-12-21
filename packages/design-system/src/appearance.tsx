import {
  Compass,
  SlidersHorizontal,
  Info,
  Moon,
  Sun,
} from "lucide-react";
import { FoundationInventory } from "./foundation";
import { Action } from "./primitives";
import { PrivacyToggle, type PrivacyToggleProps } from "./workspace-shell";
import {
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Choice } from "./components";
import { MaskedContext, PortalContainerContext } from "./portal";

import { Toaster } from "./ui/toast";
import { TooltipProvider } from "./ui/tooltip";

const palettes = {
  Indigo: ["#3654b5", "#91aaff"],
  Teal: ["#0f6b70", "#65c9c5"],
  Blue: ["#2459ca", "#91bcff"],
  Violet: ["#7651b5", "#cdabff"],
  Navy: ["#28466f", "#a8c6ed"],
  Forest: ["#27624e", "#8ddab0"],
};
const legacyPalettes: Record<string, string[]> = {
  Cartographic: ["Indigo", "Teal"],
  Contemporary: ["Blue", "Violet"],
  Understated: ["Navy", "Forest"],
};
export function accent(palette: string, alternative: boolean, dark: boolean) {
  const name = legacyPalettes[palette]?.[Number(alternative)] ?? palette;
  return palettes[name as keyof typeof palettes][Number(dark)];
}
const choices = {
  theme: ["System", "Light", "Dark"],
  base: ["Slate", "Neutral", "Zinc", "Gray"],
  palette: Object.keys(palettes),
  font: ["System", "Humanist", "Serif"],
  radius: ["Style default", "Square", "Small", "Medium", "Large"],
  density: ["Balanced", "Compact", "Comfortable"],
  width: ["Adaptive", "Focused", "Standard", "Full width"],
  sidebar: ["Expanded", "Collapsed"],
  inspector: ["Adaptive", "340", "410", "480", "540", "600"],
  motion: ["System", "Reduced"],
};
const labels = {
  theme: "Appearance",
  base: "Base colour",
  palette: "Accent colour",
  font: "Typeface",
  radius: "Corners",
  density: "Density",
  width: "Content width",
  sidebar: "Sidebar",
  inspector: "Inspector width (px)",
  motion: "Motion",
};
type Key = keyof typeof choices;
export type Preferences = Record<Key, string>;
const defaults = Object.fromEntries(
  Object.entries(choices).map(([k, list]) => [k, list[0]]),
) as Preferences;
function appDefaults(alternative: boolean) {
  return { ...defaults, palette: alternative ? "Teal" : "Indigo" };
}
function restore(key: string, alternative: boolean, legacy?: string) {
  const values = appDefaults(alternative);
  try {
    const stored = JSON.parse(localStorage.getItem(key) || "null");
    if (!stored && legacy) {
      const old = localStorage.getItem(legacy);
      if (old === "dark" || old === "light")
        values.theme = old === "dark" ? "Dark" : "Light";
    }
    if (
      typeof stored?.palette === "string" &&
      Object.hasOwn(legacyPalettes, stored.palette)
    )
      stored.palette = legacyPalettes[stored.palette][Number(alternative)];
    for (const k of Object.keys(choices) as Key[])
      if (choices[k].includes(stored?.[k])) values[k] = stored[k];
  } catch {
    /* Storage may be disabled. */
  }
  return values;
}
export function useAppearance(
  key: string,
  alternative = false,
  legacy?: string,
) {
  const [values, set] = useState(() => restore(key, alternative, legacy));
  const [system, follow] = useState(
    () => matchMedia("(prefers-color-scheme: dark)").matches,
  );
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const update = () => follow(media.matches);
    media.addEventListener("change", update);
    update();
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(values));
    } catch {
      /* session only */
    }
  }, [key, values]);
  const dark = values.theme === "Dark" || (values.theme === "System" && system);
  function change(k: Key, v: string) {
    if (choices[k].includes(v)) set((old) => ({ ...old, [k]: v }));
  }
  return {
    values,
    change,
    isDefault: Object.entries(appDefaults(alternative)).every(([key, value]) => values[key as Key] === value),
    reset: () => set(appDefaults(alternative)),
    dark,
    toggle: () => change("theme", dark ? "Light" : "Dark"),
    frame: {
      "data-dark": dark,
      "data-base": values.base,
      "data-palette": values.palette,
      "data-radius": values.radius,
      "data-font": values.font,
      "data-width": values.width,
      "data-motion": values.motion,
      style: {
        "--accent": accent(values.palette, alternative, dark),
      } as CSSProperties,
    },
    inspector: Number(values.inspector) || undefined,
  };
}
const preferenceKeys: Key[] = ["theme", "density", "sidebar", "motion"];
export function AppearanceFields({
  values,
  change,
}: {
  values: Pick<Preferences, "theme" | "palette" | "density"> &
    Partial<Preferences>;
  change: (k: Key, v: string) => void;
}) {
  const keys = preferenceKeys.filter((k) => values[k] !== undefined);
  const renderField = (k: Key) => (
    <div key={k} data-field={k}>
      <span>{labels[k]}</span>
      <Choice
        label={labels[k]}
        value={values[k]!}
        options={choices[k]}
        change={(v) => change(k, v)}
      />
    </div>
  );
  return <>{keys.map(renderField)}</>;
}
export function AppearanceSettings({
  settings,
  done,
  preview,
  children,
}: {
  settings: ReturnType<typeof useAppearance>;
  done: () => void;
  preview?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="m-settings">
      <p>Changes apply immediately in this browser.</p>
      {preview}
      <h3>Appearance and layout</h3>
      <p>
        Density adjusts spacing. Restore defaults also resets previously saved
        styling.
      </p>
      <AppearanceFields values={settings.values} change={settings.change} />
      <footer>
        <Action type="button" emphasis="text" onClick={settings.reset}>
          Restore defaults
        </Action>
        <Action type="button" emphasis="primary" onClick={done}>
          Done
        </Action>
      </footer>
      {children}
    </div>
  );
}

type Settings = ReturnType<typeof useAppearance>;

export function PrivacyScope({
  masked,
  children,
}: {
  masked: boolean;
  children: ReactNode;
}) {
  const outer = useContext(MaskedContext);
  return (
    <MaskedContext.Provider value={outer || masked}>
      {children}
    </MaskedContext.Provider>
  );
}

const activity = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"];
/**
 * Masked state for a workspace. `control` is the `privacy` prop of
 * RecordWorkspace. Sensitive data starts masked on every load unless
 * `startMasked` is false. With `idleMinutes`, figures are masked again after
 * that long without pointer, key, wheel or touch activity. Time in a hidden
 * tab counts as idle. The state is never stored.
 */
export function usePrivacy({
  startMasked = true,
  idleMinutes,
}: { startMasked?: boolean; idleMinutes?: number } = {}) {
  const [masked, setMasked] = useState(startMasked);
  useEffect(() => {
    if (masked || !idleMinutes || !(idleMinutes > 0)) return;
    const limit = idleMinutes * 60_000;
    let last = Date.now();
    let timer: number | undefined;
    const check = () => {
      window.clearTimeout(timer);
      const remaining = last + limit - Date.now();
      if (remaining <= 0) setMasked(true);
      else timer = window.setTimeout(check, remaining);
    };
    const active = () => {
      last = Date.now();
    };
    // Timers are throttled in background tabs, so check again on return.
    const visible = () => {
      if (document.visibilityState === "visible") check();
    };
    for (const type of activity)
      window.addEventListener(type, active, { capture: true, passive: true });
    document.addEventListener("visibilitychange", visible);
    check();
    return () => {
      window.clearTimeout(timer);
      for (const type of activity)
        window.removeEventListener(type, active, { capture: true });
      document.removeEventListener("visibilitychange", visible);
    };
  }, [masked, idleMinutes]);
  const mask = () => setMasked(true);
  const reveal = () => setMasked(false);
  return {
    masked,
    mask,
    reveal,
    control: { masked, onClick: () => setMasked((value) => !value) },
  };
}

const layouts = {
  workspace: "m-workspace m-compact",
  portfolio: "m-compact",
  studio: "",
};

export function ApplicationFrame({
  settings,
  children,
  variant,
  layout = variant === "studio" ? "studio" : "workspace",
  width,
}: {
  settings: Settings;
  children: ReactNode;
  /** @deprecated Use the default Workspace frame or specify layout directly. */
  variant?: string;
  layout?: keyof typeof layouts;
  width?: number;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  // The notification region mounts with the frame, before the ref is attached,
  // so it waits for the element instead of falling back to the document body.
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  return (
    <div
      ref={(element) => {
        frameRef.current = element;
        setFrame(element);
      }}
      {...settings.frame}
      className={["frame", layouts[layout], settings.values.density].join(" ")}
      style={{ ...settings.frame.style, width: width || "100%" }}
    >
      <PortalContainerContext.Provider value={frameRef}>
        <TooltipProvider delay={300}>
          <Toaster container={frame}>{children}</Toaster>
        </TooltipProvider>
      </PortalContainerContext.Provider>
    </div>
  );
}
export function TitleActions({
  name,
  settings,
  configure,
  about,
  privacy,
}: {
  name: string;
  privacy?: PrivacyToggleProps;
  settings: Settings;
  configure: () => void;
  about: () => void;
}) {
  return (
    <div className="m-title-actions">
      {privacy && <PrivacyToggle {...privacy} />}
      <Action
        aria-label={settings.dark ? "Light mode" : "Dark mode"}
        title="Toggle light/dark"
        onClick={settings.toggle}
      >
        {settings.dark ? <Sun /> : <Moon />}
      </Action>
      <Action
        className="m-settings-trigger"
        aria-label="Settings"
        title="Settings"
        onClick={configure}
      >
        <SlidersHorizontal />
        <span>Settings</span>
      </Action>
      <Action
        aria-label={"About " + name}
        title={"About " + name}
        onClick={about}
      >
        <Info />
        <span>About</span>
      </Action>
    </div>
  );
}
export function ApplicationBar({
  showIdentity = true,
  description,
  icon,
  ...actions
}: Parameters<typeof TitleActions>[0] & {
  showIdentity?: boolean;
  description?: string;
  icon?: ReactNode;
}) {
  return (
    <div
      className="m-titlebar"
      role="region"
      aria-label={actions.name + " controls"}
    >
      {showIdentity && (
        <>
          {icon === undefined ? <Compass /> : icon}
          <strong>{actions.name}</strong>
          {description && <small>{description}</small>}
        </>
      )}
      <TitleActions {...actions} />
    </div>
  );
}

export function Conformance({
  baseline,
  inventory = true,
}: {
  inventory?: boolean;
  baseline: Record<string, Record<string, number>>;
}) {
  const entries = Object.entries(baseline)
    .map(
      ([file, items]) =>
        [
          file,
          Object.fromEntries(
            Object.entries(items).filter(
              ([key]) => !key.startsWith("className "),
            ),
          ),
        ] as const,
    )
    .filter(([, items]) => Object.keys(items).length > 0);
  const count = (category: string) =>
    entries.reduce(
      (sum, [, items]) =>
        sum +
        Object.entries(items).reduce(
          (n, [id, value]) => n + (id.startsWith(category + " ") ? value : 0),
          0,
        ),
      0,
    );
  return (
    <details className="m-conformance">
      <summary>Interface conformance</summary>
      {inventory && <FoundationInventory />}
      <p>
        Build checks restrict native controls, drawings and local styling.{" "}
        {entries.length
          ? "Existing exceptions are listed below."
          : "No exceptions recorded for these checks."}
      </p>
      <ul>
        <li>
          {Object.values(baseline).reduce(
            (n, items) =>
              n +
              Object.entries(items).reduce(
                (a, [k, b]) => a + (k.startsWith("className ") ? b : 0),
                0,
              ),
            0,
          )}{" "}
          pinned class bindings
        </li>
        <li>{count("drawing")} local drawings</li>
        <li>{count("stylesheet")} local stylesheets</li>
        <li>{count("style")} inline style sites</li>
        <li>{count("interaction")} native event bindings</li>
      </ul>
      <details>
        <summary>Files with exceptions ({entries.length})</summary>
        <ul>
          {entries.map(([file, items]) => (
            <li key={file}>
              {file} ·{" "}
              {[
                ...new Set(Object.keys(items).map((key) => key.split(" ")[0])),
              ].join(", ")}
            </li>
          ))}
        </ul>
      </details>
    </details>
  );
}

type SampleOption = string | { value: string; label: string };
export function DemoControls({
  scenario,
  options,
  hint,
  change,
  property,
  properties,
}: {
  scenario: string;
  options: SampleOption[];
  hint?: string;
  change: (scenario: string, property?: string) => void;
  property?: string;
  properties?: SampleOption[];
}) {
  return (
    <div className="m-demo-controls" role="region" aria-label="Demo controls">
      <small>Scenario</small>
      <Choice
        id="scenario"
        label="Scenario"
        options={options}
        value={scenario}
        change={(value) => change(value)}
      />
      {property && properties && (
        <Choice
          id="property"
          label="Property"
          options={properties}
          value={property}
          change={(v) => change(scenario, v)}
        />
      )}
      {hint && <span>{hint}</span>}
    </div>
  );
}
