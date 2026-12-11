/*
 * Vesktop, a desktop app aiming to give you a snappier Discord Experience
 * Copyright (c) 2025 Vendicated and Vesktop contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { existsSync } from "fs";
import { join } from "path";

import { app } from "electron";

import { CommandLine } from "./cli";
import { SESSION_DATA_DIR } from "./constants";
import { readPluginRepository } from "./pluginRepository";
import { State } from "./settings";

// this is in a separate file to avoid circular dependencies
export const BUNDLED_VENCORD_DIR = app.isPackaged
    ? join(process.resourcesPath, "vencord")
    : join(app.getAppPath(), "vendor", "vencord", "runtime");
export const USING_BUNDLED_VENCORD =
    !State.store.vencordDir && existsSync(join(BUNDLED_VENCORD_DIR, "vencordDesktopMain.js"));
const repository =
    USING_BUNDLED_VENCORD && !CommandLine.values["no-plugin-repository"]
        ? readPluginRepository(BUNDLED_VENCORD_DIR)
        : undefined;
export const VENCORD_FILES_DIR =
    State.store.vencordDir ||
    (USING_BUNDLED_VENCORD ? (repository?.path ?? BUNDLED_VENCORD_DIR) : join(SESSION_DATA_DIR, "vencordFiles"));
