import * as React from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  CircleDashed,
} from "lucide-react";
import { Button } from "./ui/button";
import { statusTone as severity, metricUnavailable } from "./primitives";
import { CollapsibleSection, Notice, type NoticeTone } from "./surfaces";
import { cn } from "./ui/cn";

export type OpsTone = "ok" | "warn" | "bad" | "muted" | "accent";

function StatusDot({ tone }: { tone?: OpsTone }) {
  return <span aria-hidden="true" className="m-ops-dot" data-severity={severity(tone)} data-tone={tone} />;
}

export function QuietLink({
  children,
  onClick,
  mono = false,
  arrow = "right",
  muted = false,
  disabled = false,
  className,
  title,
  "aria-label": ariaLabel,
}: {
  children: React.ReactNode;
  onClick: () => void;
  mono?: boolean;
  arrow?: "right" | "up-right" | "none";
  muted?: boolean;
  disabled?: boolean;
  className?: string;
  title?: string;
  "aria-label"?: string;
}) {
  return (
    <Button
      type="button"
      variant="link"
      size="xs"
      disabled={disabled}
      title={title}
      aria-label={ariaLabel}
      onClick={onClick}
      className={cn(
        "m-quiet-link",
        mono && "m-quiet-link-mono",
        muted && "m-quiet-link-muted",
        className,
      )}
    >
      <span className="m-quiet-link-label">{children}</span>
      {arrow === "right" && (
        <ArrowRight className="m-quiet-link-icon" aria-hidden="true" />
      )}
      {arrow === "up-right" && (
        <ArrowUpRight className="m-quiet-link-icon" aria-hidden="true" />
      )}
    </Button>
  );
}

export type OpsStatusItem = {
  id: string;
  label?: string;
  value: React.ReactNode;
  tone?: OpsTone;
  mono?: boolean;
  onSelect?: () => void;
  ariaLabel?: string;
};

function StatusValue({item}: {item: OpsStatusItem}) {
  return (
    <>
      {item.tone && item.tone !== "muted" && (
        <StatusDot tone={item.tone} />
      )}
      {item.label && <><span className="m-ops-strip-k">{item.label}</span>{" "}</>}
      <span className="m-ops-strip-v">{metricUnavailable(item.value) ? "Unavailable" : item.value}</span>
    </>
  );
}

