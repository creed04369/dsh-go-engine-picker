// 原生「搜索引擎」胶囊：点开是引擎列表，点一行直接写 dsh-free-search 的
// provider 配置（走宿主 ctx.settings，不碰 HTTP、不需要 token）。
// 列表显示哪些引擎，跟随「免费搜索」设置页里勾选的「全局启用的搜索引擎」，
// 不在卡片里另造一份开关；面板里的「管理显示」改的是同一份配置。
export const name = 'dsh-go-engine-picker'

// dsh-free-search 的配置条目 id（profile 组合里的 entry id）。
const NS = 'web-search-free'

// 引擎 id → 显示名；顺序即列表顺序。数据取自 dsh-free-search 客户端的 ENGINES。
const ENGINES = [
  ['auto', '智能路由'],
  ['multi', '混合搜索'],
  ['ddg', 'DuckDuckGo · HTML'],
  ['ddg-lite', 'DuckDuckGo · Lite'],
  ['bing', 'Bing'],
  ['anysearch', 'AnySearch · AI'],
  ['searxng', 'SearXNG · 元搜索'],
  ['degoog', 'Degoog · 自建聚合'],
  ['exa', 'Exa'],
  ['tavily', 'Tavily'],
  ['keenable', 'Keenable'],
  ['firecrawl', 'Firecrawl'],
  ['parallel', 'Parallel'],
  ['brave', 'Brave Search'],
  ['zhipu', 'Zhipu · 智谱搜索'],
  ['perplexity', 'Perplexity'],
  ['serpbase', 'SerpBase · Google'],
  ['serper', 'Serper.dev · Google'],
  ['serply', 'Serply · Google'],
  ['outcrawl', 'Outcrawl'],
  ['google', 'Google · 自定义搜索'],
  ['metaso', 'Metaso · 秘塔搜索'],
  ['yandex', 'Yandex · 搜索 API'],
  ['yuanbao', '腾讯元宝 · 搜索'],
  ['specstream', 'SpecStream'],
  ['tapline', 'Tapline'],
  ['deepseek-official', 'DeepSeek Official'],
  ['deepseek-tools', 'DeepSeek Tools API'],
  ['you', 'You.com'],
  ['baidu', 'Baidu · 百度千帆'],
  ['baidu-html', 'Baidu · 百度网页'],
  ['so360', '360 搜索'],
  ['sogou', '搜狗'],
  ['wechat', '微信文章 · 搜狗'],
  ['toutiao', '今日头条'],
  ['kimi', 'Kimi · Moonshot'],
  ['aliyun', 'Aliyun · 百炼'],
  ['doubao', 'Doubao · 豆包搜索'],
  ['tinyfish', 'TinyFish'],
  ['jina', 'Jina · 搜索'],
  ['agy', 'Antigravity · agy'],
  ['openai', 'OpenAI · 内置搜索'],
  ['gemini', 'Gemini · 内置搜索'],
  ['claude', 'Claude · 内置搜索'],
]

const LABELS = new Map(ENGINES)
// auto / multi 是路由模式，不是可禁用的引擎。
const LOCKED = new Set(['auto', 'multi'])

function labelOf(id) {
  return LABELS.get(id) ?? id
}

/** 面板当前是否停在「管理显示」模式；仅为 UI 状态，不落盘。 */
let manage = false

