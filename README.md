<p align="center">
  <img src="build/icon.svg" alt="Transcord logo" width="128">
</p>

<h1 align="center">Transcord</h1>

<p align="center">Local voice dictation and optional translation for Discord on Windows and macOS.</p>

**English** · [Español](README.es.md) · [简体中文](README.zh-CN.md)

Transcord lets you leave a Discord chat open, switch to another app, and reply by speaking. It brings together [Vesktop](https://github.com/Vencord/Vesktop), [Vencord](https://github.com/Vendicated/Vencord), [Hex](https://github.com/anomalyco/hex) for speech recognition, and [Ollama](https://github.com/ollama/ollama) for optional local translation.

## 1. Install Transcord and sign in

Open the [latest release](https://github.com/neura-neura/Transcord/releases/latest) and find your download under **Assets**.

| Platform | Download | What to do |
| --- | --- | --- |
| Windows x64 | `Transcord-Setup-…-x64.exe` | Run the unsigned installer and open Transcord. |
| Apple Silicon Mac, macOS 15 or later | `Transcord-macOS-arm64.dmg` | Open the DMG, drag Transcord into **Applications**, and launch it there. For the ad-hoc signed build, see [macOS first-launch instructions](TRANSCORD.md#macos). |

When the first-run screen appears, leave **Discord Branch** on **stable**. If you’re starting fresh, leave **Import Settings** unchecked. **Start with System**, **Rich Presence**, and **Minimize to Tray** are personal preferences. Click **Continue**, then sign in to Discord as usual.

<img src="docs/screenshots/setup-first-launch.png" alt="First-run screen with stable selected and the Continue button in the lower-right corner" width="520">

## 2. Set up your microphone and try dictation

1. Click the gear by your Discord username, open **Voice & Video**, and select the microphone you want under **Input Device**. Allow microphone access when your system asks.
2. In **User Settings → Dictation and translation**, choose the language you’ll speak and leave **Dictation model** on **Automatic** to start. If you prefer to download a model first, open **Model library → Hex** and choose one that supports your language. Mandarin Chinese is available.
3. Set **Pause before sending** and click **Save changes** at the bottom. Leave translation off for your first test so you can check the microphone and transcription on their own.
4. Open a chat where you can send messages. Pick a test conversation because Transcord sends the finished phrase after the configured pause. Press **Ctrl + Shift + F9** on Windows or **Command + Shift + 9** on macOS, speak a short phrase, then pause. Press the same shortcut again to stop dictation.

![Dictation settings showing the spoken language, Hex model, and optional translation controls](docs/screenshots/dictation-settings.png)

Want to follow the transcript while using another app? Turn on the **Floating window** in Dictation and translation and save. The window can show the recipient, live transcript, and translation preview.

<img src="docs/screenshots/floating-translating.png" alt="Floating dictation window showing a translation and the pinned chat" width="350">

## 3. Add local translation if you want it

1. In **Dictation and translation**, click **Set up local translation** if it’s offered. Windows already includes the Ollama runtime. On macOS, setup detects Ollama or installs it when needed.
2. Open **Model library → Ollama** to use a detected model or download one. You can start with `kaelri/hy-mt2:1.8b-q8_0`. Open the model’s **Try** controls to test a translation without sending a Discord message.
3. Back in **Dictation and translation**, choose the target language and Ollama model, then click **Save changes**. This applies to messages you dictate. For incoming messages, use the Translate plugin below.

![Ollama model library with model selection and a local translation test](docs/screenshots/ollama-library.png)

## 4. Import the plugin repository

1. Open **User Settings → Vencord Settings → Plugins**.
2. Find **Plugin repository** and paste this URL into the repository field.

   ```text
   https://github.com/neura-neura/transcord-plugins
   ```

3. Click **Import from GitHub**. Check the repository address in the confirmation, then click **Import**. Transcord restarts to load the selected commit.

![Plugins tab showing the Transcord repository URL and the Import from GitHub button](docs/screenshots/setup-import-plugins.png)

The plugin screenshots use example data. Transcord settings and these two plugins follow your Discord language. English, Spanish, and Chinese are available, with English used for other languages. Before Discord's language is available, the first-run screen uses English.

## 5. Enable and configure the plugins

After the restart, return to **Plugins**. Search for **TaskbarPresence** or **Translate**, then turn on the switch beside each plugin you want. Click its gear to open the plugin settings. If Vencord prompts you to reload, accept the prompt.

![TaskbarPresence and the Transcord Translate fork with their settings gears and enabled switches](docs/screenshots/setup-enable-plugins.png)

- **TaskbarPresence** has separate switches for the voice indicator and message alerts. On Windows, voice status appears on the taskbar and message alerts blink the tray icon beside the clock, sometimes under the hidden-icons arrow. On macOS, voice status appears in the Dock and menu bar, and message alerts can flash the menu bar icon and bounce the Dock icon.
- **Translate** appears under the same name as Vencord’s bundled plugin. After import, look for **Transcord fork by @neura-neura** in its description. Open the Translate control beside the message box, choose **Ollama (local)** and a model, and turn on **Automatically translate incoming messages** if you’d like translations below new messages in the open chat. The switch starts off. The selected provider processes the text of eligible messages.

To update an imported bundle, click **Check for updates** and confirm. **Restore bundled plugins** returns to the built-in plugin list.

## Build and learn more

- [Windows and macOS build instructions, storage paths, and advanced settings](TRANSCORD.md)
- [Transcord plugin repository and plugin build instructions](https://github.com/neura-neura/transcord-plugins)
- [Discord’s policy on automated user accounts](https://support.discord.com/hc/en-us/articles/115002192352-Automated-User-Accounts-Self-Bots). Transcord sends dictated messages through the signed-in Discord client.

Transcord retains Vesktop’s [GPL-3.0-or-later license](LICENSE). Bundled engine licenses and notices are under [vendor](vendor).
