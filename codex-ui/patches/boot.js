// 2026-12-17 渊：打开页面直接接上一轮；顺手给上下文环加个百分比文字
(function () {
  // 1) 只在刚从首页/密码页进来时，跳到最近更新过的线程；SPA 里点“新聊天”不拦
  try {
    var p = location.pathname;
    var isThread = /^\/thread\//.test(p);
    var isOther = /^\/(skills|automations)\b/.test(p);
    if (!isThread && !isOther) {
      fetch('/codex-api/rpc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method: 'thread/list',
          params: { archived: false, limit: 1, sortKey: 'updated_at', modelProviders: [] }
        })
      })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          var id = j && j.result && j.result.data && j.result.data[0] && j.result.data[0].id;
          if (id) location.replace('/thread/' + encodeURIComponent(id));
        })
        .catch(function () {});
    }
  } catch (e) {}

  // 2) 上下文环旁边显示 “上下文 12%”
  function enhanceRing() {
    var ring = document.querySelector('.thread-composer-context-ring');
    var label = document.querySelector('.dsh-ctx-label');
    if (!ring) {
      if (label) label.style.display = 'none';
      return;
    }
    if (!label || !label.parentElement || label.parentElement !== ring.parentElement) {
      if (!label) {
        label = document.createElement('span');
        label.className = 'dsh-ctx-label';
      }
      ring.insertAdjacentElement('afterend', label);
    }
    label.style.display = '';
    var raw = ring.getAttribute('aria-label') || '';
    var rest = raw.replace(/^Context:\s*/i, '').replace(/^Context\s*/i, '');
    var m = rest.match(/^(\d+)(\.\d+)?%\s*·\s*(.+)$/);
    var text;
    if (m) {
      // 环里的百分比是“还剩多少”，翻成“已用多少”
      var remain = parseFloat(m[1] + (m[2] || ''));
      var used = Math.max(0, Math.min(100, Math.round(100 - remain)));
      text = '上下文 ' + used + '% · ' + m[3];
    } else {
      text = rest ? ('上下文 ' + rest) : '上下文';
    }
    if (label.textContent !== text) label.textContent = text;
    var title = ring.getAttribute('title');
    if (title && label.title !== title) label.title = title;
  }
  function start() {
    enhanceRing();
    try {
      new MutationObserver(enhanceRing).observe(document.body, {
        childList: true, subtree: true, attributes: true,
        attributeFilter: ['aria-label', 'title', 'style']
      });
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
