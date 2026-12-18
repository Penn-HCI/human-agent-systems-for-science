// Turns a run into laid-out React Flow nodes and edges:
// decisions -> the scripts that carry them out (with their purpose) -> what was learned from each.
import dagre from "@dagrejs/dagre";

const WIDTH = 300;

export function buildGraph(run) {
  const decisions = new Map(run.decisions.map((d) => [d.id, d])); // a repeated id: the later one wins
  const nodes = [];
  const edges = [];
  const linked = new Set();

  for (const d of decisions.values()) {
    nodes.push({ id: d.id, type: "decision", data: d });
    if (d.parent && decisions.has(d.parent)) {
      edges.push({ id: d.parent + ">" + d.id, source: d.parent, target: d.id });
    }
    for (const name of d.scripts || []) {
      linked.add(name);
      edges.push({ id: d.id + ">script:" + name, source: d.id, target: "script:" + name });
    }
  }
  // One node per script: those named by decisions (even if missing) and any unlinked ones.
  const scriptNames = new Set([...linked, ...run.scripts]);
  for (const name of scriptNames) {
    const data = { name, purpose: run.purposes[name], missing: !run.scripts.includes(name), unlinked: !linked.has(name) };
    nodes.push({ id: "script:" + name, type: "script", data });
  }
  // Below each script that has learnings, one "Learned" node listing them.
  for (const [name, learned] of Object.entries(learningsByScript(run))) {
    const id = "learned:" + name;
    nodes.push({ id, type: "learned", data: { name, learned } });
    if (scriptNames.has(name)) edges.push({ id: "script:" + name + ">" + id, source: "script:" + name, target: id });
  }
  return { nodes: layout(nodes, edges), edges };
}

// {script name: [what was learned, ...]}
export function learningsByScript(run) {
  const byScript = {};
  for (const { script, learned } of run.learnings) (byScript[script] ||= []).push(learned);
  return byScript;
}

// A node's size: what React Flow measured once it's on screen, or a rough guess before that.
function size(node) {
  const guess = node.type === "decision" ? 70 + 22 * (node.data.options || []).length : node.type === "script" ? 60 : 90;
  return { width: node.measured?.width ?? WIDTH, height: node.measured?.height ?? guess };
}

// Positions nodes top to bottom with dagre. Rerun it with measured nodes for a layout without overlaps.
export function layout(nodes, edges) {
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: "TB", nodesep: 30, ranksep: 60 });
  g.setDefaultEdgeLabel(() => ({}));
  nodes.forEach((n) => g.setNode(n.id, size(n)));
  edges.forEach((e) => g.setEdge(e.source, e.target));
  dagre.layout(g);
  return nodes.map((n) => {
    const { x, y } = g.node(n.id);
    const { width, height } = size(n);
    return { ...n, position: { x: x - width / 2, y: y - height / 2 } };
  });
}
