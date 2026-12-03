# seebacon: design WIP

Viewer for minibacon-style runs. Minimal changes to the bot.

## Steps
1. ✅ `record_decision` tool → `decisions.jsonl`
2. ✅ Viewer skeleton: decision graph (React Flow + dagre), script + output panels
3. ✅ Notes anchored to selected text, saved to `notes.json`; list of all notes
4. ✅ Ask Claude (`claude -p`, strict flags), citations that open evidence
5. ✅ Redo from a node: `--instruction` on `--resume`
6. ✅ VS Code debugger: local extension + link handler; sandbox + localhost
7. ✅ Output → code mapping: `trace_output.py` (loaded as sitecustomize) → `outputs/<name>.lines.json`; hover an output line to see its code
8. Synthesis (kept light): `purpose` on `run_python` (read from transcript) + `record_learning` {script, learned} → `learnings.jsonl`; script nodes show purpose, a "Learned" node below each
