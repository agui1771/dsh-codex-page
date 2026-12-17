#!/bin/bash
# Codex 页面包安装脚本
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
HOME_DIR="${HOME:-/root}"
PROFILE_DIR="${DSH_PROFILE_DIR:-$HOME_DIR/.dsh/profiles/web}"
UI_DIR="${CODEX_UI_DIR:-$HOME_DIR/codex-ui}"
CODEX_HOME_DIR="${CODEX_HOME_DIR:-$HOME_DIR/codex-home}"
WORK_DIR="${CODEX_WORKDIR:-$HOME_DIR/codex-work}"
BASE_URL="${OPENAI_BASE_URL:-https://api.openai.com/v1}"
MODEL="${OPENAI_MODEL:-gpt-6.2-sol}"

echo "== 1/5 安装 Codex CLI 和 codexwebui 到 $UI_DIR"
mkdir -p "$UI_DIR"
if [ -f "$UI_DIR/key.txt" ] && [ -z "${OPENAI_API_KEY:-}" ]; then
  OPENAI_API_KEY="$(cat "$UI_DIR/key.txt")"
fi
cp "$HERE/codex-ui/package.json" "$UI_DIR/package.json"
cd "$UI_DIR"
if [ ! -d node_modules/@sunwu51/codexwebui ] || [ ! -d node_modules/@openai/codex ]; then
  npm install --no-audit --no-fund --loglevel=error || {
    echo "!! npm 安装失败：请检查网络/npm 源后重试"; exit 1; }
fi

echo "== 2/5 应用中文皮肤 / 自动续聊 / 上下文标签补丁"
DIST="$UI_DIR/node_modules/@sunwu51/codexwebui/dist"
if [ ! -d "$DIST" ]; then
  echo "!! 找不到 $DIST"; exit 1
fi
cp -n "$DIST/index.html" "$DIST/index.html.bak-before-patch" 2>/dev/null || true
python3 "$HERE/codex-ui/patches/apply.py" "$DIST"

echo "== 3/5 写配置 / 密码 / 启动脚本"
mkdir -p "$CODEX_HOME_DIR" "$WORK_DIR" "$UI_DIR"
if [ ! -f "$UI_DIR/password.txt" ]; then
  node -e "console.log(require('crypto').randomBytes(6).toString('hex'))" > "$UI_DIR/password.txt"
fi
if [ -n "${OPENAI_API_KEY:-}" ]; then
  printf '%s\n' "$OPENAI_API_KEY" > "$UI_DIR/key.txt"
  chmod 600 "$UI_DIR/key.txt"
fi
if [ ! -s "$UI_DIR/key.txt" ]; then
  echo "!! 还没有 API key：请把 key 写进 $UI_DIR/key.txt（一行），或重跑时带 OPENAI_API_KEY=..."
fi
if [ -f "$CODEX_HOME_DIR/config.toml" ]; then
  cp -n "$CODEX_HOME_DIR/config.toml" "$CODEX_HOME_DIR/config.toml.bak" 2>/dev/null || true
fi
cat > "$CODEX_HOME_DIR/config.toml" <<EOF
model = "$MODEL"
model_provider = "custom"
approval_policy = "on-request"
sandbox_mode = "danger-full-access"

[model_providers.custom]
name = "custom"
base_url = "$BASE_URL"
env_key = "OPENAI_API_KEY"
wire_api = "responses"
EOF
cat > "$UI_DIR/start.sh" <<EOF
#!/bin/bash
cd "\$(dirname "\$0")"
PW="\$(cat password.txt)"
export CODEX_HOME="$CODEX_HOME_DIR"
export OPENAI_API_KEY="\$(cat key.txt)"
export PATH="\$PWD/node_modules/.bin:\$PATH"
export CODEXUI_CODEX_COMMAND="\$PWD/node_modules/.bin/codex"
exec node node_modules/@sunwu51/codexwebui/dist-cli/index.js \\
  --no-tunnel --no-login --no-open --password "\$PW" --port 18923 \\
  --sandbox-mode danger-full-access --approval-policy on-request \\
  "$WORK_DIR"
EOF
chmod +x "$UI_DIR/start.sh"

echo "== 4/5 安装 App 侧边栏页面插件"
PLUGIN_DST="$PROFILE_DIR/created-plugins/codex-page"
mkdir -p "$PLUGIN_DST" "$PROFILE_DIR/node_modules/@dsh-local"
rm -rf "$PLUGIN_DST"; mkdir -p "$PLUGIN_DST"
cp -R "$HERE/plugin/." "$PLUGIN_DST/"
PW="$(cat "$UI_DIR/password.txt")"
python3 - "$PLUGIN_DST/client.js" "$PW" <<'PY'
import sys
p, pw = sys.argv[1], sys.argv[2]
s = open(p, encoding='utf-8').read().replace('__CODEX_PASSWORD__', pw)
open(p, 'w', encoding='utf-8').write(s)
PY
ln -sfn "../../created-plugins/codex-page" "$PROFILE_DIR/node_modules/@dsh-local/codex-page"
cp "$PROFILE_DIR/package.json" "$PROFILE_DIR/package.json.bak-codex-page-$(date +%Y%m%d%H%M%S)" 2>/dev/null || true
node - "$PROFILE_DIR/package.json" "$PROFILE_DIR" <<'NODE'
const fs = require('fs');
const [pkgPath, profile] = process.argv.slice(2);
const d = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
d.dependencies = d.dependencies || {};
d.dependencies['@dsh-local/codex-page'] = 'link:' + profile + '/created-plugins/codex-page';
d.dsh = d.dsh || {};
d.dsh.profile = d.dsh.profile || {};
d.dsh.profile.bundles = d.dsh.profile.bundles || [];
if (!d.dsh.profile.bundles.includes('@dsh-local/codex-page')) d.dsh.profile.bundles.push('@dsh-local/codex-page');
fs.writeFileSync(pkgPath, JSON.stringify(d, null, 2) + '\n');
NODE
echo "== 5/5 完成"
echo "  页面地址: http://127.0.0.1:18923/password=$PW"
echo "  启动脚本: $UI_DIR/start.sh（DSH 加载插件时会自动拉起；也可手动跑）"
echo "  key 文件: $UI_DIR/key.txt   配置: $CODEX_HOME_DIR/config.toml"
echo "  现在重启 Tdsh/DSH（或重开 App），左侧栏会出现 Codex。"
