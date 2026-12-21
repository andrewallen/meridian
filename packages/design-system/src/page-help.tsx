import * as React from "react";
import { ArrowRight, ArrowUpRight, CircleHelp } from "lucide-react";
import { Modal } from "./components";
import { QuietDisclosure } from "./system-ops";
import { Button } from "./ui/button";
import { cn } from "./ui/cn";

export interface PageHelpTabContext {
  label: string;
  summary: string;
}

export interface PageHelpQuestion {
  id: string;
  question: string;
  destinationLabel?: string;
  destinationHint?: string;
  onSelect?: () => void;
}

export interface PageHelpSectionSummary {
  id: string;
  label: string;
  summary: string;
  active?: boolean;
  onSelect?: () => void;
}

export interface PageHelpDistinction {
  term: string;
  explanation: string;
}

export interface PageHelpFlowStep {
  label: string;
  detail?: string;
}

export interface PageHelpRelatedLink {
  id: string;
  label: string;
  reason: string;
  onSelect: () => void;
}

export interface PageHelpTriggerProps {
  onClick: () => void;
  label?: string;
  expanded?: boolean;
  opensDialog?: boolean;
  className?: string;
}

/**
 * Consistent, unobtrusive control placed in a workspace PageHeader to open
 * the contextual guidance side panel without competing with primary actions.
 */
export function PageHelpTrigger({
  onClick,
  label = "How to use this page",
  expanded = false,
  opensDialog = true,
  className,
}: PageHelpTriggerProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="xs"
      aria-haspopup={opensDialog ? "dialog" : undefined}
      aria-expanded={expanded}
      onClick={onClick}
      className={cn("m-help-trigger", className)}
    >
      <CircleHelp className="m-help-trigger-icon" aria-hidden="true" />
      <span>{label}</span>
    </Button>
  );
}

export interface PageHelpSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  initialWidth?: number;
  currentTab?: PageHelpTabContext;
  whyUse: string;
  keyboardShortcuts?: readonly PageHelpFlowStep[];
  whenToUse?: readonly string[];
  questions?: readonly PageHelpQuestion[];
  flow?: {
    heading?: string;
    steps: readonly PageHelpFlowStep[];
    note?: string;
  };
  understanding?: {
    heading?: string;
    body: readonly string[];
  };
  planningAhead?: {
    heading?: string;
    body: readonly string[];
  };
  cautions?: readonly string[];
  sections?: readonly PageHelpSectionSummary[];
  distinctions?: readonly PageHelpDistinction[];
  distinctionsHeading?: string;
  relatedPages?: readonly PageHelpRelatedLink[];
}

/**
 * Reusable contextual guidance side panel built on Meridian's accessible Modal.
 * Preserves underlying page state, supports Escape/backdrop dismissal and focus
 * restoration, adapts to narrow screens and light/dark themes.
 */
export function PageHelpSheet({
  open,
  onClose,
  title,
  initialWidth = 460,
  ...content
}: PageHelpSheetProps) {
  if (!open) return null;

  return (
    <Modal
      side
      resizable={false}
      initialWidth={initialWidth}
      title={title}
      close={onClose}
    >
      <PageHelpContent title={title} {...content} />
    </Modal>
  );
}

