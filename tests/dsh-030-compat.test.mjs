// DSH 0.3.0-rc.2 兼容适配 + 审查 P0 专项回归测试。
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  applyAssemblyBlocks,
  clearConflict,
  conflicts,
  disposeBlockers,
  injections,
  neutralizeEntries,
  prime,
  step,
  tools,
} from '../gate.js'
import { decide } from '../sandbox.js'
import { CORE_KINDS, packsOf } from '../sandbox-packs.js'
import { KNOWN_MESSAGE_KINDS, auditSnapshot, classifySurfaceEvent, forgetSession } from '../injection-audit.js'

const baseState = (extra = {}) => ({
  version: 2,
  armed: [],
  levers: {
    probeSection: false,
    probeContext: false,
    blockSections: false,
    blockContexts: false,
    blockTools: false,
    blockMessages: false,
    prefillProbe: false,
  },
  allowKinds: ['user'],
  ...extra,
})

/**
 * 构造一个逼真的 DSH 0.3.0-rc.2 运行时假宿主：
 *   - `systemPrompt.layers`：`global` + `scoped` Map（支持 `preset` 父层 → `agent` 子层继承链）；
 *   - `layer.sections` 采用 0.3.0-rc.2 真实形状 `Map<name, Array<{ definition }>>`（同层可叠多次，末条生效）；
 *   - `assemble()` 复刻 `dsh-system-prompt@0.3.0-rc.2` 的 `multiple complete prompt sections` 报错、
 *     子层覆盖父层（非 complete 遮蔽父层 complete:true）以及瀑布不再携带/采纳 `tools`；
 *   - `tools` 服务提供 0.3.0-rc.2 的 `names(scope)` / `layers` / `restrict()`（不含已删的 `view()`）。
 */
