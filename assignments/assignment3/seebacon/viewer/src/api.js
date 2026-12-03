// Talking to server.py. The page shows one run, named in its address: ?run=<folder in runs/>.
export const RUN = new URLSearchParams(window.location.search).get("run");

// An /api URL for this run, with extra query parameters.
export function api(path, params = {}) {
  return path + "?" + new URLSearchParams({ run: RUN, ...params });
}

export async function fetchText(path) {
  const r = await fetch(api("/api/file", { path }));
  return r.ok ? r.text() : null;
}

export function postJSON(path, body) {
  return fetch(api(path), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
}

// Reads the newline-delimited JSON events a streaming endpoint sends back, calling onEvent for each.
export async function stream(path, body, onEvent) {
  const r = await postJSON(path, body);
  if (!r.ok) return onEvent({ type: "error", message: "server said " + r.status + ": " + (await r.text()) });
  const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    const lines = buffer.split("\n");
    buffer = lines.pop();
    lines.filter((l) => l.trim()).forEach((l) => onEvent(JSON.parse(l)));
  }
}
