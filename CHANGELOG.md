# 变更记录

只记版本级的改动；逐条提交见 `git log`。插件版本以 [`package.json`](package.json) 为准。

> **项目状态（2026-11-21）**：思考前缀 + 工具代理（`reasoning-prefix.js`）**已冻结** —— 保留为实验性功能（默认关、代码与面板都在，已装用户可继续用），但不再加新功能、不再做兼容性适配；后续版本只维护插件其他部分。


## 0.22.1 — 2026-12-15
- **适配 DSH `0.3.0-rc.2`（向下兼容 `0.2.x`）**。
  - **官方兼容门控**：`package.json` 新增 `engines.dsh: ">=0.2.0-rc.1 <0.4.0"`（适配 `0.3.0` `dsh-app-boot` 兼容检查），同时在 `dshReleases` 增记 `0.3.0-rc.2`。
  - **解决 `chat` / `minimal` 预设 `complete: true` 碰撞并修复 R14 自检**：修复 `gate.js` `step()` 自检漏写 `.service` 及传入旧 `entry` 导致活闩锁未清理 `completeDisposer` 的缺陷；`mountPerNameWipe` 扩展覆盖 `layers.merge(agent, ...)` 与预设层，遇 `chat` / `minimal` 内置独占人格段时以非 `complete` 空段遮蔽父层并自动降级，补挂改写段保留 `interpolateOk()` 防未知变量报错；监听 `agent-preset/selected` 事件，空会话切换预设时自动清旧冲突并重探测。
  - **预设作用域与 `0.3.0` 注册表改形适配**：冷启动预加载闸门内核，`tools()` / `injections()` / `orderOf()` / `knownInjectionNames()` 合并扫描全局层与 `agentPresets` 预设父层（刻意排除 agent 本层，官方预设段不再误报、第三方偷偷塞入 agent 作用域的注入仍会被检出）；双向兼容 `0.3.0` 的 `layer.sections` 数组形态、`tools.names(agent).restrictable` 与 `system-prompt/assemble` 无 `tools` 瀑布（改由 `toolStep.declarations` / `tools.visible()` 记录，受控档与来源包拦工具同步经 `tools.restrict({ deny })` 真实生效）。
  - **新增 `0.3.0-rc.2` 官方注入渠道**：核心来源包与已登记清单补充 `plan:status`、`timeline:planning`、`timeline:maintenance`、`timeline:state`、`tool-exec-host:current` 以及 `latest-reminder`、`plugin-reference`、`session-auto-resume`、`timeline-priority`、`repeat-tool-reminder`、`cua-activity`、`cua-held-inputs`、`cua-inputs-released`。
  - **样式 Token 清理**：替换 `client.js` 中 16 处 `0.3.0` 未定义的 `--dsw-alias-border-secondary` 为 `--dsw-alias-border-l2`。
- **专项 P0 稳定性与数据安全修复**。
  - **状态文件保护与原子写**：`writeState` 改用同目录临时文件 + `renameSync` 原子落盘；`state.json` 损坏时 `patchState` 拒绝以默认状态覆写保护原文件，`envelope()` / `envelopeFor()` 返回 `ok: false`。
  - **`BLOCKERS` 换代与卸载清理**：根 `system-prompt/assemble` 监听器绑定 `ctx`，换代先撤旧监听；导出 `disposeBlockers()` 并在插件 `ctx.effect` 卸载时清理。
  - **其余并发与一致性修复**：`envelopeFor` 的 `sandboxView` 统一经 `applyEnabled()` 折算且 `armed` 保留通配 `'*'`；顶栏 `SessionModeBadge` 打开卡片改为原子 `sessionPatch`；常驻世界书 `editLore` 改为与落盘 `state.lore` 对比避免确认后跳过重拼系统提示；`turn/end` 与 `agent/disposed` 清理 `openTurn` 并兑现 `pendingReprime`。
- **验证**：新增 `tests/dsh-030-compat.test.mjs`（9 组回归），全量单测 **984 项 / 983 pass / 1 skip / 0 fail**；隔离 `dsh@0.3.0-rc.2` 实机无头验证通过（零兼容告警，冷启动目录 41 工具 / 26 段 / 8 上下文，0 `pageerror` / 0 按钮重叠）。

## 0.22.0 — 2026-11-27
- **性能：开卡与写路径全面瘦身（`/state?slim` + `sessionPatch` + `/draft` / `/packs` 去全量回包）**。
  - 服务端 `/state` 新增只读 `slim` 投影与按会话增量写 `sessionPatch`，`/draft` 与 `/packs` 写操作不再回传整份 state envelope；实机无头对照：开卡 30s 解码流量 **`7.14 MB → 0.19 MB`（-97.3%）**，弱网（1 Mbps / 200 ms RTT）`POST /packs` 从 `1.25 MB` 降至 **`347 B`（~260 ms）**。
- **界面与动效：v2 UI 全面升级（Linear / Stripe 条理骨架 × Gemini 柔和表面，100% 原生 `--dsw-alias-*` 亮/暗双主题，零第三方库）**。
  - **底座与 P0 止血**：统一 6 档字号 / 4 档圆角 / `mix()` 柔面 Token 与组件作用域 `<style>`；引入零依赖 WAAPI 临界阻尼弹簧动效（`lite` / `off` 档自动收敛）；修复暗色开关旋钮反色、防抖总线 `draftBus` 会话切换串台、移除沙盒/注入两处冗余 2500ms `/state` 轮询，修复 TOC / callout 圆角伪影与状态胶囊箭头旋转。
  - **三大入口与弹出卡片壳层**：输入槽「预填装」胶囊改柔和表面并适配 780px 紧凑短文案；纯净 / 接管按钮改暖琥珀语义 + Portal 确认气泡；收起标记补 160ms 防误触悬停延迟；适配 DSH `0.2.2-rc.5` 会话右上角 `SessionModeBadge` 七态胶囊与三段式 Portal 气泡；卡片外圆角升至 14px，5 个头部弹层统一退场过渡，左栏支持方向键漫游与统一 `SegmentedControl`。桌面/窄屏卡片高度收紧为 **`min(56vh, 540px)`**，头部「保存」旁新增常驻**「清空预设」**快捷钮（保留预设下拉底部原「取消预设」）。
  - **弹出卡片 8 个活跃分节交互完善**：三段式预设菜单（吸顶搜索 / 分组滚动 / 吸底不裁切说明栏）、另存为自动聚焦与重名覆盖确认、未保存脏点提示；每轮注入工作台清零 `window.prompt()`（全部改为应用内 `Modal`）；开场对话删除接入底部撤销条 `UndoBar`；手动注入支持 `Ctrl/Cmd+Enter` 与 `Esc` 隔离（不误关大卡）；空闲 `/usage` 轮询清零。
  - **设置页重构与 `summary.model`**：20px 页头 + 4 格可点击快筛 KPI 卡片；总览改 4 组筛选 + 搜索 + 紧凑双行微卡 + 10 条分页；去绿圈改中性品牌选中态；默认每轮拆分策略/内容并补脏状态暖色底栏；资源库改双列微卡网格；开发者选项收进全宽虚线折页并设 `armed` 240px 限高，危险重置区红虚线隔离。服务端 `summaryOf` 新增顶层只读 `model` 字段（不动 `summary.ui`），在卡片状态气泡与会话顶栏气泡展示当前真实模型名。
  - **表单与编辑器容器升级（方案 B）**：统一卡片与设置页全部 `input / textarea / select` 柔和凹槽三态（悬停提亮 / 鼠标与键盘统一 3px 柔光焦点环 / 柔和占位符），新增 `SelectBox` 矢量下拉箭头；系统提示 / 工作区说明 / 故事记忆 / 每轮注入积木及设置页默认每轮升级为一体式 `EditorShell`（底栏收纳实时字数/估算 token、保存态与清空/填入原文/一键展开高度）；预设 / 世界书 / 总览 3 处搜索框升级为带放大镜与单一圆形清空 `×` 的 `SearchInput`；彻底修复每轮积木双框右侧边缘溢出问题，并在不动冻结 `reasoning` 源码的前提下补齐其文本框内边距。
- **兼容与验证**：插件 manifest 增记 DSH `0.2.2-rc.5` 为已验证兼容宿主；冻结的 `reasoning-prefix.js` / `ExperimentalPanel` 保持 0 改动；全量单测 **975 项 / 974 pass / 1 skip / 0 fail**；隔离无头桌面 / 暗色 / 5 机型手机门禁全绿。

## 0.21.17 — 2026-11-26
- **新增：首轮注入保护加开关 `everyTurn.compactRefirst`**（移植公开镜像 PR #89 / issue #88，贡献者 @dymk1ex1xz）。每轮注入一节在有「只在首轮」段时显示勾选框「上下文压缩后补发一次「只在首轮」段」，默认开（与原行为一致）；系统提示已够用、不想压缩后再补发一段时可按会话关闭。
  - **存储与流转**：缺省为开，关闭时仅落盘 `compactRefirst: false`；`everyTurnFor`（本会话与通配格 `'*'`）、`sanitizeEveryTurn`、`mergeCarried`、客户端写每轮注入 / 存预设 / 复制为新会话默认 / 改动指纹均带住该字段。
  - **闸门行为**：开关关着时遇到新的压缩检查点不补发，照常把 `state.compactSeen` 往前推（之后再打开不会为关着期间的压缩补发），诊断日志记 `{ compact: 'refirst-off' }`；已挂起未发出的补发一并撤掉。
  - **移植补修（边界）**：撤掉已挂起但尚未发出的补发时，若磁盘 `state.compactSeen` 尚未追平，也一并落盘 `checkpoints` —— 防止「挂起 → 关开关撤掉 → 重启 DSH → 再打开」重发旧压缩。
- 验证：新增 `tests/compaction-refirst.test.mjs` 4 项（含重启落盘边界断言，在基线与原 PR 代码上均先红后绿）；全量单测 **928 项 / 927 pass / 1 skip / 0 fail**。

## 0.21.16 — 2026-11-22
- **修复：纯净模式在 state-write / reprime 后漏 required 运行时上下文**（线上 session-d4225a91 turn 3）。现象：`working-directory:current` / `subagent:identity` 以 `user/message kind=runtime-context` 进入请求，模型思维链从角色视角退成「助手分析角色扮演」，正文变空；初始装配有 `neutralized`，`reprime:state-write` 之后没有。触发点是一次 `everyTurn` 开关写入后的重挂，不是 API URL / transport。
  - **`neutralizeEntries` 不再只信 latch 的 `done`**：`step` 的 `refreshContext` / agent 重建会把注册表恢复成原文；旧实现看到 `done` 有名字就跳过，导致重挂后的下一轮直接漏。现在按「当前正文是否仍为空 / 空遮蔽是否还在」判断，不空就重新清。
  - **装配观察者按 `frozen.blockContexts` 兜底**：不再只依赖挂载期的一次性 `latch.contextsSuppressed`；`context.scope` 缺失时回退 `context.agent`，`applyAssemblyBlocks` 用同一 scope。
  - **`suppressRuntimeContext` 注册失败不拖垮挂载**：重挂撞旧作用域时记 `context_suppress_failed`，`contextsSuppressed` 仍置真，required 上下文继续在装配层清。
  - **`step()` 在 pre-step 先清 required 上下文**：loop 的 runtime-context 快照早于系统提示装配，只在装配里清会晚一轮；pre-step 清完，快照才是空。
  - **`reprimeOne` 不再先 `unlatch`**：`prime` 自己会在确认挂载后撤旧；先撤后 prime，一旦 prime 因瞬时状态视图早退，旧闩锁就没了，装配拿不到 `frozen.blockContexts`。
  - **`prime` 对纯 / 接管 blockMode 不再早退**：即使当前没有改写 / 注入，只要 `blockTools` / `blockContexts` / `blockSections` 为真也必须挂上清段、清上下文、清工具的 lever。
- 测试：新增 `tests/pure-reprime-contexts.test.mjs` 3 项（装配在 `contextsSuppressed=false` 时仍清 required；`reprimeOne` 不先 unlatch；`step` pre-step 清上下文），`tests/pure-required-contexts.test.mjs` 补 stale-done 用例（注册表恢复原文后要重新清）。先在新用例上验证旧实现会红；全量 **924 项 / 923 pass / 1 skip / 0 fail**。
- 真机：lab `RP·数删长戏版` 三步脚本（发一轮 → `everyTurnOff` → 再发一轮）确认第三步无 `runtime-context`，`neutralized_prestep` 记录两项；模型思考保持角色第一人称。

## 0.21.15 — 2026-11-22
- **修复 v0.21.14 审查发现的 4 个问题 + 1 个文档偏差**（公开仓 issue #84–#87、私人仓 #68）。每项都先用函数级探针复现，行为测试均先在 v0.21.14 基线上验证会红。
  - **闸门换轮重挂（#84）**：重挂后本轮判定仍取重挂前抓到的旧 `frozenLevers` ⇒ 同一轮 root / agent 两个座位判定相反、开 / 关闸各有一个方向晚一轮。改为：重挂这一轮**挂载与判定统一用当前 `state0.levers`**。新增 `tests/gate-remount-consistency.test.mjs`。
  - **prime 假闩锁（#85）**：挂载失败且一条都没挂上时，把已 `dispose` 的旧闩锁塞回去 ⇒ 看起来有挂载、实际 restrict / 消息过滤全缺席，还会骗过 F23 的空挂载重挂。改为「旧闩锁没被撤掉（unlatch 不可用）才保留；已被撤掉就写空闩锁交给 F23 重挂」。新增 `tests/prime-failure-remount.test.mjs`，`tests/persona-mount.test.mjs` 的静态断言同步。
  - **严格档放行 Agent Teams（#86）**：0.2.2-rc.3 把 `agent-message` 归核心后团队包不再有 kind 成员，严格档放行该包会变成「段和工具放行、队友消息仍被丢」的半放行。按「放行 = 整包可用」加 **allow-only 的 `restoresKinds`**：放行时恢复核心 `agent-message`，拦截时不连带核心能力。新增 `tests/sandbox-pack-restores.test.mjs`。
  - **清理与 fail-closed（#87）**：删除 v0.21.14 后不可达的 strict 工具分支；F22 兜底改按 **`name`** 定位（同名段正文不一致就替换，不再追加同名段）；`removeReasoningRoute` / `upsertReasoningRoute` 在 `settings.describe()` 读不出 providers 时 **fail-closed**（不再误删 / 覆盖用户同名 provider）。新增 `tests/override-sections-recovery.test.mjs`，`tests/reasoning-route-safety.test.mjs` 补 fail-closed 用例。
  - **文档（#68）**：`docs/bug-人格段丢失-补丁与回归.md` 同步最终实现（F20 不做改名重挂、去掉已删除的 `.bak` 引用、F21 / F22 语义更新）。
- 验证：单测 **920 项 / 919 pass / 1 skip / 0 fail**（新增 10 项；新用例在 v0.21.14 基线上 6 红）。

## 0.21.14 — 2026-11-21
- **修复：接管 / 纯净（strict）下工具被「放行清单」顶掉**（PR #67）。`mountLevers` 里放行清单分支先于 strict 分支命中，`restrict({ allow: [] })` 永远轮不到 ⇒ 预设 / 会话 / 沙盒规则带 `tools: ['read']` 时请求头仍带工具（lab 复现 `tools=1`），违反「pure 必须 0 工具」。
  - 修法：`state.levers.blockTools === true` ⇒ `wantedTools = []` 强制清零；放行清单只在 pass / replace 下生效。
  - 测试：新增 `tests/pure-tools.test.mjs` 4 项 —— pure + 清单、strict + 沙盒规则 tools 族 ⇒ `restrict({ allow: [] })`；pass / replace + 清单 ⇒ 清单照旧。修复前在 v0.21.13 基线上 **2 红 2 绿**。
- 验证：单测 **910 项 / 909 pass / 1 skip / 0 fail**。

## 0.21.13 — 2026-11-21
- **移植公开镜像第二批外部 PR 的通用部分**（贡献者 @dymk1ex1xz）。按 2026-11-21 冻结决定，前缀 + 工具代理只记录、不接收；本版只收插件通用改动：
  - **顶栏徽标（#72 / #70）**：有首轮锁定记录（`state.locked`）也算「已开跑」—— DSH 重启后 `turns` / `materialized` 归零不再误写「写入历史」（与输入框芯片同口径）；系统提示「替换」模式显示「系统提示·替换」，不再误写成「追加」。
  - **卡片 / 芯片状态刷新（#73 / #71）**：卡片关着时按 summary 签名变化补拉一次 `/state`，芯片的预设名 + 「已配置 N/8」跟上；`every-turn-status` 在每轮注入关着时打开卡片也拉一次（旧会话认首轮锁定用）、换会话先清空；后台标签页暂停 `/state` 与 `/usage` 轮询。
  - **文案与目录（#79 / #77）**：状态 popover「模型」行去掉开发占位（zh / en）；设置页目录 scroll-spy 的 `lead` 32 → 48（≥ `scrollMarginTop` 44，点目录不再跳回上一节）；README 术语改为「卡片头部状态胶囊显示『首轮未发送 / 已锁定』」。
  - **服务端小一致性（#78 / #76，只取通用两条）**：`/reasoning/disable` 与 `/reasoning-spike/status` 的响应补 `await`（不再丢字段）；旧 `injects` 迁移把「缺 `enabled`」视为开（与 0.21.3 起 gate / normalizeState / sanitizeEveryTurn 同口径）。**「实验未开不记 prefix-log」属冻结范围，未移植。**
- 验证：单测 **906 项 / 905 pass / 1 skip / 0 fail**（基线 884 + 新增 22；移植用例均先在 v0.21.12 基线上验证会红）。
- 说明：冻结范围的前缀 PR（#69 / #75 / #82 / #83）与对应 issue 已在公开仓回复「冻结、不接收」并关闭。

## 0.21.12 — 2026-11-21
- **移植公开镜像的 8 个外部 PR（贡献者 @dymk1ex1xz，均对应其 issue）**。公开仓是私人仓的生成镜像，PR 不直接合并；逐条审核（新测试先在基线上验证会红）后移植：
  - **reasoning 代理（#56 / #52）**：shim 按 SSE 规范解析上游帧 —— `data: null` / 非对象帧不再打崩宿主进程；`event:` / `id:` / `retry:` / 注释行与多行 `data:` 正确解析；content-type 大小写不敏感；usage 每请求只记一次；非 SSE 200 先收字节再解码、透传 finish_reason、`{error:…}` 按流错误；原生 `tool_calls` 与 DSML 调用共用 index 空间重新编号。
  - **代理生命周期（#59 / #58）**：客户端点停止 ⇒ AbortController 中止上游（透传不再挂死、shim 不再读完计费）；结果行照落一行、新增 `clientAborted` 字段、不报 outcome ⇒ 不计入连续失败；转发过滤 hop-by-hop 请求头（chunked 请求不再 502）；端口回退摘掉旧 listening 监听器；502 前加 headersSent 守卫。
  - **连续失败计数（#55 / #53）**：ignored / skipped 成败都不碰计数（口径：未命中轮不能证明前缀可用，成功也不清零）；新建代理与「清零统计」时归零。行为变化见下。
  - **「清空本轮填装」（#57 / #54）**：跳过状态从全局单槽改为按会话 Map，以 `turn/end` 复位（dsh-agent-loop 在 finally 必写）；代理按 `isSkipping(sessionId)` 判，认不出会话的请求不跳过（宁可多加一次前缀）。
  - **模型路由（#64 / #60）**：只动本插件写的条目（按 baseURL 识别），撞名拒绝覆盖用户 provider；改名先删旧路由；apply 串行化（并发启用不再泄漏代理 / 端口漂移）；providerId 校验。
  - **前缀参数持久化（#65 / #61）**：左栏保存前缀保留未列旋钮（ignoreFailures / armId / runId / sampling）；预设快照默认值旋钮（fallbackOrder `''` / include `[]` / exclude `[]` / sampling `null`）；0.21.6–0.21.11 旧全量预设读盘补默认，套用能真正还原。
  - **summary store 竞态（#66 / #62）**：新增写代号 writeGen —— 写入之前发出的轮询回来丢弃并补拉；轮询在飞时收到 STATE_EVENT 不再被吞；卡片 `/state` 的全局摘要去掉后按本会话切；卡片后台读按代号拒收旧读。
  - **实验页面板（#67 / #63）**：保存 / 套用看 `applied.ok` 并在失败时报原因；未保存草稿按格合并、不再被广播冲掉，新增「未保存 / 放弃修改」；「本轮（即将发出）」读已保存配置。
