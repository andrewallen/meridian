import { useConcealed } from "./portal";
import { chartHover } from "./primitives";
import { Action } from "./primitives";
import { buttonKeys } from "./visuals";
type Tone = "ok" | "warn" | "bad" | "accent" | "purple" | "muted";
type FlowKind = "primary" | "secondary" | "other";
interface FlowNode {
  id: string;
  title: string;
  val: string;
  sub: string;
  tone: Tone;
  kind: FlowKind;
  alert?: boolean;
}
interface Branch extends FlowNode {
  originId: string;
  incoming: string;
  outgoing: string;
  leaves: (FlowNode & { output: string })[];
}
interface DiagramProps {
  layer: "distribution" | "branches" | "network";
  labels: {
    sources: string;
    hub: string;
    accounts: string;
    destination: string;
    metrics: [string, string, string];
    origin: string;
    branches: string;
    supplies: string;
    inside: string;
    loads: string;
    next: string;
    detail: string;
  };
  summary: { headline: string; values: [string, string, string] };
  accounts: FlowNode[];
  funding: {
    sources: (FlowNode & { edgeToHub: string })[];
    hub: FlowNode;
    accounts: (FlowNode & { edgeFromHub: string; output: string })[];
    windowLabel: string;
  };
  services: Branch[];
  activeService?: Branch | null;
  inside: {
    nodes: (FlowNode & { col: number; row: number })[];
    edges: {
      from: string;
      to: string;
      label?: string;
      kind: FlowKind;
      alert?: boolean;
    }[];
  };
  selectedId: string;
  inspected: { id: string };
  setSelectedId: (id: string) => void;
  toggleService: (id: string) => void;
  selectLayer: (
    layer: "distribution" | "branches" | "network",
    focus?: string,
  ) => void;
}
const KIND_COLOR: Record<FlowKind, string> = {
  primary: "var(--accent)",
  secondary: "var(--flow-secondary)",
  other: "var(--purple)",
};

export const diagramTone = (t: Tone): string =>
  t === "ok"
    ? "var(--ok)"
    : t === "warn"
      ? "var(--warn)"
      : t === "bad"
        ? "var(--bad)"
        : t === "purple"
          ? "var(--purple)"
          : "var(--accent)";

function bezier(x1: number, y1: number, x2: number, y2: number) {
  const dx = Math.abs(x2 - x1) * 0.46;
  return {
    d: `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`,
    mx: (x1 + x2) / 2,
    my: (y1 + y2) / 2 - 4,
  };
}

function stackYs(
  count: number,
  boxH: number,
  totalH: number,
  topOffset = 28,
): number[] {
  if (count <= 0) return [];
  if (count === 1) return [Math.round((totalH - boxH) / 2) + 8];
  const avail = totalH - topOffset - 12;
  const gap = Math.min(
    46,
    Math.max(12, Math.floor((avail - count * boxH) / (count - 1))),
  );
  const used = count * boxH + (count - 1) * gap;
  const start = topOffset + Math.round((avail - used) / 2);
  return Array.from({ length: count }, (_, i) => start + i * (boxH + gap));
}

interface EdgeSpec {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  kind: FlowKind;
  width: number;
  label?: string;
  hi?: boolean;
  dim?: boolean;
  alert?: boolean;
}

