// Step through a minibacon script: run it once in Pyodide recording every step (tracer.py),
// then the buttons just move through the recorded steps.

const $ = (id) => document.getElementById(id);

let pyodide, tracer;
let run, code, recording, step = 0;
let console_ns, console_step; // the variables the console evaluates against, and their step

async function main() {
  pyodide = await loadPyodide();
  pyodide.FS.writeFile("/tracer.py", await (await fetch("tracer.py")).text());
  pyodide.runPython("import sys; sys.path.insert(0, '/')");
  tracer = pyodide.pyimport("tracer");

  const runs = await (await fetch("/api/runs")).json();
  $("runs").innerHTML = runs.map((r) => `<option>${r}</option>`).join("");
  $("runs").onchange = () => openRun($("runs").value);
  await openRun(runs[0]);
}

// Copy the run's scripts, data and outputs into Pyodide's in-memory filesystem, then list its scripts.
async function openRun(name) {
  setStatus(`Loading run ${name}…`);
  run = name;
  recording = undefined;
  forgetConsole();
  $("code").innerHTML = $("vars").innerHTML = $("output").textContent = $("history").innerHTML = "";
  const dir = `/runs/${name}`;
  const files = await (await fetch(`/api/runs/${name}/files`)).json();
  for (const file of files) {
    const bytes = new Uint8Array(await (await fetch(`/runs/${name}/${file}`)).arrayBuffer());
    pyodide.FS.mkdirTree(`${dir}/${file.split("/").slice(0, -1).join("/")}`);
    pyodide.FS.writeFile(`${dir}/${file}`, bytes);
  }
  pyodide.runPython(`import os; os.chdir(${JSON.stringify(dir)})`);

  const scripts = files.filter((f) => f.startsWith("scripts/") && f.endsWith(".py")).sort();
  $("scripts").innerHTML = "";
  for (const file of scripts) {
    const li = document.createElement("li");
    li.textContent = file.slice("scripts/".length);
    li.onclick = () => {
      document.querySelectorAll("#scripts li").forEach((el) => el.classList.remove("selected"));
      li.classList.add("selected");
      openScript(file);
    };
    $("scripts").append(li);
  }
  setStatus("Pick a script.");
}

async function openScript(file) {
  code = pyodide.FS.readFile(`/runs/${run}/${file}`, { encoding: "utf8" });
  setStatus(`Loading packages for ${file}…`);
  await pyodide.loadPackagesFromImports(code);
  setStatus(`Running ${file}…`);
  await new Promise((r) => setTimeout(r)); // let the status show before Python blocks the page
  recording = JSON.parse(tracer.record(code));
  forgetConsole();
  $("history").innerHTML = "";
  $("code").innerHTML = code
    .split("\n")
    .map((text, i) => `<div><span class="lineno">${i + 1}</span>${escape(text) || " "}</div>`)
    .join("");
  $("slider").max = recording.steps.length - 1;
  let status = `${recording.steps.length} steps.`;
  if (recording.truncated) status += " Stopped early: too many steps.";
  if (recording.error) status += ` Error at the end — ${recording.error}`;
  setStatus(status);
  show(0);
}

function show(n) {
  if (!recording) return;
  step = Math.max(0, Math.min(n, recording.steps.length - 1));
  const current = recording.steps[step];
  const previous = recording.steps[step - 1];

  document.querySelectorAll("#code .current").forEach((el) => el.classList.remove("current"));
  if (current.line) {
    const lineEl = $("code").children[current.line - 1];
    lineEl.classList.add("current");
    lineEl.scrollIntoView({ block: "nearest" });
  }
  $("slider").value = step;
  $("position").textContent = `step ${step + 1} of ${recording.steps.length}` +
    (current.line ? ` · line ${current.line}` : " · finished");

  $("vars").innerHTML = "";
  for (const [name, value] of Object.entries(current.vars)) {
    const changed = !previous || JSON.stringify(previous.vars[name]) !== JSON.stringify(value);
    $("vars").append(renderValue(name, value, changed));
  }
  $("output").textContent = recording.output.slice(0, current.printed);
  $("output").scrollTop = $("output").scrollHeight;
}

// One variable: a header (name, type, shape) and either a table or a repr.
function renderValue(name, value, changed) {
  const div = document.createElement("div");
  div.className = "var" + (changed ? " changed" : "");
  const shape = value.shape ? ` ${value.shape.join(" × ")}` : "";
  div.innerHTML = `<div class="var-head"><b>${escape(name)}</b> <span>${escape(value.type)}${shape}</span></div>`;
  if (value.html) {
    const table = document.createElement("div");
    table.className = "table";
    table.innerHTML = value.html; // pandas escapes cell contents
    div.append(table);
  } else {
    const pre = document.createElement("pre");
    pre.textContent = value.repr;
    div.append(pre);
  }
  return div;
}

async function evaluate(source) {
  if (!recording || !source.trim()) return;
  if (console_step !== step) {
    forgetConsole();
    console_ns = tracer.namespace_at(code, step);
    console_step = step;
  }
  const result = JSON.parse(tracer.evaluate(console_ns, source));
  const entry = document.createElement("div");
  entry.className = "entry";
  entry.innerHTML = `<pre class="input">&gt;&gt;&gt; ${escape(source)}</pre>`;
  if (result.printed) entry.append(Object.assign(document.createElement("pre"), { textContent: result.printed }));
  if (result.error) entry.append(Object.assign(document.createElement("pre"), { className: "error", textContent: result.error }));
  if (result.value) entry.append(renderValue("", result.value, false));
  $("history").append(entry);
  entry.scrollIntoView({ block: "nearest" });
}

function forgetConsole() {
  if (console_ns) console_ns.destroy();
  console_ns = console_step = undefined;
}

function setStatus(text) {
  $("status").textContent = text;
}

function escape(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

$("first").onclick = () => show(0);
$("prev").onclick = () => show(step - 1);
$("next").onclick = () => show(step + 1);
$("last").onclick = () => show(Infinity);
$("slider").oninput = () => show(Number($("slider").value));
document.addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT") return; // the console types; the slider has its own arrow keys
  if (e.key === "ArrowRight") show(step + 1);
  if (e.key === "ArrowLeft") show(step - 1);
});
$("console").addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    evaluate(e.target.value);
    e.target.value = "";
  }
});

main().catch((e) => setStatus(`Error: ${e.message}`));
