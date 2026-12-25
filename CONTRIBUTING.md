# Contributing

Thank you for helping. Bug reports, documentation fixes and small improvements are all welcome, in English or Chinese. 欢迎用中文提 Issue 和 PR。

Please follow the [Code of Conduct](CODE_OF_CONDUCT.md). Report security problems [privately](SECURITY.md), not in an issue.

## Before you start

- **Bug:** search the [issues](https://github.com/solgridai/solgrid-canvas/issues), then open one with the output of `npm run doctor`.
- **Small fix:** open a pull request directly.
- **New feature, new dependency, or a change to the data format, API or anything about cost:** open an issue first, so nobody's work is wasted.
- **Is it this project?** This is a fork that has moved far from [infinite-canvas](https://github.com/basketikun/infinite-canvas), and the two do not share fixes. Report problems with the original there.

## Set up

You need Node.js 22.19 or later and [Bun](https://bun.sh) for the unit tests. No SolGrid account is needed.

```bash
git clone https://github.com/<you>/solgrid-canvas.git
cd solgrid-canvas
npm run setup
```

Then, in two terminals:

```bash
export CANVAS_HOME="$PWD/data"    # keeps your own canvases out of it
npm run daemon
```

```bash
export CANVAS_HOME="$PWD/data"
npm run dev                       # http://localhost:3000
```

`data/` is ignored by git. The web app reloads as you edit; restart the daemon after changing it.

## Make the change

[AGENTS.md](AGENTS.md) has the code map, the rules that must hold and the conventions. It applies to people as well as agents. The [architecture](docs/development/architecture.md) page explains the reasons.

Run this before you push:

```bash
npm run check
```

## Pull requests

- One topic per pull request. Say what changes for the user and how you tested it.
- Add a test for a bug fix when you can.
- Add screenshots for interface changes, in light and dark.
- Add a line to both changelogs if users will notice. Update `docs/en` and `docs/zh-CN` together; if you know only one of the languages, say so and we will do the other.
- Commit messages: a short summary in English or Chinese, such as `fix: keep video sound in sync`.

**Using an AI tool** is fine. Read and test everything it writes; you are responsible for it. Say so in the pull request if most of it was generated.

Maintainers review when they can. If a week passes without an answer, a comment is welcome.

By contributing, you agree that your work is released under the [MIT License](LICENSE).
