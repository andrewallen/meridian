import { useLayoutEffect, useRef, type RefObject } from "react";

export function still(el: HTMLElement) {
  return (
    el.closest('[data-motion="Reduced"]') ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

// Animate only the selection surface, never the destination's text or data.
export function useNavigationMotion() {
  const rail = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = rail.current;
    if (!el) return;
    const selected = () =>
      el.querySelector<HTMLElement>('nav button[aria-current="page"]');
    let last = selected();
    const watch = new MutationObserver(() => {
      const next = selected();
      const from = last;
      last = next;
      if (!from?.isConnected || !next || next === from || still(next)) return;
      const before = from.getBoundingClientRect(),
        after = next.getBoundingClientRect();
      if (!after.height || !before.height) return;
      const delta = before.top - after.top;
      if (!delta || Math.abs(delta) > el.clientHeight) return;
      next.style.setProperty("--m-shift", delta + "px");
      next.toggleAttribute("data-arriving", true);
      const end = () => {
        next.removeAttribute("data-arriving");
        next.removeEventListener("animationend", end);
        next.removeEventListener("animationcancel", end);
      };
      next.addEventListener("animationend", end, { once: true });
      next.addEventListener("animationcancel", end, { once: true });
    });
    watch.observe(el, {
      subtree: true,
      attributes: true,
      attributeFilter: ["aria-current"],
    });
    return () => watch.disconnect();
  }, []);
  return rail;
}

export type Origin = { box: DOMRect; title?: DOMRect };

/** Record where a surface or trigger sits, before anything replaces it. */
export function measureOrigin(el: Element | null | undefined): Origin | undefined {
  if (!el?.isConnected || el === document.body) return;
  const box = el.getBoundingClientRect();
  if (!box.width && !box.height) return;
  if (box.bottom <= 0 || box.right <= 0 || box.top >= innerHeight || box.left >= innerWidth) return;
  return { box, title: el.querySelector("h2")?.getBoundingClientRect() };
}

// Keyframe that draws the resting dialogue as another box. The surface itself
// changes size, so its border and shadow stay whole. Text keeps its final width.
// Scaling would distort it and a snapshot is not allowed.
type Box = Pick<DOMRect, "left" | "top" | "right" | "bottom">;
function asBox(rest: DOMRect, box: Box) {
  const dx = (box.left + box.right - rest.left - rest.right) / 2;
  const dy = (box.top + box.bottom - rest.top - rest.bottom) / 2;
  return {
    width: Math.max(0, box.right - box.left) + "px",
    height: Math.max(0, box.bottom - box.top) + "px",
    transform: `translate(${dx}px, ${dy}px)`,
    overflow: "hidden",
  };
}
// The origin's box, placed so that the title lands on the same line.
function overOrigin(el: HTMLElement, rest: DOMRect, { box, title }: Origin): Box {
  const heading = el.querySelector("h2")?.getBoundingClientRect() ?? rest;
  const from = title ?? box;
  return {
    left: from.left - (heading.left - rest.left),
    top: from.top + from.height / 2 - (heading.top + heading.height / 2 - rest.top),
    right: box.right,
    bottom: box.bottom,
  };
}
function moveSurface(el: HTMLElement, rest: DOMRect, frames: Keyframe[], options: KeyframeAnimationOptions) {
  const content = el.querySelector<HTMLElement>("article");
  if (content) content.style.width = el.clientWidth + "px";
  const motion = el.animate(frames, options);
  // An interrupted opening hands its text width on to the closing motion.
  if (!options.fill) motion.addEventListener("finish", () => {
    if (!el.hasAttribute("data-leaving")) content?.style.removeProperty("width");
  });
  return motion;
}
const settle = "cubic-bezier(.2,.75,.2,1)";

/** `instant` marks a keyboard action, which is frequent and expects no motion. */
export type Unfold = { from?: Origin; instant?: boolean; back: () => Element | null | undefined };

