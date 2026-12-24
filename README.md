# dsh-opencode-go-hub

DeepSeek Harness 的 OpenCode Go 额度、API 密钥与模型目录管理插件。

- 仓库：<https://github.com/Destiny951/dsh-opencode-go-hub>
- 插件索引：<https://raw.githubusercontent.com/Destiny951/dsh-opencode-go-hub/main/index.json>
- 包名：`dsh-opencode-go-hub`
- 许可证：MIT

## 效果预览

![OpenCode Go Hub：设置页、密钥与额度面板总览](https://raw.githubusercontent.com/Destiny951/dsh-opencode-go-hub/main/docs/screenshots/overview.png)

![输入框下方统计行：五小时、每周、每月读数与刷新按钮](https://raw.githubusercontent.com/Destiny951/dsh-opencode-go-hub/main/docs/screenshots/composer-dock.png)

![实时模型目录：搜索、筛选、默认模型保护与模型信息](https://raw.githubusercontent.com/Destiny951/dsh-opencode-go-hub/main/docs/screenshots/model-catalog.png)

![OpenCode Go 设置页原图](https://raw.githubusercontent.com/Destiny951/dsh-opencode-go-hub/main/docs/screenshots/settings.png)

截图只保留插件界面；密钥预览已替换为通用脱敏占位符，不含账号、会话、工作区与真实密钥。

## 在 DeepSeek Harness 中检索并安装

1. 打开 **插件**，在「实验性插件」中开启 **Custom plugin indexes**，随后出现 **Discover** 标签页。
2. 在 **Discover** 中点击添加索引源，填入：
   - `https://raw.githubusercontent.com/Destiny951/dsh-opencode-go-hub/main/index.json`
   - 或 Git 仓库形式：`git+https://github.com/Destiny951/dsh-opencode-go-hub.git`
3. 搜索 `OpenCode Go` 或 `quota`，打开 **OpenCode Go Hub**，点击 **Install** 确认安装。
4. 安装后打开 **设置 → OpenCode Go**，按下面的使用步骤配置即可。

索引中的版本指向插件仓库里固定的提交，安装和更新都由 Harness 的正常插件安装流程校验。需要当前 DSH `0.3.0-rc.5` 或兼容的 `0.3.x` 版本。

## 功能

- **底部统计行**：在会话输入框下方与轮数/步数、速度、token、上下文百分比并排显示紧凑读数：
  - OpenCode Go 图标；
  - 五小时已用百分比；
  - 每周已用百分比；
  - 每月已用百分比；
  - 刷新按钮。
  
  不在输入框上方占用卡片空间，也不显示模型选择入口；悬停可看各周期重置时间，每 60 秒也会自动刷新。达到 75% 变黄，达到上限变红。
- **设置 → OpenCode Go**：
  - **API 密钥**：粘贴、显示/隐藏、保存并验证、更换、清除 `OPENCODE_GO_API_KEY`。密钥通过 Harness 凭据库保存，保存前会向 OpenCode Go 验证，失败不会覆盖旧密钥；浏览器只显示脱敏预览。
  - **额度工作池**：三个额度环和重置时间。
  - **模型目录**：实时拉取 `https://opencode.ai/inference/go/v1/models` 的聊天模型（过滤 decision、embedding 等非聊天条目），支持搜索、按全部/已启用/免费/新增筛选、勾选和取消勾选；点击 **应用选择** 后生效。当前默认模型会被锁定保留。
- **插件托管 OpenCode Go 供应商**：
  - 模型选择保存在 `$DSH_HOME/opencode-go-hub/state.json`（不含密钥）。
  - 插件自动维护 `llm-pi-ai` 的 `providers`：本机 pi-ai 目录已收录的模型走原生 `opencode-go` 路由，新模型走 companion 路由（`opencode-go-completions`、`opencode-go-responses` 等），它们在原生模型选择器中可能显示为独立的 `OpenCode Go · …` 分组，并共用同一份 Go 额度。
  - 启动和每次配置重新组合后都会自动核对修复。你可以把官方模型页里手工配置的 `opencode-go` 供应商删掉；插件会根据自身状态文件恢复它。
  - 取消勾选的模型从原生模型选择器隐藏，默认模型保持启用。

## 使用

1. 安装并启用插件后，打开 **设置 → OpenCode Go**。
2. 在「API 密钥」粘贴 OpenCode Go 订阅的 API Key（`oc_sk_…`），点击 **保存并验证**。
3. 在「模型目录」搜索、筛选并勾选想保留的模型，点击 **应用选择**。
4. 之后在原生模型选择器中正常切换模型；要隐藏当前默认模型，先在原生选择器里切换默认模型。

## 数据与安全

- 密钥只通过 `ctx.credentials` 解析并保存到 Harness 凭据库的 `OPENCODE_GO_API_KEY` 引用；接口只返回 `configured`、`source`、`writable` 和 `masked` 脱敏预览。
- 上游请求只发往 `https://opencode.ai/inference/go/v1/models` 和 `.../usage`，使用 `dsh-opencode-go-hub/1.0.0` User-Agent。
- 浏览器通过同源、已认证的 `/opencode-go-hub/*` 路由读取状态、保存密钥、刷新和提交模型选择。
- 插件状态文件只保存模型 ID、路由和模型条目元数据，不保存密钥。

## 已知限制

- 依赖 Harness 内置的 `llm-pi-ai` 适配器和配置编辑器行；插件通过它们注册和维护供应商，不自行实现模型流式传输。
- 本机 pi-ai 目录尚未收录的新模型使用通用 companion 路由，没有旧模型专属的兼容开关，工具调用和推理等级等取决于 OpenCode Go 端点实际行为。
- 保存密钥需要联网验证；断网时会保留原密钥并提示网络错误。
- 如果 `OPENCODE_GO_API_KEY` 同时由进程环境变量提供，清除已保存密钥后仍会回退到环境变量；界面会显示来源说明。
- 会话底部额度读数使用 `conversation.composer.dock` 槽位；设置页中的额度面板不依赖它。

## 开发与发布

插件是纯 ESM 源码包，无构建步骤。修改后更新 `package.json` 的 `version`，提交代码得到新的提交 SHA，再更新根目录的 `index.json` 中对应版本的 `commit` 和 `publishTimestamp`。`index.json` 使用 DSH 插件市场索引格式 1，图标以 data URL 内嵌，插件版本使用 Git 源并固定到提交。

发布前可在 DSH 安装目录用 `@deepseek-ai/dsh-plugin-market-index` 的 `parseMarketIndex()` 校验索引；插件本身可用 `node --check index.js client.js` 做语法检查。
