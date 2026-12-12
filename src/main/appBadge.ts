/*
 * Vesktop, a desktop app aiming to give you a snappier Discord Experience
 * Copyright (c) 2023 Vendicated and Vencord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { join } from "path";

import { app, NativeImage, nativeImage } from "electron";
import { BADGE_DIR, STATIC_DIR } from "shared/paths";
import type { TaskbarVoice } from "shared/taskbarPresence";

import { AppEvents } from "./events";
import { mainWin } from "./mainWindow";
import { setTrayVoice } from "./tray";

const imgCache = new Map<number, NativeImage>();
function loadWindowsBadge(index: number) {
    const cached = imgCache.get(index);
    if (cached) return cached;

    const img = nativeImage.createFromPath(join(BADGE_DIR, `${index}.ico`));
    imgCache.set(index, img);

    return img;
}

const voiceDescriptions = {
    idle: "In a voice call",
    speaking: "Speaking",
    muted: "Microphone muted"
} satisfies Record<TaskbarVoice, string>;

const voiceIcons = new Map<TaskbarVoice, NativeImage>();
let voiceState: TaskbarVoice | null = null;
let badgeCount = 0;
let lastWindowId: number | undefined;
let lastOverlay: TaskbarVoice | number | null;

export function setTaskbarVoice(state: unknown) {
    if (state !== null && (typeof state !== "string" || !Object.hasOwn(voiceDescriptions, state))) return;
    if (voiceState === state) return;
    voiceState = state as TaskbarVoice | null;
    if (process.platform === "darwin") {
        app.dock?.setIcon(join(STATIC_DIR, "dock", (voiceState ?? "default") + ".png"));
        setTrayVoice(voiceState);
    } else if (process.platform === "win32") {
        updateWindowsOverlay();
    }
}

function updateWindowsOverlay() {
    if (!mainWin || mainWin.isDestroyed()) return;

    const [index, description] = getBadgeIndexAndDescription(badgeCount);
    const overlay = voiceState ?? index;
    if (mainWin.id === lastWindowId && lastOverlay === overlay) return;

    if (voiceState) {
        let icon = voiceIcons.get(voiceState);
        if (!icon) {
            icon = nativeImage.createFromPath(join(STATIC_DIR, "taskbar", `${voiceState}.png`));
            voiceIcons.set(voiceState, icon);
        }
        mainWin.setOverlayIcon(icon, voiceDescriptions[voiceState]);
    } else {
        mainWin.setOverlayIcon(index === null ? null : loadWindowsBadge(index), description);
    }

    lastWindowId = mainWin.id;
    lastOverlay = overlay;
}

/**
 * -1 = show unread indicator
 * 0 = clear
 */
export function setBadgeCount(count: number) {
    AppEvents.emit("setTrayVariant", count !== 0 ? "trayUnread" : "tray");

    switch (process.platform) {
        case "linux":
            if (count === -1) count = 0;
            app.setBadgeCount(count);
            break;
        case "darwin":
            if (count === 0) {
                app.dock!.setBadge("");
                break;
            }
            app.dock!.setBadge(count === -1 ? "•" : count.toString());
            break;
        case "win32":
            badgeCount = count;
            updateWindowsOverlay();
            break;
    }
}

function getBadgeIndexAndDescription(count: number): [number | null, string] {
    if (count === -1) return [11, "Unread Messages"];
    if (count === 0) return [null, "No Notifications"];

    const index = Math.max(1, Math.min(count, 10));
    return [index, `${index} Notification`];
}