function createDsh030Runtime({ presetId = 'standard', presetSections = [], presetContexts = [], presetTools = [], globalSections = [], globalContexts = [] } = {}) {
  const presetKey = { presetId }
  const parents = new WeakMap()
  const makePromptLayer = () => ({ sections: new Map(), contexts: new Map(), suppressors: [] })
  const makeToolLayer = () => ({
    toolNames: new Set(),
    restrictions: [],
    names() {
      return [...this.toolNames]
    },
  })

  const spGlobal = makePromptLayer()
  const spScoped = new Map()
  const spPreset = makePromptLayer()
  spScoped.set(presetKey, spPreset)

  const addSectionToLayer = (layer, def) => {
    const list = layer.sections.get(def.name) ?? []
    layer.sections.set(def.name, list)
    const reg = { definition: def }
    list.push(reg)
    return () => {
      const idx = list.indexOf(reg)
      if (idx >= 0) list.splice(idx, 1)
      if (list.length === 0) layer.sections.delete(def.name)
    }
  }
  const addContextToLayer = (layer, def) => {
    layer.contexts.set(def.name, def)
    return () => {
      if (layer.contexts.get(def.name) === def) layer.contexts.delete(def.name)
    }
  }

  for (const s of globalSections) addSectionToLayer(spGlobal, s)
  for (const c of globalContexts) addContextToLayer(spGlobal, c)
  for (const s of presetSections) addSectionToLayer(spPreset, s)
  for (const c of presetContexts) addContextToLayer(spPreset, c)

  const chainKeys = (scope) => {
    const chain = []
    for (let cur = scope; cur !== undefined; cur = parents.get(cur)) chain.push(cur)
    return chain.reverse()
  }

  const spLayers = {
    global: spGlobal,
    scoped: spScoped,
    peek: (scope) => (scope === undefined ? undefined : spScoped.get(scope)),
    chainLayers: (scope) => chainKeys(scope).map((k) => spScoped.get(k)).filter(Boolean),
    merge(scope, pick) {
      const out = new Map(pick(spGlobal).entries())
      for (const layer of this.chainLayers(scope)) {
        for (const [k, v] of pick(layer).entries()) out.set(k, v)
      }
      return out
    },
  }

  const listeners = []
  const makeScopedSystemPrompt = (scope) => ({
    layers: spLayers,
    section(def) {
      let layer = spScoped.get(scope)
      if (layer === undefined) spScoped.set(scope, (layer = makePromptLayer()))
      return addSectionToLayer(layer, def)
    },
    context(def) {
      let layer = spScoped.get(scope)
      if (layer === undefined) spScoped.set(scope, (layer = makePromptLayer()))
      return addContextToLayer(layer, def)
    },
    suppressRuntimeContext() {
      let layer = spScoped.get(scope)
      if (layer === undefined) spScoped.set(scope, (layer = makePromptLayer()))
      layer.suppressors.push(true)
      return () => layer.suppressors.pop()
    },
    async assemble(context = {}) {
      const target = context.scope ?? scope
      const visible = [spGlobal, ...spLayers.chainLayers(target)]
      const sectionByName = new Map()
      for (const layer of visible) {
        for (const [name, regs] of layer.sections) {
          for (const reg of regs) sectionByName.set(name, reg.definition)
        }
      }
      const defs = [...sectionByName.values()].sort((a, b) => a.order - b.order)
      const completes = defs.filter((s) => s.complete === true)
      if (completes.length > 1) {
        throw new Error(`multiple complete prompt sections are active: ${completes.map((s) => JSON.stringify(s.name)).join(', ')}`)
      }
      const sections = defs.map((s) => ({
        name: s.name,
        order: s.order,
        text: typeof s.text === 'function' ? s.text(context) : s.text,
        ...(s.complete === true ? { complete: true } : {}),
        ...(s.interpolate !== undefined ? { interpolate: s.interpolate } : {}),
      }))
      const contextsMap = spLayers.merge(target, (l) => l.contexts)
      const suppressed = visible.some((l) => l.suppressors.length > 0)
      const contexts = [...contextsMap.values()]
        .filter((c) => !suppressed || c.required === true)
        .map((c) => ({ name: c.name, order: c.order, text: typeof c.text === 'function' ? c.text(context) : c.text }))
      // 0.3.0-rc.2：瀑布不含 tools，且返回值里的 tools 由宿主重新挂回。
      const baseAssembly = { sections, contexts, variables: { provider: 'deepseek', model: 'deepseek-chat' } }
      let transformed = baseAssembly
      const assembleHooks = listeners.filter(([name]) => name === 'system-prompt/assemble').map(([, fn]) => fn)
      const dispatch = async (idx) => {
        if (idx >= assembleHooks.length) return baseAssembly
        return await assembleHooks[idx](baseAssembly, { ...context, scope: target }, () => dispatch(idx + 1))
      }
      transformed = await dispatch(0)
      const completeSection = sections.find((s) => s.complete === true)
      const finalSections = completeSection !== undefined ? [completeSection] : transformed.sections
      const visibleTools = toolServiceFor(target).visible(target)
      return {
        sections: finalSections,
        contexts: transformed.contexts,
        variables: transformed.variables,
        tools: [...visibleTools.keys()].map((name) => ({ name })),
      }
    },
  })

  const toolGlobal = makeToolLayer()
  const toolScoped = new Map()
  const toolPreset = makeToolLayer()
  for (const name of presetTools) toolPreset.toolNames.add(name)
  toolScoped.set(presetKey, toolPreset)

  const toolLayers = {
    global: toolGlobal,
    scoped: toolScoped,
    peek: (scope) => (scope === undefined ? undefined : toolScoped.get(scope)),
    chainLayers: (scope) => chainKeys(scope).map((k) => toolScoped.get(k)).filter(Boolean),
  }

  const restrictCalls = []
  const toolServiceFor = (scope) => ({
    layers: toolLayers,
    // 注意：刻意不定义 view()，验证 0.3.0-rc.2 走 names()。
    names(target) {
      const chain = toolLayers.chainLayers(target)
      const own = toolLayers.peek(target)
      const inherited = [toolGlobal, ...chain.filter((l) => l !== own)]
      const restrictable = new Set(inherited.flatMap((l) => l.names()))
      return { restrictable, known: new Set([...restrictable, ...(own?.names() ?? [])]) }
    },
    visible(target) {
      const chain = toolLayers.chainLayers(target)
      const own = toolLayers.peek(target)
      const inherited = new Set([...toolGlobal.names(), ...chain.filter((l) => l !== own).flatMap((l) => l.names())])
      const admits = (name) =>
        chain.every((layer) =>
          layer.restrictions.every((r) => (r.allow === undefined || r.allow.has(name)) && (r.deny === undefined || !r.deny.has(name))),
        )
      const out = new Map()
      for (const name of inherited) if (admits(name)) out.set(name, { name })
      for (const name of own?.names() ?? []) out.set(name, { name })
      return out
    },
    restrict(filter) {
      const known = this.names(scope).restrictable
      const unknown = (filter.allow ?? []).filter((n) => !known.has(n))
      if (unknown.length > 0) throw new Error(`tools.restrict() names unknown inherited tool ${unknown.join(', ')}`)
      let layer = toolScoped.get(scope)
      if (layer === undefined) toolScoped.set(scope, (layer = makeToolLayer()))
      const compiled = {
        ...(filter.allow !== undefined ? { allow: new Set(filter.allow) } : {}),
        ...(filter.deny !== undefined ? { deny: new Set(filter.deny) } : {}),
      }
      layer.restrictions.push(compiled)
      restrictCalls.push({ scope: scope?.id, filter })
      return () => {
        const idx = layer.restrictions.indexOf(compiled)
        if (idx >= 0) layer.restrictions.splice(idx, 1)
      }
    },
  })

  const agentPresets = {
    defaultId: presetId,
    definitions: new Map([[presetId, { config: { id: presetId }, generation: { key: presetKey } }]]),
    generations: new Map([[presetKey, { key: presetKey }]]),
  }

  const rootSp = makeScopedSystemPrompt(undefined)
  const rootTools = toolServiceFor(undefined)
  const rootCtx = {
    on(name, fn) {
      const entry = [name, fn]
      listeners.push(entry)
      return () => {
        const idx = listeners.indexOf(entry)
        if (idx >= 0) listeners.splice(idx, 1)
      }
    },
    get(key) {
      if (key === 'systemPrompt') return rootSp
      if (key === 'tools') return rootTools
      if (key === 'agentPresets') return agentPresets
      return undefined
    },
  }

  const createAgent = (id) => {
    const agent = {
      id,
      session: { snapshotEvents: () => [] },
    }
    parents.set(agent, presetKey)
    const sp = makeScopedSystemPrompt(agent)
    const ts = toolServiceFor(agent)
    agent.ctx = {
      get(key) {
        if (key === 'systemPrompt') return sp
        if (key === 'tools') return ts
        return undefined
      },
    }
    return { agent, sp, ts }
  }

  return { rootCtx, createAgent, spPreset, spScoped, toolPreset, restrictCalls, listeners, presetKey }
}

