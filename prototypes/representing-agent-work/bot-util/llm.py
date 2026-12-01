"""Minimal chat client for two OpenAI-compatible endpoints: TrueFoundry (default) and OpenRouter.

Both take the same request (model, messages, tools, ...) and return the same
response shape; they differ only in URL, API key, headers and a few extras,
which live in ENDPOINTS below.

* TrueFoundry: models are named <backend>/<model>, e.g. azure-pennchat/GPT-5.4-Mini.
  Any model the gateway serves works. Gateway logging is turned off. It
  doesn't report a cost, so agent.py's --budget can't stop TrueFoundry runs.
* OpenRouter: every request carries provider.zdr=true and
  provider.data_collection="deny", so OpenRouter refuses to route it to any
  endpoint that retains or trains on prompts.

Every successful call appends one line to a local spend ledger
(~/.openrouter-spend/ledger.jsonl) so a separate budget widget can total it.

Put TRUEFOUNDRY_API_KEY=... and/or OPENROUTER_API_KEY=sk-or-... in .env next to
this file (gitignored), then:
    uv run python llm.py "What is a p-value?"
    uv run python llm.py --endpoint openrouter "What is a p-value?"
"""

import argparse
import datetime as dt
import json
import os
import sys
from pathlib import Path

import requests

ENDPOINTS = {
    "truefoundry": {
        "url": "https://gateway.truefoundry.ai/chat/completions",
        "key_var": "TRUEFOUNDRY_API_KEY",
        "default_model": "azure-pennchat/GPT-5.4-Mini",
        "headers": {"X-TFY-METADATA": "{}", "X-TFY-LOGGING-CONFIG": '{"enabled": false}'},
    },
    "openrouter": {
        "url": "https://openrouter.ai/api/v1/chat/completions",
        "key_var": "OPENROUTER_API_KEY",
        "default_model": "anthropic/claude-opus-5.5",
        # Optional attribution header; shows up in the OpenRouter activity page.
        "headers": {"X-Title": "build-a-bot"},
    },
}
DEFAULT_ENDPOINT = "truefoundry"

# Always sent to OpenRouter. Callers can't override it: chat() merges these keys in last.
ZDR_PROVIDER_PREFS = {"zdr": True, "data_collection": "deny"}

LEDGER = Path(os.environ.get("OPENROUTER_LEDGER", Path.home() / ".openrouter-spend" / "ledger.jsonl"))


def _load_dotenv(path=Path(__file__).with_name(".env")):
    """Load KEY=VALUE lines from .env into os.environ (real env vars win)."""
    if not path.exists():
        return
    for line in path.read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip().strip("'\""))


_load_dotenv()


def chat(messages, model=None, *, endpoint=DEFAULT_ENDPOINT, provider=None, timeout=300, **params):
    """Send a chat completion. Returns the response JSON.

    `model` defaults to the endpoint's default_model. `provider` holds extra
    OpenRouter routing preferences (e.g. {"sort": "price"}); it's ignored for
    TrueFoundry. `params` go straight into the request body (max_tokens, tools, ...).
    """
    ep = ENDPOINTS[endpoint]
    key = os.environ.get(ep["key_var"])
    if not key:
        sys.exit("Set {} in .env.".format(ep["key_var"]))

    body = {"model": model or ep["default_model"], "messages": messages, **params}
    if endpoint == "openrouter":
        body["provider"] = {**(provider or {}), **ZDR_PROVIDER_PREFS}
    elif "max_tokens" in body:
        # Newer OpenAI models (as served by Azure) reject max_tokens and want max_completion_tokens.
        body["max_completion_tokens"] = body.pop("max_tokens")

    resp = requests.post(
        ep["url"],
        headers={"Authorization": f"Bearer {key}", **ep["headers"]},
        json=body,
        timeout=timeout,
    )
    if resp.status_code != 200:
        raise RuntimeError(f"{endpoint} {resp.status_code}: {resp.text}")
    data = resp.json()
    # A request can return 200 with an error in the body (e.g. a provider failed mid-request).
    if "error" in data:
        raise RuntimeError(f"{endpoint} error: {data['error']}")
    _log_spend(data, endpoint)
    return data


def _log_spend(data, endpoint):
    usage = data.get("usage") or {}
    LEDGER.parent.mkdir(parents=True, exist_ok=True)
    entry = {
        "ts": dt.datetime.now().astimezone().isoformat(timespec="seconds"),
        "endpoint": endpoint,
        "id": data.get("id"),
        "model": data.get("model"),
        "provider": data.get("provider"),
        "prompt_tokens": usage.get("prompt_tokens"),
        "completion_tokens": usage.get("completion_tokens"),
        "cost_usd": usage.get("cost", 0.0),  # only OpenRouter reports a cost
        "app": "build-a-bot",
    }
    with LEDGER.open("a") as f:
        f.write(json.dumps(entry) + "\n")


def text_of(data):
    return data["choices"][0]["message"].get("content") or ""


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="Send one prompt and print the reply.")
    ap.add_argument("prompt", nargs="*")
    ap.add_argument("--endpoint", choices=ENDPOINTS, default=DEFAULT_ENDPOINT)
    ap.add_argument("--model")
    a = ap.parse_args()
    data = chat([{"role": "user", "content": " ".join(a.prompt) or "In one sentence, what is a p-value?"}],
                model=a.model, endpoint=a.endpoint, max_tokens=300)
    print(text_of(data))
    print(f"\n[{data.get('model')} via {a.endpoint}] {data.get('usage')}")
