import {
  Fragment,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import { ArrowLeft, ChevronDown, ChevronRight, Eye, EyeOff, LayoutGrid, PanelLeft, Search } from "lucide-react";
import { Action, statusTone } from "./primitives";
import { BreadcrumbTrail, HelpTip } from "./surfaces";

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
};
export type WorkspaceSidebarSection<Id extends string = string> = {
  title?: string;
  items: readonly WorkspaceSidebarItem<Id>[];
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

export function WorkspaceSidebar<Id extends string>({
  label,
  identity,
  sections,
  current,
  onNavigate,
  compact = false,
  search,
  directoryToggle,
  footer,
}: WorkspaceSidebarProps<Id>) {
  const nav = useRef<HTMLElement>(null);
  const [sectionState, setSectionState] = useState<Record<string, boolean>>({});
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
    const key = section.title || String(index);
    return sectionState[key] ?? (section.defaultExpanded ?? true);
  };
  const toggleSection = (
    section: WorkspaceSidebarSection<Id>,
    index: number,
  ) => {
    const next = !isSectionExpanded(section, index);
    if (section.expanded === undefined) {
      const key = section.title || String(index);
      setSectionState((prev) => ({ ...prev, [key]: next }));
    }
    section.onExpandedChange?.(next);
  };
  const sectionExpansionKey = sections
    .map((section, index) => (isSectionExpanded(section, index) ? "1" : "0"))
    .join("");
  useLayoutEffect(() => {
    const el = nav.current?.closest<HTMLElement>(".m-nav-scroll") ?? nav.current;
    const active = nav.current?.querySelector<HTMLElement>(
      'button[aria-current="page"]',
    );
    if (!el || !active) return;
    // Scroll only the navigation pane, leaving the workspace's position intact.
    const reveal = () => {
      const top =
        active.getBoundingClientRect().top - el.getBoundingClientRect().top;
      const inset = el === nav.current ? 0 : 32;
      if (top < inset || top + active.offsetHeight > el.clientHeight - inset)
        el.scrollTop += top - el.clientHeight / 2;
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(el);
    return () => observer.disconnect();
  }, [current, expanded, compact, sectionExpansionKey]);

  const railTip = (text: string, button: ReactElement) =>
    compact ? (
      <HelpTip side="right" label={text}>
        {button}
      </HelpTip>
    ) : (
      button
    );

  const identityContent = identity && (
    <>
      {identity.mark ?? <BrandMark />}
      <div className="m-sidebar-identity-text">
        <strong>{identity.name}</strong>
        {identity.subtitle && <small>{identity.subtitle}</small>}
      </div>
    </>
  );

  return (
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
                data-current-group={!expanded && sections.slice(directoryStart).some(s => s.items.some(item => item.id === current))}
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
              return (
                <>
                  {section.title &&
                    (section.collapsible ? (
                      <Action
                        className="m-section-disclosure"
                        data-current-group={!sectionOpen && section.items.some(item => item.id === current)}
                        aria-expanded={sectionOpen}
                        title={section.title}
                        onClick={() => toggleSection(section, index)}
                      >
                        <span>{section.title}</span>
                        {sectionOpen ? (
                          <ChevronDown size={14} aria-hidden="true" />
                        ) : (
                          <ChevronRight size={14} aria-hidden="true" />
                        )}
                      </Action>
                    ) : (
                      <div className="nav-section">{section.title}</div>
                    ))}
                  {(compact || sectionOpen) &&
                    section.items.map((item) => (
                      <Fragment key={item.id}>
                        {railTip(
                          item.label,
                          <Action
                            aria-label={compact ? item.label : undefined}
                            title={item.title}
                            onPointerEnter={(e) => {
                              if (item.title || compact) return;
                              const text=e.currentTarget.querySelector<HTMLElement>(".nav-label > span:last-child");
                              e.currentTarget.title=text && text.scrollWidth>text.clientWidth ? item.label : "";
                            }}
                            aria-description={item.description}
                            data-view={item.dataView}
                            aria-current={
                              current === item.id ? "page" : undefined
                            }
                            className={
                              current === item.id ? "nav-btn active" : "nav-btn"
                            }
                            onClick={() => onNavigate(item.id)}
                          >
                            <span className="nav-btn-inner">
                              <span className="nav-label">
                                <span className="nav-ico" aria-hidden="true">
                                  {item.icon}
                                </span>
                                <span>{item.label}</span>
                              </span>
                              {item.count != null && (
                                <span
                                  className={`nav-count ${item.countTone ?? ""}`}
                                >
                                  {item.count}
                                </span>
                              )}
                            </span>
                          </Action>,
                        )}
                      </Fragment>
                    ))}
                </>
              );
            })()}
        </Fragment>
      ))}
      {footer}
    </nav>
  );
}

export type WorkspaceSidebarFooterProps = {
  status?: {
    label: ReactNode;
    tone: WorkspaceTone;
    detail?: ReactNode;
    title?: string;
    onClick: () => void;
  };
  meta?: ReactNode;
  actions?: ReactNode;
};
export function WorkspaceSidebarFooter({
  status,
  meta,
  actions,
}: WorkspaceSidebarFooterProps) {
  return (
    <div className="sidebar-foot">
      {status && (
        <Action
          className="build-status"
          onClick={status.onClick}
          title={status.title}
        >
          <span>
            <span
              data-severity={statusTone(status.tone)}
              className={`dot ${status.tone}`}
              aria-hidden="true"
            />
            {status.label}
          </span>
          {status.detail != null && <small>{status.detail}</small>}
        </Action>
      )}
      {meta != null && <div className="foot-meta">{meta}</div>}
      {actions != null && <div className="foot-row">{actions}</div>}
    </div>
  );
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

export function InspectorBody({ children }: { children: ReactNode }) {
  return <div className="drawer-body">{children}</div>;
}

export type SourceReferenceProps = { label?: ReactNode; children: ReactNode };
export function SourceReference({
  label = "Source file",
  children,
}: SourceReferenceProps) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id}>
      <div id={id} className="m-source-label">
        {label}
      </div>
      <div className="source-box">{children}</div>
    </div>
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

export type WorkspaceMainProps = {
  id?: string;
  tabIndex?: number;
  children: ReactNode;
};
export function WorkspaceMain({ children, id, tabIndex }: WorkspaceMainProps) {
  return (
    <div className="main-area" id={id} tabIndex={tabIndex}>
      {children}
    </div>
  );
}

export function WorkspaceComposition({
  variant = "single",
  main,
  aside,
  className,
}: {
  variant?: "single" | "lead-aside" | "analysis" | "reading" | "comparison";
  main: ReactNode;
  aside?: ReactNode;
  className?: string;
}) {
  return (
    <div
      data-aside={aside != null}
      className={`m-comp m-comp-${variant}${className ? " " + className : ""}`}
    >
      <div className="m-comp-main">{main}</div>
      {aside != null && <div className="m-comp-aside">{aside}</div>}
    </div>
  );
}

export function InspectorHeader({
  kind,
  title,
  id,
  status,
  value,
  meta,
  actions,
}: {
  kind?: string;
  title: string;
  id?: string;
  status?: ReactNode;
  value?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="m-inspector-head">
      {(kind || id) && (
        <div className="m-inspector-kicker">
          {[kind, id].filter(Boolean).join(" · ")}
        </div>
      )}
      <h2>{title}</h2>
      {value != null && <div className="m-inspector-value">{value}</div>}
      {(status != null || meta != null) && (
        <div className="m-inspector-meta">
          {status}
          {meta}
        </div>
      )}
      {actions}
    </div>
  );
}
