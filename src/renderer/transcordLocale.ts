/* SPDX-License-Identifier: GPL-3.0-or-later */

import { onceReady } from "@vencord/types/webpack";
import { LocaleStore, useEffect, useState } from "@vencord/types/webpack/common";
import { transcordText } from "shared/transcordText";

export function currentLocale() {
    try {
        return LocaleStore?.locale || document.documentElement.lang || "en";
    } catch {
        return document.documentElement.lang || "en";
    }
}

void onceReady.then(() => {
    const sync = () => {
        if (LocaleStore?.locale) void VesktopNative.localization.setDiscordLocale(LocaleStore.locale);
    };
    LocaleStore?.addChangeListener(sync);
    sync();
});

export function ui(text: string) {
    return transcordText(currentLocale(), text);
}

export function useUiLocale() {
    const [, setLocale] = useState(currentLocale);
    useEffect(() => {
        const change = () => setLocale(currentLocale());
        try {
            LocaleStore?.addChangeListener(change);
            return () => LocaleStore?.removeChangeListener(change);
        } catch {
            return;
        }
    }, []);
}
