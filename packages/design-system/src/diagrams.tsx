import { CustomChart } from "echarts/charts";
import { engineBox, EngineMarks, EnginePlot, type Size } from "./engine";
import { useConcealed } from "./portal";
import { Action, chartHover } from "./primitives";
import { buttonKeys } from "./visuals";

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

const relationshipParts = [CustomChart];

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
  const left = visible.filter((_, i) => i % 2 === 0),
    right = visible.filter((_, i) => i % 2 === 1);
  // Centre each column on the hub, even with an odd number of stations.
  const nodeY = (count: number, index: number) => 128 + (index - (count - 1) / 2) * 110;
  const inset = left.length === 3 ? 0 : left.length === 2 ? 55 : 90;
  const viewH = 332 - 2 * inset;
  const drawDiagram = ({ width, height }: Size) => {
    const sx = width / 820;
    const sy = height / viewH;
    const tx = (x: number) => x * sx;
    const ty = (y: number) => (y - inset) * sy;
    const cardW = 224 * sx, cardH = 76 * sy;
    const hubW = 160 * sx, hubH = 116 * sy;
    const hubX = tx(330), hubY = ty(108), hubMidY = ty(166);
    return {
      option: {
        grid: engineBox(0, 0, 0, 0),
        xAxis: { type: "value", min: 0, max: width, show: false },
        yAxis: { type: "value", min: 0, max: height, show: false },
        series: [{
          id: "relationships", type: "custom", silent: true, clip: false,
          data: [[0]],
          renderItem: () => {
            const children: object[] = [];
            left.forEach((s, idx) => {
              const y = ty(nodeY(left.length, idx) + 38);
              const act = selectedId === s.id;
              children.push({
                type: "bezierCurve",
                shape: { x1: tx(232), y1: y, cpx1: tx(282), cpy1: y, cpx2: tx(296), cpy2: hubMidY, x2: tx(330), y2: hubMidY },
                style: { stroke: act ? "var(--accent)" : "var(--line)", lineWidth: act ? 2 : 1.25, fill: "none" },
              });
              if (s.relation) {
                children.push({
                  type: "text",
                  style: {
                    text: s.relation, x: tx(274), y: y - 6 * sy, textAlign: "center", textVerticalAlign: "bottom",
                    fill: act ? "var(--accent)" : "var(--muted)", fontSize: 12, fontWeight: 500, fontFamily: "inherit",
                  },
                });
              }
            });
            right.forEach((s, idx) => {
              const y = ty(nodeY(right.length, idx) + 38);
              const act = selectedId === s.id;
              children.push({
                type: "bezierCurve",
                shape: { x1: tx(588), y1: y, cpx1: tx(538), cpy1: y, cpx2: tx(524), cpy2: hubMidY, x2: tx(490), y2: hubMidY },
                style: { stroke: act ? "var(--accent)" : "var(--line)", lineWidth: act ? 2 : 1.25, fill: "none" },
              });
              if (s.relation) {
                children.push({
                  type: "text",
                  style: {
                    text: s.relation, x: tx(546), y: y - 6 * sy, textAlign: "center", textVerticalAlign: "bottom",
                    fill: act ? "var(--accent)" : "var(--muted)", fontSize: 12, fontWeight: 500, fontFamily: "inherit",
                  },
                });
              }
            });
            children.push(
              {
                type: "rect",
                shape: { x: hubX, y: hubY, width: hubW, height: hubH, r: 14 },
                style: { fill: "var(--m-group-surface)", stroke: "var(--hair)", lineWidth: 1.4 },
              },
              {
                type: "text",
                style: {
                  text: hubTitle, x: hubX + hubW / 2, y: hubY + 42 * sy, textAlign: "center", textVerticalAlign: "bottom",
                  fill: "var(--text)", fontSize: 14, fontWeight: 600, fontFamily: "inherit",
                },
              },
              {
                type: "text",
                style: {
                  text: hubSub, x: hubX + hubW / 2, y: hubY + 63 * sy, textAlign: "center", textVerticalAlign: "bottom",
                  fill: "var(--muted)", fontSize: 12, fontWeight: 400, fontFamily: "inherit",
                },
              },
              {
                type: "text",
                style: {
                  text: hubVal, x: hubX + hubW / 2, y: hubY + 86 * sy, textAlign: "center", textVerticalAlign: "bottom",
                  fill: "var(--accent)", fontSize: 13, fontWeight: 600, fontFamily: "inherit",
                },
              },
            );
            const drawCard = (s: (typeof visible)[number], x: number, y: number) => {
              const act = selectedId === s.id;
              children.push(
                {
                  type: "rect",
                  shape: { x, y, width: cardW, height: cardH, r: 10 },
                  style: {
                    fill: act ? "var(--accent-soft)" : "var(--m-group-surface)",
                    stroke: act ? "var(--accent)" : "var(--hair)",
                    lineWidth: act ? 1.6 : 1.1,
                  },
                },
                {
                  type: "circle",
                  shape: { cx: x + cardW - 18 * sx, cy: y + 18 * sy, r: 3.5 },
                  style: { fill: diagramTone(s.tone) },
                },
                {
                  type: "text",
                  style: {
                    text: s.label, x: x + 14 * sx, y: y + 23 * sy, textAlign: "left", textVerticalAlign: "bottom",
                    fill: "var(--text)", fontSize: 14, fontWeight: 600, fontFamily: "inherit",
                  },
                },
                {
                  type: "text",
                  style: {
                    text: s.val, x: x + 14 * sx, y: y + 44 * sy, textAlign: "left", textVerticalAlign: "bottom",
                    fill: "var(--text)", fontSize: 13, fontWeight: 500, fontFamily: "inherit",
                  },
                },
                {
                  type: "text",
                  style: {
                    text: s.sub.slice(0, 32), x: x + 14 * sx, y: y + 62 * sy, textAlign: "left", textVerticalAlign: "bottom",
                    fill: "var(--muted)", fontSize: 12, fontWeight: 400, fontFamily: "inherit",
                  },
                },
              );
            };
            left.forEach((s, idx) => drawCard(s, tx(8), ty(nodeY(left.length, idx))));
            right.forEach((s, idx) => drawCard(s, tx(588), ty(nodeY(right.length, idx))));
            return { type: "group", children };
          },
        }],
      },
      measure: () => ({
        hub: { x: hubX, y: hubY, width: hubW, height: hubH },
        left: left.map((_, idx) => ({ x: tx(8), y: ty(nodeY(left.length, idx)), width: cardW, height: cardH })),
        right: right.map((_, idx) => ({ x: tx(588), y: ty(nodeY(right.length, idx)), width: cardW, height: cardH })),
      }),
    };
  };
  const diagram = (
    <div className="m-relationships" ref={chartHover}>
      <div className="m-relationship-list">
        <strong>{hubTitle} · {hubVal}</strong>
        <span>{hubSub}</span>
        <div>
          {visible.map((node) => (
            <Action
              key={node.id}
              data-chart-tip={[node.label, node.sub, node.val].join(" · ")}
              type="button"
              emphasis="secondary"
              aria-pressed={node.id === selectedId}
              onClick={() => onSelect(node.id)}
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
          {(boxes) => (
            <EngineMarks>
              <g className="onto-hub" data-chart-tip={[hubTitle, hubSub, hubVal].join(" · ")}>
                <rect x={boxes.hub.x} y={boxes.hub.y} width={boxes.hub.width} height={boxes.hub.height} rx={14} fill="transparent" />
              </g>
              {left.map((s, idx) => boxes.left[idx] && (
                <g
                  {...buttonKeys}
                  key={s.id}
                  data-chart-tip={[s.label, s.sub, s.val].join(" · ")}
                  className={`onto-node ${selectedId === s.id ? "active" : ""}`}
                  aria-label={[s.label, s.sub, s.val].join(" · ")}
                  aria-pressed={selectedId === s.id}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onSelect(s.id)}
                >
                  <rect x={boxes.left[idx].x} y={boxes.left[idx].y} width={boxes.left[idx].width} height={boxes.left[idx].height} rx={10} fill="transparent" />
                </g>
              ))}
              {right.map((s, idx) => boxes.right[idx] && (
                <g
                  {...buttonKeys}
                  key={s.id}
                  data-chart-tip={[s.label, s.sub, s.val].join(" · ")}
                  className={`onto-node ${selectedId === s.id ? "active" : ""}`}
                  aria-label={[s.label, s.sub, s.val].join(" · ")}
                  aria-pressed={selectedId === s.id}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onSelect(s.id)}
                >
                  <rect x={boxes.right[idx].x} y={boxes.right[idx].y} width={boxes.right[idx].width} height={boxes.right[idx].height} rx={10} fill="transparent" />
                </g>
              ))}
            </EngineMarks>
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
