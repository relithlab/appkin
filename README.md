<p align="center"><img src="docs/demos/appkin-logo.svg" width="76" height="76" alt="" /></p>

<h1 align="center">Appkin Community</h1>

<p align="center"><strong>Turn an everyday problem into an Android app.</strong></p>

<p align="center">Tell Appkin what you need. It finds existing apps to learn from, helps you decide what to build, and turns your choices into an Android APK you can keep improving.</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#watch-the-demos">Demos</a> ·
  <a href="#how-appkin-works">How it works</a> ·
  <a href="#documentation">Documentation</a>
</p>

## Watch the demos

### Mina’s Orders

[![Animated walkthrough of Mina comparing bakery tools in Appkin and recording a cake deposit on Android.](docs/demos/minas-orders-preview.gif)](docs/demos/minas-orders.mp4)

Mina wants one place for cake orders, deposits, and pickups. She compares OrdersDo and Bakesy in Appkin, adapts the order form, and uses her app to see who is picking up next and what they still owe.

[Watch the full narrated walkthrough · 1:25](docs/demos/minas-orders.mp4)

### Aster Invest

[![Animated walkthrough of Appkin’s investment app research and Aster Invest’s stock chart, holding entry, and portfolio overview.](docs/demos/aster-invest-preview.gif)](docs/demos/aster-invest.mp4)

An upcoming capital call sends Alex looking for a clearer view of his portfolio. He chooses Vyzer as a starting point, then uses Aster Invest to research Alphabet, add a holding, and see how upcoming payments affect his cash.

[Watch the full narrated walkthrough · 1:38](docs/demos/aster-invest.mp4)

## How Appkin works

| Step | What Appkin helps you do |
| --- | --- |
| **1. Describe the idea** | Explain what you want to do in your own words. Appkin asks a few questions and turns your answers into a search plan. |
| **2. Explore reference apps** | Compare Google Play listings and features. Appkin suggests a starting point and shows the alternatives. |
| **3. Choose what to build** | Pick the features you want, add your own, and review the design before approving it. |
| **4. Build and improve** | Install the Android APK, try it, then give feedback and rebuild the same project. |

[Read the project workflow](docs/project-workflow.md)

## Quick start

Run Appkin on a machine with **Node.js 24**, **Python 3.10+**, **JDK 17+**, and **Android SDK 35**. Install Android platform tools and build tools **35.0.0**, accept the SDK licenses, and set `JAVA_HOME` and `MELD_ANDROID_SDK` to your local installations.

Install the Codex CLI and sign in on the machine that will run Appkin.

```bash
npm install -g @openai/codex
codex login
```

Clone the repository, then install dependencies and start the workspace.

```bash
git clone https://github.com/relithlab/appkin-community.git
cd appkin-community
npm run setup
npm run build
npm start
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173), choose a model, and describe an app you would use. For example, try “I need one place to track my cake orders, pickup times, and deposits.”

To install a downloaded APK on a connected Android device, run `adb install -r app.apk`. Projects and build artifacts are saved on the machine running Appkin. To check the local environment, run `npm run doctor -- --url http://127.0.0.1:4173`.

## Documentation

| Topic | Guide |
| --- | --- |
| Local workspace | [Setup and configuration](frontend/README.md) |
| Model connection | [Codex sign-in and model selection](docs/model-accounts.md) |
| Reference research | [Google Play search and feature discovery](docs/market-scanner.md) |
| Design and APK builds | [Project workflow and API](docs/project-workflow.md) |

## License

Appkin Community is built by Relith Lab and released under the [Apache License 2.0](LICENSE). Third-party notices are included with their respective components.
