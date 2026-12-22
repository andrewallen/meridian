import { useDockArrival, useReadingAnchor, useScrollEdges, type Origin } from "./interaction";
import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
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
  ChevronsLeft,
  ChevronsRight,
  Star,
  List,
  MoveHorizontal,
  X,
  Maximize2,
  PanelRightClose,
  PanelRightOpen,
  Search,
  Sun,
} from "lucide-react";
import { Action } from "./primitives";
import { BreadcrumbTrail, HelpTip, PopoverPanel, RangeSlider } from "./surfaces";
import { AppearanceContext, preferenceNamespace, PrivacyScope } from "./appearance";

function Tool({ title, tipSide = "bottom", ...props }: React.ComponentProps<typeof Action> & { tipSide?: "bottom" | "right" }) {
  return (
    <HelpTip delay={400} side={tipSide} label={title}>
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
  sidebarRoutes,
  type WorkspaceSidebarProps,
} from "./workspace-shell";

export const WorkspaceHelp = createContext<{
  canMask: boolean;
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
    id?: string;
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
  destinations?: ReactNode;
  sidebar: Pick<
    WorkspaceSidebarProps<Id>,
    "label" | "sections" | "current" | "onNavigate" | "pinned"
  >;
  preferenceKey: string;
  commands?: readonly CmdEntry[];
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

const small = 760;
const dockMinimum = 960;

function initialRail(key: string) {
  try {
    return (localStorage.getItem(preferenceNamespace(key)) ?? localStorage.getItem(key)) === "compact";
  } catch {
    return false;
  }
}

export function WorkspaceNavigation<Id extends string>({
  name,
  inspector: selection,
  showSettings,
  toggleSettings,
  indexContent,
  mark,
  destinations,
  sidebar,
  preferenceKey,
  commands = [],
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
  const preserveReading = useReadingAnchor(root);
  const settings = useContext(AppearanceContext);
  const [standalone, setStandalone] = useState(() => !settings && initialRail(preferenceKey));
  const preferredRail = settings ? settings.values.sidebar === "Collapsed" : standalone;
  const [available, resize] = useState(() => typeof window === "undefined" ? 1440 : window.innerWidth);
  const [overlay, show] = useState<"search" | "sidebar" | "about" | null>(null);
  const [utilitiesOpen, expand] = useState(false);
  const [width, setWidth] = useState<number>();
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  // Help borrows the panel without copying or retaining the selected record.
  // Its owner can still invalidate selection on a filter, scope or privacy change.
  const selectionId = selection?.id ?? selection?.title;
  const inspector = utilitiesOpen ? undefined : selection;
  const expanded = !!inspector || utilitiesOpen;
  const reading = useRef<number | undefined>(undefined);
  const mobile = available <= small;
  const floating = available < dockMinimum;
  const maxDock = Math.min(600, Math.floor((available - 600) / 10) * 10);
  const dockWidth = Math.max(340, Math.min(maxDock, width ?? settings?.inspector ?? 360));
  const temporaryRail = available - (expanded && !floating ? dockWidth : 0) < 860;
  const collapsed = !mobile && (preferredRail || temporaryRail);

  useLayoutEffect(() => {
    const host = root.current!;
    const observer = new ResizeObserver(([box]) => resize(box.contentRect.width));
    observer.observe(host);
    resize(host.clientWidth);
    return () => observer.disconnect();
  }, [root]);
  useLayoutEffect(() => {
    if (!mobile && !temporaryRail) show(old => old === "sidebar" ? null : old);
  }, [mobile, temporaryRail]);
  useLayoutEffect(() => {
    reading.current = undefined;
    if (selectionId !== undefined) expand(false);
  }, [selectionId]);

  const panelId = useId();
  const dock = useRef<HTMLElement>(null);
  useDockArrival(dock, selection?.from);
  const navigationId = useId();
  const origin = useRef<HTMLElement | null>(null);
  const panelTitle = inspector?.title ?? help.title;
  const panelBody = inspector ? (
    <div className="m-inspector-detail">{inspector.body}</div>
  ) : expanded && <PageHelpContent {...help} />;

  useLayoutEffect(() => {
    if (!expanded || floating) return;
    if (!utilitiesOpen && reading.current !== undefined) {
      const body = dock.current?.querySelector(".m-inspector-body");
      if (body) body.scrollTop = reading.current;
      reading.current = undefined;
      return;
    }
    dock.current?.querySelector<HTMLButtonElement>('[aria-label="Close"]')?.focus({ preventScroll: true });
  }, [expanded, floating, panelTitle, selectionId, utilitiesOpen]);

  function closeInspector() {
    if (!floating) preserveReading();
    expand(false);
    inspector?.close();
    const target = inspector?.origin ?? origin.current;
    if (target?.isConnected) target.focus({ preventScroll: true });
    else root.current?.querySelector("main")?.focus({ preventScroll: true });
  }
  function toggleHelp() {
    if (expanded && !inspector) return closeInspector();
    origin.current = document.activeElement as HTMLElement;
    if (!floating) preserveReading();
    if (inspector) reading.current = dock.current?.querySelector(".m-inspector-body")?.scrollTop;
    expand(true);
  }

  const close = () => show(null);
  function toggleSidebar() {
    if (mobile || temporaryRail) {
      show("sidebar");
      return;
    }
    preserveReading();
    if (settings) settings.change("sidebar", collapsed ? "Expanded" : "Collapsed");
    else {
      setStandalone(!collapsed);
      try {
        localStorage.setItem(preferenceNamespace(preferenceKey), collapsed ? "expanded" : "compact");
      } catch {
        /* Continue in memory. */
      }
    }
    root.current?.querySelector<HTMLButtonElement>(".m-nav-toggle")?.focus({ preventScroll: true });
  }

  const routes = sidebarRoutes(sidebar.sections);
  const current = routes.find(route => route.item.id === sidebar.current);
  const positions = useRef(new Map<Id, number>());
  const page = () => Array.from(root.current?.querySelectorAll("main") ?? [])
    .find(el => el.clientHeight > 0);

  function navigate(id: Id) {
    const previous = page();
    if (previous) positions.current.set(sidebar.current, previous.scrollTop);
    const top = id === sidebar.current ? 0 : (positions.current.get(id) ?? 0);
    close();
    sidebar.onNavigate(id);
    // The application can target a more specific section or restore a record.
    // Leave its explicit focus and position intact.
    requestAnimationFrame(() => {
      const main = page();
      if (!main || main.contains(document.activeElement)) return;
      main.scrollTop = top;
      main.focus({ preventScroll: true });
    });
  }
  const breadcrumbs = current ? [
    { label: current.section.title || sidebar.label },
    ...(current.parent ? [{ label: current.parent.label, onSelect: () => navigate(current.parent!.id) }] : []),
    { label: current.item.label },
  ] : [{ label: sidebar.label }];

  // Use the same permitted identities in every route to a destination. A
  // supplied command with a matching ID can add context and a specific target.
  const directory = new Map(commands.map(command => [command.id, command]));
  for (const { section, item, parent } of routes) {
    if (!directory.has(item.id)) directory.set(item.id, {
      id: item.id, label: item.label, aliases: item.aliases,
      tag: section.title || sidebar.label, sub: parent?.label ?? item.description,
      run: () => navigate(item.id),
    });
  }
  if (recent.some(id => !directory.has(id))) setRecent(recent.filter(id => directory.has(id)));
  useLayoutEffect(() => {
    setRecent([]);
    setQuery("");
    positions.current.clear();
    show(previous => previous === "search" ? null : previous);
  }, [privacy?.masked, preferenceKey, settings?.namespace]);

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
      if (privacy && privacy.disabledLabel == null && event.shiftKey &&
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
      } else if (event.key === "Escape" && expanded && !floating) {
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
    floating,
    collapsed,
    preferenceKey,
    expanded,
    inspector,
    showSettings,
    onSearch,
    sidebarShortcutB,
  ]);
  const sidebarLabel = mobile || temporaryRail
    ? "Open navigation"
    : collapsed ? "Expand sidebar" : "Collapse sidebar";
  const appearance = dark ? "Light mode" : "Dark mode";
  const matches = overlay === "search" ? searchEntries([...directory.values()], query) : [];
  const results = query.trim() ? matches : [
    ...recent.flatMap(id => {
      const entry = directory.get(id);
      return entry ? [{ ...entry, tag: "Recent · " + entry.tag }] : [];
    }),
    ...matches.filter(entry => !recent.includes(entry.id)),
  ];
  const mac = typeof navigator !== "undefined" && /Mac|iPad|iPhone/.test(navigator.platform);
  const shortcut = mac ? "⌘K" : "Ctrl+K";
  const preferences = (
    <div className="m-nav-footer">
      {toggleSettings && (
        <Tool
          aria-label="Settings"
          title="Settings"
          aria-pressed={showSettings}
          aria-haspopup={showSettings === undefined ? "dialog" : undefined}
          onClick={() => {
            close();
            toggleSettings();
          }}
        >
          <Settings /><span>Settings</span>
        </Tool>
      )}
      <Tool
        aria-label={"About " + name}
        title={"About " + name}
        aria-haspopup="dialog"
        onClick={() => show("about")}
      >
        <Info /><span>About</span>
      </Tool>
    </div>
  );
  const toggle = (
    <Tool
      emphasis="icon"
      className="m-nav-toggle"
      tipSide="right"
      aria-label={sidebarLabel}
      aria-keyshortcuts={"Control+\\ Meta+\\"}
      title={sidebarLabel + (mac ? " (⌘\\)" : " (Ctrl+\\)")}
      aria-controls={mobile ? undefined : navigationId}
      aria-expanded={mobile || temporaryRail ? overlay === "sidebar" : !collapsed}
      aria-haspopup={mobile || temporaryRail ? "dialog" : undefined}
      onClick={toggleSidebar}
    >
      {mobile ? <Menu /> : collapsed ? <ChevronsRight /> : <ChevronsLeft />}
    </Tool>
  );
  const search = (
    <Tool
      className="m-nav-search"
      tipSide="right"
      aria-haspopup="dialog"
      aria-label="Search"
      aria-keyshortcuts="Meta+k Control+k"
      title={`Search (${shortcut})`}
      onClick={() => {
        if (onSearch) { close(); onSearch(); }
        else show("search");
      }}
    >
      <Search /><span>Search</span><kbd aria-hidden="true" data-shortcut={shortcut} />
    </Tool>
  );
  const identity = <div className="m-nav-identity">{mark}<strong>{name}</strong></div>;
  const shortcuts = destinations && <div className="m-nav-pin">{destinations}</div>;
  const directoryView = (
    <div className="m-nav-scroll" onClick={event => {
      if ((event.target as Element).closest(".m-nav-pin button, .m-nav-index button")) close();
    }}>
      {shortcuts}
      <WorkspaceSidebar {...sidebar} onNavigate={navigate} />
      {indexContent}
    </div>
  );
  const rightLabel = expanded ? "Collapse right sidebar" : "Expand right sidebar";
  const rail = (
    <div className="m-nav-scroll">
      {(shortcuts || !!sidebar.pinned?.length) && (
        <RailGroup title="Pinned" icon={<Star />}>
          {shortcuts}
          {!!sidebar.pinned?.length && (
            <WorkspaceSidebar {...sidebar} pinned={undefined} label="Pinned destinations" onNavigate={navigate}
              sections={[{ items: routes.filter(route => sidebar.pinned?.includes(route.item.id))
                .map(({ item }) => ({ ...item, children: undefined, icon: <Star /> })) }]} />
          )}
        </RailGroup>
      )}
      {sidebar.sections.map((section, i) => {
        const first = section.items[0];
        if (!first) return null;
        if (section.title) return (
          <RailGroup key={section.title} title={section.title}
            icon={section.icon ?? first.icon} active={current?.section === section}>
            <WorkspaceSidebar {...sidebar} pinned={undefined} onNavigate={navigate}
              sections={[{ items: section.items }]} />
          </RailGroup>
        );
        return section.items.map(item => (
          <RailGroup key={i + ":" + item.id} title={item.label} icon={item.icon}
            active={current?.item.id === item.id || current?.parent === item}>
            <WorkspaceSidebar {...sidebar} pinned={undefined} onNavigate={navigate}
              sections={[{ items: [item] }]} />
          </RailGroup>
        ));
      })}
      {indexContent && <RailGroup title="On this page" icon={<List />}>{indexContent}</RailGroup>}
    </div>
  );

  return (
    <PrivacyScope masked={!!privacy?.masked}>
      <div ref={root} className="m-workspace-navigation" data-preferences={showSettings}
        style={{ "--inspector": dockWidth + "px" } as React.CSSProperties}>
        {!mobile && (
          <div id={navigationId} className="m-workspace-left" data-open={!collapsed}>
            <div className="m-nav-dock m-navigation-surface" role="region" aria-label="Workspace navigation">
              <div className="m-nav-brand">
                {identity}
                {toggle}
                {search}
              </div>
              {collapsed ? rail : directoryView}
              {preferences}
            </div>
          </div>
        )}
        <div className="m-workspace-page">
          <header className="m-workspace-header">
            <div className="m-workspace-brand">
              {mobile && toggle}
              {back && (
                <Tool emphasis="icon" title={"Back to " + back.label}
                  aria-label={"Back to " + back.label} onClick={back.onClick}>
                  <ArrowLeft />
                </Tool>
              )}
              <BreadcrumbTrail label="Workspace path" items={breadcrumbs} />
            </div>
            <div className="m-workspace-actions">
              {mobile && search}
              {utilityActions}
              {privacy && <PrivacyToggle {...privacy} iconOnly aria-keyshortcuts="Shift+M" />}
              <Tool emphasis="icon" aria-label={appearance} title={appearance} onClick={toggleTheme}>
                {dark ? <Sun /> : <Moon />}
              </Tool>
              <Tool emphasis="icon" aria-label="Help" title="Help (?)"
                aria-haspopup={floating ? "dialog" : undefined}
                aria-controls={floating ? undefined : panelId}
                aria-expanded={!inspector && expanded} onClick={toggleHelp}>
                <CircleHelp />
              </Tool>
              {!floating && (
                <Tool emphasis="icon" title={rightLabel} aria-label={rightLabel}
                  aria-expanded={expanded} aria-controls={panelId}
                  onClick={inspector ? closeInspector : toggleHelp}>
                  {expanded ? <PanelRightClose /> : <PanelRightOpen />}
                </Tool>
              )}
            </div>
          </header>
          <div className="m-workspace-content">
            <WorkspaceHelp.Provider value={{
              canMask: !!privacy && privacy.disabledLabel == null,
              expanded: !inspector && expanded,
              toggle: toggleHelp,
              close: closeInspector,
            }}>
              {children}
            </WorkspaceHelp.Provider>
            {!floating && (
              <aside id={panelId} ref={dock} className="m-workspace-inspector"
                aria-label={panelTitle} inert={!expanded} data-open={expanded}>
                <div key={inspector ? "record:" + selectionId : "help"}>
                  <div className="m-inspector-heading" onKeyDownCapture={event => {
                    // A delayed tooltip must not take the inspector's Escape.
                    // Portalled menus and popovers arbitrate their own dismissal.
                    if (event.key !== "Escape" || !event.currentTarget.contains(event.target as Node)) return;
                    event.preventDefault();
                    event.stopPropagation();
                    closeInspector();
                  }}>
                    <h2>{expanded && panelTitle}</h2>
                    <PopoverPanel title="Inspector width" side="bottom" align="end" closable
                      triggerHint="Resize inspector" trigger={
                        <Action emphasis="icon" aria-label="Resize inspector"><MoveHorizontal /></Action>
                      }>
                      <div className="m-inspector-size">
                        <RangeSlider label="Inspector width" value={dockWidth} min={340} max={maxDock} step={10}
                          onValueChange={value => { preserveReading(); setWidth(value); }} />
                        <span>{dockWidth} px</span>
                        <Action emphasis="text" disabled={width === undefined}
                          onClick={() => { preserveReading(); setWidth(undefined); }}>Reset</Action>
                      </div>
                    </PopoverPanel>
                    {inspector?.onExpand && (
                      <Tool emphasis="icon" title="View details" aria-label="View details" aria-haspopup="dialog"
                        onClick={() => {
                          closeInspector();
                          inspector.onExpand?.(dock.current);
                        }}>
                        <Maximize2 />
                      </Tool>
                    )}
                    <Tool emphasis="icon" title="Close" aria-label="Close" onClick={closeInspector}><X /></Tool>
                  </div>
                  <div className="m-inspector-body">{panelBody}</div>
                </div>
              </aside>
            )}
          </div>
        </div>
        {overlay === "sidebar" && (
          <div className="m-navigation-drawer m-navigation-surface">
            <Modal title={name} close={close} side resizable={false} initialWidth={340}>
              {search}
              {directoryView}
              {preferences}
            </Modal>
          </div>
        )}
        {overlay === "about" && (
          <Modal wide allowBackground title={"About " + name} close={close}>
            {typeof about === "function" ? about(close) : about}
          </Modal>
        )}
        {overlay === "search" && (
          <CommandSearch label="Search" placeholder={"Search " + name}
            empty="No matches. Try a different term."
            items={results.map(entry => ({
              ...entry,
              run: () => {
                setRecent(ids => [entry.id, ...ids.filter(id => id !== entry.id)].slice(0, 4));
                entry.run();
              },
            }))}
            q={query} setQ={setQuery} close={close} />
        )}
        {floating && expanded && (
          <Modal side={!inspector} resizable={false} initialWidth={help.initialWidth}
            title={panelTitle} close={closeInspector}>
            {panelBody}
          </Modal>
        )}
      </div>
    </PrivacyScope>
  );
}

function RailGroup({ title, icon, active, children }: {
  title: string;
  icon: ReactNode;
  active?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <PopoverPanel side="right" align="center" title={title} triggerHint={title}
      className="m-navigation-surface m-rail-flyout" open={open} onOpenChange={setOpen} closable
      trigger={<Action aria-label={title} aria-current={active || undefined}>{icon}</Action>}>
      <div className="m-nav-scroll" onClick={event => {
        if ((event.target as Element).closest(".nav-btn, .m-nav-pin button, .m-nav-index button")) setOpen(false);
      }}>
        {children}
      </div>
    </PopoverPanel>
  );
}
