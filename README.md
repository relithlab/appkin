<p align="center"><img src="docs/demos/appkin-logo.svg" width="76" height="76" alt="" /></p>

<h1 align="center">Appkin Community</h1>

<p align="center"><strong>No coding or prompt-writing experience needed.</strong></p>

<p align="center">Describe what you need in your own words. Appkin helps you choose features, review a design you can understand, and keep improving the same app after you try it.</p>

<p align="center">
  <a href="#watch-the-demos">Watch the demos</a> ·
  <a href="#quick-start">Get started with Community</a> ·
  <a href="https://recast.relithlab.com/">Try the full version</a>
</p>

## Watch the demos

The full walkthroughs loop below. Click either demo to watch with narration.

### Mina’s Orders

Mina makes cakes to order and wants one place to see what to bake, who’s picking up next, and which deposits have been paid.

[![Full animated walkthrough of Mina choosing features and using her bakery app](docs/demos/minas-orders-preview.gif)](https://drive.google.com/file/d/182COhewIsPbqV2mEpRuHnC5GnDDKFR1N/view)

[Watch Mina’s Orders · 1:25](https://drive.google.com/file/d/182COhewIsPbqV2mEpRuHnC5GnDDKFR1N/view)

### Aster Invest

An upcoming capital call prompts Alex to build an app that brings his holdings, available cash, and upcoming payments into one view.

[![Full animated walkthrough of Alex building an app for his investments and cash flow](docs/demos/aster-invest-preview.gif)](https://drive.google.com/file/d/1CP0vb1eRQLdEO_fT7bTQ6yTjt6nxKzwd/view)

[Watch Aster Invest · 1:38](https://drive.google.com/file/d/1CP0vb1eRQLdEO_fT7bTQ6yTjt6nxKzwd/view)

## How Community works

1. **Describe your idea.** Start with what you want to get done, in your own words.
2. **Choose the features.** Add your own ideas or bring up to five reference apps by name or Google Play link. Pick the features you want to adapt.
3. **Review the design.** Read through the screens and workflows, make changes, and approve the plan when it fits.
4. **Build, try, and refine.** Download the APK and try it on Android. Describe what you want to change and rebuild the same project.

## Quick start

Run Appkin on a machine with **Node.js 24**, **Python 3.10+**, **JDK 17+**, and **Android SDK 35**. Install Android platform tools and build tools **35.0.0**, accept the SDK licenses, and set `JAVA_HOME` and `MELD_ANDROID_SDK` to your local installations.

Install the Codex CLI and sign in on the machine that will run Appkin.

```bash
npm install -g @openai/codex
codex login
```

Clone the repository, install dependencies, and start the workspace.

```bash
git clone https://github.com/relithlab/appkin-community.git
cd appkin-community
npm run setup
npm run build
npm start
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173), connect your OpenAI account through Codex, and describe your app. Set `MELD_API_PORT` before `npm start` if that port is in use.

Install a downloaded APK on a connected Android device with `adb install -r app.apk`. Projects and build artifacts are saved on the machine running Appkin. Run `npm run doctor -- --url http://127.0.0.1:4173` to check the local environment.

## Documentation

| Topic | Guide |
| --- | --- |
| Local workspace | [Setup and configuration](frontend/README.md) |
| Model connection | [Codex sign-in and model selection](docs/model-accounts.md) |
| Reference apps and APK builds | [Project workflow and API](docs/project-workflow.md) |

## License

Appkin Community is built by Relith Lab and released under the [Apache License 2.0](LICENSE). Third-party notices are included with their respective components.

## Try the full Appkin experience

Want some help deciding what to build? Tell Appkin what you’re trying to do. It asks a few questions, automatically researches existing apps, and recommends references. Compare what those apps do, choose the features worth adapting, and try your own Android app in the browser as you make it your own.

[**Try the full version of Appkin**](https://recast.relithlab.com/) with your beta access code.
