# Steam Camp · 篝火助手

**今晚四个人，每人最多 60 元，能一起玩什么？**

Steam Camp 把每人愿意分享的游戏编号放在一起，先找全员已有的游戏，再算还需买几份。支持中文对话、命令行、Agent Skill 和 MCP stdio。无需 Steam 密码、API Key 或 npm 安装。

> Steam co-op night planner for Codex, DeepSeek Harness and WorkBuddy. Compare voluntary AppID lists, estimate group costs in CNY and inspect local disk usage. Offline by default.

## 30 秒试用

安装 Node.js 22 或更高版本，在解压目录用 PowerShell 7、bash 或 zsh 运行。

```sh
node steam.mjs steam_party '{"players":4,"genre":"生存","budget":60,"lists":[[892970],[892970],[892970],[892970]]}'
node steam.mjs steam_library
node steam.mjs steam_prices '{"ids":[892970,3527290]}'
```

第一条的首选是《英灵神殿》。示例中的四个人都填了 892970，所以新增支出为 0 元。如果只有两人填了，另外两人按需购买估算。假设每份 49 元，全队最多再花 98 元。示例价格仅用于演算。

| 工具 | 输入与输出 |
| --- | --- |
| steam_party | players 2–16，genre 全部 / 生存 / 派对，budget 每人上限（元）。lists 中每个数组代表一人，未上报人数见 unreported。online 默认 false，打开后才查候选价格。 |
| steam_library | 本机 Steam 清单，按 SizeOnDisk 字节数排序。installed 对应安装标志。scanned 为 0 时设置 STEAM_ROOT 指向包含 steamapps 的目录。 |
| steam_prices | 传入 1–20 个正整数 AppID。返回 cnyCents（分），null 代表未知。联网失败请稍后重试。 |

组队结果中 perNewCopy 为新增一份的费用（元），teamUpperEstimate 是按未确认者都需购买估算的总额。超预算项目保留标注。group 为建议组队人数上限。首版只覆盖 7 款精选合作游戏，支持在 camp.mjs 的 catalog 中贡献新条目。

## 同一套代码接入多个助手

- **Codex** 可将整个目录放入项目的 `.agents/skills/steam-camp/`。也可在项目根目录运行下方命令注册 MCP。
- **DeepSeek Harness** 可将目录放入 `~/.dsh/skills/steam-camp/`，启用文件系统技能后新开会话。兼容识别根目录 SKILL.md 的社区技能市场。
- **WorkBuddy** 可在支持本地技能导入的版本选择含 SKILL.md 的目录，或在 MCP 设置添加本地 stdio 服务。
- **其他客户端** 执行 `node steam.mjs config` 生成当前机器的 JSON。将 steam-camp 这一项合并到客户端已有 mcpServers，保留其他服务。移动目录后需重新生成。若使用沙箱，请允许读取所需 Steam 库。

```sh
codex mcp add steam-camp -- node "/absolute/path/to/steam-camp/steam.mjs" mcp
```

试着问助手「查一下本机哪些游戏占空间」「今晚 5 人玩派对游戏，查国区价，每人 40 元」。客户端适配采用通用接口，尚未逐个客户端实机验收。

## 数据边界

本地只读 libraryfolders.vdf 与 appmanifest 清单。共享机器可能包含其他用户的安装项。工具不读登录凭据、不代购或卸载。助手调用时结果可能进入该助手的模型上下文。联网查价向 Steam 商店发送候选 AppID、地区和语言。商店接口可能限流或变更，以结算页为准。

暂未接入账号完整库、好友列表、历史最低价、成就和愿望单。后续优先增加本地自选清单、更多合作游戏和价格来源校验。

## 参与

`node --test` 运行离线测试。欢迎在 Issues 留下人数、玩法和游戏商店链接，请勿公开账号、令牌或本机清单。若它帮你们省下一份游戏钱，欢迎顺手点个 **Star**，方便下次组队时找到它。

独立社区项目，与 Valve、OpenAI、DeepSeek 或腾讯无隶属关系。
