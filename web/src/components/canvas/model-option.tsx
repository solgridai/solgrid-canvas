import i18n from "@/i18n";

/** 模型下拉里的一行：名字、厂商、推荐标记。参数是 antd optionRender 给的 option.data */
export function ModelOption({ data }: { data: object }) {
    const { label, maker, recommended } = data as { label?: string; maker?: string; recommended?: boolean };
    return (
        <span className="flex items-center gap-2">
            <span className="min-w-0 truncate">{label}</span>
            {recommended ? <span className="shrink-0 rounded bg-surface-muted px-1.5 text-[11px] text-fg-secondary dark:bg-stone-800">{i18n.t("canvas.modelGroup.recommended")}</span> : null}
            <span className="ml-auto shrink-0 text-xs text-fg-muted">{maker}</span>
        </span>
    );
}
