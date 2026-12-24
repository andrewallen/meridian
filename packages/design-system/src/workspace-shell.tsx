import {
  Fragment,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import { ArrowLeft, ChevronDown, ChevronRight, Eye, EyeOff, History, LayoutGrid, PanelLeft, Search, Star } from "lucide-react";
import { PinList, PinButton, type PinLink } from "./workspace-pins";
import { Action } from "./primitives";
import { useConcealed } from "./portal";
import { ActionMenu, BreadcrumbTrail, HelpTip } from "./surfaces";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./ui/collapsible";

export function BrandMark({
  className = "mark",
}: {
  kind?: string;
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 36 36"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      aria-hidden="true"
    >
      <circle cx="18" cy="18" r="15" />
      <ellipse cx="18" cy="18" rx="7" ry="15" />
      <path d="M18 3v30M3 18h30M5 10q13 6 26 0M5 26q13-6 26 0" />
    </svg>
  );
}

export type WorkspaceTone = "ok" | "warn" | "bad" | "";
export type WorkspaceSidebarItem<Id extends string = string> = {
  id: Id;
  label: string;
  icon: ReactNode;
  count?: string | number;
  countTone?: WorkspaceTone;
  title?: string;
  description?: string;
  dataView?: string;
  aliases?: string;
  /** One level of child destinations, each with its own canonical ID. */
  children?: readonly Omit<WorkspaceSidebarItem<Id>, "children" | "icon">[];
};
export type WorkspaceSidebarSection<Id extends string = string> = {
  title?: string;
  items: readonly WorkspaceSidebarItem<Id>[];
  /** Compact rail icon. Falls back to the first destination's icon. */
  icon?: ReactNode;
  /** Render a titled section header as a hairline-separated chevron disclosure row. */
  collapsible?: boolean;
  /** Controlled expansion state when `collapsible` is true. */
  expanded?: boolean;
  /** Initial expansion state when `collapsible` is true and uncontrolled (defaults to true). */
  defaultExpanded?: boolean;
  /** Called when a collapsible section header is toggled. */
  onExpandedChange?: (expanded: boolean) => void;
};
export type WorkspaceSidebarProps<Id extends string = string> = {
  label: string;
  identity?: {
    name: string;
    subtitle?: string;
    mark?: ReactNode;
    onClick?: () => void;
    title?: string;
  };
  sections: readonly WorkspaceSidebarSection<Id>[];
  /** Ordered shortcuts referencing the same IDs as the hierarchy. */
  pinned?: readonly Id[];
  /** Additional authorised saved views or records targeted by pinned IDs. */
  shortcuts?: readonly (PinLink<Id> & {
    /** Optional owning leaf. Its star manages the page and these shortcuts separately. */
    parentId?: Id;
  })[];
  /** An exact saved view or record within the current page. Never use display text as its ID. */
  currentShortcut?: Id;
  /** Accept the next order of the visible IDs. Return false to reject. Omit to keep a fixed order. */
  onReorderPins?: (ids: readonly Id[]) => boolean | void;
  /** Change on a permission or account switch to discard a draft and undo, even for identical IDs. */
  pinScope?: string | number;
  /** Commit changes directly through the grips, with no editor or undo action. */
  directPinOrder?: boolean;
  /** Set false to omit the global collapse action and keep individual disclosures. */
  sectionHeading?: boolean;
  onPin?: (id: Id, pinned: boolean) => void;
  /** Session visits, deliberately distinct from pinned destinations. */
  resume?: readonly { label: string; context?: string; onSelect: () => void }[];
  current: Id;
  onNavigate: (id: Id) => void;
  compact?: boolean;
  search?: SearchTriggerProps;
  /** When supplied, sections before `afterSection` (default 1) stay visible and the rest form a directory. */
  directoryToggle?: {
    expanded: boolean;
    onChange: (expanded: boolean) => void;
    showLabel?: string;
    hideLabel?: string;
    afterSection?: number;
    disclosure?: boolean;
  };
  footer?: ReactNode;
};

export function sidebarRoutes<Id extends string>(
  sections: readonly WorkspaceSidebarSection<Id>[],
) {
  return sections.flatMap(section => section.items.flatMap(item => [
    { section, item, parent: undefined },
    ...(item.children ?? []).map(child => ({
      section, item: { ...child, icon: null } as WorkspaceSidebarItem<Id>, parent: item,
    })),
  ]));
}

type Shortcuts<Id extends string> = Pick<WorkspaceSidebarProps<Id>,
  "label" | "sections" | "current" | "currentShortcut" | "onReorderPins" | "directPinOrder" | "pinScope" | "pinned" |
  "shortcuts" | "resume" | "onNavigate" | "onPin" | "compact">;

export function pinnedLinks<Id extends string>({ sections, pinned, shortcuts, label }: Shortcuts<Id>) {
  const routes = sidebarRoutes(sections);
  return [...new Set(pinned)].flatMap<PinLink<Id>>(id => {
    const destination = routes.find(route => route.item.id === id);
    if (!destination) return shortcuts?.find(link => link.id === id) ?? [];
    const { section, parent, item } = destination;
    const context = parent ? [section.title, parent.label].filter(Boolean).join(" › ") : section.title || label;
    return [{ id, label: item.label, kind: "page", context }];
  });
}

export function WorkspaceShortcuts<Id extends string>(props: Shortcuts<Id> & { fixed?: boolean; pageVisible?: boolean; onVisiblePin?: (id: Id | undefined) => void }) {
  const { onNavigate, onPin, resume, compact, currentShortcut, current, onReorderPins, fixed } = props;
  const links = pinnedLinks(props);
  const scope = JSON.stringify([useConcealed(),props.pinScope,props.directPinOrder]);
  return <>
    {!!links.length && <PinList key={scope} pageVisible={props.pageVisible} onVisiblePin={props.onVisiblePin} links={links} current={currentShortcut ?? current}
      onNavigate={onNavigate} onPin={onPin} onReorderPins={onReorderPins} directPinOrder={props.directPinOrder} compact={compact} fixed={fixed} />}
    {!!resume?.length && !compact && (
      <div role="group" aria-label="Resume" className="m-shortcuts">
        <div className="nav-section">Resume</div>
        {resume.map(({ label, context, onSelect }, index) => (
          <Action key={index} className="nav-btn"
            onClick={onSelect}>
            <span className="nav-label"><History size={16} />
              <span>{label}{context && <small> {context}</small>}</span>
            </span>
          </Action>
        ))}
      </div>
    )}
  </>;
}

type SidebarOptions<Id extends string> = WorkspaceSidebarProps<Id> & { atRoot?: boolean; showShortcuts?: boolean };

export function WorkspaceSidebar<Id extends string>(props: SidebarOptions<Id>) {
  return <SidebarDirectory {...props} />;
}

// Keep fixed pins outside the scroll container, while sharing a single
// disclosure state with the directory in both the dock and the drawer.
export function SidebarDirectory<Id extends string>({
  directory,
  sectionHeading = false,
  atRoot = false,
  showShortcuts = true,
  label,
  identity,
  sections,
  current,
  pinned,
  onPin,
  onReorderPins,
  directPinOrder,
  pinScope,
  currentShortcut,
  shortcuts,
  resume,
  onNavigate,
  compact = false,
  search,
  directoryToggle,
  footer,
}: SidebarOptions<Id> & { directory?: { before: ReactNode; index: ReactNode; close: () => void } }) {
  const nav = useRef<HTMLElement>(null);
  const [disclosures, setDisclosures] = useState<Record<string, boolean>>({});
  const [active, setActive] = useState(current);
  const [visiblePin, setVisiblePin] = useState<Id>();
  const [pinVisit, setPinVisit] = useState<{ id: Id; section: boolean; branch: boolean }>();
  const routes = sidebarRoutes(sections);
  const selected = routes.find(route => route.item.id === current);
  // Open only the current ancestry by default. A disclosure explored elsewhere
  // stays as the reader left it. A visited branch follows its default on exit.
  if (active !== current) {
    setActive(current);
    setPinVisit(undefined);
    if (selected) setDisclosures(prev => {
      const next = { ...prev };
      const sectionKey = "section:" + sections.indexOf(selected.section);
      const itemKey = "item:" + (selected.parent ?? selected.item).id;
      if (pinVisit?.id === current) {
        next[sectionKey] = pinVisit.section;
        if (selected.parent) next[itemKey] = pinVisit.branch;
      } else {
        delete next[sectionKey];
        delete next[itemKey];
      }
      return next;
    });
  }
  function toggle(key: string, open: boolean) {
    setDisclosures(prev => ({ ...prev, [key]: open }));
  }
  const expanded = directoryToggle?.expanded ?? true;
  const directoryStart = directoryToggle?.afterSection ?? 1;
  const directoryLabel = expanded
    ? (directoryToggle?.hideLabel ?? "Hide directory")
    : (directoryToggle?.showLabel ?? "All tools");
  const isSectionExpanded = (
    section: WorkspaceSidebarSection<Id>,
    index: number,
  ) => {
    if (!section.collapsible || !section.title) return true;
    if (section.expanded !== undefined) return section.expanded;
    return disclosures["section:" + index] ?? ((!atRoot && selected?.section === section) || (section.defaultExpanded ?? true));
  };
  const branchOpen = (item: WorkspaceSidebarItem<Id>) =>
    disclosures["item:" + item.id] ?? (selected?.parent === item || item.id === current);
  const selectedIndex = selected ? sections.indexOf(selected.section) : -1;
  const inDirectory = !!selected && (expanded || selectedIndex < directoryStart);
  const sectionVisible = !!selected && (compact || isSectionExpanded(selected.section, selectedIndex));
  const pageVisible = inDirectory && sectionVisible && (compact || !selected?.parent || branchOpen(selected.parent));
  const pinVisible = !!pinned?.includes(current) && (!currentShortcut || currentShortcut === current) &&
    (directory ? visiblePin === current : showShortcuts);
  function visitPin(id: Id) {
    const route = routes.find(entry => entry.item.id === id);
    if (route && id !== current) setPinVisit({
      id, section: isSectionExpanded(route.section, sections.indexOf(route.section)),
      branch: !!route.parent && branchOpen(route.parent),
    });
    onNavigate(id);
  }
  const pinProps = { label, sections, current, currentShortcut, pinned, onPin, onReorderPins,
    directPinOrder, pinScope, shortcuts, compact, pageVisible, onNavigate: visitPin };
  useLayoutEffect(() => {
    const el = nav.current?.closest<HTMLElement>(".m-nav-scroll") ?? nav.current;
    if (!el) return;
    // Only a new page or a resizing viewport should reveal the current page.
    // Expanding a different branch changes the tree height and must leave
    // the reader there, including when a tap does not focus its button.
    const reveal = () => {
      const active = nav.current?.querySelector<HTMLElement>(
        '.nav-btn[aria-current="page"]:not([data-pin])',
      );
      if (!active || !active.getClientRects().length || document.activeElement?.closest(".m-nav-index")) return;
      const box = el.getBoundingClientRect();
      const item = active.getBoundingClientRect();
      const top = item.top - box.top;
      const bottom = item.bottom - box.top;
      const inset = el === nav.current ? 0 : Math.min(32, el.clientHeight * .15);
      if (bottom <= el.clientHeight - inset && el.scrollTop < 8) return;
      if (top < inset) el.scrollTop += top - inset;
      else if (bottom > el.clientHeight - inset)
        el.scrollTop += bottom - (el.clientHeight - inset);
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(el);
    return () => observer.disconnect();
  }, [current, expanded, compact]);

  const railTip = (text: string, button: ReactElement) =>
    compact ? (
      <HelpTip side="right" label={text}>
        {button}
      </HelpTip>
    ) : (
      button
    );

  function button(item: WorkspaceSidebarItem<Id>) {
    const routeButton = railTip(item.label,
          <Action
            aria-label={compact ? item.label : undefined}
            title={item.title}
            onPointerEnter={(e) => {
              if (item.title || compact) return;
              const text = e.currentTarget.querySelector<HTMLElement>(".nav-label > span:last-child");
              e.currentTarget.title = text && text.scrollWidth > text.clientWidth ? item.label : "";
            }}
            aria-description={item.description}
            data-view={item.dataView}
            aria-current={current === item.id ? "page" : undefined}
            className={current === item.id ? "nav-btn active" : "nav-btn"}
            onClick={() => onNavigate(item.id)}
          >
            <span className="nav-btn-inner">
              <span className="nav-label">
                {item.icon && <span className="nav-ico" aria-hidden="true">{item.icon}</span>}
                <span>{item.label}</span>
              </span>
              {item.count != null && (
                <span className={`nav-count ${item.countTone ?? ""}`}>{item.count}</span>
              )}
            </span>
          </Action>
      );
    if (!onPin || compact || item.children?.length) return <Fragment key={item.id}>{routeButton}</Fragment>;
    const saved = !!pinned?.includes(item.id);
    const targets = shortcuts?.filter(link => link.parentId === item.id);
    if (!targets?.length) return <div className="m-branch" key={item.id}>
      {routeButton}
      <PinButton label={item.label} pinned={saved} onClick={() => onPin(item.id, !saved)} />
    </div>;

    const choices = [{ id: item.id, label: item.label }, ...targets];
    const selected = choices.filter(link => pinned?.includes(link.id));
    const summary = selected.map(link => link.label).join(", ");
    return <div className="m-branch" key={item.id}>
      {routeButton}
      <ActionMenu
        label={`Manage pins for ${item.label}${summary ? ". Pinned: " + summary : ""}`}
        heading={item.label}
        trigger={<Action className="m-pin-control" emphasis="icon"
          data-associated={selected.some(choice => choice.id !== item.id) || undefined}
          data-direct={saved || undefined}>
          <Star fill={selected.length ? "currentColor" : "none"} />
        </Action>}
        items={choices.map(link => {
          const active = !!pinned?.includes(link.id);
          return {
            label: (active ? "Unpin " : "Pin ") + link.label,
            onSelect: () => onPin(link.id, !active),
          };
        })}
      />
    </div>;
  }

  const identityContent = identity && (
    <>
      {identity.mark ?? <BrandMark />}
      <div className="m-sidebar-identity-text">
        <strong>{identity.name}</strong>
        {identity.subtitle && <small>{identity.subtitle}</small>}
      </div>
    </>
  );

  const tree = (
    <nav
      ref={nav}
      className="sidebar"
      aria-label={label}
      data-compact={compact}
    >
      {identity &&
        (identity.onClick ? (
          railTip(
            identity.title ?? identity.name,
            <Action
              className="m-sidebar-identity m-sidebar-identity-btn"
              onClick={identity.onClick}
              aria-label={compact ? identity.name : undefined}
              title={identity.title ?? identity.name}
            >
              {identityContent}
            </Action>,
          )
        ) : (
          <div className="m-sidebar-identity">{identityContent}</div>
        ))}
      {search &&
        railTip(search.label ?? search.title ?? "Search", <SearchTrigger {...search} />)}
      {showShortcuts && !directory && <WorkspaceShortcuts {...pinProps} resume={resume} />}
      {sectionHeading && sections.some(section => section.collapsible) && (
        <div className="m-section-heading">
          <span className="sr-only">Sections</span>
          {sections.some((section,i) => section.collapsible && isSectionExpanded(section,i) &&
            (section.expanded === undefined || section.onExpandedChange)) &&
            <Action aria-label="Collapse sections" onClick={() => {
              const next = { ...disclosures };
              sections.forEach((section,i) => {
                if (!section.collapsible || !isSectionExpanded(section,i)) return;
                if (section.expanded === undefined) next["section:" + i] = false;
                section.onExpandedChange?.(false);
              });
              setDisclosures(next);
              const first = nav.current?.querySelector<HTMLElement>(".m-section-disclosure");
              first?.focus({preventScroll:true});
              first?.scrollIntoView({block:"nearest"});
            }}>Collapse sections</Action>}
        </div>
      )}
      {sections.map((section, index) => (
        <Fragment key={section.title || index}>
          {index === directoryStart &&
            directoryToggle &&
            railTip(
              directoryLabel,
              <Action
                className={
                  directoryToggle.disclosure
                    ? "m-directory-toggle m-directory-disclosure"
                    : "btn m-directory-toggle"
                }
                data-current-group={!expanded && !pinVisible && selectedIndex >= directoryStart}
                aria-label={directoryLabel}
                title={directoryLabel}
                aria-expanded={expanded}
                onClick={() => directoryToggle.onChange(!expanded)}
              >
                {directoryToggle.disclosure && !compact ? (
                  <>
                    <span>{directoryLabel}</span>
                    {expanded ? (
                      <ChevronDown size={14} aria-hidden="true" />
                    ) : (
                      <ChevronRight size={14} aria-hidden="true" />
                    )}
                  </>
                ) : (
                  <>
                    <LayoutGrid size={15} />
                    <span>{directoryLabel}</span>
                  </>
                )}
              </Action>,
            )}
          {(index < directoryStart || expanded) &&
            (() => {
              const sectionOpen = isSectionExpanded(section, index);
              const navItems = section.items.map(item => {
                if (!item.children?.length) return button(item);
                if (compact) return [button(item), ...item.children.map(child =>
                  button({ ...child, icon: item.icon }))];
                const key = "item:" + item.id;
                const ancestor = selected?.parent === item;
                const open = branchOpen(item);
                const hint = (open ? "Collapse " : "Expand ") + item.label;
                return (
                  <Collapsible key={item.id} open={open} onOpenChange={value => toggle(key, value)}>
                    <div className="m-branch" data-current-group={ancestor && !open && !pinVisible && sectionVisible}>
                      {button(item)}
                      <HelpTip side="right" label={hint} delay={400}>
                        <CollapsibleTrigger className="m-branch-toggle" aria-label={hint}>
                          {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                        </CollapsibleTrigger>
                      </HelpTip>
                    </div>
                    <CollapsibleContent className="m-branch-items">
                      {item.children.map(child => button({ ...child, icon: null }))}
                    </CollapsibleContent>
                  </Collapsible>
                );
              });
              if (section.title && section.collapsible && !compact) {
                return (
                  <Collapsible
                    open={sectionOpen}
                    onOpenChange={(next) => {
                      if (section.expanded === undefined) {
                        toggle("section:" + index, next);
                      }
                      section.onExpandedChange?.(next);
                    }}
                  >
                    <CollapsibleTrigger
                      className="m-section-disclosure"
                      data-current-group={
                        !sectionOpen && !pinVisible &&
                        selected?.section === section
                      }
                      title={section.title}
                    >
                      {section.icon}
                      <span>{section.title}</span>
                      {sectionOpen ? (
                        <ChevronDown size={14} aria-hidden="true" />
                      ) : (
                        <ChevronRight size={14} aria-hidden="true" />
                      )}
                    </CollapsibleTrigger>
                    <CollapsibleContent className="m-section-items">{navItems}</CollapsibleContent>
                  </Collapsible>
                );
              }
              return (
                <>
                  {section.title && <div className="nav-section">{section.title}</div>}
                  {navItems}
                </>
              );
            })()}
        </Fragment>
      ))}
      {footer}
    </nav>
  );
  if (!directory) return tree;
  return <div className="m-nav-directory">
    <WorkspaceShortcuts {...pinProps} fixed onVisiblePin={setVisiblePin} />
    <div className="m-nav-scroll" onClick={event => {
      if ((event.target as Element).closest(".m-nav-pin button, .m-nav-index button, .m-shortcuts .nav-btn")) directory.close();
    }}>
      {directory.before}
      {!!resume?.length && <WorkspaceShortcuts {...pinProps} pinned={undefined} resume={resume} />}
      {tree}
      {directory.index}
    </div>
  </div>;
}

export type SearchTriggerProps = {
  onClick: () => void;
  label?: string;
  shortcut?: string;
  title?: string;
  "aria-keyshortcuts"?: string;
};
export function SearchTrigger({
  label = "Jump or search…",
  shortcut,
  title = label,
  "aria-keyshortcuts": keys,
  onClick,
  // Forward the compact rail tooltip's ref and event handlers to its button.
  ...triggerProps
}: SearchTriggerProps) {
  return (
    <Action
      {...triggerProps}
      className="cmd-trigger"
      aria-keyshortcuts={keys}
      onClick={onClick}
      title={title}
    >
      <span className="cmd-trigger-left">
        <Search size={15} />
        <span>{label}</span>
      </span>
      {shortcut && <span className="kbd">{shortcut}</span>}
    </Action>
  );
}

export type PrivacyToggleProps = {
  iconOnly?: boolean;
  id?: string;
  masked: boolean;
  disabledLabel?: string;
  onClick: () => void;
  title?: string;
  "aria-description"?: string;
  "aria-keyshortcuts"?: string;
};
export function PrivacyToggle({
  iconOnly,
  masked,
  disabledLabel,
  onClick,
  id,
  title,
  "aria-description": description,
  "aria-keyshortcuts": keys,
}: PrivacyToggleProps) {
  const state = disabledLabel ?? (masked ? "Privacy on" : "Details visible");
  const action = masked ? "Reveal details" : "Hide details";
  if (iconOnly) {
    const label = disabledLabel ?? title ?? action;
    return (
      <HelpTip label={keys ? label + " (" + keys + ")" : label} delay={400}>
        <Action id={id} emphasis="icon" disabled={disabledLabel != null}
          aria-label={label} aria-pressed={masked} aria-keyshortcuts={keys}
          aria-description={description} onClick={onClick}>
          {masked ? <EyeOff /> : <Eye />}
        </Action>
      </HelpTip>
    );
  }
  return (
    <Action
      id={id}
      disabled={disabledLabel != null}
      aria-label={disabledLabel ?? `${state} ${action}`}
      aria-pressed={masked}
      className={masked ? "privacy-btn masked" : "privacy-btn"}
      onClick={onClick}
      aria-keyshortcuts={keys}
      aria-description={description}
      title={title ?? disabledLabel ?? action}
    >
      <span className="privacy-left">
        {masked ? <EyeOff size={13} /> : <Eye size={13} />}
        <span>{state}</span>
      </span>
      {" "}
      {disabledLabel == null && (
        <span className="privacy-pill">{action}</span>
      )}
    </Action>
  );
}

export type WorkspaceToolbarBack = {
  label: string;
  title?: string;
  onClick: () => void;
};

export type WorkspaceToolbarProps = {
  compact: boolean;
  toggleRef?: Ref<HTMLButtonElement>;
  onToggle: () => void;
  back?: WorkspaceToolbarBack;
  breadcrumbs: ComponentProps<typeof BreadcrumbTrail>["items"];
  search?: SearchTriggerProps;
  privacy?: PrivacyToggleProps;
  extra?: ReactNode;
  actions?: ReactNode;
};
export function WorkspaceToolbar({
  compact,
  toggleRef,
  onToggle,
  back,
  breadcrumbs,
  search,
  privacy,
  extra,
  actions,
}: WorkspaceToolbarProps) {
  return (
    <>
      <HelpTip label="Toggle navigation (⌘/Ctrl B)" delay={400}>
        <Action
          className="m-icon-only"
          ref={toggleRef}
          aria-label="Toggle navigation"
          aria-expanded={!compact}
          onClick={onToggle}
        >
          <PanelLeft size={17} />
        </Action>
      </HelpTip>
      {back && (
        <Action
          className="btn m-back-btn"
          aria-label={`Back to ${back.label}`}
          title={back.title ?? `Back to ${back.label}`}
          onClick={back.onClick}
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span className="m-back-label">{back.label}</span>
        </Action>
      )}
      <BreadcrumbTrail items={breadcrumbs} />
      {(search || privacy || extra != null || actions != null) && (
        <div className="m-tools">
          {search && <SearchTrigger {...search} />}
          {privacy && <PrivacyToggle {...privacy} />}
          {extra}
          {actions}
        </div>
      )}
    </>
  );
}

export type KeyValueRow =
  | { key: ReactNode; value: ReactNode; id?: string }
  | [ReactNode, ReactNode];
export type KeyValueListProps = {
  rows: readonly KeyValueRow[];
  className?: string;
};
export function KeyValueList({ rows, className }: KeyValueListProps) {
  return (
    <dl className={["m-key-values", className].filter(Boolean).join(" ")}>
      {rows.map((row, index) => {
        const { key, value, id } = Array.isArray(row)
          ? { key: row[0], value: row[1], id: undefined }
          : row;
        return (
          <div key={id ?? index} className="kv-row">
            <dt className="kv-k">{key}</dt>
            <dd className="kv-v">{value}</dd>
          </div>
        );
      })}
    </dl>
  );
}

export type WorkspaceGridProps = {
  columns?: 2 | 4;
  variant?: "default" | "equal" | "overview-pair";
  children: ReactNode;
};
export function WorkspaceGrid({
  columns = 2,
  variant = "default",
  children,
}: WorkspaceGridProps) {
  const layouts = {
    default: "grid-2",
    equal: "grid-2 equal",
    "overview-pair": "overview-pair",
  };
  return (
    <div className={columns === 4 ? "grid-4" : layouts[variant]}>
      {children}
    </div>
  );
}
