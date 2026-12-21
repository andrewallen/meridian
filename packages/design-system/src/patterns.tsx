import { KeyValueList } from "./workspace-shell";
import { useNavigationMotion } from "./interaction";
export { statusTone, type MeridianTone } from "./primitives";
import { Action, statusTone, statusIcons, type MeridianTone } from "./primitives";
import { ActionMenu } from "./surfaces";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { type ReactNode, type Ref, useState, useEffect } from "react";
import {
  ExternalLink,
  ChevronRight,
  Folder,
  Eye,
  EyeOff,
  MoreHorizontal,
} from "lucide-react";
export function Shell({
  root,
  compact,
  navigation,
  bar,
  content,
  children,
  overlays,
}: {
  root: Ref<HTMLDivElement>;
  compact: boolean;
  navigation: ReactNode;
  bar: ReactNode;
  content: Ref<HTMLElement>;
  children: ReactNode;
  overlays: ReactNode;
}) {
  const rail = useNavigationMotion();
  return (
    <div className={"shell " + (compact ? "slim" : "")} ref={root}>
      {navigation && <aside ref={rail}>{navigation}</aside>}
      <div className="body">
        <div role="banner" className="bar">
          {bar}
        </div>
        <main ref={content}>{children}</main>
      </div>
      {overlays}
    </div>
  );
}
export function EntityLink({
  label,
  sub,
  onOpen,
  preview,
  icon = <Folder />,
}: {
  label: string;
  sub: string;
  icon?: ReactNode;
} & ({onOpen: () => void; preview?: never} | {preview: (button: React.ReactElement<React.ComponentProps<"button">>) => ReactNode; onOpen?: never})) {
  const trigger = (
    <Action className="entry" onClick={onOpen}>
      {icon}
      <span>
        {label}
        <small>{sub}</small>
      </span>
      <ChevronRight />
    </Action>
  );
  return preview ? preview(trigger) : trigger;
}
export function Status({
  tone,
  children,
  compact,
  quiet,
}: { children: ReactNode; quiet?: boolean } & (
  | { compact?: false; tone: MeridianTone | "warn" | "bad" }
  | { compact: true; tone: string }
)) {
  const severity = statusTone(tone);
  if (compact) {
    return (
      <span data-severity={severity} className={`status-dot ${tone}`}>
        <span className={`dot ${tone}`} aria-hidden="true" />
        {children}
      </span>
    );
  }
  const Icon = statusIcons[severity];
  return (
    <Badge variant="outline" data-quiet={quiet || undefined} data-severity={severity} className={"status " + severity}>
      <Icon aria-hidden="true" />
      {children}
    </Badge>
  );
}
export function Actions({
  title,
  actions,
}: {
  title: string;
  actions: { label: string; run: () => void }[];
}) {
  return (
    <ActionMenu
      label={"Actions for " + title}
      heading={title}
      trigger={
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="action-trigger"
        >
          <MoreHorizontal aria-hidden="true" />
        </Button>
      }
      items={actions.map(({ label, run }) => ({
        label,
        onSelect: run,
      }))}
    />
  );
}
export function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return <KeyValueList rows={rows} className="m-facts" />;
}
// Only an absolute https: address becomes a link; anything else stays text.
function secureHref(href: string) {
  try {
    return new URL(href).protocol === "https:" ? href : undefined;
  } catch {
    return undefined;
  }
}
export function About({
  version,
  meridian,
  environment,
  contract,
  project,
  children,
}: {
  version: string;
  meridian: string;
  environment: string;
  contract?: number;
  /** Consumer-supplied project block. Omit it to render no project links. */
  project?: {
    heading: string;
    note?: ReactNode;
    links: readonly { label: string; href: string }[];
  };
  children: ReactNode;
}) {
  const rows: [string, ReactNode][] = [
    ["Application version", version],
    ["Meridian design system", meridian],
    ["Environment", environment],
  ];
  if (contract !== undefined)
    rows.push(["Data interface", "Contract " + contract]);
  return (
    <section className="m-about" aria-label="Version information">
      <Facts rows={rows} />
      <p>{children}</p>
      {project && (
        <div className="m-project">
          <h3>{project.heading}</h3>
          {project.note && <p>{project.note}</p>}
          {project.links.map(({ label, href }) => {
            const safe = secureHref(href);
            return safe ? (
              <a key={label} href={safe} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">
                {label}<ExternalLink size={14} aria-hidden="true" />
              </a>
            ) : (
              <p key={label}>{label}</p>
            );
          })}
        </div>
      )}
    </section>
  );
}

