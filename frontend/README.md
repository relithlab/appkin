# Appkin Community workspace

Describe the Android app you want. Appkin researches relevant Google Play listings and turns your idea into an editable design, then builds an APK on this machine.

## Start the workspace

From the repository root, follow the [quick start](../README.md#quick-start) to install the prerequisites. Then run:

```sh
npm run setup
npm run build
npm start
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). Set `MELD_API_PORT` before starting the server if that port is in use. The server listens on loopback.

For frontend development, run `npm run dev` from the repository root. The development server uses the same reference and project endpoints as the production build.

## Connect a model

Choose **Sign in with OpenAI** to connect Codex through its browser sign-in. Appkin detects an existing local Codex connection and lets you choose a model. See [account setup](../docs/model-accounts.md).

## Research, review, and build

Choose **Research and generate design** after describing your idea. Appkin recommends relevant Google Play references and uses their features as context for a design. Open **Reference apps found for this project** to see the listings. Edit the design directly or describe a change before approving it.

**Approve design and build app** compiles the APK. Download it and install it on Android. Return to the same project to request a change and rebuild.

[Project workflow and API](../docs/project-workflow.md)

## Check your setup

```sh
npm run typecheck
npm test
npm run doctor -- --url http://127.0.0.1:4173
```

The workspace stores project data, model selection, and build artifacts under `frontend/.meld-cache`.
