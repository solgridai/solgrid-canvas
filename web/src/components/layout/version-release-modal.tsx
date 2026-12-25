import i18n from "@/i18n";
import type { CSSProperties } from "react";
import { Modal, Tag, Timeline } from "antd";
import type { TFunction } from "i18next";
import { Trans, useTranslation } from "react-i18next";
import { useVersionCheck } from "@/hooks/use-version-check";
import { APP_VERSION } from "@/constant/env";
import { CREDITS_URL, UPSTREAM_URL } from "@/constant/links";

function getTagColor(type: string) {
    if (type === i18n.t("cleanup.193") || type === "Added") return "green";
    if (type === i18n.t("cleanup.194") || type === "Fixed") return "red";
    if (type === i18n.t("cleanup.195") || type === "Changed") return "blue";
    if (type === i18n.t("cleanup.196") || type === "Docs") return "purple";
    return "default";
}

function releaseTypeLabel(type: string, t: TFunction) {
    const key = ({ 新增: "added", 修复: "fixed", 调整: "changed", 优化: "optimized", 文档: "docs" } as Record<string, string>)[type];
    return key ? t(`version.types.${key}`) : type;
}

type VersionReleaseModalProps = {
    className?: string;
    style?: CSSProperties;
};

export function VersionReleaseModal({ className, style }: VersionReleaseModalProps) {
    const { t } = useTranslation();
    const { open, setOpen, openReleaseModal, latestVersion, releases, checking, hasNewVersion, checkLatestRelease } = useVersionCheck();

    return (
        <>
            <button
                type="button"
                className={className || "shrink-0 cursor-pointer text-xs font-medium text-fg-muted transition hover:text-fg-strong dark:text-fg-muted dark:hover:text-on-accent"}
                style={style}
                onClick={openReleaseModal}
                title={t("version.viewUpdates")}
            >
                <span className="relative inline-flex">
                    {APP_VERSION}
                    {hasNewVersion ? <span className="absolute -right-1.5 -top-1 size-1.5 rounded-full bg-success" /> : null}
                </span>
            </button>
            <Modal title={t("version.title")} open={open} width={680} centered footer={null} onCancel={() => setOpen(false)}>
                <div className="mb-5 grid grid-cols-2 gap-3">
                    <div className="rounded-lg border border-border p-3 dark:border-border">
                        <div className="text-xs text-fg-muted dark:text-fg-muted">{t("version.currentVersion")}</div>
                        <div className="mt-1 text-base font-semibold text-fg-strong dark:text-fg-strong">{APP_VERSION}</div>
                    </div>
                    <div className="rounded-lg border border-border p-3 dark:border-border">
                        <div className="flex items-center justify-between gap-3">
                            <div className="text-xs text-fg-muted dark:text-fg-muted">{t("version.latestVersion")}</div>
                            <button
                                type="button"
                                className="cursor-pointer bg-transparent p-0 text-[11px] font-normal text-fg-subtle underline-offset-2 transition hover:text-fg-secondary hover:underline dark:text-fg-subtle dark:hover:text-fg-secondary"
                                onClick={() => void checkLatestRelease(true)}
                            >
                                {t(checking ? "version.checking" : "version.checkUpdates")}
                            </button>
                        </div>
                        <div className="mt-1 text-base font-semibold text-fg-strong dark:text-fg-strong">{latestVersion}</div>
                    </div>
                </div>
                <div className="max-h-[56vh] overflow-y-auto pr-2">
                    <Timeline
                        items={releases.map((release) => ({
                            content: (
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-sm font-semibold text-fg-strong dark:text-fg-strong">{release.version === "Unreleased" ? t("version.unreleased") : release.version}</span>
                                        <span className="text-xs text-fg-muted dark:text-fg-muted">{release.date}</span>
                                        <div className="flex min-w-0 items-center gap-1.5">
                                            {release.version === latestVersion ? <Tag color="green">{t("version.latest")}</Tag> : null}
                                            {release.version === APP_VERSION ? <Tag>{t("version.current")}</Tag> : null}
                                        </div>
                                    </div>
                                    <div className="mt-2 space-y-1.5">
                                        {release.items.map((item, index) => (
                                            <div key={`${release.version}-${index}`} className="flex items-start gap-2 text-sm leading-6 text-fg-secondary dark:text-fg-secondary">
                                                <Tag color={getTagColor(item.type)} className="m-0 mt-0.5 shrink-0 whitespace-nowrap">
                                                    {releaseTypeLabel(item.type, t)}
                                                </Tag>
                                                <span className="min-w-0 flex-1">{item.content}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ),
                        }))}
                    />
                </div>
                {/* 上游要求二次开发保留来源标识，不要删 */}
                <div className="mt-4 border-t border-border pt-3 text-xs text-fg-muted dark:border-border">
                    <Trans
                        i18nKey="version.license"
                        components={{
                            upstream: <a href={UPSTREAM_URL} target="_blank" rel="noreferrer" />,
                            notice: <a href={CREDITS_URL} target="_blank" rel="noreferrer" />,
                        }}
                    />
                </div>
            </Modal>
        </>
    );
}