- **行为说明**：① ignored / skipped 轮的成功不再清零连续失败计数；② 「清空本轮填装」只对能认领会话的请求生效（关联不上会话时照常加前缀）。
- 验证：单测 **884 项 / 883 pass / 1 skip / 0 fail**（基线 830 + 新增 54，全部先红后绿）；测试只用本地桩上游，无真实网络调用。
- 移植适配：`tests/impl-mount-harness.mjs` 的 `freePort` 重写（Windows 上原实现会 connect 假成功、并发测试进程会复用同一临时端口）；#55 的 skipped 用例改走真实关联通道（`llm/stream` 登记指纹）以适配 #57 的按会话语义。

## 0.21.11 — 2026-11-14
- **修复：人格段偶发丢失（PR #63）**。四个兜底：① 段挂载逐项 try/catch —— 同名段冲突时只跳过这一条、其余照挂（不再整批失败）；② prime 幂等 —— 重复 prime 先撤旧闩锁，「保留旧闩锁」分支只在确实复用上一轮时才走（修掉假闩锁）；③ `ensureOverrideSections()` 只在有闩锁时补挂，被恢复的段保留原名（修掉改名重挂）；④ 装配结果为空时强制重挂（修掉 `emptyMount` 后一直空着）。壳侧 `/state` 新增 `diagnostics.issues`（只挑异常类：mountError / override_recovered / section_mount_failed / section_missing / remount / prime:kept-previous），排查不用再翻全量日志。新增 `tests/persona-mount.test.mjs` 5 条（先在 HEAD 上红、补丁后绿）。
- **变更：对齐 DSH 0.2.2-rc.3 的官方注入渠道（PR #64）**。按 `docs/调查报告-官方注入渠道-0.2.2-rc.3.md` 的源码核对结果改名单，不动架构：
  - 消息来源 `action-cards`（0.2.2-rc.3 新增，行动卡状态更新）进 `dsh-core-context` 包（22→23 项）与两份 `KNOWN_MESSAGE_KINDS` —— 否则受控档会把它当未登记注入丢掉、审计还会误报；
  - required 上下文 `subagent:identity`（模型是 root 还是子代理、名字、队友工具用法）进核心包，原来会落「未归属」且包开关管不到；
  - Agent Teams 转正：`dsh-experimental-*` → `dsh-tool-agent-team`，`team:identity` 并入核心、`spawn_teammate` 已删、`send_message` / `list_agents` / `wait_agent` / `interrupt_agent` 与 `agent-message` 归核心 ⇒ **拦 Agent Teams 不再连坐这些核心能力**（旧名单会连坐，正是「只拦一半把功能拦坏」的反向事故）；
  - 3 个新 `tool:*` 段已被 `tool:*` 通配符覆盖，无需改动。
  - **行为说明（纯净模式）**：`subagent:identity` 是核心常驻 + `required: true`，纯净模式 / 严格档清 required 上下文时**所有会话**都会失去这段提示（模型不自知 agent 名字与队友工具用法）—— 这是纯净模式的固有语义（报告 §7.6「接受」方案），本次不加豁免。
- 验证：单测 **830 项 / 829 pass / 1 skip / 0 fail**；手机窄屏真机工装（lab 实例已重启到 DSH 0.2.2-rc.3）5 视口全相位，**must 490/490（红 0）**、target 49/80（红 31 = 按设计 31 + 新问题 0）；宿主 DSH 0.2.2-rc.3（桌面端与 CLI 同版本）。
- 兼容性：插件 manifest 增记 `0.2.2-rc.3` 为已验证宿主；核对报告与两个只读扫描脚本（`tools/injection-*`）留在私人仓，不进公开镜像。

## 0.21.10 — 2026-11-05
- **新增：手机窄屏适配（DSH 0.2.2-rc1）**。官方 2.2rc1 把 Web GUI 的手机窄屏做通了（<768 侧栏变模态抽屉、主区整宽、coarse 指针按触控放大），但插件前端仍按「桌面窄屏 768–819」设计，手机竖屏（320–430 CSS px）上实测踩到 5 个 P0 + 一组 P1：卡片顶边 y≈9 盖住官方 48px 顶栏（内容区只剩 62–203px）、320px 下插件芯片把官方「纯净」挤出可视区、横屏手机 915×412 顶边 **−7**、活跃会话里 fixed 卡片/遮罩定位错乱（官方 `.composerSeat` 的 `will-change` 让它成为包含块）、工作台右键菜单从低处块打开时整体出屏且只能靠菜单底部「关闭」退出、触控点 19–27px 点不中。
  - **视口判定**：新增 `<viewport>` 段（`phone ≤480` / `narrow <820` / `coarse` / `short vh<560`），只读 window、resize 与转屏广播、组件 `useViewport()` 订阅；不引 CSS 媒体查询（插件是单文件内联样式，不写宿主 DOM）。
  - **卡片几何四档**：手机 = 官方顶栏之下的全宽浮层（`left=8 / width=vw−16 / bottom=8 / height=vh−64`，内容区 504–775px）；**触屏**矮视口 = 同款浮层 + 遮罩（模态）；其它窄屏 / 非触屏矮视口 = 旧公式 + 保证 `cardTop ≥ 56`；桌面（≥820 且高度够）旧公式原样。**触屏门**（第 5 参 `touchScreen`）是这一档的关键：桌面把窗口拉矮（如 1440×520）只夹顶边，不会被误伤成窄版模态。
  - **portal**：卡片 / 遮罩统一 `ReactDOM.createPortal(…, document.body)`，绕开活跃会话 `.composerSeat` 的包含块（官方 slot 文档要求 fixed overlay portal 到 body）；拿不到 `react-dom` 的旧宿主退回原位渲染。
  - **触控与排版**：卡片头部手机只留「预设 / 保存 / ⋯ / ×」（pin、收起是 hover 语义）；标签与页面 TOC 单行横滑并把当前项滚进可视区；KPI 两列、输入 16px（防 iOS 聚焦缩放）、紧凑控件抬到 30–36px；输入区芯片在手机上收短（225px → 91px）；工作台菜单夹到视口内 + `maxHeight` 可滚 + 点菜单外面 / Esc 关闭。
- 验证：单测 **823 项 / 822 pass / 1 skip / 0 fail**（新增 `tests/mobile-geometry.test.mjs` 5 项，钉住几何的触屏门：桌面矮窗口只夹顶边 / 触屏矮视口才浮层 / 常规公式不变）；手机窄屏真机工装 5 视口 × 6 相位 = 140 张截图，**must 410/410（红 0）**、target 34/65（红 31 条均为「触控目标 ≥40px」与「实验节未开启按设计回落」等非阻断项）；桌面回归 1440×1000 **must 10/10、target 12/12**。对照图与方案说明见私人仓 `docs/规划-手机窄屏适配.md`。

## 0.21.9 — 2026-11-05
- **修复：结果行的 `verdict` 把「前缀生效了」误判成「没生效」（0.21.5 引入）**。旧判据是「返回的思维链是否以**前缀前 8 字**开头」，但官方前缀续写**只返回续写部分、前缀不会回显** ⇒ 这个条件只有「模型自己复述了前缀」这种巧合才为真：只要开了「收集思考」，实际每一行都被记成 `prefix-absent`。真机实测 `prefix-kept` 从未出现过（隔离实例 7 条：5 `prefix-absent` / 1 `error` / 1 `unknown`；思维链开头明显是接续，却判成没生效）——**比不记更坏**，实验统计会把生效的臂算成没生效。
  - `verdict` 现在**只记事实**：`reasoning-collected`（采集到了思维链正文）取代 `prefix-kept` / `prefix-absent`。「前缀是否被延续」是**语义判断、不是字符串比对**，判断权交给分析脚本。
  - 怎么判断前缀有没有生效：**跨臂对比**（同一提示、有前缀 vs 无前缀，比思维链开头），也就是 `armId` 分桶的用途。脚本该拿哪段文字：`prefix.reasoningLen > 0` ⇒ `reasoningHead`；`prefix.contentLen > 0` ⇒ `textHead`（内容前缀的延续落在正文里）。
  - 面板：新增 `reasoning-collected` 的中英文案；**保留** `prefix-kept` / `prefix-absent` 两个旧文案键（历史结果行里还有这两个值，删了会显示原始英文值），并注明 legacy。
- 回归：`result-row.test.mjs` 两条用例从「断言判定」改为「断言事实」，并把那条**让模型复述前缀**的 fixture 换成真实形态（续写、不回显）；`observability.test.mjs`、`experimental-panel-render.test.mjs`（加了反向断言：每个 verdict 值都必须渲染成人话，不许落回原始值）、`ui-terms.test.mjs` 同步。全量 **818 项 / 817 pass / 1 skip / 0 fail**。
- 说明：这是「删掉一个从未正确工作过的取值」，不是新增能力 —— `prefix-kept` / `prefix-absent` 从来没有命中过正确语义。
- **审查修复（同版本内补）**：结果行开关的说明文案（中英）此前仍宣称「结果行判断得了前缀有没有被延续」—— 与本次新语义直接矛盾（它还是现役 tooltip），已改成「只记事实 + 判定靠跨臂对比」；两处现役注释（`client.js` 的开关块 / `impl.js` 的配置映射）同步。legacy 注释与 README 的「0.21.8 之前」差一位，改为「0.21.9 之前（即 ≤ 0.21.8）」—— 0.21.8 写出的行里恰恰就是这两个旧值。「`startsWith(前缀)` 恒为假」措辞过强（模型复述前缀时会为真），改为「只有复述这种巧合才为真，那不构成前缀被遵守的证据」。新增一条回归断言把说明文案锁住（禁止再出现「结果行判断得了前缀有没有被延续」）。
- **文档：写明「不带 `stream` 字段也算流式」**。代码判据是 `stream === false` 才拒（缺省当流式），但 README 只写了「带 `stream: false` 会被拒绝」，没写缺省行为 —— 而 OpenAI 的默认恰好相反（缺省是非流式），第三方客户端按字面理解会踩空。现在写清了：**为什么故意这么定**（DSH 自己不一定带这个字段，按"缺省即非流式"去拒会把 DSH 自己的流量一起拒掉）、**第三方客户端请显式写 `stream: true`**。行为本身未改（已有三条测试锁定：`false` ⇒ 400、缺省与 `true` ⇒ 不变）。

## 0.21.8 — 2026-11-05
- **新增：日志轮转与上限（8 个写入点统一）**。结果行、代理日志、调试三件套、前缀轮日志以前全是裸 `appendFileSync`、**盘上一个上限都没有**（内存侧早有 5 处上限，盘侧一处都没有 —— 这个不对称就是这次要收的）。现在统一走带大小轮转的写入器：单文件超「单文件上限」就 `file → file.1 → file.2 → …`，只留「保留历史文件数」个历史，新数据继续写原文件名。
  - 默认单文件 **8 MB** × 保留 **3** 个历史 ⇒ 每个日志最多 32 MB；面板可改这两个数，也能看到**代理日志族与结果行族各自的当前占用**（含轮转历史）。
  - 三条硬语义：**只在写之前判断** ⇒ 永远在行边界切换、不写半行（结果行仍「每请求恰好一行」）；**轮转失败一律吞掉并继续追加**（宁可日志长大，也不丢行、不把异常抛进请求路径）；**空文件不轮转** ⇒ 单行超限时不会无限轮转。
  - `readLastResultRow` 兼容轮转：刚轮转完、新文件还空时回退读 `.1`，面板不会闪「没有结果行」。
  - `proxy-raw.log` 是**原始字节流**（不是按行写），其轮转发生在数据块边界 —— 注释与 README 均已写明。
- **实测依据**（决定实现形态，不是拍脑袋）：`appendFileSync` 1.2 KB ≈ **241 µs/次**、`statSync` ≈ **29 µs/次**、**append 成本不随文件大小增长**（24 MB 文件仍 228 µs）。所以：① 轮转解决的是**磁盘增长**、不是速度；② 用**内存字节计数器**（首次 stat 播种、之后只累加）而不是每次写前 stat，省掉那约 12%。
- 规模参考：结果行 ≈ **1.24 KB/请求**（默认开，是唯一「默认就在长」的文件）；代理日志 131 B、content 811 B、dump 73 B（都默认关）。按此推算：默认配置 1 万次请求 ≈ 13 MB。
- 回归：新增 `log-rotation.test.mjs`（18）；`experimental.test.mjs`、`experimental-panel-render.test.mjs`、`ui-terms.test.mjs` 扩充。全量 **815 项 / 814 pass / 1 skip / 0 fail**。
- 明确不做：**不改异步写**。0.24 ms/请求 相对一次模型调用（秒级）不值得引入顺序错乱、进程退出丢尾部、「每请求恰好一行」契约被破这三重风险。

## 0.21.7 — 2026-11-05
- **修复：前缀结果行的「代理 ↔ 会话关联」整条不工作（v0.21.6 回归）**。`resolveTraceForBody` 被定义在 `ctx.inject(['connection'], …)` 的**路由作用域**里，而 `ensureReasoningProxy` 的 `getConfig` 闭包在**外层 apply 作用域**调用它 ⇒ 每次调用都 `ReferenceError`，又被代理侧 `catch {}` 吞掉；结果行 `sessionId/turn/step` 永远 `null`、`routeConfidence` 永远 `none`（面板/分析脚本按 `routeConfidence` 分组会全部落到「未关联」）。修法：把定义移回 apply 作用域（`ensureReasoningProxy` 之前）。
- `llm/stream` 监听改用 `{ global: true, prepend: true }` 注册（与 DSH 自己的 dsh-session-title 同口径），确保在 llm 服务上下文的全局 waterfall 上收到、且在下游构造流之前登记。
- **真机验收（隔离实例 + 真实模型，2026-11-05）**：
  - 结果行拿到真实身份：`sessionId=session-5cea…`、`turn=1/3/4`、`step=1`、`routeConfidence:'content'`（修复前全 null / none）。
  - 面板「本会话路由」三态：切到前缀路由并真实发一轮 ⇒ `data-prefill-lab-session-route="on"`、文案「本会话已走前缀路由 · prefill-think」；切回普通模型再发一轮 ⇒ `off` + 告警文案；芯片 tooltip 同步出现告警（summary store 的 rev 修复也在真机生效）。
  - 清单去重：`catalogMode=history` 发一轮后切回 `each`，第二轮的 `catalogInjected:false`（代理按文本短路，不再重复注入），`prefill.catalogDuplicates=0`。
- 回归：新增源码守卫「`resolveTraceForBody` 必须在 `ctx.inject` 之前」；全量 **787 项 / 786 pass / 1 skip / 0 fail**。

## 0.21.6 — 2026-11-05
- **修复：shim 不再无视客户端的 `stream`（P1-7）**。shim 分支会伪造 SSE 帧序列，非流式客户端拿到的协议是错的（上游即使回 200-JSON 也照样吐 `data: …`）。现在带 `stream: false` 的请求**直接 400 且不打上游**，不再返回协议不匹配的响应。
  - 判据是 `stream === false`（**缺省当流式**）—— DSH 自己不带该字段，写成 `stream !== true` 会误杀全部现有请求。
  - 只在 shim 真的会生效时拦：关掉「流式改写」时是原样转发，非流式客户端本来就能正常工作；空前缀（本轮不加前缀）也不拦。
- **修复：清单在提示词里出现两份（F15）**。根因：`catalogMode=history` 把清单**永久**写进会话日志，切回 `each` 也不撤销，代理又每轮注入一份。两处一起修：
  - **装配出口去重**（`impl.js`）：装配里多于一份清单时只保留**时间序最后一份**（会话历史是追加的，最新在最后；能走到去重说明本轮没有新注入 —— 只有一份都没有时才会注入），并记审计 + 在 `prefill.catalogDuplicates` 里给面板。**永不删除唯一那份** —— 会话没切到前缀路由时，它是模型唯一的工具认知来源。
  - **代理侧同文本短路**（`reasoning-prefix.js`）：短路不再限定 `history` 模式，历史里已有**逐字相同**的清单就不重复注入；工具集变了（文本不同）仍注入新的，否则模型会拿着旧清单调用已不存在的工具。
  - 顺带修正一个认知：DSH 的 wire 投影会重建消息（`{role, content, timestamp}`），`source` **不会**出现在 wire 上 ⇒ 代理侧只能按**文本**比对，`source` 只当「有则更可信」的提示。
- **新增：预设携带全量实验旋钮（P2-10）**。保存预设时服务端快照当时的全部实验旋钮（改写开关 / 清单三旋钮 / 回退链顺序 / 透传 / 调用上限 / 失败阈值 / 清单包含排除 / 忽略失败 / 采样），套用时一起恢复 —— 换机器或换 profile 后能还原出产生某批数据的配置。刻意不含 `port`（机器相关）与 `logging`（调试）。
  - 旧预设（只有 `name/prefix/contentPrefix`）读进来照旧，套用只换前缀、什么都不改。
  - 面板预设列表标出「含 N 项旋钮 / 仅前缀」，并加了一条**漂移告警**测试：`client.js` 的旋钮清单必须与 `impl.js` 的 `PREFIX_PRESET_KNOBS` 逐字一致（不同步就会给用户数错）。
- 回归：新增 `preset-knobs.test.mjs`（11）、`shim-stream.test.mjs`（15）；`experimental-panel-render.test.mjs`、`ui-terms.test.mjs` 扩充。全量 **786 项 / 785 pass / 1 skip / 0 fail**。
- **审查修复**：装配出口去重原来按「第一份 = 最新」保留，但会话历史是**追加**的（最新在最后），且本轮只有在一份都没有时才会注入 ⇒ 旧实现会留下**最旧**的清单、丢掉新清单，与「工具集变了要以新的为准」相反。改为保留时间序最后一份（`keepLatestToolCatalog`），并按时间序重写去重测试（红→绿）。
- 说明：日志轮转仍未做（结果行/代理日志都是同步 `appendFileSync` 且无上限），登记为已知缺口。

