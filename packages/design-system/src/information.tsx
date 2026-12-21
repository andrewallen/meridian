import { ChevronDown, ChevronRight } from "lucide-react";
import { sectionClass, Action } from "./primitives";
import { Badge } from "./ui/badge";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "./ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "./ui/collapsible";
import { Progress } from "./ui/progress";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import type { SectionTreatment } from "./components";
import { Status } from "./patterns";

type EvidenceAction = { label: string; open: () => void };
export type Evidence = {
  basis: "Reported" | "Recorded" | "Calculated" | "Estimated" | "Inferred";
  verification: "Verified" | "Unverified" | "Disputed";
  coverage: "Complete" | "Partial" | "Incomplete" | "Missing" | "Unknown";
  freshness: "Current" | "Ageing" | "Stale" | "Unknown";
  observed?: string;
  method: string;
  source: string;
  access: "Available" | "Pending" | "Unavailable" | "Restricted";
  actions?: readonly EvidenceAction[];
  limitation?: string;
  limitations?: string | readonly string[];
};
export function EvidencePanel({ evidence: e }: { evidence: Evidence }) {
  if (e.access === "Restricted") return <p>Evidence restricted</p>;
  const available = e.access === "Available";
  const limitations = [
    e.limitation,
    ...(typeof e.limitations === "string"
      ? [e.limitations]
      : (e.limitations ?? [])),
  ]
    .filter((text) => text?.trim())
    .join(" · ");
  const limited = ["Partial", "Incomplete", "Missing"].includes(e.coverage);
  const flags = [
    e.verification === "Disputed" && "Disputed",
    e.freshness === "Stale" && "Stale",
    limited && `${e.coverage} coverage`,
    limitations && "Limitations",
  ].filter(Boolean);
  return (
    <Collapsible className="m-evidence">
      <CollapsibleTrigger className="m-evidence-trigger">
        <ChevronDown className="m-disclosure-icon" aria-hidden="true" />
        <span>Evidence &amp; method</span>
        <Badge variant="secondary">{e.basis}</Badge>
        {!limited && <Badge variant="outline">{e.coverage} coverage</Badge>}
        {flags.length > 0 && (
          <span
            className={`m-evidence-flag m-evidence-flag-${e.verification === "Disputed" || e.coverage === "Missing" ? "bad" : "warn"}`}
          >
            {flags.join(" · ")}
          </span>
        )}
      </CollapsibleTrigger>
      <CollapsibleContent className="m-evidence-body">
        <dl>
          {[
            ["Source", e.source],
            ["Access", e.access],
            ["Verification", e.verification],
            ["Freshness", e.freshness],
            ["Observation", e.observed || "Date unknown"],
            ["Method", e.method],
            ["Limitations", limitations],
          ].map(
            ([name, value]) =>
              value && (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{value}</dd>
                </div>
              ),
          )}
        </dl>
        {available && e.actions && e.actions.length > 0 && (
          <div className="m-evidence-actions">
            {e.actions.map((action) => (
              <Action
                type="button"
                emphasis="text"
                key={action.label}
                onClick={action.open}
              >
                {action.label}
              </Action>
            ))}
          </div>
        )}
      </CollapsibleContent>
    </Collapsible>
  );
}
export type Disclosure = "Visible" | "Masked" | "Restricted";
export function Insight({
  title,
  finding,
  implication,
  evidence,
  disclosure = "Visible",
  attention = false,
}: {
  title: string;
  finding: ReactNode;
  implication?: ReactNode;
  evidence: Evidence;
  disclosure?: Disclosure;
  attention?: boolean;
}) {
  if (disclosure !== "Visible")
    return <div className="m-insight">Finding {disclosure.toLowerCase()}</div>;
  return (
    <Card as="article" className="m-insight">
      <CardHeader className="m-insight-head">
        <CardTitle>
          <h3>{title}</h3>
        </CardTitle>
        {attention && (
          <CardAction>
            <Status tone="review">Review</Status>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="m-insight-body">
        <p>{finding}</p>
        {implication && (
          <p>
            <strong>Implication</strong> · {implication}
          </p>
        )}
        <EvidencePanel evidence={evidence} />
      </CardContent>
    </Card>
  );
}
export function EditorialLead({
  kicker,
  title,
  deck,
  meta,
  rule = false,
  actions,
  children,
}: {
  kicker?: string;
  title: string;
  deck?: string;
  meta?: ReactNode;
  rule?: boolean;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div
      className={
        rule ? "m-editorial-lead m-editorial-rule" : "m-editorial-lead"
      }
    >
      {kicker && <div className="m-editorial-kicker">{kicker}</div>}
      <h2 className="m-editorial-title">{title}</h2>
      {deck && <p className="m-editorial-deck">{deck}</p>}
      {(meta != null || actions != null) && (
        <div className="m-editorial-meta">
          {meta}
          {actions}
        </div>
      )}
      {children}
    </div>
  );
}

export function EvidenceMargin({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <div className="m-editorial-margin" role="note" aria-label={title}>
      {title && <h3>{title}</h3>}
      {children}
    </div>
  );
}

export function ChartPanel({
  takeaway,
  scope,
  caption,
  treatment = "contained",
  period,
  unit,
  comparison,
  evidence,
  children,
  disclosure = "Visible",
}: {
  takeaway?: string;
  scope?: string;
  caption?: string;
  treatment?: SectionTreatment;
  period: string;
  unit: string;
  comparison?: string;
  evidence: Evidence;
  children: ReactNode;
  disclosure?: Disclosure;
}) {
  if (disclosure !== "Visible")
    return <p>Values and geometry {disclosure.toLowerCase()}.</p>;
  return (
    <div className={sectionClass("m-chart-panel", treatment)}>
      {takeaway && <h3 className="m-editorial-figure-title">{takeaway}</h3>}
      {scope && <p className="m-editorial-figure-sub">{scope}</p>}
      <div className="m-chart-meta">
        <Badge variant="secondary">{period}</Badge>
        <Badge variant="outline">{unit}</Badge>
        {comparison && <span className="m-chart-compare">{comparison}</span>}
      </div>
      {children}
      {caption && <p className="m-editorial-caption">{caption}</p>}
      <EvidencePanel evidence={evidence} />
    </div>
  );
}
export function Change({
  label,
  direction,
  interpretation,
}: {
  label: string;
  direction: "Increasing" | "Decreasing" | "Unchanged";
  interpretation: "Favourable" | "Adverse" | "Neutral" | "Unknown";
}) {
  return (
    <div className="m-change">
      {label} · {direction}{" "}
      <Status
        tone={
          interpretation === "Adverse"
            ? "review"
            : interpretation === "Favourable"
              ? "ok"
              : "unknown"
        }
      >
        {interpretation}
      </Status>
    </div>
  );
}
export function Objective({
  label,
  value,
  target,
  unit,
  limit = false,
}: {
  label: string;
  value: number | null;
  target: number;
  unit: string;
  limit?: boolean;
}) {
  const valid =
    value !== null &&
    Number.isFinite(value) &&
    Number.isFinite(target) &&
    target >= 0;
  return (
    <div className="m-target">
      <strong>{label}</strong> · {valid ? value : "Unknown"} {unit} ·{" "}
      {limit ? "Limit" : "Target"} {target} {unit}
      {valid && (
        <>
          {target > 0 && (
            <Progress
              aria-label={label}
              max={target}
              value={Math.max(0, Math.min(value, target))}
            />
          )}
          <Status
            tone={(limit ? value <= target : value >= target) ? "ok" : "review"}
          >
            {limit
              ? value > target
                ? "Above limit"
                : "Within limit"
              : value >= target
                ? "Reached"
                : "In progress"}
          </Status>
        </>
      )}
    </div>
  );
}

export function Timeline({
  events,
}: {
  events: readonly {
    date: string;
    dateTime?: string;
    label: string;
    description?: string;
    status?: { label: string; tone: "ok" | "review" | "critical" | "info" | "unknown" | "neutral" };
    open?: () => void;
    preview?: (trigger: ReactElement<ComponentProps<"button">>) => ReactNode;
  }[];
}) {
  if (!events.length) return <p>No dated events available.</p>;
  return (
    <ol role="list" className="m-events">
      {events.map(({ date, dateTime, label, description, status, open, preview }, i) => {
        const trigger = (
          <Action className="m-event-open" onClick={preview ? undefined : open}>
            {label}
            <ChevronRight aria-hidden="true" />
          </Action>
        );
        return (
        <li key={i} data-severity={status?.tone ?? "info"}>
          <time dateTime={dateTime}>{date}</time>
          <span className="m-event-marker" aria-hidden="true" />
          <div>
            {preview ? preview(trigger) : open ? trigger : <strong>{label}</strong>}
            {description && <p>{description}</p>}
            {status && <Status tone={status.tone}>{status.label}</Status>}
          </div>
        </li>
        );
      })}
    </ol>
  );
}

export function GoalAction({
  label,
  value,
  attention,
  open,
}: {
  label: string;
  value: number | null;
  attention: boolean;
  open: () => void;
}) {
  return (
    <Action className="goal" onClick={open}>
      <span>
        {label}
        <small>{value === null ? "Unknown" : value + "%"}</small>
      </span>
      {value !== null && (
        <Progress aria-label={label} value={value} data-attention={attention} />
      )}
    </Action>
  );
}