export function OpsStatusStrip({
  items,
  label = "Operational status",
}: {
  items: readonly OpsStatusItem[];
  label?: string;
}) {
  if (!items.length) return null;
  return (
    <div className="m-ops-strip" role="region" aria-label={label}>
      <ul className="m-ops-strip-list">
        {items.map((item) => (
          <li key={item.id} className="m-ops-strip-item">
            {item.onSelect ? (
              <Button
                type="button"
                variant="link"
                size="xs"
                className={cn(
                  "m-ops-strip-btn",
                  item.mono && "mono",
                )}
                data-severity={severity(item.tone)} data-tone={item.tone}
                aria-label={item.ariaLabel}
                onClick={item.onSelect}
              >
                <StatusValue item={item} />
              </Button>
            ) : (
              <span
                className={cn("m-ops-strip-cell", item.mono && "mono")}
                data-severity={severity(item.tone)} data-tone={item.tone}
              >
                <StatusValue item={item} />
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function StageBrief({
  kicker,
  title,
  summary,
  caution,
  action,
  next,
}: {
  kicker?: string;
  title: string;
  summary: React.ReactNode;
  caution?: React.ReactNode;
  action?: React.ReactNode;
  next?: { label: string; onSelect: () => void };
}) {
  const trailing = action ?? (next ? <QuietLink onClick={next.onSelect}>{next.label}</QuietLink> : null);
  return (
    <header className="m-stage-brief">
      <div className="m-stage-brief-copy">
        {kicker && <p className="m-stage-brief-kicker">{kicker}</p>}
        <h2 className="m-stage-brief-title">{title}</h2>
        <p className="m-stage-brief-summary">{summary}</p>
        {caution && <p className="m-stage-brief-caution">{caution}</p>}
      </div>
      {trailing && <div className="m-stage-brief-next">{trailing}</div>}
    </header>
  );
}

export type PipelineStage = {
  id: string;
  step: string;
  name: string;
  role: string;
  summary?: string;
  metric?: string;
  status: OpsTone;
  statusLabel: string;
  active?: boolean;
  metrics?: readonly { label: string; value: string }[];
  onSelect?: () => void;
};

export function PipelineTrack({
  stages,
  detailed = false,
  columns = 6,
  label = "Information flow pipeline",
}: {
  stages: readonly PipelineStage[];
  detailed?: boolean;
  columns?: 4 | 6;
  label?: string;
}) {
  if (!stages.length) return null;
  return (
    <nav
      aria-label={label}
      className={cn(
        "m-pipeline",
        detailed && "m-pipeline-detailed",
        !detailed && columns === 4 && "m-pipeline-4",
      )}
    >
      <ol className="m-pipeline-list">
        {stages.map((stage, idx) => (
          <li
            key={stage.id}
            className="m-pipeline-item"
            data-last={idx === stages.length - 1 ? "true" : undefined}
          >
            <Button
              type="button"
              variant="ghost"
              data-severity={severity(stage.status)} data-tone={stage.status}
              data-active={stage.active ? "true" : undefined}
              className="m-pipeline-node"
              onClick={stage.onSelect}
            >
              <span className="m-pipeline-head">
                <span className="m-pipeline-step">{stage.step}</span>
                <span className="m-pipeline-status" data-severity={severity(stage.status)} data-tone={stage.status}>
                  <StatusDot tone={stage.status} />
                  <span>{stage.statusLabel}</span>
                </span>
              </span>
              <span className="m-pipeline-name">{stage.name}</span>
              <span className="m-pipeline-role">{stage.role}</span>
              {detailed && stage.summary && (
                <span className="m-pipeline-summary">{stage.summary}</span>
              )}
              {detailed && stage.metrics && stage.metrics.length > 0 ? (
                <span className="m-pipeline-metrics">
                  {stage.metrics.map((m, i) => (
                    <span key={i} className="m-pipeline-kv">
                      <span>{m.label}</span>
                      <span className="m-pipeline-kv-val">{m.value}</span>
                    </span>
                  ))}
                </span>
              ) : (
                stage.metric && (
                  <span className="m-pipeline-foot">
                    <span className="m-pipeline-metric">{stage.metric}</span>
                    <ChevronRight className="m-pipeline-chev" aria-hidden="true" />
                  </span>
                )
              )}
            </Button>
            {!detailed && idx < stages.length - 1 && (
              <span className="m-pipeline-connector" aria-hidden="true">
                <ChevronRight className="m-pipeline-arrow" />
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export type FindingItem = {
  id: string;
  severity: OpsTone;
  severityLabel: string;
  layer?: string;
  title: string;
  detail?: string;
  actionLabel?: string;
  actionArrow?: "right" | "up-right" | "none";
  actionAriaLabel?: string;
  onAction?: () => void;
};

export function FindingList({
  items,
  emptyTitle = "No open exceptions",
  emptyDetail = "Every automated check that ran passed without flagged gaps.",
}: {
  items: readonly FindingItem[];
  emptyTitle?: string;
  emptyDetail?: string;
}) {
  if (!items.length) {
    return (
      <div className="m-finding-empty" role="status">
        <StatusDot tone="ok" />
        <div className="m-min-width-0">
          <div className="m-finding-empty-title">{emptyTitle}</div>
          <div className="m-finding-empty-detail">{emptyDetail}</div>
        </div>
      </div>
    );
  }
  return (
    <ul className="m-finding-list">
      {items.map((item) => (
        <li
          key={item.id}
          className="m-finding-row"
          data-finding={item.severity}
        >
          <div className="m-finding-main">
            <div className="m-finding-meta">
              <span className="m-finding-sev" data-severity={severity(item.severity)} data-tone={item.severity}>
                <StatusDot tone={item.severity} />
                {item.severityLabel}
              </span>
              {item.layer && (
                <span className="m-finding-layer">{item.layer}</span>
              )}
            </div>
            <div className="m-strong m-finding-title">{item.title}</div>
            {item.detail && (
              <div className="m-finding-detail">{item.detail}</div>
            )}
          </div>
          {item.actionLabel && item.onAction && (
            <div className="m-finding-action">
              <QuietLink
                arrow={item.actionArrow ?? "right"}
                aria-label={item.actionAriaLabel}
                onClick={item.onAction}
              >
                {item.actionLabel}
              </QuietLink>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

export type ScorecardItem = {
  label: string;
  description: string;
  tone: OpsTone;
  statusLabel: string;
  onSelect: () => void;
};

export function ScorecardList({
  items,
}: {
  items: readonly ScorecardItem[];
}) {
  return (
    <div className="m-scorecard">
      {items.map((item) => (
        <Button
          key={item.label}
          type="button"
          variant="ghost"
          className="m-scorecard-row"
          onClick={item.onSelect}
        >
          <span className="m-scorecard-lead">
            <StatusDot tone={item.tone} />
            <span className="m-scorecard-copy">
              <span className="m-scorecard-name">{item.label}</span>
              <span className="m-scorecard-desc">{item.description}</span>
            </span>
          </span>
          <span className="m-scorecard-trail" data-severity={severity(item.tone)} data-tone={item.tone}>
            <span className="m-scorecard-state">{item.statusLabel}</span>
            <ChevronRight className="m-scorecard-chev" aria-hidden="true" />
          </span>
        </Button>
      ))}
    </div>
  );
}

export function TrustBoundary({
  title = "Verified vs. uncertain",
  subtitle = "What a passing build proves automatically, and where human review still governs.",
  verifiedTitle = "Verified automatically",
  verified,
  uncertainTitle = "Requires judgement or manual checks",
  uncertain,
}: {
  title?: string;
  subtitle?: string;
  verifiedTitle?: string;
  verified: readonly string[];
  uncertainTitle?: string;
  uncertain: readonly string[];
}) {
  return (
    <aside className="m-trust-boundary" aria-label={title}>
      <header className="m-trust-head">
        <h3 className="m-trust-title">{title}</h3>
        <p className="m-trust-sub">{subtitle}</p>
      </header>
      <div className="m-trust-group">
        <p className="m-trust-group-label" data-tone="ok">
          {verifiedTitle}
        </p>
        <ul className="m-trust-list">
          {verified.map((line, i) => (
            <li key={i}>
              <Check className="m-trust-icon" data-tone="ok" aria-hidden="true" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="m-trust-group">
        <p className="m-trust-group-label" data-tone="muted">
          {uncertainTitle}
        </p>
        <ul className="m-trust-list">
          {uncertain.map((line, i) => (
            <li key={i}>
              <CircleDashed className="m-trust-icon" data-tone="muted" aria-hidden="true" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

export function QuietDisclosure({
  title,
  count,
  subtitle,
  defaultOpen = false,
  children,
}: {
  title: string;
  count?: number | string;
  subtitle?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  return (
    <CollapsibleSection
      quiet
      summary={title}
      count={count}
      subtitle={subtitle}
      defaultOpen={defaultOpen}
    >
      {children}
    </CollapsibleSection>
  );
}

type Options = {
  items: readonly { id: string; label: string; count?: number | string }[];
  active?: string;
  onChange: (id: string) => void;
};

function OptionsList({items, active, onChange, kind}: Options & {kind:"navigation"|"filter"|"preset"}) {
  const navigation = kind === "navigation";
  const preset = kind === "preset";
  const style = navigation ? "m-subnav-item" : preset ? "m-preset-chip" : "m-filter-tab";
  return items.map(item => {
    const current = active === item.id;
    return (
      <Button
        key={item.id}
        type="button"
        variant={preset ? "outline" : "ghost"}
        size={navigation ? undefined : "xs"}
        aria-pressed={preset ? undefined : current}
        data-active={current ? "true" : undefined}
        className={style}
        onClick={() => onChange(item.id)}
      >
        {navigation ? <span>{item.label}</span> : item.label}
        {navigation && item.count != null && (
          <span className="m-subnav-count" aria-hidden="true">{item.count}</span>
        )}
      </Button>
    );
  });
}

export function SubNavBar({
  items,
  active,
  onChange,
  label = "Section views",
}: {
  items: readonly { id: string; label: string; count?: number | string }[];
  active: string;
  onChange: (id: string) => void;
  label?: string;
}) {
  return (
    <nav className="m-subnav" aria-label={label}>
      <OptionsList kind="navigation" items={items} active={active} onChange={onChange} />
    </nav>
  );
}

export function FilterTabs({
  items,
  active,
  onChange,
  label = "Filter",
}: {
  items: readonly { id: string; label: string }[];
  active: string;
  onChange: (id: string) => void;
  label?: string;
}) {
  return (
    <div className="m-filter-tabs" role="group" aria-label={label}>
      <OptionsList kind="filter" items={items} active={active} onChange={onChange} />
    </div>
  );
}

export function PresetChips({
  items,
  active,
  onSelect,
  label = "Run preset",
}: {
  items: readonly { id: string; label: string }[];
  active?: string;
  onSelect: (id: string) => void;
  label?: string;
}) {
  if (!items.length) return null;
  return (
    <div className="m-preset-bar" role="group" aria-label={label}>
      <span className="m-preset-label">{label}</span>
      <div className="m-preset-list">
        <OptionsList kind="preset" items={items} active={active} onChange={onSelect} />
      </div>
    </div>
  );
}

export type SummaryFilterItem = {
  id: string;
  label: string;
  description: string;
  metric: string;
  status: OpsTone;
  statusLabel: string;
  active: boolean;
  onSelect: () => void;
};

export function SummaryFilterGrid({
  items,
  label = "Summary filters",
}: {
  items: readonly SummaryFilterItem[];
  label?: string;
}) {
  if (!items.length) return null;
  return (
    <div className="m-summary-filters" role="group" aria-label={label}>
      {items.map((item) => (
        <Button
          key={item.id}
          type="button"
          variant="ghost"
          aria-pressed={item.active}
          data-severity={severity(item.status)} data-tone={item.status}
          data-active={item.active ? "true" : undefined}
          className="m-summary-filter"
          onClick={item.onSelect}
        >
          <span className="m-summary-filter-head">
            <span className="m-summary-filter-label">{item.label}</span>
            <span className="m-pipeline-status" data-severity={severity(item.status)} data-tone={item.status}>
              <StatusDot tone={item.status} />
              <span>{item.statusLabel}</span>
            </span>
          </span>
          <span className="m-summary-filter-desc">{item.description}</span>
          <span className="m-summary-filter-metric">{item.metric}</span>
        </Button>
      ))}
    </div>
  );
}

export function StatStrip({
  items,
}: {
  items: readonly {
    label: string;
    value: React.ReactNode;
    tone?: OpsTone;
    mono?: boolean;
  }[];
}) {
  return (
    <dl className="m-stat-strip">
      {items.map((item) => (
        <div key={item.label} className="m-stat-cell">
          <dt>{item.label}</dt>
          <dd data-severity={severity(item.tone)} data-tone={item.tone} className={item.mono ? "mono" : undefined}>
            {item.tone && item.tone !== "muted" && (
              <StatusDot tone={item.tone} />
            )}
            <span>{metricUnavailable(item.value) ? "Unavailable" : item.value}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

export type ReadinessGroup = {
  title: string;
  tone: OpsTone;
  statusLabel: string;
  rows: readonly { label: string; value: React.ReactNode; mono?: boolean }[];
  note?: React.ReactNode;
};

export function ReadinessGrid({
  groups,
}: {
  groups: readonly ReadinessGroup[];
}) {
  return (
    <div className="m-readiness-grid">
      {groups.map((g) => (
        <section key={g.title} className="m-readiness-card">
          <header className="m-readiness-head">
            <h3>{g.title}</h3>
            <span className="m-readiness-state" data-severity={severity(g.tone)} data-tone={g.tone}>
              <StatusDot tone={g.tone} />
              {g.statusLabel}
            </span>
          </header>
          <dl className="m-readiness-dl">
            {g.rows.map((r) => (
              <div key={r.label} className="m-readiness-row">
                <dt>{r.label}</dt>
                <dd className={r.mono ? "mono" : undefined}>{r.value}</dd>
              </div>
            ))}
          </dl>
          {g.note && <p className="m-readiness-note">{g.note}</p>}
        </section>
      ))}
    </div>
  );
}

export function QuietBanner({
  tone = "muted",
  label,
  detail,
  action,
}: {
  tone?: OpsTone;
  label: React.ReactNode;
  detail?: React.ReactNode;
  action?: React.ReactNode;
}) {
  const tones: Record<OpsTone, NoticeTone> = {
    muted: "default", ok: "ok", accent: "info", warn: "review", bad: "critical",
  };
  return (
    <Notice quiet role="note" tone={tones[tone]} title={label} action={action}>
      {detail}
    </Notice>
  );
}

export function RuntimeStatusCard({
  heading = "System & runtime",
  statusLabel,
  statusTone = "muted",
  timing,
  loadedAt,
  primaryLink,
  actions,
}: {
  heading?: string;
  statusLabel: React.ReactNode;
  statusTone?: OpsTone;
  timing?: React.ReactNode;
  loadedAt?: React.ReactNode;
  primaryLink?: {
    label: string;
    description?: string;
    onSelect: () => void;
  };
  actions?: React.ReactNode;
}) {
  return (
    <section className="m-runtime-card" aria-label={heading}>
      <header className="m-runtime-head">
        <div className="m-runtime-status">
          <StatusDot tone={statusTone} />
          <span className="m-runtime-label" data-severity={severity(statusTone)} data-tone={statusTone}>
            {statusLabel}
          </span>
        </div>
        {timing && <span className="m-runtime-timing">{timing}</span>}
      </header>
      {loadedAt && <p className="m-runtime-meta">{loadedAt}</p>}
      {primaryLink && (
        <Button
          type="button"
          variant="ghost"
          className="m-runtime-link"
          onClick={primaryLink.onSelect}
        >
          <span className="m-runtime-link-copy">
            <span className="m-runtime-link-title">{primaryLink.label}</span>
            {primaryLink.description && (
              <span className="m-runtime-link-desc">{primaryLink.description}</span>
            )}
          </span>
          <ChevronRight className="m-runtime-link-chev" aria-hidden="true" />
        </Button>
      )}
      {actions && <div className="m-runtime-actions">{actions}</div>}
    </section>
  );
}