/** Grow a dialogue out of what opened it. Returns the reverse, for dismissal. */
export function useUnfold(ref: RefObject<HTMLDialogElement | null>, unfold?: Unfold) {
  const running = useRef<Animation | null>(null);
  const first = useRef(unfold);
  useLayoutEffect(() => {
    const el = ref.current;
    const from = first.current?.from;
    if (!el || !from || still(el)) return;
    // Replaces the standard entrance for the life of this dialogue.
    el.setAttribute("data-unfold", "");
    if (first.current?.instant) return;
    const rest = el.getBoundingClientRect();
    const start = asBox(rest, overOrigin(el, rest, from));
    const motion = moveSurface(el, rest,
      [{ ...start, opacity: from.title ? 1 : 0 }, { opacity: 1, offset: .35 }, asBox(rest, rest)],
      { duration: 280, easing: settle },
    );
    running.current = motion;
    return () => motion.cancel();
  }, [ref]);
  return () => {
    const el = ref.current;
    if (!el?.hasAttribute("data-unfold") || still(el)) return;
    if (first.current?.instant) return;
    const target = measureOrigin(first.current?.back());
    if (!target) return;
    // Turn around from wherever the surface is now.
    const seen = el.getBoundingClientRect();
    const opacity = getComputedStyle(el).opacity;
    if (running.current?.playState !== "finished") running.current?.cancel();
    const rest = el.getBoundingClientRect();
    const motion = moveSurface(el, rest,
      [{ ...asBox(rest, seen), opacity }, { opacity: 1, offset: .88 },
        { ...asBox(rest, overOrigin(el, rest, { box: target.box })), opacity: 0 }],
      { duration: 220, easing: settle, fill: "forwards" },
    );
    running.current = motion;
    return motion;
  };
}

/**
 * Carry a record from its preview or dialogue into the dock. The dock widens on
 * the same curve and duration, so the two movements add up to one straight path.
 */
export function useDockArrival(dock: RefObject<HTMLElement | null>, from?: Origin) {
  useLayoutEffect(() => {
    const el = dock.current;
    const panel = el?.firstElementChild as HTMLElement | null | undefined;
    if (!el || !panel || !from || still(el)) return;
    const rest = panel.getBoundingClientRect();
    const start = overOrigin(panel, rest, from);
    el.setAttribute("data-receiving", "");
    const motion = panel.animate([
      {
        width: start.right - start.left + "px",
        height: start.bottom - start.top + "px",
        transform: `translate(${start.left - rest.left}px, ${start.top - rest.top}px)`,
        borderRadius: "12px",
        boxShadow: "0 0 0 1px var(--line), 0 12px 38px #0002",
      },
      // Keep a clear edge until the panel has all but landed.
      { boxShadow: "0 0 0 1px var(--line), 0 12px 38px #0002", offset: .9 },
      {
        width: rest.width + "px",
        height: rest.height + "px",
        transform: "translate(0px, 0px)",
        borderRadius: "0px",
        boxShadow: "0 0 0 0px transparent, 0 0 0 transparent",
      },
    ], { duration: 240, easing: settle });
    const end = () => el.removeAttribute("data-receiving");
    motion.addEventListener("finish", end);
    return () => {
      motion.cancel();
      end();
    };
  }, [dock, from]);
}

// Explicit dismissal only. Commands, data changes and masking must never wait.
export function useDismiss(
  ref: RefObject<HTMLDialogElement | null>,
  close: () => void,
  fold?: () => Animation | undefined,
) {
  const current = useRef(close);
  const leaving = useRef<Animation | null>(null);
  useLayoutEffect(() => {
    current.current = close;
  });
  useLayoutEffect(
    () => () => {
      leaving.current?.cancel();
      leaving.current = null;
    },
    [],
  );
  return () => {
    const el = ref.current;
    if (
      !el ||
      still(el) ||
      !el.matches(".side,.cmd-backdrop,.m-workspace-navigation .m-dialog")
    )
      return current.current();
    if (el.matches(".m-workspace-navigation dialog:is(.side,.m-dialog)")) {
      if (el.hasAttribute("data-leaving")) return;
      const folding = fold?.();
      el.setAttribute("data-leaving", "");
      if (folding) {
        void Promise.allSettled([folding.finished]).then(() => {
          if (el.isConnected) current.current();
        });
        return;
      }
      const motions = el.getAnimations().map((animation) => animation.finished);
      void Promise.allSettled(motions).then(() => {
        if (el.isConnected) current.current();
      });
      return;
    }
    if (leaving.current) return;
    const effect = el.animate(
      [
        { opacity: getComputedStyle(el).opacity },
        { opacity: 0, translate: el.matches(".side") ? "20px 0" : "0 -3px" },
      ],
      { duration: 160, easing: "ease-in", fill: "forwards" },
    );
    leaving.current = effect;
    effect.onfinish = () => {
      if (leaving.current === effect) {
        leaving.current = null;
        current.current();
      }
    };
  };
}

