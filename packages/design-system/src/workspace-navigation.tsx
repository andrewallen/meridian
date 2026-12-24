import { headingInset, readerInset, useDockArrival, useReadingAnchor, useScrollEdges, type Origin } from "./interaction";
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
  Check,
  ChevronDown,
  ChevronRight,
  Globe,
  History,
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
import { useConcealed } from "./portal";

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
  WorkspaceShortcuts,
  pinnedLinks,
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

type AreaOptions = {
  current: string;
  items: readonly { id: string; label: string; icon?: ReactNode }[];
  onChange: (id: string) => void;
};
type Path = readonly { label: string; onSelect?: () => void }[];
type Contents = readonly { id?: string; label: string; current?: boolean; selected?: boolean; onSelect: () => void }[];
type WorkspaceGuide = Omit<PageHelpSheetProps, "open" | "onClose">;

// One source for the drawer, rail, location disclosure and contextual Help.
// The reading surface can replace sections without changing routes (filters,
// tabs, conditional detail). Keep references only while that page is active.
function useLiveContents(root: React.RefObject<HTMLDivElement | null>, masked: boolean, visit?: string) {
  const [outline, setOutline] = useState<{ visit: string; items: Contents }>();
  // A retained page can return at its scroll limit with two sections in view.
  // Remember the user's choice without storing labels or retaining removed DOM.
  const jumps = useRef(new WeakMap<HTMLElement, WeakRef<HTMLElement>>());
  useLayoutEffect(() => {
    const host = root.current;
    if (!host || !visit) {
      // An area with explicit contents can return to this page. Only a
      // disclosure change invalidates all the retained reading positions.
      if (masked) jumps.current = new WeakMap();
      setOutline(undefined);
      return;
    }
    const key = visit;
    let previous: { node: HTMLElement; label: string; current: boolean; selected: boolean }[] | undefined;
    let frame = 0;
    const visible = (el: HTMLElement) => !!el.getClientRects().length &&
      !el.closest("dialog, [role=dialog], [hidden], [aria-hidden=true], [inert]");
    function refresh(initial = false) {
      frame = 0;
      const main = Array.from(host!.querySelectorAll<HTMLElement>("main")).find(visible);
      // Reader sections already name their internal headings. Keep surrounding
      // page headings in the same outline (for example a revision comparison).
      const nodes = main ? Array.from(main.querySelectorAll<HTMLElement>("[data-part], h2:not(.m-reader h2)")).filter(visible) : [];
      const top = main?.getBoundingClientRect().top ?? 0;
      // Match DocumentReader's sticky controls. A selected final section may
      // never reach the top, so retain its identity while it stays in view.
      let jump = main && jumps.current.get(main)?.deref();
      const selected = jump && nodes.includes(jump) ? jump.getBoundingClientRect() : undefined;
      if (!selected || selected.top < top - 1 || selected.top >= top + (main?.clientHeight ?? 0)) {
        // The host restores the page position after our first layout effect.
        if (main && !initial) jumps.current.delete(main);
        jump = undefined;
      }
      const labels = nodes.map(node => ({
        node, label: node.getAttribute("aria-label") || node.innerText.trim(),
        selected: !!node.closest('[data-selected="true"]'),
      })).filter(item => item.label);
      let active = labels[0]?.node;
      for (const {node} of labels) {
        const box = node.getBoundingClientRect();
        if (box.top <= top + (node.dataset.part ? readerInset : headingInset) + 1 || (box.top < top + (main?.clientHeight ?? 0) &&
            node.closest('[data-selected="true"]'))) active = node;
      }
      const entries = labels.map(item => ({...item, current: item.node === (jump ?? active)}));
      if (previous?.length === entries.length && previous.every((old, i) =>
        old.node === entries[i].node && old.label === entries[i].label && old.current === entries[i].current && old.selected === entries[i].selected)) return;
      previous = entries;
      setOutline({ visit: key, items: entries.map(({ node, label, current, selected }) => ({
        id: node.dataset.part || node.id || undefined, label, current, selected,
        onSelect() {
          // Let the originating menu release focus before moving to the page.
          requestAnimationFrame(() => {
            if (!host?.contains(node) || !visible(node)) return;
            if (!node.hasAttribute("tabindex")) node.tabIndex = -1;
            node.scrollIntoView({ block: "start", behavior: "instant" });
            node.focus({ preventScroll: true });
          });
        },
      })) });
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(() => refresh());
    }
    function focus(event: FocusEvent) {
      const element = event.target;
      if (element instanceof HTMLElement && element.matches("h2,[data-part]")) {
        const page = element.closest("main");
        if (page) jumps.current.set(page, new WeakRef(element));
        schedule();
      }
    }
    const mutations = new MutationObserver(records => {
      if (records.some(record => record.attributeName !== "style" ||
          (record.target as Element).matches("main, h2, [data-part]"))) schedule();
    });
    mutations.observe(host, { subtree: true, childList: true, characterData: true, attributes: true,
      attributeFilter: ["aria-label", "aria-hidden", "class", "style", "hidden", "inert", "open", "data-part", "data-selected"] });
    const size = new ResizeObserver(schedule);
    size.observe(host);
    host.addEventListener("scroll", schedule, true);
    host.addEventListener("focusin", focus);
    refresh(true);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      mutations.disconnect();
      size.disconnect();
      host.removeEventListener("scroll", schedule, true);
      host.removeEventListener("focusin", focus);
    };
  }, [root, masked, visit]);
  return outline?.visit === visit ? outline?.items : undefined;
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
  /** Independent application contexts. Switching area leaves an open drawer visible. */
  areas?: AreaOptions;
  /** Authorised path to the current record, including the record as the last item. */
  path?: Path;
  /** Supply anchors or track visible DocumentReader parts / second-level headings automatically. */
  contents?: Contents | "auto";
  sidebar: Pick<
    WorkspaceSidebarProps<Id>,
    "label" | "sections" | "current" | "onNavigate" | "pinned" | "onPin" | "shortcuts" | "resume" |
    "onReorderPins" | "directPinOrder" | "sectionHeading" | "currentShortcut" | "pinScope"
  >;
  preferenceKey: string;
  commands?: readonly CmdEntry[];
  /** A function receives the current section label, or undefined when there is no active section. */
  help: WorkspaceGuide | ((section?: string) => WorkspaceGuide);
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
  areas,
  path,
  contents: anchors,
  sidebar,
  preferenceKey,
  commands = [],
  help: guide,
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
  const readingSurface = useRef<HTMLDivElement>(null);
  const masked = useConcealed() || !!privacy?.masked;
  const outline = useLiveContents(readingSurface, masked, anchors === "auto" && !masked
    ? JSON.stringify([areas?.current, sidebar.current, path?.at(-1)?.label]) : undefined);
  const contents = anchors === "auto" ? outline : anchors;
  const activeSection = contents?.find(item => item.current);
  const help = typeof guide === "function" ? guide(activeSection?.label) : guide;
  const preserveReading = useReadingAnchor(root);
  const settings = useContext(AppearanceContext);
  const [standalone, setStandalone] = useState(() => !settings && initialRail(preferenceKey));
  const preferredRail = settings ? settings.values.sidebar === "Collapsed" : standalone;
  const [available, resize] = useState(() => typeof window === "undefined" ? 1440 : window.innerWidth);
  const [overlay, show] = useState<"search" | "sidebar" | "about" | null>(null);
  const [utilitiesOpen, expand] = useState(false);
  const [width, setWidth] = useState<number>();
  const [dragWidth, dragTo] = useState<number>();
  const divider = useRef<HTMLSpanElement>(null);
  const drag = useRef<{ pointer: number; x: number; start: number } | null>(null);
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  // Help borrows the panel without copying or retaining the selected record.
  // Its owner can still invalidate selection on a filter, scope or privacy change.
  const selectionId = selection?.id ?? selection?.title;
  const inspector = utilitiesOpen ? undefined : selection;
  const expanded = !!inspector || utilitiesOpen;
  const reading = useRef<number | undefined>(undefined);
  const mobile = available <= small;
  // Dock only when even the collapsed rail leaves 960px of work space.
  const floating = available - 60 < dockMinimum;
  const borrowed = expanded && !floating && available - 240 < dockMinimum;
  const leftWidth = preferredRail || borrowed ? 60 : 240;
  const maxDock = Math.min(600, Math.floor((available - leftWidth - 600) / 10) * 10);
  const bound = (value: number) => Math.max(340, Math.min(maxDock, Math.round(value/10)*10));
  const dockWidth = bound(dragWidth ?? width ?? settings?.inspector ?? 360);
  // maxDock already reserves the page width. Never move the left rail when
  // the user is adjusting the opposite edge of their working area.
  const temporaryRail = borrowed || available < 860;
  const collapsed = !mobile && (preferredRail || temporaryRail);
  function resizeDock(next?: number) {
    if (next !== undefined && bound(next) === dockWidth && !drag.current) return;
    preserveReading();
    setWidth(next === undefined ? undefined : bound(next));
  }
  function cancelResize() {
    const target = divider.current;
    const previous = drag.current;
    drag.current = null;
    dragTo(undefined);
    if (previous && target?.hasPointerCapture(previous.pointer))
      target.releasePointerCapture(previous.pointer);
  }
  useLayoutEffect(() => {
    cancelResize();
    window.addEventListener("blur", cancelResize);
    return () => window.removeEventListener("blur", cancelResize);
  }, [expanded, floating, masked, selectionId, utilitiesOpen, available]);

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
  function leaveHelp(run: () => void) {
    closeInspector();
    run();
  }
  const panelBody = inspector ? (
    <div className="m-inspector-detail">{inspector.body}</div>
  ) : expanded && <PageHelpContent {...help}
      relatedPages={help.relatedPages?.map(entry => ({ ...entry, onSelect: () => leaveHelp(entry.onSelect) }))}
      questions={help.questions?.map(({ onSelect, ...entry }) =>
        ({ ...entry, onSelect: onSelect && (() => leaveHelp(onSelect)) }))}
      sections={help.sections?.map(({ onSelect, ...entry }) =>
        ({ ...entry, onSelect: onSelect && (() => leaveHelp(onSelect)) }))}
    />;

  // Track the visible Help section across drawer / dock changes and rotation.
  // The anchor is local to this opening and contains no record text.
  const helpAnchor = useRef({ index: 0, offset: 0, end: false });
  useLayoutEffect(() => {
    if (!utilitiesOpen) {
      helpAnchor.current = { index: 0, offset: 0, end: false };
      return;
    }
    const body = root.current?.querySelector<HTMLElement>(".m-help-body");
    const host = floating ? body : dock.current?.querySelector<HTMLElement>(".m-inspector-body");
    if (!host || !body) return;
    const sections = Array.from(body.children);
    function remember() {
      const top = host!.getBoundingClientRect().top;
      const index = sections.findIndex(section => section.getClientRects().length && section.getBoundingClientRect().bottom > top);
      if (index < 0) return;
      const offset = sections[index].getBoundingClientRect().top - top;
      const end = host!.scrollTop > 0 && host!.scrollHeight - host!.clientHeight - host!.scrollTop < 2;
      helpAnchor.current = { index, offset, end };
    }
    const observer = new ResizeObserver(() => {
      const { index, offset, end } = helpAnchor.current;
      if (end) host.scrollTop = host.scrollHeight;
      else if (sections[index] && (index || offset))
        host.scrollTop += sections[index].getBoundingClientRect().top - host.getBoundingClientRect().top - offset;
      remember();
    });
    observer.observe(host);
    // Enlarging text can change the paragraphs without resizing the sheet.
    for (const section of sections) observer.observe(section);
    host.addEventListener("scroll", remember, { passive: true });
    return () => {
      host.removeEventListener("scroll", remember);
      observer.disconnect();
    };
  }, [utilitiesOpen, floating, root, panelTitle]);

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
  const breadcrumbs = path?.length ? path : current ? [
    { label: current.section.title || sidebar.label },
    ...(current.parent ? [{ label: current.parent.label, onSelect: () => navigate(current.parent!.id) }] : []),
    { label: current.item.label },
  ] : [{ label: sidebar.label }];

  const location = breadcrumbs[breadcrumbs.length - 1].label;
  const area = areas?.items.find(item => item.id === areas.current);
  const selectedLabel = current?.item.label;
  const exactShortcut = sidebar.shortcuts?.find(item => item.id === sidebar.currentShortcut);
  const record = path && selectedLabel && selectedLabel !== location && (
    <div className="m-nav-record"><small>{exactShortcut?.kind === "view" ? "Saved view" : "Current record"}</small>{path.slice(-2).map(item => item.label).join(" › ")}</div>
  );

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
  for (const { id, label, context } of sidebar.shortcuts ?? []) {
    if (!directory.has(id)) directory.set(id, {
      id, label, tag: context, run: () => navigate(id),
    });
  }
  if (recent.some(id => !directory.has(id))) setRecent(recent.filter(id => directory.has(id)));
  useLayoutEffect(() => {
    setRecent([]);
    setQuery("");
    positions.current.clear();
    show(previous => previous === "search" ? null : previous);
  }, [privacy?.masked, preferenceKey, settings?.namespace]);

  // Menu typeahead can consume printable keys in the bubble phase.
  // Masking must still clear a protected menu, but never intercept typing.
  useEffect(() => {
    if (!privacy || privacy.disabledLabel != null) return;
    function mask(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.isComposing || !event.shiftKey ||
          event.altKey || event.metaKey || event.ctrlKey || event.key.toLowerCase() !== "m" ||
          (event.target as HTMLElement)?.closest?.("input,textarea,select,[contenteditable],[role=textbox]")) return;
      event.preventDefault();
      event.stopPropagation();
      privacy!.onClick();
    }
    window.addEventListener("keydown", mask, true);
    return () => window.removeEventListener("keydown", mask, true);
  }, [privacy]);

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
  const hasPins = !!pinnedLinks(sidebar).length;
  const hasResume = !!sidebar.resume?.length;
  const changeArea = (id: string) => areas?.onChange(id);
  const index = contents?.length ? <PageContents contents={contents} onClose={close} /> : indexContent;
  // Only the tree owns automatic current-row scrolling. Pinned destinations
  // and the fixed rail entry must never travel with that scroll position.
  const directoryView = (
    <div className="m-nav-directory" key={areas?.current}>
      {hasPins && <WorkspaceShortcuts {...sidebar} fixed resume={undefined} onNavigate={navigate} />}
      <div className="m-nav-scroll" onClick={event => {
        if ((event.target as Element).closest(".m-nav-pin button, .m-nav-index button, .m-shortcuts .nav-btn")) close();
      }}>
        {shortcuts}
        {overlay === "sidebar" && record}
        {hasResume && <WorkspaceShortcuts {...sidebar} pinned={undefined} />}
        <WorkspaceSidebar {...sidebar} showShortcuts={false} sectionHeading={sidebar.sectionHeading ?? true} onNavigate={navigate} />
        {index}
      </div>
    </div>
  );
  const rightLabel = expanded ? "Collapse right sidebar" : "Expand right sidebar";
  const railTools = <>
    {areas && <AreaSwitcher areas={areas} change={changeArea} rail />}
    {(shortcuts || hasPins || hasResume) && (
      <RailGroup title={hasPins || shortcuts ? "Pinned" : "Resume"} icon={hasPins || shortcuts ? <Star /> : <History />}>
        {shortcuts}
        <WorkspaceShortcuts {...sidebar} onNavigate={navigate} />
      </RailGroup>
    )}
  </>;
  const rail = (
    <div className="m-nav-scroll">
      {sidebar.sections.map((section, i) => {
        const first = section.items[0];
        if (!first) return null;
        if (section.title) return (
          <RailGroup key={section.title} title={section.title}
            icon={section.icon ?? first.icon} active={current?.section === section}>
            <WorkspaceSidebar {...sidebar} resume={undefined} onNavigate={navigate}
              showShortcuts={false} sections={[{ items: section.items }]} />
            {current?.section === section && record}
          </RailGroup>
        );
        return section.items.map(item => !item.children?.length ? (
          <Tool key={item.id} title={item.label} tipSide="right" aria-label={item.label}
            aria-current={item.id === sidebar.current ? "page" : undefined}
            onClick={() => navigate(item.id)}>{item.icon}</Tool>
        ) : (
          <RailGroup key={i + ":" + item.id} title={item.label} icon={item.icon}
            active={current?.item.id === item.id || current?.parent === item}>
            <WorkspaceSidebar {...sidebar} showShortcuts={false} onNavigate={navigate}
              sections={[{ items: [item] }]} />
            {(current?.item.id === item.id || current?.parent === item) && record}
          </RailGroup>
        ));
      })}
      {index && <RailGroup title="On this page" icon={<List />}>{index}</RailGroup>}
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
                {!collapsed && areas && <AreaSwitcher areas={areas} change={changeArea} />}
                {search}
                {collapsed && railTools}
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
                <Tool className="m-workspace-back" title={"Back to " + back.label}
                  aria-label={"Back to " + back.label} onClick={back.onClick}>
                  <ArrowLeft aria-hidden="true" />
                </Tool>
              )}
              <BreadcrumbTrail label="Workspace path" items={breadcrumbs} />
              <LocationDisclosure path={breadcrumbs} contents={contents} active={activeSection?.selected ? "Selected · " + activeSection.label : activeSection?.label}
                area={area?.label} />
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
                aria-expanded={!inspector && expanded} onClick={event => { event.currentTarget.focus({ preventScroll: true }); toggleHelp(); }}>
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
          <div className="m-workspace-content" ref={readingSurface}>
            <WorkspaceHelp.Provider value={{
              canMask: !!privacy && privacy.disabledLabel == null,
              expanded: !inspector && expanded,
              toggle: toggleHelp,
              close: closeInspector,
            }}>
              {children}
            </WorkspaceHelp.Provider>
            {!floating && (
              <aside id={panelId} ref={dock} className="m-workspace-inspector" data-resizing={dragWidth !== undefined || undefined}
                aria-label={panelTitle} inert={!expanded} data-open={expanded}>
                {expanded && <span className="m-inspector-divider" role="separator" tabIndex={0} ref={divider}
                  aria-label="Inspector width" aria-orientation="vertical" aria-controls={panelId}
                  aria-valuemin={340} aria-valuemax={maxDock} aria-valuenow={dockWidth}
                  aria-valuetext={dockWidth + " pixels"} title="Drag to resize. Double-click to reset."
                  onDoubleClick={() => resizeDock()}
                  onPointerDown={event => {
                    if (!event.isPrimary || event.button !== 0 || drag.current) return;
                    event.preventDefault();
                    event.currentTarget.focus({preventScroll:true});
                    event.currentTarget.setPointerCapture(event.pointerId);
                    drag.current = { pointer:event.pointerId, x:event.clientX, start:dockWidth };
                    dragTo(dockWidth);
                  }}
                  onPointerMove={event => {
                    const active = drag.current;
                    if (active?.pointer !== event.pointerId) return;
                    preserveReading();
                    dragTo(bound(active.start + active.x - event.clientX));
                  }}
                  onPointerUp={event => {
                    const active = drag.current;
                    if (active?.pointer !== event.pointerId) return;
                    const target = bound(active.start + active.x - event.clientX);
                    if (target !== active.start) resizeDock(target);
                    cancelResize();
                  }}
                  onPointerCancel={cancelResize} onLostPointerCapture={cancelResize}
                  onKeyDown={event => {
                    if (event.key === "Escape" && drag.current) cancelResize();
                    else if (drag.current) return;
                    else if (event.key === "ArrowLeft") resizeDock(dockWidth + 10);
                    else if (event.key === "ArrowRight") resizeDock(dockWidth - 10);
                    else if (event.key === "Home") resizeDock(340);
                    else if (event.key === "End") resizeDock(maxDock);
                    else if (event.key === "Enter") resizeDock();
                    else return;
                    event.preventDefault();
                    event.stopPropagation();
                  }}
                />}
                <div className="m-inspector-panel" key={inspector ? "record:" + selectionId : "help"}>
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
                          onValueChange={resizeDock} />
                        <span>{dockWidth} px</span>
                        <Action emphasis="text" disabled={width === undefined}
                          onClick={() => resizeDock()}>Reset</Action>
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
              {areas && <AreaSwitcher areas={areas} change={changeArea} />}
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

function AreaSwitcher({ areas, change, rail = false }: {
  areas: AreaOptions; change: (id: string) => void; rail?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const current = areas.items.find(item => item.id === areas.current);
  const title = current ? "Switch area, " + current.label : "Switch area";
  return <PopoverPanel title="Switch area" align="start" side={rail ? "right" : "bottom"}
    triggerHint={rail ? title : undefined} className="m-navigation-surface m-area-menu"
    trigger={<Action className="m-area-switch" aria-label={title}>
      {rail ? <Globe /> : <><span>{current?.label ?? "Switch area"}</span><ChevronDown /></>}
    </Action>} open={open} onOpenChange={setOpen}>
    {areas.items.map(({ id, label, icon }) => (
      <Action key={id} aria-current={id === areas.current || undefined}
        onClick={() => { setOpen(false); if (id !== areas.current) change(id); }}>
        {icon}{label}{id === areas.current && <Check />}
      </Action>
    ))}
  </PopoverPanel>;
}

function PageContents({ contents, onClose }: { contents: Contents; onClose: () => void }) {
  return <div className="m-nav-index" role="group" aria-label="On this page">
    <h3>On this page</h3>
    {contents.map(({ id, label, current, selected, onSelect }, index) => {
      const caption = selected ? "Selected · " + label : label;
      return <Action key={id ?? index} aria-label={"Go to " + caption}
        aria-current={current ? "location" : undefined}
        onClick={() => { onClose(); onSelect(); }}>{caption}</Action>;
    })}
  </div>;
}

function LocationDisclosure({ path, contents, active, area }: {
  path: Path; contents?: Contents; active?: string; area?: string;
}) {
  const [open, setOpen] = useState(false);
  const pathList = area && path[0]?.label !== area ? [{ label: area }, ...path] : path;
  const here = pathList[pathList.length - 1].label;
  const parent = pathList[pathList.length - 2]?.label;
  return <PopoverPanel title="Current location" align="start" side="bottom" closable
    className="m-location-popup" open={open} onOpenChange={setOpen}
    trigger={<Action className="m-location" aria-label={"Current location, " +
      pathList.map(item => item.label).join(" › ") + (active ? ", " + active : "")}>
      {parent && <><span>{parent} </span><ChevronRight /></>}
      <strong>{here}</strong>
      {active && <span className="m-section-name"> {active}</span>}
      <ChevronDown />
    </Action>}>
    <div className="m-location-body" ref={node => {
      if (!open || !node) return;
      const current = node.querySelector<HTMLElement>('[aria-current="location"]') ??
        node.querySelector<HTMLElement>('[aria-current="page"]');
      if (current) node.scrollTop = Math.max(0, current.offsetTop - node.clientHeight + current.offsetHeight + 8);
    }}>
      <ol aria-label="Current path">
        {pathList.map(({ label, onSelect }, index) => (
          <li key={index}>
            {index === pathList.length - 1
              ? <strong aria-current="page"><Check />{label}</strong>
              : onSelect
                ? <Action onClick={() => { setOpen(false); onSelect(); }}>{label}</Action>
                : <span>{label}</span>}
          </li>
        ))}
      </ol>
      {!!contents?.length && <PageContents contents={contents} onClose={() => setOpen(false)} />}
    </div>
  </PopoverPanel>;
}
