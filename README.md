<div align="center">

<img src="docs/assets/logo.svg" width="96" alt="">

# SolGrid Canvas

**An open-source infinite canvas for making videos and animation with your own AI agent.**<br>
Scripts, references, storyboards, clips and sound on one board, stored on your computer.

[![CI](https://github.com/solgridai/solgrid-canvas/actions/workflows/ci.yml/badge.svg)](https://github.com/solgridai/solgrid-canvas/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node 22.19+](https://img.shields.io/badge/node-22.19%2B-339933.svg)](https://nodejs.org)

**English** | [简体中文](README.zh-CN.md)

[Quick start](#quick-start) · [Docs](docs/en/README.md) · [Connect an agent](docs/en/agents.md) · [Roadmap](ROADMAP.md) · [Contributing](CONTRIBUTING.md)

</div>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/canvas-en-dark.jpg">
  <img src="docs/assets/canvas-en-light.jpg" alt="A 30-second film on the canvas: script, product image, six shots with prompts, first frames and clips, and the finished cut">
</picture>

*The example that comes with the app: a 30-second film, from script to cut.*

## What it does

- **Keeps the whole film in one place.** Each shot has its prompt, first frames and clips together. Connect a character or product image to every shot that needs it. If five seconds are wrong, redo only those five seconds.
- **Works with the agent you already use.** Claude Code, Codex, DSH, WorkBuddy, pi and OpenCode can read the canvas, lay out shots, add files and ask to generate. Or chat with them inside the canvas.
- **Keeps your work and your money in your hands.** Projects are ordinary files in an open format. An agent cannot start a paid generation until you approve it, unless you choose otherwise.

![An agent builds a storyboard on the canvas](docs/assets/agent-storyboard.gif)

*An agent lays out a storyboard over MCP. The images were generated earlier.*

## Quick start

You need [Node.js](https://nodejs.org) 22.19 or later and git.

```bash
git clone https://github.com/solgridai/solgrid-canvas.git
cd solgrid-canvas
npm start
```

The first start takes about a minute, then the canvas opens at http://127.0.0.1:17371. Choose **Open canvas** to look around. This needs no account.

For a more intuitive look at a canvas project, import the [example project](https://github.com/solgridai/solgrid-canvas/raw/refs/heads/main/web/public/examples/orveil.zip).

**To generate images, video and audio,** also install the SolGrid CLI and sign in to a [SolGrid](https://solgrid.ai) account with a balance. The canvas cannot generate on its own:

```bash
npm i -g @solgridai/cli
solgrid login
```

**To let your agent search TikTok and YouTube, or look up other data,** give it the SolGrid skill too. Send it this:

> Install the SolGrid skill by following https://solgrid.ai/SKILL.md.

**To redo part of a video,** also install ffmpeg. `npm run doctor` tells you what is missing.

### Or let your agent install it

> Install SolGrid Canvas by following https://github.com/solgridai/solgrid-canvas/blob/main/AI_SETUP.md, then tell me what is ready and what I still need to do.

## Connect your agent

```bash
node bin/solgrid-canvas.mjs install --agent claude   # or: codex, dsh
```

Restart the agent and send: *"Create a canvas and lay out 3 shots: at dawn, a cat on the windowsill spots a small bird."* It creates the canvas and gives you the link. For other MCP clients, run `node bin/solgrid-canvas.mjs mcp-config`. More in [Connect an agent](docs/en/agents.md).

## What to know first

- **The canvas is free; generating is not.** Models run on SolGrid and are paid from your balance. You see an estimate before each run. [More about cost](docs/en/generation.md)
- **Your files stay on your computer, except what you generate from.** The prompt and the files connected to a node are uploaded to SolGrid when you generate. There is no telemetry. [More about data](docs/en/data-and-privacy.md)
- **There is no timeline yet.** Assemble the final film in your editing software. It is next on the [roadmap](ROADMAP.md).
- **It is early.** Expect changes before 1.0. We test on macOS and Linux; on Windows, only part of it is tested automatically.

## About SolGrid

[SolGrid](https://solgrid.ai) connects creative needs with creators, at present mainly for video, animation and other digital work. Brands, teams and individuals can find a creator who suits the project and see a preview before they order. Creators can take on commissions.

For creators, SolGrid also has an open library of material, video lessons and [tools](https://solgrid.ai/tools) for making images, video and audio.

## Based on infinite-canvas

This project started from [basketikun/infinite-canvas](https://github.com/basketikun/infinite-canvas) v0.20.0. We are grateful to its authors, who are listed in [CREDITS.md](CREDITS.md).

It has since moved to a local daemon with projects as files, one generation queue through SolGrid, and agents over MCP and ACP. Direct model connections, the plugin market and the prompt library were removed. The two are not compatible, so please report issues to the project you use.

## Contributing

Bug reports, docs and code are welcome in English or Chinese. Start with [CONTRIBUTING.md](CONTRIBUTING.md); coding agents should read [AGENTS.md](AGENTS.md). Report security problems [privately](SECURITY.md).

## License

Released under the MIT License. See [LICENSE](LICENSE).
