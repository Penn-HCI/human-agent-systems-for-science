// The kinds of graph node: a decision point, a script it led to, and what was learned from that script.
import { Handle, Position } from "@xyflow/react";
import { countNotes, useNotes } from "./notes";

const KIND_LABELS = { research_question: "Question", method: "Method", follow_up: "Follow-up" };

function NoteBadge({ targets }) {
  const n = countNotes(useNotes().notes, targets);
  return n > 0 && <span className="badge">📝 {n}</span>;
}

function DecisionNode({ data }) {
  return (
    // In a redone run, decisions copied from the earlier run are faded; new ones are marked "new".
    <div className={"node decision " + data.kind + (data.unchanged ? " unchanged" : "")}>
      <Handle type="target" position={Position.Top} />
      <div className="kind">
        {KIND_LABELS[data.kind] || data.kind} · {data.id}
        {data.unchanged === false && <span className="new-tag"> new</span>} <NoteBadge targets={["decision:" + data.id]} />
      </div>
      <div>{data.decision}</div>
      <ul>
        {(data.options || []).map((o, i) => (
          <li key={i} className={o.chosen ? "chosen" : "rejected"}>
            {o.chosen ? "✓ " : "✗ "}{o.option}
          </li>
        ))}
      </ul>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

function ScriptNode({ data }) {
  return (
    <div className={"node script" + (data.missing ? " missing" : "")}>
      <Handle type="target" position={Position.Top} />
      {data.name}.py
      {data.missing && " (never written)"}
      {data.unlinked && " (no decision)"}
      <NoteBadge targets={["script:" + data.name, "log:" + data.name]} />
      {data.purpose && <div className="purpose">{data.purpose}</div>}
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

function LearnedNode({ data }) {
  return (
    <div className="node learned">
      <Handle type="target" position={Position.Top} />
      <div className="kind">Learned <NoteBadge targets={["learned:" + data.name]} /></div>
      {data.learned.map((text, i) => <div key={i}>{text}</div>)}
    </div>
  );
}

export const nodeTypes = { decision: DecisionNode, script: ScriptNode, learned: LearnedNode };
