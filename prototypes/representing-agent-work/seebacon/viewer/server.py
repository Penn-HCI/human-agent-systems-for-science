"""Serves seebacon's run folders (runs/) to the viewer. Localhost only.

    uv run python viewer/server.py

Every request names its run with ?run=<folder name in runs/>.
GET  /api/runs             names of all runs
GET  /api/run              decisions, script names, answer, steps and notes for the run
GET  /api/file?path=REL    one text file inside the run folder (e.g. scripts/x.py)
POST /api/notes            replace the run's notes.json (the only file this server writes)
POST /api/ask              ask Claude about the run; streams back newline-delimited JSON events
POST /api/redo             rerun seebacon from a decision with an instruction; streams its output

/api/ask is the app's only link to Claude. `claude -p` sends the question, and any run files
Claude reads, to Anthropic like any Claude Code session. Claude gets only the Read/Grep/Glob
tools, `--restricted` confines them to the run folder, `--permission-mode dontAsk` denies
anything that would need approval, and no MCP servers load.

/api/redo runs `seebacon.py --resume`, which calls the model (with the run's recorded
endpoint and model) and writes a new run folder, exactly as if you ran it yourself.
"""

import json
import re
import subprocess
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

PORT = 8765
# The viewer's page (Vite's dev server, see vite.config.js). Only it may POST here.
APP_ORIGINS = {"http://127.0.0.1:5173", "http://localhost:5173"}
ROOT = Path(__file__).resolve().parents[1]  # the seebacon folder
RUNS = ROOT / "runs"
ASK_PROMPT = Path(__file__).with_name("ask_prompt.md")
CLAUDE_ARGS = [
    "claude", "-p",
    "--tools", "Read", "Grep", "Glob",
    "--permission-mode", "dontAsk",
    "--restricted",
    "--strict-mcp-config",
    "--output-format", "stream-json",
    "--verbose",
    "--include-partial-messages",
]


def run_dir(name):
    """runs/<name>, or None if that isn't a run folder."""
    p = (RUNS / (name or "")).resolve()
    return p if p.parent == RUNS.resolve() and p.is_dir() else None


def run_file(run, rel):
    """A file inside the run folder, or None for anything outside it."""
    p = (run / rel).resolve()
    return p if run in p.parents and p.is_file() else None


def read_jsonl(p):
    return [json.loads(line) for line in p.read_text().splitlines() if line.strip()] if p.exists() else []


def read_decisions(run):
    return read_jsonl(run / "decisions.jsonl")


def script_purposes(run):
    """{script name: purpose}, from the run_python calls in the transcript (a rerun's purpose wins)."""
    p = run / "transcript.json"
    purposes = {}
    for m in json.loads(p.read_text()) if p.exists() else []:
        for call in m.get("tool_calls") or []:
            if call["function"]["name"] == "run_python":
                try:
                    args = json.loads(call["function"].get("arguments") or "{}")
                except ValueError:
                    continue
                if args.get("purpose"):
                    purposes[args.get("name")] = args["purpose"]
    return purposes


def load_run(run):
    def text(name):
        p = run / name
        return p.read_text(errors="replace") if p.exists() else ""

    decisions = read_decisions(run)
    # In a redone run, mark the decisions copied unchanged from the run it was redone from.
    parent = text("resumed_from.txt").rsplit(" step ", 1)[0]
    if parent:
        earlier = {json.dumps(d, sort_keys=True) for d in read_decisions(ROOT / parent)}  # parent may be relative to ROOT
        for d in decisions:
            d["unchanged"] = json.dumps(d, sort_keys=True) in earlier
    return {
        "name": run.name,
        "path": str(run),  # for "Debug in VS Code" links
        "decisions": decisions,
        "learnings": read_jsonl(run / "learnings.jsonl"),  # [{script, learned}]
        "purposes": script_purposes(run),
        "scripts": sorted(p.stem for p in (run / "scripts").glob("*.py")),
        "answer": text("answer.md"),
        "steps": text("steps.txt"),
        "notes": json.loads(text("notes.json") or "[]"),
        "resumedFrom": text("resumed_from.txt").strip(),
        "instruction": text("instruction.txt").strip(),
    }


