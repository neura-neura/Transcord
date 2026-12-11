/*
 * Vesktop, a desktop app aiming to give you a snappier Discord Experience
 * Copyright (c) 2025 Vendicated and Vesktop contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { app, BrowserWindow, Menu, nativeImage, Tray } from "electron";
import { DictationLanguage, LANGUAGES, PAUSES } from "shared/dictation";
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
import { Settings } from "./settings";
import { resolveAssetPath } from "./userAssets";
import { clearData } from "./utils/clearData";
import { relaunch } from "./utils/relaunch";
import { showWindow } from "./utils/showWindow";
import { downloadVencordFiles } from "./utils/vencordLoader";

let tray: Tray | undefined;
let unobserveDictation: (() => void) | undefined;
let trayVariant: "tray" | "trayUnread" = "tray";
let trayImage: string | undefined;
let hiddenIcon: Electron.NativeImage | undefined;
let flashTimer: NodeJS.Timeout | undefined;
let flashHidden = false;
let imageRevision = 0;

async function refreshTrayImage() {
    const revision = ++imageRevision;
    const image = await resolveAssetPath(trayVariant);
    if (revision !== imageRevision) return;
    trayImage = image;
    if (!flashHidden) tray?.setImage(image);
}

export function setTrayMessageFlash(enabled: boolean) {
    if (!enabled) {
        clearInterval(flashTimer);
        flashTimer = undefined;
        if (flashHidden && trayImage) tray?.setImage(trayImage);
        flashHidden = false;
        return;
    }
    if (!tray || flashTimer || process.platform !== "win32") return;

    // Windows keeps the tray entry and its position when we swap in a transparent icon.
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
        const { phase, target, detail, shortcut, pause, source, translationTarget } = dictationTrayState();
        const languageMenu = (field: "source" | "translationTarget") =>
            (Object.keys(LANGUAGES) as DictationLanguage[]).map(code => ({
                label: LANGUAGES[code].label,
                type: "radio" as const,
                checked: (field === "source" ? source : translationTarget) === code,
                enabled: field === "source" || code !== source,
                click: () => {
                    setDictationLanguage(field, code);
                    refreshMenu();
                }
            }));
        const active = phase !== "idle" && phase !== "error";
        const action = active ? "Detener dictado" : "Activar dictado en este chat";
        const phaseLabel = {
            idle: "Micrófono apagado",
            starting: "Preparando Hex",
            listening: "Escuchando",
            speech: "Dictando",
            transcribing: "Transcribiendo",
            error: "Dictado detenido"
        }[phase];
        tray.setToolTip(["Transcord", phaseLabel, target].filter(Boolean).join(" · ").slice(0, 127));
        tray.setContextMenu(
            Menu.buildFromTemplate([
                ...(process.platform === "win32"
                    ? [
                          { label: action + (shortcut ? " · " + shortcut : ""), click: toggleDictation },
                          {
                              label: (detail ?? [phaseLabel, target].filter(Boolean).join(" · ")).slice(0, 110),
                              enabled: false
                          },
                          {
                              label: "Pausa antes de enviar",
                              enabled: !active,
                              submenu: PAUSES.map(value => ({
                                  label: (value / 1000).toLocaleString("es-MX") + " s",
                                  type: "radio" as const,
                                  checked: value === pause,
                                  click: () => {
                                      setDictationPause(value);
                                      refreshMenu();
                                  }
                              }))
                          },
                          { label: "Idioma del dictado", enabled: !active, submenu: languageMenu("source") },
                          {
                              label: "Traducir con Ollama",
                              enabled: !active,
                              submenu: [
                                  {
                                      label: "Desactivado",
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
                    label: "Open",
                    click() {
                        showWindow(win);
                    }
                },
                {
                    label: "About",
                    click: createAboutWindow
                },
                {
                    label: "Repair Vencord",
                    async click() {
                        await clearPluginRepository();
                        await downloadVencordFiles();
                        relaunch();
                    }
                },
                {
                    label: "Reset Vesktop",
                    async click() {
                        await clearData(win);
                    }
                },
                {
                    type: "separator"
                },
                {
                    label: "Restart",
                    click: relaunch
                },
                {
                    label: "Quit",
                    click() {
                        setIsQuitting(true);
                        app.quit();
                    }
                }
            ])
        );
    };

    await waitForStatusNotifierHost();
    if (Settings.store.tray === false) return;

    await refreshTrayImage();
    if (Settings.store.tray === false || win.isDestroyed()) return;
    tray = new Tray(trayImage ?? (await resolveAssetPath(trayVariant)));
    unobserveDictation = observeDictation(refreshMenu);
    refreshMenu();
    tray.on("click", onTrayClick);
}
