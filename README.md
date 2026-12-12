<p align="center">
  <img src="build/icon.svg" alt="Transcord logo" width="144">
</p>

<h1 align="center">Transcord</h1>

<p align="center">Local voice dictation and optional translation for Discord on Windows and macOS.</p>

This is a personal-use project I built for a specific workflow: leave a Discord conversation open, switch to another app, and reply by speaking without switching back. That may be too specific to be useful to most people. If you also dictate replies while doing something else, it might be useful to you.

Transcord combines [Vesktop](https://github.com/Vencord/Vesktop) and its [Vencord](https://github.com/Vendicated/Vencord) plugins with [Hex](https://github.com/anomalyco/hex) for local speech recognition and optional [Ollama](https://github.com/ollama/ollama) translation. I wanted to keep the Discord client and plugins I already used, while managing dictation, translation, models, and the shortcut from one app.

## Install and try it

1. Download the **Windows x64 installer** or the **macOS Apple Silicon DMG** from [Releases](https://github.com/neura-neura/Transcord/releases). The Mac build requires macOS 15 or later and uses an ad-hoc signature. The Windows installer is unsigned.
2. Open the app and sign in to Discord. Both builds include Vencord and Hex. Windows includes Ollama and macOS detects or installs it when you choose **Set up local translation**.
3. In **User Settings → Dictation and translation**, choose the source language, recognition model, and pause before sending. Translation is optional. Use **Model library** to check what's available or download a model.
4. Open the conversation you want and press **Ctrl + Shift + F9** on Windows or **Command + Shift + 9** on macOS. You can then minimize the app or switch to another window. Press the same shortcut to stop or restart dictation.

The shortcut only starts in an open conversation you can write in. If there isn't one, the microphone stays off. Changing chats or stopping dictation discards the pending phrase. Long speech is processed in pieces, but the app waits for the full configured silence before translating or sending.

See [the macOS build and installation instructions](TRANSCORD.md#macos) for first-launch details.

## What you can configure

- **Dictation and sending:** Pick a supported language, including Mandarin Chinese, and a compatible Hex model. Change the global shortcut and silence interval. A completed phrase is sent automatically to the pinned chat.
- **Local translation:** Choose a target language and an Ollama model. The floating window previews the translation as it arrives. Speech recognition and translation run on your machine; sent messages still go through Discord.
- **Floating window:** See who will receive the message, whether the app is listening, translating, or sending, and an optional preview of messages from that chat. New words fade in, filled blocks clear in place, and the mouse wheel lets you reread earlier blocks. A character counter appears near Discord's limit. Oversized messages are held instead of sent or split.
- **Model library:** Filter Hex models by supported language and download status. Download, test, or delete models managed by the app. Existing models detected from Hex or Ollama can be used in place. Test an Ollama translation from the library without sending anything to Discord.
- **Advanced Hex settings:** Browse and edit the settings exposed by Hex for your platform. Settings that apply to the standalone Hex client don't change the Discord workflow. The app keeps its own profile separate from Vesktop, Hex, and Ollama.

## Optional plugins

Open **User Settings → Vencord → Plugins → Repositorio de plugins** and import the [Transcord plugin repository](https://github.com/neura-neura/transcord-plugins). After Transcord restarts, enable or configure the plugins from the list.

- **TaskbarPresence** can show your voice status and flash on new message notifications. The voice indicator appears on the Windows taskbar or in the macOS Dock and menu bar. Each option has its own toggle.
- The **Translate** fork adds local Ollama support and optional automatic incoming translation. Open Translate next to the message box to enable **Automatically translate incoming messages**. The selected provider processes eligible new messages from other people in the open chat. Translations appear below the original messages. The installer includes official Vencord Translate, and importing the repository loads the fork under the same entry.

Discord [prohibits automating ordinary user accounts outside its bot API](https://support.discord.com/hc/en-us/articles/115002192352-Automated-User-Accounts-Self-Bots). This project sends dictated messages using the signed-in Discord client.

## Screenshots

The examples use sample conversations and model data.

### Startup

<img src="docs/screenshots/startup.png" alt="Transcord startup screen with the green TC logo" width="260">

### Floating window

<p>
  <img src="docs/screenshots/floating-listening.png" alt="Floating dictation window showing the pinned recipient, listening state, and provisional transcript" width="350">
  <img src="docs/screenshots/floating-translating.png" alt="Floating dictation window showing live Mandarin translation, incoming message, and remaining character count" width="350">
</p>

### Dictation and translation

![Dictation and local translation settings, with compatible model selection](docs/screenshots/dictation-settings.png)

![Silence interval, global shortcut, floating window and animation settings](docs/screenshots/shortcut-and-overlay.png)

### Model library

![Hex model library showing installed, detected and downloadable models](docs/screenshots/hex-library.png)

![Ollama model library with model downloads and a local translation test](docs/screenshots/ollama-library.png)

### Advanced Hex settings

![Searchable Hex settings and a selected editable setting](docs/screenshots/advanced-hex.png)

## Build from source

On Windows x64, install Git and Node.js 22 or later, then run:

```powershell
git clone https://github.com/neura-neura/Transcord.git
cd Transcord
powershell -ExecutionPolicy Bypass -File scripts/build-transcord.ps1
```

The script checks the official engine downloads and builds the installer in `dist/transcord` with a pinned Vencord revision. Model weights and installers are stored outside Git. See [the implementation notes](TRANSCORD.md) for storage, plugin builds, and the Windows integration.

Transcord retains Vesktop's [GPL-3.0-or-later license](LICENSE). Bundled engine licenses and notices are under [vendor](vendor).
