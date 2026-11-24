# Account connection and model choice

Recast runs locally. Connect **OpenAI through Codex**, choose a model and reasoning level, and continue into the studio. Existing CLI sign-ins are detected automatically. You can change the choice from the workspace header.

We recommend **GPT-6.1 Sol · Medium** for performance and cost balance. [Official model guidance](https://developers.openai.com/api/docs/guides/model-selection), [GPT-6.1 Sol](https://developers.openai.com/api/docs/models/gpt-6.1-sol).


## Sign in

Install the [Codex CLI](https://developers.openai.com/codex/cli) on the computer running Recast. Start Recast. **Sign in with OpenAI** starts the official Codex authentication flow. Open the OpenAI link shown on the page and enter the device code when prompted; your account may need device authentication enabled. The page checks for completion automatically.

You can also sign in from a terminal on the same computer:

```bash
codex login --device-auth
```

Then choose **Check connection again** in Recast. Select the model and reasoning level, then **Continue to Recast**. A detected existing CLI login lets you continue immediately. Missing CLIs, expired authorization, cancellation and provider failures leave the page available for retry. The login flow expires after ten minutes.

Credentials remain under official CLI control. Recast keeps sign-in output temporarily in memory and forwards allowlisted authorization links and device codes to the browser. **Disconnect from Recast** clears the workspace model choice and cancels its pending login; manage the CLI login with `codex logout`.

## What the choice controls

The selected provider, model and reasoning level apply to idea clarification, listing-feature summaries, base-UI analysis, product outlines, detailed reference analysis/design, code generation and implementation review. The same setting reaches the detailed pipeline subprocess. New web requests use GPT-6.1 Sol / Medium until a GPT model choice is saved. Old Claude settings return to OpenAI sign-in without changing saved projects or completed APKs.

The backend captures the selection in an asynchronous request context so switching models does not change model calls already queued by that request. New requests use the newly saved choice. A resumed detailed pipeline retains its recorded model configuration so its cached stages and fingerprint remain reproducible. Saved feature summaries include provider/model/effort in their cache identity. Existing completed artifacts remain unchanged; selecting a model does not rebuild an app automatically. The backend checks CLI availability and reports model access through generation status.

The non-secret choice is saved atomically in ignored `frontend/.meld-cache/model-selection.json`. No API key is needed for this CLI account path. Existing provider environment settings remain available for developer workflows; credentials are not sent to the browser. Optional `MELD_CODEX_BIN` selects the installed Codex executable.

## Local workspace scope

The CLI login and model choice are shared within the local workspace. Account-management endpoints use loopback and same-origin checks. Keep the backend on its private interface and use an authenticated gateway for remote access.

[OpenAI authentication](https://developers.openai.com/codex/auth)
