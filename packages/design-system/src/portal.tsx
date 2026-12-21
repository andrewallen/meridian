import { createContext, useContext, type RefObject } from "react";

// Keep Base UI portals scoped inside the active .frame so they inherit theme,
// dark mode, accent, density, radius, font, and reduced-motion attributes.
export const PortalContainerContext =
  createContext<RefObject<HTMLElement | null> | undefined>(undefined);

export function usePortalContainer() {
  return useContext(PortalContainerContext);
}

// One masked state reaches every component with a `concealed` prop. An
// explicit prop still wins in both directions because consumers classify
// each field. A nested scope can add masking but never reveals what an
// enclosing scope masks.
export const MaskedContext = createContext(false);

export function useConcealed(concealed?: boolean) {
  const masked = useContext(MaskedContext);
  return concealed ?? masked;
}

let pendingOrigin: HTMLElement | null = null;

// Preserve a persistent opener (e.g., a DropdownMenu trigger) when a transient
// menu item synchronously launches a Modal/inspector in the same click turn.
export function setPendingFocusOrigin(element: HTMLElement | null) {
  pendingOrigin = element;
  setTimeout(() => {
    if (pendingOrigin === element) pendingOrigin = null;
  }, 0);
}

export function consumePendingFocusOrigin(): HTMLElement | null {
  const el = pendingOrigin;
  pendingOrigin = null;
  return el && el.isConnected ? el : null;
}
