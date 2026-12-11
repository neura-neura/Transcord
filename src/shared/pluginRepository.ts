/*
 * Vesktop, a desktop app aiming to give you a snappier Discord Experience
 * Copyright (c) 2026 Transcord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

export interface PluginRepositorySelection {
    url: string;
    commit: string;
}

export type PluginRepositoryResult =
    | { status: "ok"; repository: PluginRepositorySelection }
    | { status: "cancelled" }
    | { status: "error"; message: string };