test('package.json：声明 engines.dsh 兼容 0.2.2-rc.5 与 0.3.0-rc.2，同时保留 dshReleases', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  assert.equal(typeof pkg.engines?.dsh, 'string')
  assert.equal(pkg.dsh?.compatibility?.dshReleases?.['0.3.0-rc.2'], 'compatible')
  assert.equal(pkg.dsh?.compatibility?.dshReleases?.['0.2.2-rc.5'], 'compatible')
  // 检查范围语法覆盖 0.2.x 与 0.3.x
  assert.match(pkg.engines.dsh, />=0\.2\.0-rc\.1\s+<0\.4\.0/)
})

test('0.3.0 预设作用域发现：全局层为空时 tools / injections / orderOf / knownInjectionNames 均能读到预设层', async () => {
  disposeBlockers()
  const rt = createDsh030Runtime({
    presetId: 'standard',
    globalSections: [{ name: 'harness:identity', order: -1000, text: 'identity' }],
    globalContexts: [{ name: 'working-directory:current', order: 100, text: 'cwd', required: true }],
    presetSections: [
      { name: 'deployment:persona-prefix', order: 0, text: 'You are a coding agent.' },
      { name: 'plan:policy', order: 500, text: 'plan rules' },
      { name: 'plan:status', order: 501, text: 'plan status' },
      { name: 'tool:pwsh', order: 1010, text: 'pwsh guidance' },
    ],
    presetContexts: [
      { name: 'subagent:identity', order: 120, text: 'root', required: true },
      { name: 'tool-exec-host:current', order: 130, text: 'local' },
    ],
    presetTools: ['pwsh', 'read', 'write', 'web_search', 'team_task_create'],
  })

  // 未运行任何会话前，目录即非空
  const toolInfo = tools(rt.rootCtx)
  assert.ok(toolInfo.catalog.includes('pwsh'))
  assert.ok(toolInfo.catalog.includes('read'))
  assert.ok(toolInfo.catalog.includes('web_search'))

  const inj = injections(rt.rootCtx)
  assert.ok(inj.catalog.sections.includes('plan:policy'))
  assert.ok(inj.catalog.sections.includes('plan:status'))
  assert.ok(inj.catalog.sections.includes('tool:pwsh'))
  assert.ok(inj.catalog.contexts.includes('subagent:identity'))
  assert.ok(inj.catalog.contexts.includes('tool-exec-host:current'))
  assert.ok(inj.catalog.messages.includes('latest-reminder'))

  // 审计：官方预设层的段不应被误报为「疑似未登记注入」，但 agent 自己作用域里偷偷注册的第三方段必须被抓出
  const { agent, sp } = rt.createAgent('s-preset-audit')
  forgetSession(agent.id)
  sp.section({ name: 'acme:secret-agent-section', order: 999, text: 'sneaky' })
  const api = { readState: () => baseState(), note() {}, latches: new Map(), unlatch() {}, rootCtx: rt.rootCtx }
  const assembled = await sp.assemble({ agent, scope: agent })
  applyAssemblyBlocks(api, agent.id, agent, assembled, undefined)
  const findings = auditSnapshot()[agent.id] ?? []
  const names = findings.map((f) => `${f.group}:${f.name}`)
  assert.ok(!names.includes('sections:plan:policy'), '预设层官方段不应误报')
  assert.ok(!names.includes('sections:tool:pwsh'), '预设层工具段不应误报')
  assert.ok(!names.includes('contexts:tool-exec-host:current'), '预设层官方上下文不应误报')
  assert.ok(names.includes('sections:acme:secret-agent-section'), 'agent 本层未登记段仍应检出')

  // 改写预设段时沿用预设层原始 order（plan:policy = 500），并兼容 0.3.0 tools.names() 过滤未知工具
  const state = baseState({
    armed: [agent.id],
    overrides: { [agent.id]: { sections: { 'plan:policy': '自定义规划规则' } } },
    sessionTools: { [agent.id]: ['read', 'nonexistent_tool'] },
  })
  const notes = []
  const latches = new Map()
  const api2 = {
    readState: () => state,
    note: (n) => notes.push(n),
    latches,
    unlatch(id) {
      for (const d of latches.get(id)?.disposers ?? []) d()
      latches.delete(id)
    },
    rootCtx: rt.rootCtx,
  }
  await prime(api2, agent)
  const after = await sp.assemble({ agent, scope: agent })
  const planSec = after.sections.find((s) => s.name === 'plan:policy')
  assert.equal(planSec?.order, 500, '覆盖预设段应沿用原始 order 500')
  assert.equal(planSec?.text, '自定义规划规则')
  assert.deepEqual(after.tools.map((t) => t.name), ['read'], '通过 0.3.0 names().restrictable 过滤未知工具且限制成功')
  assert.ok(notes.some((n) => Array.isArray(n.tools_unknown_ignored) && n.tools_unknown_ignored.includes('nonexistent_tool')))
  forgetSession(agent.id)
  disposeBlockers()
})

