# Building with Meridian

Read the [portable guide](meridian/PORTABLE.md) and [design contract](meridian/DESIGN.md). The approved Meridian snapshot is in `meridian/`. Consult Studio's matching catalogue and integrated Example when choosing an interaction. Keep vendor files unchanged.

1. Identify the decision, evidence, unit, period, uncertainty and disclosure rules. Choose the default in the [interaction guide](meridian/PORTABLE.md#choose-an-interaction). Vary the content and order when the task demands it.
2. Keep the starter shell, shared Settings, privacy and public stylesheet. Use `WorkspacePage` for each destination. Reuse Meridian components for every control, chart, record and layout. Preserve context and return focus when closing evidence.
3. Keep data, calculations, permissions, domain terms, destinations and actions in the application. Withhold restricted data before rendering or indexing. Mask derived text and accessible labels as well as figures. Missing and measured zero have different meanings.
4. Use only the package root and `@meridian/design-system/meridian.css`. No local styling, native controls, direct chart engine imports, hand-drawn data layers or alternate UI libraries. If an interaction is missing, describe the gap and extend Meridian centrally using invented fixtures and tests. Never bypass checks or change a pin to clear a failure.
5. Run `npm run build`. Review both themes, 320px and desktop, masked and revealed states, keyboard, touch, search, missing values, errors and focus return. Report conformance exceptions. Check authorisation separately.
