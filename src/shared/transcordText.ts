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
    const value = dictionaries[lang]?.[key] ?? (lang === "es" ? key : (dictionaries.en?.[key] ?? key));
    const localized = values
        ? value.replace(/\{(\w+)\}/g, (match, name) => (Object.hasOwn(values, name) ? String(values[name]) : match))
        : value;
    return prefix + localized + suffix;
}
