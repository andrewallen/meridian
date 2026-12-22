import { ChevronDown, ChevronRight } from "lucide-react";
import { Action } from "./primitives";
import { Badge } from "./ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "./ui/collapsible";
import type { ComponentProps, ReactElement, ReactNode } from "react";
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
