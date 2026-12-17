#!/usr/bin/env python3
"""把中文皮肤/翻译/启动脚本应用到已安装的 @sunwu51/codexwebui 的 dist 目录。
用法: python3 apply.py <codexwebui 的 dist 目录>
"""
import os, re, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__))

def main():
    if len(sys.argv) < 2:
        print('用法: python3 apply.py <dist 目录>'); sys.exit(2)
    dist = os.path.abspath(sys.argv[1])
    if not os.path.isdir(dist):
        print('找不到 dist 目录:', dist); sys.exit(1)
    for name in ('skin.css', 'zh.js', 'boot.js'):
        shutil.copyfile(os.path.join(HERE, name), os.path.join(dist, name))
    index = os.path.join(dist, 'index.html')
    s = open(index, encoding='utf-8').read()
    s = s.replace('content="width=device-width, initial-scale=1.0"',
                  'content="width=device-width, initial-scale=1.0, viewport-fit=cover"')
    if '/skin.css' not in s:
        s = s.replace('</head>', '    <link rel="stylesheet" href="/skin.css">\n  </head>', 1)
    lang = '''<script>
      try {
        if (!localStorage.getItem('codex-web-local.ui-language.v1')) {
          localStorage.setItem('codex-web-local.ui-language.v1', 'zh-CN')
        }
      } catch (e) {}
    </script>
    '''
    if 'codex-web-local.ui-language.v1' not in s:
        s = s.replace('<script type="module"', lang + '<script type="module"', 1)
    if 'src="/boot.js"' not in s:
        s = s.replace('<script type="module"', '<script defer src="/boot.js"></script>\n    <script type="module"', 1)
    if 'src="/zh.js"' not in s:
        s = s.replace('<script type="module"', '<script defer src="/zh.js"></script>\n    <script type="module"', 1)
    open(index, 'w', encoding='utf-8').write(s)

    # 服务端补丁：模型列表发现要会用 env_key 里的 key 去请求 /models；
    # 顺便过滤画图模型和内部审查模型。只对 1.0.3 的代码结构生效。
    cli = os.path.join(os.path.dirname(dist), 'dist-cli', 'index.js')
    if os.path.isfile(cli):
        c = open(cli, encoding='utf-8').read()
        if 'const envToken = readNonEmptyString(process.env[envKey])' in c:
            print('provider-models patch already applied')
        else:
            o1 = '''  const envKey = readNonEmptyString(provider.env_key);
  const envHttpHeaders = asRecord6(provider.env_http_headers);
  if (envKey || envHttpHeaders) {
    logProviderModelDiscoveryWarning("provider discovery skipped env-backed auth/header expansion", {
      providerId,
      hasEnvKey: Boolean(envKey),
      hasEnvHttpHeaders: Boolean(envHttpHeaders)
    });
  }'''
            n1 = '''  const envKey = readNonEmptyString(provider.env_key);
  const envHttpHeaders = asRecord6(provider.env_http_headers);
  if (envKey && !headers.has("Authorization")) {
    const envToken = readNonEmptyString(process.env[envKey]);
    if (envToken) headers.set("Authorization", `Bearer ${envToken}`);
  }
  if (envHttpHeaders) {
    logProviderModelDiscoveryWarning("provider discovery skipped env-backed auth/header expansion", {
      providerId,
      hasEnvKey: Boolean(envKey),
      hasEnvHttpHeaders: Boolean(envHttpHeaders)
    });
  }'''
            o2 = '''    if (!candidate || seen.has(candidate)) continue;
    seen.add(candidate);
    ids.push(candidate);'''
            n2 = '''    if (!candidate || seen.has(candidate)) continue;
    if (/^gpt-image(?:-|$)/u.test(candidate) || candidate === "codex-auto-review") continue;
    seen.add(candidate);
    ids.push(candidate);'''
            if o1 in c and o2 in c:
                c = c.replace(o1, n1).replace(o2, n2)
                open(cli, 'w', encoding='utf-8').write(c)
                print('provider-models patch applied:', cli)
            else:
                print('!! dist-cli/index.js 结构不匹配，模型列表补丁未打（不影响聊天）')
    print('patched:', dist)

if __name__ == '__main__':
    main()