// Keep the mask on the scrolling surface, away from pinned controls and portals.
export function useScrollEdges() {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    // Menus are portalled to the application frame beside the workspace.
    const host = root.current?.closest<HTMLElement>(".frame") ?? root.current;
    if (!host) return;
    const selector =
      ".m-nav-scroll,main,.m-inspector-body,.m-help-body,.m-about,.m-navigation-drawer .sidebar,dialog.side>article,.m-popover-content,.m-scroll";
    const tracked = new Set<HTMLElement>();
    const timers = new Map<HTMLElement, number>();
    let frame = 0;
    function update(el: HTMLElement) {
      if (el.matches(".m-scroll")) {
        const end = el.scrollWidth - el.clientWidth;
        el.toggleAttribute("data-left-edge", el.scrollLeft > 1);
        el.toggleAttribute("data-right-edge", end - el.scrollLeft > 1);
        return;
      }
      const remaining = el.scrollHeight - el.clientHeight;
      if (remaining <= 1 || !el.clientHeight) {
        el.removeAttribute("data-fading");
        return;
      }
      const limit = Math.min(
        el.matches("main") ? 36 : el.matches(".m-popover-content") ? 14 : 32,
        el.clientHeight * 0.16,
      );
      const length = (n: number) =>
        n <= 1 ? "0px" : Math.min(limit, n) + "px";
      el.style.setProperty("--fade-top", length(el.scrollTop));
      el.style.setProperty("--fade-bottom", length(remaining - el.scrollTop));
      el.setAttribute("data-fading", "");
    }
    function flash(el: HTMLElement) {
      clearTimeout(timers.get(el));
      el.setAttribute("data-moving", "");
      timers.set(
        el,
        window.setTimeout(() => {
          el.removeAttribute("data-moving");
          timers.delete(el);
        }, 950),
      );
    }
    const sizes = new ResizeObserver(() => {
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          tracked.forEach(update);
        });
    });
    const discover = () => {
      const next = new Set(host.querySelectorAll<HTMLElement>(selector));
      for (const el of tracked) if (!next.has(el)) tracked.delete(el);
      sizes.disconnect();
      for (const el of next) {
        if (!["auto", "scroll"].includes(getComputedStyle(el).overflowY)) {
          tracked.delete(el);
          el.removeAttribute("data-fading");
          continue;
        }
        tracked.add(el);
        sizes.observe(el);
        for (const child of el.children) sizes.observe(child);
        update(el);
      }
    };
    // Chart readings and other transient content mutate the frame on every
    // pointer step. Rescan only for changes that can add, remove or reshape a
    // scrolling surface, at most once per frame.
    let scan = 0;
    const relevant = (record: MutationRecord) => {
      if (record.type === "attributes" || tracked.has(record.target as HTMLElement))
        return true;
      for (const node of record.addedNodes)
        if (node instanceof Element && (node.matches(selector) || node.querySelector(selector)))
          return true;
      for (const node of record.removedNodes)
        if (node instanceof Element)
          for (const el of tracked) if (!el.isConnected) return true;
      return false;
    };
    const observer = new MutationObserver((records) => {
      if (scan || !records.some(relevant)) return;
      scan = requestAnimationFrame(() => {
        scan = 0;
        discover();
      });
    });
    observer.observe(host, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-open"],
    });
    discover();
    function scroll(e: Event) {
      if (e.target instanceof HTMLElement && tracked.has(e.target)) {
        update(e.target);
        flash(e.target);
      }
    }
    function reveal(e: PointerEvent | FocusEvent) {
      if (!(e.target instanceof Element)) return;
      for (const el of tracked) {
        if (el.matches(".m-scroll")) {
          if (e.type === "focusin" && e.target !== el && e.target.matches(":focus-visible") && el.contains(e.target)) {
            const cell = e.target.getBoundingClientRect(), bounds = el.getBoundingClientRect();
            if (cell.left < bounds.left+16) el.scrollLeft += cell.left-bounds.left-16;
            else if (cell.right > bounds.right-16) el.scrollLeft += cell.right-bounds.right+16;
          }
          continue;
        }
        if (!el.contains(e.target) || el.scrollHeight <= el.clientHeight)
          continue;
        const bounds = el.getBoundingClientRect();
        if (e instanceof PointerEvent) {
          if (e.clientX >= bounds.right - 22) flash(el);
          continue;
        }
        flash(el);
        if (el === e.target || !e.target.matches(":focus-visible")) continue;
        const t = e.target.getBoundingClientRect();
        const header: HTMLElement | null = el.querySelector<HTMLElement>(":scope > .m-popover-heading");
        if (header?.contains(e.target)) continue;
        const inset = header ? header.offsetHeight + 18 : 38;
        if (t.height > bounds.height - inset - 38) continue;
        if (t.top < bounds.top + inset) el.scrollTop -= bounds.top + inset - t.top;
        else if (t.bottom > bounds.bottom - 38)
          el.scrollTop += t.bottom - bounds.bottom + 38;
      }
    }
    // Pointer movement only flashes a scrollbar, so the latest position per
    // frame is enough.
    let pointer: PointerEvent | undefined, hover = 0;
    function track(e: PointerEvent) {
      pointer = e;
      if (!hover)
        hover = requestAnimationFrame(() => {
          hover = 0;
          if (pointer) reveal(pointer);
          pointer = undefined;
        });
    }
    host.addEventListener("scroll", scroll, true);
    host.addEventListener("focusin", reveal);
    host.addEventListener("pointermove", track, { passive: true });
    return () => {
      observer.disconnect();
      sizes.disconnect();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(scan);
      cancelAnimationFrame(hover);
      timers.forEach((t) => clearTimeout(t));
      host.removeEventListener("scroll", scroll, true);
      host.removeEventListener("focusin", reveal);
      host.removeEventListener("pointermove", track);
    };
  }, []);
  return root;
}

