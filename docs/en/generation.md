# Generation and cost

**English** | [简体中文](../zh-CN/generation.md) · [All docs](README.md)

Models run on [SolGrid](https://solgrid.ai) and are paid from your SolGrid balance, in Spark. The canvas itself is free.

## Before you pay

- When you generate from a node, a dialog shows the model, the number of results and an estimated cost. Nothing starts until you confirm.
- When an agent asks to generate, the same kind of request appears on the canvas. It expires after 5 minutes. Only you can approve it, not the agent.
- The estimate comes from the published price. What the platform charges is final.
- You can set a daily limit in your SolGrid account.

**Settings → Preferences → Allow Agent to start generations automatically** turns off the question for agents. It is off by default. With it on, an agent can spend your balance without asking, so set a daily limit first.

## What is sent

Your prompt, the parameters and the files on connected nodes are uploaded to SolGrid, which passes them to the model provider. Other nodes stay on your computer. See [Data and privacy](data-and-privacy.md).

## The queue

Runs go one at a time, because the platform accepts one per account. "Count 4" means four runs in a row. You can close the page; the daemon carries on and puts the results in place. **Run history**, at the bottom right, lists every run with its cost.

| State | Meaning |
|---|---|
| Queued, submitting, running | In progress |
| Completed | The result has been saved to your computer |
| Partially completed (parked) | Some results are still being downloaded. This is retried for you. |
| Failed | The error is shown. |
| Unknown result (uncertain) | The canvas could not find out what happened, and you may have been charged. Check your SolGrid account before running it again. |
| Stopped | You cancelled it. Work already started may still be charged. |

Time limits are 10 minutes for images and audio and 30 minutes for video.

## Choosing a model

The list comes from SolGrid, so new models appear without an update. Until you choose one, the canvas uses the model marked **Recommended**. Set defaults in **Settings → Preferences**, or choose per node. The list has two groups: the canvas has a form for models under **Ready to use**; for **Fill in the request yourself**, open **Advanced** on the node and edit the request as JSON.

## Redoing part of a video

**Regenerate segment** cuts out the seconds you choose, generates them again and joins the video back together with the original sound. It needs ffmpeg and a model that supports it. If the source model does not, the canvas says so instead of switching to another one.