## 0.21.5 — 2026-11-05
- **新增：结构化结果行（P0-2）**。每发一次前缀请求就往 `<数据目录>/reasoning-result.jsonl` 追加**恰好一条** JSON（默认开、路径可配、显式 `false` 可持久关），跑完一批请求不用再人工逐条开会话日志比对。
  - 关键字段：`requestId`（去重主键）、`variant` + `attempts[]`（最终生效变体 / 本次实际尝试序列，含每次上游状态码）、`sessionId/turn/step` + `routeConfidence`、`armId/runId`、`catalogBytes/catalogMode`（清单是实验因子）、`sampling`（**发给上游**的值）、`prefix/usage/ms/firstDeltaMs`、`verdict`、`autoDisabled`。
  - **一行性**：写盘挂在 transport 的 `finally` + `wrote` 守卫上，与早退分支数量解耦 —— 修掉「一次全失败落 3 行」的重复计数。旧 `record()` / audit 语义一字未动。
  - `verdict` 靠对比返回的思维链开头与前缀来判断前缀有没有被延续；**默认不收集思维链 ⇒ `unknown`**（绝不谎报 `no-reasoning`），要判得准得开「收集思考」。
  - 隐私：默认带模型输出的头 80 / 尾 40 字（`textHead`/`textTail`），可关。
- **新增：代理 ↔ 会话关联通道（P0-1 配套）**。代理与插件同进程，但代理只拿到 HTTP 请求体、拿不到会话身份；确定性注入已证不可行（`llm/stream` 是只读观测点、出站头是 settings 级静态值、`agent/request` 的返回值里没有头字段）。改为在 `llm/stream` 登记末条消息指纹，代理**唯一命中才认领**，认不出就 `null` + `routeConfidence:'none'`，绝不猜。
- **新增：按 `armId` 分桶（P0-3）**。`stats.arms`（上限 32、深拷贝、reset 清空）+ 结果行按 `armId/runId` **发起时快照**落盘（不随后续改配置变化）；面板可填臂名。
- **新增：采样参数覆盖（P1-5）**。面板可设 temperature / top_p / seed，**留空 = 不干预**（不是 0，0 是合法温度）；覆盖对**所有变体**统一生效（透传臂此时重新序列化），缺省则零变化。面板与结果行都只记「发给上游的值」——上游是否尊重 `seed` 未验证。
- **新增：面板显示最近一条结果行**（只回 6 个字段，正文片段不上行）。
- 面板：会话路由改三态显式展示（已走 / 没走 / 还没发过消息），补上「已走前缀路由」的正面态。
- **审查修复（叠在 #54 的审查提交之上）**：
  - `verdict` 在「只配内容前缀（`reasoningPrefix` 为空）」时不再拿空探针比出 `prefix-absent`，改为 `unknown` —— 内容前缀的延续落在正文里，用 reasoning 开头根本无从判断。
  - 非 shim 透传路径的 `textHead`/`textTail` 改为从 JSON / SSE 响应里抽模型正文（`extractResponseText`），不再把整段原始 JSON / SSE 帧当「正文片段」写进结果行。
  - `latestStepBySession` 淘汰改为 delete+set，按最近一步真正 LRU（与 `latestRouteBySession` 同口径）。
- 回归：新增 `result-row.test.mjs`（32）/ `sampling.test.mjs`（8）；`observability.test.mjs`、`experimental.test.mjs`、`experimental-panel-render.test.mjs`、`ui-terms.test.mjs` 扩充。全量 **756 项 / 755 pass / 1 skip / 0 fail**。
- 说明：`purpose` 未纳入结果行 —— 核验后确认 DSH 的请求对象里没有这个字段（三个包全库 0 命中），不落死列。
- 未做（下一批）：`catalogMode` 历史污染、shim 的 `stream` 语义、预设全量旋钮。

## 0.21.4 — 2026-11-04
- **修复：前缀实验「以为在跑、其实在对照组」无法被发现（P0-1）**。根因：`prefill.ready` 只看「实验已配置 + 代理在跑 + 路由写进了配置」，**不看本会话实际用的 provider**，所以模型选择器没切上时面板依旧全绿，A/B 会拿到完全错误的结论。
  - 新增 `sessionRoute`（三态）→ `POST /api/dsh-prefill/summary` **顶层** + `experimental/status` 的 `prefill` 里，形状 `{ provider, model, matchesPrefix, at }`；`null` = 本会话还没发过请求 = **未知**（客户端拿到 null 不告警，绝不退化成 `false`）。
  - 数据源是 `session/event` 的 `request/header` → `data.header.config`，与 DSH 自己的 `modelSelection` 投影同源；只记内存、按最近一次请求淘汰（上限 200 会话）。
  - 胶囊弹窗实验面板新增「本会话路由」三态行（已走前缀路由 / 没走 / 还没发过消息）；`matchesPrefix === false` 时才告警，未知态只说明、不告警。芯片 tooltip 同一口径（中英双语）。
  - `prefill.ready` 语义**不变**：`ready` 是「实验能力就绪」，`sessionRoute` 是「本会话有没有真的在跑」；合并会把「没在用」误报成「坏了」。
  - **修复：客户端 summary store 的 `rev` 快路径会吞掉 `sessionRoute`（以及 `running` / `snapshots` 等内存字段）的变化**。`rev` 只代表 state.json 没变，而切路由 / 会话开跑都不写 state ⇒ 芯片上的路由告警一直停在旧状态，直到某次无关的 state 写入。现在先比内容指纹、不再用 rev 短路；`summary-store.test.mjs` 补回归（同 rev、`sessionRoute` null→true / true→false 都要 emit）。
- **修复：代理日志「打开过就关不掉」**。`sanitizeUi` 只放行 `logging.enabled === true`，面板提交的 `false` 被丢弃、盘上旧值留下 ⇒ 显式 `false` 现在能落盘（读侧缺省仍是关，默认行为零变化）。
- **修复：自动停用静默掐断实验（P1-8）**。新增 `reasoning.autoDisabledAt`（面板显式通知「实验已被自动停用」）与 `ignoreFailures`（实验模式，面板「忽略失败」）⇒ 批量实验不再跑一半被自动停用。停用仍会删 provider 路由，README 已写清会话会报 `NO_ADAPTER`。
- **修复：面板「上次请求形态」停在旧值（F7）**。代理两条早退路径（透传兜底被上游拒绝 / 全部变体失败）补 `markRequest`，此前 `stats.lastRequest` 会一直显示更早一次成功请求的形状。
- **修复：前缀轮日志缺 `step`（P2-11）**。`prefix-log.jsonl` 每条补 `step`，与代理日志按 `sessionId + turn + step` 对得上；旧行缺键按「未知」处理，不做回填。
- **文档**：公开 README 新增「思考前缀（实验，默认关）」章节（六件必须先知道的事 + 排查表）；`实测记录` README 新增「前缀臂为什么必须跨会话串行」（per-session 前缀会串台、奇偶轮有残留效应 ⇒ 跨会话串行 + armId 分桶）。面板文案补「切了不一定生效，要回头校验」。
- 回归：新增 `observability.test.mjs`（sessionRoute 三态 / `request/header` 事件形状 / `prefixTurnEntry`）；`reasoning-prefix.test.mjs` 补两条 F7 早退用例；`summary-store.test.mjs` 补「同 rev、sessionRoute 变化也要 emit」回归；`experimental-panel-render.test.mjs` 补三态行；`experimental.test.mjs` 的日志开关断言与 `summary-store.test.mjs` 的 rev 断言按新语义更新。全量 **697 项 / 696 pass / 1 skip / 0 fail**。
- 未做（下一批）：结构化结果行、按 `armId` 分桶、代理↔会话关联通道（`llm/stream` + 内容指纹）、`catalogMode` 历史污染、shim 的 `stream` 语义。

## 0.21.3 — 2026-11-04
- **修复：每轮注入静默失效（面板显示「开」，实际一轮都不注入）**。根因：0.21.x 的 `everyTurnFor()` 要求 `state.everyTurn[会话].enabled === true`，而旧预设只写 `mode/text`、没写 `enabled`；套用后被静默跳过，但 `enabled.js everyTurnOn` / 面板开关（缺省算开）仍显示「开」。
- 修法（三处同语义，缺 `enabled` 一律算开，显式 `false` 才关）：
  - `gate.js everyTurnFor()`：`enabled === false` 才返回 undefined；
  - `impl.js sanitizeEveryTurn()`：保存 / 导入预设时缺 `enabled` 自动补 `true`（不再整格丢弃）；
  - `impl.js normalizeState()`：读状态时把「有内容且没显式关」的旧条目补成 `enabled: true`（显式 false、空条目不碰），旧状态 / 旧预设升级后立即恢复注入。
  - 面板会话总览的「每轮注入」同步改为 `enabled !== false`，避免显示与注入口径不一致。
- 回归：`enabled.test.mjs` 新增缺 `enabled` / 显式 false / 空条目三类；全量 **673 项 / 672 pass / 1 skip / 0 fail**。
- 说明：不需要再手工给 13 个预设补 `enabled`（数据已补的保持原样也不受影响）。

## 0.21.2 — 2026-11-03
- **套预设/写状态的冷读优化：每会话最后轮数落盘 sidecar + 启动空闲预热**。
  - 新增 `<数据目录>/last-turn.json`（sessionId → { last, mtimeMs, size }，上限 300 条）。`stampLastTurn` 先查 sidecar：日志的 **mtime + size** 与记录一致就直接返回，不再 zstd 解压整份会话日志；不一致才回退读日志并回写。进程重启 / 换实例后也直接命中（不再有「冷缓存第一次套预设 1.7s」）。
  - 写入时机：① 慢路径算出轮数时回写；② `session/event` 的 `turn/end` 尽力回写（带当时日志 stat；日志还在追加导致 mtime 变化时校验自动失效，最坏多读一次，不会给错轮数）。
  - 启动 5s 后空闲预热 `state.everyTurn` 里各会话（每 120ms 一个，`unref` 定时器），把冷读挪到空闲期。
  - 新增纯函数 `lastTurnCacheHit(entry, stat)` 供单测与复用。
- 单测：新增 sidecar 落盘（含 stat 校验凭据）与 mtime/size 失效判定；总计 **672 项 / 671 pass / 1 skip / 0 fail**。
- 附：本版同时把派生仓 `dsh-prefill-ui` 的 v0.21.0（summary 数据层 + 视觉重构 v1）与 v0.21.1（toast 贴边修复）fast-forward 合入上游 main（670 项测试全绿）。

## 0.21.1 — 2026-11-03
- **修复：卡片里的 toast 气泡被卡片左边界截断**。根因：`toastPlace()` 只按「触发控件右沿距卡片右边界」算 `right`，左栏开关（距右侧 ~1100px）触发时 toast 从卡片左边界外开始排，长文案（如「已停用（内容保留），从下一条消息起生效」）左边被裁掉。
- 修法：`toastPlace()` 改为**按触发点半区选贴边方向**——卡片左半 ⇒ 从左边起排（`side:'left'` + `left`），右半 ⇒ 从右边起排；另一侧留 8px 兜底、容器 `display:flex` + 内层 `flexShrink:1/minWidth:0`，长文案只会 ellipsis 不再越界。新增 `data-prefill-toast-side` 钩子。
- 验证：真机 1440/780 两种宽度下左栏开关触发的 toast 完整落在卡片内（780：toast x 351–599 / 卡片 135–695，`clipped:false`）；状态 popover / 预设菜单 / 更多菜单在 1440 与 780 均未越界；新增 `toastPlace` 左半区/右半区/旧调用方（无 left）三类单测，全量 670 项 / 669 pass / 1 skip / 0 fail。

## 0.21.0 — 2026-11-03 · 界面/流畅度重构 v1（派生仓 dsh-prefill-ui）
- **数据层：整份 1.28 MB state × 3 个常驻轮询 → 一个轻量 summary 轮询**。新增 `POST /api/dsh-prefill/summary`（单会话 825–900 B、全局 616 B；只读、不 patchState/reprimeAll，只算目标会话的 sandbox/persona/tools 切片）；`/packs` 的 `every-turn-status` 从 1.28 MB 瘦到 152 B；`state`/`packs` 写响应附带当前会话 summary。
- **客户端 `summaryStore`**：模块级单例 + `React.useSyncExternalStore`；全页唯一轮询（卡片开 3 s / 关 5 s）；单飞 + 15 s `AbortController` 超时 + 失败退避 2.5→5→10→20→30 s + `document.hidden` 暂停；`rev` 未变不 emit；写响应直接喂 store 免二次拉取；无订阅者时清定时器。
- **迁移**：输入框芯片（`PrefillToggle`）、纯净芯片（`GateToggle`）、顶栏徽标（`SessionModeBadge`）删除各自的 `/state` 轮询，改订阅 summary；`PrefillDock` 的 `/state` 加 `cardOpen` 条件（关闭即停）+ 5 s、`every-turn-status` 收敛为「卡片打开 + 每轮注入开启」15 s；其余 poller 统一 `postJsonWithTimeout`。
- **实测（3097 vs 3099 同条件）**：卡片关 30 s —— `/state` 34 次 / 51.66 MB decoded → **0 次 / 7 次 summary（5.88 KB）**；卡片开 30 s —— 51.67 MB → **6.79 MB**（其中一次打开时 `/state` 1.12 MB ×6）；弱网 1 Mbps/200 ms 套预设写完成 1659 ms → **660 ms**。
- **视觉层 v1**：卡片头部三区（预设+保存｜1 个状态胶囊 + popover｜⋯/pin/收起/关闭），可点控件 12 → 7；芯片 8 分类彩点 → 1 语义点 + `已配置 N/8`（钉住标记同口径）；左栏开关统一语义色、分类色只留 3px 色条、副文本加内容状态点；设置页 TOC 8 项（补 default-sandbox）+ sticky + scroll-spy + aria-current，顶部 4 个 KPI。
- **语义修复**：`收起` 改为缩成标记（不再等同关闭）；顶栏徽标用 `turns || materialized` 判已开跑（不再把 17 轮会话误报「写入历史」）；观察档不再显示「拦 N」；沙盒开关关闭时 inject 节只渲染停用说明；术语统一（在册→运行中/未载入、首轮未发→首轮未发送、沙盒→拦截 等）。
- **测试**：新增 `summary-route` 12 项、`summary-store` 14 项、`ui-*` 36 项；更新 4 个受影响的旧用例（语义不变）。全量 **663 项 / 662 pass / 1 skip / 0 fail**。

## 0.20.9 — 2026-11-03
- **修复：套用本地预设 / 写状态慢（1.4–1.7s）**。根因：`stampEveryTurn` 对**整张 `everyTurn` 表**逐条调 `stampLastTurn`（客户端 `put()` 会把表里所有会话原样带回来，用户状态里有 26 个）；不在册的会话要 **zstd 解压 + 解析整份会话日志**，其中最大的一个历史会话解析耗时 ~1.3s，于是每次写状态都卡 1.3–1.5s，套预设总耗时 1.6–1.7s。
- 修法：`stampLastTurn` 按会话日志 **mtime + size 缓存最后一轮**（上限 300 条，日志没变直接复用；日志一变自动失效）。
- 实测（同一份真实状态，26 个 everyTurn 会话）：冷缓存第一次套预设 **1736ms**（仍要读一次大日志），**第二次起 232ms**；写状态本身只占 ~18ms（mirror 2 / stringify 5 / writeFile 7 / 回读 15），reprime ~5ms、预热 ~35ms、envelope ~6ms。
- 备注：首次套用若表里含超大历史会话且该会话不在册，仍会读一次日志；之后走缓存。进一步优化可把「每会话最后轮数」落成 sidecar，但本轮先做缓存（改动小、语义不变）。

## 0.20.8 — 2026-11-03
- **思考前缀：静默丢弃 / 截断当成功 / 挂死 / 自己把自己关掉 —— 四类 P0 + 三条 P1 修复**（审查报告：`.review/rp-v020/consolidated.md`）：
  - **P0 上游分帧假设过窄（静默丢整段回复）**：shim 只按 `\n\n` 切 SSE 帧、且不看 content-type。上游用 **CRLF** 分帧（SSE 规范允许）时帧永远切不开，尾帧整段 `JSON.parse` 失败被吞 —— 客户端只收到 `finish_reason:"stop"` + `[DONE]`，正文 / 思维链 / 工具调用全丢，还记 `ok`。现在：切分前把 `\r\n` 归一成 `\n`；**非 SSE 的 200**（网关 200-JSON / 忽略 `stream:true`）整段读进来按同一口径转成 SSE；另加「收到过帧却零增量」的 `no-delta` 审计。
  - **P0 实验页渲染崩溃**：`stats` 为 null（总开关开着但实验未启用）或 `stats.lastRequest` 为 null（启用后还没请求过 / 统计清零后）时直接解引用 → TypeError。预览段改用 `lastRequest` 守卫。
  - **P0 `shim` / `textualize` 保存后被白名单静默丢弃**：路由收下、写盘时 `sanitizeUi` 没有这两个键 ⇒ 复选框回弹、代理永远按 `true` 跑（正是 docs §5 那条坑）。白名单放行两个布尔键。
  - **P0 「成功透传」被算成连续失败 ⇒ 实验自己关掉自己**：`onOutcome` 里 `variant === 'passthrough'` 一律记失败，而「清空本轮填装」（`enabled:false`）、触发标记未命中、非 chat 请求走的都是透传 —— 一轮 3 次请求就写 `enabled:false` + 删 `llm-pi-ai` 路由 + 停代理，当前轮后续 step 直接失效且无原因。代理侧把透传拆成三态：`skipped`（用户主动跳过）/ `ignored`（本轮本就不该加前缀）/ `passthrough`（前缀被上游拒绝）—— 只有最后一种算失败。
  - **P1 请求体没读完就断开** ⇒ `for await (req)` 抛 `aborted`，漏成 unhandledRejection（Node 默认终止进程）。就地 try/catch 收口。
  - **P1 shim 路径上游中途断流** ⇒ 原来只 `res.end()`：没有 `finish_reason`、没有 `[DONE]`，parser 缓冲的文本与工具调用全丢，还记成功。现在补完整收尾（`closeStream`）并记 `stream-error` + `ok:false`。
  - **P1 非 shim 透传上游中途断流** ⇒ `reader.on('error', resolve)` 不结束响应，客户端**挂死**且记成功。现在 `res.destroy()` + 记失败。
- 回归测试（全部是真行为，不是源码正则）：CRLF 分帧 / 非 SSE 200 / shim 断流 / 透传断流 / 请求体中途断开 / 透传三态、`shim`+`textualize` 往返、实验页四种 stats 形态真渲染。
- 单测：**599 项 / 598 通过 / 1 跳过 / 0 失败**（0.20.7 为 588 / 587 / 1）。
## 0.20.7 — 2026-11-03
- **P1 收尾（四块）**：
  - **回退链控制**：`fallbackOrder` = 默认（按 catalogRole 偏好）/ `system-first` / `user-first`；`allowPassthrough` 关掉后只试前缀版本（本轮没前缀版本时仍兜底透传）。
  - **清单包含 / 排除**：`catalogInclude` / `catalogExclude`（工具名，大小写不敏感；include 非空时只留名单内）。实测 include=read + exclude=bash ⇒ 清单 6.6KB → **269 B**。
  - **前缀库升级**：预设可带 `match` 触发标记（套用一并写入）；新增导出 / 导入（面板按钮，JSON 文件，同名覆盖）；前缀支持**模板变量** `{{date}}` / `{{time}}` / `{{model}}` / `{{provider}}`，发请求前展开，认不出的原样保留。
  - **调试 env 收编**：`DUMP` / `RAW` / `CONTENT` 三份调试文件也走 state（面板勾选，默认写 `<数据目录>/proxy-*.log`；环境变量仅兜底）。
