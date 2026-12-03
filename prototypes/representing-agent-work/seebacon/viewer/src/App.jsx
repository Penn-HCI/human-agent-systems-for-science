import { useEffect, useMemo, useState } from "react";
import {
  Background, Controls, ReactFlow, ReactFlowProvider, useNodesInitialized, useNodesState, useReactFlow,
} from "@xyflow/react";
import { buildGraph, layout, learningsByScript } from "./graph";
import { nodeTypes } from "./nodes";
import { AddNote, AllNotes, NoteList, NotesContext, saveNotes, useNotes } from "./notes";
import { AttachToChat, Chat, ChatContext } from "./chat";
import { RUN, api, fetchText } from "./api";
import { RedoForm } from "./redo";

// With no ?run= in the address, list the runs to choose from.
function RunList() {
  const [names, setNames] = useState([]);
  useEffect(() => {
    fetch("/api/runs").then((r) => r.json()).then(setNames);
  }, []);
  return (
    <div className="panel">
      <h3>Runs</h3>
      {names.map((n) => <div key={n}><a href={"?run=" + n}>{n}</a></div>)}
    </div>
  );
}

// Drag a divider: calls onMove with each mouse position until the button is released.
const drag = (onMove) => (e) => {
  e.preventDefault();
  const stop = () => {
    window.removeEventListener("mousemove", onMove);
    window.removeEventListener("mouseup", stop);
  };
  window.addEventListener("mousemove", onMove);
  window.addEventListener("mouseup", stop);
};

