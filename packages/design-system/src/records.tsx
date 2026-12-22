import {
  cloneElement,
  createContext,
  useCallback,
  useContext,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useState,
  useRef,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from "react";
import { ChevronRight } from "lucide-react";
import { DetailSummary, Modal, type TrendPoint } from "./components";
import { Action, HelpTip, OverlayActions } from "./primitives";
import { PopoverPanel } from "./surfaces";
import { WorkspaceNavigation } from "./workspace-navigation";
import { RecordScope } from "./patterns";
import { consumePendingFocusOrigin, useConcealed } from "./portal";
import { measureOrigin, type Unfold } from "./interaction";

export type RecordItem = {
  id: string;
  title: string;
  context: ReactNode;
  value: ReactNode;
  status?: ReactNode;
  source?: ReactNode;
  details: ReactNode;
  /** Explicit destinations or actions available even in the short preview. */
  actions?: ReactNode;
  /** Additional context for both the anchored and inline preview. */
  summary?: ReactNode;
  wide?: boolean;
};

// A register can move between list, partial and full table presentations.
// Row and table identity survive replacement of the physical button.
type RegisterOrigin = { id: string; row: string; inline: boolean };
export const RegisterOriginContext = createContext<RegisterOrigin | undefined>(undefined);

type Mode = "preview" | "dialog" | "inspector";
type Selection = {
  record: RecordItem;
  origin: HTMLElement | null;
  mode: Mode;
  trigger?: string;
  unfold?: Unfold;
  register?: RegisterOrigin;
};
type Controller = {
  current?: Selection;
  compact: boolean;
  dockable: boolean;
  show: (
    record: RecordItem,
    mode: Mode,
    origin?: HTMLElement | null,
    trigger?: string,
    /** The surface being replaced and the live mark to return to. */
    motion?: { surface?: Element | null; mark?: () => Element | null | undefined; register?: RegisterOrigin },
  ) => void;
  close: (trigger?: string) => void;
};
export const Records = createContext<(Controller & {
  rebind: (id: string, row: string, button: HTMLElement) => void;
  release: (id: string) => void;
}) | null>(null);

export function useRecords(): Controller {
  const records = useContext(Records);
  if (!records) throw new Error("Record actions require a RecordWorkspace");
  return records;
}

function Summary({ item, brief }: { item: RecordItem; brief?: boolean }) {
  return (
    <DetailSummary
      key={item.id}
      context={item.context}
      value={item.value}
      status={item.status}
      source={item.source}
    >
      {brief ? item.summary : item.details}
      {item.actions && <div className="m-context-actions">{item.actions}</div>}
    </DetailSummary>
  );
}

const small = "(max-width: 520px), (max-height: 460px)";
const mobile = "(width < 960px)";
export function RecordWorkspace<Id extends string>({
  scope,
  children,
  ...props
}: Omit<ComponentProps<typeof WorkspaceNavigation<Id>>, "inspector"> & {
  scope: string;
}) {
  const inherited = useConcealed();
  const masked = inherited || !!props.privacy?.masked;
  const [selection, set] = useState<(Selection & { scope: string; masked: boolean })>();
  // Withhold stale evidence in the render that changes disclosure or scope.
  const current = selection?.scope === scope && selection.masked === masked ? selection : undefined;
  const [compact, resize] = useState(() => matchMedia(small).matches);
  const [dockable, dock] = useState(() => !matchMedia(mobile).matches);
  useLayoutEffect(() => {
    if (selection && !current) {
      set(undefined);
      if (selection.scope === scope && selection.mode !== "preview")
        selection.origin?.focus({ preventScroll: true });
    }
  }, [current, selection, scope]);
  useLayoutEffect(() => {
    const narrow = matchMedia(small),
      phone = matchMedia(mobile);
    const change = () => {
      resize(narrow.matches);
      dock(!phone.matches);
      // WorkspaceNavigation moves the requested inspector out of flow and
      // restores it when space returns. Register previews adapt in place.
      set((prev) => prev?.mode === "preview" && !prev.register ? undefined : prev);
    };
    for (const query of [narrow, phone])
      query.addEventListener("change", change);
    return () => {
      for (const query of [narrow, phone])
        query.removeEventListener("change", change);
    };
  }, []);
  // Stable, so previews can release themselves from effects.
  const close = useCallback((trigger?: string) => {
    set((prev) => (!trigger || prev?.trigger === trigger ? undefined : prev));
  }, []);
  const rebind = useCallback((id: string, row: string, button: HTMLElement) => {
    set(prev => prev?.register?.id === id && prev.register.row === row && prev.origin !== button
      ? { ...prev, origin: button } : prev);
  }, []);
  const release = useCallback((id: string) => {
    set(prev => prev?.register?.id === id ? undefined : prev);
  }, []);
  function show(
    record: RecordItem,
    mode: Mode,
    origin = consumePendingFocusOrigin() ??
      (document.activeElement as HTMLElement | null),
    trigger?: string,
    motion?: Parameters<Controller["show"]>[4],
  ) {
    const register = motion?.register ?? (origin && current?.origin === origin ? current.register : undefined);
    if (mode === "preview" && current?.mode === "inspector") mode = "inspector";
    if ((mode === "preview" && compact && !register?.inline) || (mode === "inspector" && !dockable))
      mode = "dialog";
    const back = () => motion?.mark?.() ?? origin;
    // Measure before focus or React can move the surface being replaced.
    const instant = !!document.activeElement?.matches(":focus-visible");
    const from = mode === "dialog"
      ? measureOrigin(motion?.surface) ?? measureOrigin(back())
      : mode === "inspector" && !instant ? measureOrigin(motion?.surface) : undefined;
    if (mode === "dialog") origin?.focus({ preventScroll: true });
    set({
      scope, masked, register,
      unfold: { from, back, instant },
      record,
      origin,
      mode,
      trigger: mode === "preview" ? trigger : undefined,
    });
  }
  const inspector =
    current?.mode === "inspector"
      ? {
          id: current.record.id,
          title: current.record.title,
          body: <Summary item={current.record} />,
          origin: current.origin,
          close: () => close(),
          from: current.unfold?.from,
          onExpand: (surface: HTMLElement | null) =>
            show(current.record, "dialog", current.origin, undefined,
              { surface, mark: current.unfold?.back }),
        }
      : undefined;
  return (
    <Records.Provider value={{ current, show, close, compact, dockable, rebind, release }}>
      <RecordScope.Provider value={scope}>
        <WorkspaceNavigation<Id> {...props} inspector={inspector}>
          {children}
          {current?.mode === "dialog" && (
            <Modal
              key={current.record.id}
              unfold={current.unfold}
              allowBackground={!compact}
              title={current.record.title}
              wide={current.record.wide}
              close={() => {
                close();
                // A resize may have replaced the button that opened the dialog.
                queueMicrotask(() => {
                  if (document.activeElement === document.body)
                    current.origin?.focus({ preventScroll: true });
                });
              }}
              onInspect={
                dockable
                  ? (surface) => show(current.record, "inspector", current.origin, undefined,
                      { surface, mark: current.unfold?.back })
                  : undefined
              }
            >
              <Summary item={current.record} />
            </Modal>
          )}
        </WorkspaceNavigation>
      </RecordScope.Provider>
    </Records.Provider>
  );
}

/** Rendered immediately after the owning row, never in a second overlay. */
export function InlineRecord({ children }: { children: ReactNode }) {
  const { current, close, show, dockable } = useRecords();
  if (current?.mode !== "preview") return null;
  const { record, origin } = current;
  function dismiss() {
    close();
    origin?.focus({ preventScroll: true });
  }
  return (
    <div className="m-inline-record" role="region" aria-label={record.title}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || event.defaultPrevented) return;
        event.stopPropagation();
        dismiss();
      }}>
      <OverlayActions close={dismiss}
        onExpand={() => show(record, "dialog", origin)}
        onInspect={dockable ? () => show(record, "inspector", origin) : undefined}
      />
      {children}
      {record.summary != null || record.actions ? (
        <>
          {record.summary != null && <div className="m-register-summary">{record.summary}</div>}
          {record.actions && <div className="m-context-actions">{record.actions}</div>}
        </>
      ) : <Summary item={record} brief />}
    </div>
  );
}

