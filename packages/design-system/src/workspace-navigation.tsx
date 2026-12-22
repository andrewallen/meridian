import { useDockArrival, useReadingAnchor, useScrollEdges, type Origin } from "./interaction";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useId,
  useState,
  type ReactNode,
} from "react";
import {
  CircleHelp,
  Settings,
  ArrowLeft,
  Info,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Maximize2,
  PanelRightClose,
  PanelRightOpen,
  Search,
  Sun,
} from "lucide-react";
import { Action } from "./primitives";
import { HelpTip } from "./surfaces";
import { PrivacyScope } from "./appearance";

function Tool({ title, ...props }: React.ComponentProps<typeof Action>) {
  return (
    <HelpTip delay={400} side="bottom" label={title}>
      <Action {...props} />
    </HelpTip>
  );
}
import { Modal } from "./components";
import { CommandSearch, searchEntries, type CmdEntry } from "./controls";
import { PageHelpContent, type PageHelpSheetProps } from "./page-help";
import {
  PrivacyToggle,
  type PrivacyToggleProps,
  WorkspaceSidebar,
  type WorkspaceSidebarProps,
} from "./workspace-shell";

const WorkspaceHelp = createContext<{
  expanded: boolean;
  toggle: () => void;
  close: () => void;
} | null>(null);
export function useWorkspaceHelp() {
  const help = useContext(WorkspaceHelp);
  if (!help) throw new Error("Workspace help requires WorkspaceNavigation");
  return help;
}

type NavigationProps<Id extends string> = {
  inspector?: {
    title: string;
    body: ReactNode;
    onExpand?: (surface: HTMLElement | null) => void;
    /** Where the record was shown before it moved into the dock. */
    from?: Origin;
    close: () => void;
    origin: HTMLElement | null;
  };
  showSettings?: boolean;
  toggleSettings?: () => void;
  indexContent?: ReactNode;
  name: string;
  mark: ReactNode;
  destinations: ReactNode;
  sidebar: Pick<
    WorkspaceSidebarProps<Id>,
    "label" | "sections" | "current" | "onNavigate"
  >;
  preferenceKey: string;
  commands: readonly CmdEntry[];
  help: Omit<PageHelpSheetProps, "open" | "onClose">;
  dark: boolean;
  toggleTheme: () => void;
  about: ReactNode | ((close: () => void) => ReactNode);
  back?: { label: string; onClick: () => void };
  privacy?: Pick<PrivacyToggleProps, "masked" | "onClick" | "title" | "disabledLabel">;
  utilityActions?: ReactNode;
  onSearch?: () => void;
  sidebarShortcutB?: boolean;
  children: ReactNode;
};

