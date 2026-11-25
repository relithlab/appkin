# Appkin Community workspace

Describe the Android app you want and bring any Google Play references you already know. Choose features from the listings you confirm, review the editable design, and build an APK on this machine.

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

## Add references and build

Enter a known app name or paste the Google Play listing link. Confirm the match before Appkin reads its feature list. You can add up to five reference apps, or start directly from your description.

Choose and customize features, then review the design. **Approve design and build app** compiles the APK. Download it and install it on Android. Return to your project to edit the design or request a change and rebuild.

[Project workflow and API](../docs/project-workflow.md)

## Check your setup

```sh
npm run typecheck
npm test
npm run doctor -- --url http://127.0.0.1:4173
```

The workspace stores project data, model selection, and build artifacts under `frontend/.meld-cache`.
