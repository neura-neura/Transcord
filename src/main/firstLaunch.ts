/*
 * Vesktop, a desktop app aiming to give you a snappier Discord Experience
 * Copyright (c) 2023 Vendicated and Vencord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { copyFileSync, mkdirSync, readdirSync } from "fs";
import { join } from "path";

import { app } from "electron";
import { BrowserWindow } from "electron/main";
import { SplashProps } from "shared/browserWinProperties";
import { transcordText } from "shared/transcordText";

import { autoStart } from "./autoStart";
import { DATA_DIR } from "./constants";
import { createWindows } from "./mainWindow";
import { Settings, State } from "./settings";
import { makeLinksOpenExternally } from "./utils/makeLinksOpenExternally";
import { loadView } from "./vesktopStatic";

interface Data {
    discordBranch: "stable" | "canary" | "ptb";
    minimizeToTray?: "on";
    autoStart?: "on";
    importSettings?: "on";
    richPresence?: "on";
}

export function createFirstLaunchTour() {
    const win = new BrowserWindow({
        ...SplashProps,
        transparent: false,
        frame: true,
        autoHideMenuBar: true,
        height: 600,
        width: 600
    });

    makeLinksOpenExternally(win);

    const locale = State.store.discordLocale ?? "en";
    const shortcut = process.platform === "darwin" ? "Command + Shift + 9" : "Ctrl + Shift + F9";
    const strings = [
        "Open a chat and press {shortcut} to dictate. Transcord sends each phrase after a pause, even when minimized. Press the shortcut again to stop.",
        "Discord Branch",
        "Start with System",
        "Automatically open Transcord when your computer starts",
        "Rich Presence",
        "Show game activity on Discord",
        "Import Settings",
        "Import settings from an existing Vencord installation",
        "Minimize to Tray",
        "Minimize to the tray when closing the window",
        "Quit",
        "Continue"
    ].map(text => transcordText(locale, text, { shortcut }));
    void loadView(win, "first-launch.html", new URLSearchParams({ locale, strings: JSON.stringify(strings) }));
    win.webContents.addListener("console-message", (_e, _l, msg) => {
        if (msg === "cancel") return app.exit();

        if (!msg.startsWith("form:")) return;
        const data = JSON.parse(msg.slice(5)) as Data;

        State.store.firstLaunch = false;
        Settings.store.discordBranch = data.discordBranch;
        Settings.store.minimizeToTray = !!data.minimizeToTray;
        Settings.store.arRPC = !!data.richPresence;

        if (data.autoStart) autoStart.enable();

        if (data.importSettings) {
            const from = join(app.getPath("userData"), "..", "Vencord", "settings");
            const to = join(DATA_DIR, "settings");
            try {
                const files = readdirSync(from);
                mkdirSync(to, { recursive: true });

                for (const file of files) {
                    copyFileSync(join(from, file), join(to, file));
                }
            } catch (e) {
                if (e instanceof Error && "code" in e && e.code === "ENOENT") {
                    console.log("No Vencord settings found to import.");
                } else {
                    console.error("Failed to import Vencord settings:", e);
                }
            }
        }

        win.close();

        createWindows();
    });
}
