/*
 * Vesktop, a desktop app aiming to give you a snappier Discord Experience
 * Copyright (c) 2025 Vendicated and Vesktop contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { join } from "path";

import { app, BrowserWindow, Menu, nativeImage, Tray } from "electron";
import { DictationLanguage, LANGUAGES, PAUSES } from "shared/dictation";
import { STATIC_DIR } from "shared/paths";
import type { TaskbarVoice } from "shared/taskbarPresence";
import { transcordText } from "shared/transcordText";
import { sleep } from "shared/utils/sleep";

import { createAboutWindow } from "./about";
import { isStatusNotifierHostRegistered } from "./dbus";
import {
    dictationTrayState,
    observeDictation,
    setDictationLanguage,
    setDictationPause,
    toggleDictation
} from "./dictation";
import { AppEvents } from "./events";
import { clearPluginRepository } from "./pluginRepository";
import { Settings, State } from "./settings";
import { resolveAssetPath } from "./userAssets";
import { clearData } from "./utils/clearData";
import { relaunch } from "./utils/relaunch";
import { showWindow } from "./utils/showWindow";
import { downloadVencordFiles } from "./utils/vencordLoader";

let tray: Tray | undefined;
let unobserveDictation: (() => void) | undefined;
let unobserveLocale: (() => void) | undefined;
let trayVariant: "tray" | "trayUnread" = "tray";
let trayImage: Electron.NativeImage | undefined;
let trayVoice: TaskbarVoice | null = null;
let hiddenIcon: Electron.NativeImage | undefined;
let flashTimer: NodeJS.Timeout | undefined;
let flashHidden = false;
let dockBounce = -1;
let imageRevision = 0;

async function refreshTrayImage() {
    const revision = ++imageRevision;
    const path = await resolveAssetPath(trayVariant);
    if (revision !== imageRevision) return;
    const isMac = process.platform === "darwin";
    const voiceImage = isMac && trayVoice;
    let image = nativeImage.createFromPath(voiceImage ? join(STATIC_DIR, "taskbar", voiceImage + ".png") : path);
    if (isMac && !voiceImage && !image.isEmpty()) {
        const { width, height } = image.getSize();
        image = image.resize(width >= height ? { width: 18 } : { height: 18 });
    }
    trayImage = image;
    if (!flashHidden) tray?.setImage(image);
}

export function setTrayVoice(state: TaskbarVoice | null) {
    if (trayVoice === state) return;
    trayVoice = state;
    void refreshTrayImage();
}

export function setTrayMessageFlash(enabled: boolean) {
    if (!enabled) {
        if (dockBounce >= 0) app.dock?.cancelBounce(dockBounce);
        dockBounce = -1;
        clearInterval(flashTimer);
        flashTimer = undefined;
        if (flashHidden && trayImage) tray?.setImage(trayImage);
        flashHidden = false;
        return;
    }
    if (process.platform === "darwin" && dockBounce < 0) dockBounce = app.dock?.bounce("informational") ?? -1;
    if (!tray || flashTimer || (process.platform !== "win32" && process.platform !== "darwin")) return;

    // Swap the image so the icon keeps its position while it flashes.
    hiddenIcon ??= nativeImage.createFromBitmap(Buffer.alloc(16 * 16 * 4), { width: 16, height: 16 });
    const toggle = () => {
        if (!tray || !trayImage) return;
        flashHidden = !flashHidden;
        tray.setImage(flashHidden ? hiddenIcon! : trayImage);
    };
    toggle();
    flashTimer = setInterval(toggle, 550);
}

// resolve the image before checking tray, as it might get destroyed in the meantime
AppEvents.on("userAssetChanged", async asset => {
    if (asset !== "tray" && asset !== "trayUnread") return;

    await refreshTrayImage();
});

AppEvents.on("setTrayVariant", async variant => {
    if (trayVariant === variant) return;

    trayVariant = variant;
    await refreshTrayImage();
});

export function destroyTray() {
    setTrayMessageFlash(false);
    unobserveDictation?.();
    unobserveDictation = undefined;
    unobserveLocale?.();
    unobserveLocale = undefined;
    tray?.destroy();
    tray = undefined;
}

// Chromium gives up on the tray if no StatusNotifierHost is registered when it is created and never retries.
// This happens when we are autostarted before the desktop shell is ready, so wait for it first
async function waitForStatusNotifierHost() {
    if (process.platform !== "linux") return;

    for (let i = 0; i < 30; i++) {
        if (isStatusNotifierHostRegistered()) return;

        await sleep(1000);
    }

    console.warn(
        "StatusNotifierHost not registered after 30 seconds. Vesktop's Tray will likely not function correctly.\n" +
            "If you are on GNOME, make sure you installed & enabled the AppIndicator and KStatusNotifierItem Support extension:\n" +
            "https://extensions.gnome.org/extension/615/appindicator-support/"
    );
}

export async function initTray(win: BrowserWindow, setIsQuitting: (val: boolean) => void) {
    const onTrayClick = () => {
        setTrayMessageFlash(false);
        if (Settings.store.clickTrayToShowHide && win.isVisible()) win.hide();
        else showWindow(win);
    };

    const refreshMenu = () => {
        if (!tray) return;
        const locale = State.store.discordLocale;
        const t = (text: string) => transcordText(locale, text);
        const { phase, target, detail, shortcut, pause, source, translationTarget } = dictationTrayState();
        const languageMenu = (field: "source" | "translationTarget") =>
            (Object.keys(LANGUAGES) as DictationLanguage[]).map(code => ({
                label: t(LANGUAGES[code].label),
                type: "radio" as const,
                checked: (field === "source" ? source : translationTarget) === code,
                enabled: field === "source" || code !== source,
                click: () => {
                    setDictationLanguage(field, code);
                    refreshMenu();
                }
            }));
        const active = phase !== "idle" && phase !== "error";
        const action = t(active ? "Detener dictado" : "Activar dictado en este chat");
        const phaseLabel = t(
            {
                idle: "Micrófono apagado",
                starting: "Preparando Hex",
                listening: "Escuchando",
                speech: "Dictando",
                transcribing: "Transcribiendo",
                error: "Dictado detenido"
            }[phase]
        );
        tray.setToolTip(["Transcord", phaseLabel, target].filter(Boolean).join(" · ").slice(0, 127));
        tray.setContextMenu(
            Menu.buildFromTemplate([
                ...(process.platform === "win32" || process.platform === "darwin"
                    ? [
                          { label: action + (shortcut ? " · " + shortcut : ""), click: toggleDictation },
                          {
                              label: (detail ? t(detail) : [phaseLabel, target].filter(Boolean).join(" · ")).slice(
                                  0,
                                  110
                              ),
                              enabled: false
                          },
                          {
                              label: t("Pausa antes de enviar"),
                              enabled: !active,
                              submenu: PAUSES.map(value => ({
                                  label: (value / 1000).toLocaleString(locale || "en") + " s",
                                  type: "radio" as const,
                                  checked: value === pause,
                                  click: () => {
                                      setDictationPause(value);
                                      refreshMenu();
                                  }
                              }))
                          },
                          { label: t("Idioma del dictado"), enabled: !active, submenu: languageMenu("source") },
                          {
                              label: t("Traducir con Ollama"),
                              enabled: !active,
                              submenu: [
                                  {
                                      label: t("Desactivado"),
                                      type: "radio" as const,
                                      checked: !translationTarget,
                                      click: () => {
                                          setDictationLanguage("translationTarget");
                                          refreshMenu();
                                      }
                                  },
                                  ...languageMenu("translationTarget")
                              ]
                          },
                          { type: "separator" as const }
                      ]
                    : []),
                {
                    label: t("Open"),
                    click() {
                        showWindow(win);
                    }
                },
                {
                    label: t("About"),
                    click: createAboutWindow
                },
                {
                    label: t("Repair Vencord"),
                    async click() {
                        await clearPluginRepository();
                        await downloadVencordFiles();
                        relaunch();
                    }
                },
                {
                    label: t("Reset Transcord"),
                    async click() {
                        await clearData(win);
                    }
                },
                {
                    type: "separator"
                },
                {
                    label: t("Restart"),
                    click: relaunch
                },
                {
                    label: t("Quit"),
                    click() {
                        setIsQuitting(true);
                        app.quit();
                    }
                }
            ])
        );
    };

    await waitForStatusNotifierHost();
    await refreshTrayImage();
    if (tray || !trayImage || !Settings.store.tray || win.isDestroyed()) return;
    tray = new Tray(trayImage);
    unobserveDictation = observeDictation(refreshMenu);
    State.addChangeListener("discordLocale", refreshMenu);
    unobserveLocale = () => State.removeChangeListener("discordLocale", refreshMenu);
    refreshMenu();
    if (process.platform !== "darwin") tray.on("click", onTrayClick);
}
