# bot-util: design WIP

## Plan
- Standalone copy of `prototypes/build-a-bot`, for use in representing-agent-work.
- Endpoints: TrueFoundry (default) and OpenRouter, through one `chat()` in `llm.py`; differences live in its `ENDPOINTS` table.
- TrueFoundry: any `azure-pennchat/...` model via `--model`, no hardcoded list. Gateway logging off.
- OpenRouter: ZDR-only, as before.
- Tests stay a plain script (no pytest).

## Next steps to test
1. Delete `zdr_openrouter.py` (replaced by `llm.py`) and the stray `../build-a-bot/` folder.
2. Add `TRUEFOUNDRY_API_KEY` (and `OPENROUTER_API_KEY`) to `.env`; add a dataset in `data/<name>/`.
3. `uv run python llm.py "test"` and `uv run python llm.py --endpoint openrouter "test"`.
   - If TrueFoundry rejects `max_completion_tokens`, remove that rename in `llm.py`.
4. `uv run python agent.py --data <name> --model azure-pennchat/GPT-5.4-Mini "..."` and check tool calls work.
5. `uv run python tests/test_sandbox.py` (with `.env` present, so the `.env` cases test something real).

## Open
- Budget: `--budget` only works on OpenRouter (TrueFoundry reports no cost). For a real cap, ask Penn's gateway admin for a budget rule on the key (gateway returns 429 when it's exceeded).
