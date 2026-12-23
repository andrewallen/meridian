// Architectural rationale for owned interaction and rendering code outside
// upstream Base Nova, Base UI, TanStack Table, Apache ECharts, react-markdown,
// jsdiff and Fuse.js primitives:
//
// - PinList reuses Action and a Lucide grip. The installed primitives have
//   no sortable collection. Pointer capture confines touch dragging to the
//   handle, preserving native scrolling elsewhere. Position changes share
//   the same validated ID permutation with keyboard and explicit controls.
// - The dock separator couples pointer capture with the existing RangeSlider
//   and a single bounded width. A general split-pane engine would duplicate
//   the shell's responsive borrowing, reading restoration and reset logic.
// - WorkspaceNavigation uses native scrolling so keyboard, wheel and touch stay
//   consistent. useScrollEdges tracks vertical fade masks and scrollbar reveal
//   without custom scrollbars, while horizontalEdges owns horizontal overflow
//   cues (`data-more-left` / `data-more-right`) across tables and wide charts.
// - Automatic page contents track the active reading surface with native
//   mutation and resize observers. Headings and offsets can change independently
//   of routes when a reader selects, filters or expands evidence.
// - DecisionList brings the selected row and its evidence into view together
//   when the previously open row collapses above the reader.
// - useReadingAnchor preserves the first visible section when a left or right
//   rail toggles, yielding immediately to user pointer, wheel, touch or key input.
// - WorkspaceNavigation shortcut arbitration coordinates Cmd/Ctrl+K, Cmd/Ctrl+\,
//   Shift+M, ? and Escape against top-layer dialogs, menus, listboxes and inputs.
// - RecordWorkspace owns the preview → centred dialogue → docked inspector
//   lifecycle, responsive compact-screen fallback, scope clearing and immediate
//   dismissal on privacy state transitions.
// - Modal uses native <dialog> for top-layer focus containment, adjustable side
//   width, dynamic modal ↔ non-modal floating when moved (`allowBackground`),
//   scrollBehindOverlay wheel forwarding beneath non-modal surfaces, and focus
//   restoration (including setPendingFocusOrigin handoff from transient menus).
//   Require a backdrop press for dismissal because opening a portalled select
//   during a press can retarget the resulting click to the native dialog.
// - useUnfold, useDockArrival, useDismiss and useOverlayMove animate live
//   surfaces without capturing private screenshots, preserve title alignment,
//   respect system and application reduced motion, and support Alt+Arrow motion.
// - PopoverPanel scroll-clipping closes anchored previews when their trigger or
//   chart mark scrolls behind a clipping ancestor or sticky table header while
//   keeping user-moved previews pinned in viewport coordinates.
// - Native ECharts series draw all charts and diagrams. echart-host.ts observes
//   frame theme/motion tokens and builds XSS-safe DOM tooltip cards. Transparent
//   HTML targets keep touch areas, keyboard focus and record anchors stable
//   across redraws. claimReading and chartHover enforce one transient reading at
//   a time across charts, while LinkedViews synchronises record keys across
//   charts and tables without leaking hidden values.
// - usePageHistory stores session-only focus origins and scroll offsets. Stable
//   register keys let a replacement list restore the selected row after reflow.
//   DocumentReader keeps one scroll owner and independent section navigation
//   without taking over a host router or persisting document text or searches.
// - DataTable supplements TanStack Table's pointer column resizing with keyboard
//   arrow-key resizing on column separators and controlled single-column pinning.
// - usePrivacy listens passively for pointer, key, wheel and touch activity to
//   re-mask after an idle interval without browser Idle Detection permissions;
//   ProtectedField's TemporaryField owns the 10-second blur/visibility auto-hide
//   and inline countdown SVG ring; BrandMark owns the local geometric mark SVG.
// - CommandSearch keeps focus in its Base UI Input and moves the active option
//   through aria-activedescendant inside a native top-layer <dialog> with
//   Emacs/Vim chords (Ctrl+J/K/N/P), IME guards, empty-listbox role switching
//   and Fuse.js-backed consumer-approved ordering (searchEntries), avoiding a
//   ~41 KB Autocomplete bundle addition for equivalent behaviour.
export {};
