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
import { Action, HelpTip } from "./primitives";
import { PopoverPanel } from "./surfaces";
import { WorkspaceNavigation } from "./workspace-navigation";
import { consumePendingFocusOrigin } from "./portal";
import { measureOrigin, type Unfold } from "./interaction";

export type RecordItem = {
  id: string;
  title: string;
  context: ReactNode;
  value: ReactNode;
  status?: ReactNode;
  source?: ReactNode;
  details: ReactNode;
  wide?: boolean;
};

type Mode = "preview" | "dialog" | "inspector";
type Selection = {
  record: RecordItem;
  origin: HTMLElement | null;
  mode: Mode;
  trigger?: string;
  unfold?: Unfold;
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
    motion?: { surface?: Element | null; mark?: () => Element | null | undefined },
  ) => void;
  close: (trigger?: string) => void;
};
const Records = createContext<Controller | null>(null);

export function useRecords() {
  const records = useContext(Records);
  if (!records) throw new Error("Record actions require a RecordWorkspace");
  return records;
}

function Summary({ item, brief }: { item: RecordItem; brief?: boolean }) {
  return (
    <DetailSummary
      context={item.context}
      value={item.value}
      status={item.status}
      source={item.source}
    >
      {!brief && item.details}
    </DetailSummary>
  );
}

const small = "(max-width: 520px), (max-height: 460px)";
const mobile = "(max-width: 760px)";
export function RecordWorkspace<Id extends string>({
  scope,
  children,
  ...props
}: Omit<ComponentProps<typeof WorkspaceNavigation<Id>>, "inspector"> & {
  scope: string;
}) {
  const [current, set] = useState<Selection>();
  const [compact, resize] = useState(() => matchMedia(small).matches);
  const [dockable, dock] = useState(() => !matchMedia(mobile).matches);
  useLayoutEffect(() => set(undefined), [scope]);
  // Close previews, dialogues and inspector content whenever masking changes,
  // so nothing read before the change stays on screen.
  const masked = !!props.privacy?.masked;
  const latest = useRef(current);
  latest.current = current;
  useLayoutEffect(() => {
    const open = latest.current;
    if (!open) return;
    set(undefined);
    if (open.mode !== "preview") open.origin?.focus({ preventScroll: true });
  }, [masked]);
  useLayoutEffect(() => {
    const narrow = matchMedia(small),
      phone = matchMedia(mobile);
    const change = () => {
      resize(narrow.matches);
      dock(!phone.matches);
      set((prev) => {
        if (prev?.mode === "preview") return undefined;
        if (prev?.mode === "inspector" && phone.matches)
          return { ...prev, mode: "dialog" };
        return prev;
      });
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
  function show(
    record: RecordItem,
    mode: Mode,
    origin = consumePendingFocusOrigin() ??
      (document.activeElement as HTMLElement | null),
    trigger?: string,
    motion?: Parameters<Controller["show"]>[4],
  ) {
    if (mode === "preview" && current?.mode === "inspector") mode = "inspector";
    if ((mode === "preview" && compact) || (mode === "inspector" && !dockable))
      mode = "dialog";
    const back = () => motion?.mark?.() ?? origin;
    // Measure before focus or React can move the surface being replaced.
    const instant = !!document.activeElement?.matches(":focus-visible");
    const from = mode === "dialog"
      ? measureOrigin(motion?.surface) ?? measureOrigin(back())
      : mode === "inspector" && !instant ? measureOrigin(motion?.surface) : undefined;
    if (mode === "dialog") origin?.focus({ preventScroll: true });
    set({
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
    <Records.Provider value={{ current, show, close, compact, dockable }}>
      <WorkspaceNavigation<Id> {...props} inspector={inspector}>
        {children}
        {current?.mode === "dialog" && (
          <Modal
            key={current.record.id}
            unfold={current.unfold}
            allowBackground
            title={current.record.title}
            wide={current.record.wide}
            close={() => close()}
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
    </Records.Provider>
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
  onSelect?: () => void;
}) {
  const { current, compact, dockable, show, close } = useRecords();
  const token = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const origin = point?.origin ?? trigger;
  const expanding = useRef(false);
  const open = current?.trigger === token && current.record.id === record.id;
  const previewChange = point?.onPreviewChange;
  useLayoutEffect(() => {
    if (!open || !previewChange) return;
    previewChange(true);
    return () => previewChange(false);
  }, [open, previewChange]);
  useImperativeHandle(point?.control, () => ({ open, select }));
  // A changing chart point must never silently replace an open preview.
  useLayoutEffect(() => () => close(token), [close, token]);
  useLayoutEffect(() => {
    if (current?.trigger === token && !open) close(token);
  }, [close, open, token, current?.trigger]);
  const mark = () => point?.anchor.current ?? origin.current;
  function select() {
    expanding.current = false;
    onSelect?.();
    show(record, "preview", origin.current, token, { mark });
  }
  const hint = icon ? label ?? record.title : undefined;
  const button = point ? undefined : cloneElement(
    action ?? (icon ? <Action emphasis="icon" aria-label={hint}>{icon}</Action> : (
      <Action data-record-preview={label ? undefined : true} emphasis={label ? "secondary" : "text"}>
        {label ?? record.title}
        {!label && <ChevronRight aria-hidden="true" />}
      </Action>
    )),
    { ref: trigger, onClick: compact ? select : undefined },
  );
  if (compact) return button && hint ? <HelpTip label={hint} delay={400}>{button}</HelpTip> : button ?? null;
  return (
    <PopoverPanel
      // Recharts replaces the selected SVG marker. Retire its positioner with it,
      // even when the previous popover is still animating out.
      key={point ? record.id : undefined}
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
        show(record, "dialog", origin.current, undefined, { surface, mark });
      }}
      onInspect={
        dockable ? (surface) => show(record, "inspector", origin.current, undefined, { surface, mark }) : undefined
      }
    >
      <Summary item={record} brief />
    </PopoverPanel>
  );
}
