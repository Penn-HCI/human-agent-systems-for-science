// Lets the seebacon viewer start a VS Code debug session for one of a run's scripts.
//
// The viewer opens   vscode://seebacon.seebacon-debug/debug?run=<run folder>&script=<name>&line=<n>
// This asks you to confirm, then debugs <run folder>/scripts/<name>.py with seebacon's
// debug/sandboxed_python, stopping on the first line (and at line <n>, if given).
const vscode = require("vscode");
const fs = require("fs");
const path = require("path");

function activate(context) {
  // VS Code ignores errors from URI handlers, so show them.
  const handleUri = (uri) =>
    debugScript(uri).catch((err) => vscode.window.showErrorMessage("seebacon debug failed: " + (err.stack || err)));
  context.subscriptions.push(vscode.window.registerUriHandler({ handleUri }));
}

async function debugScript(uri) {
  const query = new URLSearchParams(uri.query);
  const run = query.get("run") || "";
  const name = query.get("script") || "";
  const line = Number(query.get("line"));

  // Any website can open a vscode:// link, so only accept a script in a seebacon run
  // folder (<seebacon>/runs/<run>/scripts/<name>.py), and ask before running it.
  const wrapper = path.join(path.dirname(path.dirname(run)), "debug", "sandboxed_python");
  const program = path.join(run, "scripts", name + ".py");
  const isRunScript = path.isAbsolute(run) && path.basename(path.dirname(run)) === "runs" && /^[\w-]+$/.test(name);
  if (!isRunScript || !fs.existsSync(wrapper) || !fs.existsSync(program)) {
    return vscode.window.showErrorMessage("seebacon: not a script in a seebacon run: " + uri.query);
  }
  const answer = await vscode.window.showWarningMessage(
    `Debug ${name}.py from run ${path.basename(run)}? It runs in the run's sandbox.`, { modal: true }, "Debug");
  if (answer !== "Debug") return;

  const file = vscode.Uri.file(program);
  await vscode.window.showTextDocument(file);
  if (line > 0) {
    const where = new vscode.Location(file, new vscode.Position(line - 1, 0));
    vscode.debug.addBreakpoints([new vscode.SourceBreakpoint(where)]);
  }
  const started = await vscode.debug.startDebugging(undefined, {
    type: "debugpy",
    request: "launch",
    name: "seebacon: " + name + ".py",
    program,
    cwd: run,
    python: wrapper,
    env: { SEEBACON_RUN: run },
    console: "internalConsole", // started by the debugger directly, not through a terminal shell
    stopOnEntry: true,
    justMyCode: true,
  });
  if (!started) vscode.window.showErrorMessage("seebacon: VS Code couldn't start the debugger. Is the Python Debugger extension installed?");
}

module.exports = { activate };
