# Transcord desktop

Transcord combines [Vesktop](https://github.com/Vencord/Vesktop), Vencord plugins, [Hex 3.3.0](https://github.com/anomalyco/hex/releases/tag/v3.3.0) for local speech recognition, and [Ollama](https://github.com/ollama/ollama) for optional local translation. Windows x64 includes both engines. The macOS installer includes Hex and sets up Ollama from inside the app.

## macOS

On an Apple Silicon Mac with macOS 15 or later and Node.js 22 or later, run:

```sh
bash scripts/build-transcord-macos.sh
```

Open the DMG from Releases or from `dist/transcord` after building it. Drag **Transcord** to **Applications**, and open it there. The build uses an ad-hoc signature and has no Apple notarization. If macOS blocks the first launch because it cannot verify the developer, try opening the app first, then use **System Settings → Privacy & Security → Open Anyway**.

Allow microphone access when you first use voice or dictation. Press **Command + Shift + 9** to toggle dictation. **Command + Shift + F9** also works when the default shortcut is selected and F9 is available. On a Windows-layout keyboard connected to a Mac, the Windows key normally maps to Command. The Transcord menu bar icon also has dictation controls. The settings, Discord session and managed models are stored in `~/Library/Application Support/Transcord`. Replace the app in Applications to update it in place.

## First run

1. Install Transcord, open it, and sign in to Discord.
2. In **User Settings → Model Library**, download, test, or delete models managed by Transcord. You can select models detected from Hex or Ollama in their original location.
3. In **Dictation and translation**, choose the models, languages, pause before sending, and global shortcut. Mandarin Chinese is available for dictation. Translation starts off.
4. Open the chat and press **Ctrl + Shift + F9** on Windows or **Command + Shift + 9** on macOS to start or stop dictation, including from another app. Transcord waits for the configured silence before completing and sending the message. Changing chats, stopping the microphone, or suspending the computer cancels the pending send.

Hex can download a compatible model on first use. For translation, select a detected model or download one such as `kaelri/hy-mt2:1.8b-q8_0`. You can also enter another Ollama model name and tag in the library. The library's translation test runs locally and sends no Discord message.

Choose **Set up local translation** in **Dictation and translation** or **Model Library → Ollama**. On macOS, Transcord checks for a compatible Ollama installation. If needed, it downloads and verifies Ollama 0.40.14 and installs it into the Transcord profile. Setup reuses the recommended HY-MT2 model if it already exists or downloads it into Transcord's model library.

The model selectors group Hex models by status and filter them by compatible language. If the selected model becomes incompatible, Transcord switches to **Automatic**. Use **Test** to check an Ollama model's translation. A storage error for one engine is shown in the library while the other engine remains available.

## Advanced Hex settings

The **Advanced Hex** panel lists the settings exposed by Hex 3.3.0 for your platform. Search by name or description. The bundled CLI validates and saves values for editable settings. The Discord dictation workflow uses the controls under **Dictation and translation**.

## TaskbarPresence

Import the Transcord plugin repository, then find **TaskbarPresence** in **User Settings → Vencord → Plugins**. Its settings have separate toggles for the taskbar voice indicator and the message alert in the tray beside the clock.

The voice indicator appears on the Windows taskbar or on the macOS Dock icon and menu bar. It is gray while you are quiet in a call, green while you speak, and shows a crossed-out microphone when muted. When an eligible new message arrives while Transcord is in the background, it flashes the tray or menu bar icon. On macOS, the Dock icon also bounces briefly.

## Plugin repositories

Open **User Settings → Vencord → Plugins**. Under **Repositorio de plugins**, paste the URL of a public GitHub plugin repository and select **Importar desde GitHub**. Transcord checks the package against its bundled Vencord build, saves the confirmed commit, and loads it after restarting.

The [Transcord plugin repository](https://github.com/neura-neura/transcord-plugins) adds TaskbarPresence and loads the Translate fork under the official Translate entry, using the same plugin settings. Select **Buscar cambios** to import a newer commit or **Restaurar plugins integrados** to return to the bundled plugin list. If the Plugins tab is unavailable, use **Repair Vencord** in the tray menu.

To prepare a plugin repository, put Vencord plugin sources in `plugins/` and run the following command from a Transcord checkout.

```powershell
powershell -ExecutionPolicy Bypass -File scripts/build-transcord-vencord.ps1 -PluginRepository PATH_TO_REPO
```

The build accepts an optional `patches/translate.patch`. Commit the generated `transcord-plugins.json` and `bundle/` files with the sources. The imported bundle uses the native Vencord files supplied by the Transcord installer.

## Storage and builds

The default installation directory is `%LOCALAPPDATA%\Programs\transcord`. The Discord session, settings, and models managed by Transcord are stored in `%APPDATA%\Transcord`. Transcord uses its own profile alongside the Vesktop, Hex, and Ollama profiles.

With Node.js 22 or later, run `powershell -ExecutionPolicy Bypass -File scripts/build-transcord.ps1`. The build checks the official engine downloads with SHA-256 and packages the CPU build of Ollama. The unsigned installer is created in `dist/transcord`. Engine licenses are included under `resources/hex` and `resources/ollama`.

Dictation uses the signed-in Discord client to send messages. [Discord's policy on automated user accounts](https://support.discord.com/hc/en-us/articles/115002192352-Automated-User-Accounts-Self-Bots)

## Floating window

Enable the **Floating window** in **User Settings → Dictation and translation** to show dictation status, provisional text, and translation while working outside Transcord. You can drag the window by its header and optionally display previews of new messages from the pinned chat.

The floating window stays above other windows without taking focus. Exclusive fullscreen games and protected Windows screens may cover it. The settings panels and floating window use Discord's language, with English as the fallback. The floating window also follows Discord's light or dark theme.

Long speech is transcribed in sections in the background. The floating window opens the reading area as text arrives and keeps completed blocks briefly before moving to the next one. Scroll to reread earlier blocks or return to the bottom to resume following the transcript. Only the completed phrase is sent after the configured silence.
