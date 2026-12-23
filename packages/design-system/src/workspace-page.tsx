import { useLayoutEffect, useRef, useState, type ReactNode, type Ref, type UIEventHandler } from "react";
import { useConcealed } from "./portal";
import { ProportionalBar } from "./visuals";
import { Action } from "./primitives";

export type WorkspacePageProps = {
  title: string;
  scope?: ReactNode;
  /** A period selector or status alongside the heading. */
  context?: ReactNode;
  /** Reserve wide for working registers and comparisons. */
  width?: "default" | "wide";
  actions?: ReactNode;
  summary?: ReactNode;
  children?: ReactNode;
  id?: string;
  /** Preserve a page's local state between visits. Remove private children when masking. */
  active?: boolean;
  /** Optional destination for navigation back to the page heading. */
  headingId?: string;
  ref?: Ref<HTMLElement>;
  onScroll?: UIEventHandler<HTMLElement>;
};

/** The scrollable main landmark inside WorkspaceNavigation or RecordWorkspace. */
export function WorkspacePage({
  title, scope, context, width, actions, summary, children, id, headingId, ref, onScroll, active = true,
}: WorkspacePageProps) {
  return (
    <main
      className="m-workspace-main"
      id={id}
      hidden={!active}
      data-width={width}
      ref={ref}
      tabIndex={0}
      onScroll={onScroll}
    >
      <header
        className="m-context-heading m-page-heading"
        id={headingId}
        tabIndex={headingId ? -1 : undefined}
      >
        <div>
          {scope != null && <small>{scope}</small>}
          {context == null ? <h1>{title}</h1> : (
            <div className="m-heading-line"><h1>{title}</h1>{context}</div>
          )}
        </div>
        {actions && <div className="m-context-actions">{actions}</div>}
      </header>
      {typeof summary === "string" || typeof summary === "number" ? (
        <div className="m-page-summary"><p>{summary}</p></div>
      ) : summary}
      {children}
    </main>
  );
}

type Visit<Key> = { key: Key; top: number; origin?: WeakRef<HTMLElement>; fromRow?: boolean };

/** A register can replace its row with the narrow layout while the user reads a document. */
function returnToPage(root: HTMLElement, target: Visit<string>) {
  const source = target.origin?.deref();
  const visible = (el?: HTMLElement) => !!el && root.contains(el) &&
    !!el.getClientRects().length && !el.matches(":disabled, [inert] *");
  const selection = target.fromRow ? root.querySelector<HTMLElement>(
    '[data-register] [aria-current="true"] [data-record-preview]',
  ) : null;
  const control = visible(source) ? source : selection && visible(selection) ? selection : root;
  control?.focus({ preventScroll: true });
  if (control && control !== root) control.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
}

/**
 * Session-only navigation for a small set of named workspace pages.
 * Attach page(key) to each WorkspacePage and pass back to RecordWorkspace.
 * An application with its own router may supply its own history instead.
 */
