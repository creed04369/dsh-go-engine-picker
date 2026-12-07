# dsh-go-engine-picker

dsh-go 原生小插件：在输入框上方加一个「换引擎」胶囊，点开即可切换搜索后端，改的是
`dsh-free-search`（NS `web-search-free`）的 `provider` 设置，等于在「免费搜索」卡片里改下拉，
但少走几层界面。

## 前置

- dsh-go App 1.6.1+，宿主引擎 DSH `>=0.2.2-rc.1 <0.3.0-0`
- 已安装 `dsh-free-search`（本插件只负责写它的 `provider`）

## 安装

```bash
cd ~/.dsh/dsh-go/plugins
git clone <this-repo> dsh-go-engine-picker
dsh plugin --profile web add ./dsh-go-engine-picker
```

然后在 App「设置 → 引擎 → 重启引擎」。输入框上方出现「换引擎」胶囊即生效。

## 行为

- 列表跟随「免费搜索」里"全局启用的搜索引擎"勾选：`allowedEngines` 非空时只显示它，
  否则显示全部 44 个内置引擎减去 `disabledEngines`。
- 点一行即切换，面板上打勾的是当前 `provider`。
- 若要卸载：`dsh plugin --profile web remove dsh-go-engine-picker`，
  再把 `dsh.profile.bundles` 里的同名条目删掉。

## 开发

```bash
node ~/.dsh/skills/dsh-go-plugin/kit/bin/check.mjs . --load
```