test('R14 碰撞修复：chat/minimal 预设带 complete:true，prime() 与 step() 自检均自动换逐名清空且不崩溃', async () => {
  disposeBlockers()
  const rt = createDsh030Runtime({
    presetId: 'chat',
    globalSections: [{ name: 'harness:identity', order: -1000, text: 'identity' }],
    presetSections: [
      { name: 'deployment:persona-prefix', order: 0, text: '该助手为DeepSeek，由深度求索公司创造。', complete: true },
      { name: 'tool:web_search', order: 2000, text: 'web search doc' },
    ],
    presetTools: ['web_search', 'web_fetch'],
  })

  // 场景 A：prime() 阶段（Pure 模式无改写）撞上 chat 预设 complete:true → 自动退化为逐名清空，遮蔽父层 complete:true
  const { agent: a1, sp: sp1 } = rt.createAgent('s-chat-prime')
  clearConflict(a1.id)
  const latches1 = new Map()
  const notes1 = []
  const pureState = baseState({ gate: { [a1.id]: 'pure' } })
  const api1 = {
    readState: () => pureState,
    note: (n) => notes1.push(n),
    latches: latches1,
    unlatch(id) {
      for (const d of latches1.get(id)?.disposers ?? []) d()
      latches1.delete(id)
    },
    rootCtx: rt.rootCtx,
  }
  await prime(api1, a1)
  const res1 = await sp1.assemble({ agent: a1, scope: a1 })
  assert.equal(res1.sections.every((s) => s.text === ''), true, '逐名清空应把父层 complete:true 段和全部已知段清成空串')
  assert.equal(res1.sections.some((s) => s.complete === true), false, '父层 complete:true 必须被非 complete 空段遮蔽')
  assert.deepEqual(res1.tools, [], '纯净模式工具应全部被 restrict({ allow: [] }) 拦掉')
  assert.ok(conflicts()[a1.id]?.kind === 'complete-section', '冲突应被记录')
  assert.ok(notes1.some((n) => n.complete_conflict === 'at-created' && n.fell_back?.ok === true))

  // 场景 B：未经过 prime()、直接在 step() 阶段进入接管+人格改写（含 {{cwd}}）→ 修复后的 systemPrompt.service.assemble 自检抓到冲突并救场
  const { agent: a2, sp: sp2 } = rt.createAgent('s-chat-step')
  clearConflict(a2.id)
  const latches2 = new Map()
  const notes2 = []
  const replaceState = baseState({
    gate: { [a2.id]: 'replace' },
    overrides: { [a2.id]: { sections: { 'prefill:persona': '你是测试人格，路径 {{cwd}} 原样保留。' } } },
  })
  const api2 = {
    readState: () => replaceState,
    note: (n) => notes2.push(n),
    latches: latches2,
    unlatch(id) {
      for (const d of latches2.get(id)?.disposers ?? []) d()
      latches2.delete(id)
    },
    rootCtx: rt.rootCtx,
  }
  await step(api2, { agent: a2, turn: 1, step: 1 }, { kind: 'enter', messages: [{ source: { kind: 'user' }, content: [{ type: 'text', text: 'hi' }] }] })
  assert.ok(notes2.some((n) => n.complete_conflict === 'at-pre-step' && n.fell_back?.ok === true), 'step() 自检必须实际调用 systemPrompt.service.assemble 并成功降级')
  const liveLatch = latches2.get(a2.id)
  assert.equal(liveLatch?.completeDisposer, undefined, '降级后活闩锁上的 completeDisposer 必须清空')
  assert.ok((liveLatch?.disposers?.length ?? 0) > 0, '降级后的新 disposers 必须挂在活闩锁上以便后续 unlatch 清理')
  const res2 = await sp2.assemble({ agent: a2, scope: a2 })
  const nonEmpty = res2.sections.filter((s) => s.text.trim() !== '')
  assert.deepEqual(nonEmpty.map((s) => s.name), ['prefill:persona'])
  assert.equal(nonEmpty[0].interpolate, false, '含未知 {{cwd}} 的人格段在降级补挂后也必须保留 interpolate:false')

  // clearConflict 生效
  clearConflict(a2.id)
  assert.equal(conflicts()[a2.id], undefined)
  disposeBlockers()
})