export type Treatment = "show" | "alias" | "hide" | "temporary";
export function ProtectedField({
  value,
  alias,
  treatment = "hide",
}: {
  value: string;
  alias?: string;
  treatment?: Treatment;
}) {
  if (treatment === "show") return <>{value}</>;
  if (treatment === "alias" && alias) return <>{alias}</>;
  if (treatment === "temporary")
    return <TemporaryField key={value} value={value} />;
  return <span aria-label="Concealed">•••• •••</span>;
}

// Remount on a value change so a reveal cannot carry to a different value.
function TemporaryField({ value }: { value: string }) {
  const [reveal, set] = useState(false);
  useEffect(() => {
    if (!reveal) return;
    const hide = () => set(false),
      id = setTimeout(hide, 10000);
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("blur", hide);
    return () => {
      clearTimeout(id);
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("blur", hide);
    };
  }, [reveal]);
  return (
    <span className="m-reveal">
      <Action
        type="button"
        emphasis="text"
        onBlur={() => set(false)}
        onClick={() => set(!reveal)}
      >
        {reveal ? <EyeOff /> : <Eye />}
        {reveal ? "Hide" : "Show for 10s"}
        {reveal && (
          <svg className="m-reveal-timer" aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="10" cy="10" r="8" opacity="0.2" />
            <circle cx="10" cy="10" r="8" pathLength="1" strokeDasharray="1" transform="rotate(-90 10 10)" />
          </svg>
        )}
      </Action>
      <span aria-label={reveal ? undefined : "Concealed"}>{reveal ? value : "•••• •••"}</span>
    </span>
  );
}

export type GroupedListItemProps = {
  current?: boolean;
  id?: string;
  leading?: ReactNode;
  title: string;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  onSelect?: () => void;
  preview?: (button: React.ReactElement<React.ComponentProps<"button">>) => ReactNode;
};

export function GroupedListItem({
  current,
  leading,
  title,
  subtitle,
  trailing,
  onSelect,
  preview,
}: GroupedListItemProps) {
  const content = (
    <>
      <span className="m-group-row-title">{title}</span>
      {subtitle != null && <span className="m-group-row-sub">{subtitle}</span>}
    </>
  );
  const trigger = (
    <Button type="button" variant="ghost" size="sm" aria-current={current || undefined} className="m-group-row-main bg-transparent" onClick={onSelect}>
      {content}
    </Button>
  );
  return (
    <li className="m-group-row" data-leading={leading != null || undefined} data-current={current || undefined}>
      {leading}
      {preview ? preview(trigger) : onSelect ? trigger : (
        <span className="m-group-row-main">{content}</span>
      )}
      {preview && trailing == null && <ChevronRight size={16} aria-hidden="true" />}
      {trailing != null && (
        <span className="m-group-row-trail">{trailing}</span>
      )}
    </li>
  );
}

export function GroupedList({
  label,
  count,
  items,
  children,
}: {
  label: string;
  count?: number | string;
  items?: readonly GroupedListItemProps[];
  children?: ReactNode;
}) {
  return (
    <div>
      <div className="m-group-label">
        {label}
        {count != null && <span>{count}</span>}
      </div>
      <ul className="m-group-list" aria-label={label}>
        {items?.map((item, index) => (
          <GroupedListItem key={item.id ?? index} {...item} />
        ))}
        {children}
      </ul>
    </div>
  );
}
