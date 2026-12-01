# bot-util: design WIP

## Plan
- Standalone copy of `prototypes/build-a-bot`, for use in representing-agent-work.
- Endpoints: `clients/truefoundry.py` (default) and `clients/openrouter.py` (build-a-bot's zdr_openrouter.py, renamed; shared helpers in `clients/common.py`), picked with `--endpoint`.
- TrueFoundry: any `azure-pennchat/...` model via `--model`, no hardcoded list. Gateway logging off.
- OpenRouter: ZDR-only, as before.
- Tests stay a plain script (no pytest).

## Next steps to test
1. Add `TRUEFOUNDRY_API_KEY` (and `OPENROUTER_API_KEY`) to `.env`; add a dataset in `data/<name>/`.
2. `uv run python -m clients.truefoundry "test"` and `uv run python -m clients.openrouter "test"`.
   - If TrueFoundry rejects `max_completion_tokens`, remove that rename in `clients/truefoundry.py`.
3. `uv run python agent.py --data <name> --model azure-pennchat/GPT-5.4-Mini "..."` and check tool calls work.
4. `uv run python tests/test_sandbox.py` (with `.env` present, so the `.env` cases test something real).

## Open
- Budget: `--budget` uses TrueFoundry's `usage.costInUSD`; not sure the gateway always sends it. For a hard cap, ask Penn's gateway admin for a budget rule on the key.