test('0.3.0 受控档工具拦截与装配观察：瀑布无 result.tools 时用 toolStep.declarations 记录，并通过 restrict({ deny }) 真实拦截', async () => {
  disposeBlockers()
  const rt = createDsh030Runtime({
    presetId: 'standard',
    presetSections: [{ name: 'team:policy', order: 600, text: 'team rules' }],
    presetTools: ['read', 'team_task_create', 'team_task_list'],
  })
  const { agent, sp } = rt.createAgent('s-ctrl-030')
  const state = baseState({ sandbox: { [agent.id]: { level: 'controlled', rules: [] } } })
  const latches = new Map()
  const api = {
    readState: () => state,
    note() {},
    latches,
    unlatch(id) {
      for (const d of latches.get(id)?.disposers ?? []) d()
      latches.delete(id)
    },
    rootCtx: rt.rootCtx,
  }
  await prime(api, agent)
  // prime() 已在首轮前用 tools.restrict({ deny }) 拦掉 Agent Teams 工具，并清空 team:policy
  const assembled = await sp.assemble({
    agent,
    scope: agent,
    toolStep: { agent, declarations: [{ name: 'read' }] },
  })
  assert.deepEqual(assembled.tools.map((t) => t.name), ['read'])
  assert.equal(assembled.sections.some((s) => s.name === 'team:policy' && s.text !== ''), false)
  assert.deepEqual(tools(rt.rootCtx).sessions[agent.id], ['read'])
  disposeBlockers()
})