export function FlowDiagram({
  layer,
  labels,
  summary,
  accounts,
  funding,
  services,
  activeService,
  inside,
  selectedId,
  inspected,
  setSelectedId,
  toggleService,
  selectLayer,
}: DiagramProps) {
  const edges: EdgeSpec[] = [];
  const renderEdges = () => (
    <>
      <g>
        {edges.map((e) => {
          const { d } = bezier(e.x1, e.y1, e.x2, e.y2);
          const col = e.alert ? "var(--warn)" : KIND_COLOR[e.kind];
          const op = e.dim ? 0.12 : e.hi ? 0.72 : 0.36;
          const ax = e.x2 - 5;
          const ay = e.y2;
          return (
            <g key={e.id}>
              <path
                id={e.id}
                className="twin-edge"
                d={d}
                stroke={col}
                strokeWidth={e.width}
                opacity={op}
                strokeDasharray={e.alert ? "4 4" : undefined}
              />
              {!e.dim && (
                <polygon
                  points={`${e.x2},${ay} ${ax},${ay - 3.2} ${ax},${ay + 3.2}`}
                  fill={col}
                  opacity={op}
                />
              )}
            </g>
          );
        })}
      </g>
      <g>
        {edges.map((e) => {
          if (!e.label || e.dim) return null;
          const { mx, my } = bezier(e.x1, e.y1, e.x2, e.y2);
          const rw = e.label.length * 5.8 + 12;
          return (
            <g key={`lbl-${e.id}`}>
              <rect
                x={mx - rw / 2}
                y={my - 9.5}
                width={rw}
                height={13.5}
                rx={4}
                fill="var(--bg)"
                stroke="var(--hair)"
                strokeWidth={0.7}
                opacity={0.96}
              />
              <text
                className={`twin-edge-lbl ${e.hi ? "hi" : ""}`}
                x={mx}
                y={my}
                textAnchor="middle"
              >
                {e.label}
              </text>
            </g>
          );
        })}
      </g>
    </>
  );

  const SummaryCard = ({
    x,
    y,
    w,
    h,
    badge,
    onClick,
  }: {
    x: number;
    y: number;
    w: number;
    h: number;
    badge: string;
    onClick: () => void;
  }) => (
    <g
      {...buttonKeys}
      className="twin-node hub"
      transform={`translate(${x}, ${y})`}
      onClick={onClick}
    >
      <rect className="nbox" width={w} height={h} rx={10} />
      {/* Architectural roof */}
      <path
        d={`M ${w / 2 - 16} 34 L ${w / 2} 20 L ${w / 2 + 16} 34`}
        fill="none"
        stroke="var(--flow-secondary)"
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={`M ${w / 2 - 11} 30 L ${w / 2 - 11} 43 L ${w / 2 + 11} 43 L ${w / 2 + 11} 30`}
        fill="none"
        stroke="var(--flow-secondary)"
        strokeWidth={1.3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        className="nt"
        x={w / 2}
        y={64}
        textAnchor="middle"
        style={{ fontSize: 12.2 }}
      >
        {labels.destination}
      </text>
      <text
        className="nv"
        x={w / 2}
        y={84}
        textAnchor="middle"
        style={{ fill: "var(--flow-secondary)", fontSize: 12.5 }}
      >
        {summary.headline}
      </text>
      <line
        x1={16}
        y1={96}
        x2={w - 16}
        y2={96}
        stroke="var(--hair)"
        strokeWidth={1}
      />
      <text className="ns" x={16} y={114}>
        {labels.metrics[0]}
      </text>
      <text
        className="nv"
        x={w - 16}
        y={114}
        textAnchor="end"
        style={{ fontSize: 10 }}
      >
        {summary.values[0]}
      </text>
      <text className="ns" x={16} y={133}>
        {labels.metrics[1]}
      </text>
      <text
        className="nv"
        x={w - 16}
        y={133}
        textAnchor="end"
        style={{ fontSize: 10 }}
      >
        {summary.values[1]}
      </text>
      <text className="ns" x={16} y={152}>
        {labels.metrics[2]}
      </text>
      <text
        className="nv"
        x={w - 16}
        y={152}
        textAnchor="end"
        style={{ fontSize: 10 }}
      >
        {summary.values[2]}
      </text>
      <text className="exp-tag" x={w / 2} y={h - 13} textAnchor="middle">
        {badge}
      </text>
    </g>
  );

  if (layer === "distribution") {
    const srcX = 8,
      srcW = 190;
    const hubX = 270,
      hubW = 174,
      hubY = 136,
      hubH = 128;
    const accX = 516,
      accW = 182;
    const houseX = 762,
      houseW = 190,
      houseY = 98,
      houseH = 198;
    const srcYs = stackYs(funding.sources.length, 66, 404);
    const accYs = stackYs(funding.accounts.length, 66, 404);

    funding.sources.forEach((s, i) => {
      edges.push({
        id: `fn-s-${s.id}`,
        x1: srcX + srcW,
        y1: srcYs[i] + 33,
        x2: hubX,
        y2: hubY + hubH / 2,
        kind: s.kind,
        width: selectedId === s.id ? 2.2 : 1.6,
        label: s.edgeToHub,
        hi: selectedId === s.id,
        alert: s.alert,
      });
    });
    funding.accounts.forEach((a, i) => {
      edges.push({
        id: `fn-a1-${a.id}`,
        x1: hubX + hubW,
        y1: hubY + hubH / 2,
        x2: accX,
        y2: accYs[i] + 33,
        kind: "primary",
        width: selectedId === a.id ? 2.2 : 1.6,
        label: a.edgeFromHub,
        hi: selectedId === a.id,
      });
      edges.push({
        id: `fn-a2-${a.id}`,
        x1: accX + accW,
        y1: accYs[i] + 33,
        x2: houseX,
        y2: houseY + houseH / 2,
        kind: a.kind,
        width: selectedId === a.id ? 2.2 : 1.6,
        label: a.output,
        hi: selectedId === a.id,
      });
    });

    return (
      <svg
        className="twin-svg"
        viewBox="0 0 960 404"
        xmlns="http://www.w3.org/2000/svg"
      >
        <text
          className="twin-zone"
          x={srcX + srcW / 2}
          y={18}
          textAnchor="middle"
        >
          {labels.sources}
        </text>
        <text
          className="twin-zone"
          x={hubX + hubW / 2}
          y={18}
          textAnchor="middle"
        >
          {labels.hub}
        </text>
        <text
          className="twin-zone"
          x={accX + accW / 2}
          y={18}
          textAnchor="middle"
        >
          {labels.accounts}
        </text>
        <text
          className="twin-zone"
          x={houseX + houseW / 2}
          y={18}
          textAnchor="middle"
        >
          {labels.destination}
        </text>

        {renderEdges()}

        {funding.sources.map((s, i) => (
          <g
            {...buttonKeys}
            key={s.id}
            className={`twin-node ${selectedId === s.id ? "active" : ""}`}
            transform={`translate(${srcX}, ${srcYs[i]})`}
            onClick={() => setSelectedId(s.id)}
          >
            <rect className="nbox" width={srcW} height={66} rx={8} />
            <circle cx={srcW - 12} cy={15} r={3} fill={diagramTone(s.tone)} />
            <text className="nt" x={11} y={22}>
              {s.title}
            </text>
            <text className="nv" x={11} y={40}>
              {s.val}
            </text>
            {s.sub && (
              <text className="ns" x={11} y={55}>
                {s.sub}
              </text>
            )}
          </g>
        ))}

        <g
          {...buttonKeys}
          className={`twin-node hub ${selectedId === funding.hub.id ? "expanded" : ""}`}
          transform={`translate(${hubX}, ${hubY})`}
          onClick={() => setSelectedId(funding.hub.id)}
        >
          <rect className="nbox" width={hubW} height={hubH} rx={10} />
          <circle
            cx={hubW - 12}
            cy={16}
            r={3.2}
            fill={diagramTone(funding.hub.tone)}
          />
          <text className="nt" x={hubW / 2} y={42} textAnchor="middle">
            {funding.hub.title}
          </text>
          <text
            className="nv"
            x={hubW / 2}
            y={64}
            textAnchor="middle"
            style={{ fill: "var(--accent)" }}
          >
            {funding.hub.val}
          </text>
          <text className="ns" x={hubW / 2} y={84} textAnchor="middle">
            {funding.hub.sub}
          </text>
          <text className="exp-tag" x={hubW / 2} y={108} textAnchor="middle">
            {funding.windowLabel}
          </text>
        </g>

        {funding.accounts.map((a, i) => (
          <g
            {...buttonKeys}
            key={a.id}
            className={`twin-node ${selectedId === a.id ? "active" : ""}`}
            transform={`translate(${accX}, ${accYs[i]})`}
            onClick={() => setSelectedId(a.id)}
          >
            <rect className="nbox" width={accW} height={66} rx={8} />
            <circle cx={accW - 12} cy={15} r={3} fill={diagramTone(a.tone)} />
            <text className="nt" x={11} y={22}>
              {a.title}
            </text>
            <text className="nv" x={11} y={40}>
              {a.val}
            </text>
            {a.sub && (
              <text className="ns" x={11} y={55}>
                {a.sub}
              </text>
            )}
          </g>
        ))}

        <SummaryCard
          x={houseX}
          y={houseY}
          w={houseW}
          h={houseH}
          badge={labels.next}
          onClick={() => selectLayer("branches")}
        />
      </svg>
    );
  }

  if (layer === "branches") {
    const hasExp = !!activeService;
    const accX = hasExp ? 8 : 10;
    const accW = hasExp ? 150 : 196;
    const svcX = hasExp ? 212 : 312;
    const svcW = hasExp ? 166 : 244;
    const provX = 436,
      provW = 218;
    const houseX = hasExp ? 758 : 692;
    const houseW = hasExp ? 194 : 258;
    const houseY = 98;
    const houseH = 198;

    const accYs = stackYs(accounts.length, 66, 404);
    const svcYs = stackYs(services.length, 58, 404);
    const accPos = Object.fromEntries(
      accounts.map((a, i) => [a.id, accYs[i] ?? 46]),
    );

    services.forEach((svc, i) => {
      const isExp = activeService?.id === svc.id;
      const dim = hasExp && !isExp;
      edges.push({
        id: `sv-m-${svc.id}`,
        x1: accX + accW,
        y1: (accPos[svc.originId] ?? accYs[1]) + 33,
        x2: svcX,
        y2: svcYs[i] + 29,
        kind: "primary",
        width: isExp ? 2.2 : 1.6,
        label: !hasExp || isExp ? svc.incoming : undefined,
        hi: isExp,
        dim,
        alert: svc.alert,
      });
      if (!hasExp) {
        edges.push({
          id: `sv-h-${svc.id}`,
          x1: svcX + svcW,
          y1: svcYs[i] + 29,
          x2: houseX,
          y2: houseY + houseH / 2,
          kind: svc.kind,
          width: 1.7,
          label: svc.outgoing,
          alert: svc.alert,
        });
      }
    });

    const provs = activeService ? activeService.leaves : [];
    const provH = 74;
    const provYs = stackYs(provs.length, provH, 404);
    if (activeService) {
      const activeIdx = services.findIndex((s) => s.id === activeService.id);
      const activeY = svcYs[activeIdx >= 0 ? activeIdx : 0];
      provs.forEach((p, idx) => {
        const isSel = inspected.id === p.id;
        edges.push({
          id: `sv-p1-${p.id}`,
          x1: svcX + svcW,
          y1: activeY + 29,
          x2: provX,
          y2: provYs[idx] + provH / 2,
          kind: p.kind,
          width: isSel ? 2.2 : 1.6,
          hi: isSel,
          alert: p.alert,
        });
        edges.push({
          id: `sv-p2-${p.id}`,
          x1: provX + provW,
          y1: provYs[idx] + provH / 2,
          x2: houseX,
          y2: houseY + houseH / 2,
          kind: p.kind,
          width: isSel ? 2.2 : 1.6,
          label: p.output,
          hi: isSel,
          alert: p.alert,
        });
      });
    }

    return (
      <svg
        className="twin-svg"
        viewBox="0 0 960 404"
        xmlns="http://www.w3.org/2000/svg"
      >
        <text
          className="twin-zone"
          x={accX + accW / 2}
          y={18}
          textAnchor="middle"
        >
          {labels.origin}
        </text>
        <text
          className="twin-zone"
          x={svcX + svcW / 2}
          y={18}
          textAnchor="middle"
        >
          {labels.branches}
        </text>
        {activeService && (
          <text
            className="twin-zone"
            x={provX + provW / 2}
            y={18}
            textAnchor="middle"
          >
            {activeService.title}
          </text>
        )}
        <text
          className="twin-zone"
          x={houseX + houseW / 2}
          y={18}
          textAnchor="middle"
        >
          {labels.destination}
        </text>

        {renderEdges()}

        {accounts.map((a, i) => {
          const dim = hasExp && activeService?.originId !== a.id;
          return (
            <g
              {...buttonKeys}
              key={a.id}
              className={`twin-node ${dim ? "dim" : ""}`}
              transform={`translate(${accX}, ${accYs[i]})`}
              onClick={() => selectLayer("distribution", a.id)}
            >
              <rect className="nbox" width={accW} height={66} rx={8} />
              <circle cx={accW - 11} cy={14} r={3} fill={diagramTone(a.tone)} />
              <text className="nt" x={11} y={22}>
                {a.title}
              </text>
              <text className="nv" x={11} y={40}>
                {a.val}
              </text>
              {a.sub && (
                <text className="ns" x={11} y={55}>
                  {a.sub}
                </text>
              )}
            </g>
          );
        })}

        {services.map((svc, i) => {
          const isExp = activeService?.id === svc.id;
          const dim = hasExp && !isExp;
          return (
            <g
              {...buttonKeys}
              key={svc.id}
              className={`twin-node ${isExp ? "expanded" : ""} ${dim ? "dim" : ""}`}
              transform={`translate(${svcX}, ${svcYs[i]})`}
              onClick={() => toggleService(svc.id)}
            >
              <rect className="nbox" width={svcW} height={58} rx={8} />
              <circle
                cx={svcW - 11}
                cy={14}
                r={3}
                fill={diagramTone(svc.tone)}
              />
              <text className="nt" x={11} y={20}>
                {svc.title}
              </text>
              <text className="nv" x={11} y={36}>
                {svc.val}
              </text>
              {svc.sub && (
                <text className="ns" x={11} y={49}>
                  {svc.sub}
                </text>
              )}
              <text className="exp-tag" x={svcW - 10} y={49} textAnchor="end">
                {isExp ? "−" : "+"}
              </text>
            </g>
          );
        })}

        {provs.map((p, idx) => {
          const isSel = inspected.id === p.id;
          return (
            <g
              {...buttonKeys}
              key={p.id}
              className={`twin-node ${isSel ? "active" : ""}`}
              transform={`translate(${provX}, ${provYs[idx]})`}
              onClick={() => setSelectedId(p.id)}
            >
              <rect className="nbox" width={provW} height={provH} rx={8} />
              <circle
                cx={provW - 12}
                cy={15}
                r={3}
                fill={diagramTone(p.tone)}
              />
              <text className="nt" x={11} y={23}>
                {p.title}
              </text>
              <text className="nv" x={11} y={43}>
                {p.val}
              </text>
              {p.sub && (
                <text className="ns" x={11} y={60}>
                  {p.sub}
                </text>
              )}
            </g>
          );
        })}

        <SummaryCard
          x={houseX}
          y={houseY}
          w={houseW}
          h={houseH}
          badge={labels.detail}
          onClick={() => selectLayer("network")}
        />
      </svg>
    );
  }

  const colX = [10, 260, 514, 768];
  const colW = [176, 186, 184, 182];
  const boxH = 58;
  const rowY = (r: number) => 42 + r * 74;

  const nodeById = Object.fromEntries(inside.nodes.map((n) => [n.id, n]));
  const connected = new Set<string>([inspected.id]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const ed of inside.edges) {
      if (connected.has(ed.from) && !connected.has(ed.to)) {
        connected.add(ed.to);
        grew = true;
      }
      if (connected.has(ed.to) && !connected.has(ed.from)) {
        connected.add(ed.from);
        grew = true;
      }
    }
  }

  inside.edges.forEach((ed, idx) => {
    const a = nodeById[ed.from];
    const b = nodeById[ed.to];
    if (!a || !b) return;
    const hi = connected.has(a.id) && connected.has(b.id);
    edges.push({
      id: `in-e-${idx}`,
      x1: colX[a.col] + colW[a.col],
      y1: rowY(a.row) + boxH / 2,
      x2: colX[b.col],
      y2: rowY(b.row) + boxH / 2,
      kind: ed.kind,
      width: hi ? 2.2 : 1.5,
      label: ed.label,
      hi,
      dim: !hi,
      alert: ed.alert,
    });
  });

  return (
    <svg
      className="twin-svg"
      viewBox="0 0 960 416"
      xmlns="http://www.w3.org/2000/svg"
      style={{ maxHeight: 424 }}
    >
      <text
        className="twin-zone"
        x={colX[0] + colW[0] / 2}
        y={18}
        textAnchor="middle"
      >
        {labels.supplies}
      </text>
      <text
        className="twin-zone"
        x={(colX[1] + colX[2] + colW[2]) / 2}
        y={18}
        textAnchor="middle"
      >
        {labels.inside}
      </text>
      <text
        className="twin-zone"
        x={colX[3] + colW[3] / 2}
        y={18}
        textAnchor="middle"
      >
        {labels.loads}
      </text>

      <rect
        x={colX[1] - 18}
        y={28}
        width={colX[2] + colW[2] - colX[1] + 36}
        height={376}
        rx={12}
        fill="var(--surface)"
        fillOpacity={0.55}
        stroke="var(--flow-secondary)"
        strokeOpacity={0.35}
        strokeWidth={1.2}
        strokeDasharray="6 4"
      />

      {renderEdges()}

      {inside.nodes.map((n) => {
        const isSel = inspected.id === n.id;
        const dim = !connected.has(n.id);
        return (
          <g
            {...buttonKeys}
            key={n.id}
            className={`twin-node ${isSel ? "active" : ""} ${dim ? "dim" : ""}`}
            transform={`translate(${colX[n.col]}, ${rowY(n.row)})`}
            onClick={() => setSelectedId(n.id)}
          >
            <rect className="nbox" width={colW[n.col]} height={boxH} rx={8} />
            <circle
              cx={colW[n.col] - 11}
              cy={14}
              r={3}
              fill={diagramTone(n.tone)}
            />
            <text className="nt" x={11} y={20}>
              {n.title}
            </text>
            <text className="nv" x={11} y={36}>
              {n.val}
            </text>
            {n.sub && (
              <text className="ns" x={11} y={49}>
                {n.sub}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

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
  const diagram = (
    <div className="m-relationships" ref={chartHover}>
      <div className="m-relationship-list">
        <strong>{hubTitle} · {hubVal}</strong>
        <span>{hubSub}</span>
        <div>
          {visible.map(node => (
            <Action key={node.id} data-chart-tip={[node.label,node.sub,node.val].join(" · ")} type="button" emphasis="secondary"
              aria-pressed={node.id === selectedId} onClick={() => onSelect(node.id)}>
              <ToneMarker tone={node.tone} />
              <span>
                <strong>{node.label} · {node.val}</strong>
                <small>{[node.relation, node.sub].filter(Boolean).join(" · ")}</small>
              </span>
            </Action>
          ))}
        </div>
      </div>
    <svg
      className="onto-svg"
      viewBox={`0 ${inset} 820 ${332 - 2 * inset}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Edges + relation pills */}
      {left.map((s, idx) => {
        const y = nodeY(left.length, idx) + 38;
        const act = selectedId === s.id;
        return (
          <g key={`el-${s.id}`}>
            <path
              className={`onto-edge ${act ? "active" : ""}`}
              d={`M 232 ${y} C 282 ${y}, 296 166, 330 166`}
            />
            <text
              x={274}
              y={y - 6}
              textAnchor="middle"
              className={`onto-rel ${act ? "active" : ""}`}
            >
              {s.relation}
            </text>
          </g>
        );
      })}
      {right.map((s, idx) => {
        const y = nodeY(right.length, idx) + 38;
        const act = selectedId === s.id;
        return (
          <g key={`er-${s.id}`}>
            <path
              className={`onto-edge ${act ? "active" : ""}`}
              d={`M 588 ${y} C 538 ${y}, 524 166, 490 166`}
            />
            <text
              x={546}
              y={y - 6}
              textAnchor="middle"
              className={`onto-rel ${act ? "active" : ""}`}
            >
              {s.relation}
            </text>
          </g>
        );
      })}

      {/* Centre hub */}
      <g className="onto-hub" data-chart-tip={[hubTitle,hubSub,hubVal].join(" · ")} transform="translate(330, 108)">
        <rect className="hub-box" width="160" height="116" rx="14" />
        {/* Centre marker */}
        <text className="nt" x="80" y="42" textAnchor="middle">
          {hubTitle}
        </text>
        <text className="ns" x="80" y="63" textAnchor="middle">
          {hubSub}
        </text>
        <text className="nv" x="80" y="86" textAnchor="middle">
          {hubVal}
        </text>
      </g>

      {/* Left Satellites */}
      {left.map((s, idx) => {
        const act = selectedId === s.id;
        return (
          <g
            {...buttonKeys}
            key={s.id}
            data-chart-tip={[s.label,s.sub,s.val].join(" · ")}
            className={`onto-node ${act ? "active" : ""}`}
            transform={`translate(8, ${nodeY(left.length, idx)})`}
            onClick={() => onSelect(s.id)}
          >
            <rect className="box" width="224" height="76" rx="10" />
            <circle cx="206" cy="18" r="3.5" fill={diagramTone(s.tone)} />
            <text className="nt" x="14" y="23">
              {s.label}
            </text>
            <text className="nv" x="14" y="44">
              {s.val}
            </text>
            <text className="ns" x="14" y="62">
              {s.sub.slice(0, 32)}
            </text>
          </g>
        );
      })}

      {/* Right Satellites */}
      {right.map((s, idx) => {
        const act = selectedId === s.id;
        return (
          <g
            {...buttonKeys}
            key={s.id}
            data-chart-tip={[s.label,s.sub,s.val].join(" · ")}
            className={`onto-node ${act ? "active" : ""}`}
            transform={`translate(588, ${nodeY(right.length, idx)})`}
            onClick={() => onSelect(s.id)}
          >
            <rect className="box" width="224" height="76" rx="10" />
            <circle cx="206" cy="18" r="3.5" fill={diagramTone(s.tone)} />
            <text className="nt" x="14" y="23">
              {s.label}
            </text>
            <text className="nv" x="14" y="44">
              {s.val}
            </text>
            <text className="ns" x="14" y="62">
              {s.sub.slice(0, 32)}
            </text>
          </g>
        );
      })}
    </svg>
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

export function ToneMarker({ tone }: { tone: Tone }) {
  return (
    <span
      aria-hidden="true"
      className="dot"
      style={{ background: diagramTone(tone) }}
    />
  );
}

// Equal angular area is intentional. No numeric scale or ranking is implied.
export function RelationshipWheel({
  title,
  subtitle,
  items,
  active,
  onSelect,
}: {
  title: string;
  subtitle: string;
  items: { id: string; label: string; muted?: boolean; related?: boolean }[];
  active: string;
  onSelect: (id: string) => void;
}) {
  const step = (2 * Math.PI) / items.length;
  const point = (angle: number, r: number) => [
    360 + Math.sin(angle) * r,
    266 - Math.cos(angle) * r,
  ];
  const focus = items.findIndex((x) => x.id === active) * step;
  const xy = (a: number, r: number) => point(a, r).join(" ");
  return (
    <svg viewBox="0 0 720 532" className="relation-wheel" aria-label={title}>
      <rect
        width={720}
        height={532}
        rx={22}
        fill="currentColor"
        opacity=".035"
      />
      {[84, 116, 165, 194, 208].map((r) => (
        <circle
          key={r}
          cx="360"
          cy="266"
          r={r}
          fill="none"
          stroke="currentColor"
          opacity=".19"
        />
      ))}
      {Array.from({ length: 60 }, (_, n) => (
        <path
          key={n}
          stroke="currentColor"
          opacity=".38"
          d={
            "M" +
            xy((n * Math.PI) / 30, 204) +
            "L" +
            xy((n * Math.PI) / 30, n % 5 ? 209 : 215)
          }
        />
      ))}
      {items.map((x, n) => {
        const a = n * step,
          l = a - 0.455 * step,
          r = a + 0.455 * step,
          selected = x.id === active;
        const col = selected
          ? "var(--accent)"
          : x.related
            ? "var(--ok)"
            : x.muted
              ? "var(--muted)"
              : "var(--purple)";
        const [cx, cy] = point(a, 157),
          [tx, ty] = point(a, 240);
        return (
          <g
            key={x.id}
            {...buttonKeys}
            aria-label={x.label}
            aria-pressed={selected}
            onClick={() => onSelect(x.id)}
          >
            <path
              d={
                "M" +
                xy(l, 93) +
                "L" +
                xy(l, 194) +
                "A194 194 0 0 1 " +
                xy(r, 194) +
                "L" +
                xy(r, 93) +
                "A93 93 0 0 0 " +
                xy(l, 93) +
                "Z"
              }
              fill={col}
              fillOpacity={selected ? 0.39 : x.related ? 0.2 : 0.075}
              stroke={col}
              strokeOpacity={selected ? 1 : 0.45}
              strokeWidth={selected ? 3 : 1}
            />
            <circle
              cx={cx}
              cy={cy}
              r={selected ? 12 : 7}
              stroke={col}
              strokeWidth="2"
              fill={selected || x.related ? col : "var(--paper)"}
            />
            <text
              x={tx + Math.sin(a) * 21}
              y={ty + 6}
              fontSize={selected ? 21 : 18}
              fill={selected ? col : "currentColor"}
              fontWeight={selected ? 700 : 500}
            >
              {x.label}
            </text>
          </g>
        );
      })}
      {items.map(
        (x, n) =>
          x.related && (
            <path
              key={x.id}
              pointerEvents="none"
              d={
                "M" +
                xy(focus, 157) +
                " Q" +
                xy(
                  focus +
                    Math.atan2(
                      Math.sin(n * step - focus),
                      Math.cos(n * step - focus),
                    ) /
                      2,
                  119,
                ) +
                " " +
                xy(n * step, 157)
              }
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2"
              strokeDasharray="4 5"
            />
          ),
      )}
      <circle
        cx="360"
        cy="266"
        r="80"
        fill="var(--paper)"
        stroke="var(--accent)"
      />
      <text x="360" y="262" fontSize="22" fontWeight="600" fill="currentColor">
        {title}
      </text>
      <text x="360" y="289" fontSize="15" fill="var(--muted)">
        {subtitle}
      </text>
    </svg>
  );
}