export function apply(ctx) {
  const settings = () => (typeof ctx.get === 'function' ? ctx.get('settings') : null)

  const row = () => {
    try {
      return settings()?.describe().find((entry) => entry.ns === NS)
    } catch {
      return undefined
    }
  }

  const configValue = () => row()?.value ?? {}

  const readProvider = () => configValue().provider || 'bing'

  const readConfig = () => {
    const value = configValue()
    const allowed = Array.isArray(value.allowedEngines) ? value.allowedEngines : []
    const disabled = Array.isArray(value.disabledEngines) ? value.disabledEngines : []
    return { allowed: allowed.filter((id) => typeof id === 'string'), disabled: disabled.filter((id) => typeof id === 'string') }
  }

  // 与设置页「全局启用的搜索引擎」同一份配置：白名单优先，否则用禁用名单。
  const enabledSet = () => {
    const { allowed, disabled } = readConfig()
    if (allowed.length > 0) return new Set(allowed)
    const off = new Set(disabled)
    return new Set(ENGINES.map(([id]) => id).filter((id) => !off.has(id)))
  }

  const pickerRows = () => {
    const current = readProvider()
    const enabled = enabledSet()
    // auto / multi 是路由模式，不受「允许的引擎」白名单约束，永远列出。
    return ENGINES.filter(([id]) => LOCKED.has(id) || id === current || enabled.has(id)).map(([id, label]) => ({
      title: label,
      trailing: id === current ? '✓ 当前' : undefined,
      icon: id === current ? 'check' : undefined,
      action: { id: 'pick', args: { value: id } },
    }))
  }

  const manageRows = () => {
    const current = readProvider()
    const enabled = enabledSet()
    return ENGINES.filter(([id]) => !LOCKED.has(id)).map(([id, label]) => ({
      title: label,
      subtitle: id === current ? '当前使用' : undefined,
      trailing: enabled.has(id) ? '✓ 显示' : '隐藏',
      icon: enabled.has(id) ? 'check' : 'x',
      action: { id: 'toggle', args: { value: id } },
    }))
  }

  const view = (caps) => {
    const zh = !String(caps?.locale ?? '').startsWith('en')
    const head = {
      type: 'text',
      text: manage
        ? zh
          ? '点一行切换显示/隐藏，改的是「免费搜索」里同一份开关。'
          : 'Tap a row to show or hide it. Same switch as Free Search settings.'
        : zh
          ? '点一行即切换。列表跟随「免费搜索」里勾选的引擎。'
          : 'Tap a row to switch. The list follows the engines enabled in Free Search.',
      tone: 'muted',
    }
    return {
      type: 'stack',
      children: [
        head,
        {
          type: 'actions',
          items: [
            {
              label: manage ? '返回选择' : '管理显示',
              action: 'toggleManage',
              style: manage ? 'primary' : 'plain',
            },
          ],
        },
        { type: 'list', items: { $: 'data.rows' } },
      ],
    }
  }

  const payload = () => ({ rows: manage ? manageRows() : pickerRows() })

  const writeConfig = async (path, value) => {
    const service = settings()
    if (service === null || typeof service.mutate !== 'function') return null
    await service.mutate(NS, [{ op: 'set', path: [path], value }])
    return true
  }

  const toggleEngine = async (id, zh) => {
    if (typeof id !== 'string' || id === '') return { toast: zh ? '没选到引擎' : 'No engine selected' }
    if (LOCKED.has(id)) return { toast: zh ? '这个不是可关的引擎' : 'This one cannot be toggled' }
    const { allowed, disabled } = readConfig()
    const enabled = enabledSet()
    const on = enabled.has(id)
    try {
      if (allowed.length > 0) {
        const next = on ? allowed.filter((x) => x !== id) : [...allowed, id]
        if (on && next.length === 0) return { toast: zh ? '至少留一个引擎' : 'Keep at least one' }
        await writeConfig('allowedEngines', next)
      } else {
        const next = on ? [...new Set([...disabled, id])] : disabled.filter((x) => x !== id)
        await writeConfig('disabledEngines', next)
      }
    } catch (error) {
      const reason = String(error?.message ?? error).slice(0, 28)
      return { toast: (zh ? `保存失败：${reason}，去设置→插件→免费搜索改` : `Save failed: ${reason} (Settings→Plugins→Free Search)`).slice(0, 40) }
    }
    return {
      toast: (zh ? (on ? `已隐藏 ${labelOf(id)}` : `已显示 ${labelOf(id)}`) : on ? `Hidden ${id}` : `Shown ${id}`).slice(0, 40),
      patch: { rows: manage ? manageRows() : pickerRows() },
    }
  }

  ctx.inject(['dshGo'], (ctx) => {
    // 胶囊：直接打开引擎面板。
    ctx.dshGo.on('engine', () => ({ open: 'panel:engines' }))

    ctx.dshGo.panel('engines', {
      view: (scope, caps) => view(caps),
      data: (scope, emit) => {
        emit(payload())
        return () => {}
      },
      actions: {
        pick: async (scope, event) => {
          const zh = !String(event?.locale ?? '').startsWith('en')
          const id = event?.value?.value ?? event?.args?.value
          if (typeof id !== 'string' || id === '') {
            return { toast: zh ? '没选到引擎' : 'No engine selected' }
          }
          const service = settings()
          if (service === null || typeof service.mutate !== 'function') {
            return { toast: zh ? '宿主的设置服务不可用' : 'Host settings service unavailable' }
          }
          try {
            await service.mutate(NS, [{ op: 'set', path: ['provider'], value: id }])
          } catch (error) {
            const reason = String(error?.message ?? error).slice(0, 30)
            return {
              toast: (zh ? `切换失败：${reason}，去设置→插件→免费搜索改` : `Switch failed: ${reason} (Settings→Plugins→Free Search)`).slice(0, 40),
            }
          }
          return {
            toast: zh ? `已切到 ${labelOf(id)}` : `Now using ${labelOf(id)}`,
            patch: payload(),
          }
        },
        toggle: async (scope, event) => {
          const zh = !String(event?.locale ?? '').startsWith('en')
          return toggleEngine(event?.value?.value ?? event?.args?.value, zh)
        },
        toggleManage: async (scope, event) => {
          manage = !manage
          return { patch: payload(), refresh: true }
        },
      },
    })
  })
}