// Preserve the first readable section while a dock changes the column count.
// Stop as soon as the reader takes control or the layout settles.
export function useReadingAnchor(root: RefObject<HTMLElement | null>) {
  const stop = useRef<() => void>(() => {});
  useLayoutEffect(() => () => stop.current(), []);
  return () => {
    stop.current();
    const main = Array.from(root.current?.querySelectorAll("main") ?? []).find(
      (el) => el.clientHeight,
    );
    if (!main || main.scrollTop <= 0) return;
    const edge = main.getBoundingClientRect().top + 40;
    const anchor = Array.from(
      main.querySelectorAll<HTMLElement>(
        "[id][tabindex='-1'],.m-preference-row",
      ),
    ).find((el) => el.getBoundingClientRect().bottom > edge);
    if (!anchor) return;
    const top = anchor.getBoundingClientRect().top;
    const end = main.scrollHeight - main.scrollTop - main.clientHeight < 2;
    const events = new AbortController();
    const adjust = () => {
      if (!anchor.isConnected || !main.clientHeight) return;
      if (end) main.scrollTop = main.scrollHeight;
      else main.scrollTop += anchor.getBoundingClientRect().top - top;
    };
    const observer = new ResizeObserver(adjust);
    observer.observe(main);
    const cleanup = () => {
      events.abort();
      observer.disconnect();
      clearTimeout(timer);
    };
    const timer = window.setTimeout(cleanup, 350);
    stop.current = cleanup;
    for (const name of ["wheel", "pointerdown", "keydown", "touchstart"])
      window.addEventListener(name, cleanup, {
        passive: true,
        signal: events.signal,
      });
  };
}