- 实测：`variant=user`（user-first 生效）、预览里前缀显示「模型=deepseek-flash 先想：」、日志与 dump 各落盘 1 行。
- 单测：模板变量 / 回退链与 passthrough 关闭 / sanitize P1 字段；总计 588 项。

## 0.20.6 — 2026-11-03
- **P0 收尾（诊断面板补完）**：
  - **审计详情**：代理审计记录补上「工具调用名 + 参数摘要」（`callsDetail`，最多 8 条，参数截 160 字）、每次请求的 token / 缓存命中（`usage`）；面板每条审计展开显示调用与用量，`upstream-error` 的错误正文也直接展示（原来只记不显）。
  - **前缀轮计数**：「前缀轮」pill（total 不受日志环形上限影响；status 里 `turns: { total, session }`）。
  - **请求形态预览**：新增「清单前 8 行」与「前缀消息原文（思考 / 内容）」两块（原来只有长度数字）。
  - **代理 JSONL 日志**：日志开关 + 路径搬进 state（面板可勾选、可改路径、可复制路径），显示是否已落盘与文件大小；代理按 `getConfig().logging` 每请求写一行（含 callsDetail / usage / 首块 / 耗时）。原来只能靠 `DSH_PREFILL_SPIKE_*` 环境变量。
- 实测：一轮 read 调用在面板审计里显示 `调用：read({"file_path":"PLAN.md"})` + `tokens 4004 / 缓存命中 3840`；日志文件落盘 3 行，字段与面板一致。
- 单测：`sanitizeUi` 日志开关/路径白名单；总计 584 项。

## 0.20.5 — 2026-11-03
- **工具清单三个可选项（实验面板）**：
  - `catalogMode`：`each` = 每轮由代理注入（默认）；`history` = 插件往**会话历史**注入一次，工具集不变就不重复注入，工具集变了 / 上下文压缩把它挤掉后才补一条。代理侧检测历史里已有清单（固定标记）就不再每轮注入；注入失败自动回退每轮注入兜底。
  - `catalogDetail`：`full` 完整 / `brief` 描述 60 字 + 仅参数名 / `names` 仅工具名 —— brief 实测清单从 6.6KB 降到 2.1KB。
  - `catalogPosition`：`head` 插在开头 system 段后（默认，缓存友好）/ `tail` 紧贴前缀消息（老行为）。
- **history 模式实测**（3 轮 4 请求）：会话里只有 **1 条**清单消息（source=prefill/tool-catalog + catalogHash），UI 正文里完全不出现清单；最后一轮缓存命中 **98.5%**（14208/14418），工具调用（read）正常。
- 注入机制：pre-step 里把清单作为 `source.kind='prefill', prefill='tool-catalog'` 的 user 消息插进本轮消息（DSH 会写进会话日志、模型可见，但不按普通用户消息渲染）；按 `catalogHash` 判断是否已注入，hash 变/历史里没有才补。
- 单测：`buildToolCatalog` 三档详略、`hasToolCatalogMessage` 标记检测、`sanitizeUi` 三个口径校验。

## 0.20.4 — 2026-11-03
- **P0 补全（诊断面板）**：
  - 缓存 / token 统计：代理从上游 usage 抽 `prompt_tokens` / `completion_tokens` / `prompt_cache_hit_tokens` / `prompt_cache_miss_tokens`（兼容 DeepSeek、OpenAI `cached_tokens`、Anthropic `cache_read_input_tokens` 三种口径，流式 shim 与非流式透传都读），累计进 stats，面板显示「缓存命中 %」与输入 / 输出 token。
  - 首块延迟 **p95**（最近 100 个样本）；「上次请求」预览：消息数 / 原本 tools 数 / 清单字节 / 前后缀长度 / 最终变体。
  - 上游**连通性测试**（TLS + HEAD，不碰 key）：面板按钮显示「上游可达 110 ms」或失败原因。
  - **导出 JSONL**：前缀日志 + 审计 + 统计一键下载（`/experimental/export`，ndjson）。
- **缓存回归修复（重要）**：工具清单原来插在**末尾**（prefix 消息前），每轮会被后面增长的历史顶开、永远不被复用 —— 实测缓存命中率只有 ~51%；把清单改插到**开头 system 段之后**，作为稳定前缀被缓存，第 2 轮起实测 **95–96%**（第 1 轮 35% 属首次请求，正常）。历史本身没被改，之前以为的「缓存掉了」其实是这笔尾部注入的账。
- 单测：`parseUsage` 三种口径；清单位置用例更新 + 新增「有 system 段时清单不顶到最前面」。

## 0.20.3 — 2026-11-03
- **前缀预设（独立）**：`state.reasoningPrefixPresets = [{ name, prefix, contentPrefix }]`（`sanitizePrefixPresets`：名字必填 / 去重 / 60 字 / 每项 2000 字 / 最多 30 条）。实验页可保存 / 套用 / 删除，套用只改前缀不动路由；先独立存，之后整体预设要接时直接读这张表。
- **前缀日志（逐轮）**：每轮第一步记一条快照（会话 / 轮号 / 时间 / 思考前缀 / 内容前缀 / 是否被跳过），内存环形 200 条 + 追加落盘 `<DATA_DIR>/prefix-log.jsonl`（不塞进 state，避免每请求写 900KB）。实验页新增「前缀日志」区：**大字、等宽**显示，按轮分块（第 N 轮 + 时间），思考前缀 / 内容前缀分色；另有一块「本轮（即将发出）」读当前配置，和「已发出」区分，方便每轮微调。
- **本轮填装状态 + 清空**：实验页显示「已填装 / 未填装 / 已排队跳过 / 本轮跳过中」；「清空本轮填装」= 让**下一轮整轮**跳过前缀（多步工具轮也不加），轮结束自动复位；日志里这一轮标 `skipped`。新路由 `/experimental/{presets,skip}`，status 支持 `sessionId` 按会话过滤日志 / 跳过状态。
- 单测：`sanitizePrefixPresets`（必填 / 去重 / 截断 / 上限）。

## 0.20.2 — 2026-11-03
- **实验性功能总开关 + 胶囊弹窗里的「实验」诊断面板**（P0 诊断 / P1 参数可调的第一步）：
  - 左侧页「实验」区新增总开关（`state.ui.experimental`，默认关）：关着时思考前缀卡片只留开关与提示，所有实验按钮不可用；`/reasoning/enable` 直接拒绝（"实验性功能未开启"）；启动时也不会复活之前启用的代理 / 路由。关开关会顺带停用正在跑的思考前缀（代理关掉、路由删掉）。
  - 胶囊弹窗（预填装芯片打开的卡片）新增一页「实验」：只在总开关开着时出现（关掉即从左侧导航消失）。里面是 **统计 + 暴露参数 + 路由**：
    - 统计：本地代理累计的请求 / 成功 / 失败 / 工具调用次数 / 平均首块延迟 / 平均耗时 / 回退分布（`system` / `user` / `passthrough` 各多少次），可「清零统计」；代理没起来时显示「没有数据」而不是 0。
    - 暴露参数（原来硬编码 / 只在代码里的）：代理端口、**思考前缀**、**内容前缀（contentPrefix）**、模型路由名、模型 id、触发标记、清单伪装（system / user）、流式改写开关、工具历史文本化开关、**一次最多工具调用**（原死写的 8）、**连续失败自动停用阈值**（原死写的 3）。保存后立即生效：改端口会重启代理（端口回退照旧），改路由名 / 模型 id 会重建 pi-ai 路由。
    - 内容前缀（v0.20.2 补）：`injectReasoningPrefix` 一直都支持 `contentPrefix`（写进 assistant 前缀消息的 `content`），本版把它接到状态 `state.ui.reasoningPrefix.contentPrefix`、左侧页思考前缀卡片（第二个输入框）、实验面板（第二个 textarea）与 `/experimental/config`；可以只给内容前缀（思考前缀留空）——只要两者至少一个非空就注入。面板注明官方只返回「续写部分」：前缀本身不会出现在回复里。
    - 路由 + 审计 + 复制 / 展开 JSON + 「修复路由」。
  - 新路由：`/api/dsh-prefill/experimental/{status,toggle,config,stats/reset}`；`state.ui` 白名单新增 `experimental` 与两个新参数（带范围校验）。代理新增累计 `stats()` / `resetStats()`（深拷贝、可清零）。
  - 单测：`tests/experimental.test.mjs`（状态白名单 / 参数范围 / 统计计数与清零 / 上游失败计数）；`tests/settings-pane-render.test.mjs` 加总开关与门禁、实验页路由状态；harness 补 4 条新路由；既有用例按「实验性功能开着」补 `ui.experimental`。

## 0.20.1 — 2026-11-03
- **思考前缀实验：模型路由不再「静默消失 / 静默失效」**（用户反馈：模型选择不生效、找不到插件创建的特殊模型配置）。根因三条：① 实验未启用时启动流程会删掉上次创建的 `prefill-think` 路由，面板只字不提；② 代理端口（默认 46321）被其它实例 / 残留进程占用时 `listen` 失败，但启用仍返回成功、路由照样写出去 —— 模型选择指向死端口，表现就是「选了没用」；③ 面板从不检查 `applied`，路由写失败也不报错。
  - 代理 `listen` 支持端口回退：被占用时顺序向后找空位（最多 16 个），把实际端口写回 `state.ui.reasoningPrefix.port` 并用它重建路由 `baseURL`。
  - `applyReasoningState` 改为返回结构化结果：代理起不来就不写路由（并清掉残留），路由写失败把原因带回来；`/reasoning/status` 新增 `route`（`providerId` / `modelId` / 显示名 / `baseURL` / `port` / `inConfig`）、`proxyError`、`applied`。
  - 面板新增「模型路由」一行：已写入 / 未写入 / 写入失败 + 实际 provider/model + 模型选择器里显示的名字；代理没跑、配置里没有路由时给警告；新增「修复路由」按钮（重起代理并重写路由，不动前缀）；`applied.ok=false` 时冒错误 pill 并带服务端原因，不再假装成功。
  - 新路由 `POST /api/dsh-prefill/reasoning/repair`；单测：`tests/reasoning-prefix.test.mjs` 加端口回退（占住端口后仍能绑到空位且请求可达），`tests/settings-pane-render.test.mjs` 加路由状态 / 修复按钮 / `applied.ok=false` 错误 pill；`tests/settings-harness.mjs` 补 `REASONING_REPAIR_ROUTE`。

## 0.20.0 — 2026-11-03
- **左侧栏「预填装」页 8 处修复（公开 issue #45 PR A）**：「改默认 ↗」在页面未挂载时也能滚到对应小节；默认每轮注入的未保存草稿不再被状态广播 / 同页其它写入冲掉（新增「放弃修改」）；动效档位连点不再抛错；库删除 / 恢复默认的两步确认不再被旧定时器提前解除；没有在册会话时库按下拉框显示的会话加载；「生效会话」不再多出一行 `*`；「只注入前 N 轮」未填 N 时禁止保存；复制 id 等剪贴板结果再提示、库加载失败走错误 pill、思考前缀「刷新状态」有 busy 态与完成提示。单测 `tests/sidebar-bugs.test.mjs`。
- **左侧栏「预填装」默认值模型（公开 issue #45 第 9–11 条，PR B）**：
  - 工作台类默认：左侧栏保存「新会话默认 · 每轮注入」时在已有 `everyTurn['*']` 上改，`bench` / `benchTowers` / `seam` 不再丢；默认来自工作台时文本区只读（文本由工作台编译），保存只改开关 / 注入方式 / 轮数，另有「改成纯文本默认」显式丢掉工作台；`auto` 方式保存时不再被降成 `always`。卡片每轮注入区加回「设为新会话默认」（两步确认）：把本会话条目（含工作台）复制到 `'*'`，语义照 0.18.2「新会话默认也开启」（`enabled` 恒 true，去掉 `seam` / `firstOnce` / `since` / `auto.override`）。
  - 总览：每轮注入 / 沙盒标出「默认」（跟随 `'*'`）与「本会话」；「已设 / 未设」改为「开 / 关」，「开」与闸门同口径（本会话 ?? `'*'`、enabled、左栏开关、有文本）。默认两节与总览的说明写清「作用于所有没单独设置的会话（含旧会话）」。卡片只读行改为「新会话默认（所有没单独设置的会话）：开 / 关」。
  - 严格档：`'*'` 不提供严格档（它会让所有会话被接管，见 PR 说明）；状态里手写了 `'*'` strict 时左侧栏如实提示，卡片只读行不再把它显示成「观察」。
  - 单测 `tests/sidebar-defaults.test.mjs`（12 项，改前 12 项全失败）；`tests/settings-harness.mjs` 带上 `everyTurnSwitchOn`；`tests/motion-dialog.test.mjs` 的确认按钮清单加一项。
- **左侧栏「预填装」页：操作与反馈（公开 issue #45 第 12–16 条，PR C）**
  - 就地反馈：每节写入成功在该节标题旁冒「✓ 已保存」，约 2.4 秒后淡出；失败的错误 pill 也在该节标题旁，op 写到具体哪一项（如「新会话默认 · 沙盒档位」「库 · 删除预设「X」」），点开才看详情。页顶常驻的「已保存」行和页顶 pill 去掉。
  - 新会话默认 · 每轮注入：草稿和服务端不同时标题旁显示「未保存」，并给「放弃修改」。
  - 「把全局开关恢复默认」挪进开发者折叠区（它只重置探针 / 生效会话 / 放行来源 / 工具）。
  - 思考前缀：忙碌 / 失败并入 busy(key) + 错误 pill（去掉自带的 busy / 错误行）；STATE_EVENT 时也刷新状态；「保存并启用」两步确认，已启用时按钮改为「保存前缀」（一下就存）；「刷新状态」有「已刷新」反馈。代理逻辑没改。
  - 总览：在册优先，再按会话最近更新时间（uiWorkspace 快照的 `updatedAt`）、标题排；会话多于 8 个时给过滤框（按标题 / id）。库的工作区下拉显示会话标题（+ cwd），同一 cwd 只列一次；「导入…」改成真按钮（键盘可达）触发隐藏的 file input。
  - 单测 `tests/settings-feedback.test.mjs`（15 项）；`tests/settings-harness.mjs` 加 `SectionSaved` 桩与 `summaryOf` 注入。
- **左侧栏「预填装」页：布局、小节目录与文案（Refs #45 PR D）**：内容列与宿主「插件」页同一版心（左右 clamp(24px,4vw,48px)、最宽 960px 居中）；页顶加小节目录（总览 / 新会话默认 / 库 / 偏好 / 实验 / 开发者）；页头两段说明合成一段，排查说明只在开发者区展开时显示；「运行状态」JSON 默认收起并加「复制 JSON」；总览行改为标题 + 灰色短 id、按状态区分 pill 颜色、预设显示人话名、每轮注入显示 开 / 关；已隐藏的内置显示名字；「改回跟随系统」画成动作按钮；N 输入框限宽加标签；卡片只读行改为「新会话默认：开 · 在左侧栏改」；英文页头新文案、半角冒号、单数 tool、来源包名用译文；库在状态广播后去抖 300ms 再重拉。单测 `tests/settings-visual.test.mjs`。
- **被开发者选项干预的会话在输入框常驻小标**：勾进「生效会话」且至少一个开发者开关为 true 时，「预填装」芯片旁显示「开发者选项」小标（tooltip 列出生效项）；取消勾选 / 关开关后自动消失；有「待下一轮生效的重挂」时让位给原来的 Q9 角标。单测 `tests/dev-badge.test.mjs`。

## 0.19.0 — 2026-11-02
- **左侧栏「预填装」升级为完整设置页（公开 issue #44 的 PR1–PR4，作者 @dymk1ex1xz；移植进私人主干后随本版发布）**：页面结构改为 总览 → 新会话默认（每轮注入 / 会话沙盒）→ 库（预设 / 角色卡 / 积木 / 塔）→ 偏好 → 开发者折叠。
  - 总览：按会话列出预设 / 沙盒 / 每轮注入 / 待发与在册状态，带「打开（切会话并弹卡片）」「复制 id」；在册会话排前，行内先显示会话标题、id 作副行。
  - 新会话默认：每轮注入与沙盒档位/来源包默认放行都可以在页面上改；卡片里对应区域改为只读并提示「在左侧栏改」。
  - 库：预设 / 角色卡 / 自定义积木·塔的管理搬到这里，卡片只留「套用 / 存为」。
  - 偏好：动效档位、「不再提示」重置；开发者选项默认折叠（探针开关 / 放行来源与工具 / 运行状态 / 生效会话）。
  - 页面根自己滚动（宿主主区 `overflow:hidden`，内容长时之前整块被裁掉）；单测新增 `tests/settings-harness.mjs` 与 `tests/settings-pane-render.test.mjs`。
- **实验：思考前缀（DeepSeek Chat Prefix Completion，Beta）**：新会话默认/每轮都以前缀开头，并保留工具调用循环。
  - 启用后插件起本地代理并自动写入一个 pi-ai 模型路由「DeepSeek Flash（思考前缀）」；到模型选择器切换即可，关掉实验会删路由、停代理。
  - 请求处理：去掉 `tools`、把 tool 历史文本化、注入工具清单（由插件从 registry schema 自动生成）、末尾加 assistant 前缀消息；清单默认伪装为 `role: system`，被拒时降级为 `<system-reminder>` 包装的 user 消息，再不行回退原始请求。
  - 响应处理：把模型输出的 DSML 文本调用流式改写成结构化 `tool_calls`（文本增量直发、只在出现起始标记时缓冲），坏标记容错、调用名校验/去重/上限 8 个，usage 透传。
  - 审计：代理保留最近 50 条事件（`/api/dsh-prefill/reasoning/status` 可读）；连续 3 次失败自动停用并记录。
  - 左侧页新增「实验 · 思考前缀」卡片：状态（代理端口 / 清单工具数 / 连续失败 / 密钥就绪）、前缀编辑、保存并启用 / 停用 / 刷新。

## 0.18.2 — 2026-11-02
- **会话沙盒受控档放行 DSH 核心消息来源（公开 issue #40 / PR #41）**：`skill-invocation`（用户 `/技能名` 调用技能时追加的技能正文）、`ptc-mode`（PTC 模式下带图片的工具结果）、`cordis-host-runner`（Cordis 插件激活 / 运行失败回报）、`webhook`（webhook 会话开场指令）加进「DSH 核心 · 运行时上下文」包（`sandbox-packs.js` 头注释补 0.2.1-rc.5 出处）。之前受控档下调用技能时技能正文被 pre-step 丢掉，模型只看到不认识的斜杠命令；显式拦这个包时照旧拦。单测 `tests/controlled-core-kinds.test.mjs`（3 项）。
- **整体替换配置前作废每轮注入 / 工作区说明的防抖编辑（公开 issue #42 / PR #43）**：套用预设 / 取消预设 / 撤销取消 / 恢复开局时，700ms 内旧的防抖定时器会把 `state.everyTurn[会话]` / `state.workspaceInstructions[会话]` 整格写回，盖掉刚换上的预设。现在 `applyLayered`、`restoreOpening`、`undoClearPreset` 一开头就 `clearTimeout`（会话切换不清，旧定时器写的是旧会话，等于保存用户输入）。单测 `tests/preset-pending-edits.test.mjs`（5 项）。

