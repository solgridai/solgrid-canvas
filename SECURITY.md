# Security

## Report a problem

Please report privately: [open a private report](https://github.com/solgridai/solgrid-canvas/security/advisories/new). Do not open a public issue. 可以用中文。

Include the version, your system, the steps and the effect. Remove tokens, keys and private material.

We aim to answer within 7 days, agree on a fix and a date with you, and credit you unless you prefer otherwise.

## Supported versions

Only the latest release gets security fixes.

## What the canvas protects

It is a local app for one person. It protects you from:

- other websites, and pages on other ports of your computer, acting through the daemon (it listens on `127.0.0.1`, checks `Host` and `Origin`, and needs a token)
- an agent spending your balance without your approval, unless you turned that on
- an agent importing files through MCP from outside the allowed folders
- untrusted content on the canvas, such as Markdown, HTML or generated files, running code in the app
- tokens, keys and media ending up in logs

Ways around any of these are in scope. So are problems in how the solgrid CLI, ffmpeg or an agent is started, and in importing a package.

## What it does not protect

- Programs running as you, including an agent with a terminal. They can read your files and run the solgrid CLI directly. Approval on the canvas is a safeguard against mistakes, not a sandbox.
- A daemon that you expose to a network. It has no user accounts.
- Problems in SolGrid, model providers or agents. Report those to them.
