import { version as packageVersion } from "../package.json";
import { ExternalLink as GovernedExternalLink } from "./document";
import { KeyValueList } from "./workspace-shell";
export { statusTone, type MeridianTone } from "./primitives";
import { Action, statusTone, statusIcons, type MeridianTone } from "./primitives";
import { ActionMenu } from "./surfaces";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { useConcealed } from "./portal";
import { type ReactNode, createContext, useContext, useState, useEffect, useId, useRef, useLayoutEffect } from "react";
import {
  ChevronRight,
  Folder,
  Eye,
  EyeOff,
  MoreHorizontal,
} from "lucide-react";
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
export function About({
  version,
  meridian = packageVersion,
  environment,
  contract,
  project,
  children,
}: {
  version: string;
  /** Defaults to the version of the installed Meridian package. */
  meridian?: string;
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
      <KeyValueList rows={rows} className="m-facts" />
      <p>{children}</p>
      {project && (
        <div className="m-project">
          <h3>{project.heading}</h3>
          {project.note && <p>{project.note}</p>}
          {project.links.map(({ label, href }) => (
            <GovernedExternalLink key={label} href={href} concealed={false}>
              {label}
            </GovernedExternalLink>
          ))}
        </div>
      )}
    </section>
  );
}

// Scope changes revoke even an equal temporary value on a retained page.
export const RecordScope = createContext("");
export type Treatment = "show" | "alias" | "hide" | "temporary";
export function ProtectedField({
  value,
  alias,
  treatment = "hide",
  recordKey,
}: {
  value: string;
  alias?: string;
  treatment?: Treatment;
  /** Supply when a retained field can move between records in one scope. */
  recordKey?: string;
}) {
  const concealed = useConcealed();
  const scope = useContext(RecordScope);
  if (treatment === "show") return <>{value}</>;
  if (treatment === "alias" && alias) return <>{alias}</>;
  if (treatment === "temporary" && !concealed)
    return <TemporaryField key={JSON.stringify([scope, recordKey, value])} value={value} />;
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

/** Short, ordered tasks. Only the selected evidence is mounted. The host
 * supplies the priority and selection, including any safe fallback. */
export function DecisionList<Id extends string>({ label, items, selected, onSelect }: {
  label: string;
  items: readonly {
    id: Id;
    label: string;
    when?: string;
    context?: string;
    state?: string;
    tone?: MeridianTone;
    title: string;
    detail: ReactNode;
    action?: ReactNode;
  }[];
  selected: Id;
  onSelect: (id: Id) => void;
}) {
  const prefix = useId();
  const hidden = useConcealed();
  const pending = useRef<Id | null>(null);
  const active = useRef<HTMLLIElement>(null);
  useLayoutEffect(() => {
    if (pending.current === selected && active.current) {
      const row = active.current;
      const height = row.closest("main")?.clientHeight ?? window.innerHeight;
      row.scrollIntoView({ block: row.offsetHeight > height ? "start" : "nearest" });
    }
    pending.current = null;
  }, [selected, hidden]);
  if (hidden) return <p role="status">Decisions hidden</p>;
  return <section className="m-decisions">
    <h2>{label}</h2>
    <ul aria-label={label}>
      {items.map((item, index) => {
        const open = selected === item.id;
        const id = prefix + "-" + index;
        return <li key={item.id} ref={open ? active : null} data-selected={open}>
          <Action className="m-decision" aria-label={item.label} aria-pressed={open}
            aria-description={[item.when, item.context, item.state].filter(Boolean).join(", ")}
            aria-controls={open ? id : undefined}
            onClick={() => {
              if (!open) pending.current = item.id;
              onSelect(item.id);
            }}>
            {item.when && <span>{item.when}</span>}
            <strong>{item.label}</strong>
            {item.context && <span>{item.context}</span>}
            {item.state && <Status tone={item.tone ?? "neutral"}>{item.state}</Status>}
          </Action>
          {open && <div id={id} className="m-decision-detail">
            <div>
              <h2>{item.title}</h2>
              <div>{item.detail}</div>
            </div>
            {item.action}
          </div>}
        </li>;
      })}
    </ul>
  </section>;
}
