# Working on Meridian

Read DESIGN.md and REVIEW.md first. Keep the system small enough for independent consumers. Meridian Studio is the only interactive reference. Keep other applications and operational materials outside this repository. Compose existing Meridian components for application changes. Put new chart renderers and reusable visual patterns in Meridian first. Keep domain labels, data and calculations in the application. Run npm run versions after committing a version change. Put shared presentation in packages/design-system/src. Studio navigation, identities and fictional fixtures belong in apps/studio/src. Keep calculations and permissions with their consumer.

Use invented examples only. Only independently authored generic application source reviewed for ownership and private information belongs under apps. Keep live records, operational repositories and their histories, screenshots of live interfaces, private paths, provider extracts, employer-owned code, corporate identifiers, deployment configuration and local adapters outside Meridian. Review generated output separately. Only shared packages may be workspace dependencies. Put fictional fixtures in Studio. Use declared workspace dependencies and the package exports. Keep one root lockfile and private workspace manifests. Avoid external fonts, analytics, runtime requests, embedded secrets and application-specific dependencies. A private repository does not authorise cross-environment distribution.

Edit source, then build the HTML. Never hand-edit generated output. Use npm ci with the committed lockfile. Run npm test with the matching local Chromium. Check affected views in both themes and privacy states against the seven release scenarios in REVIEW.md, including the register to document return in Studio and the extracted starter. Exercise keyboard focus, incomplete values and overlay dismissal. Review the size of dist/index.html. Keep temporary screenshots out of source control.

Maintain the explicit portable file list in tools/source.mjs when the supported source surface changes. Update the design contract only for a changed decision. Record meaningful changes in CHANGELOG.md. Before release review staged paths, test the exact built artifact and record its checksum. Do not copy a release to a consumer without an explicit adoption decision.

## Presentation ownership

Meridian is the only implementation site for controls, visualisations, interaction patterns, themes and layout styles. Consumers compose those controls and provide approved data, labels, calculations, disclosure, destinations and actions. Extend the library first even for one consumer. Include fictional Studio examples and tests. Run npm run check and npm test. Never add an application stylesheet, native control, inline style, new renderer or local UI dependency. Do not expand the Studio preview exceptions. Use existing shared CSS classes or a typed variant. Review any changed dynamic class bindings against the package. Do not regenerate a baseline to silence a failure.

## Interface generation

1. Identify the decision, evidence, unit, time range, uncertainty and approved disclosure before choosing a control. Follow [Choose an interaction](PORTABLE.md#choose-an-interaction). Keep the integrated Example usable through the shared stylesheet alone. Preserve the portable starter and conformance tests when changing the public API.
2. Reuse a Meridian pattern and semantic tokens. Keep domain logic local. If a pattern is missing, extend Meridian first, document the API and demonstrate it with fictional data in Studio.
3. Compare any proposed upstream component against the existing one on equal inputs. Require a capability or maintenance benefit, dependency and licence review, measured offline cost and tests before promotion.
4. Test dismissal and focus, context preservation, missing versus zero, masking, light and dark, and narrow and wide layouts. Run npm run check, npm test and npm run audit:ui. Investigate violations and document residual risks. Use COVERAGE.md to review the public API surface. Keep DESIGN.md authoritative for defaults, PORTABLE.md for usage and MIGRATION.md for upgrades and rollback. Compile the copyable Studio examples against the extracted package.

## Foundation ownership

Treat `packages/design-system/src/ui` as owned vendor source. Keep it close to stock shadcn/ui Base Nova (`base-nova`) using `packages/design-system/components.json`. Preserve attribution and record every adaptation in `src/ui/provenance.json`. Update npm engines (`@base-ui/react`, `echarts`, `@tanstack/react-table`, `lucide-react`, `tailwindcss`, `react-markdown`, `remark-gfm`, `diff`, `fuse.js`) separately from deliberate template refreshes.

1. Reuse a Meridian pattern.
2. Add a stock `base-nova` component to `src/ui` and wrap it thinly.
3. Configure or extend an existing engine.
4. Write custom interaction or SVG code only with a rationale in `src/foundation.tsx`.

Prefer mapped Tailwind tokens to new `[data-slot=…]` overrides in hand-authored CSS. Preserve the density policy. Consumers import public Meridian patterns only. Review native interaction code and visualisations for opportunities to retire them. Never expose unapproved data through chart scales, search indices or interaction state.