export function PageHelpContent({
  currentTab,
  whyUse,
  whenToUse = [],
  questions = [],
  flow,
  understanding,
  planningAhead,
  keyboardShortcuts = [],
  cautions = [],
  sections = [],
  distinctions = [],
  distinctionsHeading = "Key terms & distinctions",
  relatedPages = [],
}: Omit<PageHelpSheetProps, "open" | "onClose">) {
  return (
    <div className="m-help-body">
      {currentTab && (
        <section className="m-help-current" aria-label="Current section">
          <p className="m-help-kicker">You are viewing {currentTab.label}</p>
          <p className="m-help-current-text">{currentTab.summary}</p>
        </section>
      )}

      <section className="m-help-section">
        <h3 className="m-help-heading">Why use this page?</h3>
        <p className="m-help-lead">{whyUse}</p>
        {whenToUse.length > 0 && (
          <>
            <h4 className="m-help-subhead">When to open it</h4>
            <ul className="m-help-list">
              {whenToUse.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </>
        )}
      </section>

      {questions.length > 0 && (
        <section className="m-help-section">
          <h3 className="m-help-heading">Questions you can answer</h3>
          <ul className="m-help-questions">
            {questions.map((q) => (
              <li key={q.id}>
                {q.onSelect ? (
                  <Button
                    type="button"
                    variant="ghost"
                    className="m-help-q-btn"
                    onClick={q.onSelect}
                  >
                    <span className="m-help-q-copy">
                      <span className="m-help-q-text">{q.question}</span>
                      {(q.destinationLabel || q.destinationHint) && (
                        <span className="m-help-q-dest">
                          {q.destinationLabel}
                          {q.destinationLabel && q.destinationHint ? " · " : ""}
                          {q.destinationHint}
                        </span>
                      )}
                    </span>
                    <ArrowRight className="m-help-q-icon" aria-hidden="true" />
                  </Button>
                ) : (
                  <div className="m-help-q-static">
                    <span className="m-help-q-text">{q.question}</span>
                    {(q.destinationLabel || q.destinationHint) && (
                      <span className="m-help-q-dest">
                        {q.destinationLabel}
                        {q.destinationLabel && q.destinationHint ? " · " : ""}
                        {q.destinationHint}
                      </span>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {flow && flow.steps.length > 0 && (
        <section className="m-help-section">
          <h3 className="m-help-heading">
            {flow.heading || "How information flows"}
          </h3>
          <ol className="m-help-flow">
            {flow.steps.map((step, idx) => (
              <li key={idx} className="m-help-flow-step">
                <span className="m-help-flow-num" aria-hidden="true">
                  {idx + 1}
                </span>
                <span className="m-help-flow-copy">
                  <span className="m-help-flow-label">{step.label}</span>
                  {step.detail && (
                    <span className="m-help-flow-detail">{step.detail}</span>
                  )}
                </span>
              </li>
            ))}
          </ol>
          {flow.note && <p className="m-help-note">{flow.note}</p>}
        </section>
      )}

      {understanding && understanding.body.length > 0 && (
        <section className="m-help-section">
          <h3 className="m-help-heading">
            {understanding.heading || "Understanding your position"}
          </h3>
          <div className="m-help-prose">
            {understanding.body.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>
        </section>
      )}

      {planningAhead && planningAhead.body.length > 0 && (
        <section className="m-help-section">
          <h3 className="m-help-heading">
            {planningAhead.heading || "Planning ahead"}
          </h3>
          <div className="m-help-prose">
            {planningAhead.body.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>
        </section>
      )}

      {cautions.length > 0 && (
        <section className="m-help-caution">
          <h3 className="m-help-heading">What to be aware of</h3>
          <ul className="m-help-list">
            {cautions.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </section>
      )}

      {(sections.length > 0 || distinctions.length > 0) && (
        <div className="m-help-disclosures">
          {sections.length > 0 && (
            <QuietDisclosure
              title="Sections on this page"
              count={sections.length}
              subtitle="What each tab covers"
            >
              <ul className="m-help-sections">
                {sections.map((sec) => (
                  <li
                    key={sec.id}
                    className="m-help-sec-item"
                    data-active={sec.active ? "true" : undefined}
                  >
                    <div className="m-help-sec-head">
                      <span className="m-help-sec-name">
                        {sec.label}
                        {sec.active && (
                          <span className="m-help-sec-tag">Viewing</span>
                        )}
                      </span>
                      {sec.onSelect && !sec.active && (
                        <Button
                          type="button"
                          variant="link"
                          size="xs"
                          className="m-quiet-link"
                          aria-label={`Open ${sec.label}`}
                          onClick={sec.onSelect}
                        >
                          <span className="m-quiet-link-label">Open</span>
                          <ArrowRight
                            className="m-quiet-link-icon"
                            aria-hidden="true"
                          />
                        </Button>
                      )}
                    </div>
                    <p className="m-help-sec-desc">{sec.summary}</p>
                  </li>
                ))}
              </ul>
            </QuietDisclosure>
          )}

          {distinctions.length > 0 && (
            <QuietDisclosure
              title={distinctionsHeading}
              count={distinctions.length}
              subtitle="How to read the information"
            >
              <dl className="m-help-terms">
                {distinctions.map((d, idx) => (
                  <div key={idx} className="m-help-term-row">
                    <dt>{d.term}</dt>
                    <dd>{d.explanation}</dd>
                  </div>
                ))}
              </dl>
            </QuietDisclosure>
          )}
        </div>
      )}

      {relatedPages.length > 0 && (
        <section className="m-help-section m-help-related-sec">
          <h3 className="m-help-heading">Related pages</h3>
          <ul className="m-help-related">
            {relatedPages.map((rel) => (
              <li key={rel.id}>
                <Button
                  type="button"
                  variant="ghost"
                  className="m-help-related-btn"
                  onClick={rel.onSelect}
                >
                  <span className="m-help-q-copy">
                    <span className="m-help-q-text">{rel.label}</span>
                    <span className="m-help-q-dest">{rel.reason}</span>
                  </span>
                  <ArrowUpRight className="m-help-q-icon" aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {keyboardShortcuts.length > 0 && (
        <section className="m-help-section">
          <h3 className="m-help-heading">Keyboard shortcuts</h3>
          <dl className="m-help-terms">
            {keyboardShortcuts.map(({ label, detail }) => (
              <div key={label} className="m-help-term-row">
                <dt>{label}</dt>
                <dd>{detail}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}
