/* SPDX-License-Identifier: GPL-3.0-or-later */

import { filters, waitFor } from "@vencord/types/webpack";
import { LocaleStore, useEffect, useState } from "@vencord/types/webpack/common";
import { transcordText } from "shared/transcordText";

export function currentLocale() {
    try {
        return LocaleStore?.locale || document.documentElement.lang || "en";
    } catch {
        return document.documentElement.lang || "en";
    }
}

waitFor(filters.byStoreName("LocaleStore"), (store: typeof LocaleStore) => {
    const sync = () => {
        if (store.locale) void VesktopNative.localization.setDiscordLocale(store.locale);
    };
    store.addChangeListener(sync);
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
