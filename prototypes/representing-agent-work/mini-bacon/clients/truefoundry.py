"""Minimal client for the TrueFoundry gateway, which speaks the OpenAI chat API.

Models are named <backend>/<model>, e.g. azure-pennchat/GPT-5.4-Mini. Any model
the gateway serves works; there's no list of them here.

Unlike openrouter.py, this does NOT enforce zero data retention.

Every successful call appends one line to a local spend ledger
(~/.truefoundry-spend/ledger.jsonl), with the cost the gateway reports.

Put TRUEFOUNDRY_API_KEY=... in mini-bacon/.env (gitignored), then from mini-bacon/:
    uv run python -m clients.truefoundry "What is a p-value?"
"""

import datetime as dt
import json
import os
import sys
from pathlib import Path

import requests

from .common import load_dotenv, text_of

API_URL = "https://gateway.truefoundry.ai/chat/completions"
DEFAULT_MODEL = "azure-pennchat/GPT-5.4-Mini"
LEDGER = Path(os.environ.get("TRUEFOUNDRY_LEDGER", Path.home() / ".truefoundry-spend" / "ledger.jsonl"))

load_dotenv()


def chat(messages, model=DEFAULT_MODEL, *, timeout=300, **params):
    """Send a chat completion through the gateway. Returns the response JSON.

    `params` go straight into the request body (max_tokens, tools, ...).
    """
    key = os.environ.get("TRUEFOUNDRY_API_KEY")
    if not key:
        sys.exit("Set TRUEFOUNDRY_API_KEY in .env.")

    # Newer OpenAI models (as served by Azure) reject max_tokens and want max_completion_tokens.
    if "max_tokens" in params:
        params["max_completion_tokens"] = params.pop("max_tokens")

    resp = requests.post(
        API_URL,
        headers={
            "Authorization": f"Bearer {key}",
            "X-TFY-METADATA": "{}",
            "X-TFY-LOGGING-CONFIG": '{"enabled": false}',
        },
        json={"model": model, "messages": messages, **params},
        timeout=timeout,
    )
    if resp.status_code != 200:
        raise RuntimeError(f"TrueFoundry {resp.status_code}: {resp.text}")
    data = resp.json()
    if "error" in data:
        raise RuntimeError(f"TrueFoundry error: {data['error']}")
    _log_spend(data)
    return data


def _log_spend(data):
    usage = data.get("usage") or {}
    LEDGER.parent.mkdir(parents=True, exist_ok=True)
    entry = {
        "ts": dt.datetime.now().astimezone().isoformat(timespec="seconds"),
        "id": data.get("id"),
        "model": data.get("model"),
        "prompt_tokens": usage.get("prompt_tokens"),
        "completion_tokens": usage.get("completion_tokens"),
        # XXX: costInUSD isn't in the OpenAI API; we're not 100% sure the gateway always sends it.
        "cost_usd": usage.get("costInUSD", 0.0),
        "app": "mini-bacon",
    }
    with LEDGER.open("a") as f:
        f.write(json.dumps(entry) + "\n")


if __name__ == "__main__":
    prompt = " ".join(sys.argv[1:]) or "In one sentence, what is a p-value?"
    model = os.environ.get("MODEL", DEFAULT_MODEL)
    data = chat([{"role": "user", "content": prompt}], model=model, max_tokens=300)
    print(text_of(data))
    print(f"\n[{data.get('model')}] {data.get('usage')}")
