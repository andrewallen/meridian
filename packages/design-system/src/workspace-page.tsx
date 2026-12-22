import type { ReactNode, Ref, UIEventHandler } from "react";

export type WorkspacePageProps = {
  title: string;
  scope?: ReactNode;
  actions?: ReactNode;
  summary?: ReactNode;
  children?: ReactNode;
  id?: string;
  /** Optional destination for navigation back to the page heading. */
  headingId?: string;
  ref?: Ref<HTMLElement>;
  onScroll?: UIEventHandler<HTMLElement>;
};

/** The scrollable main landmark inside WorkspaceNavigation or RecordWorkspace. */
export function WorkspacePage({
  title,
  scope,
  actions,
  summary,
  children,
  id,
  headingId,
  ref,
  onScroll,
}: WorkspacePageProps) {
  return (
    <main
      className="m-workspace-main"
      id={id}
      ref={ref}
      tabIndex={0}
      onScroll={onScroll}
    >
      <header
        className="m-context-heading m-page-heading"
        id={headingId}
        tabIndex={headingId ? -1 : undefined}
      >
        <div>
          {scope != null && <small>{scope}</small>}
          <h1>{title}</h1>
        </div>
        {actions && <div className="m-context-actions">{actions}</div>}
      </header>
      {typeof summary === "string" || typeof summary === "number" ? (
        <div className="m-page-summary">
          <p>{summary}</p>
        </div>
      ) : summary}
      {children}
    </main>
  );
}