export function scrollBehindOverlay(event: React.WheelEvent<HTMLElement>) {
  // Portalled previews have no scrolling page ancestor. Preserve native
  // scrolling inside longer previews and browser zoom gestures.
  const el = event.currentTarget;
  if (event.ctrlKey || event.metaKey || !event.deltaY ||
      el.scrollHeight > el.clientHeight || event.defaultPrevented) return;
  const page = document.elementsFromPoint(event.clientX, event.clientY)
    .find(node => !el.contains(node) && node.scrollHeight > node.clientHeight &&
      /^(auto|scroll)$/.test(getComputedStyle(node).overflowY));
  if (!page) return;
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? page.clientHeight : 1;
  page.scrollBy({ top: event.deltaY * unit, behavior: "instant" });
}

// Translate the surface independently of the positioner's collision handling.
export function useOverlayMove(ref: RefObject<HTMLElement | null>, enabled: boolean, floating = false,
  onMove?: (moved: boolean) => void,
) {
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  function reset() {
    drag.current = null;
    const el = ref.current;
    el?.style.removeProperty("translate");
    if (floating && el?.parentElement) {
      el.parentElement.removeAttribute("data-moved-preview");
      el.parentElement.style.removeProperty("--preview-position");
    }
  }
  // Resizing and disabling reset with the current options.
  const resetRef = useRef(reset);
  resetRef.current = reset;
  useLayoutEffect(() => {
    if (!enabled) return;
    const resize = () => resetRef.current();
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      resetRef.current();
    };
  }, [enabled]);
  function recenter() {
    reset();
    onMove?.(false);
  }
  function shift(dx: number, dy: number) {
    const el = ref.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const [x, y] = el.style.translate.split(" ").map(parseFloat);
    const left = Math.max(8, Math.min(innerWidth - box.width - 8, box.left + dx));
    const top = Math.max(8, Math.min(innerHeight - box.height - 8, box.top + dy));
    // A moved preview stays in viewport coordinates when its original marker scrolls.
    if (floating && el.parentElement) {
      el.parentElement.style.setProperty("--preview-position", `translate(${left}px, ${top}px)`);
      el.parentElement.setAttribute("data-moved-preview", "");
      return;
    }
    if (left === box.left && top === box.top) return;
    onMove?.(true);
    el.style.translate = `${(x || 0) + left - box.left}px ${(y || 0) + top - box.top}px`;
  }
  const handle = enabled ? {
    "data-move-overlay": "",
    onPointerDown(e: React.PointerEvent<HTMLElement>) {
      if (!e.isPrimary || e.button !== 0 || (e.target as Element).closest("button,a,input")) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    },
    onPointerMove(e: React.PointerEvent<HTMLElement>) {
      const last = drag.current;
      if (!last || last.id !== e.pointerId) return;
      shift(e.clientX - last.x, e.clientY - last.y);
      last.x = e.clientX;
      last.y = e.clientY;
    },
    onLostPointerCapture() { drag.current = null; },
    onDoubleClick(e: React.MouseEvent) {
      if (!(e.target as Element).closest("button,a,input")) recenter();
    },
  } : {};
  function key(e: React.KeyboardEvent) {
    if (!enabled || !e.altKey || e.ctrlKey || e.metaKey) return;
    if ((e.target as Element).closest("input,textarea,select,[contenteditable]")) return;
    switch (e.key) {
      case "ArrowLeft": shift(-16, 0); break;
      case "ArrowRight": shift(16, 0); break;
      case "ArrowUp": shift(0, -16); break;
      case "ArrowDown": shift(0, 16); break;
      case "Home": recenter(); break;
      default: return;
    }
    e.preventDefault();
    e.stopPropagation();
  }
  return { handle, key };
}