## 0.18.1 — 2026-11-01
- **设置页搬到 DSH 左侧栏（官方通道）**。原来它注册成 DSH「设置」页里的一节（`settings.section`），日常在面板里找不到。
  - 左侧栏（新会话 / 插件 / 自动化任务 那一列）新增「预填装」一行：`sidebar.panellist` 注册（order 20，排在「插件 / 自动化任务」之后），图标是自绘的 16 / 18px 滑杆（不引宿主图标包）。
  - 点这一行 ⇒ 主区显示原来的设置页（`main` slot，key = `prefill`，页面仍是 `PrefillSection`）：全局开关、生效会话、放行来源 / 工具、运行状态。
  - 不再注册 `settings.section`（DSH「设置」页里那一节消失）；预填装卡片本身没动（左栏仍是 8 项 + 用量与缓存）。
  - 单测 `tests/settings-pane.test.mjs`（4 项）；真机用无头 Chrome 验证过（左侧栏顺序、点开主区内容、无 console 报错）。

## 0.18.0 — 2026-11-01
- **世界书常驻条目：标记、面板区分、改完自动重拼系统提示**。
  - `constant: true` 的条目编译进 `entries`（keys 为空、带 `constant` 标记），关键词匹配时跳过（内容本来就在系统提示里）；旧存档 / 预设 / 导出保留标记。
  - 面板把常驻条目用系统提示紫 +「常驻」名标画出来，meta 的「N 条关键词条目」只数关键词条目，不再出现「显示成关键词条目但永远不命中」。
  - 改常驻条目后把 `## 常驻设定` 段重拼回系统提示（只替换这一段，别的段和用户手改不动）；改之前弹确认条说明会重拼，可勾「不再提示」（全局 `state.ui.loreConstWarn`，不进预设）。
- **首轮注入保护：历史被压缩后补发首轮段**。
  - 检测到会话里新增压缩检查点（`source.kind = compact-checkpoint`）⇒ 下一轮把首轮段重新发一次（消息带 `source.first`，不参与自动模式判定），正文末尾说明「此前有部分历史被压缩成摘要了，上面这些首轮要求继续有效」。
  - 已补发到第几个检查点按会话持久化（`state.compactSeen`），重启 / 重开不重复补；「只注入前 N 轮」已经发完或自动暂停时不硬补。
- **系统提示模式切换不再等写状态**（追加 / 替换 / 接管）：点下立刻切高亮（乐观值），写请求串行防连点互相覆盖；失败回滚。
- **适配 DSH 实现版本 0.2.1-rc.5**：`dsh.compatibility.dshReleases` 加 `0.2.1-rc.5: compatible`；插件 README / 公开 README 更新；`sandbox-packs.js` 头部来源包源码表按 rc.5 重新核对（43 处引用，5 处行号 ±1）。
- **动效第 4–7 步：刷 / 拖动 / 弹窗与确认 / 其余 P2**（公开仓库 PR #36 / #37 / #38 / #39，作者 @dymk1ex1xz；移植进私人主干后随本版发布）。
  - 第 4 步「刷」：流式输出时（宿主 envelope 新增 `running`）卡片 / 标记 / 芯片标 `data-prefill-busy="stream"`，自动提示（扫光、闪、滚动）攒到回合结束按优先级统一播放（最多 3 个、错开 60ms）；左栏状态签名对比只扫真正变了的项并用 toast 列出连带改动；套用预设后菜单自动收起；撤销条从底部滑入带 8s 倒计时线；后台状态变化闪徽章 / 小点；头部读数滚动、来源标签闪。
  - 第 5 步「拖动」：静止落点占位（虚线框 + 内容 30%，末尾 / 塔内 / 塔外都对，和松手落位共用纯函数 `benchMoved()`）、其余块 FLIP 让位、靠近边缘自动滚动；影子拿起放大 + 晃一次、松手 spring 飞到落点、取消飞回；拿走积木 / 塔先淡出再收拢；⇄ 徽章 pop；长块展开收起时下方块滑动。
  - 第 6 步「弹窗与确认」：二次确认按钮统一成 `ConfirmButton`（警告色、锁宽、4s 倒计时线、到时复原）；弹窗遮罩 / 面板入场退场（`Modal`，退场中重复关闭忽略、打断重播）；Esc 层栈只关最上层、焦点进出与 Tab 循环；禁用原因（`surfaceBlocker`）、提交忙碌态、结果入场。
  - 第 7 步「其余 P2」：左栏 / 窄屏「当前」高亮层 FLIP、开关圆点 spring、已改小点 pop、保存对勾、右键菜单从指针长出、实际发送预览展开与删除线、钉住时芯片收成紧凑态、沙盒徽章换色与拦截数 pop、角色卡导入入场、手动注入待发行入退场。
  - 全部走 `play()` 跟三档；新增单测 `tests/motion-refresh.test.mjs` / `motion-drag` / `motion-dialog` / `motion-rest`（共 90 项）。
- **3 个修复**（公开仓库 PR #33 / #34 / #35，同作者；移植时按动效第 5 步的行模型改写了 #33）。
  - 工作台 ↑↓ 可点状态和移动规则不一致（issue #30）：按钮 disabled 原来按 bench 下标算、移动按显示行算 ⇒ 塔框首块 ↑ / 尾块 ↓ 亮着却点不动，孤儿塔块和相邻散块也会「一次跳几块」。现在 `benchMoveResult` 一处算「这一步动成什么样」，可点 ⇔ 点了真的动；孤儿塔按散块处理（与渲染一致）。
  - 不在册会话保存每轮注入时按落盘日志算轮数（issue #31）：0.17.0 里「轮数未知」一律跳过盖章，会让编辑历史会话的改正文 / 下一轮发一次 / 立即恢复暂停被静默丢掉；现在有日志就按日志算，没有日志才沿用旧值。
  - 旧版中文内置系统提示里的 `你的工作目录是 {{cwd}}。` 迁移成新版文案（issue #32）：0.17.0 去掉 `cwd` 插值后旧文本整段 `interpolate: false`，模型会看到字面 `{{model}}` / `{{cwd}}`；读取 state / 预设 / 导入导出时按整行逐字换成新版，用户自写的 `{{cwd}}` 不动。
- 文档：`docs/规划-动效.md` 更新到第 1–7 步全部落地并记录与规划的差异；单测 334 → 461 项。

## 0.17.0 — 2026-10-31
- **面板动效三档 + 消除卡片跳变**（公开仓库 PR #25，作者 @dymk1ex1xz；移植进私有主干后随本版发布）。
  - `<motion>` 段：`MOTION` 常量 + 三档（完整 / 简洁 / 关）；手选写全局 `state.ui.motion`（不进预设、不随导出），没手选时跟随系统「减少动态效果」（`matchMedia` 监听 + `MOTION_EVENT` 广播，各组件即时重渲染）。
  - 动画统一入口 `play()`（`kind: enter | move | decor`）：「简洁」档只留淡入淡出、去掉位移 / 缩放 / 旋转，「关」档不播；FLIP 与卡片入场退场统一到 `MOTION.base`（170→180ms）。
  - 卡片打开 / 关闭按定高处理，不再因为内容高度变化把下面的块推来推去（P1-2）；面板「⋯」菜单里选档位，可一键改回跟随系统。
- **动效第 3 步：可见性 —— 让用户看得见发生了什么**（公开仓库 PR #26，同作者）。
  - 头部错误 pill：操作失败不再只把状态点变红，而是把「哪一步失败 + 原因」写出来（P0-1）。
  - `busy(key)` 忙碌态：开关 / 保存 / 删除类操作乐观更新 + 忙碌标记，写完广播状态，别的面板不用等 2.5s 轮询（P0-2）；新加入的积木自动滚入视野（P0-3）；toast 入场退场贴近触发点。
- **工作台拖动：可放弃 + 屏幕顺序就是注入顺序**（公开仓库 PR #29，同作者；对应 issue #27 / #28）。
  - 拖出列表（超过 24px）或按 Esc ⇒ 放弃，松手不落位；Esc 在 window 捕获阶段拦下，不连带关面板；拖动中滚动按当前指针位置重算落点（不再按按下时的旧矩形）。
  - 落点按「拖到哪块前面」记 key、再换算成 bench 下标（收起的塔不画块，屏幕行号 ≠ 下标）；`benchRows` 改按 bench 顺序切「连续段」渲染（同一个塔被散块隔开时画两个框）⇒ 屏幕顺序 = 注入顺序。
- **14 个修复**（同一批 issue #18–#30；每条都带回归单测，改前红改后绿）：
  - packs 路由 `extra` 未声明：存积木 / 删积木 / 存塔抛 `ReferenceError`，而状态已经写入。
  - 系统提示变量白名单去掉 `cwd`：DSH 0.2.1 只注册 `provider` / `model`，含 `{{cwd}}` 的段会让整轮系统提示装配抛错；内置「中文版官方系统提示」文案同步。
  - 左栏「会话沙盒」开关关掉后闸门照旧拦消息 / 滤段（两条拦截路径改按 `applyEnabled` 视图算，与面板一致）。
  - 旧 `state.injects` 读取时迁移的落盘绕过 `withLegacyMirror`：回退 0.15.2 会读不到逐会话配置。
  - 自动收放的退避上限不再把用户配置的 K 压小（`streak=20` 不再被截成 12）。
  - 旧 `injects` 迁移成工作台时给每块唯一 key（改一块不再同时改多块）。
  - 沙盒面板把 DSH 已知消息来源（`model-notice` 等）显示成「被拦」并计入「拦 N」（改与闸门同一份清单）。
  - V3 角色卡 `group_only_greetings` 导入 → 导出 PNG 不再静默丢失。
  - 「保存为预设 / 导出」带上工作台 `bench` / `benchTowers`（套用后不再压成一块「自定义」）。
  - 删空工作台时同时清掉旧 `text` / `firstText` / `checks`（每轮注入真的停）。
  - 改「我的名字」保留旧预设迁移出的角色卡选项（不再把纯角色扮演 / 中文思考 / 第一人称 / 自动重置）。
  - `GateToggle` 写前先取最新 state（不再用 2.5s 旧快照整表回写，抹掉刚写入的会话工具白名单）。
  - 保存一个会话的每轮注入不再把其他不在册会话的 `since` 夹成 1。
  - 工作台 ↑↓ / 拖动与渲染统一到同一套行模型（显示顺序 = 注入顺序）。

## 0.16.0 — 2026-10-30
- **会话沙盒第 1 步：合并规则表 + 迁移旧字段**（issue #15，数据层；旧数据行为不变）。原来散在 state.json 顶层的 `overrides` / `sessionAllowKinds` / `sessionTools` / `injectionBlocks`（注入审计的按名阻断）/ `gate[会话] = 'pure'` 合成一张表 `state.sandbox[会话 | '*'] = { level, own, rules: [{ match, action: allow | deny | rewrite, … }] }`，规划见 `docs/会话沙盒-规划.md`。
  - match 只认一个维度：`kind`（消息 source.kind）/ `section` / `context` / `tool`，值里的 `*` 是通配（`team:*` 前缀）；旧字段迁来的名字都带 `exact: true`，旧名单里字面的 `*` 不会变成「全部」。
  - 优先级：会话规则 > 全局规则 > 档位默认；`own` 了某一族的作用域不回落 `'*'`（旧字段迁来的都带 own，所以和以前「会话格整格遮住通配格」一致）。`prefill:*`、用户原话、DSH 协议（工具结果 / checkpoint / 墓碑）恒放行，deny 不到。
  - **新语义：会话作用域的 allow 能盖过全局（`'*'`）的 deny；同一作用域内 deny 优先于 allow。** 内容上：会话 deny > 会话 allow > 全局 deny > 全局 allow / 改写 > 档位默认（闸门阻断名单 = 会话 deny ∪（全局 deny − 会话 allow），通配也认）。工具上每个作用域依次「显式 deny > allow > 兜底 `tool:*` deny」，会话在全局之前；兜底 deny 是白名单的「其余一律拦」，不算同作用域的 deny。
  - 旧数据不受影响：旧 `sessionAllowKinds` 迁来的 allow 带 `soft: true`（软放行，只抬纯净模式的默认、盖不过任何 deny）—— 0.15.2 里「会话白名单 ∩ 全局阻断」是拦的，迁移后照拦；旧字段里本来没有能盖过全局阻断的会话 allow。新语义只对之后直接写进规则表的硬放行生效（面板第 3 步之前仍写旧 `sessionAllowKinds`，吸收成软放行）。
  - 迁移：读取时做（`normalizeState` → `migrateSandbox`，幂等），内存里只剩 `sandbox`。`gate` 里只迁 `'pure'` 的格（→ `level: 'strict'`），`replace` / `pass` 留在 `gate`。档位目前只有严格（= 纯净模式）和观察（默认，= 现状）；受控档和来源包是第 2 步。
  - **防降级（镜像）**：写盘时除了 `sandbox`，同时写回由规则表推出的旧字段（`overrides` / `sessionAllowKinds` / `sessionTools` / `injectionBlocks` / `gate` 的 `'pure'` 格）和每个镜像字段的指纹 `sandboxMirror`。退回 0.15.2 读同一份 `state.json` 配置照样生效，不用先备份。回到新版读盘时以新表为准：指纹对得上的旧字段只是镜像、直接丢掉；对不上的说明被旧版本改过，只把那一族按旧字段重新迁移（`gate` 对不上则按它重推严格档，删掉 / 改成非 pure 的格撤掉严格档）。规则表里旧字段表达不了的（通配 deny、硬放行、受控档等）镜像只写能表达的部分，旧版本按旧语义读，只要旧版本没改那一族，回来时原样还在。
  - 闸门（`gate.js`）改为经 `resolveSandbox(state, 会话)` 读：放行清单、改写、工具白名单、阻断名单、纯净模式判定。`injection-audit.js` 的 `blocksFor` 变成它的薄包装。
  - 面板（`client.js`）一行没改：状态路由给它 `withLegacyView(state)`（由规则表推出的旧字段 + `sandbox`），它照旧整张写回旧字段，`normalizeState` 里整族吸收进规则表。`applyEnabled`（左栏停用开关）同样先补回旧字段再遮。
  - 新文件 `sandbox.js`（已加进 `package.json` 的 `files`），单测 `tests/sandbox.test.mjs`（32 项：每种旧字段的迁移结果、幂等、兼容视图往返、和旧读法逐会话等价、匹配语义、优先级（全局 deny + 会话 allow 放行 / 同作用域 deny 先于 allow / 全局 deny 无会话规则照拦 / 工具白名单 / 旧阻断名单迁来照拦）、写盘镜像（0.15.2 读法读镜像 = 读原旧字段、读回幂等、旧版本改过某族 / gate / 白名单时只重迁那一族）、`prefill:*` 不可阻断、9 个场景下迁移前后及写盘再读回后 `step()` 的返回 / 挂载动作 / 快照完全一致）。
- **会话沙盒第 2 步：档位（受控档）+ 来源包**（issue #15）。
  - 现象：纯净模式是「全有或全无」—— 一开就连工具、DSH 核心提示、别的插件一起关；不开就全放行。想要的是「本插件放行、DSH 正常功能放行、第三方按来源管」。而按名一条条拦（第 1 步的 deny 规则）又容易拦一半：只拦 Agent Teams 的 `team:policy`、不拦它的工具和队友消息，模型照样派队友，队友消息却卡住。
  - 原因：规则表只有按名的 allow / deny 和「观察 / 严格」两档，没有「来源」这一层；闸门只认一份静态阻断名单，表达不了「没写规则的第三方默认拦」。
  - 改法：新文件 `sandbox-packs.js`：内置来源包 = 本插件（恒放行）/ DSH 核心 · 系统提示 / DSH 核心 · 运行时上下文 / Agent Teams，成员名**全部取自 `@deepseek-ai/*@0.2.1-rc.3` 发布包源码**（文件头逐条标了 `包/lib/index.js:行号`）：Agent Teams = 段 `team:policy`、上下文 `team:identity`（required）、消息 `agent-message`、工具 `spawn_teammate` / `send_message` / `list_agents` / `wait_agent` / `interrupt_agent` / `team_task_create|list|get|update`。作用域里加 `packs: { 包 id: allow | deny }`，`decide()` 在会话 / 全局显式规则之后、档位默认之前看包（会话开关 > 全局开关）。**受控档**的默认：DSH 核心包放行；第三方包拦；没进任何包的段 / 上下文，全局 prompt 层登记过的放行（= DSH 内容）、作用域内注册的「未归属」拦；DSH 核心消息来源放行、不认识的拦；工具（能力）不在第三方包里的不拦。`agent-message` 也是 DSH 子代理的回传消息、`send_message` / `interrupt_agent` / `list_agents` 也是 dsh-tool-subagent-control 的全局工具 ⇒ 这几项标 `shared`：只有用户显式拦 Agent Teams 时才跟着拦，受控档默认不连带（否则没开 Agent Teams 的会话会把子代理拦坏）。闸门：受控档 / 有包开关的会话改为逐条 `decide()`（`blocksFor` → `policyBlocks`）：段 / 上下文在注册表层清掉（required 的照样有效），pre-step 丢消息，**工具在装配结果里滤掉**（Agent Teams 的工具注册在 agent 自己作用域，`tools.restrict` 拦不住）。严格档 = 旧纯净模式（levers 整份接管），放行某个包只把它的消息来源加进白名单（放行 Agent Teams ⇒ 队友消息能送达；段 / 上下文 / 工具仍按纯净模式整份关）。观察档和没有包开关的会话行为与第 1 步完全一样。包开关不镜像进旧字段（0.15.2 没有包）；旧面板写回别的旧字段时包开关不动。用户确认挂上的包放 `state.sandboxPacks`（第 4 步用），冒充本插件 / DSH 核心名字的成员一律剔掉。
  - 单测 `tests/sandbox-packs.test.mjs`（9 项：内置包名字与 shared、受控档各类默认、整包放行 / 拦截与会话盖全局 / 显式规则盖包、`blocksFor` 逐条裁决与签名、pre-step 丢消息、装配滤段 / 上下文 / 工具、严格档放行包 ⇒ 队友消息进白名单、迁移 / 镜像 / 旧面板写回不丢包开关、挂包时剔掉冒充成员）；改前整份失败（`policyActive` 等不存在）。