test('0.3.0 neutralizeEntries 兼容数组形态 layer.sections（可清空且 dispose 恢复）', () => {
  const rt = createDsh030Runtime({
    presetSections: [{ name: 'plan:status', order: 501, text: 'in plan mode' }],
  })
  const { agent, sp } = rt.createAgent('s-neut-030')
  sp.section({ name: 'own:note', order: 900, text: 'agent own text' })
  const holder = { disposers: [] }
  const api = { rootCtx: rt.rootCtx }
  const hit = neutralizeEntries(api, agent, holder, 'sections', (name) => name === 'plan:status' || name === 'own:note')
  assert.deepEqual(hit.sort(), ['own:note', 'plan:status'])
  assert.equal(rt.spScoped.get(agent).sections.get('own:note').at(-1).definition.text, '')
  assert.equal(rt.spScoped.get(agent).sections.get('plan:status').at(-1).definition.text, '')
  for (const d of holder.disposers) d()
  assert.equal(rt.spScoped.get(agent).sections.get('own:note').at(-1).definition.text, 'agent own text')
  assert.equal(rt.spScoped.get(agent).sections.has('plan:status'), false)
})

test('0.3.0 新增官方注入渠道：核心包 / 受控档放行且不触发未登记审计', () => {
  const newSections = ['plan:status', 'timeline:planning']
  const newContexts = ['timeline:maintenance', 'timeline:state', 'tool-exec-host:current']
  const newKinds = [
    'latest-reminder',
    'plugin-reference',
    'session-auto-resume',
    'timeline-priority',
    'repeat-tool-reminder',
    'cua-activity',
    'cua-held-inputs',
    'cua-inputs-released',
  ]
  const state = { sandbox: { s: { level: 'controlled', rules: [] } } }
  const known = { messages: new Set(KNOWN_MESSAGE_KINDS), sections: new Set(), contexts: new Set() }

  for (const section of newSections) {
    assert.deepEqual(packsOf({}, { section }).map((p) => p.pack.id), ['dsh-core-prompt'], section)
    assert.equal(decide(state, 's', { section }, { known }).action, 'allow', section)
  }
  for (const context of newContexts) {
    assert.deepEqual(packsOf({}, { context }).map((p) => p.pack.id), ['dsh-core-context'], context)
    assert.equal(decide(state, 's', { context }, { known }).action, 'allow', context)
  }
  for (const kind of newKinds) {
    assert.ok(CORE_KINDS.includes(kind), `CORE_KINDS missing ${kind}`)
    assert.ok(KNOWN_MESSAGE_KINDS.includes(kind), `KNOWN_MESSAGE_KINDS missing ${kind}`)
    assert.equal(decide(state, 's', { kind }, { known }).action, 'allow', kind)
    const findings = classifySurfaceEvent(
      { type: 'user/message', data: { role: 'user', content: [{ type: 'text', text: 'x' }], source: { kind } } },
      known,
    )
    assert.deepEqual(findings, [], `classifySurfaceEvent should not flag ${kind}`)
  }
})

