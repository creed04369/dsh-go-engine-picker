// 原生「搜索引擎」胶囊：点开是引擎列表，点一行直接写 dsh-free-search 的
// provider 配置（走宿主 ctx.settings，不碰 HTTP、不需要 token）。
// 列表显示哪些引擎，跟随「免费搜索」设置页里勾选的「全局启用的搜索引擎」，
// 不在卡片里另造一份开关。
export const name = 'dsh-go-engine-picker'

// dsh-free-search 的配置条目 id（profile 组合里的 entry id）。
const NS = 'web-search-free'

// 引擎 id → 显示名；顺序即列表顺序。数据取自 dsh-free-search 客户端的 ENGINES。
const ENGINES = [
  ['auto', 'Auto · 智能路由'],
  ['multi', '混合 · Multi Search'],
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

function labelOf(id) {
  return LABELS.get(id) ?? id
}

export function apply(ctx) {
  const settings = () => (typeof ctx.get === 'function' ? ctx.get('settings') : null)

  const row = () => {
    try {
      return settings()?.describe().find((entry) => entry.ns === NS)
    } catch {
      return undefined
    }
  }

  const readProvider = () => row()?.value?.provider || 'bing'

  // 与设置页「全局启用的搜索引擎」同一份配置：白名单优先，否则用禁用名单。
  const enabledIds = () => {
    const value = row()?.value ?? {}
    const allowed = Array.isArray(value.allowedEngines) ? value.allowedEngines : []
    const disabled = new Set(Array.isArray(value.disabledEngines) ? value.disabledEngines : [])
    if (allowed.length > 0) return new Set(allowed)
    return new Set(ENGINES.map(([id]) => id).filter((id) => !disabled.has(id)))
  }

  const rows = () => {
    const current = readProvider()
    const enabled = enabledIds()
    return ENGINES.filter(([id]) => id === current || enabled.has(id)).map(([id, label]) => ({
      title: label,
      trailing: id === current ? '✓ 当前' : undefined,
      icon: id === current ? 'check' : undefined,
      action: { id: 'pick', args: { value: id } },
    }))
  }

  ctx.inject(['dshGo'], (ctx) => {
    // 胶囊：直接打开引擎面板。
    ctx.dshGo.on('engine', () => ({ open: 'panel:engines' }))

    ctx.dshGo.panel('engines', {
      view: (scope, caps) => {
        const zh = !String(caps?.locale ?? '').startsWith('en')
        return {
          type: 'stack',
          children: [
            {
              type: 'text',
              text: zh
                ? '点一行即切换。列表跟随「免费搜索」里勾选的引擎。'
                : 'Tap a row to switch. The list follows the engines enabled in Free Search.',
              tone: 'muted',
            },
            { type: 'list', items: { $: 'data.rows' } },
          ],
        }
      },
      data: (scope, emit) => {
        emit({ rows: rows() })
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
              toast: (zh ? `切换失败：${reason}` : `Switch failed: ${reason}`).slice(0, 40),
            }
          }
          return {
            toast: zh ? `已切到 ${labelOf(id)}` : `Now using ${labelOf(id)}`,
            patch: { rows: rows() },
            refresh: true,
          }
        },
      },
    })
  })
}
