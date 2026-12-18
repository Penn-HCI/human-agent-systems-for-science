// Chat with Claude about the run, via server.py's /api/ask (which runs `claude -p`).
// Excerpts attached with "+ Ask" go along with the next question. Answers end with
// citations; clicking a verified one opens that evidence in the side panel.
import { createContext, useContext, useState } from "react";
import { selectionIn } from "./notes";
import { stream } from "./api";

export const ChatContext = createContext({ attach: () => {} });

// "+ Ask": attach the selected text in this item (or the whole item) to the next question.
export function AttachToChat({ target, label }) {
  const { attach } = useContext(ChatContext);
  return (
    <button className="small" onMouseDown={(e) => e.preventDefault()} onClick={() => attach({ target, label, ...selectionIn(target) })}
      title="Select text first to attach just that">
      + Ask
    </button>
  );
}


export function Chat({ context, setContext, open }) {
  const [messages, setMessages] = useState([]); // {role: "user", text, context} | {role: "assistant", text, citations?, error?}
  const [sessionId, setSessionId] = useState(null);
  const [question, setQuestion] = useState("");
  const [status, setStatus] = useState(null); // while waiting: "thinking…" or Claude's latest tool call

  const updateLast = (change) => setMessages((ms) => [...ms.slice(0, -1), { ...ms.at(-1), ...change(ms.at(-1)) }]);

  const send = async () => {
    if (!question.trim() || status) return;
    setMessages((ms) => [...ms, { role: "user", text: question, context }, { role: "assistant", text: "" }]);
    setStatus("thinking…");
    const body = { question, context, sessionId };
    setQuestion("");
    setContext([]);
    await stream("/api/ask", body, (e) => {
      if (e.type === "text") updateLast((m) => ({ text: m.text + e.text }));
      if (e.type === "tool") setStatus(e.text);
      if (e.type === "done") {
        setSessionId(e.sessionId);
        updateLast(() => ({ text: e.answer, citations: e.citations }));
      }
      if (e.type === "error") updateLast(() => ({ error: e.message }));
    }).catch((err) => updateLast(() => ({ error: String(err) })));
    setStatus(null);
  };

  return (
    <div className="chat">
      <div className="chat-header">
        <b>Ask Claude</b>
        <button className="small" onClick={() => { setMessages([]); setSessionId(null); }} disabled={!!status}>New chat</button>
      </div>
      <div className="messages">
        {messages.map((m, i) => (
          <div key={i} className={"message " + m.role}>
            {(m.context || []).map((c, j) => <Excerpt key={j} c={c} />)}
            <div className="wrap-text">{withCitationLinks(m.text, m.citations, open)}</div>
            {m.error && <div className="error">{m.error}</div>}
            {(m.citations || []).map((c) => (
              <div key={c.n} className="citation">
                [{c.n}]{" "}
                {c.valid
                  ? <button className="link" onClick={() => open(c.target || "file:" + c.file, c.lines)}>{c.target || c.file}</button>
                  : <span title="This quote wasn't found in that file">⚠ {c.target || c.file} (quote not found)</span>}
                {c.lines && " lines " + c.lines.join("–")}
                <blockquote>{c.quote}</blockquote>
              </div>
            ))}
          </div>
        ))}
        {status && <div className="muted">Claude is working: {status}</div>}
      </div>
      {context.map((c, i) => (
        <Excerpt key={i} c={c} onRemove={() => setContext(context.filter((_, j) => j !== i))} />
      ))}
      <textarea value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask about this run… (⌘↩ to send)"
        onKeyDown={(e) => e.key === "Enter" && (e.metaKey || e.ctrlKey) && send()} />
      <button onClick={send} disabled={!!status}>Send</button>
    </div>
  );
}

// Turns each [n] in an answer into a link that opens citation n, if its quote was verified.
// (While an answer is still streaming there are no citations yet, so [n] stays plain text.)
function withCitationLinks(text, citations, open) {
  return text.split(/(\[\d+\])/).map((part, i) => {
    const c = (citations || []).find((c) => "[" + c.n + "]" === part);
    if (!c?.valid) return part;
    return (
      <button key={i} className="link cite-ref" title={c.quote} onClick={() => open(c.target || "file:" + c.file, c.lines)}>
        {part}
      </button>
    );
  });
}

function Excerpt({ c, onRemove }) {
  return (
    <div className="excerpt">
      📎 {c.label}{c.lines && " lines " + c.lines.join("–")}
      {onRemove && <button className="small" onClick={onRemove}>×</button>}
      {c.quote && <blockquote>{c.quote}</blockquote>}
    </div>
  );
}
