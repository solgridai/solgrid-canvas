// 平台目录里的名字有的是给人看的（Seedream 5.5），有的是接口代号（image-to-video-kling-3-0）。
// 代号按端点整理成好认的名字，做什么用（图生视频、文生视频）单独标出来。只管显示，不影响调用。
export type ModelTask = "textToVideo" | "imageToVideo" | "referenceToVideo" | "videoEdit" | "motionControl" | "omniVideo";

const TASK_BY_PREFIX: Record<string, ModelTask> = { "text-to-video": "textToVideo", "image-to-video": "imageToVideo", "motion-control": "motionControl", "omni-video": "omniVideo" };
const TASK_BY_SUFFIX: Record<string, ModelTask> = { t2v: "textToVideo", i2v: "imageToVideo", r2v: "referenceToVideo", videoedit: "videoEdit" };

function word(part: string) {
    // wan3.0 → Wan 3.0；h3、o1 这类型号不拆
    const spaced = part.replace(/^([a-z]+)(\d+\.\d.*)$/i, "$1 $2");
    return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export function describeModel(tool: { endpoint: string; displayName?: string }): { name: string; task?: ModelTask } {
    const segments = tool.endpoint.split("/").filter(Boolean);
    const parts = (segments.at(-1) || tool.endpoint).split("-");
    const suffixTask = parts.length > 1 ? TASK_BY_SUFFIX[parts.at(-1) || ""] : undefined;
    const task = TASK_BY_PREFIX[segments[0]] || suffixTask;
    const given = tool.displayName?.trim() || "";
    if (given && !/^[a-z0-9.-]+$/.test(given)) return { name: given, task };
    return { name: (suffixTask ? parts.slice(0, -1) : parts).map(word).join(" "), task };
}