// A little Python syntax highlighting, one line at a time (so a string spanning lines isn't colored).
const PYTHON_TOKENS = new RegExp([
  /(#.*$)/.source, // comment
  /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/.source, // string
  /\b(def|class|return|if|elif|else|for|while|in|not|and|or|is|import|from|as|with|try|except|finally|raise|lambda|pass|break|continue|yield|assert|del|global|None|True|False)\b/.source, // keyword
  /\b(\d+(?:\.\d+)?)\b/.source, // number
].join("|"), "g");
const TOKEN_CLASSES = [null, "tok-comment", "tok-string", "tok-keyword", "tok-number"];

function highlight(line) {
  const parts = [];
  let last = 0;
  for (const match of line.matchAll(PYTHON_TOKENS)) {
    parts.push(line.slice(last, match.index));
    const kind = match.findIndex((group, i) => i > 0 && group !== undefined);
    parts.push(<span key={match.index} className={TOKEN_CLASSES[kind]}>{match[0]}</span>);
    last = match.index + match[0].length;
  }
  parts.push(line.slice(last));
  return parts;
}

// When a code line wraps, indent the wrapped parts 4 characters past the line's own indentation.
function hangingIndent(line) {
  const indent = line.length - line.trimStart().length + 4;
  return { paddingLeft: indent + "ch", textIndent: -indent + "ch" };
}

// The buttons next to each item's title: take a note on it, or attach it to the next question for Claude.
function Actions({ target, label }) {
  return (
    <>
      <AddNote target={target} label={label} /> <AttachToChat target={target} label={label} />
    </>
  );
}

export default function App() {
  return RUN ? <RunViewer /> : <RunList />;
}

function RunViewer() {
  const [run, setRun] = useState(null);
  const [notes, setNotes] = useState([]);
  // {type: "decision", data} | {type: "script", name, lines?} | {type: "text", target, title, text} | {type: "notes"}
  const [selected, setSelected] = useState(null);
  const [chatContext, setChatContext] = useState([]); // excerpts attached to the next question
  const [panelWidth, setPanelWidth] = useState(Math.round(window.innerWidth * 0.4));
  const [chatHeight, setChatHeight] = useState(Math.round(window.innerHeight * 0.4));
  const clamp = (x, max) => Math.min(Math.max(x, 150), max - 150);
  const resizePanel = drag((e) => setPanelWidth(clamp(window.innerWidth - e.clientX, window.innerWidth)));
  const resizeChat = drag((e) => setChatHeight(clamp(window.innerHeight - e.clientY, window.innerHeight)));

  useEffect(() => {
    fetch(api("/api/run")).then((r) => r.json()).then((run) => {
      setRun(run);
      setNotes(run.notes);
    });
  }, []);
  if (!run) return <p>Loading… (is viewer/server.py running?)</p>;

  const updateNotes = (notes) => {
    setNotes(notes);
    saveNotes(notes);
  };
  const textItem = (target) => target === "answer"
    ? { type: "text", target, title: "Final answer", text: run.answer }
    : { type: "text", target, title: "Steps", text: run.steps };

  // Open the item a target points at, e.g. "decision:m1", "log:task_times" or "file:transcript.json".
  // `lines` highlights those lines of a script.
  const open = async (target, lines) => {
    const [kind, name] = [target.split(":")[0], target.slice(target.indexOf(":") + 1)];
    if (kind === "decision") setSelected({ type: "decision", data: run.decisions.findLast((d) => d.id === name) });    else if (kind === "script" || kind === "log" || kind === "learned") setSelected({ type: "script", name, lines: kind === "script" ? lines : null });
    else if (kind === "file") setSelected({ type: "text", target, title: name, text: await fetchText(name) });
    else setSelected(textItem(kind));
  };
  // A script's "Learned" node opens the script, which shows what was learned next to its code and output.
  const select = (_, node) => open(node.type === "decision" ? "decision:" + node.data.id : "script:" + node.data.name);

  return (
    <NotesContext.Provider value={{ notes, setNotes: updateNotes }}>
    <ChatContext.Provider value={{ attach: (c) => setChatContext((cs) => [...cs, c]) }}>
      <div className="app" style={{ gridTemplateColumns: "1fr 6px " + panelWidth + "px" }}>
        <header>
          <a href="/">Runs</a> / <b>{run.name}</b>
          {run.resumedFrom && (
            <span className="muted" title={run.instruction}>
              redone from {run.resumedFrom.split("/").pop()}{run.instruction && ": “" + run.instruction + "”"}
            </span>
          )}
          <button onClick={() => setSelected(textItem("answer"))}>Final answer</button>
          <button onClick={() => setSelected(textItem("steps"))}>Steps</button>
          <button onClick={() => setSelected({ type: "notes" })}>Notes ({notes.length})</button>
        </header>
        <main>
          <ReactFlowProvider>
            <Graph run={run} onNodeClick={select} />
          </ReactFlowProvider>
        </main>
        <div className="divider" onMouseDown={resizePanel} />
        <aside style={{ gridTemplateRows: "1fr 6px " + chatHeight + "px" }}>
          <div className="panel">
            {selected?.type === "decision" && <DecisionPanel d={selected.data} open={open} />}
            {selected?.type === "script" && (
              <ScriptPanel key={selected.name} name={selected.name} lines={selected.lines} runPath={run.path}
                purpose={run.purposes[selected.name]} learned={learningsByScript(run)[selected.name] || []} />
            )}
            {selected?.type === "text" && (
              <>
                <h3>{selected.title} <Actions target={selected.target} label={selected.title} /></h3>
                <pre className="wrap" data-target={selected.target}>{selected.text || "(none)"}</pre>
                <NoteList target={selected.target} />
              </>
            )}
            {selected?.type === "notes" && <AllNotes onOpen={open} />}
            {!selected && <p>Click a node to see its details.</p>}
          </div>
          <div className="divider horizontal" onMouseDown={resizeChat} />
          <Chat context={chatContext} setContext={setChatContext} open={open} />
        </aside>
      </div>
    </ChatContext.Provider>
    </NotesContext.Provider>
  );
}

function Graph({ run, onNodeClick }) {
  // Built once per run; node state lives in React Flow's useNodesState, so resizing the page doesn't rebuild it.
  const graph = useMemo(() => buildGraph(run), [run]);
  const [nodes, setNodes, onNodesChange] = useNodesState(graph.nodes);
  const measured = useNodesInitialized();
  const { getNodes, fitView } = useReactFlow();

  // The first layout uses guessed node sizes. Once React Flow has measured the real ones, lay out again.
  useEffect(() => {
    if (!measured) return;
    setNodes(layout(getNodes(), graph.edges));
    requestAnimationFrame(() => fitView());
  }, [measured]);

  return (
    <ReactFlow nodes={nodes} edges={graph.edges} onNodesChange={onNodesChange} nodeTypes={nodeTypes}
      onNodeClick={onNodeClick} fitView>
      <Background />
      <Controls />
    </ReactFlow>
  );
}

function DecisionPanel({ d, open }) {
  const target = "decision:" + d.id;
  return (
    <>
      <h3>{d.decision} <Actions target={target} label={"decision " + d.id} /></h3>
      <p className="muted">{d.kind} · {d.id}{d.parent && " · serves " + d.parent}</p>
      <div data-target={target}>
        {(d.options || []).map((o, i) => (
          <div key={i} className={"option " + (o.chosen ? "chosen" : "rejected")}>
            <b>{o.chosen ? "✓ " : "✗ "}{o.option}</b>
            <div>{o.reason}</div>
          </div>
        ))}
      </div>
      {(d.scripts || []).map((name) => (
        <button key={name} onClick={() => open("script:" + name)}>{name}.py</button>
      ))}
      <NoteList target={target} />
      <RedoForm key={d.id} decisionId={d.id} />
    </>
  );
}

function ScriptPanel({ name, lines, runPath, purpose, learned }) {
  const [code, setCode] = useState(null);
  const [log, setLog] = useState(null);
  const [breakpoint, setBreakpoint] = useState(null); // a line to stop at in the debugger
  const [lineMap, setLineMap] = useState({}); // stdout line (from 0) -> script lines that printed it
  const [traced, setTraced] = useState([]); // script lines behind the output line under the mouse
  const [codeWidth, setCodeWidth] = useState(50); // percent of the panel taken by the code column
  const resizeColumns = drag((e) => {
    const box = document.querySelector(".script-panel").getBoundingClientRect();
    setCodeWidth(Math.min(Math.max(((e.clientX - box.left) / box.width) * 100, 15), 85));
  });
  // Handled by the seebacon-debug VS Code extension (debug/vscode-extension).
  const debugLink = "vscode://seebacon.seebacon-debug/debug?" +
    new URLSearchParams({ run: runPath, script: name, ...(breakpoint && { line: breakpoint }) });
  const { notes } = useNotes();
  useEffect(() => {
    fetchText("scripts/" + name + ".py").then(setCode);
    fetchText("outputs/" + name + ".log").then(setLog);
    // Written by seebacon's trace_output.py; older runs don't have it.
    fetchText("outputs/" + name + ".lines.json").then((t) => setLineMap(t ? JSON.parse(t) : {}));
  }, [name]);

  // Hovering an output line highlights the code that printed it, scrolled into view within the code box.
  const logLines = (log ?? "(no output log)").split("\n");
  const stdoutStart = logLines.indexOf("--- stdout") + 1; // the log starts "exit code N", "--- stdout"
  const hoverOutput = (i) => {
    const lines = lineMap[i - stdoutStart] || [];
    setTraced(lines);
    if (lines.length) document.querySelector(`.code [data-line="${lines[0]}"]`)?.scrollIntoView({ block: "nearest" });
  };
  // Scroll lines cited by Claude into view.
  useEffect(() => {
    if (code && lines) document.querySelector(`.code [data-line="${lines[0]}"]`)?.scrollIntoView({ block: "center" });
  }, [code, lines]);
  const cited = (i) => lines && i >= lines[0] && i <= lines[1];

  // Highlight code lines that have notes on them.
  const noted = new Set();
  for (const n of notes) {
    if (n.target === "script:" + name && n.lines) {
      for (let i = n.lines[0]; i <= n.lines[1]; i++) noted.add(i);
    }
  }
  // Code on the left, output on the right, each scrolling on its own.
  return (
    <div className="script-panel" style={{ gridTemplateColumns: codeWidth + "% 6px 1fr" }}>
      <div className="column">
      <h3>{name}.py <Actions target={"script:" + name} label={name + ".py"} /></h3>
      {purpose && <p><b>Purpose:</b> {purpose}</p>}
      <p>
        <a href={debugLink}>Debug in VS Code</a>
        <span className="muted"> {breakpoint ? "· stops at line " + breakpoint : "· click a line number to add a breakpoint"}</span>
      </p>
      <pre className="code" data-target={"script:" + name}>
        {(code ?? "(not found)").split("\n").map((line, i) => (
          <div key={i} data-line={i + 1}
            className={traced.includes(i + 1) ? "traced" : cited(i + 1) ? "cited" : noted.has(i + 1) ? "noted" : ""}>
            <span className={"lineno" + (breakpoint === i + 1 ? " breakpoint" : "")} title="Stop here in the debugger"
              onClick={() => setBreakpoint(breakpoint === i + 1 ? null : i + 1)}>{i + 1}</span>
            <span className="code-text" style={hangingIndent(line)}>{highlight(line)}</span>
          </div>
        ))}
      </pre>
      <NoteList target={"script:" + name} />
      </div>
      <div className="divider" onMouseDown={resizeColumns} />
      <div className="column">
      {learned.length > 0 && (
        <div className="learned">
          <b>Learned</b> <Actions target={"learned:" + name} label={"learned from " + name} />
          <div data-target={"learned:" + name}>{learned.map((text, i) => <p key={i}>{text}</p>)}</div>
          <NoteList target={"learned:" + name} />
        </div>
      )}
      <h3>Output <Actions target={"log:" + name} label={name + " output"} /></h3>
      {Object.keys(lineMap).length > 0 && <p className="muted">Hover over an output line to see the code that printed it.</p>}
      <pre className="wrap" data-target={"log:" + name} onMouseLeave={() => setTraced([])}>
        {logLines.map((line, i) => (
          <div key={i} className={lineMap[i - stdoutStart] ? "has-trace" : ""} onMouseEnter={() => hoverOutput(i)}>
            {line || " "}
          </div>
        ))}
      </pre>
      <NoteList target={"log:" + name} />
      </div>
    </div>
  );
}
