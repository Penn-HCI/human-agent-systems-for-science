"""Minimal client for the TrueFoundry gateway, which speaks the OpenAI chat API.

Models are named <backend>/<model>, e.g. azure-pennchat/GPT-5.4-Mini. Any model
the gateway serves works; there's no list of them here.

Unlike zdr_openrouter.py, this does NOT enforce zero data retention, and the
gateway doesn't report a cost, so agent.py's --budget can't stop a run.

Put TRUEFOUNDRY_API_KEY=... in .env next to this file (gitignored), then:
    uv run python truefoundry.py "What is a p-value?"
"""

import os
import sys

import requests

from zdr_openrouter import _load_dotenv, text_of

API_URL = "https://gateway.truefoundry.ai/chat/completions"
DEFAULT_MODEL = "azure-pennchat/GPT-5.4-Mini"

_load_dotenv()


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
            "X-TFY-LOGGING-CONFIG": '{"enabled": true}',
        },
        json={"model": model, "messages": messages, **params},
        timeout=timeout,
    )
    if resp.status_code != 200:
        raise RuntimeError(f"TrueFoundry {resp.status_code}: {resp.text}")
    data = resp.json()
    if "error" in data:
        raise RuntimeError(f"TrueFoundry error: {data['error']}")
    return data


if __name__ == "__main__":
    prompt = " ".join(sys.argv[1:]) or "In one sentence, what is a p-value?"
    model = os.environ.get("MODEL", DEFAULT_MODEL)
    data = chat([{"role": "user", "content": prompt}], model=model, max_tokens=300)
    print(text_of(data))
    print(f"\n[{data.get('model')}] {data.get('usage')}")
