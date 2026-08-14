"use client";

import { useEffect, useMemo, useRef, useState, type ComponentType, type RefAttributes } from "react";
import type { ForceGraphMethods, ForceGraphProps } from "react-force-graph-2d";

export type GraphPerson = {
  id: string;
  name: string;
  initials: string;
  role: string;
  accent: string;
};

type GraphNode = GraphPerson & {
  fx?: number;
  fy?: number;
  x?: number;
  y?: number;
};

type GraphLink = { source: string; target: string; role: string };
type ForceGraphComponent = ComponentType<ForceGraphProps<GraphNode, GraphLink> & RefAttributes<ForceGraphMethods<GraphNode, GraphLink>>>;

type RelationshipGraphProps = {
  people: GraphPerson[];
  ownerId?: string;
  reviewerId?: string;
  lens: "private" | "reviewer";
  selectedId: string;
  onSelect: (id: string) => void;
};

const LOCAL_LAYOUT_KEY = "contributor-network.graph-layout.v1";

const colors: Record<string, string> = {
  coral: "#df8c99",
  amber: "#d6bf73",
  mint: "#82c9af",
  violet: "#a99bd1",
  blue: "#8aaecb",
  rose: "#cb93ad",
};

function readPinnedLayout(): Record<string, { x: number; y: number }> {
  try {
    const stored = window.localStorage.getItem(LOCAL_LAYOUT_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
}

/**
 * A browser-only graph shell. Its inputs are already a graph-safe projection;
 * protected source material is intentionally neither accepted nor rendered here.
 */
export function RelationshipGraph({ people, ownerId, reviewerId, lens, selectedId, onSelect }: RelationshipGraphProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const graphRef = useRef<ForceGraphMethods<GraphNode, GraphLink> | undefined>(undefined);
  const [size, setSize] = useState({ width: 720, height: 520 });
  const [pinned, setPinned] = useState<Record<string, { x: number; y: number }>>(() => (
    typeof window === "undefined" ? {} : readPinnedLayout()
  ));
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [layoutRun, setLayoutRun] = useState(0);
  const [layoutState, setLayoutState] = useState<"settling" | "ready">("settling");
  const [ForceGraph, setForceGraph] = useState<ForceGraphComponent | null>(null);

  useEffect(() => {
    let active = true;
    void import("react-force-graph-2d").then(({ default: Graph }) => {
      if (active) setForceGraph(() => Graph as ForceGraphComponent);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const resize = () => setSize({ width: element.clientWidth, height: element.clientHeight });
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const permittedIds = useMemo(() => {
    if (lens === "reviewer") return new Set([ownerId, reviewerId].filter(Boolean));
    return new Set(people.map((person) => person.id));
  }, [lens, ownerId, people, reviewerId]);

  const graphData = useMemo(() => {
    const visibleIds = focusId
      ? new Set([focusId, ownerId].filter((id): id is string => Boolean(id) && permittedIds.has(id)))
      : permittedIds;
    const nodes = people
      .filter((person) => visibleIds.has(person.id))
      .map((person) => ({ ...person, ...(pinned[person.id] ? { fx: pinned[person.id].x, fy: pinned[person.id].y } : {}) }));
    const links = nodes
      .filter((person) => person.id !== ownerId && ownerId)
      .map((person) => ({ source: ownerId as string, target: person.id, role: person.role }));
    return { nodes, links };
  }, [focusId, ownerId, people, permittedIds, pinned]);

  // Keep the force layout visibly alive while it finds a readable shape. The
  // simulation still settles afterwards, so the workspace does not become a
  // permanently jittering dashboard. Any projection change or reset reheats it.
  useEffect(() => {
    if (!ForceGraph) return;
    const reheat = window.setTimeout(() => {
      setLayoutState("settling");
      graphRef.current?.d3ReheatSimulation();
    }, 140);
    const settle = window.setTimeout(() => setLayoutState("ready"), 10_000);
    return () => {
      window.clearTimeout(reheat);
      window.clearTimeout(settle);
    };
  }, [ForceGraph, graphData.links.length, graphData.nodes.length, layoutRun, people]);

  useEffect(() => {
    const graph = graphRef.current;
    if (!graph) return;
    const timeout = window.setTimeout(() => {
      if (focusId) {
        const node = graphData.nodes.find((item) => item.id === focusId);
        if (node?.x !== undefined && node?.y !== undefined) {
          graph.centerAt(node.x, node.y, 250);
          graph.zoom(2, 250);
        }
      } else {
        graph.zoomToFit(250, 60);
      }
    }, 180);
    return () => window.clearTimeout(timeout);
  }, [focusId, graphData]);

  const savePin = (node: GraphNode) => {
    if (node.x === undefined || node.y === undefined) return;
    const next = { ...pinned, [node.id]: { x: node.x, y: node.y } };
    setPinned(next);
    try {
      window.localStorage.setItem(LOCAL_LAYOUT_KEY, JSON.stringify(next));
    } catch {
      // Local pinning remains an optional convenience, never a public data write.
    }
  };

  const resetLayout = () => {
    setPinned({});
    setFocusId(null);
    try {
      window.localStorage.removeItem(LOCAL_LAYOUT_KEY);
    } catch {
      // A private browser storage failure must not affect the permitted graph.
    }
    setLayoutRun((run) => run + 1);
  };

  const openFocus = () => {
    if (!selectedId || !permittedIds.has(selectedId)) return;
    setFocusId(selectedId);
  };

  const restoreGlobal = () => setFocusId(null);

  const paintNode = (node: GraphNode, ctx: CanvasRenderingContext2D, globalScale: number) => {
    if (node.x === undefined || node.y === undefined) return;
    const active = node.id === selectedId;
    const hovered = node.id === hoveredId;
    const radius = node.id === ownerId ? 8 : 6;
    const color = colors[node.accent] ?? "#c3c3c3";
    ctx.beginPath();
    ctx.arc(node.x, node.y, radius, 0, 2 * Math.PI, false);
    ctx.fillStyle = color;
    ctx.fill();
    if (active || hovered) {
      ctx.beginPath();
      ctx.arc(node.x, node.y, radius + 4 / globalScale, 0, 2 * Math.PI, false);
      ctx.strokeStyle = active ? "#ffffff" : "rgba(230,230,230,.65)";
      ctx.lineWidth = 1 / globalScale;
      ctx.stroke();
      const fontSize = 11 / globalScale;
      ctx.font = `${fontSize}px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif`;
      ctx.fillStyle = "#ededed";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(node.name, node.x + radius + 7 / globalScale, node.y);
    }
  };

  return (
    <div className="force-graph-shell" ref={containerRef}>
      <div className="graph-workbench-controls" aria-label="Graph controls">
        <span>{focusId ? "LOCAL BRANCH" : layoutState === "settling" ? "LAYOUT: SETTLING" : "GLOBAL GRAPH"}</span>
        {focusId ? (
          <button onClick={restoreGlobal}>Back to permitted graph</button>
        ) : (
          <button onClick={openFocus}>Focus selected</button>
        )}
        <button onClick={resetLayout} title="Clear this browser's pinned positions and run the force layout again">Reset layout</button>
      </div>
      {ForceGraph ? (
        <ForceGraph
          key={layoutRun}
          ref={graphRef}
          width={size.width}
          height={size.height}
          graphData={graphData}
          backgroundColor="#191919"
          nodeId="id"
          nodeCanvasObjectMode="replace"
          nodeCanvasObject={paintNode}
          nodePointerAreaPaint={(node, color, ctx) => {
            if (node.x === undefined || node.y === undefined) return;
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(node.x, node.y, 10, 0, 2 * Math.PI, false);
            ctx.fill();
          }}
          linkColor={(link) => link.role === "Reviewer" ? "#9bbfaf" : "#515151"}
          linkWidth={(link) => link.role === "Reviewer" ? 1.8 : 1}
          linkDirectionalParticles={(link) => link.role === "Reviewer" ? 1 : 0}
          linkDirectionalParticleWidth={1.2}
          linkDirectionalParticleColor={() => "#9bbfaf"}
          cooldownTime={10_000}
          d3VelocityDecay={0.18}
          d3AlphaDecay={0.01}
          onNodeHover={(node) => setHoveredId(node?.id ?? null)}
          onNodeClick={(node) => onSelect(node.id)}
          onNodeDragEnd={(node) => savePin(node)}
          onZoomEnd={(transform) => {
            if (focusId && transform.k < 1.3) restoreGlobal();
          }}
        />
      ) : <div className="graph-loading" aria-live="polite">Preparing permitted graph…</div>}
      <p className="graph-gesture-hint">Drag a person to pin it in this browser. Scroll to zoom; drag open space to pan.</p>
    </div>
  );
}
