import {
  createContext, useContext, useEffect, useId, useMemo, useState, useSyncExternalStore,
  type ReactNode,
} from "react";

// Views of the same records share one active key. Keys identify a record, never
// its position or value, so sorting, filtering and masking cannot misplace or
// disclose it.
type Active = { key: string; source: string } | null;
function createStore() {
  let active: Active = null;
  const listeners = new Set<() => void>();
  return {
    get: () => active,
    set(key: string, source: string) {
      if (active?.key === key && active.source === source) return;
      active = { key, source };
      listeners.forEach((listen) => listen());
    },
    // A view can only clear its own reading, so a late leave cannot remove a
    // newer one.
    release(source: string) {
      if (active?.source !== source) return;
      active = null;
      listeners.forEach((listen) => listen());
    },
    subscribe(listen: () => void) {
      listeners.add(listen);
      return () => { listeners.delete(listen); };
    },
  };
}
type Store = ReturnType<typeof createStore>;
const Links = createContext<{ store: Store; selected?: string; held: boolean } | null>(null);
const idle = () => () => {};
const nothing = () => null;

/** Mark one record across every chart and table inside. */
export function LinkedViews({ selected, children }: {
  /** Keep this record marked while nothing is being pointed at. */
  selected?: string;
  children: ReactNode;
}) {
  const [store] = useState(createStore);
  // Touch has no hover, and an open record covers the charts. Hold the last
  // record after it closes until the next tap. Scrolling does not count.
  const [last, setLast] = useState<string>();
  if (selected !== undefined && selected !== last) setLast(selected);
  const held = selected === undefined && last !== undefined;
  useEffect(() => {
    if (!held) return;
    if (!matchMedia("(pointer: coarse)").matches) {
      setLast(undefined);
      return;
    }
    const clear = () => setLast(undefined);
    // Skip the tap that closed the record.
    const wait = setTimeout(() => document.addEventListener("click", clear, { once: true }));
    return () => {
      clearTimeout(wait);
      document.removeEventListener("click", clear);
    };
  }, [held]);
  const value = useMemo(
    () => ({ store, selected: selected ?? last, held }), [store, selected, last, held]);
  return <Links.Provider value={value}>{children}</Links.Provider>;
}

/**
 * Announce this view's reading and find the one made elsewhere.
 * `reading` is true for a live reading and false for a lasting selection.
 */
export function useLinkedIndex(
  keys: readonly (string | undefined)[],
  own: number | undefined,
  disabled: boolean,
) {
  const link = useContext(Links);
  const source = useId();
  const store = disabled ? undefined : link?.store;
  const active = useSyncExternalStore(store?.subscribe ?? idle, store?.get ?? nothing);
  const key = own === undefined ? undefined : keys[own];
  useEffect(() => {
    if (!store || key === undefined) return;
    store.set(key, source);
    return () => store.release(source);
  }, [store, key, source]);
  if (!store || own !== undefined) return { index: -1, reading: false };
  const target = active?.key ?? link?.selected;
  return {
    index: target === undefined ? -1 : keys.indexOf(target),
    reading: !!active || !!link?.held,
  };
}

/** Row handlers and marker for a table row. Only affected rows render again. */
export function useLinkedRow(key: string | undefined) {
  const link = useContext(Links);
  const source = useId();
  const store = key === undefined ? undefined : link?.store;
  const get = () => {
    const target = store?.get()?.key ?? link?.selected;
    return !!store && target === key;
  };
  const linked = useSyncExternalStore(store?.subscribe ?? idle, get);
  useEffect(() => () => store?.release(source), [store, source]);
  if (!store || key === undefined) return {};
  return {
    "data-linked": linked || undefined,
    onPointerEnter: (e: React.PointerEvent) => {
      if (e.pointerType === "mouse") store.set(key, source);
    },
    onPointerLeave: () => store.release(source),
    onFocus: (e: React.FocusEvent) => {
      if (e.target.matches(":focus-visible")) store.set(key, source);
    },
    onBlur: () => store.release(source),
  };
}
