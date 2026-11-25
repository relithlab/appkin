<p align="center"><img src="docs/demos/appkin-logo.svg" width="76" height="76" alt="" /></p>

<h1 align="center">Appkin Community</h1>

<p align="center"><strong>Build and revise an Android app on your computer.</strong></p>

<p align="center">Start with a description or bring Google Play references. Choose the features that fit, and review your design before building an APK.</p>

<p align="center">
  <a href="#bakesy-walkthrough">Bakesy walkthrough</a> ·
  <a href="#how-appkin-works">How it works</a> ·
  <a href="#try-appkin-on-the-web">Try the web app</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#documentation">Documentation</a>
</p>

<p align="center"><a href="https://recast.relithlab.com/"><strong>Open Appkin on the web →</strong></a></p>

## Bakesy walkthrough

Mina needs one place to record cake orders. She types **Bakesy**, confirms the Google Play listing, and chooses **Custom order forms**. She adapts the form to four fields that match her work: customer, flavor, size, and pickup time.

![Appkin lists the Bakesy name match for the user to confirm.](docs/demos/bakesy-lookup.png)

![The selected Bakesy order form feature with the baker’s own four fields.](docs/demos/bakesy-feature.png)

Appkin turns the selected fields into a design Mina can review before building.

![Design review for Mina’s Order Pad with the four-field form and local saved orders.](docs/demos/bakesy-design.png)

Mina installs the APK, records two orders, and finds both under **Saved orders** after reopening the app. She then asks Appkin to rename the screen to **Bakery Pickups**, installs the revised APK over the first, and opens the same saved orders.

<p>
  <img src="docs/demos/bakesy-saved-orders.png" width="270" alt="Two cake orders saved in Mina’s Android app" />
  <img src="docs/demos/bakesy-pickup-orders.png" width="270" alt="The rebuilt Android app with its updated Bakery Pickups heading" />
</p>

## How Appkin works

| Step | What you do |
| --- | --- |
| **1. Describe the app** | Start with what you need. For example, “I want to record cake orders and pickup times.” |
| **2. Bring references (optional)** | Enter an app name or paste its Google Play listing. Add up to five references one at a time, then select or customize individual features. You can begin with reference features alone. |
| **3. Review the design** | Review the features and screens in plain language. Edit the design before approving it. |
| **4. Build and improve** | Download the APK, try it on Android, then revise the same project and build again. |

## Try Appkin on the web

The hosted edition starts with a plain-language idea and guides you from product research to an Android app you can keep improving.

| What you want to do | What Appkin helps with |
| --- | --- |
| **Find a starting point** | Describe your problem. Appkin asks clarifying questions, researches existing apps, and recommends references worth exploring. |
| **Decide what to build** | Compare references and their features side by side. Choose a starting app and adapt the features that fit your workflow. |
| **Review, build, and iterate** | Approve an editable design, build an APK, and use feedback to revise the same project. |
| **Try it in your browser** | Open the built app on a hosted Android device, or download the APK to install it yourself. |

[**Open Appkin on the web**](https://recast.relithlab.com/) and sign in with your beta access code.

### Watch the web edition in action

[![Animated hosted walkthrough of Mina comparing bakery tools and using her order app.](docs/demos/minas-orders-preview.gif)](docs/demos/minas-orders.mp4)

Mina uses Appkin to compare bakery tools, choose what belongs in her order form, and track deposits and pickups. [Watch Mina’s Orders · 1:25](docs/demos/minas-orders.mp4)

[![Animated hosted walkthrough of the research and portfolio workflows in Aster Invest.](docs/demos/aster-invest-preview.gif)](docs/demos/aster-invest.mp4)

Alex uses Vyzer as a starting point, then looks up Alphabet, adds a holding, and checks upcoming payments in Aster Invest. [Watch Aster Invest · 1:38](docs/demos/aster-invest.mp4)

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