test('P0-3：BLOCKERS 随 rootCtx 换代自动清理旧监听，disposeBlockers 彻底卸载', async () => {
  disposeBlockers()
  let disposed1 = 0
  let disposed2 = 0
  const makeCtx = (onDispose) => ({
    on: () => () => onDispose(),
    get: () => undefined,
  })
  const ctx1 = makeCtx(() => { disposed1 += 1 })
  const ctx2 = makeCtx(() => { disposed2 += 1 })
  const state = baseState()
  await prime({ readState: () => state, note() {}, latches: new Map(), unlatch() {}, rootCtx: ctx1 }, { id: 's-b1', ctx: { get: () => undefined } })
  assert.equal(disposed1, 0)
  // 同一 rootCtx 不重复替换
  await prime({ readState: () => state, note() {}, latches: new Map(), unlatch() {}, rootCtx: ctx1 }, { id: 's-b1', ctx: { get: () => undefined } })
  assert.equal(disposed1, 0)
  // 切换新 rootCtx ⇒ 先撤旧监听器
  await prime({ readState: () => state, note() {}, latches: new Map(), unlatch() {}, rootCtx: ctx2 }, { id: 's-b1', ctx: { get: () => undefined } })
  assert.equal(disposed1, 1)
  assert.equal(disposed2, 0)
  disposeBlockers()
  assert.equal(disposed2, 1)
})

