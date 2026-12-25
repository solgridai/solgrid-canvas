import i18n from "@/i18n";
// 把平台原始错误翻译成可操作提示；不改变真实错误文本。
export function runErrorHint(message?: string | null): string | null {
    const text = String(message || "");
    if (!text.trim()) return null;
    if (/daily[_\s-]?budget|budget|quota|insufficient|余额|额度/i.test(text)) return i18n.t("cleanup.203");
    if (/unauthor|unauth|invalid.*(token|key)|401|登录|credential/i.test(text)) return i18n.t("cleanup.204");
    if (/timeout|timed out|504|520|cloudflare/i.test(text)) return i18n.t("cleanup.205");
    if (/unavailable|not found|404|invocationenabled|暂不可用/i.test(text)) return i18n.t("cleanup.206");
    if (/invalid|参数|422|schema|required/i.test(text)) return i18n.t("cleanup.207");
    return null;
}
