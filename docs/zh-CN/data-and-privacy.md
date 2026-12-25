# 数据与隐私

[English](../en/data-and-privacy.md) | **简体中文** · [全部文档](README.md)

## 数据在哪里

都在 `~/.solgrid-canvas`（可以用 `CANVAS_HOME` 换到别的目录）：

| 路径 | 内容 |
|---|---|
| `projects/<id>/canvas.json` | 节点和连线，使用开放的 [JSON Canvas](https://jsoncanvas.org) 格式 |
| `projects/<id>/assets/` | 图片、视频、音频 |
| `projects/<id>/agent/` | 和 Agent 的对话 |
| `projects/<id>/.snapshots/` | 版本历史 |
| `common/` | 我的资产 |
| `inbox/` | 允许 Agent 导入的文件 |
| `trash/` | 删除的画布，保留 30 天 |
| `canvas.db` | 运行历史和设置 |
| `daemon.json` | 本机访问令牌，不要发给别人 |

浏览器里只保存主题、缩放这类界面偏好。

## 哪些内容会离开你的电脑

| 什么时候 | 发送什么 | 发给谁 |
|---|---|---|
| 生成时 | 提示词、参数、连到该节点的素材 | SolGrid，以及它使用的模型供应商 |
| 打开模型列表时 | 目录查询 | SolGrid |
| 使用 Agent 面板或 MCP 时 | 你输入的内容，以及 Agent 读到的内容 | 你的 Agent 的模型供应商 |
| 检查更新时 | 读取版本文件和更新日志 | GitHub |

画布没有统计代码，也不上报使用情况。

## 本机安全

- daemon 只监听 `127.0.0.1`。不要把端口开放到网络上，它没有用户账号体系。
- 请求需要令牌，令牌存在 `daemon.json` 里，只有你能读。
- SolGrid 的登录由 solgrid CLI 负责，画布接触不到你的 Key。

发现安全问题，请看 [SECURITY.md](../../SECURITY.md)。

## 备份

- 一键：在画布列表点「备份导出」，把所有画布存成一个 ZIP。
- 或者停掉画布，复制整个 `~/.solgrid-canvas`。

恢复时用「导入画布」，或把文件夹放回原处。

画布运行时，不要把 `~/.solgrid-canvas` 放在正在同步的网盘目录里，数据库同步到一半可能会损坏。