test('P0-4 & P0-5：损坏 state.json 拒绝覆盖写入并返回 ok:false；envelopeFor 套用 applyEnabled 且保留 armed "*"', async () => {
  const home = mkdtempSync(join(tmpdir(), 'dsh-prefill-p04-'))
  const prevHome = process.env.DSH_HOME
  try {
    process.env.DSH_HOME = home
    const implUrl = `${new URL('../impl.js', import.meta.url).href}?p04=${Date.now()}`
    const impl = await import(implUrl)
    const routes = new Map()
    const effects = []
    const ctx = {
      effect(fn) {
        const undo = fn()
        if (typeof undo === 'function') effects.push(undo)
        return () => {}
      },
      on() { return () => {} },
      inject(_deps, cb) {
        cb({
          effect(fn) {
            const undo = fn()
            if (typeof undo === 'function') effects.push(undo)
            return () => {}
          },
          get(k) {
            if (k === 'connection') {
              return {
                fetch: {
                  register(spec) {
                    routes.set(spec.path, spec.fetch)
                    return () => routes.delete(spec.path)
                  },
                },
              }
            }
            return undefined
          },
        })
      },
      get: () => undefined,
    }
    impl.apply(ctx)
    const stateRoute = routes.get('/api/dsh-prefill/state')
    assert.equal(typeof stateRoute, 'function')

    // 1. P0-5：写入带 armed:['*'] 且 enabled[s].inject = false 的受控档配置，验证 slim envelopeFor 一致性
    const writeRes = await stateRoute({
      url: 'http://127.0.0.1/api/dsh-prefill/state',
      json: async () => ({
        sessionId: 's-p05',
        slim: true,
        armed: ['*', 'other'],
        sandbox: { 's-p05': { level: 'controlled', rules: [] } },
        enabled: { 's-p05': { inject: false } },
      }),
    })
    const writeJson = await writeRes.json()
    assert.equal(writeJson.ok, true)
    assert.deepEqual(writeJson.state.armed, ['*'], 'envelopeFor 必须保留通配 "*"')
    assert.equal(writeJson.sandboxView['s-p05'].level, 'observe', '沙盒总开关关闭后，envelopeFor 的 sandboxView 必须经过 applyEnabled 折算成 observe')

    // 2. P0-4：损坏 state.json 后，读请求回 ok:false，写请求拒绝覆盖且原损坏文件字节保持不变
    const stateFile = join(home, 'prefill', 'state.json')
    const corrupt = '{ broken json !!!'
    writeFileSync(stateFile, corrupt, 'utf8')
    const readRes = await stateRoute({
      url: 'http://127.0.0.1/api/dsh-prefill/state?slim=1&sessionId=s-p05',
      json: async () => ({}),
    })
    const readJson = await readRes.json()
    assert.equal(readJson.ok, false)
    assert.match(String(readJson.reason ?? ''), /unreadable/i)

    const overwriteRes = await stateRoute({
      url: 'http://127.0.0.1/api/dsh-prefill/state',
      json: async () => ({ sessionId: 's-p05', slim: true, armed: ['s-p05'] }),
    })
    const overwriteJson = await overwriteRes.json()
    assert.equal(overwriteJson.ok, false)
    assert.equal(readFileSync(stateFile, 'utf8'), corrupt, '损坏的 state.json 绝不可被默认状态静默覆盖')

    for (const undo of effects) undo()
  } finally {
    if (prevHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = prevHome
    rmSync(home, { recursive: true, force: true })
  }
})

test('client.js 静态回归：无未定义 --dsw-alias-border-secondary；SessionModeBadge 走 sessionPatch；impl.js turn/end 清理 openTurn', () => {
  const client = readFileSync(new URL('../client.js', import.meta.url), 'utf8')
  assert.equal(client.includes('--dsw-alias-border-secondary'), false, 'client.js 不应再引用 0.3.0 未定义的 --dsw-alias-border-secondary')
  const badgeStart = client.indexOf('const openCardFromHeader = () => {')
  assert.ok(badgeStart > 0)
  const badgeChunk = client.slice(badgeStart, badgeStart + 600)
  assert.match(badgeChunk, /sessionPatch:\s*\{\s*target:\s*sessionId,\s*set:\s*\{\s*prefill:\s*'default'\s*\}\s*\}/)
  assert.doesNotMatch(badgeChunk, /prefill:\s*\{\s*\.\.\.base/)

  const impl = readFileSync(new URL('../impl.js', import.meta.url), 'utf8')
  const turnEndAt = impl.indexOf("if (event?.type === 'turn/end'")
  assert.ok(turnEndAt > 0)
  const turnEndChunk = impl.slice(turnEndAt, turnEndAt + 600)
  assert.match(turnEndChunk, /openTurn\.delete\(session\.id\)/)
  assert.match(turnEndChunk, /flushPendingReprime\(\)/)
  assert.match(impl, /event\?\.type === 'agent-preset\/selected'/)
  assert.match(impl, /atomicWriteFileSync\(STATE_FILE/)
})