- **会话沙盒第 3 步：面板「会话沙盒」页 + 头部档位徽章**（issue #15）。
  - 现象：第 2 步的档位和来源包只有数据层，面板上看不到也改不了；「改写注入内容」页还在按名一条条写旧 `sessionAllowKinds` / `injectionBlocks`，和第 1 步的规则表是两套说法。
  - 原因：面板（client.js）是浏览器模块，拿不到 `sandbox.js` 的裁决逻辑；第 1 步为了不动面板，只给它旧字段的兼容视图。
  - 改法：左栏「改写注入内容」改名「会话沙盒」（左栏开关同一个 `enabled.inject`），右栏按 mock 重做：档位三段（观察 全放行·只记录 / 受控 第三方默认拦 / 严格 = 旧纯净模式，可勾「新会话默认也用这一档」写 `'*'`）；来源包列表（本插件恒放行锁定；每个包「放行 / 拦截」分段，没单独设时按档位默认显示为浅色，`↺` 恢复默认，「⭐ 全局记住」写 `'*'` 的包开关；展开后列成员和本会话实际出现过的单条，点单条可另设「跟随包 / 放行 / 拦截」（本会话精确 allow / deny 规则）和改写原文）；「未归属」卡片（作用域内注册、不在任何包里的名字，显示当前档位的处理，可本会话放行 / 拦）；「本会话审计」表（次数 / 来源包 / 名称 / 处理：注册表层已拦、pre-step 已丢、装配时已滤掉、纯净模式已拦、直写会话 · 已进模型、功能通道 · 不处理、已改写、放行）。旧的「按名预先改写」和「本会话工具白名单」收进页底「高级」（旧白名单 / 按名阻断那两块不再显示，由档位 / 包 / 未归属接管）。面板头部加徽章「沙盒 · 受控 拦 N」（点了跳到这一页），左栏状态「受控 · 拦 3 · 待归属 1」。**面板直接写 `sandbox`**（档位、包开关、单条规则整张写回），不再写 `sessionAllowKinds` / `injectionBlocks`；纯净模式 = 严格档：点「严格」写 `level: 'strict'`，同时摘掉 `gate[会话]`（否则读取时「gate 里非 pure 的格」会撤掉严格档），离开严格档时撤掉接管带来的工具清零。写盘照旧带旧字段镜像 + 指纹（`gate[会话] = 'pure'` 等），退回 0.15.2 不丢配置。宿主新文件 `sandbox-view.js` 把每个会话的裁决（包生效值、单条、未归属、审计处理、拦截数）算好放进状态路由 envelope 的 `sandboxView`。左栏开关关掉时（`applyEnabled`）本会话的受控档、包开关、单条 allow / deny 不生效（只改视图）；改写、严格档（归系统提示的接管）、旧白名单迁来的软放行不动。文案单独一份 `SBX_TEXT` 注册时并进 zh / en。
  - 单测 `tests/sandbox-panel.test.mjs`（6 项：视图里包生效值 / 单条 / 未归属 / 审计处理 / 拦截数、显式开关与混合、左栏开关遮规则、面板点档位写 level 不写 gate pure（写盘仍镜像 `gate = 'pure'`）、包放行 / 全局记住 / 未归属放行 / 单条拦截写出的规则表、徽章摘要与文案）；面板那几项把 `SandboxSection` 从 client.js 切出来用假的 React 跑。改前 4 项失败（视图模块是新文件）。
- **会话沙盒第 4 步：插件自报 + 静态溯源 + AI 读源码，确认后挂成来源包**（issue #15）。
  - 现象：受控档下「未归属」卡片里的名字（别的插件注册的段 / 上下文 / 消息来源 / 工具）只能一条条放行或拦，看不出是谁注册的，也没法把同一个插件的几样东西归成一个包整体管。
  - 原因：DSH 不记录段 / 上下文 / 消息来源是哪个插件注册的；第 2 步的来源包只有内置的几个（本插件 / DSH 核心 / Agent Teams），`state.sandboxPacks` 留了位置但没有入口往里写。
  - 改法：新文件 `sandbox-trace.js`（溯源）、`sandbox-routes.js`（路由逻辑；`impl.js` 只注册 `/api/dsh-prefill/sandbox`，op = `claims` / `trace` / `trace-ai` / `attach` / `detach`）。三条线索来源，**都只当线索，用户确认后才挂**：
    - **插件自报**（开放注册）：别的插件在 apply 里调 `globalThis[Symbol.for('dsh-prefill.sandbox')]?.claim({ plugin, label, members: [{ context } | { section } | { kind } | { tool }] })`，返回撤销函数；本插件没加载时这个全局对象不存在，可选链让对方不受影响。冒充本插件 / DSH 核心名字的成员在自报时就剔掉（记进 `rejected`）。状态路由 envelope 多了 `sandboxClaims`，未归属那条被自报认领时面板给「确认挂到 <包>（N 项）」一键确认。
    - **静态溯源**：枚举本机已装、当前启用的插件包（Cordis Loader 的启用条目，跳过 group / 停用 / 相对路径，按条目的 baseUrl 找包目录 = DSH 发给模型的 `dsh_plugin_packages` 同一份来源；拿不到时退回 dsh 安装目录和 `DSH_HOME/profiles/*` 的 node_modules），在包的 JS 源码里找这个名字的字面量（`mcp:${…}` 这类模板名按前缀找），看它是否落在 `.section({ name })` / `.context({ name })` / `defineTool({ name })` / `source: { kind }` 注册点里；只扫描、不执行代码，跳过 node_modules / 测试 / 文档，每包最多 400 个文件。结果给「包@版本 文件:行 + 附近几行」、置信度（高 = 名字和注册点逐字匹配 / 中 = 只有字面量或模板名 / 低 = 位置不像注册点），并把同文件注册的其它名字列成「同包还注册了」。候选包 = 目标 + 同包名字（或「只挂这一条」），冒充的名字剔掉并显示「已剔掉 N 项」。
    - **让 AI 读源码**：弹窗里的按钮，用户点了才触发（`trace-ai`）：把扫到的注册点和片段交给宿主的 LLM，走**当前会话的模型路由**（和故事记忆总结同一条路），只按片段写三到五句结论；没有在册会话 / LLM / 路由时只给静态结果。挂上时来源标 `via: 'ai'`。
    - **确认挂上**（`attach`）：写 `state.sandboxPacks`（和已有同 id 包合并成员；内置非锁定包只加成员；本插件包锁定），冒充本插件 / DSH 核心名字的成员一律剔掉（`sanitizePacks` 兜底）；可顺手设本会话的包开关。挂 / 摘之后重挂闸门。面板「未归属」每条加「溯源」和「手动挂到…」（挂到已有包）。
  - 修（`cdcda1e`）：**同一份自报随每个 `agent/created` 重复累积**。插件常在每次 `agent/created` 里自报一次，旧代码每次都新记一份，自报表随会话数增长，合并视图里「剔掉的成员」也不去重 —— 实测被剔掉的 `harness:identity` 出现 3 次。改成按内容（id + 成员 + 剔掉的成员）去重、按持有者计数：同一份只存一份，每个撤销函数只生效一次，全部撤销后才消失；合并视图里剔掉的成员也去重。
  - 单测 `tests/sandbox-trace.test.mjs`（8 项，fixture 是 `tests/fixtures/sandbox-trace/node_modules/` 下的两个假插件包：静态溯源的注册点 / 片段 / 同包名字 / 置信度、候选包剔掉冒充 DSH 核心的 `runtime-context` 与「只挂这一条」、自报全局 API 与剔除与撤销、重复自报只记一份、attach 合并 / 剔除 / 顺手设开关 / 挂上后受控档按第三方包裁决 / detach、AI 读走宿主 LLM + 会话路由且没有时退回静态、按 Cordis Loader 枚举启用包、面板溯源弹窗 → 挂上 / 自报一键确认 / 手动挂到）。
  - 实测（DSH Web，虚构插件 `@acme/dsh-memory-demo`，受控档）：自报 / 溯源 → 确认挂上后，包开关设「拦」时请求体里没有 `Recalled memory`（召回上下文）也没有 `mem:policy` 段；设「放行」时都有；去掉开关（受控档下第三方默认拦）又没了。但之前放行那几轮里已经进了会话的内容仍留在历史里（会话日志只追加，拦只管之后），这正是第 5 步要解决的。
- **会话沙盒第 5 步：直写会话消息事后按条改写**（issue #15）。
  - 现象：有些消息不经 inbox / pre-step，而是 DSH 或插件在回合里直接写进会话日志：工具增删通知 `developer/message`（`developer:tool-registry`）、运行时上下文快照（`runtime-context`）、时间上下文、技能目录…… 审计表里标「直写会话 · 已进模型」，闸门拦不了；第 4 步里放行过的轮次留下的内容同理，之后每轮都作为历史重放。
  - 原因：这些事件落盘时闸门不在路径上，落盘后又只能追加不能删。
  - 改法：新文件 `sandbox-surface.js`，路由 op `surface-list` / `surface-edit` / `surface-restore`（走 `sandboxRoute` 的 `surface-*` 分支）。用会话日志自己的替换机制（和压缩、系统提示投影同一个）：追加一条**同类型**事件，带 `surfaceOp: { op: 'replace', startSeq, endSeq }` 和 `sourceEventSeqs`（含被遮住的节点，再改时也带上最初那条原文），只改模型视图（surface）里的样子。
    - 能改的：`developer/message`（任何来源）；`user/message` 里不是用户原话（`user` / `user-rpc`）、不是本插件（`prefill*`）、不是 DSH 协议（`tool` / `compact-checkpoint` / `tombstone`）的。`user/message` 只换内容和 id、source 原样（运行时上下文投影照样认它是「最近一份」），**不能改成空**（空 user 消息会原样发给模型），要写一句占位；`developer/message` 留空 = 去掉这条。system / assistant / tool 结果不在这里改。
    - 门槛：**只在会话空闲时改**（agent 不在跑、日志里没有没结束的轮）；四项风险逐条勾选才放行（改动会话日志、关沙盒也不自动恢复 / 可能和压缩或工具增删校验冲突 / 打断前缀缓存 / 依赖 DSH 内部接口）。
    - **原文永远留在日志里**，还原 = 再追加一次替换、内容换回原文。改写记录存 `state.surfaceEdits[会话]`（同一条再改只留一条记录；被压缩遮掉的节点还原时标 `gone`）。
    - `developer/message`：替换后的内容里不再有 `tool-addition` 时去掉 `headerSeq`（会话日志要求「有工具新增时才带 headerSeq」，否则当场抛），还原时放回。
    - **关键发现：`developer/message` 是步内事件**。空闲时追加，内存里的 Session 收下了，但重启加载时 `dsh-session-format-v3-to-v4` 的 `requireStep` 校验报「developer/message does not match an open turn and step」，**整个会话打不开**（第一版就是这么做的，实测踩到）。改成空闲时只登记（`status: 'pending'` / `pending` 字段），在 `agent/request` 座位（`step/start` 已落盘、请求还没组装，和开场系统提示对齐同一个座位）按当前轮 / 步落盘（`surfaceOnRequest`）；落不了（节点已被压缩等）就作废登记，不每步重试。还没落盘的改写点还原 = 撤销登记。`user/message` 不是步内事件，空闲时当场追加。
    - `injection-audit.js`：带 `surfaceOp` 的替换事件（事后改写、压缩、系统提示对齐）不当成新注入。
    - 面板：审计表「直写会话」行加「事后改写… ⚠」，弹窗列出本会话能改的节点（第几轮、预览、已改写的标出来），四项风险勾齐、会话空闲才能点；可还原。
  - 已知限制：`developer/message` 的改写晚一轮生效（下一步开头才落盘）；工具登记消息只能整条替换或清空，不能逐个工具改；客户端 transcript 读的是原始事件，仍显示原文，只改模型看到的；改写会开一段新的前缀缓存序列（DSH 在新序列上也会改写历史里的系统提示副本）。
  - 单测 `tests/sandbox-surface.test.mjs`（10 项：能改的范围与名字、风险 / 空闲门槛、developer 改空先登记后在 agent/request 落盘（同类型、去掉 headerSeq、轮步 = 当前步）、runtime-context 只换内容且不能改空、再改与还原（带回 headerSeq）、被压缩遮掉 → gone、路由读写 `state.surfaceEdits`、审计不把替换算新注入、面板弹窗；最后一项本机有 DSH 运行时才跑：用真的 `dsh-session` 追加 / 重放并跑落盘格式校验，对照「空闲时落 developer 改写被校验拒绝」「去掉工具新增却留 headerSeq 被当场拒绝」）。共 243/243。
  - 实测（DSH Web + deepseek-flash，新会话）：改写运行时上下文（user/message）当场落盘，下一轮请求体在原位置是改写文本；重启 DSH 两次，会话照常打开、续聊不报错，离线校验会话日志通过（83 → 124 个事件），重启后改写仍生效；还原后下一轮请求体恢复原文。developer/message（工具登记）的改写按设计排队、在下一轮 `agent/request` 落盘成功，但**请求体里看不到**：任何 surface replace 都会让 `contentGeneration` +1，下一次请求开新的工具声明 series（日志里 request/header `reason: series`），ToolHistoryProjection 清空 updates，`projectToolUpdates` 只发 updates 里的 developer 消息 —— series 之前的（包括替换节点）都不再发给模型；deepseek-flash 又是 `toolUpdate: addition-only`。所以在 DSH 0.2.1-rc.3 上改写 developer 消息到不了模型，只会让前缀缓存断一次 ⇒ **默认不让新改**（`developer-not-projected`，面板写明原因），已有的改写照样能再改 / 还原；路由显式带 `developer: true` 才放行，留给宿主以后改投影。早先「清空工具登记后请求体没有 tool_addition」也是这个原因（整段被丢掉），不是改写生效。
- 改：**手动注入改成一次性（插话）**（issue #19「C」）。
  - 现象：会话开跑后在开场对话区点「注入」，内容从下一轮起**每轮**都在你的话之前再发一份（会话日志里每轮一条、每轮计费）；而大家点它通常只是想在剧情里插一句。另一边，首轮物化之后草稿被清，重开面板开场对话为空、注入按钮直接消失，想再补一句无从下手。
  - 原因：0.15.2 及以前「开跑后」这条路复用了模式 B（`state.injects[会话]` → 闸门 turn > 1 每轮渲染一条 `prefill-inject` 消息），设计上就是每轮发；入口又挂在开场对话区，只在「已开跑 + 开场对话非空」时出现。
  - 改法：开场对话区下方新增独立的「手动注入」（首轮前后都在）：选「用户说 / AI 回答」写一句点「注入」，**只发一次**。会话在册时走 DSH 自己的 `agent.inbox` next-step 队列（和 dsh-agent-instructions 中途补 AGENTS.md 是同一条路）：AI 正在跑时下一步就插进去（插话），空闲时随下一轮发、排在你的话之前；循环领取后写进会话日志，之后作为历史重放，天然不重复，插件不维护「发后清除」。没领取之前可以编辑、撤回（`inbox.replace` / `inbox.remove`）。会话没加载时先放 `state.injectQueue[会话]`，会话一加载就搬进 inbox；搬不进去（没有 inbox 的宿主）由闸门在下一次 step 1 插在真实用户消息之前，按会话日志去重（插了不立刻删：落盘前被中止下一轮会补发；已落盘下一步看到就删）。首轮前点的注入排在物化开场之后、真实第一句之前。面板显示「AI 正在运行：下一步插入 / 空闲：随下一轮发送」、待发 N 条，发出后提示「已写入会话 · 第 N 轮」。新路由 `/api/dsh-prefill/inject`（list / add / edit / remove），新文件 `inject-once.js`。
  - 「AI 回答」：inbox 只收 user 消息、pre-step 插进去的消息循环也一律记成 `user/message`，做不成真正的 assistant 消息 ⇒ 渲染成带标注的 user 消息，角色记在 `source.manual.role`。标注要坦白是用户补的（「【剧情补充 · 由用户添加】下面这段算作你（AI 一方）……已经说过的话」）：实测写成「以下视为你先前说过的话」时，deepseek-flash 在非角色扮演会话里把它当成伪造的 AI 发言直接否认；改后在角色扮演会话里能接住。消息标记 `source = { kind: 'prefill', prefill: 'manual', manual: { id, role } }`；「拦注入」不会把它当外来注入丢掉。
  - 去掉开场对话区「开跑后改为每轮注入 + 注入 / 更新注入 / 停止注入」那条路：开跑后开场对话不再被注入。
  - 迁移：旧 `state.injects[会话]` 读状态时迁成该会话每轮注入工作台末尾的一块自定义积木「旧版会话内注入」（文本 = 原先每轮渲染出来的注入文本），继续每轮发，然后删掉 `injects`。迁移幂等（固定 ref `my:legacy-inject`）。本会话没有自己的每轮注入但有「新会话默认」时以默认为底；每轮注入是关的就迁进去但保持关（不替你打开）；「开场对话」开关关着时先不迁（旧行为本来不发），打开后再迁。
  - 存成预设（从会话取开场条目）：手动注入属于剧情，按角色取回（去掉标注）；每轮注入 / 世界书 / 故事记忆照旧跳过。
  - 单测 `tests/inject-once.test.mjs`（mock 了 inbox 与循环的领取语义），共 162/162（本版 +23）。
  - 实测（DSH Web + deepseek-flash，独立 DSH_HOME）：空闲时注入 → 下一轮请求里排在用户原话前出现一次（turn 2），turn 3 只作为历史（日志里没有新的手动注入，模型照样答出内容）；AI 跑着（等审批）时注入 → 同一轮下一步（step 3）带上，模型按插话改了做法；首轮前注入两条（用户 / AI）+ 开场对话物化 → 合成开场轮之后、真实第一句之前、按先后顺序发出；未领取前编辑生效；「从会话取开场条目」按角色取回手动注入。状态队列兜底通道（会话不在册）只有单测：实测环境里会话启动即在册，没能造出「不在册」。
- 修：**「存为预设」后新会话丢掉靠每轮注入维持的行为**（中文思考、人称、四段式、角色提醒等同理）。
  - 现象：会话开着「中文思考」每轮注入，存为预设、用它开新会话后，思维链退回英文。
  - 原因（DeepSeek deepseek-flash 实测，抓请求体）：① 开场历史只取用户原话和回答正文，所有 `source.kind === 'prefill'` 的注入都跳过，新会话的历史里一句提醒也没有（原会话里模型每轮都看得到上一轮的提醒和上一轮的中文思维链）；② 「带上每轮注入」只带 `state.everyTurn[本会话]`，约束来自 `'*'`（新会话默认）时整份丢掉 —— 实测这种预设开的新会话每轮都没有注入，思维链中文占比 0%（3/3 轮）；③ 就算带上了，接缝那一轮（导入的几轮历史里没有提醒，突然出现一句）也常常不听，第 2 轮起才回到中文。自动模式没有误判：导入的开场轮本来就标成合成轮、不计入判定。
  - 改法：新文件 `constraint-carry.js`。「从当前会话取」时扫会话日志里实际发过的每轮注入，认出当时生效的积木（本会话 / 预设 / 角色卡 / 新会话默认 / 内置积木；配置后来改掉的按原文列出，只有最新一版默认勾），`from-session` 多返回 `constraints`，面板「开场对话」下列出来、默认勾上；保存 / 导出时带 `carried`，服务端编成预设的每轮注入（工作台形状，注入方式沿用本会话那格），并给预设加 `fromSession: true` 标记（导入导出保留）。每轮注入配置里的 `seam: true` 只认本会话那格：新会话开场里有导入历史、还没发过每轮注入时，那一轮发首轮段并附「以上历史均遵守这些要求，继续保持。」（约束是英文时用英文句）；自动模式里这一轮和首轮专用段一样不参与判定，从预热开始。每轮注入消息的 source 多了 `from`（session / default）和 `seam`，给下次存预设认来源用。
  - 实测（同一份从 `'*'` 会话存下的预设开新会话）：旧逻辑 3 轮都没注入、全英文；新逻辑之后的轮次能回到中文。接缝那一轮仍常用英文起头，原因和处理见下一条。
  - 单测 `tests/constraint-carry.test.mjs`（12 项）。
