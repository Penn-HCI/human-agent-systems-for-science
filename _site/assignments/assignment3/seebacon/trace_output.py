"""Records which line of a script printed each line of its output.

Workspace copies this into each run folder as .trace/sitecustomize.py and puts .trace on
the scripts' PYTHONPATH, so Python loads it before every script. It wraps sys.stdout, and
on each write notes the line of the script that is running. When the script ends it saves
outputs/<name>.lines.json: {"<stdout line number, from 0>": [script line numbers]}.
"""

import atexit
import json
import os
import sys

SCRIPT = os.environ.get("SEEBACON_SCRIPT")
LINE_MAP = os.environ.get("SEEBACON_LINE_MAP")


class LineRecorder:
    def __init__(self, stream):
        self.stream = stream
        self.line = 0  # stdout line the next write starts on
        self.map = {}

    def write(self, text):
        frame = sys._getframe(1)
        while frame and frame.f_code.co_filename != SCRIPT:  # the innermost frame in the script
            frame = frame.f_back
        if frame and text:
            last = self.line + text.count("\n") - text.endswith("\n")
            for line in range(self.line, last + 1):
                lines = self.map.setdefault(line, [])
                if frame.f_lineno not in lines:
                    lines.append(frame.f_lineno)
        self.line += text.count("\n")
        return self.stream.write(text)

    def __getattr__(self, name):  # everything else (flush, encoding, ...) goes to the real stdout
        return getattr(self.stream, name)


def save():
    sys.stdout.flush()
    with open(LINE_MAP, "w") as f:
        json.dump(sys.stdout.map, f)


# Only in the script's own process: child processes (e.g. multiprocessing) inherit the marker.
if SCRIPT and LINE_MAP and "SEEBACON_TRACING" not in os.environ:
    os.environ["SEEBACON_TRACING"] = "1"
    sys.stdout = LineRecorder(sys.stdout)
    atexit.register(save)
