# Codex 页面包（Tdsh / DSH 侧边栏里用 Codex）

在 Tdsh App 的 DSH 左侧栏加一个 **Codex** 入口：点开就是整页的 Codex 界面（iframe），
没有手机浏览器地址栏遮挡，已换过一套手机皮肤、默认简体中文、打开自动回到上次的线程。

> 姐妹项目：[dsh-antigravity-page](https://github.com/agui1771/dsh-antigravity-page)（同样的套路，接官方 Antigravity CLI）。
> 本质是 `@openai/codex` + [@sunwu51/codexwebui](https://www.npmjs.com/package/@sunwu51/codexwebui) 的手机外壳，感谢上游作者。

## 包里有什么

- `plugin/` — DSH 侧边栏页面插件（`@dsh-local/codex-page`）。宿主侧会在 DSH 启动时
  自动拉起本地 Codex 服务（端口 18923 没在听才会拉）。
- `codex-ui/` — 本地服务（`@openai/codex` + `@sunwu51/codexwebui`）的 `package.json`、
  启动脚本模板，以及 `patches/`：中文皮肤 `skin.css`、补漏翻译 `zh.js`、
  自动续聊/上下文标签 `boot.js`、注入脚本 `apply.py`。
- `install.sh` — 一键安装。

## 前提

1. 手机上是 **Tdsh / DSH**（DSH profile `web`），有 Node.js 和 npm，能联网装 npm 包。
2. 一个 **OpenAI 兼容的 Responses API**：`base_url` + API key（官方 OpenAI 或中转站都行，
   中转站要支持 `/v1/responses`、`/v1/models`）。
3. 本包**不含任何 key 和密码**；key 要你自己给。

## 安装

```bash
# 方式 A：命令行给 key
OPENAI_BASE_URL="https://你的中转/v1" OPENAI_API_KEY="sk-..." OPENAI_MODEL="gpt-6.2-sol" \
  bash install.sh

# 方式 B：先安装，再把 key 写进文件（一行）
bash install.sh
echo 'sk-...' > ~/codex-ui/key.txt
# 想换中转地址/模型，改 ~/codex-home/config.toml 里的 base_url / model 后重启服务
```

装完**重启 Tdsh / 重开 App**，左侧栏出现 **Codex**。

脚本做的事：
- 把 `@openai/codex@0.178.0` 和 `@sunwu51/codexwebui@1.0.3` 装进 `~/codex-ui`
- 把皮肤/翻译/自动续聊补丁打进 `node_modules/@sunwu51/codexwebui/dist`
- 生成 `~/codex-ui/password.txt`（随机密码）和 `~/codex-home/config.toml`
  （provider 用 `openai` 兼容接口，`wire_api="responses"`）
- 把页面插件装进当前 DSH profile 的 `created-plugins/codex-page`，并登记到 `package.json`
  ／`dsh.profile.bundles`
- **CODEX_HOME 放在 `~/codex-home`，不要放 `/sdcard`**：放 `/sdcard` 会让 Codex
  报 `Function not implemented (os error 38)`（登录清不掉、app-server 起不来）

## 用起来

- 左侧栏 **Codex** → 整页界面；打开会自动跳到最近更新的线程
- 右上角/输入框旁：模型下拉（自动列出你中转站的模型，已过滤画图模型和内部审查模型）、
  思考强度、上下文已用百分比 + 已用/总量（右上角小标签）
- 中文：默认简体中文；设置里 UI language 可切回 English（切回后补丁翻译自动失效）

## 常用排错

| 现象 | 看什么 |
| --- | --- |
| 页面空白/打不开 | `~/codex-ui/start.sh` 手动跑一下，看终端输出；或看 `/tmp/codex-ui.log` |
| 发消息报额度/401 | `~/codex-ui/key.txt` 里的 key、`~/codex-home/config.toml` 的 `base_url` |
| 模型下拉是空的 | 中转站 `/v1/models` 是否可访问；补丁需要 `env_key` 在环境里（`start.sh` 会导出） |
| 登录框一直弹 | 你是不是把 `CODEX_HOME` 指到了 `/sdcard`；换回 `~/codex-home` |
| 装完侧栏没有入口 | 真的要重启 App；并确认 `~/.dsh/profiles/web/package.json` 的 `dsh.profile.bundles` 里有 `@dsh-local/codex-page` |
| 升级了 codexwebui | 重新跑 `python3 ~/codex-ui/patches/apply.py ~/codex-ui/node_modules/@sunwu51/codexwebui/dist`（补丁会被 npm 覆盖） |

## 卸载

```bash
# 停服务
pkill -f codexwebui/dist-cli || true
# 从 profile 里摘掉插件（并删目录）
node -e '
const fs=require("fs"),p=process.env.HOME+"/.dsh/profiles/web/package.json";
const d=JSON.parse(fs.readFileSync(p,"utf8"));
delete d.dependencies["@dsh-local/codex-page"];
d.dsh.profile.bundles=d.dsh.profile.bundles.filter(x=>x!=="@dsh-local/codex-page");
fs.writeFileSync(p,JSON.stringify(d,null,2)+"\n");'
rm -rf ~/.dsh/profiles/web/created-plugins/codex-page ~/.dsh/profiles/web/node_modules/@dsh-local/codex-page
rm -rf ~/codex-ui ~/codex-home ~/codex-work
```

重启 App 后入口消失。你的 API key 不会被脚本上传到任何地方，只在 `~/codex-ui/key.txt`。