- 修：**接缝轮末尾多出一整份系统提示**（上一条的后续）。
  - 原因（抓请求体）：物化开场历史时写进去的 system/message 是 `agent/created` 那一刻渲染的，那时 Agent Teams 等段还没挂上（实测 2421 字，真正一步渲染出来是 4274 字）。第一条真实消息那一步，dsh-agent-loop 的系统提示投影发现「最新 system 节点 ≠ 本步渲染」就**追加**一条 system/message，线上排在本轮用户消息和运行时上下文之后 —— 模型生成前看到的最后一段是一整份英文系统提示，排在接缝提醒后面；而且之后每轮的历史里都带着两份系统提示。
  - 改法：`impl.js` 挂 `agent/request` 座位（`step/start` 已落盘、系统提示投影还没比较），`gate.alignOnRequest`：开场里有合成轮、还没有真实轮、system 节点只有开头那一条时，把开头那条按本步的渲染结果原地替换（带当前轮 / 步，满足会话日志的校验）；投影比较一致，不再追加。条件不满足或出错都什么都不做（回到原行为）。对所有物化了开场历史的会话生效，不只是来自会话的预设。实测 24/24 次请求体里接缝轮不再有第二条 system，续聊的会话日志能正常重放。
  - 对中文思考的效果有限：只对齐的首轮通过 6/24，现状 3/16，差别在噪声范围内（见下）；第 2 轮对齐 20/24、现状 8/16，可能和历史里不再有第二份英文系统提示有关，但样本同样不大。这条主要修的是重复的系统提示，不是接缝轮的语言问题。
  - 建议（插件不改用户的系统提示）：要新会话**第一条消息**就稳定中文思考，实测唯一稳定有效的是系统提示本身用中文写、并在里面写明思考语言要求（「替换正文·保留工具」，工具照旧），再配合带过来的每轮注入。内置「中文版官方系统提示」本身没有思考语言要求，要自己加一句。
  - 对照实验（deepseek-flash，同一份从 `'*'` 会话存的预设、同一组 4 轮英文开场、8 组英文提问，每格 8 次独立串行运行，记首轮 / 第 2 轮思维链中文占比，≥0.8 算过）：现状 3/16（两批）；中文系统提示 15/16（两批）；中文系统提示 + 开场头部规则 + 接缝 8/8，再加中文思维链开场 8/8；只放开场头部规则（不发接缝）0/8；接缝加强措辞 3/8；头部规则 + 加强接缝 5/8；接缝挪到消息列表最末 3/8；系统提示对齐 6/24（三批）；对齐 + 头部规则 9/16，用插件方式写的头部规则 0/8；对齐 + 头部规则 + 通用加强措辞 6/16。同一配置两批之间能差 3–4 次，8 次一格只看得出大差别：中文系统提示是决定性的，其余手段都在 20%–50% 之间浮动、彼此分不出高下。第 2 轮基本跟着首轮走。
  - 「开场里留一份规则」（导入历史最前面写一条规则说明）做了、测了，没有稳定收益，**没有合进来**。
  - 实验数据和结论：`docs/实验/约束承接-首轮中文思考/`（`results.jsonl` 每次运行一行，`summarize.py` 重算表格；头部规则的补丁和单测也放在那里备查）。
  - 单测 `tests/opening-seam.test.mjs`（4 项）。
- 新：**首轮锁定 + 开跑后套预设**（issue #19「A」「B」；「C」手动注入一次性见上面）。
  - 现象：① 「会话开没开跑」只靠面板里的 `turns > 0` 推断（闸门内存里的快照，DSH 重启后要等下一步才有），只影响首轮的配置没有任何锁；② 开跑后套带「只在首轮」段的预设（或开跑后才打开每轮注入），第 N 轮会突然发出整段开场设定 —— 首轮段按「本会话第一次注入」判断，不是会话第 1 轮；③ 开跑后套预设，预设的开场对话被写进草稿，列表里看着像是还会发；④ 自动模式的 `since` 是写配置时盖的「下一轮」，恢复旧配置时被当成「重新开始」，开局以来的判定全部跳过、从头预热；since 比实际轮数还大时之后实际跑的轮一直不计分。
  - 原因：没有「会话已开跑」的持久记录，也没有开局配置的快照；首轮段的判定只看注入次数；DSH 没有回退 / 截断会话的接口（只有 fork），已写进历史的开场对话改不了，插件这边也没把「开跑后哪些还能换、哪些不该再发」区分开。
  - 改法（新文件 `turn-lock.js`，纯函数）：
    - **锁**：会话第一次开跑时记 `state.locked[会话] = { at, turn, items, preset, legacy? }`：物化开场对话成功时（`gate.onInboxInserted`，items = 写进去的那些，turn = 合成轮之后那一轮），或每轮第 1 步发现还没锁时（没有开场对话的会话；本版之前就开跑的会话记 `legacy: true`，快照取自第一次被看到时）。只写一次；最多留 300 条（最老的先丢）。`preset` 和面板「取消预设 → 撤销」同一形状（`PRESET_KEYS` 那几张按会话的表 + armed），取自兼容视图 `withLegacyView`，所以系统提示改写 / 纯净模式 / 工具白名单（已在会话沙盒规则表里）也在快照里。锁过的会话不再物化开场对话（`hasTurn` 之外再加一道）。
    - **首轮段**：只在会话的第一条真实消息那轮发（日志里本轮之前没有带用户原话的非合成轮；日志读不出来才看锁）。开跑之后默认跳过（只发每轮段；只有首轮段的配置那轮什么都不发）。每轮注入配置可带 `firstOnce: true`（面板「下一轮发一次」），服务端盖成 `{ atTurn: 下一轮 }`，闸门从 atTurn 起发一次首轮段（自动模式暂停中也发这一次），发过之后靠会话日志判断，不回写状态；首轮段变了请求自动作废。每轮注入消息的 source 多了 `first`（这一轮是首轮段 / 接缝那轮），自动模式按它把那一轮排除在判定外；旧日志没有这个标记照旧按「第一次注入」推断。接缝提醒（约束承接）只属于第一条真实消息那轮，和以前一样。
    - **开跑后套预设**：系统提示、每轮注入、工具、世界书照常换，下一轮生效；预设里的开场对话不进草稿、不发送，提示「预设带的 N 条开场对话没有发送，需要的话用手动注入补」；预设菜单顶部说明这几条规则。「取消预设」照旧清草稿。
    - **恢复开局时的预设**：状态路由收 `{ restoreOpening: 会话 }`，服务端按锁里的快照现算补丁（别的会话不动；快照里没有的格删掉，gate 写 `'pass'` —— 只删格撤不掉规则表里的严格档），下一轮生效，历史不动。每轮注入沿用快照自己的 since（夹到 ≤ 下一轮），轮号超过下一轮的手动收放覆盖去掉 —— 不是「重新开始」，开局以来的判定接着算。快照另存本会话的沙盒格（`preset.sandbox`，原样），恢复时在旧字段吸收之后把它换回 / 删掉 —— 受控档、来源包开关、单条规则旧字段表达不了，只靠旧字段视图撤不回（会话沙盒第 2–3 步之后才有；本功能之前记的锁没有这个键，恢复时不动沙盒）。单测见「恢复开局预设：会话沙盒那一格」。
    - **since**：`stampEveryTurn` 沿用旧 since 时夹到 `[0, lastTurn + 1]`。
    - 面板：头部徽章「首轮未发 / 已锁定」（悬停说明锁了什么、为什么）；锁定后开场对话区顶部「已写入历史 · 第 1–k 轮 · N 条开场对话（已锁定）」，可展开只读查看，带「恢复开局时的预设」（二次确认）；下面的列表照旧可编辑，只用来存预设。本版之前开跑的会话按会话日志认出「已开跑」（`every-turn-status` 多返回 `lock` / `first`），提示没有开局快照。每轮注入里有首轮段且已锁定时显示「不会再发」+「下一轮发一次」勾选框。「首轮」token 读数锁定后按每轮段算；输入框芯片的「已开跑 / 已写入历史」也认 `state.locked`。
  - 和已合并几项的关系：手动注入（inbox / 状态队列）不受锁影响，首轮前注入照旧排在物化开场之后；`gate.alignOnRequest`（接缝轮系统提示对齐）不动；会话沙盒的 `resolveSandbox` 不动，快照 / 恢复走兼容视图的旧字段，由 `normalizeState` 整族吸收回规则表（和面板写状态同一条路）。
  - 单测 `tests/turn-lock.test.mjs`（21 项：锁的两个落点、legacy、锁过不再物化、快照形状、上限、日志优先的开跑判定、首轮段从头开 / 开跑后套 / 下一轮发一次 / 自动暂停中强制发、firstOnce 盖章、since 夹取、自动模式按 first 标记计分 + 旧日志兼容、接缝 + 锁、手动注入 + 锁、面板状态、恢复开局（规则表严格档双向、别的会话不动、since 沿用 / 夹取）、面板 PRESET_KEYS 与 LOCK_KEYS 一致、面板与壳的接线、中英文案）；`tests/clear-preset.test.mjs` 跟着改一行。改前跑：行为类 11 项失败、面板 / 壳 3 项无法运行（纯函数 7 项是新模块本身）。共 231/231。
  - 实测（DSH Web + deepseek-flash，独立 DSH_HOME）：两条开场对话 + 带首轮段的每轮注入 → 第一条消息时物化开场、记锁（turn 2、items 2、快照含每轮注入），第 2 轮发首轮段（`first: true`），第 3 轮只发每轮段；面板徽章「已锁定」、锁框列出 2 条；开跑后从预设菜单套另一个预设（带 2 条开场对话 + 首轮段 + 人格）→ 提示开场对话没发送、草稿仍为空，下一轮人格和每轮段生效，没有首轮段、没有开场对话；勾「下一轮发一次」→ 下一轮发首轮段一次（`first: true`），再下一轮恢复只发每轮段；「恢复开局时的预设」→ 每轮注入回到开局那份（since 1）、人格撤掉，下一轮按开局配置注入、首轮段不重发、历史不动；没有开场对话的新会话第 1 轮记锁（turn 1）；本版之前开跑的会话（第 1 轮是合成开场）面板显示已锁定、没有快照，发一条后记 `legacy` 锁（turn 2）。

## 0.15.2 — 2026-10-27
- **角色卡塔拆成 3 块**（0.15 的已知限制之一）。以前整张卡的每轮提醒是一块「角色卡：<名字>」；现在按卡的编译结果拆成「角色提醒」「中文思考」「第一人称思考」三块（卡关掉哪个选项就少哪块），可以单独拿掉某一块、单独改它，也说清楚每块占多少字。
  - 卡里那三个开关（角色提醒 / 中文思考 / 第一人称）现在直接操作工作台上的块：点「中文思考」= 往工作台加一块 / 拿掉一块；块卡片上的 × 同理。之所以不调卡的 setCardThinking：那会重编译整张卡并整体写回 everyTurn，把工作台（包括自己写的块）一起冲掉。
  - 迁移：条目里没有 bench、但 text 正好等于卡当前编译结果的会话，读的时候直接还原成 3 块卡塔（不再是「一块自定义积木」）。
  - 塔按钮的「按下 / 半亮」状态按台上的卡块算（卡块不来自内置积木表，flattenTower 认不出）。
- **窄屏（< 820px）补齐设计稿细节**：隐藏拖动手柄、隐藏头部「取消预设」、块头只留「⇄ 与 X 重叠」标签、预览单栏、按钮行横滚、不画重叠连线（大多 0.15 已有，这次补上最后两处）。
- 单测 / 实测：单测 139/139（卡塔那一节靠真机探针，长内容那节有 tests/long-content.test.mjs）；真机探针确认「套卡 → 台上 3 块（card:reinforce / card:zh / card:firstPerson）→ 关掉中文思考少一块 → 开回来 → × 也能拿掉 → 760px 宽下无手柄 / 无取消预设」。
- 新：**长内容折叠 / 展开 + 世界书本会话修改**（叠在 #17 上）。
  - 工作台：长块（超过 240 字或 8 行）默认收起，只渲染 3 行预览，点一下展开并聚焦；展开后输入框按内容自动增高，不再固定高度、在框里滚。块头有「展开 / 收起」，列表上方有「全部展开 / 长块全部收起」。正在编辑的块不会自动收起。折叠状态只存在面板本地。
  - 世界书：条目可以展开看全文（以前固定只显示 2 行）；关键词全部显示（以前只显示前 6 个）；超过 40 条可以「再显示」（以前只显示「… +N」，后面的看不到）。条目可以编辑（标题 / 关键词 / 内容）、删除、新增，改动写 `state.lore[会话]` 并带上 `custom` 标记，闸门照常读取，下一轮就生效。「还原成角色卡里的」会按卡引用重新编译。改名重编译（「我的名字」）不会覆盖改过的世界书。
  - 预设联动：保存为预设（包括「基于角色卡」的分层预设）时，改过的世界书整份存进预设的 `lore` 字段（`sanitizeLore` 只留匹配要用的字段）；套用时优先用它，不从卡现编译；导出 / 导入同样带上。**角色卡文件本身不会被改**。没改过就不存，行为和以前一样。
  - 单测见 `tests/long-content.test.mjs`。

## 0.15.1 — 2026-10-27
- 修：**工作台积木有时打不了字**。旧条目（没有 `bench`）在面板里每次渲染都会重新迁移一次，而迁移用的 `nextBenchKey` 带自增计数和随机后缀 —— 块 key 每次都变，React 就把整张卡片连同 textarea 卸载重建；textarea 一聚焦触发重渲染、key 又变，焦点立刻丢，于是打不了字（拖动一下或者加一块空积木、把工作台写回状态之后就又正常）。现在迁移用确定的 key（`m1`、`m2`…，和 `nextBenchKey` 的 `b` 前缀不冲突）。单测 `tests/bench-input.test.mjs`。
- 修：**打字时每按一个键都整份写两趟状态**。`patchBenchBlock` 收了 `immediate` 却没往下传、`setBench` 又写死成立即写 —— 每按一个键就 GET 一次再 POST 一次整个 `everyTurn`，并发写可能乱序、丢最后几个字。现在 `setBench` 收 `immediate`，打字走 700ms 去抖。
- 修：**拖动把手会框选文字**。`startDrag` 没拦默认行为，按住 ⋮⋮ 往下拖就是一次文字框选（沿途块名 / 文字被选中）。现在 `preventDefault()` + 拖动期间 `body.style.userSelect = 'none'`（结束还原）+ `pointercancel` 收尾（被系统打断时收尾但不落位）。
- 修：**旧条目迁移时，独立勾选的自动检查被换成积木自带的**。0.14 里 checks 是单独勾的（比如套了「中文思考」又手动取消「中文」检查，存的是 `checks: []`）；0.15 迁移会认成那块积木并用积木自带的 `checks`，一编辑保存就悄悄把检查又打开。现在认出单块积木时保留旧 `checks`（和积木自带的不一样就标「改过」）；塔的 `checks` 是各块并集、拆不回单块，对不上就退回成一块自定义块（文字和 `checks` 都原样保留）。单测 `tests/blocks.test.mjs`。
- 文档：0.15 的 CHANGELOG 里 #9 / #11 两条重复了（手写一条 + 移植时又追加一条），删掉重复的两条。
- 单测 131/131（本版 +4）。
## 0.15 — 2026-10-27
- **每轮注入改成「积木 / 积木塔 / 工作台」模型**（设计稿 `docs/mock/每轮注入积木.html`，规划 `docs/每轮注入-积木-规划.md`）。以前每轮注入是「首轮一段 + 之后每轮一段」两块大 textarea，拼什么全靠手写；现在拆成积木：
  - **积木**是内容块（一段话 + 可选的「只在首轮」段 + 要的自动检查 + 冲突优先级）；**塔**是积木的组合（内置：角色扮演套餐 / 角色扮演·首轮要求 / 中文思考 / 四段式 / 第一人称 / 角色扮演强化）；**工作台**是本会话实际拼出来的那一摞。**发送顺序 = 工作台从上到下的顺序**，和以前「首轮段在前、之后段在后」的语义一致。
  - 按钮行两组：塔（角色卡塔 + 我的塔 + 内置塔）和积木，按下 = 整座塔 / 整块积木进工作台，再点一次拿走；塔按钮有「按下 / 半亮（部分积木在台上）/ 小圆点（改过）/ 链环（和台上别的块内容重叠）」四态，鼠标悬停时和台上的块联动高亮。
  - 块卡片：拖动手柄 ⋮⋮、来源标签（内置 / 我的 / 自己写的 / 来自角色卡）、「改过」小点、首轮段、⋯ 菜单、×、每块独立 textarea、「冲突时以此为准」。塔框是虚线框，可折叠、可「拿走整组」。
  - **重叠**：两块内置积木内容重叠时（例如「四段式思考」和「中文思考」都要求四段），左侧画虚线连线 + 「重叠」标，窄屏改成块头标签；点标签上的「拿掉它」直接拿掉。
  - **预览**：成本行显示「第 1 轮 ≈N 字 · 之后 ≈M 字/轮 · 自动检查：…」，点「预览」出两栏（第 1 轮 / 之后每轮），每块一段、带来源色条，纯首轮块在第 2 轮那栏划掉，首尾带 `<background>` 外壳行。
  - **右键 / ⋯ 菜单三档保存范围**：保存到「某积木」（内置积木存成「我的版本」）／只改「塔」里的这块（原积木不动）／另存为新积木…；另有「把这个塔框存为新塔…」「把整个工作台存为新塔…」「放弃修改」「从工作台拿走」「重命名…」「删除…」「隐藏（设置里可找回）」。
  - **角色卡塔**：套着角色卡时按钮行出现「角色卡：<名字>」，放进工作台 = 一块「来自角色卡」的积木（卡的每轮提醒编译结果）；卡的中文思考 / 第一人称 / 角色提醒三个开关跟着出现在它下面。
  - **拖动排序**：Pointer Events 自己实现（影子挂 body、落点算插入位置、松手才改顺序、可拖进 / 拖出塔框），拖动和排序用 FLIP 滑动。
  - 数据层：`sanitizeEveryTurn` 把工作台编译成 `text` / `firstText` / `checks`（内核只认这三个字段，`gate.js` 一行没动）；旧版每轮注入自动迁移成工作台上的积木。新增 4 个路由 op：`block-save` / `block-delete`（带 `dryRun` 影响面）/ `tower-save` / `tower-delete`，加 `hidden-set`；`list` 多返回 `blocks` / `towers` / `hiddenBuiltins` / `everyTurnTowers` / `everyTurnBlocks`。删除积木时塔里自动留文字快照。
  - 新文件 `blocks.js`（纯模型：编译 / 迁移 / 去重 / 重叠），单测 `tests/blocks.test.mjs`（9 项）。