const breakpoint = "(max-width: 760px)";
export function WorkspaceNavigation<Id extends string>({
  name,
  inspector,
  showSettings,
  toggleSettings,
  indexContent,
  mark,
  destinations,
  sidebar,
  preferenceKey,
  commands,
  help,
  dark,
  toggleTheme,
  about,
  back,
  privacy,
  utilityActions,
  onSearch,
  sidebarShortcutB,
  children,
}: NavigationProps<Id>) {
  const root = useScrollEdges();
  const [mobile, resize] = useState(
    () =>
      typeof window !== "undefined" && window.matchMedia(breakpoint).matches,
  );
  const [preferredCollapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(preferenceKey) === "compact";
    } catch {
      return false;
    }
  });
  const [overlay, show] = useState<"search" | "sidebar" | "about" | null>(null);

  const [utilitiesOpen, expand] = useState(false);
  const expanded = !!inspector || utilitiesOpen;
  // Keep the preferred rail state when space is temporarily needed for details.
  const [singleRail, setSingleRail] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 1040px)").matches,
  );
  useEffect(() => {
    const media = matchMedia("(max-width: 1040px)");
    const update = () => setSingleRail(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const collapsed = preferredCollapsed || (singleRail && expanded);
  useEffect(() => {
    if (inspector) expand(false);
  }, [inspector]);
  const preserveReading = useReadingAnchor(root);
  const panelId = useId();
  const dock = useRef<HTMLElement>(null);
  useDockArrival(dock, inspector?.from);
  const navigationId = useId();
  const origin = useRef<HTMLElement | null>(null);
  // A closing record leaves the dock empty. Page help must not flash in its
  // place, and the record itself must not outlive its selection.
  const showsHelp = useRef(true);
  if (inspector) showsHelp.current = false;
  else if (expanded) showsHelp.current = true;
  const panelTitle = inspector?.title ?? help.title;
  const panelBody = inspector ? (
    <div className="m-inspector-detail">{inspector.body}</div>
  ) : showsHelp.current && (
    <PageHelpContent {...help} />
  );
  function closeInspector() {
    if (!mobile) preserveReading();
    expand(false);
    inspector?.close();
    (inspector?.origin ?? origin.current)?.focus({ preventScroll: true });
  }
  const rightLabel = expanded
    ? "Collapse right sidebar"
    : "Expand right sidebar";
  function toggleHelp() {
    origin.current = document.activeElement as HTMLElement;
    if (!mobile) preserveReading();
    inspector?.close();
    expand(!!inspector || !expanded);
  }
  const [query, setQuery] = useState("");
  const close = () => show(null);
  useEffect(() => {
    const media = matchMedia(breakpoint);
    const update = () => {
      resize(media.matches);
      show((current) => (current === "sidebar" ? null : current));
    };
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  function toggleSidebar() {
    if (mobile) {
      show("sidebar");
      return;
    }
    preserveReading();
    if (singleRail && expanded) closeInspector();
    setCollapsed(!collapsed);
    requestAnimationFrame(() =>
      root.current
        ?.querySelector<HTMLButtonElement>(
          collapsed ? ".m-nav-brand button" : ".m-workspace-brand button",
        )
        ?.focus({ preventScroll: true }),
    );
    try {
      localStorage.setItem(preferenceKey, collapsed ? "expanded" : "compact");
    } catch {
      /* Keep the in-memory setting when storage is disabled. */
    }
  }
  // Shortcuts act on the current layout, including a rail change after the
  // listener was registered.
  const actionsRef = useRef({ toggleSidebar, toggleHelp, closeInspector, toggleSettings });
  actionsRef.current = { toggleSidebar, toggleHelp, closeInspector, toggleSettings };
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.isComposing ||
        event.altKey
      ) return;
      if (privacy && !privacy.disabledLabel && event.shiftKey &&
          !event.metaKey && !event.ctrlKey && event.key.toLowerCase() === "m" &&
          !(event.target as HTMLElement)?.closest?.("input,textarea,select,[contenteditable],[role=textbox]")) {
        event.preventDefault();
        privacy.onClick();
        return;
      }
      if (
        overlay ||
        Array.from(
          document.querySelectorAll<HTMLElement>(
            'dialog[open],[role="dialog"],[role="menu"],[role="listbox"]',
          ),
        ).some(
          (el) =>
            el.getClientRects().length &&
            !el.matches('dialog[open]:not(:modal), [data-slot="toast"]') &&
            !el.closest(
              "[inert],[hidden],[data-closed],[data-ending-style],[aria-hidden=true]",
            ),
        )
      )
        return;
      const mod = event.metaKey || event.ctrlKey;
      if (mod && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (onSearch) onSearch();
        else show("search");
      } else if (
        mod &&
        (event.key === "\\" ||
          (sidebarShortcutB &&
            event.key.toLowerCase() === "b" &&
            !(event.target as HTMLElement)?.closest?.(
              "input, textarea, select, dialog, [contenteditable]",
            )))
      ) {
        event.preventDefault();
        actionsRef.current.toggleSidebar();
      } else if (
        !mod &&
        event.key === "?" &&
        !(event.target as HTMLElement)?.closest?.(
          "input,textarea,select,[contenteditable=true],[role=textbox]",
        )
      ) {
        event.preventDefault();
        if (inspector || !expanded) actionsRef.current.toggleHelp();
      } else if (event.key === "Escape" && expanded && !mobile) {
        actionsRef.current.closeInspector();
      } else if (event.key === "Escape" && showSettings) {
        actionsRef.current.toggleSettings?.();
      }
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
    // collapsed and preferenceKey stay as keys: each re-registration moves this
    // listener after a moved dialogue's, which decides who takes Escape.
  }, [
    privacy,
    overlay,
    mobile,
    collapsed,
    preferenceKey,
    expanded,
    inspector,
    showSettings,
    onSearch,
    sidebarShortcutB,
  ]);
  const sidebarLabel = mobile
    ? "Open navigation"
    : collapsed
      ? "Expand sidebar"
      : "Collapse sidebar";
  const appearance = dark ? "Light mode" : "Dark mode";
  const [recent, setRecent] = useState<string[]>([]);
  const matches =
    overlay === "search" ? searchEntries(commands, query) : [];
  // Keep only identifiers for this session. Resolve against current commands.
  const results = query.trim()
    ? matches
    : [
        ...recent.flatMap((id) =>
          matches
            .filter((c) => c.id === id)
            .map((c) => ({ ...c, tag: "Recent · " + c.tag })),
        ),
        ...matches.filter((c) => !recent.includes(c.id)),
      ];
  const mac =
    typeof navigator !== "undefined" &&
    /Mac|iPad|iPhone/.test(navigator.platform);
  const preferences = (
    <>
      {toggleSettings && (
        <Tool
          emphasis="icon"
          aria-label="Settings"
          title="Settings"
          aria-pressed={showSettings}
          aria-haspopup={showSettings === undefined ? "dialog" : undefined}
          onClick={() => {
            close();
            toggleSettings();
          }}
        >
          <Settings />
        </Tool>
      )}
      <Tool
        emphasis="icon"
        aria-label={"About " + name}
        title={"About " + name}
        aria-haspopup="dialog"
        onClick={() => show("about")}
      >
        <Info />
      </Tool>
    </>
  );
  const railControls = (
    <>
      <Tool
        emphasis="icon"
        aria-label={sidebarLabel}
        aria-keyshortcuts={"Control+\\ Meta+\\"}
        title={sidebarLabel + (mac ? " (⌘\\)" : " (Ctrl+\\)")}
        aria-controls={mobile ? undefined : navigationId}
        aria-expanded={mobile ? overlay === "sidebar" : !collapsed}
        onClick={toggleSidebar}
      >
        {mobile ? <Menu /> : collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
      </Tool>
      <Tool
        emphasis="icon"
        aria-haspopup="dialog"
        aria-label="Search"
        aria-keyshortcuts="Meta+k Control+k"
        title={mac ? "Search (⌘K)" : "Search (Ctrl+K)"}
        onClick={onSearch ?? (() => show("search"))}
      >
        <Search />
      </Tool>
    </>
  );
  const utilities = (
    <>
      <Tool
        emphasis="icon"
        aria-label={appearance}
        title={appearance}
        onClick={toggleTheme}
      >
        {dark ? <Sun /> : <Moon />}
      </Tool>
      <Tool
        emphasis="icon"
        aria-label="Help"
        title="Help (?)"
        aria-haspopup={mobile ? "dialog" : undefined}
        aria-controls={mobile ? undefined : panelId}
        aria-expanded={!inspector && expanded}
        onClick={() => toggleHelp()}
      >
        <CircleHelp />
      </Tool>
    </>
  );
  return (
    <PrivacyScope masked={!!privacy?.masked}>
    <div
      ref={root}
      className="m-workspace-navigation"
      data-preferences={showSettings}
    >
      {!mobile && (
        <div
          id={navigationId}
          className="m-workspace-left"
          data-open={!collapsed}
          inert={collapsed}
          aria-hidden={collapsed}
        >
          <div
            className="m-nav-dock"
            role="region"
            aria-label="Workspace navigation"
          >
            <div className="m-nav-brand">{railControls}</div>
            <div className="m-nav-identity">
              {mark}
              <strong>{name}</strong>
            </div>
            <div className="m-nav-pin">{destinations}</div>
            <div className="m-nav-scroll">
              <WorkspaceSidebar {...sidebar} />
              {indexContent}
            </div>
            <div className="m-nav-footer">{preferences}</div>
          </div>
        </div>
      )}
      <div className="m-workspace-page">
        <header className="m-workspace-header">
          <div className="m-workspace-brand">
            {(mobile || collapsed) && (
              <>
                {railControls}
                {!mobile && preferences}
              </>
            )}
            {back && (
              <Tool
                emphasis="icon"
                title={"Back to " + back.label}
                aria-label={"Back to " + back.label}
                onClick={back.onClick}
              >
                <ArrowLeft />
              </Tool>
            )}
          </div>
          {mobile || collapsed ? destinations : <div />}
          <div className="m-workspace-actions">
            {utilityActions}
            {privacy && <PrivacyToggle {...privacy} iconOnly aria-keyshortcuts="Shift+M" />}
            {utilities}
            {!mobile && inspector?.onExpand && (
              <Tool
                emphasis="icon"
                title="View details"
                aria-label="View details"
                aria-haspopup="dialog"
                onClick={() => {
                  closeInspector();
                  inspector.onExpand?.(dock.current);
                }}
              >
                <Maximize2 />
              </Tool>
            )}
            {!mobile && (
              <Tool
                emphasis="icon"
                title={rightLabel}
                aria-label={rightLabel}
                aria-expanded={expanded}
                aria-controls={panelId}
                onClick={inspector ? closeInspector : () => toggleHelp()}
              >
                {expanded ? <PanelRightClose /> : <PanelRightOpen />}
              </Tool>
            )}
          </div>
        </header>
        <div className="m-workspace-content">
          <WorkspaceHelp.Provider
            value={{
              expanded: !inspector && expanded,
              toggle: () => toggleHelp(),
              close: closeInspector,
            }}
          >
            {children}
          </WorkspaceHelp.Provider>
          {!mobile && (
            <aside
              id={panelId}
              ref={dock}
              className="m-workspace-inspector"
              aria-label={panelTitle}
              inert={!expanded}
              data-open={expanded}
            >
              <div key={panelTitle}>
                <h2>{(inspector || showsHelp.current) && panelTitle}</h2>
                <div className="m-inspector-body">{panelBody}</div>
              </div>
            </aside>
          )}
        </div>
      </div>
      {overlay === "sidebar" && (
        <div className="m-navigation-drawer">
          <Modal
            title={name}
            close={close}
            side
            resizable={false}
            initialWidth={320}
          >
            <WorkspaceSidebar
              {...sidebar}
              onNavigate={(id) => {
                close();
                sidebar.onNavigate(id);
              }}
            />
            {indexContent && (
              <div
                onClick={(event) => {
                  if ((event.target as HTMLElement).closest("button")) close();
                }}
              >
                {indexContent}
              </div>
            )}
            <div className="m-nav-footer">{preferences}</div>
          </Modal>
        </div>
      )}
      {overlay === "about" && (
        <Modal wide allowBackground title={"About " + name} close={close}>
          {typeof about === "function" ? about(close) : about}
        </Modal>
      )}
      {overlay === "search" && (
        <CommandSearch
          label="Search"
          placeholder={"Search " + name}
          empty="No matches. Try a different term."
          items={results.map((entry) => ({
            ...entry,
            run: () => {
              setRecent((ids) =>
                [entry.id, ...ids.filter((id) => id !== entry.id)].slice(0, 4),
              );
              entry.run();
            },
          }))}
          q={query}
          setQ={setQuery}
          close={close}
        />
      )}
      {mobile && expanded && (
        <Modal
          side={!inspector}
          resizable={false}
          initialWidth={help.initialWidth}
          title={panelTitle}
          close={closeInspector}
        >
          {panelBody}
        </Modal>
      )}
    </div>
    </PrivacyScope>
  );
}
