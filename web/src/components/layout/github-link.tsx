import { ExternalLink } from "lucide-react";

import { cn } from "@/lib/utils";

type GitHubLinkProps = {
    className?: string;
    style?: React.CSSProperties;
};

export function GitHubLink({ className, style }: GitHubLinkProps) {
    return (
        <a
            className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-full text-fg-secondary transition hover:bg-surface-muted hover:text-fg-strong dark:text-fg-secondary dark:hover:bg-stone-800 dark:hover:text-on-accent", className)}
            style={style}
            href="https://github.com/solgridai/solgrid-canvas"
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub"
            title="GitHub"
        >
            <ExternalLink className="size-4" />
        </a>
    );
}
