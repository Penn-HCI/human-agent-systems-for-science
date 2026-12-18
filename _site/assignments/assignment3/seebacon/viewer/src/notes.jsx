// Notes: comments on an item in the side panel (a decision, script, output log, answer or steps),
// optionally anchored to text selected in it. Saved to notes.json in the run folder via server.py.
//
// A note: {id, target, label, text, created, quote?, lines?}
//   target: "decision:<id>" | "script:<name>" | "log:<name>" | "answer" | "steps"
//   quote:  the selected text; lines: [first, last] line numbers, for code
import { createContext, useContext } from "react";
import { postJSON } from "./api";

export const NotesContext = createContext({ notes: [], setNotes: () => {} });

export function useNotes() {
  return useContext(NotesContext);
}

export function saveNotes(notes) {
  return postJSON("/api/notes", notes);
}

export function countNotes(notes, targets) {
  return notes.filter((n) => targets.includes(n.target)).length;
}

// The current text selection, if it lies inside the element marked data-target={target}.
// Inside code (elements marked data-line), also the range of lines it covers.
export function selectionIn(target) {
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed) return {};
  const element = (node) => (node.nodeType === 1 ? node : node.parentElement);
  const start = element(sel.anchorNode);
  const end = element(sel.focusNode);
  const box = start?.closest("[data-target]");
  if (!box || box.dataset.target !== target || !box.contains(end)) return {};
  const line = (el) => Number(el.closest("[data-line]")?.dataset.line);
  const [a, b] = [line(start), line(end)];
  return { quote: sel.toString(), lines: a && b ? [Math.min(a, b), Math.max(a, b)] : undefined };
}

export function AddNote({ target, label }) {
  const { notes, setNotes } = useNotes();
  const add = () => {
    const anchor = selectionIn(target);
    const text = window.prompt(anchor.quote ? "Note on the selected text:" : "Note on " + label + ":");
    if (!text) return;
    const note = { id: Date.now().toString(36), target, label, ...anchor, text, created: new Date().toISOString() };
    setNotes([...notes, note]);
  };
  // preventDefault on mousedown keeps the text selection alive while the button is clicked.
  return (
    <button className="small" onMouseDown={(e) => e.preventDefault()} onClick={add}
      title="Select text first to anchor the note to it">
      + Note
    </button>
  );
}

function Note({ note, onOpen }) {
  const { notes, setNotes } = useNotes();
  const update = (text) => setNotes(notes.map((n) => (n.id === note.id ? { ...n, text } : n)));
  const remove = () => window.confirm("Delete this note?") && setNotes(notes.filter((n) => n.id !== note.id));
  return (
    <div className="note">
      {onOpen && <button className="link" onClick={() => onOpen(note.target)}>{note.label}</button>}
      {note.lines && <span className="muted"> lines {note.lines[0]}–{note.lines[1]}</span>}
      {note.quote && <blockquote>{note.quote}</blockquote>}
      <textarea defaultValue={note.text} onBlur={(e) => e.target.value !== note.text && update(e.target.value)} />
      <button className="small" onClick={remove}>Delete</button>
    </div>
  );
}

// The notes on one item, shown under it in the side panel.
export function NoteList({ target }) {
  const { notes } = useNotes();
  return notes.filter((n) => n.target === target).map((n) => <Note key={n.id} note={n} />);
}

// Every note in the run, each with a link back to its item.
export function AllNotes({ onOpen }) {
  const { notes } = useNotes();
  return (
    <>
      <h3>All notes</h3>
      {notes.length === 0 && <p className="muted">No notes yet. Select text in a panel and click “+ Note”.</p>}
      {notes.map((n) => <Note key={n.id} note={n} onOpen={onOpen} />)}
    </>
  );
}