# --- Asking Claude

def build_prompt(question, context):
    """The instructions, the excerpts the scientist attached, then the question."""
    parts = [ASK_PROMPT.read_text()]
    for c in context:
        where = c["label"] + (" (lines {}-{})".format(*c["lines"]) if c.get("lines") else "")
        parts.append("Excerpt from {} [target {}]:\n{}".format(where, c["target"], c.get("quote") or "(the whole item)"))
    parts.append("Question: " + question)
    return "\n\n".join(parts)


def target_file(run, target):
    """The run file behind a viewer target like "script:x" or "answer"."""
    kind, _, name = target.partition(":")
    name = re.sub(r"[^\w-]", "", name)
    rel = {"script": "scripts/{}.py", "log": "outputs/{}.log", "decision": "decisions.jsonl", "learned": "learnings.jsonl",
           "answer": "answer.md", "steps": "steps.txt"}.get(kind)
    return run_file(run, rel.format(name)) if rel else None


def normalize(s):
    """Collapse whitespace, so quotes match regardless of line breaks and indentation."""
    return " ".join(s.split())


def check_citation(run, c):
    """Mark whether a citation's quote really appears in the file it points at."""
    p = target_file(run, c.get("target", "")) if c.get("target") else run_file(run, c.get("file", ""))
    quote = normalize(c.get("quote") or "")
    if not p or not quote:
        return {**c, "valid": False}
    raw = p.read_text(errors="replace")
    # Also try with JSON escapes undone, so a quote can match text stored in a JSON file.
    unescaped = raw.replace("\\n", "\n").replace("\\t", "\t").replace('\\"', '"').replace("\\\\", "\\")
    return {**c, "valid": quote in normalize(raw) or quote in normalize(unescaped)}


def split_citations(run, text):
    """Claude ends its answer with a ```citations block holding a JSON list; split it off."""
    match = re.search(r"```citations\s*([\s\S]*?)```\s*$", text)
    if not match:
        return text.strip(), []
    try:
        citations = json.loads(match.group(1))
    except ValueError:
        citations = []  # a malformed block: show the answer without citations
    return text[:match.start()].strip(), [check_citation(run, c) for c in citations if isinstance(c, dict)]


# --- Redoing from a decision

