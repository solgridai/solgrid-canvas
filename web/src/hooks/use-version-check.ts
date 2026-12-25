import { useCallback, useEffect, useMemo, useState } from "react";
import { App } from "antd";
import { useTranslation } from "react-i18next";
import type { AppLocale } from "@/i18n";
import { APP_VERSION } from "@/constant/env";
import { RAW_URL } from "@/constant/links";
import { parseChangelog, type ReleaseInfo } from "@/lib/release";

const latestVersionUrl = `${RAW_URL}/VERSION`;
// CHANGELOG.md is English; CHANGELOG.zh-CN.md is Chinese. Both use the same line format.
const changelogUrl = (locale: AppLocale) => `${RAW_URL}/${locale === "zh-CN" ? "CHANGELOG.zh-CN.md" : "CHANGELOG.md"}`;

function visibleReleases(releases: ReleaseInfo[]) {
    return releases.filter((release) => release.version.trim().toLowerCase() !== "unreleased");
}

function readLocalReleases(locale: AppLocale): ReleaseInfo[] {
    return visibleReleases(__APP_RELEASES__[locale] || []);
}

function toVersionParts(version: string) {
    const match = version.trim().match(/^v?(\d+)\.(\d+)\.(\d+)/);
    return match ? match.slice(1).map(Number) : null;
}

function isNewerVersion(latestVersion: string, currentVersion: string) {
    const latest = toVersionParts(latestVersion);
    const current = toVersionParts(currentVersion);
    if (!latest || !current) return false;
    return latest.some((value, index) => value > current[index] && latest.slice(0, index).every((part, prevIndex) => part === current[prevIndex]));
}

export function useVersionCheck() {
    const { t, i18n } = useTranslation();
    const locale: AppLocale = i18n.language === "zh-CN" ? "zh-CN" : "en-US";
    const currentVersion = APP_VERSION;
    const { message } = App.useApp();
    const localReleases = useMemo(() => readLocalReleases(locale), [locale]);
    const [latestVersion, setLatestVersion] = useState(currentVersion);
    const [releases, setReleases] = useState<ReleaseInfo[]>(localReleases);
    const [checking, setChecking] = useState(false);
    const [open, setOpen] = useState(false);
    const hasNewVersion = isNewerVersion(latestVersion, currentVersion);

    const checkLatestVersion = useCallback(async () => {
        try {
            const response = await fetch(latestVersionUrl);
            if (!response.ok) return false;
            const version = await response.text();
            setLatestVersion(version.trim() || currentVersion);
            return true;
        } catch {
            return false;
        }
    }, [currentVersion]);

    const checkLatestRelease = useCallback(
        async (showMessage = false) => {
            setChecking(true);
            try {
                const [versionResponse, changelogResponse] = await Promise.all([fetch(latestVersionUrl), fetch(changelogUrl(locale))]);
                if (!versionResponse.ok) throw new Error(t("version.readFailed"));
                if (!changelogResponse.ok) throw new Error(t("version.changelogFailed"));
                const [version, changelog] = await Promise.all([versionResponse.text(), changelogResponse.text()]);
                setLatestVersion(version.trim() || currentVersion);
                if (changelog.trim()) setReleases(visibleReleases(parseChangelog(changelog)));
                if (showMessage) message.success(t("version.updated"));
                return true;
            } catch {
                setLatestVersion(currentVersion);
                setReleases(localReleases);
                if (showMessage) message.error(t("version.updateFailed"));
                return false;
            } finally {
                setChecking(false);
            }
        },
        [currentVersion, locale, localReleases, message, t],
    );

    useEffect(() => {
        setReleases(localReleases);
    }, [localReleases]);

    useEffect(() => {
        void checkLatestVersion();
    }, [checkLatestVersion]);

    const openReleaseModal = useCallback(() => {
        setOpen(true);
        void checkLatestRelease();
    }, [checkLatestRelease]);

    return {
        open,
        setOpen,
        openReleaseModal,
        latestVersion,
        releases,
        checking,
        hasNewVersion,
        checkLatestRelease,
    };
}