export function usePageHistory<Key extends string>(names: Record<Key, string>, start: NoInfer<Key>) {
  const [current, setCurrent] = useState<Key>(start);
  const [trail, setTrail] = useState<Visit<Key>[]>([]);
  const pages = useRef(new Map<Key, HTMLElement>());
  const positions = useRef(new Map<Key, number>());
  const next = useRef<Visit<Key> | null>(null);
  const previous = trail.at(-1);

  function visit(target: Visit<Key>) {
    next.current = target;
    setCurrent(target.key);
  }
  function open(key: Key, origin?: HTMLElement | null) {
    if (!Object.hasOwn(names, key)) return;
    const page = pages.current.get(current);
    if (key === current) {
      page?.scrollTo({ top: 0, behavior: "instant" });
      page?.focus({ preventScroll: true });
      return;
    }
    const top = page?.scrollTop ?? 0;
    const source = origin ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    positions.current.set(current, top);
    setTrail(items => [...items.slice(-49), {
      key: current, top,
      origin: source && page?.contains(source) ? new WeakRef(source) : undefined,
      fromRow: !!source?.closest("[data-record-preview]"),
    }]);
    visit({ key, top: positions.current.get(key) ?? 0 });
  }
  function reset(key: Key = start) {
    positions.current.clear();
    setTrail([]);
    visit({ key, top: 0 });
  }
  const back = previous && {
    label: names[previous.key],
    onClick() {
      positions.current.set(current, pages.current.get(current)?.scrollTop ?? 0);
      setTrail(items => items.slice(0, -1));
      visit(previous);
    },
  };
  useLayoutEffect(() => {
    const target = next.current;
    if (!target || target.key !== current) return;
    next.current = null;
    const root = pages.current.get(current);
    if (!root) return;
    root.scrollTop = target.top;
    // The live section label can grow the phone header during this commit.
    // A return near the end of a document can be clamped to the earlier height.
    const clamped = root.scrollTop < target.top;
    returnToPage(root, target);
    if (!clamped && !target.fromRow) return;
    const initial = root.scrollTop;
    const focused = document.activeElement;
    const frame = requestAnimationFrame(() => {
      if (clamped && root.scrollTop === initial && document.activeElement === focused) {
        root.scrollTop = target.top;
        returnToPage(root, target);
      }
      // ResizeObserver may swap table and list after a hidden register returns.
      if (target.fromRow && (document.activeElement === document.body || document.activeElement === root))
        returnToPage(root, target);
    });
    return () => cancelAnimationFrame(frame);
  }, [current, trail]);
  function page(key: Key) {
    return {
      active: key === current,
      ref(node: HTMLElement | null) {
        if (node) pages.current.set(key, node);
        else pages.current.delete(key);
      },
    };
  }
  /** Keep a stateful page mounted only while a return to it is possible. */
  const inHistory = (key: Key) => key === current || trail.some(entry => entry.key === key);
  return { current, page, open, back, reset, inHistory };
}

/** Compact progress plus related, text-labelled statuses for a register. */
export function ProgressSummary({ label, value, maximum, children }: {
  label: string;
  value: number;
  maximum: number;
  children?: ReactNode;
}) {
  const concealed = useConcealed();
  if (concealed) return null;
  const comparable = Number.isFinite(maximum) && maximum > 0 &&
    Number.isFinite(value) && value >= 0 && value <= maximum;
  return (
    <div className="m-position">
      <div className="m-position-total">
        <strong>{label}</strong>
        {comparable && <>
          <ProportionalBar value={value} maximum={maximum} label={label} color="var(--accent)" />
          <span>{Math.round(value / maximum * 100)}%</span>
        </>}
      </div>
      {children && <div className="m-position-states">{children}</div>}
    </div>
  );
}

export function FormGroup({ title, children }: { title: string; children: ReactNode }) {
  return <div className="m-form-group"><h3>{title}</h3>{children}</div>;
}

/** The application owns the draft, validation and persistence. */
export function FormActions({
  dirty, saving = false, status, onReset, onDiscard, onSave, saveLabel = "Save changes", invalid = false, atDefaults = false,
}: {
  dirty: boolean;
  invalid?: boolean;
  atDefaults?: boolean;
  saveLabel?: ReactNode;
  saving?: boolean;
  status?: ReactNode;
  onReset?: () => void;
  onDiscard: () => void;
  onSave: () => void;
}) {
  return (
    <div className="m-action-footer">
      {onReset && <Action emphasis="text" disabled={saving || atDefaults} onClick={onReset}>Restore defaults</Action>}
      <div className="m-context-actions">
        <span role="status">{saving ? "Saving…" : status}</span>
        <Action emphasis="secondary" disabled={!dirty || saving} onClick={onDiscard}>Discard changes</Action>
        <Action emphasis="primary" disabled={!dirty || saving || invalid} onClick={onSave}>{saveLabel}</Action>
      </div>
    </div>
  );
}
