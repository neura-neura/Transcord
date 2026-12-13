/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Transcord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { LocaleStore, useStateFromStores } from "@webpack/common";

function language() {
    try {
        return LocaleStore?.locale || document.documentElement.lang || "en";
    } catch {
        return document.documentElement.lang || "en";
    }
}

export function tcText(text: string, values?: Record<string, string | number>) {
    return window.VesktopNative?.localization?.text(language(), text, values) ??
        (values ? text.replace(/\{(\w+)\}/g, (match, key) => Object.hasOwn(values, key) ? String(values[key]) : match) : text);
}

export function useTcText() {
    useStateFromStores(LocaleStore ? [LocaleStore] : [], language);
    return tcText;
}
