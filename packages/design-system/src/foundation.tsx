// Architectural rationale for owned interaction and rendering code outside
// upstream Base Nova, TanStack Table and Apache ECharts primitives:
//
// - WorkspaceNavigation uses native scrolling so keyboard, wheel and touch stay
//   consistent. ResizeObserver tracks overflow for edge fades without custom
//   scrollbars. MutationObserver finds scrolling surfaces as they mount.
// - Apache ECharts draws every chart and diagram across Meridian. engine.tsx
//   keeps a thin Meridian layer above ECharts for hit areas, focus and record
//   preview anchors, because ECharts shapes are not focusable DOM elements.
//   Chart keeps ECharts' own pointer handling for zoom, drill-down and flow
//   highlighting; EChart provides a governed surface for adopting any
//   additional ECharts chart type with Meridian tokens, keyboard reading, an
//   exact data table and full removal while concealed.
// - usePrivacy listens passively for pointer, key, wheel and touch activity to
//   re-mask after an idle interval without requiring browser Idle Detection
//   permissions.
// - CommandSearch keeps focus in its field and moves the active option through
//   aria-activedescendant inside a native top-layer <dialog> while preserving
//   consumer-approved match ordering.
// - Modal uses native <dialog> for browser focus containment, adjustable side
//   width, non-modal docking and focus restoration to the opener.
export {};
