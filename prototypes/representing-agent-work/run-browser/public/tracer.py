"""Record a script's run one line at a time, for the step-through browser (runs in Pyodide).

record(code) runs the script and returns JSON: a list of steps, each the state just
before a line runs (line number, variables, how much had been printed so far).

namespace_at(code, n) reruns the script, stops at step n and returns its variables,
so evaluate(ns, source) can answer console input against them.
"""

import contextlib
import io
import json
import os
import reprlib
import sys
import traceback
import types

os.environ.setdefault("MPLBACKEND", "Agg")  # plots go to files, not the page

FILENAME = "<script>"
MAX_STEPS = 5000
TABLE_ROWS = 20

_repr = reprlib.Repr()
_repr.maxstring = _repr.maxother = 300
_repr.maxlist = _repr.maxdict = 30


class StopRun(BaseException):
    """Raised to stop a run early. BaseException, so a script's `except Exception` can't catch it."""


def describe(value):
    """A JSON-able summary of a value: DataFrames and Series as an HTML table, anything else as a short repr."""
    pd = sys.modules.get("pandas")  # only if the script imported it
    if pd and isinstance(value, (pd.DataFrame, pd.Series)):
        frame = value.to_frame() if isinstance(value, pd.Series) else value
        return {
            "type": type(value).__name__,
            "shape": list(value.shape),
            "html": frame.head(TABLE_ROWS).to_html(border=0, max_cols=30),
        }
    return {"type": type(value).__name__, "repr": _repr.repr(value)}


def variables(names):
    """The script's own variables: no modules, functions, classes or __dunder__ names."""
    return {
        name: describe(value)
        for name, value in names.items()
        if not name.startswith("__") and not isinstance(value, (types.ModuleType, types.FunctionType, type))
    }


def run(code, on_line):
    """Run `code`, calling on_line(frame, printed) before each of its lines. Returns (namespace, printed text, error)."""
    ns = {"__name__": "__main__"}
    out = io.StringIO()

    def trace(frame, event, arg):
        if frame.f_code.co_filename != FILENAME:
            return None  # don't trace inside pandas etc.
        if event == "line":
            on_line(frame, out.tell())
        return trace

    error = None
    sys.settrace(trace)
    try:
        with contextlib.redirect_stdout(out):
            exec(compile(code, FILENAME, "exec"), ns)
    except StopRun:
        pass
    except Exception as e:
        error = "".join(traceback.format_exception_only(e)).strip()
        script_lines = [f.lineno for f in traceback.extract_tb(e.__traceback__) if f.filename == FILENAME]
        if script_lines:
            error = "line {}: {}".format(script_lines[-1], error)
    finally:
        sys.settrace(None)
    return ns, out.getvalue(), error


def record(code):
    steps = []

    def on_line(frame, printed):
        if len(steps) >= MAX_STEPS:
            raise StopRun()
        steps.append({"line": frame.f_lineno, "vars": variables(frame.f_locals), "printed": printed})

    ns, printed, error = run(code, on_line)
    # One last step for the state after the script finished (line None).
    steps.append({"line": None, "vars": variables(ns), "printed": len(printed)})
    return json.dumps({"steps": steps, "output": printed, "error": error, "truncated": len(steps) > MAX_STEPS})


def namespace_at(code, n):
    count = 0
    stopped = {}

    def on_line(frame, printed):
        nonlocal count
        if count == n:
            stopped["ns"] = {**frame.f_globals, **frame.f_locals}
            raise StopRun()
        count += 1

    ns, _, _ = run(code, on_line)
    return stopped.get("ns", ns)  # past the last line: the finished script's variables


def evaluate(ns, source):
    """Evaluate console input against `ns`. Expressions show their value; statements (x = ...) just run."""
    out = io.StringIO()
    value, error = None, None
    try:
        with contextlib.redirect_stdout(out):
            try:
                value = eval(source, ns)
            except SyntaxError:
                exec(source, ns)
    except Exception as e:
        error = "".join(traceback.format_exception_only(e)).strip()
    return json.dumps({
        "printed": out.getvalue(),
        "value": None if value is None else describe(value),
        "error": error,
    })
