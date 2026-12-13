/* SPDX-License-Identifier: GPL-3.0-or-later */

import translations from "./transcordTranslations.json";

const dictionaries: Record<string, Record<string, string>> = translations;

export function transcordLocale(locale: string | undefined) {
    const lang = (locale || "").toLowerCase().replaceAll("_", "-");
    const [language] = lang.split("-");
    if (language === "es") return "es";
    if (language === "zh") return /^zh-(?:hant|tw|hk|mo)(?:-|$)/.test(lang) ? "zh-tw" : "zh-cn";
    return "en";
}

export function transcordText(locale: string | undefined, text: string, values?: Record<string, string | number>) {
    const lang = transcordLocale(locale);
    const prefix = text.match(/^\s*/)?.[0] ?? "";
    const suffix = text.match(/\s*$/)?.[0] ?? "";
    const key = text.trim();
    if (!key) return text;
    if (!values) {
        const folder = /^Carpeta de modelos de (Hex|Ollama): (.+) \((.+)\)$/.exec(key);
        if (folder) {
            const [, engine, reason, path] = folder;
            return (
                prefix +
                transcordText(lang, "{engine} model folder: {reason} ({path})", {
                    engine,
                    reason: transcordText(lang, reason),
                    path
                }) +
                suffix
            );
        }
        const progress = /^(Descargando(?: Ollama| capa)?) · (\d+) %$/.exec(key);
        if (progress)
            return prefix + transcordText(lang, progress[1] + " · {percent} %", { percent: progress[2] }) + suffix;
        const hexStatus = /^Hex respondió (\d+)$/.exec(key);
        if (hexStatus) return prefix + transcordText(lang, "Hex respondió {status}", { status: hexStatus[1] }) + suffix;
        const space = /^No hay espacio para el modelo\. Libera al menos (\d+) MB para esta operación\.$/.exec(key);
        if (space)
            return (
                prefix +
                transcordText(lang, "No hay espacio para el modelo. Libera al menos {mb} MB para esta operación.", {
                    mb: space[1]
                }) +
                suffix
            );
    }
    const value = dictionaries[lang]?.[key] ?? (lang === "es" ? key : (dictionaries.en?.[key] ?? key));
    const localized = values
        ? value.replace(/\{(\w+)\}/g, (match, name) => (Object.hasOwn(values, name) ? String(values[name]) : match))
        : value;
    return prefix + localized + suffix;
}
