import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import enUS from "@/i18n/locales/en-US";
import zhCN from "@/i18n/locales/zh-CN";
import { STORAGE_NAME } from "@/constant/storage";

export type AppLocale = "zh-CN" | "en-US";

const LOCALE_STORAGE_KEY = `${STORAGE_NAME}:locale`;

// A saved choice wins; otherwise follow the browser language.
function initialLocale(): AppLocale {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === "zh-CN" || saved === "en-US") return saved;
    return /^zh/i.test(navigator.language || "") ? "zh-CN" : "en-US";
}

i18n.use(initReactI18next).init({
    resources: {
        "zh-CN": { translation: zhCN },
        "en-US": { translation: enUS },
    },
    lng: initialLocale(),
    fallbackLng: "en-US",
    supportedLngs: ["zh-CN", "en-US"],
    initAsync: false,
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
});

export function changeAppLocale(locale: AppLocale) {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    return i18n.changeLanguage(locale);
}

export default i18n;
