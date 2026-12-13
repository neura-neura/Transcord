/*
 * Vesktop, a desktop app aiming to give you a snappier Discord Experience
 * Copyright (c) 2023 Vendicated and Vencord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

if (process.platform === "linux") import("./venmic");

import { readFileSync, watch } from "fs";
import { readFile, stat } from "fs/promises";
import { release } from "os";
import { join } from "path";

import { app, BrowserWindow, clipboard, ClipboardItem, dialog, IpcMainInvokeEvent, session, shell } from "electron";

import { IpcEvents } from "../shared/IpcEvents";
import { transcordLocale, transcordText } from "../shared/transcordText";
import { setBadgeCount, setTaskbarVoice } from "./appBadge";
import { autoStart } from "./autoStart";
import { enableHardwareAcceleration } from "./main";
import { mainWin } from "./mainWindow";
import { clearPluginRepository, importPluginRepository, readPluginRepository } from "./pluginRepository";
import { Settings, State } from "./settings";
import { setTrayMessageFlash } from "./tray";
import { handle, handleSync } from "./utils/ipcWrappers";
import { PopoutWindows } from "./utils/popout";
import { relaunch } from "./utils/relaunch";
import { showWindow } from "./utils/showWindow";
import { isValidVencordInstall } from "./utils/vencordLoader";
import { BUNDLED_VENCORD_DIR, USING_BUNDLED_VENCORD, VENCORD_FILES_DIR } from "./vencordFilesDir";

handleSync(IpcEvents.GET_VENCORD_PRELOAD_SCRIPT, () =>
    readFileSync(join(VENCORD_FILES_DIR, "vencordDesktopPreload.js"), "utf-8")
);
handleSync(IpcEvents.GET_VENCORD_RENDERER_SCRIPT, () =>
    readFileSync(join(VENCORD_FILES_DIR, "vencordDesktopRenderer.js"), "utf-8")
);

const VESKTOP_RENDERER_JS_PATH = join(__dirname, "renderer.js");
const VESKTOP_RENDERER_CSS_PATH = join(__dirname, "renderer.css");
handleSync(IpcEvents.GET_VESKTOP_RENDERER_SCRIPT, () => readFileSync(VESKTOP_RENDERER_JS_PATH, "utf-8"));
handle(IpcEvents.GET_VESKTOP_RENDERER_CSS, () => readFile(VESKTOP_RENDERER_CSS_PATH, "utf-8"));

if (IS_DEV) {
    watch(VESKTOP_RENDERER_CSS_PATH, { persistent: false }, async () => {
        mainWin?.webContents.postMessage(
            IpcEvents.VESKTOP_RENDERER_CSS_UPDATE,
            await readFile(VESKTOP_RENDERER_CSS_PATH, "utf-8")
        );
    });
}

handleSync(IpcEvents.GET_SETTINGS, () => Settings.plain);
handleSync(IpcEvents.GET_VERSION, () => app.getVersion());
handleSync(IpcEvents.GET_ENABLE_HARDWARE_ACCELERATION, () => enableHardwareAcceleration);

handleSync(
    IpcEvents.SUPPORTS_WINDOWS_TRANSPARENCY,
    () => process.platform === "win32" && Number(release().split(".").pop()) >= 22621
);

handleSync(IpcEvents.AUTOSTART_ENABLED, () => autoStart.isEnabled());
handle(IpcEvents.ENABLE_AUTOSTART, autoStart.enable);
handle(IpcEvents.DISABLE_AUTOSTART, autoStart.disable);

handle(IpcEvents.SET_SETTINGS, (_, settings: typeof Settings.store, path?: string) => {
    Settings.setData(settings, path);
});

handle(IpcEvents.RELAUNCH, relaunch);

handleSync(IpcEvents.IS_USING_CUSTOM_VENCORD_DIR, () => !!State.store.vencordDir);
handle(IpcEvents.SHOW_CUSTOM_VENCORD_DIR, async () => {
    const { vencordDir } = State.store;
    if (!vencordDir) return;

    const stats = await stat(vencordDir);
    if (!stats.isDirectory()) return;

    shell.openPath(vencordDir);
});

function getWindow(e: IpcMainInvokeEvent, key?: string) {
    return key ? PopoutWindows.get(key)! : (BrowserWindow.fromWebContents(e.sender) ?? mainWin);
}

handle(IpcEvents.FOCUS, () => {
    showWindow(mainWin);
    mainWin.setSkipTaskbar(false);
});

handle(IpcEvents.CLOSE, (e, key?: string) => {
    getWindow(e, key).close();
});

handle(IpcEvents.MINIMIZE, (e, key?: string) => {
    getWindow(e, key).minimize();
});

handle(IpcEvents.MAXIMIZE, (e, key?: string) => {
    const win = getWindow(e, key);
    if (win.isMaximized()) {
        win.unmaximize();
    } else {
        win.maximize();
    }
});

handleSync(IpcEvents.SPELLCHECK_GET_AVAILABLE_LANGUAGES, e => {
    e.returnValue = session.defaultSession.availableSpellCheckerLanguages;
});

handle(IpcEvents.SPELLCHECK_REPLACE_MISSPELLING, (e, word: string) => {
    e.sender.replaceMisspelling(word);
});

handle(IpcEvents.SPELLCHECK_ADD_TO_DICTIONARY, (e, word: string) => {
    e.sender.session.addWordToSpellCheckerDictionary(word);
});

handle(IpcEvents.SELECT_VENCORD_DIR, async (_e, value?: null) => {
    if (value === null) {
        delete State.store.vencordDir;
        return "ok";
    }

    const res = await dialog.showOpenDialog(mainWin!, {
        properties: ["openDirectory"]
    });
    if (!res.filePaths.length) return "cancelled";

    const dir = res.filePaths[0];
    if (!(await isValidVencordInstall(dir))) return "invalid";

    State.store.vencordDir = dir;

    return "ok";
});

handle(IpcEvents.SET_BADGE_COUNT, (_, count: number) => setBadgeCount(count));

handle(IpcEvents.FLASH_FRAME, (_, flag: boolean) => {
    if (!mainWin || mainWin.isDestroyed() || (flag && mainWin.isFocused())) return;
    mainWin.flashFrame(flag);
});

function isMainWindowSender(event: IpcMainInvokeEvent) {
    return (
        mainWin &&
        !mainWin.isDestroyed() &&
        event.sender === mainWin.webContents &&
        event.senderFrame === mainWin.webContents.mainFrame
    );
}

handle(IpcEvents.SET_TASKBAR_VOICE, (event, state: unknown) => {
    if ((process.platform === "win32" || process.platform === "darwin") && isMainWindowSender(event))
        setTaskbarVoice(state);
});

handle(IpcEvents.SET_TRAY_MESSAGE_FLASH, (event, enabled: unknown) => {
    if (
        (process.platform !== "win32" && process.platform !== "darwin") ||
        !isMainWindowSender(event) ||
        typeof enabled !== "boolean"
    )
        return;
    if (!enabled || !mainWin.isFocused()) setTrayMessageFlash(enabled);
});

handle(IpcEvents.GET_PLUGIN_REPOSITORY, event => {
    if (!USING_BUNDLED_VENCORD || !isMainWindowSender(event)) return null;
    const selection = readPluginRepository(BUNDLED_VENCORD_DIR);
    return selection ? { url: selection.url, commit: selection.commit } : null;
});

handle(IpcEvents.SET_DISCORD_LOCALE, (event, locale: unknown) => {
    if (isMainWindowSender(event) && typeof locale === "string") {
        const language = transcordLocale(locale);
        if (State.store.discordLocale !== language) State.store.discordLocale = language;
    }
});

handle(IpcEvents.IMPORT_PLUGIN_REPOSITORY, (event, url: unknown) => {
    if (!USING_BUNDLED_VENCORD || !isMainWindowSender(event)) {
        return {
            status: "error",
            message: transcordText(
                State.store.discordLocale,
                "This option requires the Vencord files bundled with Transcord."
            )
        };
    }
    return importPluginRepository(mainWin, BUNDLED_VENCORD_DIR, url);
});

handle(IpcEvents.CLEAR_PLUGIN_REPOSITORY, event => {
    if (isMainWindowSender(event)) return clearPluginRepository();
});

handle(IpcEvents.CLIPBOARD_COPY_IMAGE, async (_, buf: ArrayBuffer, src: string) => {
    src = src.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

    clipboard.write([
        new ClipboardItem({
            "text/html": `<img src="${src}" />`,
            "image/png": new Blob([buf], { type: "image/png" })
        })
    ]);
});

function openDebugPage(page: string) {
    const win = new BrowserWindow({
        autoHideMenuBar: true
    });

    win.loadURL(page);
}

handle(IpcEvents.DEBUG_LAUNCH_GPU, () => openDebugPage("chrome://gpu"));
handle(IpcEvents.DEBUG_LAUNCH_WEBRTC_INTERNALS, () => openDebugPage("chrome://webrtc-internals"));
