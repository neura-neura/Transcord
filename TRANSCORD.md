# Transcord for Windows x64

Transcord combines [Vesktop](https://github.com/Vencord/Vesktop), Vencord plugins, [Hex 3.3.0](https://github.com/anomalyco/hex/releases/tag/v3.3.0) for local speech recognition, and [Ollama 0.40.14](https://github.com/ollama/ollama/releases/tag/v0.40.14) for optional local translation. The installer includes both engines and runs Ollama on the CPU. You can reuse detected models or download a model from the app.

## First run

1. Install Transcord, open it, and sign in to Discord.
2. In **User Settings → Model Library**, download, test, or delete models managed by Transcord. You can select models detected from Hex or Ollama in their original location.
3. In **Dictation and translation**, choose the models, languages, pause before sending, and global shortcut. Mandarin Chinese is available for dictation. Translation starts off.
4. Open the chat and press **Ctrl + Shift + F9** to start or stop dictation, including from another app. Transcord waits for the configured silence before completing and sending the message. Changing chats, stopping the microphone, or suspending the computer cancels the pending send.

Hex can download a compatible model on first use. For translation, select a detected model or download one such as `kaelri/hy-mt2:1.8b-q8_0`. You can also enter another Ollama model name and tag in the library. The library's translation test runs locally and sends no Discord message.

The model selectors group Hex models by status and filter them by compatible language. If the selected model becomes incompatible, Transcord switches to **Automatic**. Use **Test** to check an Ollama model's translation. A storage error for one engine is shown in the library while the other engine remains available.

## Advanced Hex settings

The **Advanced Hex** panel lists the 86 settings exposed by Hex 3.3.0. Search by name or description. The bundled CLI validates and saves values for editable settings. Controls unavailable on Windows are marked in the panel. The Discord dictation workflow uses the controls under **Dictation and translation**.

## Windows taskbar and system tray

Import the Transcord plugin repository, then find **TaskbarPresence** in **User Settings → Vencord → Plugins**. Its settings have separate toggles for the taskbar voice indicator and the message alert in the tray beside the clock.

The taskbar indicator is gray while you are quiet in a call, green while you speak, and shows a crossed-out microphone when muted. When an eligible new message arrives while Transcord is in the background, the tray icon disappears and reappears until you return to the window or click the icon.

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
