// Architectural rationale for owned interaction and rendering code outside
// upstream Base Nova, TanStack Table and Apache ECharts primitives:
//
// - WorkspaceNavigation uses native scrolling so keyboard, wheel and touch stay
//   consistent. ResizeObserver tracks overflow for edge fades without custom
//   scrollbars. MutationObserver finds scrolling surfaces as they mount.
// - Native ECharts series draw all charts and diagrams. The shared host
//   coordinates engine events and tooltips. Transparent HTML targets keep
//   touch areas, keyboard focus and record anchors stable across redraws.
//   ECharts marks have no focusable DOM contract. Meridian owns keyboard
//   readings, exact-value alternatives, linked selection and masking.
// - usePrivacy listens passively for pointer, key, wheel and touch activity to
//   re-mask after an idle interval without requiring browser Idle Detection
//   permissions.
// - CommandSearch keeps focus in its field and moves the active option through
//   aria-activedescendant inside a native top-layer <dialog> while preserving
//   consumer-approved match ordering.
// - Modal uses native <dialog> for browser focus containment, adjustable side
//   width, non-modal docking and focus restoration to the opener.
export {};
