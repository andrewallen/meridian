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

type NetworkNode = { id: string; label: string; detail: string; column: 0 | 1 | 2 };
type NetworkProps = {
  network: {
    label: string;
    nodes: readonly NetworkNode[];
    links: readonly { id: string; from: string; to: string; label: string; provisional?: boolean }[];
  };
  selectedId: string;
  onSelect: (id: string) => void;
  concealed?: boolean;
};

/** A bounded, directed view of already authorised groups. Keep node labels
 * exact in the list and omit links to filtered nodes on both representations. */
function Network({ network, selectedId, onSelect, concealed }: NetworkProps) {
  const hidden = useConcealed(concealed);
  if (hidden) return <p role="status">Relationships hidden</p>;
  const { nodes } = network;
  const lookup = new Map(nodes.map(n => [n.id, n]));
  const links = network.links.filter(l => lookup.has(l.from) && lookup.has(l.to));
  if (!nodes.length) return <p role="status">No connections to show</p>;
  const groups = [0, 1, 2].map(column => nodes.filter(n => n.column === column));
  const count = Math.max(2, ...groups.map(g => g.length));
  function draw({ width }: Size) {
    // Label spokes where a verb can fit between two columns. Keep crowded
    // group maps legible through the equivalent focus reading and list.
    const spokes = links.every(l =>
      (l.from === selectedId || l.to === selectedId) && lookup.get(l.from)!.column !== lookup.get(l.to)!.column);
    const w = Math.min(198, width * (spokes ? .22 : .27));
    const data = nodes.map(node => {
      const group = groups[node.column];
      const y = group.indexOf(node) - (group.length - 1) / 2;
      const selected = node.id === selectedId;
      return {
        id: node.id, value: [node.column, y],
        itemStyle: {
          color: selected ? "var(--accent-soft)" : "var(--paper)",
          borderColor: selected ? "var(--accent)" : "var(--line)",
          borderWidth: selected ? 2 : 1,
        },
        label: { formatter: () => node.label + "\n" + node.detail },
      };
    });
    return {
      option: {
        grid: engineBox(w/2 + 6, w/2 + 6, 0, 0),
        xAxis: { type: "value", min: 0, max: 2, show: false },
        yAxis: { type: "value", inverse: true, min: -count/2, max: count/2, show: false },
        series: [{
          type: "graph", coordinateSystem: "cartesian2d", symbol: "roundRect",
          symbolSize: [w, 64], layout: "none", silent: true, data,
          edgeSymbol: ["none", "arrow"], edgeSymbolSize: 8,
          label: {
            show: true, color: "var(--text)", position: "inside", fontSize: 13,
            width: w - 16, overflow: "truncate", lineHeight: 20,
          },
          links: links.map(({ from, to, provisional, label }) => ({
            source: from, target: to,
            label: spokes ? {
              show: true, position: "middle", distance: 3,
              formatter: () => lookup.get(from)!.column < lookup.get(to)!.column ? label + " →" : "← " + label,
              color: "var(--text)", fontSize: 13,
              width: Math.max(0,Math.floor((width - 3*w)/2) - 20), overflow: "truncate",
            } : undefined,
            lineStyle: {
              width: 1.5, opacity: .9, color: "var(--muted)",
              curveness: spokes && links.some(l => l.from === to && l.to === from) ? .2 : 0,
              type: provisional ? "dashed" : "solid",
            },
          })),
        }],
      },
      measure: (engine: Parameters<typeof enginePoint>[0]) => data.map(({ value: [x,y] }) => {
        const [cx,cy] = enginePoint(engine,x,y);
        return { left: cx - w/2, top: cy - 32, width: w, height: 64 };
      }),
    };
  }
  function describe(node: NetworkNode) {
    return [node.label, node.detail, ...links
      .filter(link => link.from === node.id)
      .map(link => link.label + " " + lookup.get(link.to)!.label + (link.provisional ? " · Provisional" : ""))].join(" · ");
  }
  // Follow edge direction, never screen position. A cycle can make the
  // same node both a source and a target without creating another node.
  const focus = lookup.get(selectedId);
  const incoming = new Set(links.filter(l => l.to === selectedId).map(l => l.from));
  const outgoing = new Set(links.filter(l => l.from === selectedId).map(l => l.to));
  const sections = focus ? [
    { label: "Selected", items: [focus] },
    { label: "Upstream", items: nodes.filter(n => n !== focus && incoming.has(n.id) && !outgoing.has(n.id)) },
    { label: "Downstream", items: nodes.filter(n => n !== focus && outgoing.has(n.id) && !incoming.has(n.id)) },
    { label: "Both directions", items: nodes.filter(n => n !== focus && incoming.has(n.id) && outgoing.has(n.id)) },
    { label: "Other entities", items: nodes.filter(n => n !== focus && !incoming.has(n.id) && !outgoing.has(n.id)) },
  ] : [{ label: network.label, items: nodes }];
  return (
    <div className="m-relationships" role="group" aria-label={network.label}>
      <div className="m-relationship-list">
        {sections.map(({label, items}) => items.length > 0 && (
          <div key={label} role="group" aria-label={label}>
            <strong>{label}</strong>
            {items.map(n => <Action key={n.id} emphasis="secondary"
              aria-pressed={selectedId === n.id} onClick={() => onSelect(n.id)}>
              <span>
                <strong>{n.label}</strong> · {n.detail}
                {links.filter(link => link.from === n.id).map(link => (
                  <small key={link.id}>
                    {link.label} {lookup.get(link.to)!.label}{link.provisional ? " · Provisional" : ""}
                  </small>
                ))}
              </span>
            </Action>)}
          </div>
        ))}
      </div>
      <div className="onto-svg" ref={chartHover} style={{ height: count * 88, maxHeight: "none" }}>
        <EnginePlot parts={relationshipParts} draw={draw} signature={[nodes, links, selectedId]}>
          {boxes => boxes.slice(0, nodes.length).map((box, i) => <Action key={nodes[i].id}
            className="onto-node" style={box} aria-pressed={nodes[i].id === selectedId}
            aria-label={describe(nodes[i])} data-chart-tip={describe(nodes[i])} onClick={() => onSelect(nodes[i].id)} />)}
        </EnginePlot>
      </div>
    </div>
  );
}

export function RelationshipDiagram(props: NetworkProps | Parameters<typeof Neighbours>[0]) {
  return "network" in props ? <Network {...props} /> : <Neighbours {...props} />;
}

function Neighbours({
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
            lineHeight: 20, textBorderWidth: 0,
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