def decision_step(run, decision_id):
    """The step (as in steps.txt) at which the agent recorded decision `decision_id`, or None."""
    step, found = 0, None
    for m in json.loads((run / "transcript.json").read_text()):
        if m["role"] != "assistant":
            continue
        step += 1
        for call in m.get("tool_calls") or []:
            fn = call["function"]
            if fn["name"] == "record_decision" and json.loads(fn.get("arguments") or "{}").get("id") == decision_id:
                found = step  # a repeated id: the later one wins, as in the viewer
    return found


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        url = urlparse(self.path)
        query = parse_qs(url.query)
        if url.path == "/api/runs":
            names = sorted((p.name for p in RUNS.iterdir() if p.is_dir()), reverse=True) if RUNS.exists() else []
            return self.reply(200, json.dumps(names), "application/json")
        run = run_dir(query.get("run", [""])[0])
        if run and url.path == "/api/run":
            return self.reply(200, json.dumps(load_run(run)), "application/json")
        if run and url.path == "/api/file":
            p = run_file(run, query.get("path", [""])[0])
            if p:
                return self.reply(200, p.read_text(errors="replace"), "text/plain; charset=utf-8")
        self.reply(404, "not found", "text/plain")

    def do_POST(self):
        # Only JSON posts from this app's own page. (Requiring JSON makes browsers check with
        # the server, which never says yes, before another website could send one.)
        # (Origin is compared to a fixed list, not Host: Vite's proxy rewrites Host to this server.)
        origin = self.headers.get("Origin")
        if self.headers.get("Content-Type") != "application/json" or (origin and origin not in APP_ORIGINS):
            return self.reply(403, "forbidden", "text/plain")
        url = urlparse(self.path)
        run = run_dir(parse_qs(url.query).get("run", [""])[0])
        body = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))))
        if not run:
            return self.reply(404, "no such run", "text/plain")
        if url.path == "/api/notes" and isinstance(body, list):
            (run / "notes.json").write_text(json.dumps(body, indent=1))
            return self.reply(200, "ok", "text/plain")
        if url.path == "/api/ask" and isinstance(body, dict):
            return self.ask(run, body.get("question"), body.get("context") or [], body.get("sessionId"))
        if url.path == "/api/redo" and isinstance(body, dict):
            return self.redo(run, body.get("decision"), body.get("instruction"))
        self.reply(400, "bad request", "text/plain")

    def start_stream(self):
        """Start a response of newline-delimited JSON events; returns a function that sends one."""
        self.send_response(200)
        self.send_header("Content-Type", "application/x-ndjson")
        self.end_headers()

        def send(event):
            self.wfile.write((json.dumps(event) + "\n").encode())
            self.wfile.flush()
        return send

    def ask(self, run, question, context, session_id):
        # Session ids are UUIDs; checking keeps anything else out of claude's arguments.
        if not isinstance(question, str) or not (session_id is None or re.fullmatch(r"[0-9a-f-]{36}", str(session_id))):
            return self.reply(400, "bad request", "text/plain")
        send = self.start_stream()
        args = CLAUDE_ARGS + (["--resume", session_id] if session_id else [])
        try:
            proc = subprocess.Popen(args, cwd=run, text=True,
                                    stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        except OSError as e:
            return send({"type": "error", "message": "Couldn't start claude: {}".format(e)})
        proc.stdin.write(build_prompt(question, context))  # on stdin, so its length doesn't matter
        proc.stdin.close()
        try:
            # Turn Claude's stream-json events into the app's simpler ones.
            for line in proc.stdout:
                try:
                    e = json.loads(line)
                except ValueError:
                    continue
                delta = e.get("event", {}).get("delta", {})
                if e["type"] == "stream_event" and delta.get("type") == "text_delta":
                    send({"type": "text", "text": delta["text"]})
                elif e["type"] == "assistant":
                    for c in e["message"]["content"]:
                        if c["type"] == "tool_use":
                            send({"type": "tool", "text": "{} {}".format(c["name"], json.dumps(c["input"]))})
                elif e["type"] == "result":
                    answer, citations = split_citations(run, e.get("result") or "")
                    send({"type": "done", "sessionId": e.get("session_id"), "answer": answer, "citations": citations})
        except BrokenPipeError:  # the browser went away: stop Claude
            proc.kill()
            return
        if proc.wait() != 0:
            send({"type": "error", "message": proc.stderr.read().strip() or "claude exited with code {}".format(proc.returncode)})

    def redo(self, run, decision_id, instruction):
        step = decision_step(run, decision_id) if isinstance(decision_id, str) else None
        if not step or not isinstance(instruction, str) or not instruction.strip():
            return self.reply(400, "need a decision recorded in this run and an instruction", "text/plain")
        settings = json.loads((run / "settings.json").read_text()) if (run / "settings.json").exists() else {}
        args = [sys.executable, "-u", str(ROOT / "seebacon.py"), "--resume", str(run), "--from-step", str(step),
                "--instruction", instruction]
        for key in ("endpoint", "model", "budget", "max_steps"):
            if key in settings:
                args += ["--" + key.replace("_", "-"), str(settings[key])]
        send_event = self.start_stream()

        def send(event):  # the run keeps going if the browser goes away, like one started from the terminal
            try:
                send_event(event)
            except BrokenPipeError:
                pass

        send({"type": "line", "text": "redoing from step {} with the run's settings: {}".format(step, settings or "defaults")})
        proc = subprocess.Popen(args, cwd=ROOT, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        for line in proc.stdout:
            match = re.match(r"run folder: runs/(\S+)", line)
            if match:
                send({"type": "run", "name": match.group(1)})
            send({"type": "line", "text": line.rstrip()})
        send({"type": "done", "code": proc.wait()})

    def reply(self, code, body, content_type):
        data = body.encode()
        self.send_response(code)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


if __name__ == "__main__":
    print("serving", RUNS, "on http://127.0.0.1:{}".format(PORT))
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
