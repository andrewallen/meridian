# Meridian foundation

Meridian 2.3.0

## Current decision

The component preview imports the core entry directly. Specialist compatibility exports stay outside Studio’s runtime dependencies. Use the offline catalogue to test one behaviour at a time and the coastal survey to test combinations.

Adopt a single upstream foundation to reduce the amount of interaction and drawing code maintained here. The cost is a larger offline file. Application code continues to import Meridian. The shared package owns component intake, theme mapping and information contracts.

| Layer | Implementation | Meridian responsibility |
|---|---|---|
| Foundation | Base Nova registry source, Base UI, Tailwind 4 and Lucide | Tokens, density, semantic variants, focus and offline packaging |
| Search and tables | Base UI Input (owned listbox), shadcn Table and TanStack Table | Approved result order, projection, preferences, aggregation policy and inspection |
| Visualisation | Recharts line, area and bar | Units, period, references, exact alternatives, keyboard controls and masking |
| Information | Insight, evidence, status, objective and register compositions | Source, uncertainty, meaning and authorised actions |
| Specialist | Browser dialogs, responsive shell, flow and relationship graphics, allocation and interval marks | Non-modal docking, context preservation, privacy and geometry specific to the task |

Keep Base Nova as the single foundation. Studio presents the components individually and together in one coastal survey. When evaluating an alternative, use equal fictional inputs, name the missing capability, compare maintenance, keyboard use, narrow layouts, accessibility, licence and offline cost, then record the decision and retain regression tests. Retire the temporary comparison after review.