export function RecordPreview({
  record,
  action,
  icon,
  label,
  onSelect,
  point,
}: {
  point?: TrendPoint;
  record: RecordItem;
  action?: ReactElement<ComponentProps<"button">>;
  icon?: ReactNode;
  label?: string;
  onSelect?: (origin: HTMLElement | null) => void;
}) {
  const { current, compact, dockable, show, close } = useRecords();
  const { rebind } = useContext(Records)!;
  const register = useContext(RegisterOriginContext);
  const id = useId();
  const token = register ? JSON.stringify([register.id, register.row]) : id;
  const concealed = useConcealed();
  const trigger = useRef<HTMLButtonElement>(null);
  const origin = point?.origin ?? trigger;
  const expanding = useRef(false);
  const open = current?.trigger === token && current.record.id === record.id;
  const previous = useRef<{ masked: boolean; origin: HTMLElement | null }>(undefined);
  useLayoutEffect(() => {
    // A narrower PrivacyScope can change independently of the workspace.
    const prior = previous.current;
    if (prior && prior.masked !== concealed && current?.origin === prior.origin) close();
    previous.current = { masked: concealed, origin: origin.current };
  }, [concealed, current, origin, close]);
  const previewChange = point?.onPreviewChange;
  useLayoutEffect(() => {
    if (!open || !previewChange) return;
    previewChange(true);
    return () => previewChange(false);
  }, [open, previewChange]);
  useImperativeHandle(point?.control, () => ({ open, select }));
  // Tables release their own previews, allowing a new button after reflow.
  const inRegister = !!register;
  useLayoutEffect(() => {
    if (!inRegister) return () => close(token);
  }, [close, token, inRegister]);
  useLayoutEffect(() => {
    if (register && current?.register?.id === register.id && current.register.row === register.row &&
        trigger.current && trigger.current !== current.origin) {
      rebind(register.id, register.row, trigger.current);
      if (document.activeElement === document.body && current.mode === "preview")
        trigger.current.focus({ preventScroll: true });
    }
  }, [current, register, rebind]);
  // A changing chart point must never silently replace an open preview.
  useLayoutEffect(() => {
    if (current?.trigger === token && !open) close(token);
  }, [close, open, token, current?.trigger]);
  const mark = () => point?.anchor.current ?? origin.current;
  function select() {
    expanding.current = false;
    onSelect?.(origin.current);
    show(record, "preview", origin.current, token, { mark, register });
  }
  const hint = icon ? label ?? record.title : undefined;
  const button = point ? undefined : cloneElement(
    action ?? (icon ? <Action emphasis="icon" aria-label={hint}>{icon}</Action> : (
      <Action data-record-preview={label ? undefined : true} emphasis={label ? "secondary" : "text"}>
        {label ?? record.title}
        {!label && <ChevronRight aria-hidden="true" />}
      </Action>
    )),
    register?.inline ? {
      ref: trigger, "aria-expanded": open,
      onClick: () => open ? close(token) : select(),
      onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => {
        if (open && event.key === "Escape") {
          event.stopPropagation();
          close(token);
        }
      },
    } : { ref: trigger, onClick: compact ? select : undefined },
  );
  if (compact || register?.inline) return button && hint ? <HelpTip label={hint} delay={400}>{button}</HelpTip> : button ?? null;
  return (
    <PopoverPanel
      // Each mark has its own position. Retire the positioner with the record,
      // even when the previous popover is still animating out.
      key={JSON.stringify([record.id, concealed])}
      trigger={button}
      triggerHint={hint}
      anchor={point ? () => ({
        contextElement: point.origin.current ?? undefined,
        // Read the live marker even when a layout change redraws the SVG.
        getBoundingClientRect: () => point.anchor.current?.getBoundingClientRect()
          ?? point.origin.current!.getBoundingClientRect(),
      }) : undefined}
      title={record.title}
      closable
      open={open}
      finalFocus={expanding.current ? false : point?.origin ?? true}
      onOpenChange={(next) => (next ? select() : close(token))}
      onExpand={(surface) => {
        expanding.current = true;
        show(record, "dialog", origin.current, undefined, { surface, mark, register });
      }}
      onInspect={
        dockable ? (surface) => show(record, "inspector", origin.current, undefined, { surface, mark, register }) : undefined
      }
    >
      <Summary item={record} brief />
    </PopoverPanel>
  );
}
