<p align="center"><img src="docs/demos/appkin-logo.svg" width="76" height="76" alt="" /></p>

<h1 align="center">Appkin Community</h1>

<p align="center"><strong>Build your first Android app by describing what you need.</strong></p>

<p align="center">Appkin is designed for people new to coding, app development, and AI prompts. Start with an everyday problem in your own words, then choose the features you want and review a design before you build.</p>

<p align="center">
  <a href="#how-appkin-works">How it works</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#documentation">Documentation</a>
</p>

## How Appkin works

A home baker can start with “I need one place to track cake orders and pickup times.” Appkin turns that into a plan she can read and edit. Once she tries the app, she can describe what she wants to change and rebuild the same project.

| Step | What you do |
| --- | --- |
| **1. Describe the app** | Start with what you need. For example, “I want to record cake orders and pickup times.” |
| **2. Bring references (optional)** | Enter an app name or paste its Google Play listing. Add up to five references one at a time, then select or customize individual features. You can begin with reference features alone. |
| **3. Review the design** | Review the features and screens in plain language. Edit the design before approving it. |
| **4. Build and improve** | Download the APK, try it on Android, then revise the same project and build again. |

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

Want help deciding what to build and a quicker way to try it? With the full version of Appkin, you can start with a simple idea, explore what works in existing apps, and try your own Android app right in your browser.

| What you want to do | What Appkin helps with |
| --- | --- |
| **Find a starting point** | Describe your problem. Appkin asks clarifying questions, researches existing apps, and recommends references worth exploring. |
| **Decide what to build** | Compare references and their features side by side. Choose a starting app and adapt the features that fit your workflow. |
| **Review, build, and iterate** | Approve an editable design, build an APK, and use feedback to revise the same project. |
| **Try it in your browser** | Open the built app on a hosted Android device, or download the APK to install it yourself. |

[**Try the full version of Appkin**](https://recast.relithlab.com/) and sign in with your beta access code.

### See what people build with Appkin

[![Animated hosted walkthrough of Mina comparing bakery tools and using her order app.](docs/demos/minas-orders-preview.gif)](docs/demos/minas-orders.mp4)

Mina uses Appkin to compare bakery tools, choose what belongs in her order form, and track deposits and pickups. [Watch Mina’s Orders · 1:25](docs/demos/minas-orders.mp4)

[![Animated hosted walkthrough of the research and portfolio workflows in Aster Invest.](docs/demos/aster-invest-preview.gif)](docs/demos/aster-invest.mp4)

Alex uses Vyzer as a starting point, then looks up Alphabet, adds a holding, and checks upcoming payments in Aster Invest. [Watch Aster Invest · 1:38](docs/demos/aster-invest.mp4)