- 修：**工作台的动效乱跳**。三个原因：① FLIP 原来每次渲染都跑，切格 / 面板重排 / textarea 被拉高都会触发整屏滑动 —— 现在只在「工作台顺序真的变了」时跑、只比相对列表的位置、位移超过一块高度当布局抖动跳过；② 拖动落点指示器原来改 border 宽度，每移动一下整个列表抖 1px —— 改成 inset 阴影；③ 拖动 / 悬停每像素都 setState —— 加「值没变就不更新」。实测（monkey-patch `Element.animate` 计数）：打开格 0 次、新增积木 0 次、悬停 0 次、切格 0 次、↑↓ 换顺序 2 次（只动交换的两块）。
- 修：**纯净模式挡不住 `required: true` 的运行时上下文**（Agent Teams 的 `team:identity`、工作目录 `working-directory:current`），见 #9。做法：纯净模式挂载时把该作用域链上 `required` 的上下文正文临时置空（`renderContextSections` 会丢掉空正文），dispose 时还原；`step()` 里的 `refreshContext` 重算同样有效。单测 `tests/pure-required-contexts.test.mjs`。（移植自公开仓库 #10）
- 新：**注入审计 + 按名阻断**。宿主监听 `session/event` 和系统提示装配，把不在默认注入清单里、却真正进了模型的内容记成「疑似未登记注入」（消息按 `source.kind`，段 / 上下文按名字；纯净模式里被顶掉 / 抑制的不算）。「改写注入内容」面板新增一组，每条可「本会话阻断」或「全局记住」，写进 `state.injectionBlocks[会话 | '*']`。消息在 pre-step 丢（不论会话是否武装），段 / 上下文在注册表层面清掉（对 required 上下文和 step() 里的重算同样有效）；DSH 直接写进会话的（`developer:tool-registry` 等）标「只能记录」。状态路由新增 `audit`。新文件 `injection-audit.js`，单测 `tests/injection-audit.test.mjs`。（移植自公开仓库 #11）

## 0.14 — 2026-10-25
- 修：**取消预设也清开场对话**。之前「取消预设」故意保留开场对话，套过角色卡 / 预设之后开场白会一直留在草稿里；现在开场对话草稿也一起清空（会话已经开跑时只清草稿，已经写进历史的不动）。清空后头部下方出现「撤销」，8 秒内点它把取消前的全部放回：系统提示、闸门、工具、角色卡、世界书、故事记忆、每轮注入、左栏开关、工作区说明和开场对话。新增选择器 `data-prefill-preset-undo-bar` / `data-prefill-preset-undo`。单测 `tests/clear-preset.test.mjs`。
- **角色卡 = 预设的子集**。之前套卡（`applyCard`）和套预设（`applyPack`）是两条写入路径，各写各的系统提示 / 每轮注入 / 开场对话 / 世界书 / 故事记忆，规则还不一样（卡只在开场对话为空时填、取消预设保留开场对话），互相留残留。现在：
  - **分层**：默认 ← 角色卡编译结果 ← 预设覆盖 ← 本会话手改。角色卡编译成一个预设形状的稀疏对象（系统提示、闸门、工具、每轮注入、开场对话 + 世界书 / 故事记忆），和预设走**同一条**整体替换的写入路径（`applyLayered` → `presetPatch`）。内置预设、我的预设、角色卡、取消预设都只走这一条。
  - **只有一个套用入口**：头部预设下拉分三组「内置 / 我的预设 / 角色卡」，选哪个都整体替换（上一个的东西不留）。角色卡面板去掉「套用到本会话」，只留选卡 / 导入 / 导出 / 删除和「我的名字」（改名字会重新编译，只更新还是卡原样的格）。
  - **基于角色卡的预设**：套着卡另存为时默认勾「基于角色卡」，只存和卡不一样的格，其余套用时从卡现编译。没写的格 = 从卡来，写成 null / [] = 明确用默认。packs 路由 `save` / `import` 新增 `layered: true`（这种预设可以不带 `items`、可以存 `everyTurn: null`），下拉里这种预设用人像图标。
  - **选项搬回对应的格**：每轮提醒 / 中文思考 / 第一人称思考 → 「每轮注入」顶部的「角色卡：」一行（点一下 = 换成卡按这些选项编译的提醒）；开场白下拉 → 「开场对话」顶部（选一句 = 换掉第一条 AI 回答；手改第一条后下拉显示「已改过」）；带工具 / 纯角色扮演 → 「系统提示」顶部（按模式重新编译人设，闸门 / 工具跟着换）；工具白名单 → 「改写注入内容 → 工具放行」（卡上自带的白名单照旧生效）。世界书 / 故事记忆的勾选框去掉，用左栏开关。
  - **左栏**：世界书 / 故事记忆缩进挂在「角色卡」下，只在套用的卡带了它们时出现（窄屏标签同样）。设置不变。
  - **来源标签**：系统提示、每轮注入、开场对话、工作区说明、改写注入内容（工具）标题旁标「来自角色卡 / 来自预设 / 本会话改过」；套用时在 `state.slotSource[会话]` 记每格的来源和指纹，之后和当前值比。
  - **迁移**：旧预设 / 旧导出文件里 `card.opts` 的 greeting / reinforce / thinkZh / firstPerson / mode / tools 读的时候映射成编译选项，效果落到开场对话 / 每轮注入 / 系统提示 / 工具这几格；预设里本来就存了的格以预设为准。state 里的卡引用之后只带 `userName` / `lore` / `memory`。旧导出文件照样能导入。`sanitizeCardRef` 的 greeting 允许 -1（不要开场白，之前会被夹成 0）。
  - 角色卡只填格，不改通用功能（卡这一层没有改写注入内容、开关、工作区说明）。
  - 行为变化：套不带开场白的内置预设也会清空开场对话草稿（整体替换）；普通内置预设的系统提示模式按预设来（追加），不再沿用当前的接管。
  - 角色卡编译结果新增 `greetingTexts`（开场白全文）。
  - **删掉的选择器**：`data-prefill-card-apply`、`data-prefill-card-tools`、`data-prefill-card-lore`、`data-prefill-card-memory`。**搬走的选择器**（名字不变）：`data-prefill-card-greeting`（→ 开场对话，`<select>`，值 -1 = 不要、-2 = 已改过）、`data-prefill-card-mode`（→ 系统提示，`aria-checked`）、`data-prefill-card-reinforce` / `data-prefill-card-zh` / `data-prefill-card-firstperson`（→ 每轮注入，从勾选框变成按钮，`aria-pressed`）。**新增**：`data-prefill-source`、`data-prefill-nav-parent`、`data-prefill-preset-group`、`data-prefill-greeting-bar`、`data-prefill-everyturn-card`、`data-prefill-card-mode-row`、`data-prefill-save-on-card`。实测脚本的公用步骤加了 `card.mjs` 的 `applyCardPreset` / `setCardOptions`，run.mjs / whole-preset.mjs / clear-preset.mjs 已改用。
  - 单测 `tests/card-as-preset.test.mjs`。

## 0.13 — 2026-10-25
- **工作区说明（AGENTS.md / CLAUDE.md）**：卡片左栏新增一项（带启用开关，关掉 = 按原样发、设置保留），三种模式：原样（默认）/ 关闭（丢掉所有 `agent-instructions` 消息，含会话中途补发的）/ 改写（本会话第一条换成你的正文，source 保留 baseline 标记，所以只进历史一次、不每步重发；之后补发的丢掉）。只读显示 DSH 读到的原文。会话中途切换不改历史（前缀缓存不受影响），下一轮补一条说明告诉模型以新设置为准，卡片上有提示。预设 / 导出只带模式和改写正文，从不带文件原文；旧预设没有这一项 = 原样。高级「改写注入内容」里给 `agent-instructions` 写的改写，在这一项设了关闭 / 改写时不再叠加。新增 `workspace-instructions.js`、`state.workspaceInstructions`、`enabled.workspace`、pack 字段 `workspaceInstructions`；单测 `tests/workspace-instructions.test.mjs`。
- 修：注入清单里 `agent-instructions` 的说明原来写成「当前 agent 预设 / 人设的补充说明」，其实是工作区说明，改成「工作区说明（AGENTS.md / CLAUDE.md）」（中英）。

## 0.12 — 2026-10-25
- 修：**每轮注入有两个开关**。0.11 把开关搬到左栏，但面板里 0.11 之前那个「启用」勾选框还留着，两个开关写的是两套状态（`state.enabled[会话].everyTurn` vs `state.everyTurn[会话].enabled`）—— 勾选框关过之后，用左栏开关打开也会一轮都不注入（`everyTurnFor()` 要求 `entry.enabled === true`），而且芯片点是亮的、标题写「关」、还没有停用横幅。现在开关只剩左栏一个：面板里的勾选框删掉，打开开关时自动把旧值清成 true，读状态时旧值也算「关」。单测 `tests/enabled.test.mjs` 增补（含 client 与服务端规则逐值比对）。
- **开场对话里直接「从当前会话取」**：按钮挪进开场对话，取到的原话和回答直接变成可编辑的消息卡片；可选带上思维链、取「第 N 轮 到 第 M 轮」（N 缺省 1，M 留空 = 到最后；packs 路由 `from-session` 新增 `fromTurn`，只给 `toTurn` 的旧调用照旧）。列表里已经有内容时先问：替换 / 插在第 k 条后（默认末尾 = 追加）/ 取消；放进去之后几秒内可以撤销（清空也能撤销）。只改预设的开场对话草稿，不动本会话已经发出的历史。「另存为」只剩起名保存和导入导出；带上故事记忆摘要挪到「故事记忆」里（摘要不能晚于截取的末轮 M）。
- **大内容不卡**：长卡片（> 360 字或 > 6 行）默认折叠成预览，点「展开全文」才编辑；列表每批 40 条分批渲染；估算超过约 20k tok 先提醒再放进来；token 估算按原文缓存。实测 200 条（100 条长回答带长思维链，≈98.7k tok）套用后约 1.4 s 全部画完（含套用请求），期间没有 ≥ 50 ms 的长任务，100 条长卡片默认折叠。
- **芯片 / 卡片收放**：芯片是纯开关（再点一下收起，`aria-expanded`），点芯片不算「点外面」；卡片头部加 Lucide chevron-down 收起按钮；Esc / 点外面关闭（钉住时不关）。
- **钉住**：改用 Lucide `pin` 图标（未钉住描边、钉住填色强调色，`aria-pressed`，提示「钉住 / 取消钉住」，图标缺失才回落 📌）。钉住后鼠标离开卡片约 500 ms 缩成一个小标记（预设名 + 状态彩点），淡出的卡片不挡下面的对话；悬停或点标记恢复。正在卡片里打字、下拉菜单 / 放置确认 / 二次确认开着时不缩；尊重 `prefers-reduced-motion`。窄屏时头部右侧工具整组换行，关闭按钮不再单独掉行。
- 单测 `tests/card-ux.test.mjs`（范围切片、插在第 k 条后、摘要不晚于 M、大内容保护、结构 / 图标）。

## 0.11 — 2026-10-24
- **悬浮卡片**：点「预填装」芯片在输入框上方弹出卡片（宽 clamp(560px, 62vw, 920px)，高度不超过输入框上方的空间），左栏分项、右栏只显示一项，窄屏改成顶部标签；Esc / 点外面关闭，可钉住。按功能配色，正文限宽。
- **每项都有启用开关**：角色卡、世界书、故事记忆、系统提示、每轮注入、开场对话、改写注入内容可以单独关掉；关掉 = 停用但保留内容，再打开原样恢复。开关随预设保存、套用和导出。系统提示去掉「不改」模式，停用改用开关。新增 `enabled.js`，单测 `tests/enabled.test.mjs`。

## 0.10 — 2026-10-24
- **预设 = 面板下面全部内容**：角色卡、系统提示、每轮注入、开场对话、改写注入内容和工具权限都嵌进「预设」，保存时整套一起存、套用时整体替换（预设里没有的项恢复默认，不再保留上一个预设的残留）。角色卡只存引用（id + 套用选项），套用时按 id 现编译，世界书和故事记忆跟卡走；卡片已经删了就跳过这一项并提示。切换内置预设或取消预设时，上一个预设带来的角色卡 / 世界书 / 故事记忆 / 每轮注入一起归位，开场对话保留。导出文件同样带上角色卡引用、每轮注入配置和故事记忆摘要。
- 单测 `tests/preset-whole.test.mjs`。

## 0.9 — 2026-10-24
- **每轮注入自动收放**：注入方式新增「自动」（原来的「只注入前 N 轮」「一直注入」照旧）。每轮按规则检查上一轮思维链（中文占比、四段格式、四段是否漏进回答、第一人称），连续达标先试停、守得住才暂停，跑偏自动恢复，反复恢复就改成一直注入；面板显示状态和逐轮判定，可立即恢复 / 暂停。状态每轮从会话事件重算，不落盘。新增 `inject-auto.js`、packs 路由 `op: 'every-turn-status'`；内置每轮注入预设加 `checks`；角色卡勾了中文 / 第一人称思考时强化提醒默认自动。设计见 `docs/规划-每轮注入自动收放与预设带注入设置.md`。
- **预设带上每轮注入设置和故事记忆摘要**：「保存为预设」「从当前会话取」可以连同每轮注入的设置一起存（存设置不存注入原文），「从当前会话取」还可以带上故事记忆摘要（截轮时摘要不能晚于截取点）。pack 新增可选字段 `everyTurn`、`memorySeed`。
- 修：每轮注入的已注入次数原来记在内存里，插件重载后从 0 数，首轮专用段会再发一次；现在从会话历史数。
- 单测 `tests/inject-auto.test.mjs`（31 项，打分口径和 `metrics.json` 逐轮对齐，gate 端到端走真实 `step()`）。

## 0.8 — 2026-10-22
- **把会话存成预设**：预设管理里新增「从当前会话取」，把已经发生的对话（用户原话 + AI 回答，可选思维链，可只取前 N 轮）存成预设的开场对话，系统提示和工具权限一并保存；新会话套用后从那一轮接着聊。插件注入和工具调用不带。新增 `session-history.js`、packs 路由 `op: 'from-session'`（只读预览）。单测 `tests/session-history.test.mjs`。

## 0.7 — 2026-10-20
- **角色卡三期：故事记忆**。套了角色卡的会话每 8 轮（卡里 `extensions.dsh_prefill.memory.every` 可改）在后台总结一次前情：用当前会话的模型把旧记忆和这几轮的对话合并成四节摘要（人物与关系 / 已发生的事 / 约定与伏笔 / 当前状态，默认不超过 800 字），之后作为一条背景消息注入。总结不阻塞当前轮，下一轮起生效；同一版摘要只注入一次，避免历史里每轮堆一份。面板「角色卡」分区多了「故事记忆」开关和查看 / 手改 / 清空。新增路由 `/api/dsh-prefill/memory`，记忆文件在 `<DSH_HOME>/prefill/memory/`。没套角色卡的会话不受影响。
- 修故事记忆记录的模型名：route.model 已带 provider 前缀时不再重复拼（`cline-pass/cline-pass/…`，#4）。只影响记忆文件和面板里显示的模型名。
- 单测 `tests/story-memory.test.mjs`。

## 0.6 — 2026-10-18
- 预设和面板里的 emoji 换成 Lucide 开源图标（ISC，见 `THIRD_PARTY_NOTICES.md`）；内置预设字段 `emoji` → `icon`，文件预设里的 emoji 仍然能显示。
- **角色卡一期**（角色扮演模式扩展，不改动任何原有功能）：导入 SillyTavern V1/V2/V3 卡（JSON 或 PNG），选「带工具（Agent）」或「纯角色扮演」后套用。卡片编译成已有的东西：人设段（追加 / 接管）、开场白、工具放行、每轮提醒。新增 `character-cards.js`、路由 `/api/dsh-prefill/cards`、面板分区「角色卡」（默认折叠），卡片按工作区存在 `.dsh-prefill/cards/`。规格见 `docs/规划-角色卡.md`。
- **角色卡二期**：世界书关键词条目生效。套卡时编译成 `state.lore[会话]`，每轮扫最近 4 条对话（卡里有 `scan_depth` 就用卡的），命中的条目作为一条背景消息插在本轮用户消息前；支持次键逻辑、正则键、整词、概率（按会话 + 轮号确定性取随机）和长度预算。面板多一个「世界书」开关。PNG 卡导入时保存原图：列表和详情显示头像，可「导出 PNG」（写回 `chara` V2 + `ccv3` V3 两个块）。没套角色卡的会话不受影响。
- 测试素材：`samples/cards/` 放了 6 张现成社区卡（5 张 Foreverse 的 CC BY 4.0 卡 + SillyTavern 默认角色 Seraphina 的 PNG），单测 `node --test tests/character-cards.test.mjs`。
- 修每轮注入的「首轮专用段」：同一轮会经过注入点两次（双座位），旧代码按次数数轮，第二次就当成第 2 轮，新会话里首轮专用段经常发不出去。改成按轮号数。

## 0.5 — 2026-10-17
- 每轮注入新增「首轮专用」段 `firstText`：第 1 轮发它，之后发 `text`；新预设「角色扮演强化」。
- 首轮 / 「只注入前 N 轮」改按本会话已注入次数计，人格预设的开场白不再占掉第 1 轮。
- 注入消息形状固定为 `{kind:'prefill', prefill:'every-turn'|'inject'}`，不再借 runtime-context 的 source（之前每条都背着整份运行时上下文；接管模式下又借不到）。
- 修离线分析脚本在仓库整理后找不到 `tools/dump-session.mjs`。
- 实测补充：DeepSeek V4.1 Flash 与 step-5 对照（A0–E2b），以及「工具说明全换中文」对照（A2），结论更新在开发时的实测记录里。
## 0.4 — 2026-10-16

- 每轮注入做成**可选功能**：面板开关 + 4 个预设（中文思考 / 四段式 / 第一人称 / 简短思考）+ 只注入前 N 轮 + 新会话默认。
- 默认带背景外壳；补测 D1–D4（外壳对比、停注入后的保持情况）。

## 0.3 — 2026-10-15

- 系统提示新增**「替换正文·保留工具」**模式 + 中文版官方系统提示预设。
- 修复：预设卡片悬停跳动导致点击落空、只配每轮注入时注入不生效、用户文本含 `{{…}}` 导致装配报错、每轮注入重复插入（双座位 + 每步）。
- 思维链控制实测（DSH + step-5-preview，12 组 123 轮真实点击），结论见开发时的实测记录。

## 0.2 — 2026-10-15

- 预设卡片（纯净 / 自定义系统提示 / 7 个人格）、系统提示三模式（不改 / 追加 / 接管）。
- 用量与缓存面板、新手说明与示例、面板改版。

## 0.1 — 2026-09-27

- 首版：预填装包（按工作区存取、导入导出）、客户端草稿区编辑器、注入闸门与工具放行、会话模式徽标。
- 纯净态完全接管 `pure-preset`（该目录现归档于 [`legacy/pure-preset/`](legacy/pure-preset/README.md)）。
- 消掉 `complete:true` 撞车的崩溃级隐患；针对性端到端测试（真实对话）落地。
