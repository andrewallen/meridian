import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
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

function accent(palette: string, dark: boolean) {
  return (palettes[palette as keyof typeof palettes] ?? palettes.Indigo)[Number(dark)];
}

export const choices = {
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
type Key = keyof typeof choices;
export type Preferences = Record<Key, string>;
const defaults = Object.fromEntries(
  Object.entries(choices).map(([k, list]) => [k, list[0]]),
) as Preferences;
function appDefaults(alternative: boolean) {
  return { ...defaults, palette: alternative ? "Teal" : "Indigo" };
}
type StorageOptions = {
  /** Stable deployment name. Use a unique application key for each legacy environment. */
  environment?: string;
  /** Previous explicit sidebar preference. The conventional suffixes are recognised automatically. */
  legacySidebarKey?: string;
};

export function preferenceNamespace(key: string, environment = "local") {
  return `meridian:v4:${encodeURIComponent(environment)}:${encodeURIComponent(key)}`;
}

function restore(namespace: string, key: string, alternative: boolean, sidebarKey?: string) {
  const values = appDefaults(alternative);
  try {
    const saved = localStorage.getItem(namespace);
    const raw = saved ?? localStorage.getItem(key);
    try {
      const stored = JSON.parse(raw ?? "null");
      for (const k of Object.keys(choices) as Key[])
        if (choices[k].includes(stored?.[k])) values[k] = stored[k];
    } catch {
      // A malformed appearance record shouldn't discard a valid sidebar choice.
    }
    if (saved === null) {
      const legacy = sidebarKey
        ? localStorage.getItem(sidebarKey)
        : localStorage.getItem(key + "-sidebar") ?? localStorage.getItem(key + ".sidebar");
      if (legacy === "compact") values.sidebar = "Collapsed";
      if (legacy === "expanded") values.sidebar = "Expanded";
    }
  } catch {
    /* Storage may be disabled. */
  }
  return { namespace, values };
}

export function useAppearance(key: string, alternative = false, options: StorageOptions = {}) {
  const namespace = preferenceNamespace(key, options.environment);
  const read = () => restore(namespace, key, alternative, options.legacySidebarKey);
  const [state, set] = useState(read);
  // A live environment change must never write the previous environment's state.
  if (state.namespace !== namespace) set(read());
  const { values } = state;
  const [persistent, remember] = useState(true);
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
      localStorage.setItem(state.namespace, JSON.stringify(values));
      remember(true);
    } catch {
      remember(false);
    }
  }, [state.namespace, values]);
  const dark = values.theme === "Dark" || (values.theme === "System" && system);
  function change(k: Key, v: string) {
    if (choices[k].includes(v)) set((old) => ({ ...old, values: { ...old.values, [k]: v } }));
  }
  return {
    values,
    change,
    persistent,
    namespace,
    defaults: appDefaults(alternative),
    isDefault: Object.entries(appDefaults(alternative)).every(([k, value]) => values[k as Key] === value),
    reset: () => set(old => ({ ...old, values: appDefaults(alternative) })),
    resetFields: (keys: readonly Key[]) => set((old) => {
      const initial = appDefaults(alternative);
      const next = { ...old.values };
      for (const k of keys) next[k] = initial[k];
      return { ...old, values: next };
    }),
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
        "--accent": accent(values.palette, dark),
      } as CSSProperties,
    },
    inspector: Number(values.inspector) || undefined,
  };
}

type Settings = ReturnType<typeof useAppearance>;
export const AppearanceContext = createContext<Settings | null>(null);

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
  studio: "",
};

export function ApplicationFrame({
  settings,
  children,
  layout = "workspace",
  width,
}: {
  settings: Settings;
  children: ReactNode;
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
          <AppearanceContext.Provider value={settings}>
            <Toaster container={frame}>{children}</Toaster>
          </AppearanceContext.Provider>
        </TooltipProvider>
      </PortalContainerContext.Provider>
    </div>
  );
}
