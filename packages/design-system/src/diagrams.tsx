import { GraphChart } from "echarts/charts";
import { engineBox, enginePoint, EnginePlot, type Size } from "./engine";
import { useConcealed } from "./portal";
import { Action, chartHover } from "./primitives";

type Tone = "ok" | "warn" | "bad" | "accent" | "purple" | "muted";

function diagramTone(tone: Tone) {
  return {
    ok: "var(--ok)",
    warn: "var(--warn)",
    bad: "var(--bad)",
    accent: "var(--accent)",
    purple: "var(--purple)",
    muted: "var(--muted)",
  }[tone];
}

function ToneMarker({ tone }: { tone: Tone }) {
  return (
    <span
      aria-hidden="true"
      className="dot"
      style={{ background: diagramTone(tone) }}
    />
  );
}

const relationshipParts = [GraphChart];

export function RelationshipDiagram({
  hubTitle,
  hubSub,
  hubVal: hubValue,
  nodes: allNodes,
  selectedId,
  onSelect,
  concealed: concealedProp,
}: {
  hubTitle: string;
  hubSub: string;
  hubVal: string;
  nodes: {
    id: string;
    label: string;
    sub: string;
    val: string;
    tone: Tone;
    relation?: string;
  }[];
  selectedId: string;
  onSelect: (id: string) => void;
  concealed?: boolean;
}) {
  // Names, relations and statuses stay. Only the values are withheld.
  const concealed = useConcealed(concealedProp);
  const hubVal = concealed ? "Hidden" : hubValue;
  const nodes = concealed
    ? allNodes.map((node) => ({ ...node, val: "Hidden" }))
    : allNodes;
  const visible = nodes.slice(0, 6);
  const selected = nodes.findIndex((node) => node.id === selectedId);
  if (selected >= visible.length) visible[visible.length - 1] = nodes[selected];
  const omitted = nodes.filter((node) => !visible.includes(node));
  const hubText = [hubTitle, hubSub, hubVal].join(" · ");
  const selection = (node: (typeof visible)[number]) => {
    const description = [node.label, node.sub, node.val, node.relation].filter(Boolean).join(" · ");
    return {
      "data-chart-tip": description,
      "aria-label": description,
      "aria-pressed": selectedId === node.id,
      onClick: () => onSelect(node.id),
    };
  };
  const rowCount = Math.max(1, Math.ceil(visible.length / 2));
  const viewH = 150 + (rowCount - 1) * 100;
  const drawDiagram = ({ width }: Size) => {
    // A fixed Cartesian layout keeps both columns centred as nodes come and go.
    // ECharts positions the symbols and links. Only the focus targets need boxes.
    const data = [
      {
        value: [0, 0], symbolSize: [width * .22, 112],
        label: { formatter: () => `{title|${hubTitle}}\n{sub|${hubSub}}\n{value|${hubVal}}` },
      },
      ...visible.map((node, index) => {
        const right = index % 2;
        const count = right ? Math.floor(visible.length / 2) : rowCount;
        const active = selectedId === node.id;
        const detail = [node.relation, node.sub].filter(Boolean).join(" · ");
        return {
          value: [right ? 1 : -1, Math.floor(index / 2) - (count - 1) / 2],
          symbolSize: [width * .28, 78],
          itemStyle: active ? {
            color: "var(--accent-soft)", borderColor: "var(--accent)", borderWidth: 2,
          } : undefined,
          label: {
            formatter: () => `{tone|●} {title|${node.label}}\n${node.val}\n{sub|${detail}}`,
            rich: { tone: { color: diagramTone(node.tone), fontSize: 12 } },
          },
        };
      }),
    ];
    return {
      option: {
        grid: engineBox(width * .15, width * .15, 0, 0),
        xAxis: { type: "value", min: -1, max: 1, show: false },
        yAxis: { type: "value", inverse: true, min: -rowCount / 2, max: rowCount / 2, show: false },
        series: [{
          id: "relationships", type: "graph", coordinateSystem: "cartesian2d",
          layout: "none", silent: true, symbol: "roundRect",
          itemStyle: { color: "var(--m-group-surface)", borderColor: "var(--hair)", borderWidth: 1 },
          label: {
            show: true, position: "inside", color: "var(--text)", fontSize: 13,
            fontFamily: "inherit", lineHeight: 20, textBorderWidth: 0,
            rich: {
              title: { fontSize: 14, fontWeight: 600 },
              value: { fontWeight: 600, color: "var(--accent)" },
              sub: { color: "var(--muted)", fontSize: 12 },
            },
          },
          data,
          links: visible.map((node, index) => ({
            source: 0, target: index + 1,
            lineStyle: node.id === selectedId
              ? { color: "var(--accent)", width: 2, opacity: 1 }
              : { color: "var(--line)", width: 1.5, opacity: 1 },
          })),
        }],
      },
      measure: (engine: Parameters<typeof enginePoint>[0]) =>
        data.map(({ value: [x, y], symbolSize: [width, height] }) => {
          const [cx, cy] = enginePoint(engine, x, y);
          return { left: cx - width / 2, top: cy - height / 2, width, height };
        }),
    };
  };
  const diagram = (
    <div className="m-relationships" key={concealed ? "concealed" : "visible"} ref={chartHover}>
      <div className="m-relationship-list">
        <strong>{hubTitle} · {hubVal}</strong>
        <span>{hubSub}</span>
        <div>
          {visible.map((node) => (
            <Action
              key={node.id}
              {...selection(node)}
              emphasis="secondary"
            >
              <ToneMarker tone={node.tone} />
              <span>
                <strong>{node.label} · {node.val}</strong>
                <small>{[node.relation, node.sub].filter(Boolean).join(" · ")}</small>
              </span>
            </Action>
          ))}
        </div>
      </div>
      <div className="onto-svg" style={{ height: viewH }}>
        <EnginePlot
          parts={relationshipParts}
          draw={drawDiagram}
          signature={[hubTitle, hubSub, hubVal, selectedId, visible]}
        >
          {([hub, ...boxes]) => (
            <div role="group" aria-label={hubText}>
              <div className="onto-hub" style={hub} data-chart-tip={hubText} />
              {visible.map((node, index) => (
                <Action
                  key={node.id}
                  {...selection(node)}
                  className="onto-node"
                  style={boxes[index]}
                />
              ))}
            </div>
          )}
        </EnginePlot>
      </div>
    </div>
  );
  if (!omitted.length) return diagram;
  return (
    <>
      <small role="status">
        Showing {visible.length} of {nodes.length} connections
        <span className="sr-only">
          {" · Omitted connections · "}
          {omitted
            .map((node) =>
              [node.label, node.relation, node.sub, node.val]
                .filter(Boolean)
                .join(" · "),
            )
            .join("; ")}
        </span>
      </small>
      {diagram}
    </>
  );
}
