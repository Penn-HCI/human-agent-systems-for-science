// "Redo from here": rerun seebacon from the step where a decision was made, with an
// instruction for what to do differently. The new run gets its own folder, opened in a new tab.
import { useState } from "react";
import { stream } from "./api";

export function RedoForm({ decisionId }) {
  const [instruction, setInstruction] = useState("");
  const [lines, setLines] = useState([]); // seebacon's printed output
  const [newRun, setNewRun] = useState(null);
  const [state, setState] = useState("idle"); // idle | running | done

  const redo = async () => {
    if (!instruction.trim()) return;
    setState("running");
    setLines([]);
    setNewRun(null);
    await stream("/api/redo", { decision: decisionId, instruction }, (e) => {
      if (e.type === "line") setLines((ls) => [...ls, e.text]);
      if (e.type === "run") setNewRun(e.name);
      if (e.type === "error") setLines((ls) => [...ls, "error: " + e.message]);
    });
    setState("done");
  };

  return (
    <div className="redo">
      <b>Redo from here</b>
      <p className="muted">Reruns the agent from just before decision {decisionId}, with your instruction. Uses the run's model and budget.</p>
      <textarea value={instruction} onChange={(e) => setInstruction(e.target.value)} disabled={state === "running"}
        placeholder="e.g. Use a non-parametric test, since the task times look skewed." />
      <button onClick={redo} disabled={state === "running"}>{state === "running" ? "Running…" : "Redo"}</button>
      {newRun && <a href={"?run=" + newRun} target="_blank"> Open new run{state === "running" && " (still running)"}</a>}
      {lines.length > 0 && <pre className="wrap">{lines.join("\n")}</pre>}
    </div>
  );
}
