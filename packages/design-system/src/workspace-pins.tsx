import { useId, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { ArrowDown, ArrowUp, GripVertical, Pencil, Star } from "lucide-react";
import { Action } from "./primitives";
import { HelpTip } from "./surfaces";

export type PinLink<Id extends string> = {
  id: Id;
  label: string;
  context: string;
  kind?: "page" | "view" | "record";
};

type PinProps<Id extends string> = {
  links: readonly PinLink<Id>[];
  current: Id;
  pageVisible?: boolean;
  onVisiblePin?: (id: Id | undefined) => void;
  fixed?: boolean;
  directPinOrder?: boolean;
  compact?: boolean;
  onNavigate: (id: Id) => void;
  onPin?: (id: Id, pinned: boolean) => void;
  onReorderPins?: (ids: readonly Id[]) => boolean | void;
};

export function PinButton({ label, pinned, onClick }: {
  label: string; pinned: boolean; onClick: () => void;
}) {
  const action = (pinned ? "Unpin " : "Pin ") + label;
  return <HelpTip label={action} side="right" delay={400}>
    <Action className="m-pin-control" emphasis="icon" aria-label={action}
      onClick={event => {
        const row = event.currentTarget.closest(".m-pin-row");
        const next = row?.nextElementSibling ?? row?.previousElementSibling;
        const fallback = next?.querySelector<HTMLElement>("[data-pin]") ??
          row?.closest(".m-navigation-surface,nav.sidebar")?.querySelector<HTMLElement>(
            ".nav-btn.active, .m-section-disclosure, [aria-label=Close], .m-nav-search");
        onClick();
        if (row) requestAnimationFrame(() => {
          if (!row.isConnected && fallback?.isConnected) fallback.focus();
        });
      }}><Star fill={pinned ? "currentColor" : "none"} /></Action>
  </HelpTip>;
}

type Movement = { from: number; to: number; pointer?: number; offset: number };
type History<Id> = { order: readonly Id[]; previous?: readonly Id[]; announcement?: string };

// The host owns the authorised order. A draft is valid only for the exact
// input on which editing began. Never replay a hidden link after a scope change.
export function PinList<Id extends string>({
  links, current, pageVisible, onVisiblePin, compact, fixed, directPinOrder, onNavigate, onPin, onReorderPins,
}: PinProps<Id>) {
  const ids = links.map(link => link.id);
  const stamp = JSON.stringify(ids);
  const canMove = !!onReorderPins && ids.length > 1 && !compact;
  const canEdit = !directPinOrder && (canMove || (!!onPin && !!onReorderPins && ids.length === 1 && !compact));
  const [history, setHistory] = useState<History<Id>>({ order: ids });
  const [expanded, expand] = useState(false);
  const [truncated, showAll] = useState(false);
  const [draft, setDraft] = useState<readonly Id[]>();
  const [moving, setMoving] = useState<Movement>();
  const [announcement, announce] = useState("");
  const board = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointer: number; from: number; y: number; scroll: number; host: HTMLElement; maxScroll: number; to: number; frame: number } | undefined>(undefined);
  const description = useId();
  const editing = !!draft;
  const all = editing || expanded || !fixed;
  const order = draft ?? ids;
  const visible = (all ? order : order.slice(0,3)).map(id => links.find(link => link.id === id)!);
  const count = visible.length;

  // Container queries can reduce the board to a single pin. A hidden
  // shortcut cannot take the selection away from its closed group.
  const activeIndex = visible.findIndex(link => link.id === current);
  useLayoutEffect(() => {
    if (!onVisiblePin || !fixed) return;
    const row = list.current?.children[activeIndex];
    if (!row) { onVisiblePin(undefined); return; }
    const check = () => onVisiblePin(row.getClientRects().length ? current : undefined);
    const observer = new ResizeObserver(check);
    observer.observe(row);
    check();
    return () => observer.disconnect();
  }, [activeIndex, current, fixed, onVisiblePin, all]);

  // A long translated name still needs a way to open its unabridged form.
  useLayoutEffect(() => {
    const el = list.current;
    if (!fixed || all || !el) return;
    const check = () => showAll(Array.from(el.querySelectorAll<HTMLElement>(".nav-label > span, small"))
      .some(label => label.scrollWidth > label.clientWidth + 1 || label.scrollHeight > label.clientHeight + 1));
    const observer = new ResizeObserver(check);
    observer.observe(el);
    check();
    return () => observer.disconnect();
  }, [fixed, all, links]);

  function cancelMove() {
    if (drag.current) cancelAnimationFrame(drag.current.frame);
    drag.current = undefined;
    setMoving(undefined);
  }
  useLayoutEffect(() => () => {
    if (drag.current) cancelAnimationFrame(drag.current.frame);
    drag.current = undefined;
  }, [stamp, canMove]);

  function focusControl(selector: string) {
    requestAnimationFrame(() => {
      const el = Array.from(board.current?.querySelectorAll<HTMLElement>(selector) ?? [])
        .find(control => control.getClientRects().length);
      el?.focus({ preventScroll:true });
      el?.scrollIntoView({block:"nearest",inline:"nearest"});
    });
  }
  function finish() {
    cancelMove();
    setDraft(undefined);
    expand(false);
    announce("");
    focusControl(".m-pin-edit, .m-pin-all");
  }
  const close = useRef<() => void>(() => {});
  close.current = () => {
    if (moving) { cancelMove(); announce("Move cancelled"); }
    else finish();
  };
  const handlingEscape = !!moving || editing || expanded;
  useLayoutEffect(() => {
    if (!handlingEscape) return;
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape" || (!drag.current && !board.current?.contains(event.target as Node))) return;
      event.preventDefault();
      event.stopPropagation();
      close.current();
    }
    const interrupt = () => { if (drag.current) cancelMove(); };
    window.addEventListener("keydown",escape,true);
    window.addEventListener("blur",interrupt);
    return () => {
      window.removeEventListener("keydown",escape,true);
      window.removeEventListener("blur",interrupt);
    };
  },[handlingEscape]);

  // A parent changing the permitted set invalidates undo, draft, focus and
  // live-region text in the same render (including before effects run).
  if (JSON.stringify(history.order) !== stamp || (!canEdit && editing) || (!canMove && moving)) {
    setHistory({order:ids});
    setDraft(undefined);
    setMoving(undefined);
    announce("");
    return null;
  }

  function commit(next: readonly Id[], message: string, undo = false) {
    if (JSON.stringify(next) === stamp) return true;
    if (!onReorderPins || next.length !== ids.length || new Set(next).size !== ids.length ||
        next.some(id => !ids.includes(id))) return false;
    if (onReorderPins(next) === false) {
      announce("");
      setHistory({order:ids, announcement:"Order not saved. Try again."});
      return false;
    }
    setHistory({order:next, previous:undo || directPinOrder ? undefined : ids, announcement:message});
    return true;
  }
  function move(from: number, to: number) {
    cancelMove();
    if (from === to || to < 0 || to >= count) { announce(""); return; }
    const next = [...order];
    next.splice(to,0,...next.splice(from,1));
    const message = visible[from].label + ", " + (to+1) + " of " + order.length;
    if (editing) { setDraft(next); announce(message); }
    else { announce(""); if (!commit(next,message)) to=from; }
    focusControl(".m-pin-row:nth-child("+(to+1)+") .m-pin-grip");
  }
  function start(event: PointerEvent<HTMLButtonElement>, from: number) {
    if (event.button !== 0 || !event.isPrimary || moving) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.focus({preventScroll:true});
    const el = list.current!;
    // The collapsed rail shares a scroller with Resume. The drawer and
    // expanded sidebar have their own scrolling list in All pins and Edit.
    const host = el.closest<HTMLElement>(".m-rail-flyout .m-nav-scroll") ?? el;
    const limit = host.scrollHeight-host.clientHeight;
    const maxScroll = host === el ? limit : Math.min(limit,
      Math.ceil(host.scrollTop + el.getBoundingClientRect().bottom - host.getBoundingClientRect().bottom));
    drag.current = {pointer:event.pointerId, from, to:from, y:event.clientY,
      host, scroll:host.scrollTop, maxScroll, frame:0};
    setMoving({pointer:event.pointerId,from,to:from,offset:0});
  }
  function update(y: number) {
    const track = drag.current, el = list.current;
    if (!track || !el) return;
    cancelAnimationFrame(track.frame);
    const {host} = track;
    const bounds = host.getBoundingClientRect();
    // A transformed child can enlarge scrollHeight. Bound movement and
    // scrolling to the untransformed list, even while holding past its edge.
    if (all && track.maxScroll > 0) {
      const before = host.scrollTop;
      const step = y < bounds.top+28 ? -7 : y > bounds.bottom-28 ? 7 : 0;
      host.scrollTop = Math.min(track.maxScroll, Math.max(0, before+step));
      if (host.scrollTop !== before) track.frame = requestAnimationFrame(()=>update(y));
    }
    const rows = Array.from(el.children);
    const source = rows[track.from].getBoundingClientRect();
    const start = rows[0].getBoundingClientRect().top - source.top;
    const end = rows[rows.length-1].getBoundingClientRect().bottom - source.bottom;
    const offset = Math.max(start, Math.min(end, y - track.y + host.scrollTop - track.scroll));
    const centre = source.top + source.height/2 + offset;
    // A drop belongs to the row under the moving item's centre, including
    // either edge of the list. Rows can be different heights at larger type.
    const index = rows.findIndex(row => {
      const box = row.getBoundingClientRect();
      return centre < box.bottom;
    });
    track.to = index === -1 ? rows.length-1 : index;
    setMoving({from:track.from,to:track.to,pointer:track.pointer,offset});
  }
  return <div ref={board} className="m-shortcuts m-pin-board" role="group" aria-label="Pinned"
    data-direct-order={directPinOrder || undefined} data-full={all || undefined} data-editing={editing || undefined} data-dragging={moving?.pointer !== undefined || undefined}>
    <div className="m-pin-head">
      {fixed && !all && <Action className="m-pin-all" data-overflow={ids.length>3 || truncated || undefined}
          aria-label="All pins" onClick={()=>{ expand(true); focusControl("[data-pin]"); }}>
          <Star aria-hidden="true" />All pins ({ids.length})
        </Action>}
      {editing && !canMove ? <Action onClick={finish}>Back</Action> : editing ? <>
        <Action onClick={finish}>Cancel</Action>
        <Action onClick={() => { if(commit(draft,"Pin order saved")) finish(); }}>Done</Action>
      </> : <>
        {history.previous && canMove &&
          <Action aria-label="Undo pin order" onClick={()=>{
            if (commit(history.previous!,"Pin order restored",true)) focusControl(".m-pin-edit, .m-pin-all");
          }}>Undo</Action>}
        {expanded && <Action onClick={finish}>Back</Action>}
        {canEdit && <HelpTip label="Edit pins" side="right" delay={400}>
          <Action className="m-pin-edit" emphasis="icon" aria-label="Edit pins" onClick={()=>{
            setDraft(ids); focusControl(canMove ? ".m-pin-grip" : ".m-pin-control");
          }}><Pencil aria-hidden="true" /></Action>
        </HelpTip>}
      </>}
    </div>
    {canMove && <span className="sr-only" id={description}>
      Press Space to pick up, arrows to move, Space to drop or Escape to cancel.
    </span>}
    {editing && !canMove && <p>Use the star to unpin. Pin another item to change the order.</p>}
    <div ref={list} className="m-pin-list">
      {visible.map(({id,label,context,kind},index)=>{
        const lifted = moving?.from === index;
        const line = moving?.to === index && !lifted ? (moving.from > index ? "before" : "after") : undefined;
        return <div key={id} className="m-pin-row" data-insert={line} data-lifted={lifted || undefined}>
          <div className="m-branch" style={lifted && moving.pointer !== undefined ?
            {transform:"translateY("+moving.offset+"px)"} : undefined}>
            {canMove && <Action className="m-pin-grip" emphasis="icon" aria-label={"Reorder "+label}
              aria-describedby={description} aria-pressed={lifted}
              onPointerDown={event=>start(event,index)}
              onPointerMove={event=>{ if (drag.current?.pointer === event.pointerId) update(event.clientY); }}
              onPointerUp={event=>{
                if (drag.current?.pointer === event.pointerId) move(index,drag.current.to);
              }}
              onPointerCancel={cancelMove} onLostPointerCapture={event=>{
                if (drag.current?.pointer === event.pointerId) cancelMove();
              }}
              onBlur={()=>{ if (lifted && !drag.current) cancelMove(); }}
              onKeyDown={event=>{
                if (drag.current) return;
                if (event.key===" " || event.key==="Enter") {
                  event.preventDefault();
                  if (event.repeat) return;
                  if (lifted) move(index,moving.to);
                  else {
                    setMoving({from:index,to:index,offset:0});
                    announce(label+" picked up, "+(index+1)+" of "+ids.length);
                  }
                } else if (lifted && ["ArrowUp","ArrowDown","Home","End"].includes(event.key)) {
                  event.preventDefault();
                  const to = event.key==="Home" ? 0 : event.key==="End" ? count-1 :
                    Math.max(0,Math.min(count-1,moving.to+(event.key==="ArrowUp"?-1:1)));
                  setMoving({...moving,to});
                  announce(label+", "+(to+1)+" of "+ids.length);
                  list.current?.children[to]?.scrollIntoView({block:"nearest"});
                }
              }}><GripVertical /></Action>}
            {editing && !canMove && onPin ? <>
              <span className="m-pin-name">{label}<small>{context}</small></span>
              <PinButton label={label} pinned onClick={()=>onPin(id,false)} />
            </> : editing ? <>
              <span className="m-pin-name">{label}<small>{context}</small></span>
              <Action emphasis="icon" aria-label={"Move "+label+" up"} disabled={!index} onClick={()=>move(index,index-1)}><ArrowUp /></Action>
              <Action emphasis="icon" aria-label={"Move "+label+" down"} disabled={index===count-1} onClick={()=>move(index,index+1)}><ArrowDown /></Action>
            </> : <>
              <Action className="nav-btn" data-pin aria-current={current !== id ? undefined :
                kind !== "page" ? "location" : pageVisible && !(fixed && all) ? undefined : "page"}
                aria-label={compact ? label : undefined}
                aria-description={[kind==="view"?"Saved view":kind==="record"?"Record":kind==="page"?"Page":undefined,
                  (!onPin || compact) && context].filter(Boolean).join(" · ") || undefined}
                onClick={()=>{ expand(false); onNavigate(id); }}>
                <span className="nav-label">
                  {(!onPin || compact) && <span className="nav-ico" aria-hidden="true"><Star size={16} /></span>}
                  <span>{label}{onPin && !compact && <small> {context}</small>}</span>
                </span>
              </Action>
              {onPin && !compact && <PinButton label={label} pinned onClick={()=>onPin(id,false)} />}
            </>}
          </div>
        </div>;
      })}
    </div>
    <span role="status" className={history.announcement?.startsWith("Order not") ? "m-pin-error" : "sr-only"}>
      {announcement || history.announcement}
    </span>
  </div>;
}
