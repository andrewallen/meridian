import { Action } from "./primitives";
import { useState } from "react";
import { ArrowUpRight, Network, List, History } from "lucide-react";
import { Panel, Choice } from "./components";
import { Facts, EntityLink } from "./patterns";
export type Entity = {
  label: string;
  kind: string;
  fact: string;
  history: [string, string][];
};
export type Edge = [number, number, string, string];
export function Explorer({
  entities,
  edges,
  selected: requested,
  select,
  inspect,
}: {
  entities: Entity[];
  edges: Edge[];
  selected: number;
  select: (n: number) => void;
  inspect: (n: number) => void;
}) {
  const [mode, view] = useState("Map");
  if (!entities.length)
    return <p role="status">No subjects available to explore.</p>;
  const selected = entities[requested] ? requested : 0;
  const current = entities[selected];
  // Keep existing option values for unique names. Duplicate names need distinct keys.
  const unique = new Set(entities.map((e) => e.label)).size === entities.length;
  const options = entities.map(({ label, kind }, index) => ({
    value: unique ? label : String(index),
    label: unique ? label : `${label} · ${kind} (${index + 1})`,
  }));
  const nodes = edges
    .flatMap(([a, b, forward, reverse]) =>
      a === selected
        ? [{ id: b, via: forward }]
        : b === selected
          ? [{ id: a, via: reverse }]
          : [],
    )
    .filter(({ id }) => entities[id]);
  return (
    <>
      <section className="wide">
        <header className="map-controls">
          <Choice
            label="Explore subject"
            value={options[selected].value}
            options={options}
            change={(v) =>
              select(options.findIndex((option) => option.value === v))
            }
          />
          <div className="modes">
            {["Map", "List", "Timeline"].map((m, i) => {
              const Icon = [Network, List, History][i];
              return (
                <Action
                  aria-pressed={m === mode}
                  onClick={() => view(m)}
                  key={m}
                >
                  <Icon />
                  {m}
                </Action>
              );
            })}
          </div>
        </header>
        {mode === "Timeline" ? (
          <ol className="events">
            {current.history.map(([date, text]) => (
              <li key={date}>
                <time>{date}</time>
                <span>{text}</span>
              </li>
            ))}
          </ol>
        ) : mode === "List" ? (
          nodes.map(({ id, via }) => (
            <EntityLink
              key={id}
              label={entities[id].label}
              sub={via}
              onOpen={() => select(id)}
            />
          ))
        ) : (
          <div className="network">
            <div className="hub">
              <small>{current.kind}</small>
              <strong>{current.label}</strong>
              <Action onClick={() => inspect(selected)}>
                Inspect <ArrowUpRight />
              </Action>
            </div>
            <div className="branches">
              {nodes.map(({ id, via }) => (
                <Action key={id} onClick={() => select(id)}>
                  <small>{via}</small>
                  {entities[id].label}
                </Action>
              ))}
            </div>
          </div>
        )}
      </section>
      <Panel title={current.label} action={() => inspect(selected)}>
        <Facts
          rows={[
            [current.kind, current.fact],
            ["Direct connections", nodes.length],
          ]}
        />
      </Panel>
      <Panel title="Explore a relationship">
        <p>
          Select a linked subject to bring it into focus. Map and List show the
          same connections. Timeline follows the selected subject.
        </p>
        <Action emphasis="text" disabled={!selected} onClick={() => select(0)}>
          Return to {entities[0].label}
        </Action>
      </Panel>
    </>
  );
}
